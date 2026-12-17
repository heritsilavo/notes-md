# Session 033 — Test hors ligne sur émulateur

Date : 17 décembre 2026
Branche : `develop`
Commit testé : `413b296 fix: harden offline note sync`
Au démarrage, l’arbre suivi était propre ; `AGENT.md` non suivi a été préservé.

## Méthode

- Émulateur Android `emulator-5554`, API 37, package `com.notemd.dev`.
- L’APK devDebug déjà installé a été ouvert sans réinstallation ni effacement de données.
- Metro a été démarré à partir du Node installé directement, car le shim Yarn était bloqué par NVM4306. Le bundle JavaScript courant a été chargé via live reload.
- La simulation a temporairement remplacé la valeur de retour de `connectionService.isConnected()` par `false`, puis le fichier a été restauré depuis `HEAD` après les scénarios. Il ne présente aucun diff final.

## Résultats observés

1. Création hors ligne d’une note temporaire `Titre Du note_QAOFFLINE1217` avec contenu `Offline test` : toast de sauvegarde réussie et carte présente dans la liste.
2. Modification hors ligne du contenu : la carte montrait `Offline test Edi`. (La saisie ADB de suffixe s’est arrêtée après `Edi`, mais l’écriture de modification a bien été déclenchée.)
3. Après retour à la fonction réseau normale, le dialogue annonçait une action en attente. Après confirmation, une lecture SQLite ciblée confirmait `synced=1`, `status=synced` et aucune action correspondante en file.
4. Suppression hors ligne de cette note temporaire depuis le menu de la carte : confirmation affichée, toast « Note supprimée », note retirée de la liste. SQLite contenait le tombstone local `_status=deleted` et une action DELETE.
5. Après retour en ligne, le dialogue annonçait l’action en attente. Après confirmation, une lecture SQLite ciblée montrait toujours le tombstone local et aucune action correspondante. Cela confirme que l’action a été acquittée par le service de suppression ; aucune lecture Supabase indépendante n’a été faite.
6. La note préexistante `TEST` est restée dans la liste. Aucune base n’a été réinitialisée.

## Limites

La simulation `isConnected() === false` n’a pas désactivé la connectivité Android ni `useConnectionState()` qui se base directement sur NetInfo. Par conséquent, le bouton « Envoyer une copie » est resté visible pendant cette simulation. Le masquage de ce bouton avec le vrai mode avion n’a pas été retesté ici.

Aucun build, Jest ni test de la synchronisation sous deux comptes n’a été effectué. L’application est laissée ouverte en devDebug sur l’accueil et Metro est encore lancé. Les fichiers de base et captures temporaires exportés pour lire le résultat SQLite ont été supprimés de `%TEMP%` après vérification.
