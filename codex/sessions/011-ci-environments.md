# Sélection des environnements en CI — 13 décembre 2026

Objectif : préparer la publication GitHub des APK en garantissant que les builds UAT et prod utilisent leurs propres variables.

Contexte Git : branche `feature/roadmap`, commit initial `275f28db4b1175009457f0d9307fb085c9bf2648`, index vide. Seul `AGENT.md` est non suivi et a été préservé. La PR #4 en brouillon vise `develop`.

Fichiers concernés : `babel.config.js`, `codex/PROJECT_STATUS.md` et ce compte rendu. Le workflow CI passe déjà `ENVFILE=.env.uat` et `ENVFILE=.env.prod`, mais Babel fixait le chemin à `.env`. Le chemin utilise maintenant `process.env.ENVFILE || '.env'`. Aucun secret ni fichier d’environnement n’a été modifié.

Vérification : une transformation Babel lancée dans trois processus distincts avec `ENVFILE` pointant vers dev, UAT et prod produit trois résultats distincts, comparés par empreintes HMAC temporaires sans afficher les variables ni le code transformé. Les builds release locaux et le parcours UAT sont décrits dans la session 010.

Restent à vérifier : résultat de la CI de la PR, compilation C++ native complète, signature de publication avec une clé de production et distribution de l’APK prod. Les tests globaux Jest et TypeScript présentent encore les échecs consignés dans la session 010.
