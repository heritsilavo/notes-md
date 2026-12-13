# src/components/HomeScreen/NotesList/NotesList.tsx

Tri, grille et vue hiérarchique. Lignes 22–105 pour états, tri et rendu d’item, 110–140 pour logique locale, 141–286 pour interface.

- Lignes parcourues par inventaire automatique 391.
- Imports et dépendances textuels `react`, `react-native`, `react-native-paper`, `react-native-vector-icons/MaterialIcons`, `../../../types/model/note`, `./NoteItem/NoteItem`, `../../../functions/NotesList/generate-random-ratio`, `../../../constants/colors`, `../../MyFlexibleGrid/responsive-grid/ResponsiveGrid`, `@react-native-async-storage/async-storage`, `./NotesListeWIthChilds`.
- Importateurs résolus `src/components/HomeScreen/HomeScreen.tsx`.
- Exports déclarés repérés `22:NotesList`.
- Symboles repérés et lignes `13:NotesListProps`, `18:ViewType`, `19:SortBy`, `20:SortOrder`, `22:NotesList`, `32:handleRefresh`, `41:toggleSortBy`, `51:handleViewChange`, `56:getSortLabel`, `57:baseLabel`, `58:orderSymbol`, `62:getViewLabel`, `67:sortedNotesWithRatios`, `68:notesWithRatios`, `78:dateA`, `79:dateB`, `83:nameA`, `84:nameB`, `92:renderItem`, `98:renderListItem`, `105:VIEW_TYPE_KEY`, `106:SORT_BY_KEY`, `107:SORT_ORDER_KEY`, `112:storedViewType`, `113:storedSortBy`, `114:storedSortOrder`, `292:styles`.
- Composants JSX `Divider`, `Icon`, `Menu`, `NoteItem`, `NotesListeWithChilds`, `RefreshControl`, `ResponsiveGrid`, `SortBy`, `SortOrder`, `Text`, `TouchableOpacity`, `View`, `ViewType`.
- Effets repérés `useEffect(`.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../../../../full-audit.md).

