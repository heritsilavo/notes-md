import {EnumRouteNames} from '../../types/enum-route-names';
import type {AppModuleDefinition} from '../../app/modules/AppModuleRegistry';
import FinanceNavigator from './navigation/FinanceNavigator';

const financeModule: AppModuleDefinition = {
  id: 'finance',
  label: 'NoteMD · Finance',
  icon: 'cash-multiple',
  entryRoute: EnumRouteNames.FINANCE,
  screens: [
    {name: EnumRouteNames.FINANCE, component: FinanceNavigator},
  ],
};

export default financeModule;
