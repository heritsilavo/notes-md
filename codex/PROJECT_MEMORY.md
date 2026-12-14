# Mémoire du projet

- Préserver les noms de colonnes français et les deux identifiants de note. Revoir les mappings DTO/SQLite/Supabase avant toute modification commune.
- Conserver les conventions d’écrans en PascalCase et de services en kebab-case. Les noms historiques font partie des imports actuels.
- `notesApp` contient quatre collections et son schéma est à la version 6. Valider en priorité la mise à niveau d’une base de version 5 contenant des données.
- Les flavors Gradle et la sélection Babel de `.env` sont deux mécanismes distincts. Les ressources locales ignorées et le fichier initial `AGENT.md` appartiennent au développeur.
- Historique local et intention écrite sont des sources distinctes. La documentation web décrit notamment des ambitions d’authentification, notifications et historique qui demandent une vérification séparée.
- Vérifications ouvertes dans [l’état](PROJECT_STATUS.md) et les [décisions](decisions/README.md).
