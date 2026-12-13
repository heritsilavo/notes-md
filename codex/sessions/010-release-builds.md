# Builds release et préparation de la pull request — 13 décembre 2026

Objectif : assembler les variantes Android `dev`, `uat` et `prod`, puis préparer la pull request vers `develop` en vue d’une publication.

Contexte Git : branche `feature/roadmap`, commit initial `f401ce8768a1fc78b7d21155aad49e25282db195`, index vide. Seul le fichier vide `AGENT.md` était non suivi. Aucun fichier de configuration Android n’a été modifié.

Résultats des builds : `assembleDevRelease`, `assembleUatRelease`, `assembleProdRelease` et `bundleProdRelease` ont réussi. Les quatre artefacts sont présents sous `android/app/build/outputs/`. Chaque variante a été construite après copie de son propre `.env.*` dans `.env`. Les trois fichiers source diffèrent, ainsi que leurs bundles JavaScript. Le fichier `.env` initial a été restauré et sa concordance vérifiée par empreinte sans afficher son contenu. Le premier essai hors ligne a échoué car Android Lint n’était pas en cache. La dépendance a été récupérée lors du build suivant.

Validation sur émulateur : installation et lancement de l’APK `uatRelease`, ouverture de l’accueil puis de Mes roadmaps. L’application UAT de test a ensuite été désinstallée. Aucune donnée de `com.notemd.dev` n’a été modifiée.

Limites de validation : les tâches `buildCMake` ont été désactivées par un script Gradle temporaire externe au dépôt et les bibliothèques natives existantes ont été réutilisées. Le build C++ complet reste à faire. La configuration `release` signe actuellement avec `signingConfigs.debug`. Seul `debug.keystore` est présent dans `android/app`. La chaîne CI construit UAT et prod sur une PR vers `develop`, puis crée une release UAT et un brouillon prod sur push dans `develop`.

Contrôles supplémentaires : les huit tests Roadmap passent. La suite globale échoue au chargement d’un export ESM de React Navigation dans `App.test.tsx`. TypeScript signale cinq erreurs préexistantes dans `remote-notes-services.ts`. Une publication prod exige de résoudre la signature de release et de préciser la destination de distribution. Les secrets et valeurs d’environnement n’ont pas été affichés.
