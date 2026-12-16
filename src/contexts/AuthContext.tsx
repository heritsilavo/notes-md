import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { AuthService } from '../services/auth-service';
import { BiometricService } from '../services/biometric-service';
import { WatermelonNoteService } from '../services/watermelon-notes-service';

type AuthContextValue = {
  loading: boolean;
  session: Session | null;
  user: User | null;
  signIn: (email: string, password: string) => Promise<Session>;
  signUp: (email: string, password: string) => Promise<Session | null>;
  signOut: () => Promise<void>;
  authenticateWithPassword: (password: string) => Promise<void>;
  biometricAvailable: boolean;
  biometricEnabled: boolean;
  biometricLocked: boolean;
  enableBiometric: () => Promise<void>;
  authenticateBiometric: () => Promise<void>;
  disableBiometric: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricLocked, setBiometricLocked] = useState(false);

  useEffect(() => {
    let mounted = true;

    Promise.all([
      AuthService.getSession(),
      BiometricService.getSupportedType(),
      BiometricService.isEnabled(),
    ])
      .then(([currentSession, supportedType, enabled]) => {
        if (!mounted) return;
        setSession(currentSession);
        setBiometricAvailable(!!supportedType);
        setBiometricEnabled(enabled);
        setBiometricLocked(!!currentSession && enabled);
      })
      .catch(error => console.warn('Impossible de restaurer la session:', error))
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const unsubscribe = AuthService.onAuthStateChange((_event, nextSession) => {
      if (mounted) setSession(nextSession);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const enableBiometric = async () => {
    await BiometricService.enable();
    setBiometricAvailable(true);
    setBiometricEnabled(true);
  };

  const authenticateBiometric = async () => {
    await BiometricService.authenticate();
    setBiometricLocked(false);
  };

  const disableBiometric = async () => {
    await BiometricService.disable();
    setBiometricEnabled(false);
    setBiometricLocked(false);
  };

  const signOut = async () => {
    const userId = session?.user.id;
    if (userId) await WatermelonNoteService.clearSyncedForUser(userId);
    await AuthService.signOut();
    setBiometricLocked(false);
  };

  const authenticateWithPassword = async (password: string) => {
    const currentUserId = session?.user.id;
    const email = session?.user.email;
    if (!currentUserId || !email) {
      throw new Error('La session du compte est indisponible. Reconnecte-toi avec ton email.');
    }
    if (!password) throw new Error('Saisis le mot de passe du compte.');

    const verifiedSession = await AuthService.signIn(email, password);
    if (verifiedSession.user.id !== currentUserId) {
      await AuthService.signOut();
      setBiometricLocked(false);
      throw new Error('Le compte authentifié ne correspond pas à la session verrouillée.');
    }

    setSession(verifiedSession);
    setBiometricLocked(false);
  };

  const value = useMemo<AuthContextValue>(() => ({
    loading,
    session,
    user: session?.user ?? null,
    signIn: AuthService.signIn,
    signUp: AuthService.signUp,
    signOut,
    authenticateWithPassword,
    biometricAvailable,
    biometricEnabled,
    biometricLocked,
    enableBiometric,
    authenticateBiometric,
    disableBiometric,
  }), [loading, session, biometricAvailable, biometricEnabled, biometricLocked]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth doit être utilisé dans AuthProvider.');
  return context;
}
