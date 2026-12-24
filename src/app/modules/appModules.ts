import {AppModuleRegistry} from './AppModuleRegistry';
import notesModule from '../../modules/notes/module';
import roadmapsModule from '../../modules/roadmaps/module';
import financeModule from '../../modules/finance/module';

export const appModules = new AppModuleRegistry([notesModule, roadmapsModule, financeModule]);
