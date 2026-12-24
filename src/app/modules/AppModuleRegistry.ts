import type {ComponentType} from 'react';
import {EnumRouteNames} from '../../types/enum-route-names';
import type {RootStackParamList} from '../../types/root-stack-param-list';

type ModuleRouteName = Extract<EnumRouteNames, keyof RootStackParamList>;

export type AppModuleScreen = {
  name: ModuleRouteName;
  component: ComponentType<any>;
};

export type AppModuleDefinition = {
  id: string;
  label: string;
  icon: string;
  entryRoute: ModuleRouteName;
  screens: readonly AppModuleScreen[];
};

export class AppModuleRegistry {
  private readonly modules: readonly AppModuleDefinition[];

  constructor(modules: readonly AppModuleDefinition[]) {
    this.validate(modules);
    this.modules = [...modules];
  }

  getAll(): readonly AppModuleDefinition[] {
    return this.modules;
  }

  findById(id: string): AppModuleDefinition | undefined {
    return this.modules.find(module => module.id === id);
  }

  findByRoute(route: EnumRouteNames): AppModuleDefinition | undefined {
    return this.modules.find(module =>
      module.screens.some(screen => screen.name === route),
    );
  }

  getScreens(): AppModuleScreen[] {
    return this.modules.flatMap(module => [...module.screens]);
  }

  private validate(modules: readonly AppModuleDefinition[]): void {
    const moduleIds = new Set<string>();
    const routeNames = new Set<EnumRouteNames>();

    modules.forEach(module => {
      if (!module.id.trim()) {
        throw new Error('Un module doit avoir un identifiant non vide.');
      }
      if (moduleIds.has(module.id)) {
        throw new Error(`Identifiant de module dupliqué : ${module.id}`);
      }
      if (!module.screens.some(screen => screen.name === module.entryRoute)) {
        throw new Error(
          `La route d’entrée ${module.entryRoute} est absente du module ${module.id}.`,
        );
      }
      moduleIds.add(module.id);

      module.screens.forEach(screen => {
        if (routeNames.has(screen.name)) {
          throw new Error(`Route de module dupliquée : ${screen.name}`);
        }
        routeNames.add(screen.name);
      });
    });
  }
}
