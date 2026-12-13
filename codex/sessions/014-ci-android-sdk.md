# Paquets Android de la CI — 13 décembre 2026

Objectif : débloquer la CI de la PR #4 après installation réussie des dépendances Yarn.

Contexte Git : branche `feature/roadmap`, commit initial `0529970`, index vide. Seul `AGENT.md` était non suivi et a été préservé. L’utilisateur a ajouté les quatre secrets de signature dans GitHub Actions ; leurs noms ont été vérifiés sans accéder à leurs valeurs.

Fichiers concernés : `.github/workflows/build.yml`, `codex/PROJECT_STATUS.md` et ce compte rendu.

Résultat observé : le job GitHub Actions #26 a échoué dans `android-actions/setup-android@v3` avec `Failed to find package 'tools'`. Le paquet Android `tools` n’est plus servi. Le workflow demande maintenant explicitement `platform-tools`, `platforms;android-35`, `build-tools;35.0.0` et `ndk;27.1.12297006`, alignés sur `android/build.gradle`. Aucune version de dépendance applicative n’a changé.

Vérifications restantes : nouvelle exécution CI, signature prod et artefacts CI, installation de l’APK prod, sauvegarde durable de la clé, recompilation C++ complète et publication GitHub. Les échecs globaux Jest/TypeScript sont consignés dans la session 010.
