import {FormattingOptions, SelectionPosition} from '../../../../types/NotesEditor/types';

export type FormattedNote = {
  text: string;
  selection: SelectionPosition;
};

export function formatNoteContent(
  note: string,
  selection: SelectionPosition,
  {prefix, suffix = prefix, defaultText = 'text', name}: FormattingOptions,
): FormattedNote {
  const {start, end} = selection;
  const hasSelection = start !== end;
  const selectedText = note.substring(start, end);

  if (name === 'BULLET_LIST' || name === 'NUMBERED_LIST') {
    if (hasSelection) {
      const lines = selectedText.split('\n');
      return {
        text: note.substring(0, start) + lines.map(line => prefix + line).join('\n') + note.substring(end),
        selection: {start: start + prefix.length, end: end + prefix.length * lines.length},
      };
    }
    const text = note.substring(0, start) + prefix + defaultText + '\n' + note.substring(start);
    const selectionStart = start + prefix.length;
    return {text, selection: {start: selectionStart, end: selectionStart + defaultText.length}};
  }

  if (hasSelection) {
    return {
      text: note.substring(0, start) + prefix + selectedText + suffix + note.substring(end),
      selection: {start: start + prefix.length, end: end + prefix.length},
    };
  }

  const text = note.substring(0, start) + prefix + defaultText + suffix + note.substring(start);
  const selectionStart = start + prefix.length;
  return {text, selection: {start: selectionStart, end: selectionStart + defaultText.length}};
}

export function continueListAtCursor(
  note: string,
  cursor: number,
): FormattedNote | null {
  const beforeCursor = note.substring(0, cursor);
  const lineStart = beforeCursor.lastIndexOf('\n') + 1;
  const currentLine = note.substring(lineStart, cursor);
  let insertion: string;

  if (currentLine.startsWith('- [ ] ') || currentLine.startsWith('- [x] ')) {
    insertion = '\n- [ ] ';
  } else if (currentLine.startsWith('- ')) {
    insertion = '\n- ';
  } else {
    const match = currentLine.match(/^(\d+)\. /);
    if (!match) return null;
    insertion = `\n${parseInt(match[1], 10) + 1}. `;
  }

  const nextCursor = cursor + insertion.length;
  return {
    text: note.substring(0, cursor) + insertion + note.substring(cursor),
    selection: {start: nextCursor, end: nextCursor},
  };
}
