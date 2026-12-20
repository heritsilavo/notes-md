import {defaultNoteDTO} from '../src/types/model/note';
import {WaitingActionDTO} from '../src/types/model/waiting-action';
import {getWaitingActionNoteTitle, getWaitingActionStyle} from '../src/modules/notes/screens/WaitingActionListScreen/waiting-action-presentation';

const action: WaitingActionDTO = {
  id: 'action-1',
  type_action: 'CREATE',
  note: {
    id: 'note-1',
    before: {...defaultNoteDTO, nom_note: ''},
    after: {...defaultNoteDTO, nom_note: 'Created note'},
    changes: {},
  },
  time: '2026-01-01T00:00:00.000Z',
};

describe('waiting action presentation', () => {
  it.each([
    ['CREATE', 'add-circle', '#4CAF50'],
    ['UPDATE', 'edit', '#FF9800'],
    ['DELETE', 'delete', '#F44336'],
  ] as const)('maps %s to its icon and status color', (type, icon, color) => {
    expect(getWaitingActionStyle(type)).toEqual({icon, color});
  });

  it('uses the after title when the before title is empty', () => {
    expect(getWaitingActionNoteTitle(action)).toBe('Created note');
  });
});
