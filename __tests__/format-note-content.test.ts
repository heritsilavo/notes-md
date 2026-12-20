import {continueListAtCursor, formatNoteContent} from '../src/modules/notes/screens/NoteEditorScreen/format-note-content';

describe('formatNoteContent', () => {
  it('wraps a selection and keeps the cursor selection around its text', () => {
    expect(formatNoteContent('hello world', {start: 6, end: 11}, {
      name: 'BOLD', prefix: '**', defaultText: 'bold text',
    })).toEqual({text: 'hello **world**', selection: {start: 8, end: 13}});
  });

  it('prefixes each selected line for a list', () => {
    expect(formatNoteContent('one\ntwo', {start: 0, end: 7}, {
      name: 'BULLET_LIST', prefix: '- ', defaultText: 'item',
    }).text).toBe('- one\n- two');
  });
});

describe('continueListAtCursor', () => {
  it.each([
    ['- item', '\n- '],
    ['- [x] done', '\n- [ ] '],
    ['3. item', '\n4. '],
  ])('continues %s', (line, continuation) => {
    expect(continueListAtCursor(line, line.length)?.text).toBe(line + continuation);
  });

  it('leaves ordinary prose unchanged', () => {
    expect(continueListAtCursor('ordinary prose', 14)).toBeNull();
  });
});
