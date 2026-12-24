import {AppModuleRegistry, AppModuleDefinition} from '../src/app/modules/AppModuleRegistry';
import {EnumRouteNames} from '../src/types/enum-route-names';

const Placeholder = () => null;

function moduleDefinition(
  id: string,
  entryRoute: AppModuleDefinition['entryRoute'],
  routes: AppModuleDefinition['entryRoute'][] = [entryRoute],
): AppModuleDefinition {
  return {
    id,
    label: id,
    icon: 'apps',
    entryRoute,
    screens: routes.map(name => ({name, component: Placeholder})),
  };
}

describe('AppModuleRegistry', () => {
  it('retrouve un module par identifiant et route et compose ses écrans', () => {
    const notes = moduleDefinition('notes', EnumRouteNames.HOME, [
      EnumRouteNames.HOME,
      EnumRouteNames.NOTE_EDITOR,
    ]);
    const roadmaps = moduleDefinition(
      'roadmaps',
      EnumRouteNames.ROADMAP_LIST,
    );
    const registry = new AppModuleRegistry([notes, roadmaps]);

    expect(registry.findById('notes')).toBe(notes);
    expect(registry.findByRoute(EnumRouteNames.NOTE_EDITOR)).toBe(notes);
    expect(registry.findByRoute(EnumRouteNames.ROADMAP_LIST)).toBe(roadmaps);
    expect(registry.getScreens()).toHaveLength(3);
    expect(registry.findById('missing')).toBeUndefined();
  });

  it('refuse les identifiants de modules dupliqués', () => {
    expect(
      () =>
        new AppModuleRegistry([
          moduleDefinition('duplicate', EnumRouteNames.HOME),
          moduleDefinition('duplicate', EnumRouteNames.ROADMAP_LIST),
        ]),
    ).toThrow('Identifiant de module dupliqué : duplicate');
  });

  it('refuse les routes enregistrées par plusieurs modules', () => {
    expect(
      () =>
        new AppModuleRegistry([
          moduleDefinition('notes', EnumRouteNames.HOME),
          moduleDefinition('other', EnumRouteNames.ROADMAP_LIST, [
            EnumRouteNames.ROADMAP_LIST,
            EnumRouteNames.HOME,
          ]),
        ]),
    ).toThrow(`Route de module dupliquée : ${EnumRouteNames.HOME}`);
  });

  it('exige que la route d’entrée soit un écran du module', () => {
    expect(
      () =>
        new AppModuleRegistry([
          moduleDefinition('notes', EnumRouteNames.HOME, [
            EnumRouteNames.NOTE_EDITOR,
          ]),
        ]),
    ).toThrow(`La route d’entrée ${EnumRouteNames.HOME} est absente du module notes.`);
  });
});
