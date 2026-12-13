# src/services/remote-notes-services.ts

CRUD Supabase et chiffrement du contenu. Lignes 13–83 pour lecture/création, 86–171 pour édition/recherche, 175–210 pour suppression, 214–310 pour opérations annexes.

- Lignes parcourues par inventaire automatique 310.
- Imports et dépendances textuels `../types/model/note`, `./crypto-js`, `./generate-id`, `./supabase`, `react-native-toast-message`.
- Importateurs résolus `src/components/CompareNoteScreen/CompareNoteScreen.tsx`, `src/components/HomeScreen/HomeScreen.tsx`, `src/components/HomeScreen/NotesList/NoteItem/NoteItem.tsx`, `src/components/NoteEditorScreen/NoteEditorScreen.tsx`, `src/hooks/homescreens/hooks.ts`, `src/services/watermelon-waiting-action-service.ts`.
- Exports déclarés repérés `7:RemoteNoteService`.
- Symboles repérés et lignes `7:RemoteNoteService`, `13:getAll`, `24:decryptedData`, `37:create`, `38:newNote`, `63:getBySupabaseId`, `86:update`, `90:cryptedUpdate`, `121:getByTitle`, `139:updateNoteByTitle`, `143:cryptedUpdate`, `175:delete`, `195:hardDelete`, `214:getNotesToSync`, `227:decryptedData`, `240:markAsSynced`, `265:clearAll`, `286:getNotesExcludingTitles`, `303:decryptedData`.
- Composants JSX `NoteDTO`.
- Effets repérés `console.`, `Toast.show`.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../../full-audit.md).

