import {createContext, useContext} from 'react';
import type {NetInfoState} from '@react-native-community/netinfo';

export const ConnectionStateContext = createContext<NetInfoState | null>(null);

export function useConnectionState(): NetInfoState | null {
  return useContext(ConnectionStateContext);
}
