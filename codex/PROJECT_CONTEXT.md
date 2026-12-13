# Contexte du projet

NoteMD (module natif et package `Notemd`) est une application mobile personnelle de prise de notes Markdown. La stack déclarée comprend React Native CLI 18, RN 0.79.2, React 19.0.0, TypeScript 5.0.4, React Navigation 7, React Native Paper, WatermelonDB SQLite et Supabase. Android et iOS sont présents. La CI du dépôt cible Android.

`index.js` enregistre `App.tsx`. Les écrans résident dans `src/components`, les DTO dans `src/types`, la persistance et l’accès distant dans `src/database`, `src/models` et `src/services`. `HomeScreen` charge les notes locales. L’éditeur gère la lecture, le Markdown, la sauvegarde et la comparaison. La file locale conserve les opérations hors ligne. Les roadmaps et leurs étapes sont locales.

Yarn Classic est le chemin utilisé par la CI. Gradle 8.14 déclare les flavors `dev`, `uat`, `prod`. Babel lit `.env` et Metro transforme les SVG. Consulter les [commandes de build](build/build-commands.md) avant de sélectionner un environnement.
