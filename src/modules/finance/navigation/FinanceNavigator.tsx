import React, {useEffect, useRef, useState} from 'react';
import {Keyboard, Pressable, StyleSheet, View} from 'react-native';
import {createNavigatorFactory, TabRouter, useNavigationBuilder} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Icon, MD3LightTheme, Text, ThemeProvider} from 'react-native-paper';
import {ThemeColor} from '../../../constants/colors';
import {EnumRouteNames} from '../../../types/enum-route-names';
import FinanceHomeScreen from '../screens/FinanceHomeScreen/FinanceHomeScreen';
import FinanceOperationsScreen from '../screens/FinanceOperationsScreen/FinanceOperationsScreen';
import FinanceAccountsScreen from '../screens/FinanceAccountsScreen/FinanceAccountsScreen';
import FinanceSavingsScreen from '../screens/FinanceSavingsScreen/FinanceSavingsScreen';
import FinanceMoreScreen from '../screens/FinanceMoreScreen/FinanceMoreScreen';
import FinanceBudgetsScreen from '../screens/FinanceBudgetsScreen/FinanceBudgetsScreen';
import FinanceActivitiesScreen from '../screens/FinanceActivitiesScreen/FinanceActivitiesScreen';
import FinanceAnalyticsScreen from '../screens/FinanceAnalyticsScreen/FinanceAnalyticsScreen';
import FinanceRecurringScreen from '../screens/FinanceRecurringScreen/FinanceRecurringScreen';
import FinanceSettingsScreen from '../screens/FinanceSettingsScreen/FinanceSettingsScreen';
import {FINANCE_TABS, getFinanceTabForRoute} from './finance-navigation';

function FinanceTabNavigator({children}: {children: React.ReactNode}) {
  const {state, descriptors, navigation, NavigationContent} = useNavigationBuilder(TabRouter, {
    id: undefined,
    children,
    initialRouteName: EnumRouteNames.FINANCE_HOME,
    backBehavior: 'history',
  });
  const visitedRoutes = useRef(new Set<string>());
  const activeRoute = state.routes[state.index];
  visitedRoutes.current.add(activeRoute.key);
  const activeTab = getFinanceTabForRoute(activeRoute.name);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <NavigationContent>
      <View style={styles.container}>
        <View style={styles.screens}>
          {state.routes.filter(route => visitedRoutes.current.has(route.key)).map(route => {
            const focused = route.key === activeRoute.key;
            return (
              <View
                key={route.key}
                style={[styles.screen, !focused && styles.hidden]}
                pointerEvents={focused ? 'auto' : 'none'}
                accessibilityElementsHidden={!focused}
                importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}>
                {descriptors[route.key].render()}
              </View>
            );
          })}
        </View>
        {!keyboardVisible ? (
          <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.bar}>
            <View style={styles.tabs}>
              {FINANCE_TABS.map(tab => {
                const selected = activeTab === tab.route;
                return (
                  <Pressable
                    key={tab.route}
                    accessibilityRole="tab"
                    accessibilityLabel={tab.label}
                    accessibilityState={{selected}}
                    onPress={() => navigation.navigate(tab.route)}
                    style={styles.tab}>
                    <View style={[styles.iconBackground, selected && styles.selectedIconBackground]}>
                      <Icon source={selected ? tab.selectedIcon : tab.icon} size={23} color={selected ? ThemeColor.primary : '#566676'} />
                    </View>
                    <Text numberOfLines={1} style={[styles.label, selected && styles.selectedLabel]}>{tab.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </SafeAreaView>
        ) : null}
      </View>
    </NavigationContent>
  );
}

// Couleurs NoteMD pour tous les contrôles Finance, à la place du violet par défaut de Paper.
const FINANCE_THEME = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: ThemeColor.primary,
    onPrimary: '#FFFFFF',
    primaryContainer: '#E5EDF6',
    onPrimaryContainer: ThemeColor.primary,
    secondaryContainer: '#E5EDF6',
    onSecondaryContainer: ThemeColor.primary,
  },
};

const FinanceTabs = createNavigatorFactory(FinanceTabNavigator)();

export default function FinanceNavigator() {
  return (
    <ThemeProvider theme={FINANCE_THEME}>
      <FinanceTabs.Navigator>
        <FinanceTabs.Screen name={EnumRouteNames.FINANCE_HOME} component={FinanceHomeScreen} />
        <FinanceTabs.Screen name={EnumRouteNames.FINANCE_OPERATIONS} component={FinanceOperationsScreen} />
        <FinanceTabs.Screen name={EnumRouteNames.FINANCE_ACCOUNTS} component={FinanceAccountsScreen} />
        <FinanceTabs.Screen name={EnumRouteNames.FINANCE_SAVINGS} component={FinanceSavingsScreen} />
        <FinanceTabs.Screen name={EnumRouteNames.FINANCE_MORE} component={FinanceMoreScreen} />
        <FinanceTabs.Screen name={EnumRouteNames.FINANCE_BUDGETS} component={FinanceBudgetsScreen} />
        <FinanceTabs.Screen name={EnumRouteNames.FINANCE_ACTIVITIES} component={FinanceActivitiesScreen} />
        <FinanceTabs.Screen name={EnumRouteNames.FINANCE_ANALYTICS} component={FinanceAnalyticsScreen} />
        <FinanceTabs.Screen name={EnumRouteNames.FINANCE_RECURRING} component={FinanceRecurringScreen} />
        <FinanceTabs.Screen name={EnumRouteNames.FINANCE_SETTINGS} component={FinanceSettingsScreen} />
      </FinanceTabs.Navigator>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#F5F7FA'},
  screens: {flex: 1},
  screen: {flex: 1},
  hidden: {display: 'none'},
  bar: {backgroundColor: '#FFFFFF', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#DCE3EA'},
  tabs: {flexDirection: 'row', paddingTop: 5, paddingBottom: 4},
  tab: {flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center'},
  iconBackground: {width: 52, height: 28, borderRadius: 16, alignItems: 'center', justifyContent: 'center'},
  selectedIconBackground: {backgroundColor: '#E5EDF6'},
  label: {fontSize: 11, lineHeight: 16, color: '#566676'},
  selectedLabel: {color: ThemeColor.primary, fontWeight: '700'},
});
