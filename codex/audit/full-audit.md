# Catalogue des constats

Les lignes sont celles de HEAD au 9 décembre 2026. Une confiance élevée décrit le chemin statique. Les conditions restent à vérifier sur des données jetables.

| ID / priorité | Preuve et impact | Condition | Confiance | Recommandation | Régression / effort |
|---|---|---|---|---|---|
| NMD-01 P1 | `watermelon-waiting-action-service.ts:134–221` parcourt puis purge les succès séparément. Un arrêt entre serveur et purge laisse une action susceptible d’être rejouée. | Interruption pendant le rejeu | Élevée | Clé idempotente, journal durable, ordre explicite et contrôle de concurrence | Élevée / L |
| NMD-02 P1 | `remote-notes-services.ts:37–54,86–112,175–187` renvoie null ou false. Le rejeu 164–188, 204–221 et `NoteItem.tsx:120–161` peuvent avancer malgré un refus distant. | Réponse Supabase en erreur | Élevée | Rendre le résultat explicite, conserver l’état en attente et la note jusqu’à confirmation | Élevée / M |
| NMD-03 P1 | `CompareNoteScreen.tsx:69–99` passe `supabase_id` au service de mise à jour locale dans une branche. Son `find(id)` attend l’identifiant SQLite. | Les deux identifiants divergent | Élevée | Utiliser l’id local sur toutes les écritures locales et vérifier l’état sync résultant | Moyenne / S |
| NMD-04 P1 | `HomeScreen.tsx:87–109` rapproche par titre. `RemoteNoteService:121–166` cherche et modifie par titre. Des notes homonymes peuvent se masquer. | Homonymes ou renommage distant | Élevée | Faire converger sur un identifiant stable et définir la règle de conflit | Élevée / L |
| NMD-05 P1 | `NoteEditorScreen.tsx:181–212,247–328` sépare note, état distant et file en écritures distinctes. Une panne peut laisser un état partiel. | Arrêt ou échec entre écritures | Élevée | Grouper note/file localement et orchestrer un rejeu durable | Élevée / L |
| NMD-06 P1 | `remote-notes-services.ts:13–29` lit les notes actives sans filtre utilisateur, le client provient de `@env`, les SQL locaux ne permettent pas de confirmer les politiques RLS déployées. Impact potentiel sur l’isolation. | Clé distribuée et politiques permissives | Moyenne | Vérifier le rôle de la clé et tester les politiques d’isolation sur un projet de test | Élevée / M |
| NMD-07 P1 | `schema.ts:3–4,35–57` passe de v5 à v6 et ajoute deux tables. `database/index.ts:10–14` ne fournit aucune migration. Risque pour les installations existantes. | Mise à jour avec base v5 | Élevée sur la configuration | Définir une migration et vérifier les données avant/après | Élevée / M |
| NMD-08 P1 | `HomeScreen.tsx:146–159,195–202` et `hooks.ts:68–76` effacent les notes locales ou la file. Les données non envoyées risquent de devenir irrécupérables. | Nettoyage avec opérations locales non synchronisées | Élevée | Préserver les opérations non confirmées et définir un mécanisme de récupération | Élevée / M |
| NMD-09 P2 | `NoteItem.tsx:43–117` active l’état de sync puis fait plusieurs appels. Le reset de fin n’est pas garanti pour tous les retours et exceptions. | Sync carte interrompue ou note déjà trouvée | Élevée | Garantir le reset dans finally et rendre erreur/retry visibles | Faible / S |
| NMD-10 P2 | `HomeScreen.tsx:64–114` journalise la file et lit les listes entières. `NoteEditorScreen.tsx:143–145` récupère les listes pour un contrôle de titre. | Notes nombreuses ou volumineuses | Élevée | Retirer les payloads des logs et cibler/projeter les requêtes | Moyenne / M |
| NMD-11 P2 | `RoadmapListScreen.tsx:28–63` fetch au montage et au focus et interroge chaque roadmap. `RoadmapDetailScreen.tsx:30–50` répète les déclencheurs. | Premier focus, nombreuses roadmaps | Élevée | Réunir les déclencheurs et agréger les lectures | Moyenne / M |
| NMD-12 P1 | `android/app/build.gradle` signe release avec le keystore debug et laisse la liste debuggableVariants commentée. Distribution et connexion Metro par flavor à vérifier. | Livraison prod ou debug flavor | Élevée | Séparer la signature et valider les tasks et artefacts en CI | Élevée / M |
| NMD-13 P3 | `NoteEditorScreen.tsx:344–365,460` nettoie le clavier et programme des timers sans annulation centrale repérée. | Navigation pendant la sélection | Moyenne | Vérifier l’effet au démontage et conserver les références nécessaires | Faible / S |
| NMD-14 P2 | `babel.config.js:5–11` injecte `.env` avec valeurs manquantes permises. `package.json` laisse les scripts de copie afficher un succès même si le fichier manque. | Changement d’environnement ou fichier absent | Élevée | Faire échouer le build si les paramètres nécessaires manquent, et vérifier le flavor | Moyenne / S |

Aucun P0 confirmé sur ce périmètre statique. Aucun accès à Supabase, test offensif ou essai avec des données réelles.

### Précisions

Pour NMD-03, la branche locale réécrit aussi le contenu local déjà chargé et ne pousse aucune version au serveur. Le sens de résolution doit être fixé avant correction.

NMD-15 P2. `NotesListeWIthChilds.tsx:13–34` descend récursivement par supabase_id sans garde de cycle. Un cycle accessible depuis une racine peut empêcher le rendu de la liste. Confiance élevée sur le chemin de code. Tester avec un graphe de test et ajouter une détection sur le chemin traversé. Risque de régression moyen sur les enfants partagés, effort S.
