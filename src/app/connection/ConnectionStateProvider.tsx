import React, {useEffect, useState} from 'react';
import NetInfo, {NetInfoState} from '@react-native-community/netinfo';
import {ConnectionStateContext} from './ConnectionStateContext';

type Props = {children: React.ReactNode};

export default function ConnectionStateProvider({children}: Props) {
  const [connectionState, setConnectionState] = useState<NetInfoState | null>(
    null,
  );

  useEffect(() => NetInfo.addEventListener(setConnectionState), []);

  return (
    <ConnectionStateContext.Provider value={connectionState}>
      {children}
    </ConnectionStateContext.Provider>
  );
}
