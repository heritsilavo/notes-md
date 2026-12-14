# src/components/WaitingActionListScreen/WaitingActionListScreen.tsx

Consulte la file et retire une entrée sur confirmation. Lignes 24–86 pour chargement/actions, 88–232 pour liste et modales.

- Lignes parcourues par inventaire automatique 345.
- Imports et dépendances textuels `react`, `react-native`, `../../services/watermelon-waiting-action-service`, `../../types/model/waiting-action`, `../Loading/Loading`, `../CustomHeader/CustomHeader`, `../../constants/colors`, `react-native-paper`, `react-native-vector-icons/MaterialIcons`, `../../../App`, `@react-native-community/netinfo`.
- Importateurs résolus `App.tsx`.
- Exports déclarés repérés `24:WaitingActionListScreen`.
- Symboles repérés et lignes `14:ExtendedThemeColors`, `24:WaitingActionListScreen`, `30:connectionState`, `32:showModal`, `36:hideModal`, `38:showConfirmDialog`, `39:hideConfirmDialog`, `41:refreshWaitingActionsList`, `44:waitingActions`, `53:handleDeleteAction`, `66:getActionColor`, `75:getActionIcon`, `235:styles`.
- Composants JSX `Button`, `CustomHeader`, `Divider`, `FlatList`, `Icon`, `Loading`, `Modal`, `Portal`, `Text`, `TouchableOpacity`, `View`, `WaitingActionDTO`.
- Effets repérés `useEffect(`, `console.`.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../../../full-audit.md).

