import React from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {EnumRouteNames} from '../../types/enum-route-names';
import {RootStackParamList} from '../../types/root-stack-param-list';
import AuthScreen from '../../components/AuthScreen/AuthScreen';
import BiometricLockScreen from '../../components/AuthScreen/BiometricLockScreen';
import {useAuth} from '../../contexts/AuthContext';
import {appModules} from '../modules/appModules';
import {AppModuleProvider} from '../modules/AppModuleContext';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function ApplicationNavigator() {
  const {loading, biometricLocked} = useAuth();

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#0A2540" />
      </View>
    );
  }

  if (biometricLocked) return <BiometricLockScreen />;

  return (
    <NavigationContainer>
      <AppModuleProvider value={appModules.getAll()}>
        <Stack.Navigator
          id={undefined}
          screenOptions={{headerShown: false}}
          initialRouteName={EnumRouteNames.HOME}>
          {appModules.getScreens().map(screen => (
            <Stack.Screen
              key={screen.name}
              name={screen.name}
              component={screen.component}
            />
          ))}
          <Stack.Screen name={EnumRouteNames.AUTH} component={AuthScreen} />
        </Stack.Navigator>
      </AppModuleProvider>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: {flex: 1, justifyContent: 'center', alignItems: 'center'},
});
