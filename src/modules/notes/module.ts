import {EnumRouteNames} from '../../types/enum-route-names';
import {AppModuleDefinition} from '../../app/modules/AppModuleRegistry';
import HomeScreen from './screens/HomeScreen/HomeScreen';
import NoteEditorScreen from './screens/NoteEditorScreen/NoteEditorScreen';
import WaitingActionListScreen from './screens/WaitingActionListScreen/WaitingActionListScreen';
import CompareNoteScreen from './screens/CompareNoteScreen/CompareNoteScreen';

const notesModule: AppModuleDefinition = {
  id: 'notes',
  label: 'Notemd · Notes',
  icon: 'notebook-outline',
  entryRoute: EnumRouteNames.HOME,
  screens: [
    {name: EnumRouteNames.HOME, component: HomeScreen},
    {name: EnumRouteNames.NOTE_EDITOR, component: NoteEditorScreen},
    {name: EnumRouteNames.WAITING_ACTIONS, component: WaitingActionListScreen},
    {name: EnumRouteNames.COMPARE_NOTE_SCREEN, component: CompareNoteScreen},
  ],
};

export default notesModule;
