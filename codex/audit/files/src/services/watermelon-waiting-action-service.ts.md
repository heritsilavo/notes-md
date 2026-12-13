# src/services/watermelon-waiting-action-service.ts

File SQLite et rejeu distant. Lignes 17–78 pour accès/persistance, 80–130 pour rejeu unitaire, 134–225 pour rejeu en lot, 228–284 pour maintenance.

- Lignes parcourues par inventaire automatique 284.
- Imports et dépendances textuels `../database/index`, `../models/WaitingActionModel`, `../types/model/note`, `@nozbe/watermelondb`, `../types/model/waiting-action`, `./remote-notes-services`, `./watermelon-notes-service`, `./conneciont-service`, `./generate-id`, `react-native-toast-message`.
- Importateurs résolus `src/components/HomeScreen/HomeScreen.tsx`, `src/components/HomeScreen/NotesList/NoteItem/NoteItem.tsx`, `src/components/NoteEditorScreen/NoteEditorScreen.tsx`, `src/components/WaitingActionListScreen/WaitingActionListScreen.tsx`, `src/hooks/homescreens/hooks.ts`.
- Exports déclarés repérés `13:WatermelonWaitingActionService`.
- Symboles repérés et lignes `13:WatermelonWaitingActionService`, `17:getAllWaitingAction`, `18:waitingActionsCollection`, `19:waitingActions`, `32:createWaitingAction`, `33:waitingActionsCollection`, `55:getById`, `56:waitingActionsCollection`, `59:action`, `80:applyAndDeleteOne`, `81:waitingActionsCollection`, `84:action`, `134:applyAndDeleteAll`, `135:waitingActionsCollection`, `136:allActions`, `140:failureCauses`, `141:failedActions`, `153:isConnected`, `156:noteGotByTitle`, `176:supabaseId`, `177:remoteNote`, `195:noteToDelete`, `228:clearAll`, `229:waitingActionsCollection`, `232:allActions`, `242:getCount`, `243:waitingActionsCollection`, `244:count`, `251:getByType`, `252:waitingActionsCollection`, `253:actions`, `268:deleteWaitingAction`, `269:waitingActionsCollection`, `272:action`.
- Composants JSX `WaitingActionDTO`, `WaitingActionModel`.
- Effets repérés `database.write`, `RemoteNoteService.`, `console.`.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../../full-audit.md).

