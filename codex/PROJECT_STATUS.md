# État au 13 décembre 2026

Les quatre secrets de signature de production sont enregistrés dans les secrets Actions du dépôt GitHub. La CI de la PR #4 a franchi l’installation Yarn sous Node 22, puis a échoué pendant `android-actions/setup-android@v3` : son ensemble de paquets par défaut demandait le paquet obsolète `tools`. Le workflow demande désormais explicitement les paquets Android 35 et NDK 27. Voir [la session 014](sessions/014-ci-android-sdk.md).

Une nouvelle clé de signature a été créée localement pour la production et conservée dans `.private/release-signing/`, dossier ignoré par Git avec accès limité au propriétaire du poste et au processus de build. Les builds UAT et prod ont réussi avec la nouvelle configuration ; leurs signatures sont valides et distinctes. Voir [la décision 005](decisions/005-production-signing.md) et [la session 013](sessions/013-production-signing.md).

La [PR #4](https://github.com/heritsilavo/notes-md/pull/4) relie `feature/roadmap` à `develop` en brouillon. Babel sélectionne désormais le fichier indiqué par `ENVFILE` pour que les builds CI UAT et prod utilisent chacun leur configuration. La première CI a échoué pendant `yarn install` car `@supabase/supabase-js` exige Node 22 alors que le workflow fixait Node 18 ; le workflow et `package.json` ont été alignés sur Node 22 minimum. Une nouvelle CI est attendue. La publication cible une release GitHub avec APK. Voir [les sessions 011](sessions/011-ci-environments.md) et [012](sessions/012-ci-node.md).

Les APK release `dev`, `uat` et `prod`, ainsi que l’AAB `prod`, ont été assemblés localement avec leurs fichiers d’environnement respectifs. L’APK UAT release démarre sur émulateur et ouvre Mes roadmaps. Le fichier `.env` initial a été restauré. La compilation C++ a réutilisé les bibliothèques déjà présentes. Lors de ces premiers builds, la configuration `release` utilisait encore la clé debug ; elle a ensuite été corrigée pour prod. Le test global `App.test.tsx` et cinq erreurs TypeScript Supabase restent ouverts. Voir [la session 010](sessions/010-release-builds.md).

La migration v5 vers v6 a été vérifiée avec WatermelonDB sur l’émulateur Android dans l’installation isolée `com.notemd.uat`. La base v5 contenait une note avec identifiants local et distant distincts et une opération en attente. Après lancement, redémarrage et lecture de SQLite avec son journal WAL, la base était en v6, son intégrité était correcte et les deux enregistrements étaient conservés. Sur cette même installation, un cycle de dépendances a été refusé, une étape dépendante a été bloquée avant son prérequis, puis la suppression de ce prérequis a nettoyé la référence et permis le démarrage de l’étape. L’état a persisté après redémarrage. Voir [la session 009](sessions/009-android-migration-dependencies.md).

Les roadmaps permettent la modification et la suppression des étapes. Les prérequis sont enregistrés dans `dependencies`, validés contre les cycles et vérifiés avant de commencer une étape. Les anciennes étapes sans graphe conservent leur ordre implicite. Les branches et jonctions sont tracées entre les cartes mesurées. Les fenêtres Roadmap de saisie et de confirmation sont personnalisées. Les huit tests Roadmap passent. Un APK devDebug a été installé sur émulateur avec réutilisation des bibliothèques natives. Une roadmap temporaire a confirmé la jonction et le blocage du démarrage avant achèvement des prérequis, puis a été supprimée.

L’APK devDebug de la refonte précédente a été installé et parcouru sur émulateur selon la passation de décembre. Le build réutilisait les bibliothèques natives déjà compilées. Le compte rendu 006 décrit un état antérieur à cette installation.

Étape 1.4 — [APK devDebug assemblé et signé](sessions/006-build-android.md) avec réutilisation des bibliothèques natives. Recompilation C++ et validation sur appareil encore ouvertes.

Mise à jour — [Migration v5 vers v6](sessions/003-migration-v6.md) enregistrée et vérifiée sur SQLite temporaire, puis sur Android. Cinq erreurs TypeScript préexistantes dans remote-notes-services.ts.

Audit de `feature/roadmap` au commit `3c965beb613e4f7461225e8b129c4dc70b233470`. Au départ, seul `AGENT.md` était non suivi. Aucun écart indexé ou suivi.

Le code expose le CRUD de notes, le Markdown, la recherche, les filtres, la file hors ligne, la comparaison et les roadmaps locales. La convergence local/distant et la restauration restent à vérifier. L’authentification et les notifications ne sont pas raccordées aux parcours observés.

Blocage local observé pour npm et Yarn via NVM4306. Builds, tests, lint et vérification TypeScript à exécuter dans une prochaine intervention. Priorités dans le [catalogue des constats](audit/full-audit.md).
