# src/components/RoadmapDetailScreen/RoadmapDetailScreen.tsx

Charge les étapes, permet l’ajout et le changement de statut. Lignes 20–93 pour mutations, 95–204 pour interface.

- Lignes parcourues par inventaire automatique 341.
- Imports et dépendances textuels `react`, `react-native`, `@react-navigation/native`, `../../types/enum-route-names`, `../../types/root-stack-param-list`, `../../types/model/roadmap`, `../../constants/colors`, `../../services/watermelon-roadmap-node-service`, `./RoadmapNodeItem`, `../Loading/Loading`, `react-native-paper`.
- Importateurs résolus `App.tsx`.
- Exports déclarés repérés `20:RoadmapDetailScreen`.
- Symboles repérés et lignes `13:RoadmapDetailRouteProp`, `15:RoadmapDetailScreenProps`, `20:RoadmapDetailScreen`, `26:showDialog`, `27:hideDialog`, `30:loadNodes`, `33:allNodes`, `52:handleGoBack`, `56:handleAddNode`, `61:handleConfirmAddNode`, `79:handleToggleNodeStatus`, `88:completedCount`, `89:progress`, `206:styles`.
- Composants JSX `Button`, `Dialog`, `Loading`, `ParamListBase`, `Portal`, `RoadmapNodeItem`, `SafeAreaView`, `ScrollView`, `Text`, `TextInput`, `TouchableOpacity`, `View`.
- Effets repérés `useEffect(`, `useFocusEffect(`, `console.`.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../../../full-audit.md).

