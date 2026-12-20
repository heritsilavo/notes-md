import {WaitingActionDTO} from '../../../../types/model/waiting-action';
import {ThemeColor} from '../../../../constants/colors';

const ACTION_STYLE = {
  CREATE: {color: '#4CAF50', icon: 'add-circle'},
  UPDATE: {color: '#FF9800', icon: 'edit'},
  DELETE: {color: '#F44336', icon: 'delete'},
} as const;

export function getWaitingActionStyle(type: WaitingActionDTO['type_action']) {
  return ACTION_STYLE[type] ?? {color: ThemeColor.primary, icon: 'info'};
}

export function getWaitingActionNoteTitle(action: WaitingActionDTO): string {
  return action.note.before.nom_note || action.note.after.nom_note;
}
