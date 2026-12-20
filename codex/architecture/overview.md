# Architecture

Organisation par fonctionnalité : `src/app` assemble l’application, ses providers et sa navigation; `src/modules/notes` et `src/modules/roadmaps` contiennent leurs écrans et composants propres. Les composants orchestrent des services sous forme d’objets et manipulent des DTO. WatermelonDB isole les modèles décorés et les écritures SQLite, tandis que `RemoteNoteService` isole Supabase. Le métier de synchronisation reste distribué entre accueil, éditeur, carte et file. Les routes transportent parfois des DTO entiers, ce qui peut créer des instantanés obsolètes.

Les déclarations de modules se trouvent dans `src/modules/<id>/module.ts`. `AppModuleRegistry` valide les identifiants, routes et routes d’entrée, puis fournit les écrans à la navigation et les applications à AppSwitcher. L’ajout d’un module consiste à créer sa frontière fonctionnelle puis à l’ajouter à `src/app/modules/appModules.ts`; les routes doivent aussi être déclarées dans les types de navigation partagés.

`ConnectionStateProvider` est défini dans `src/app/connection`; l’assemblage des providers et la navigation sont séparés. Les hooks de rafraîchissement de Notes restent exportés depuis HomeScreen et doivent être déplacés vers un contrat de module partagé lors d’une évolution qui supprimera ce couplage. Les fonctions de mapping sont répétées dans le CRUD et les erreurs distantes mélangent exceptions et valeurs sentinelles. Les services de données n’ont pas été scindés dans cette refactorisation afin de préserver leur comportement transactionnel sans tests de contrat suffisants.

Voir les [diagrammes](diagrams.md), le [démarrage](application-lifecycle.md) et le [flux de données](data-flow.md).
