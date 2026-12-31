import {TabRouter} from '@react-navigation/native';
import {EnumRouteNames} from '../src/types/enum-route-names';
import {FINANCE_MORE_ITEMS, FINANCE_TABS, getFinanceTabForRoute} from '../src/modules/finance/navigation/finance-navigation';

describe('Navigation Finance', () => {
  it('associe chaque destination à un seul onglet visible', () => {
    expect(FINANCE_TABS.map(tab => tab.label)).toEqual(['Accueil', 'Opérations', 'Enveloppes', 'Épargne', 'Plus']);
    const routes = [...FINANCE_TABS, ...FINANCE_MORE_ITEMS].map(item => item.route);
    expect(new Set(routes).size).toBe(routes.length);
    FINANCE_TABS.forEach(tab => expect(getFinanceTabForRoute(tab.route)).toBe(tab.route));
    FINANCE_MORE_ITEMS.forEach(item => expect(getFinanceTabForRoute(item.route)).toBe(EnumRouteNames.FINANCE_MORE));
  });

  it('revient de chaque fonctionnalité secondaire vers Plus', () => {
    const router = TabRouter({initialRouteName: EnumRouteNames.FINANCE_HOME, backBehavior: 'history'});
    const config = {
      routeNames: [...FINANCE_TABS, ...FINANCE_MORE_ITEMS].map(item => item.route),
      routeParamList: {},
      routeGetIdList: {},
    };
    for (const item of FINANCE_MORE_ITEMS) {
      const initial = router.getInitialState(config);
      const more = router.getStateForAction(initial, {type: 'NAVIGATE', payload: {name: EnumRouteNames.FINANCE_MORE}}, config);
      expect(more).not.toBeNull();
      if (!more || more.stale !== false) {
        throw new Error('État Plus indisponible');
      }
      const detail = router.getStateForAction(more, {type: 'NAVIGATE', payload: {name: item.route}}, config);
      expect(detail).not.toBeNull();
      if (!detail || detail.stale !== false) {
        throw new Error('État de la fonctionnalité indisponible');
      }
      const back = router.getStateForAction(detail, {type: 'GO_BACK'}, config);
      expect(back?.routes[back.index].name).toBe(EnumRouteNames.FINANCE_MORE);
    }
  });
});
