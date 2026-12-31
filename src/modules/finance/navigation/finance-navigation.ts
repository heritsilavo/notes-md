import {EnumRouteNames} from '../../../types/enum-route-names';

export const FINANCE_TABS = [
  {route: EnumRouteNames.FINANCE_HOME, label: 'Accueil', icon: 'home-variant-outline', selectedIcon: 'home-variant'},
  {route: EnumRouteNames.FINANCE_OPERATIONS, label: 'Opérations', icon: 'swap-horizontal', selectedIcon: 'swap-horizontal'},
  {route: EnumRouteNames.FINANCE_BUDGETS, label: 'Enveloppes', icon: 'email-outline', selectedIcon: 'email'},
  {route: EnumRouteNames.FINANCE_SAVINGS, label: 'Épargne', icon: 'piggy-bank-outline', selectedIcon: 'piggy-bank'},
  {route: EnumRouteNames.FINANCE_MORE, label: 'Plus', icon: 'dots-horizontal', selectedIcon: 'dots-horizontal'},
] as const;

export const FINANCE_MORE_ITEMS = [
  {route: EnumRouteNames.FINANCE_ACCOUNTS, label: 'Comptes', icon: 'wallet-outline'},
  {route: EnumRouteNames.FINANCE_ACTIVITIES, label: 'Activités et élevage', icon: 'sprout-outline'},
  {route: EnumRouteNames.FINANCE_ANALYTICS, label: 'Analyses et rapprochement', icon: 'chart-line'},
  {route: EnumRouteNames.FINANCE_RECURRING, label: 'Charges récurrentes', icon: 'calendar-sync-outline'},
  {route: EnumRouteNames.FINANCE_SETTINGS, label: 'Paramètres et sauvegarde', icon: 'cog-outline'},
] as const;

export function getFinanceTabForRoute(route: string): EnumRouteNames {
  return FINANCE_TABS.find(tab => tab.route === route)?.route ?? EnumRouteNames.FINANCE_MORE;
}
