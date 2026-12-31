/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('../src/modules/notes/screens/HomeScreen/HomeScreen', () => () => null);
jest.mock('../src/modules/notes/screens/NoteEditorScreen/NoteEditorScreen', () => () => null);
jest.mock('../src/modules/notes/screens/WaitingActionListScreen/WaitingActionListScreen', () => () => null);
jest.mock('../src/modules/notes/screens/CompareNoteScreen/CompareNoteScreen', () => () => null);
jest.mock('../src/modules/roadmaps/screens/RoadmapListScreen/RoadmapListScreen', () => () => null);
jest.mock('../src/modules/roadmaps/screens/RoadmapCreateScreen/RoadmapCreateScreen', () => () => null);
jest.mock('../src/modules/roadmaps/screens/RoadmapDetailScreen/RoadmapDetailScreen', () => () => null);
jest.mock('../src/modules/finance/navigation/FinanceNavigator', () => () => null);
jest.mock('../src/components/AuthScreen/AuthScreen', () => () => null);
jest.mock('../src/components/AuthScreen/BiometricLockScreen', () => () => null);

jest.mock('@react-navigation/native', () => ({
  NavigationContainer: ({children}: {children: React.ReactNode}) => children,
}));

jest.mock('@react-navigation/native-stack', () => ({
  createNativeStackNavigator: () => ({
    Navigator: ({children}: {children: React.ReactNode}) => children,
    Screen: () => null,
  }),
}));

jest.mock('@nozbe/watermelondb/DatabaseProvider', () => ({
  DatabaseProvider: ({children}: {children: React.ReactNode}) => children,
}));

jest.mock('../src/database', () => ({database: {}}));

jest.mock('../src/contexts/AuthContext', () => ({
  AuthProvider: ({children}: {children: React.ReactNode}) => children,
  useAuth: () => ({loading: false, biometricLocked: false, user: null}),
}));

jest.mock('react-native-paper', () => ({
  Provider: ({children}: {children: React.ReactNode}) => children,
  Menu: Object.assign(({children}: {children: React.ReactNode}) => children, {
    Item: () => null,
  }),
}));

jest.mock('react-native-toast-message', () => 'Toast');

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {addEventListener: () => () => undefined},
}));

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
