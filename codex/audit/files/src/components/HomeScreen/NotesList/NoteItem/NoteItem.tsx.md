# src/components/HomeScreen/NotesList/NoteItem/NoteItem.tsx

Carte de note. Lignes 43–118 pour sync manuelle, 120–168 pour suppression, 177–241 pour ouverture/rendu.

- Lignes parcourues par inventaire automatique 347.
- Imports et dépendances textuels `react-native`, `../../../../types/model/note`, `../../../../functions/NotesItem/get-note-color`, `../../../../functions/NotesItem/truncate-content`, `../../../../../icons/cloud-check-circle.svg`, `../../../../../icons/cloud-check-circle-1.svg`, `@react-navigation/native`, `../../../../types/enum-route-names`, `../../../../services/conneciont-service`, `react-native-toast-message`, `../../../../services/remote-notes-services`, `../../../../services/generate-id`, `../../../../services/watermelon-notes-service`, `../../HomeScreen`, `react`, `react-native-paper`, `./Modals/ContextualMenuModal`, `./Modals/ConfirmDeleteModal`, `../../../../types/model/waiting-action`, `../../../../services/watermelon-waiting-action-service`.
- Importateurs résolus `src/components/HomeScreen/NotesList/NotesList.tsx`.
- Exports déclarés repérés Aucun via ce relevé.
- Symboles repérés et lignes `22:NoteItem`, `31:navigation`, `33:refReshNote`, `35:handlePress`, `43:handleSyncPress`, `44:isConnected`, `61:remoteNotes`, `62:existingNote`, `78:newNote`, `98:createdNote`, `120:confirmDelete`, `122:isConnected`, `131:waitinAction`, `175:handleEditNote`, `243:styles`.
- Composants JSX `ActivityIndicator`, `CloudCheckCircleCheckedIcon`, `CloudCheckCircleIcon`, `ConfirmDeleteModal`, `ContextualMenuModal`, `ParamListBase`, `Portal`, `Text`, `TouchableOpacity`, `View`.
- Effets repérés `RemoteNoteService.`, `navigation.navigate`, `console.`, `Toast.show`.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../../../../../full-audit.md).

