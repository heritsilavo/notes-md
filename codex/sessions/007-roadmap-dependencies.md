# Modification des étapes et prérequis — 13 décembre 2026

Objectif : permettre la modification et la suppression individuelle des étapes, ainsi que l’édition et l’activation de leurs relations de dépendance.

Contexte Git : branche `feature/roadmap`, commit `3c965beb613e4f7461225e8b129c4dc70b233470`, index vide au début. Les modifications locales de la refonte Roadmap ont été conservées. Aucun commit ni push.

Fichiers concernés : `src/types/model/roadmap.ts`, `src/models/RoadmapNodeModel.ts`, `src/services/watermelon-roadmap-node-service.ts`, `src/components/RoadmapDetailScreen/RoadmapDetailScreen.tsx`, `src/components/RoadmapDetailScreen/RoadmapNodeItem.tsx`, `__tests__/RoadmapInteractions.test.js`, `codex/features/roadmaps.md`, `codex/PROJECT_STATUS.md` et ce compte rendu.

Décisions : `dependencies = null` désigne une étape ancienne avec prédécesseur implicite selon l’ordre, tandis que `[]` désigne une racine explicite. Les références sont contrôlées dans la roadmap et les cycles sont rejetés avant écriture. Le passage de « À faire » à « En cours » exige tous les prérequis terminés. La suppression d’un nœud et le nettoyage de ses références sont réunis dans un batch WatermelonDB. Le rendu regroupe les étapes d’un même niveau et affiche leurs prérequis. Le tracé SVG des branches et jonctions reste à développer.

Vérifications exécutées : huit tests Roadmap réussis. TypeScript ne signale que les cinq erreurs déjà connues dans `remote-notes-services.ts`. ESLint ciblé donne zéro erreur et 35 avertissements. `git diff --check` ne signale aucune erreur, avec des avertissements de fins de ligne Windows.

Vérifications restantes : parcours Android sur une base existante, test natif WatermelonDB des dépendances et du batch de suppression, dessin des voies et jonctions entre branches, build natif complet.
