import { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type AuthStateListener = (event: AuthChangeEvent, session: Session | null) => void;

export const AuthService = {
  async getSession(): Promise<Session | null> {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },

  async getUser(): Promise<User | null> {
    const { data, error } = await supabase.auth.getUser();
    if (error) return null;
    return data.user;
  },

  async signIn(email: string, password: string): Promise<Session> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.session) throw new Error('Aucune session n’a été créée.');
    return data.session;
  },

  async signUp(email: string, password: string): Promise<Session | null> {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    return data.session;
  },

  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  onAuthStateChange(listener: AuthStateListener): () => void {
    const { data } = supabase.auth.onAuthStateChange(listener);
    return () => data.subscription.unsubscribe();
  },
};
