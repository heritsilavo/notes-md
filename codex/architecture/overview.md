# Architecture

Organisation par responsabilités avec sous-dossiers UI par écran. Les composants orchestrent des services sous forme d’objets et manipulent des DTO. WatermelonDB isole les modèles décorés et les écritures SQLite, tandis que `RemoteNoteService` isole Supabase. Le métier de synchronisation reste distribué entre accueil, éditeur, carte et file. Les routes transportent parfois des DTO entiers, ce qui peut créer des instantanés obsolètes.

Les imports de `useConnectionState` depuis `App` et des hooks de rafraîchissement depuis `HomeScreen` vers leurs descendants introduisent des cycles d’import. Les Context sont lus dans le rendu. Toute extraction doit conserver leur périmètre et leur ordre de montage. Les fonctions de mapping sont répétées dans le CRUD et les erreurs distantes mélangent exceptions et valeurs sentinelles.

Voir les [diagrammes](diagrams.md), le [démarrage](application-lifecycle.md) et le [flux de données](data-flow.md).
