# src/components/NoteEditorScreen/NoteEditorScreen.tsx

Éditeur Markdown et sauvegarde. Lignes 47–127 pour état/validation, 128–224 pour création, 226–342 pour modification, 344–465 pour clavier et formatage, 466–535 pour comparaison et rendu.

- Lignes parcourues par inventaire automatique 549.
- Imports et dépendances textuels `react-native`, `../../constants/colors`, `@react-navigation/native`, `react`, `../../types/NotesEditor/types`, `../../constants/noteEditor`, `./Header/Header`, `./FormattingToolbar/FormattingToolbar`, `./MarkdownViewer/MarkdownViewer`, `../../types/model/note`, `../../types/enum-route-names`, `../../services/conneciont-service`, `../../services/remote-notes-services`, `../../services/watermelon-notes-service`, `../../services/generate-id`, `react-native-toast-message`, `../../types/root-stack-param-list`, `../HomeScreen/CategoriesSelector/CategoriesSelector`, `../../types/model/waiting-action`, `../../services/watermelon-waiting-action-service`, `../../../App`, `../Loading/Loading`.
- Importateurs résolus `App.tsx`, `src/components/NoteEditorScreen/Header/Header.tsx`.
- Exports déclarés repérés `73:NoteEditorScreen`, `527:useEditMode`.
- Symboles repérés et lignes `34:NoteEditorRouteProp`, `36:EditModeContextType`, `41:NoteEditorScreenProps`, `47:SELECTION_TIMEOUT`, `48:DEFAULT_NOTE_TITLE`, `49:DEFAULT_USER_ID`, `52:EditModeContext`, `58:validateNoteInputs`, `68:showToast`, `73:NoteEditorScreen`, `75:params`, `84:connectionState`, `97:textInputRef`, `100:inputHeight`, `101:screenHeight`, `108:handleBackPress`, `114:handleSavePress`, `122:handleSelectionChange`, `128:creerUneNouvelleNote`, `129:validation`, `139:isConnected`, `143:createdNotes`, `145:remoteNotes`, `149:existingNote`, `160:currentTime`, `181:remoteNote`, `198:newWaitinActionDTO`, `209:createdWaitingAction`, `226:modifierUneNote`, `231:isConnected`, `232:localeNote`, `240:localUpdateDTO`, `247:updatedNote`, `258:existingRemoteNote`, `265:remoteUpdateDTO`, `273:remoteNote`, `277:noteByNom`, `279:remoteUpdateDTO`.
- Composants JSX `CategoriesSelector`, `EditModeContextType`, `FormattingToolbar`, `Header`, `KeyboardAvoidingView`, `Loading`, `MarkdownViewer`, `NoteDTO`, `SelectionPosition`, `TextInput`, `TextInputKeyPressEventData`.
- Effets repérés `RemoteNoteService.`, `useEffect(`, `setTimeout(`, `navigation.navigate`, `console.`, `Toast.show`.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../../../full-audit.md).

