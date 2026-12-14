# src/services/watermelon-roadmap-node-service.ts

CRUD local des étapes. Lignes 10–53 pour lectures, 55–148 pour écritures, 150–186 pour suppression, 192–209 pour statut.

- Lignes parcourues par inventaire automatique 209.
- Imports et dépendances textuels `../database/index`, `../models/RoadmapNodeModel`, `../types/model/roadmap`, `@nozbe/watermelondb`.
- Importateurs résolus `src/components/RoadmapDetailScreen/RoadmapDetailScreen.tsx`, `src/components/RoadmapListScreen/RoadmapListScreen.tsx`.
- Exports déclarés repérés `6:WatermelonRoadmapNodeService`.
- Symboles repérés et lignes `6:WatermelonRoadmapNodeService`, `10:getByRoadmapId`, `11:nodesCollection`, `12:nodes`, `33:getById`, `34:nodesCollection`, `36:node`, `55:create`, `56:nodesCollection`, `57:now`, `59:newNode`, `86:createBatch`, `87:nodesCollection`, `88:now`, `90:createdNodes`, `121:update`, `122:nodesCollection`, `123:node`, `125:updatedNode`, `150:delete`, `151:nodesCollection`, `152:node`, `162:deleteByRoadmapId`, `163:nodesCollection`, `164:nodes`, `178:clearAll`, `179:nodesCollection`, `180:nodes`, `192:toggleStatus`, `206:updatedNode`.
- Composants JSX `RoadmapNodeDTO`, `RoadmapNodeModel`.
- Effets repérés `database.write`, `console.`.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../../full-audit.md).

