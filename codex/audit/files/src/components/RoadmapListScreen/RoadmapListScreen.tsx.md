# src/components/RoadmapListScreen/RoadmapListScreen.tsx

Lit les roadmaps et calcule leur progression. Lignes 24–63 pour chargement, 65–126 pour interface et navigation.

- Lignes parcourues par inventaire automatique 189.
- Imports et dépendances textuels `react`, `react-native`, `@react-navigation/native`, `../../types/enum-route-names`, `../../types/root-stack-param-list`, `../../types/model/roadmap`, `../../constants/colors`, `./RoadmapListItem`, `../../services/watermelon-roadmap-service`, `../../services/watermelon-roadmap-node-service`, `../Loading/Loading`.
- Importateurs résolus `App.tsx`.
- Exports déclarés repérés `24:RoadmapListScreen`.
- Symboles repérés et lignes `13:RoadmapListRouteProp`, `15:RoadmapListScreenProps`, `20:RoadmapWithProgress`, `24:RoadmapListScreen`, `28:loadRoadmaps`, `31:allRoadmaps`, `34:roadsWithProgress`, `36:nodes`, `37:completedCount`, `38:progress`, `65:handleRoadmapPress`, `72:handleCreateRoadmap`, `76:handleGoBack`, `129:styles`.
- Composants JSX `Loading`, `ParamListBase`, `RoadmapListItem`, `SafeAreaView`, `ScrollView`, `Text`, `TouchableOpacity`, `View`.
- Effets repérés `useEffect(`, `useFocusEffect(`, `navigation.navigate`, `console.`.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../../../full-audit.md).

