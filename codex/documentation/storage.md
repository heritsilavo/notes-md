# Stockage et intégrité

`notesApp` repose sur WatermelonDB SQLite v6, avec JSI activé sur iOS dans l’adaptateur. Les tables sont `notes`, `waiting_action`, `roadmaps` et `roadmap_nodes`. L’identifiant SQLite d’une note est indépendant de `supabase_id`. Dates converties entre chaînes ISO/DTO et timestamps locaux selon les champs. Catégories, relations et snapshots font intervenir JSON ou colonnes tableaux selon le stockage. Les liens de roadmap passent par `roadmap_id` et les liens de notes par `parents`/`enfants`.

La file contient type, note avec versions avant/après et changements, et timestamp. Les services d’écriture utilisent database.write, avec plusieurs transactions liées au même geste utilisateur. La déduplication de l’import utilise notamment le titre, et la résolution manuelle se fait dans CompareNoteScreen. La suppression logique de note et la purge permanente de file ont des effets différents sur une éventuelle récupération.

AsyncStorage est configuré comme stockage de session Supabase. Les fichiers SQL versionnés décrivent la table distante et une table historique. Leur déploiement et la restauration effective restent à vérifier. Aucun export ou sauvegarde utilisateur fonctionnel repéré. Après une purge locale, seules les copies distantes effectivement présentes peuvent servir à une récupération.
