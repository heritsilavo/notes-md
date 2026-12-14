# Migration et dépendances sur Android — 13 décembre 2026

Objectif : vérifier la migration v5 vers v6 et la cohérence des relations entre étapes sur Android réel avec WatermelonDB.

Contexte Git : branche `feature/roadmap`, commit initial `c2c3c8f060a445caee851d97510184a543a44e54`, index vide et seul `AGENT.md` non suivi. Les données de l’application `com.notemd.dev` ont été préservées.

Fichiers concernés : `scripts/check-android-migration-v6.cjs`, `codex/PROJECT_STATUS.md`, `codex/decisions/004-roadmap-dependencies.md` et ce compte rendu. Aucun changement au schéma ni au service.

Méthode : un APK `uatDebug` a été assemblé avec les bibliothèques natives déjà compilées. Une base SQLite v5 jetable a été créée avec le schéma du commit `c598c88`, une note et une opération en attente. Elle a été placée dans l’espace de données neuf de `com.notemd.uat`. Le lancement de l’application a exécuté la migration WatermelonDB. La base principale, son journal WAL et son fichier SHM ont été copiés ensemble pour inspection. Une lecture du seul fichier principal pouvait encore indiquer v5 tant que les écritures restaient dans le WAL.

Résultats : version 6, `integrity_check` valide, tables `roadmaps` et `roadmap_nodes` présentes, note conservée avec identifiants local et distant distincts, opération en attente conservée. Une roadmap de test avec `Alpha` et `Beta` a confirmé le blocage de `Beta` avant l’achèvement de `Alpha`. L’ajout de `Beta` comme prérequis de `Alpha` a été refusé pour cycle. La suppression de `Alpha` a retiré sa référence de `Beta`. `Beta` a alors pu passer « En cours ». Après redémarrage, l’interface et SQLite confirmaient une seule étape `Beta`, son statut et ses prérequis vides. L’installation `uat` et le fichier injecté sur l’émulateur ont été supprimés après le test.

Vérifications exécutées : `node scripts/check-migration-v6.cjs` réussi, 8 tests Roadmap réussis et `git diff --check` réussi. TypeScript conserve les cinq erreurs préexistantes dans `remote-notes-services.ts`.

Vérifications restantes : recompilation C++ native complète et validation sur iOS. Le build `uatDebug` a d’abord échoué sur les accès Gradle et Kotlin, puis a réussi avec compilation Kotlin dans le processus Gradle et un seul worker. Aucun paramètre Gradle du dépôt n’a été modifié.
