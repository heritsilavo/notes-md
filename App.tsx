import 'react-native-get-random-values';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, useColorScheme, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { EnumRouteNames } from './src/types/enum-route-names';
import HomeScreen from './src/components/HomeScreen/HomeScreen';
import NoteEditorScreen from './src/components/NoteEditorScreen/NoteEditorScreen';
import { DatabaseProvider } from '@nozbe/watermelondb/DatabaseProvider';
import { database } from './src/database';
import Toast from 'react-native-toast-message';
import { Provider } from 'react-native-paper';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import WaitingActionListScreen from './src/components/WaitingActionListScreen/WaitingActionListScreen';
import CompareNoteScreen from './src/components/CompareNoteScreen/CompareNoteScreen';
import RoadmapListScreen from './src/components/RoadmapListScreen/RoadmapListScreen';
import RoadmapCreateScreen from './src/components/RoadmapCreateScreen/RoadmapCreateScreen';
import RoadmapDetailScreen from './src/components/RoadmapDetailScreen/RoadmapDetailScreen';
import { AuthProvider } from './src/contexts/AuthContext';
import AuthScreen from './src/components/AuthScreen/AuthScreen';
import BiometricLockScreen from './src/components/AuthScreen/BiometricLockScreen';
import { useAuth } from './src/contexts/AuthContext';

const Stack = createNativeStackNavigator();
const ConnectionStateContext = createContext<NetInfoState | null>(null)

function AuthenticatedApp() {
  const { loading, biometricLocked } = useAuth();
  if (loading) {
    return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><ActivityIndicator color="#0A2540" /></View>;
  }
  if (biometricLocked) return <BiometricLockScreen />;

  return (
    <NavigationContainer>
      <Stack.Navigator id={undefined} screenOptions={{ headerShown: false }} initialRouteName={EnumRouteNames.HOME}>
        <Stack.Screen name={EnumRouteNames.HOME} component={HomeScreen} />
        <Stack.Screen name={EnumRouteNames.NOTE_EDITOR} component={NoteEditorScreen} />
        <Stack.Screen name={EnumRouteNames.WAITING_ACTIONS} component={WaitingActionListScreen} />
        <Stack.Screen name={EnumRouteNames.COMPARE_NOTE_SCREEN} component={CompareNoteScreen} />
        <Stack.Screen name={EnumRouteNames.ROADMAP_LIST} component={RoadmapListScreen} />
        <Stack.Screen name={EnumRouteNames.ROADMAP_CREATE} component={RoadmapCreateScreen} />
        <Stack.Screen name={EnumRouteNames.ROADMAP_DETAIL} component={RoadmapDetailScreen} />
        <Stack.Screen name={EnumRouteNames.AUTH} component={AuthScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function App(): React.JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';
  const [connectionState, setConnectionState] = useState<NetInfoState | null>(null)
  console.log("Dark mode is", isDarkMode ? "enabled" : "disabled");

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(async (state) => {
      setConnectionState(state)
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return (
    <ConnectionStateContext.Provider value={connectionState}>
      <AuthProvider>
        <Provider>
          <DatabaseProvider database={database}>
            <AuthenticatedApp />
            <Toast />
          </DatabaseProvider>
        </Provider>
      </AuthProvider>
    </ConnectionStateContext.Provider>
  );
}

export const useConnectionState = () => {
  const state = useContext(ConnectionStateContext);
  return state;
}

export default App;
