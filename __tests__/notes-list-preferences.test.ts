import {defaultNoteDTO, NoteDTO} from '../src/types/model/note';
import {sortNotes} from '../src/modules/notes/screens/HomeScreen/NotesList/notes-list-preferences';

const note = (id: string, name: string, created: string, modified?: string): NoteDTO => ({
  ...defaultNoteDTO,
  id,
  nom_note: name,
  date_creation: created,
  date_modification: modified,
});

describe('sortNotes', () => {
  const notes = [
    note('first', 'Zebra', '2026-01-01T00:00:00.000Z', '2026-01-03T00:00:00.000Z'),
    note('second', 'Alpha', '2026-01-02T00:00:00.000Z'),
  ];

  it('sorts names in both directions without changing the source array', () => {
    expect(sortNotes(notes, 'name', 'asc').map(item => item.id)).toEqual(['second', 'first']);
    expect(sortNotes(notes, 'name', 'desc').map(item => item.id)).toEqual(['first', 'second']);
    expect(notes.map(item => item.id)).toEqual(['first', 'second']);
  });

  it('sorts by modification date when available, otherwise creation date', () => {
    expect(sortNotes(notes, 'date', 'desc').map(item => item.id)).toEqual(['first', 'second']);
    expect(sortNotes(notes, 'date', 'asc').map(item => item.id)).toEqual(['second', 'first']);
  });
});
