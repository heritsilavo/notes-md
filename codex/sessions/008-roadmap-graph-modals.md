# Graphe Roadmap et fenêtres personnalisées — 13 décembre 2026

Objectif : tracer les relations entre étapes et améliorer les fenêtres de saisie et de confirmation.

Contexte Git : branche `feature/roadmap`, commit `3c965beb613e4f7461225e8b129c4dc70b233470`, index vide au début. Les travaux locaux ont été préservés. Aucun commit ni push.

Fichiers concernés : `src/components/RoadmapDetailScreen/RoadmapGraph.tsx`, `RoadmapDetailScreen.tsx`, `RoadmapNodeItem.tsx`, `src/components/RoadmapModal.tsx`, `src/components/RoadmapListScreen/RoadmapListScreen.tsx`, `__tests__/RoadmapInteractions.test.js`, `codex/features/roadmaps.md`, `codex/PROJECT_STATUS.md` et ce compte rendu.

Décisions : le graphe place les étapes d’un niveau en colonnes. Chaque carte est mesurée après disposition et les liens SVG suivent ses prérequis réels, y compris lorsque la relation traverse plusieurs niveaux. Le graphe est défilable horizontalement lorsque les branches sont nombreuses. Une fenêtre commune sert à la saisie et aux confirmations de suppression. Les erreurs de service continuent d’utiliser l’alerte native.

Vérifications : huit tests Roadmap réussis. TypeScript signale seulement les cinq erreurs connues de `remote-notes-services.ts`. ESLint ciblé donne zéro erreur et 17 avertissements. `git diff --check` réussit avec des avertissements de fins de ligne Windows. L’APK devDebug a été assemblé en 58 secondes à partir des bibliothèques natives précédemment compilées, installé avec `adb install -r` et lancé sur `emulator-5554`. La fenêtre de modification d’étape et celle de suppression de roadmap ont été inspectées. Une roadmap temporaire `QAgraph1213` a été créée avec deux racines et une étape dépendant des deux. Le rendu de jonction et le refus de démarrer cette étape avant ses prérequis ont été constatés. La roadmap temporaire a été supprimée, puis la liste indiquait à nouveau une roadmap.

Vérifications restantes : build C++ natif complet, test Android sur un graphe de nombreuses branches et contrôle sur iOS. Aucun schéma ni dépendance logicielle n’a été modifié.
