# Plan — architecture modulaire et refactorisation

Branche : `feature/refactorisation` depuis `develop` (`446c241`).
Objectif : permettre d’ajouter une application métier par un module enregistré, avec des responsabilités lisibles, des fichiers courts et des comportements couverts par tests, sans modifier les données ou les parcours utilisateur.

## Règles de conception

- Garder React Native, React Navigation, WatermelonDB et Supabase; aucune dépendance nouvelle sans nécessité démontrée.
- Organiser le code par fonctionnalité sous `src/modules/`, et laisser dans `src/app/` l’assemblage transversal (providers, registre, navigation).
- Employer le registre de modules comme point d’extension. Chaque module déclare son identifiant, son libellé, sa route d’entrée et ses écrans; l’assemblage crée les routes à partir des déclarations.
- Utiliser un registre/fabrique uniquement pour la composition des modules et les stratégies déclaratives pour leurs routes d’entrée. Ne pas introduire de classes ou de patterns GoF sans responsabilité réelle.
- Garder l’accès aux données dans les services existants et préserver les DTO, noms de colonnes, identifiants locaux/distants et migrations.
- Viser des fichiers d’écran/service d’environ 250 lignes au plus; tolérer une exception lorsqu’une extraction rendrait les responsabilités moins claires, et la documenter.
- Faire une étape à la fois, exécuter les tests ciblés après chaque déplacement significatif, puis la suite complète.

## Étapes

### 0. Établir le point de départ — terminé

- [x] Vérifier branche, commit, index et fichiers locaux; conserver `AGENT.md` non suivi.
- [x] Relever la structure, les routes, les dépendances, les fichiers longs et les tests existants.
- [x] Lancer Jest, TypeScript et ESLint avant changement.
- [x] Distinguer les défauts de départ : Jest 2 suites en échec (régression AppSwitcher dans les mocks et transformation ESM de React Navigation), TypeScript 6 erreurs existantes dans `remote-notes-services.ts`, ESLint 15 erreurs et 797 avertissements.

### 1. Stabiliser les tests de base

- [x] Corriger le mock AppSwitcher du test Roadmap, sans mocker sa logique métier.
- [x] Isoler le test d’assemblage App avec des mocks des frontières natives, sans transformer inutilement tous les modules natifs.
- [x] Obtenir la suite Jest verte avant de modifier l’architecture.

### 2. Extraire le runtime de l’application

- [x] Réduire `App.tsx` à l’entrée RN, au polyfill et aux exports publics nécessaires.
- [x] Extraire `ConnectionStateProvider` et `useConnectionState` pour supprimer les imports de composants vers `App.tsx`.
- [x] Séparer le montage des providers de l’arbre de navigation, préserver leur ordre et le verrou biométrique.
- [x] Mettre à jour les imports et tests de démarrage.

### 3. Définir les contrats et le registre des modules

- [x] Ajouter les types de module et déclarations d’écrans dans `src/app/modules/`.
- [x] Déclarer Notes et Roadmaps dans leurs dossiers `src/modules/notes/` et `src/modules/roadmaps/`.
- [x] Centraliser la liste des modules dans un registre qui valide les identifiants, routes d’entrée et doublons.
- [x] Faire dériver le menu AppSwitcher et la pile de navigation du registre.
- [x] Ajouter des tests du registre, des entrées et du routage des deux modules.

### 4. Clarifier les frontières fonctionnelles

- [x] Déplacer les écrans, composants propres et styles dans le module propriétaire.
- [x] Séparer la route transversale d’authentification des routes Notes et Roadmaps.
- [x] Rendre explicite l’unique frontière de typage dynamique du registre, limitée aux composants d’écran déclarés.
- [x] Documenter la convention pour ajouter un nouveau module avec les seuls points d’enregistrement nécessaires.

### 5. Réduire les grands fichiers par responsabilité

- [x] Extraire les transformations Markdown et la continuation de listes de l’éditeur dans des fonctions pures testées.
- [x] Extraire le formulaire d’édition d’étape Roadmap en composant contrôlé, séparé de l’orchestration d’écriture.
- [x] Déplacer les responsabilités d’écran dans les frontières fonctionnelles Notes et Roadmaps; les composants visuels dédiés incluent Header, FormattingToolbar, MarkdownViewer, RoadmapGraph, RoadmapNodeItem et les modales NoteItem.
- [x] Garder les transactions, propriétaires, identifiants et reprises hors ligne inchangés; ne pas scinder les services de stockage sans tests de contrat adaptés.
- [x] Documenter comme dette les grands écrans/services dont le découpage additionnel couplerait la présentation à l’état ou aux transactions. La limite de 250 lignes est une cible, pas encore atteinte pour tous les fichiers.
- [x] Suivi après build : découper NotesList en contrôles UI, préférences persistées, tri pur et rendu; ajouter tests de tri.
- [x] Découper WaitingActionList en orchestration, carte, dialogues et présentation pure des actions; couvrir les libellés, icônes et couleurs des trois types.

### 6. Vérification finale et documentation

- [x] Ajouter des tests ciblés pour les transformations d’édition et garder les tests de parcours existants.
- [x] Exécuter Jest complet, TypeScript, ESLint ciblé et tenter le build Android devDebug.
- [x] Corriger les régressions introduites par la refactorisation; consigner séparément les erreurs préexistantes qu’on ne peut corriger sans changer le contrat Supabase.
- [x] Mettre à jour l’architecture et une décision décrivant l’extension par registre.
- [x] Vérifier `git diff --check`, le statut final et préserver `AGENT.md`.
- [x] Compléter le compte rendu de session avec les résultats réels et limites des vérifications.

## Point de départ des vérifications

- `jest --runInBand` : 2 suites en échec, 6 tests réussis, 2 échecs (nouveau AppSwitcher non inclus dans les mocks de Roadmap; ESM React Navigation non transformé par Jest).
- `tsc --noEmit` : 6 erreurs TS2322/TS2345/TS2339 dans `src/services/remote-notes-services.ts`.
- `eslint .` : 15 erreurs, 797 avertissements; la majorité se trouve dans le code antérieur à ce chantier.

## Vérifications à la fin du chantier

- Jest : 4 suites et 19 tests réussis.
- ESLint ciblé sur `src/app`, `src/modules` et `__tests__` : aucune erreur.
- `tsc --noEmit` : les mêmes six erreurs Supabase préexistantes dans `remote-notes-services.ts`, sans erreur dans les nouveaux fichiers.
- Android devDebug : build réussi avec Java 17, Node NVM explicite, émulateur x86_64 et `newArchEnabled=false`; l’APK a été installé et lancé sur `emulator-5554`. Les logs montrent le démarrage React Native et l’initialisation SQLite v6. La configuration native par défaut n’a pas été validée : elle heurte la limite Windows de longueur de chemin pendant CMake.
- Jest après l’extraction NotesList : 5 suites, 21 tests réussis.
- Jest après le découpage de WaitingActionList : 6 suites, 25 tests réussis.
- ESLint ciblé après l’extraction : aucune erreur.
- TypeScript reste limité aux six erreurs préexistantes Supabase dans `remote-notes-services.ts`.
