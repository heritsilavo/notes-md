# Reprise du build dev en CI — 14 décembre 2026

Objectif : permettre à la CI de construire les trois flavors demandés après un échec de téléchargement d'une dépendance Gradle.

Contexte Git : branche `feature/roadmap`, HEAD initial `2182c2c`, index vide ; seul `AGENT.md` est non suivi et a été préservé.

Fichiers concernés : `.github/workflows/build.yml`, `codex/PROJECT_STATUS.md` et ce compte rendu.

Le workflow du commit initial a réussi la préparation, Yarn et le SDK Android, puis a échoué dans `assembleDevRelease` avant toute compilation applicative. Gradle n'a pas trouvé une dépendance publique du plugin de résolution de toolchain. Les deux workflows précédents avaient construit UAT et prod avec succès. La tentative de relancer uniquement le job via la connexion GitHub a reçu un refus 403.

Le build dev réessaie une fois avec `--refresh-dependencies` si la première commande échoue. Le fichier d'environnement reste sélectionné par `ENVFILE=.env.dev`. UAT, prod et la signature de transition ne sont pas modifiés.

Vérifications : le résultat de la nouvelle CI reste à observer. Aucun test sur navigateur, émulateur ou autre outil local n'a été exécuté après la nouvelle consigne de l'utilisateur. La description de la PR reste ancienne parce que la connexion GitHub refuse sa modification avec un code 403 ; l'utilisateur devra la mettre à jour manuellement si l'accès n'est pas rétabli.
