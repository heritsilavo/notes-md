import React from 'react';
import {DatabaseProvider} from '@nozbe/watermelondb/DatabaseProvider';
import {Provider as PaperProvider} from 'react-native-paper';
import {database} from '../../database';
import {AuthProvider} from '../../contexts/AuthContext';

type Props = {children: React.ReactNode};

export default function ApplicationProviders({children}: Props) {
  return (
    <AuthProvider>
      <PaperProvider>
        <DatabaseProvider database={database}>{children}</DatabaseProvider>
      </PaperProvider>
    </AuthProvider>
  );
}
