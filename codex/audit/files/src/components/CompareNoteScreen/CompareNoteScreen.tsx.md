# src/components/CompareNoteScreen/CompareNoteScreen.tsx

Compare les versions locale et distante. Lignes 20–66 pour lecture, 69–101 pour résolution, 112–197 pour rendu.

- Lignes parcourues par inventaire automatique 264.
- Imports et dépendances textuels `react-native`, `../CustomHeader/CustomHeader`, `@react-navigation/native`, `../../types/root-stack-param-list`, `../../types/enum-route-names`, `react`, `../../types/model/note`, `../HomeScreen/CategoriesSelector/CategoriesSelector`, `../../constants/colors`, `../Loading/Loading`, `../../services/watermelon-notes-service`, `../../services/remote-notes-services`, `react-native-toast-message`.
- Importateurs résolus `App.tsx`.
- Exports déclarés repérés `20:CompareNoteScreen`.
- Symboles repérés et lignes `15:CompareNoteRouteProps`, `16:CompareNoteScreenProps`, `20:CompareNoteScreen`, `29:loadNote`, `34:localeNote`, `42:remoteNote`, `69:handleUseThisVersion`, `70:noteToUse`, `105:isUseVersionEnabled`, `198:styles`.
- Composants JSX `CategoriesSelector`, `CustomHeader`, `Loading`, `NoteDTO`, `ScrollView`, `Text`, `TouchableOpacity`, `View`.
- Effets repérés `RemoteNoteService.`, `useEffect(`, `console.`, `Toast.show`.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../../../full-audit.md).

