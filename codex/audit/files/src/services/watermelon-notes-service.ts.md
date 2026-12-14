# src/services/watermelon-notes-service.ts

CRUD et mapping SQLite/NoteDTO. Lignes 10–68 pour lecture, 70–168 pour écriture, 171–279 pour suppression et opérations annexes.

- Lignes parcourues par inventaire automatique 279.
- Imports et dépendances textuels `../database/index`, `../models/NoteModel`, `../types/model/note`, `@nozbe/watermelondb`.
- Importateurs résolus `src/components/CompareNoteScreen/CompareNoteScreen.tsx`, `src/components/HomeScreen/HomeScreen.tsx`, `src/components/HomeScreen/NotesList/NoteItem/NoteItem.tsx`, `src/components/NoteEditorScreen/NoteEditorScreen.tsx`, `src/hooks/homescreens/hooks.ts`, `src/services/watermelon-waiting-action-service.ts`.
- Exports déclarés repérés `6:WatermelonNoteService`.
- Symboles repérés et lignes `6:WatermelonNoteService`, `10:getAll`, `11:notesCollection`, `12:notes`, `40:getById`, `41:notesCollection`, `42:note`, `70:create`, `71:notesCollection`, `119:update`, `120:notesCollection`, `124:note`, `171:delete`, `172:notesCollection`, `175:note`, `185:hardDelete`, `186:notesCollection`, `188:note`, `196:getUnsyncedNotes`, `197:notesCollection`, `198:notes`, `226:getByCategory`, `227:notesCollection`, `228:notes`, `230:filtered`, `255:markAllAsDeleted`, `256:notesCollection`, `259:allNotes`, `269:clearAll`, `270:notesCollection`, `273:allNotes`.
- Composants JSX `NoteDTO`, `NoteModel`.
- Effets repérés `database.write`.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../../full-audit.md).

