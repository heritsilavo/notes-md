# src/components/HomeScreen/HomeScreen.tsx

Orchestre le chargement et les actions en attente. Lignes 64–118 pour initialisation/import, 119–144 pour effets/focus, 146–206 pour maintenance, 208–255 pour filtres/rendu.

- Lignes parcourues par inventaire automatique 281.
- Imports et dépendances textuels `react`, `react-native`, `react-native-paper`, `@react-navigation/native`, `./DaysSelector/DaysSelector`, `./CategoriesSelector/CategoriesSelector`, `./HomeScreenHeader/HomeScreenHeader`, `./NotesList/NotesList`, `./PlusButton/PlusButton`, `../../types/enum-route-names`, `../../types/root-stack-param-list`, `../../services/watermelon-waiting-action-service`, `../../services/conneciont-service`, `../../hooks/homescreens/hooks`, `./Modals/ConfirmationModal`, `./Modals/FailureModal`, `../../../App`, `../../services/watermelon-notes-service`, `../../services/remote-notes-services`, `../Loading/Loading`, `react-native-toast-message`.
- Importateurs résolus `App.tsx`, `src/components/HomeScreen/HomeScreenHeader/HomeScreenHeader.tsx`, `src/components/HomeScreen/NotesList/NoteItem/NoteItem.tsx`.
- Exports déclarés repérés `37:HomeScreen`, `258:useRefreshNote`, `266:useRefreshWaitingList`.
- Symboles repérés et lignes `26:NoteEditorRouteProp`, `28:HomeScreenProps`, `34:RefreshNoteContext`, `35:RefreshWaitingActionContext`, `37:HomeScreen`, `49:initialized`, `61:connectionState`, `64:initializeComponent`, `87:getAllNewOnlineNotesAndCreate`, `90:localeNotes`, `91:localeNoteTitles`, `92:newOnlineNotes`, `94:newLocaleNote`, `146:handleClickClearLocaleDatabase`, `164:handleConfirmActions`, `166:failureCauses`, `184:handleCancelActions`, `190:handleCloseFailureModal`, `195:handleRemoveFailedActions`, `208:contextValue`, `210:filteredNotes`, `211:matchesKeyword`, `212:matchesCategory`, `258:useRefreshNote`, `259:context`, `266:useRefreshWaitingList`, `267:context`, `274:styles`.
- Composants JSX `CategoriesSelector`, `ConfirmationModal`, `DaysSelector`, `FailureModal`, `HomeScreenHeader`, `Loading`, `NotesList`, `ParamListBase`, `PlusButton`, `Portal`, `RefreshWaitingActionContext`, `View`.
- Effets repérés `RemoteNoteService.`, `useEffect(`, `useFocusEffect(`, `console.`, `Toast.show`.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../../../full-audit.md).

