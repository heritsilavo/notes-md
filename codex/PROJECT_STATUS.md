# État au 22 décembre 2026

## Mise à jour — design de la vue liste

La vue liste des notes utilise une surface unique par note, un titre lisible sur deux lignes, des catégories en pastilles et une indentation plus légère pour les notes enfants. Les contrôles de tri et de vue reprennent des surfaces douces et la couleur principale. Le stockage et les actions de note n’ont pas changé. Références de design : [Material 3 — listes](https://m3.material.io/components/lists/guidelines) et [Apple HIG — listes et tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables). `git diff --check` et le build Android `:app:assembleDevDebug` passent. Sur l’émulateur API 37, deux notes de démonstration ont été créées, la vue Liste et les notes sont restées présentes après redémarrage de l’application. Voir la [session 043](sessions/043-notes-list-visual-design.md) et la [capture émulateur en vue liste](sessions/043-notes-list-emulator-with-note.png).

## Mise à jour — contraste du sélecteur d’applications

La refactorisation modulaire et le sélecteur d’applications ont été intégrés dans `develop` par la [PR #6](https://github.com/heritsilavo/notes-md/pull/6), commit local `e16fde0`. La session 042 corrige le menu illisible signalé : les éléments Paper n’utilisent plus l’état désactivé pour indiquer l’application courante, le texte et les icônes ont un contraste explicite, et une coche identifie l’application active. `git diff --check` passe ; aucun test automatisé ni contrôle sur émulateur n’a été exécuté pour cette correction.

## Architecture modulaire — intégrée (20 décembre 2026)

La [PR #6](https://github.com/heritsilavo/notes-md/pull/6) a intégré le registre d’applications, l’assemblage runtime et le découpage des écrans Notes/Roadmaps dans `develop`. Jest passe (6 suites, 25 tests) et ESLint ciblé ne signale aucune erreur. TypeScript conserve six erreurs préexistantes dans `remote-notes-services.ts`. Le build Android devDebug x86_64 et son lancement sur émulateur ont été vérifiés avec New Architecture désactivée. Voir les [sessions 039](sessions/039-modular-refactor.md), [040](sessions/040-notes-list-extraction.md) et [041](sessions/041-waiting-actions-extraction.md).

## Historique — concept d’applications initial (17 décembre 2026)

Branche `feature/app-concept` créée depuis `develop` (`dc60191`). Dans l’en-tête de l’accueil des notes, l’icône à neuf points générée est seule, à gauche de la barre de recherche sur la même ligne. Le composant `AppSwitcher` propose Notemd · Notes et Roadmaps et est aussi disponible dans l’en-tête Roadmaps; le bouton « Accueil » y a été retiré. Le menu indique l’app active; la recherche conserve son style adouci et son libellé français. Aucun build ni test automatisé n’a été lancé pour ces changements ; vérification visuelle sur émulateur restant à faire. `AGENT.md` non suivi reste préservé.

## Point de reprise — 17 décembre 2026

Dernier commit poussé sur `develop` avant cette mise à jour : `010c412 docs: record offline sync emulator test`. Le parcours création → modification → synchronisation, puis suppression hors ligne → rejeu a été vérifié sur devDebug avec un seul compte ; voir la [session 033](sessions/033-offline-sync-emulator.md). Le stub `return false` a été retiré ; le fichier `src/services/conneciont-service.ts` est revenu à l’état du commit. La note QA a été supprimée et son action DELETE acquittée ; aucun reset de base n’a été fait. `AGENT.md` reste non suivi et doit être préservé.

La vérification d’isolation de file entre deux comptes et le masquage du menu avec le véritable mode avion restent non testés. Tsilavo a choisi de passer à un nouveau chat ; ces points ne sont pas un blocage pour cette passation. Au dernier contrôle, l’application devDebug était au premier plan et Metro était lancé pour le live reload.

## Mise à jour du 17 décembre — file hors connexion des notes

Sur `develop`, les créations, modifications et suppressions locales produisent maintenant leur action de file dans la même écriture WatermelonDB. Le rejeu exige une session et une connexion actives, vérifie le compte attendu à chaque opération et refuse les actions sans propriétaire ou d’un autre compte. Les créations sont réessayables avec leur `supabase_id` stable ; une modification ultérieure reste signalée non synchronisée tant qu’elle n’a pas été envoyée. Les suppressions remplacent les actions antérieures et restent en file si l’écriture distante échoue. L’association explicite de notes sans propriétaire réinitialise leur identifiant distant et recrée une action CREATE pour le compte choisi.

Les listes masquent les notes attribuées à un autre compte. Sans session, les notes locales non synchronisées restent utilisables ; avec session, les notes locales sans propriétaire restent visibles pour permettre leur association explicite. Elles ne sont jamais envoyées tant que leur propriétaire n’est pas défini. L’édition, la synchronisation manuelle et les suppressions dans les vues carte et liste utilisent ces règles. Aucun schéma ou aucune migration n’a été modifié. Voir la [décision 009](decisions/009-offline-note-sync.md) et la [session 032](sessions/032-offline-note-sync.md).

Vérification ciblée ESLint : réussite sans erreur. `tsc --noEmit` échoue toujours sur six erreurs de typage Supabase dans `remote-notes-services.ts` ; aucune erreur TypeScript ne concerne les autres fichiers touchés. Aucun Jest ni nouveau build Android n’a été lancé. Le parcours hors ligne a depuis été exercé sur devDebug avec Metro ; voir la [session 033](sessions/033-offline-sync-emulator.md).

## Test émulateur du 17 décembre — rejeu hors connexion

Sur l’émulateur Android API 37, l’application devDebug déjà installée a chargé le JavaScript courant depuis Metro. En forçant temporairement `connectionService.isConnected()` à `false`, une note QA a été créée puis modifiée hors ligne. Après retour au code réseau normal, l’application a proposé une action en attente ; son application a marqué la note synchronisée et vidé cette action dans SQLite. La note QA a ensuite été supprimée hors ligne : SQLite montrait un tombstone local et une action DELETE. Après retour en ligne et application de cette action, la file était vide et la note restait absente de la liste. La note préexistante `TEST` est restée présente. Aucune base n’a été réinitialisée.

Le stub a été retiré exactement après le test ; `src/services/conneciont-service.ts` ne présente aucun diff. L’application est laissée ouverte en devDebug et Metro reste lancé pour le live reload. La simulation a forcé le service de synchronisation, pas le hook NetInfo de l’interface : le menu « Envoyer une copie » est donc resté visible pendant ce réseau réel toujours connecté. Ce point ne vérifie pas le masquage avec le vrai mode avion.

## Correction du 16 décembre — repli du verrou biométrique

Cause du comportement prod signalé : le bouton « Utiliser le mot de passe » appelait directement `signOut()`, ce qui fermait la session Supabase et lançait le nettoyage du cache local sans demander de mot de passe. Le parcours source a été corrigé : il affiche un champ mot de passe, vérifie le compte déjà ouvert avec Supabase et ne retire le verrou qu'après validation. Tsilavo confirme que le correctif a ensuite été déployé et validé en UAT et en prod. L'assistant n'a pas refait ce test sur ces environnements.

## Confirmation du 16 décembre — validation UAT et prod

Tsilavo confirme que le flux d'envoi de copie et la migration `202612160001_note_copy_to_user.sql` fonctionnent en production ; il confirme également que l'authentification par empreinte fonctionne. L'étape UAT avait aussi été déclarée validée. Ces validations d'environnements sont des confirmations utilisateur, sans accès direct de l'assistant aux bases UAT/prod.

Sur l'émulateur dev, l'APK `devDebug` contenant le code courant a été assemblé avec réutilisation des bibliothèques natives déjà compilées, puis installé avec `adb install -r`. À la déconnexion, 9 notes synchronisées du compte ont été retirées ; 2 notes non synchronisées et 4 autres notes synchronisées sont restées. Les compteurs sont restés stables après redémarrage. Le menu distant est visible connecté/en ligne, masqué en mode avion et après déconnexion, puis visible à nouveau après restauration du réseau. La recompilation native complète reste bloquée par la limite de chemin Windows.

## Mise à jour du 16 décembre — nettoyage à la déconnexion

À la déconnexion, les notes distantes déjà synchronisées pour le compte sont purgées du cache WatermelonDB ; les notes locales non synchronisées et actions en attente sont conservées. Les actions en attente et leur liste sont désormais filtrées par propriétaire pour éviter leur application ou leur affichage sous un autre compte. L'action « Recuperer les nouvelles notes en ligne » est masquée lorsque le compte ou Internet manque. Voir [la session 029](sessions/029-signout-local-cache.md). Aucun build ni test automatisé n'a été lancé.

## Mise à jour du 16 décembre — envoi de copies de notes

Le modèle de partage lecture/modification et de transfert est remplacé côté code par **Envoyer une copie**. La migration `supabase/migrations/202612160001_note_copy_to_user.sql` clone une note appartenant à l'expéditeur avec de nouveaux identifiants, vérifie l'e-mail du destinataire, rend le destinataire propriétaire du clone et remet les politiques RLS en accès propriétaire uniquement. Les anciennes données `note_shares` sont conservées mais ne donnent plus accès aux notes. La migration et le flux sont maintenant déclarés validés en dev, UAT et prod par l'utilisateur ; voir [la session 027](sessions/027-note-copy-to-user.md), [la session 030](sessions/030-production-validation.md) et la [décision 008](decisions/008-note-sharing-and-offline.md).

Les essais précédents de permission `edit` décrits dans les sessions 021/023 portent sur l'ancien comportement et ne valident pas ce nouveau modèle. Aucun build, test applicatif ni accès navigateur n'a été effectué dans cette intervention.

## Mise à jour — diagnostic d'échec d'envoi

L'interface confondait toute erreur de la RPC avec un compte destinataire introuvable, car le service renvoyait `null` pour chaque erreur Supabase. Le service affiche maintenant des messages distincts pour une RPC absente (migration non appliquée/schema cache), un compte introuvable, une session absente et les autres erreurs serveur. Ce diagnostic concernait l'état avant l'application de la migration de copie. Le devDebug corrigé a été reconstruit et installé avec conservation des données ; CMake a été réutilisé et non recompilé. Voir la [session 028](sessions/028-note-copy-error.md).

## Mise à jour du 16 décembre — AUTH-03/AUTH-04

L'APK devDebug a été reconstruit et installé par-dessus l'installation existante de l'émulateur. La restauration de session via Keychain fonctionne sans erreur. Le partage d'une note avec permission `edit` a été vérifié entre les deux comptes dev : le second compte a récupéré une copie locale, l'a modifiée et le propriétaire a constaté la version distante dans l'écran de comparaison. Le problème de récupération provenait d'un filtre `user_id` côté client ; les lectures et mises à jour par `supabase_id` s'appuient désormais sur la RLS. Les détails et limites sont dans la [session 023](sessions/023-auth-keychain-sharing-emulator.md).

La compilation C++ complète reste bloquée par la limite de chemin Windows dans un en-tête React Native du cache Gradle. L'APK a été assemblé en réutilisant les bibliothèques natives précompilées ; ce résultat ne valide pas une compilation native complète. L'empreinte réelle est maintenant déclarée fonctionnelle par l'utilisateur en prod. Les scénarios d'écritures hors connexion et la migration v5→v6 restent à vérifier sur les environnements concernés.

Le contrôle des doublons de titre est maintenant limité au propriétaire courant dans l'éditeur et lors de la synchronisation d'une note locale. Les notes locales d'autres comptes et les notes partagées appartenant à quelqu'un d'autre ne bloquent plus la création. Voir la [session 024](sessions/024-note-title-owner-scope.md).

L'action de partage/propriété est masquée dans le menu contextuel tant qu'aucun compte n'est connecté ; voir la [session 025](sessions/025-hide-share-menu-signed-out.md).

La vue liste (`NoteTreeItem`) possède maintenant son propre bouton ⋯ et les mêmes modals d'édition, suppression et partage que la vue cartes. L'action de partage est limitée aux notes synchronisées avec un compte et une connexion Internet. La correction est intégrée dans l'APK devDebug installé après build ; détails dans la [session 026](sessions/026-list-context-menu-debug.md).

La CI de `2182c2c` a échoué au début du build `dev` : Gradle n'a pas pu résoudre une dépendance publique déjà utilisée par le projet. Une seule reprise avec actualisation des dépendances a été ajoutée à ce build. La connexion GitHub disponible refuse la relance de job et la modification de la description de PR (403) ; le nouveau commit déclenche donc une nouvelle CI. Voir [la session 017](sessions/017-ci-dev-dependency-retry.md).

Mise à jour du 14 décembre : la CI de `2dfb72e` a compilé les APK UAT et prod avec succès et a validé la signature de transition. Son statut final est en échec uniquement parce que GitHub a refusé le commentaire automatique sur la PR (403) ; cette étape facultative a été retirée. Le build `dev` a été ajouté à la CI pour couvrir les trois environnements. Le build natif local prod a également réussi. Sur l'émulateur API 37, une roadmap et une étape de test créées dans une installation avec l'ancienne signature sont restées visibles après installation de l'APK avec lignée. Aucun nouveau test sur navigateur ou émulateur n'est prévu : l'utilisateur souhaite désormais effectuer ces vérifications lui-même. Voir [la session 016](sessions/016-ci-comment-and-upgrade.md).

La publication prod est suspendue pendant la vérification de la continuité des installations existantes. Les releases publiques GitHub observées contiennent des APK UAT (`com.notemd.uat`) ; l'utilisateur ne sait pas encore si les installations à préserver sont UAT ou prod. Une lignée de signature pour `com.notemd` est préparée : l'ancien signataire reste utilisé sur API 24 à 32, la nouvelle clé sur API 33 et plus. `apksigner` a validé localement les deux plages et l'émulateur API 37 a accepté une installation de mise à jour par-dessus un APK signé avec l'ancienne clé. Le test local de démarrage reste bloqué par un APK assemblé avec des bibliothèques natives réutilisées ; la CI doit effectuer un build natif propre. Voir [la session 015](sessions/015-production-upgrade-signature.md).

Les quatre secrets de signature de production sont enregistrés dans les secrets Actions du dépôt GitHub. La CI de la PR #4 a franchi l’installation Yarn sous Node 22, puis a échoué pendant `android-actions/setup-android@v3` : son ensemble de paquets par défaut demandait le paquet obsolète `tools`. Le workflow demande désormais explicitement les paquets Android 35 et NDK 27. Voir [la session 014](sessions/014-ci-android-sdk.md).

Une nouvelle clé de signature a été créée localement pour la production et conservée dans `.private/release-signing/`, dossier ignoré par Git avec accès limité au propriétaire du poste et au processus de build. Les builds UAT et prod ont réussi avec la nouvelle configuration ; leurs signatures sont valides et distinctes. Voir [la décision 005](decisions/005-production-signing.md) et [la session 013](sessions/013-production-signing.md).

La [PR #4](https://github.com/heritsilavo/notes-md/pull/4) relie `feature/roadmap` à `develop` en brouillon. Babel sélectionne désormais le fichier indiqué par `ENVFILE` pour que les builds CI UAT et prod utilisent chacun leur configuration. La première CI a échoué pendant `yarn install` car `@supabase/supabase-js` exige Node 22 alors que le workflow fixait Node 18 ; le workflow et `package.json` ont été alignés sur Node 22 minimum. Une nouvelle CI est attendue. La publication cible une release GitHub avec APK. Voir [les sessions 011](sessions/011-ci-environments.md) et [012](sessions/012-ci-node.md).

Les APK release `dev`, `uat` et `prod`, ainsi que l’AAB `prod`, ont été assemblés localement avec leurs fichiers d’environnement respectifs. L’APK UAT release démarre sur émulateur et ouvre Mes roadmaps. Le fichier `.env` initial a été restauré. La compilation C++ a réutilisé les bibliothèques déjà présentes. Lors de ces premiers builds, la configuration `release` utilisait encore la clé debug ; elle a ensuite été corrigée pour prod. Le test global `App.test.tsx` et cinq erreurs TypeScript Supabase restent ouverts. Voir [la session 010](sessions/010-release-builds.md).

La migration v5 vers v6 a été vérifiée avec WatermelonDB sur l’émulateur Android dans l’installation isolée `com.notemd.uat`. La base v5 contenait une note avec identifiants local et distant distincts et une opération en attente. Après lancement, redémarrage et lecture de SQLite avec son journal WAL, la base était en v6, son intégrité était correcte et les deux enregistrements étaient conservés. Sur cette même installation, un cycle de dépendances a été refusé, une étape dépendante a été bloquée avant son prérequis, puis la suppression de ce prérequis a nettoyé la référence et permis le démarrage de l’étape. L’état a persisté après redémarrage. Voir [la session 009](sessions/009-android-migration-dependencies.md).

Les roadmaps permettent la modification et la suppression des étapes. Les prérequis sont enregistrés dans `dependencies`, validés contre les cycles et vérifiés avant de commencer une étape. Les anciennes étapes sans graphe conservent leur ordre implicite. Les branches et jonctions sont tracées entre les cartes mesurées. Les fenêtres Roadmap de saisie et de confirmation sont personnalisées. Les huit tests Roadmap passent. Un APK devDebug a été installé sur émulateur avec réutilisation des bibliothèques natives. Une roadmap temporaire a confirmé la jonction et le blocage du démarrage avant achèvement des prérequis, puis a été supprimée.

AUTH-03 ajoute le stockage Keychain/Android Keystore de la session Supabase avec migration depuis AsyncStorage, ainsi qu'un verrou biométrique facultatif au redémarrage. La restauration de session a été validée sur l'émulateur ; l'utilisateur confirme maintenant que l'empreinte fonctionne en prod. Voir [la décision 007](decisions/007-biometric-session.md), [la session 020](sessions/020-auth-biometric.md), la [session 023](sessions/023-auth-keychain-sharing-emulator.md) et la [session 030](sessions/030-production-validation.md).

Les lectures distantes AUTH-04 restent protégées par session/RLS ; le mode local hors connexion et la file d'écritures restent en place. Le partage lecture/modification et le transfert précédemment décrits ci-dessous sont remplacés par l'envoi d'une copie indépendante. La migration et le flux de copie sont déclarés validés en dev, UAT et prod par l'utilisateur ; voir la mise à jour du 16 décembre en tête de ce document.

L’APK devDebug de la refonte précédente a été installé et parcouru sur émulateur selon la passation de décembre. Le build réutilisait les bibliothèques natives déjà compilées. Le compte rendu 006 décrit un état antérieur à cette installation.

Étape 1.4 — [APK devDebug assemblé et signé](sessions/006-build-android.md) avec réutilisation des bibliothèques natives. Recompilation C++ et validation sur appareil encore ouvertes.

Mise à jour — [Migration v5 vers v6](sessions/003-migration-v6.md) enregistrée et vérifiée sur SQLite temporaire, puis sur Android. Cinq erreurs TypeScript préexistantes dans remote-notes-services.ts.

Audit de `feature/roadmap` au commit `3c965beb613e4f7461225e8b129c4dc70b233470`. Au départ, seul `AGENT.md` était non suivi. Aucun écart indexé ou suivi.

Le code expose le CRUD de notes, le Markdown, la recherche, les filtres, la file hors ligne, la comparaison et les roadmaps locales. La convergence local/distant et la restauration restent à vérifier. L’authentification et les notifications ne sont pas raccordées aux parcours observés.

Blocage local observé pour npm et Yarn via NVM4306. Builds, tests, lint et vérification TypeScript à exécuter dans une prochaine intervention. Priorités dans le [catalogue des constats](audit/full-audit.md).
