import React from 'react';
import Toast from 'react-native-toast-message';
import ApplicationProviders from './providers/ApplicationProviders';
import ApplicationNavigator from './navigation/ApplicationNavigator';
import ConnectionStateProvider from './connection/ConnectionStateProvider';

export default function AppRoot() {
  return (
    <ConnectionStateProvider>
      <ApplicationProviders>
        <ApplicationNavigator />
        <Toast />
      </ApplicationProviders>
    </ConnectionStateProvider>
  );
}
