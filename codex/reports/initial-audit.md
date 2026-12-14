# NoteMD · Rapport d’audit initial

9 décembre 2026 · `feature/roadmap` · `3c965beb613e4f7461225e8b129c4dc70b233470`

## Résumé exécutif

NoteMD est une application personnelle de notes Markdown avec persistance SQLite et synchronisation Supabase. Le dernier commit ajoute des roadmaps locales. L’audit statique remonte trois risques immédiats pour les données. Le schéma passe de v5 à v6 sans migration déclarée, plusieurs appels distants peuvent échouer sans empêcher une suite locale, et une branche de comparaison utilise l’identifiant distant pour une écriture locale. Le build Windows reste à valider. NVM bloque l’exécution de npm et de Yarn sur la machine inspectée.

## Application et architecture

React Native CLI 18, RN 0.79.2, React 19.0.0, TypeScript 5.0.4, React Navigation, WatermelonDB, Supabase et React Native Paper. Android et iOS sont versionnés. Les écrans utilisent des services et DTO communs, avec des Context pour réseau, refresh et mode d’édition. Home, NoteEditor, WaitingActions, CompareNoteScreen et les trois écrans de roadmap forment une stack simple. Le CRUD de notes, l’éditeur et la lecture Markdown, les filtres et la hiérarchie sont présents. Les roadmaps et étapes sont locales. La convergence offline/cloud demande encore des tests.

- [Architecture et démarrage](../architecture/overview.md)
- [Fonctionnalités](../features/index.md)
- [Stockage et intégrité](../documentation/storage.md)

## Build et environnement

Gradle 8.14, SDK 35 et NDK 27.1.12297006. Hermes et New Architecture activés en configuration Android. Flavors dev, uat et prod. La CI utilise JDK 17, Node 18.18.0 et Yarn frozen. Windows expose Node 26.14.0 et Java 25.0.5.1, avec le SDK 35 et l’ADB fonctionnel. Aucun build n’a été exécuté. La configuration release utilise une signature debug. iOS cible 15.1 avec CocoaPods et un projet Xcode. Sa résolution réelle reste à établir sur macOS.

- [Configuration Windows](../build/environment.md)
- [Guide de build](../build/build-commands.md)
- [Configuration iOS](../build/ios.md)

## Git et dépendances

La branche de roadmap partage sa pointe avec la référence distante locale. Develop local est un commit devant origin/develop. L’historique montre d’abord l’automatisation de la distribution, ensuite les relations de notes puis les roadmaps. Le workflow est le fichier le plus souvent touché dans le relevé. Yarn est utilisé en CI et deux lockfiles sont versionnés, avec des résolutions à réconcilier selon la gestion de dépendances choisie.

- [Historique](../git/history.md)
- [Dépendances directes et transitives ciblées](../audit/dependencies.md)

## Qualité, sécurité, performance et tests

Points forts observés. Services locaux distincts, DTO explicites, pile de navigation compacte, confirmation sur certaines opérations et chemins hors ligne visibles. Les usages SQLite et Supabase réunissent néanmoins plusieurs écritures indépendantes. Les échecs entre ces étapes constituent le premier risque de régression. Les autres sujets comprennent la déduplication par titre, les lectures complètes sur gros volumes, la répétition des chargements roadmap, la journalisation d’instantanés et l’isolation RLS à confirmer. L’unique test repéré monte App. Ni couverture ni résultat d’exécution mesuré.

- [Constats et gravité](../audit/full-audit.md)
- [Tests](../audit/testing.md)
- [Sécurité](../audit/security.md)
- [Performances](../audit/performance.md)

## Roadmap proposée

1. Rétablir l’environnement Windows et produire des sorties reproductibles.
2. Sécuriser le traitement des échecs distants et la résolution par identifiant.
3. Valider la migration v5→v6 et garantir récupération et rejeu durable.
4. Clarifier types, mappings et contrats d’erreur.
5. Mesurer puis optimiser les lectures et rendus ciblés.
6. Séparer progressivement orchestration et UI sous protection des tests.
7. Valider les tests de production, la signature, la CI et iOS.

## Couverture et limites

163 fichiers individuels inventoriés. 117 fiches textuelles issues d’une lecture automatisée intégrale, dont 65 sous src/. L’analyse sémantique manuelle des fichiers secondaires reste partielle. Aucune exécution de build, de test ou de déploiement, aucun appel au dépôt distant ou au backend. L’inventaire motive les exclusions et la progression précise les vérifications restantes.

- [Inventaire](../audit/file-inventory.md)
- [Progression](../AUDIT_PROGRESS.md)
