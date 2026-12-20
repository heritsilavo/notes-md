import {createContext, useContext} from 'react';
import {AppModuleDefinition} from './AppModuleRegistry';

const AppModuleContext = createContext<readonly AppModuleDefinition[]>([]);

export const AppModuleProvider = AppModuleContext.Provider;

export function useAppModules(): readonly AppModuleDefinition[] {
  return useContext(AppModuleContext);
}
