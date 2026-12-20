import {NoteDTO} from '../../../../../types/model/note';
import {generateRandomRatio} from '../../../../../functions/NotesList/generate-random-ratio';

export type NotesViewType = 'CARDS' | 'LISTE';
export type NotesSortBy = 'date' | 'name';
export type NotesSortOrder = 'asc' | 'desc';
export type NoteWithLayout = NoteDTO & {widthRatio: number; heightRatio: number};

export function sortNotes(
  notes: NoteDTO[],
  sortBy: NotesSortBy,
  sortOrder: NotesSortOrder,
): NoteWithLayout[] {
  return notes.map(note => ({...note, ...generateRandomRatio()})).sort((a, b) => {
    const comparison = sortBy === 'date'
      ? new Date(a.date_modification || a.date_creation).getTime() -
        new Date(b.date_modification || b.date_creation).getTime()
      : a.nom_note.toLowerCase().localeCompare(b.nom_note.toLowerCase());
    return sortOrder === 'asc' ? comparison : -comparison;
  });
}
