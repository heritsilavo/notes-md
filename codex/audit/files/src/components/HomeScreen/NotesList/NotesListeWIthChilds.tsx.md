# src/components/HomeScreen/NotesList/NotesListeWIthChilds.tsx

Composant de présentation du parcours indiqué dans son chemin.

- Lignes parcourues par inventaire automatique 63.
- Imports et dépendances textuels `react`, `react-native`, `../../../types/model/note`, `./NoteItem/NoteTreeItem`.
- Importateurs résolus `src/components/HomeScreen/NotesList/NotesList.tsx`.
- Exports déclarés repérés `11:NotesListeWithChilds`.
- Symboles repérés et lignes `6:NotesListeWithChildsProps`, `9:NoteWithChilds`, `11:NotesListeWithChilds`, `13:buildTree`, `14:parentIds`, `15:enfantIds`, `16:parentNotes`, `17:enfantNotes`, `27:getNoteWithChilds`, `31:parentIds`, `37:notesWithChilds`, `54:styles`.
- Composants JSX `FlatList`, `NoteTreeItem`, `View`.
- Effets repérés Aucun via ce relevé.
- Contrats et interactions. Les symboles et importateurs ci-dessus donnent les points à revalider après un changement.
- Vérification recommandée. Contrôler les consommateurs et les comportements associés dans [le catalogue](../../../../../full-audit.md).


- Lignes 13–24. Résolution par supabase_id et expansion récursive sans garde de cycle. Lignes 26–48. FlatList reçoit les racines sans parents. Voir NMD-15.
