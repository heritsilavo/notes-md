import React, { useEffect, useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ThemeColor } from '../../constants/colors';
import { useAuth } from '../../contexts/AuthContext';
import { WatermelonNoteService } from '../../services/watermelon-notes-service';

export default function AuthScreen() {
  const navigation = useNavigation<any>();
  const { user, signIn, signUp, signOut, biometricAvailable, biometricEnabled, enableBiometric, authenticateBiometric, disableBiometric } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [unownedCount, setUnownedCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const refreshUnownedCount = async () => {
    setUnownedCount(await WatermelonNoteService.getUnownedCount());
  };

  useEffect(() => {
    refreshUnownedCount().catch(() => setMessage('Impossible de lire les notes locales.'));
  }, [user]);

  const handleSubmit = async () => {
    if (!email.trim() || password.length < 6) {
      setMessage('Saisissez un email et un mot de passe de 6 caractères minimum.');
      return;
    }

    setBusy(true);
    setMessage('');
    try {
      if (isSignUp) {
        const session = await signUp(email.trim(), password);
        setMessage(session ? 'Compte créé et session ouverte.' : 'Compte créé. Vérifiez votre email avant de vous connecter.');
      } else {
        await signIn(email.trim(), password);
        setMessage('Connexion réussie.');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Échec de l’authentification.');
    } finally {
      setBusy(false);
    }
  };

  const handleClaim = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const count = await WatermelonNoteService.claimUnownedNotes(user.id);
      setUnownedCount(0);
      setMessage(`${count} note(s) associée(s). Elles pourront être synchronisées depuis la liste.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Impossible d’associer les notes.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOut();
      setMessage('Session fermée. Les notes synchronisées du compte ont été retirées de cet appareil ; les notes locales restent disponibles.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Impossible de fermer la session.');
    } finally {
      setBusy(false);
    }
  };

  const handleEnableBiometric = async () => {
    setBusy(true);
    setMessage('');
    try {
      await enableBiometric();
      setMessage('Déverrouillage par empreinte activé.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Impossible d’activer l’empreinte.');
    } finally {
      setBusy(false);
    }
  };

  const handleAuthenticateBiometric = async () => {
    setBusy(true);
    setMessage('');
    try {
      await authenticateBiometric();
      setMessage('Identité confirmée par empreinte.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Échec de l’authentification biométrique.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisableBiometric = async () => {
    setBusy(true);
    try {
      await disableBiometric();
      setMessage('Déverrouillage par empreinte désactivé.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Impossible de désactiver l’empreinte.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>‹ Retour</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Compte et synchronisation</Text>
        <Text style={styles.subtitle}>Les notes locales restent disponibles sans connexion.</Text>

        {user ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Session ouverte</Text>
              <Text style={styles.email}>{user.email || 'Utilisateur connecté'}</Text>
              {unownedCount > 0 && (
                <>
                  <Text style={styles.info}>{unownedCount} note(s) locale(s) sans propriétaire.</Text>
                  <TouchableOpacity style={styles.primaryButton} onPress={handleClaim} disabled={busy}>
                    <Text style={styles.primaryButtonText}>Associer mes notes locales</Text>
                  </TouchableOpacity>
                </>
              )}
              {biometricAvailable && (
                biometricEnabled ? (
                  <>
                    <TouchableOpacity style={styles.primaryButton} onPress={handleAuthenticateBiometric} disabled={busy}>
                      <Text style={styles.primaryButtonText}>Déverrouiller avec l’empreinte</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleDisableBiometric} disabled={busy}>
                      <Text style={styles.link}>Désactiver l’empreinte</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <TouchableOpacity style={styles.primaryButton} onPress={handleEnableBiometric} disabled={busy}>
                    <Text style={styles.primaryButtonText}>Activer l’empreinte</Text>
                  </TouchableOpacity>
                )
              )}
              <TouchableOpacity style={styles.secondaryButton} onPress={handleSignOut} disabled={busy}>
                <Text style={styles.secondaryButtonText}>Se déconnecter</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View style={styles.card}>
            <TextInput autoCapitalize="none" keyboardType="email-address" placeholder="Email" placeholderTextColor="#8A96A6" value={email} onChangeText={setEmail} style={styles.input} />
            <TextInput secureTextEntry placeholder="Mot de passe" placeholderTextColor="#8A96A6" value={password} onChangeText={setPassword} style={styles.input} />
            <TouchableOpacity style={styles.primaryButton} onPress={handleSubmit} disabled={busy}>
              {busy ? <ActivityIndicator color="#0A2540" /> : <Text style={styles.primaryButtonText}>{isSignUp ? 'Créer le compte' : 'Se connecter'}</Text>}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setIsSignUp(current => !current)}>
              <Text style={styles.link}>{isSignUp ? 'J’ai déjà un compte' : 'Créer un compte'}</Text>
            </TouchableOpacity>
          </View>
        )}

        {!!message && <Text style={styles.message}>{message}</Text>}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: ThemeColor.background },
  container: { flex: 1, padding: 24, backgroundColor: ThemeColor.background },
  back: { color: ThemeColor.primary, fontSize: 18, marginBottom: 28 },
  title: { color: ThemeColor.primary, fontSize: 28, fontWeight: '700' },
  subtitle: { color: '#617086', fontSize: 15, marginTop: 8, marginBottom: 28 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20, gap: 14 },
  cardTitle: { color: ThemeColor.primary, fontSize: 20, fontWeight: '700' },
  email: { color: '#617086', fontSize: 15 },
  info: { color: '#617086', lineHeight: 21 },
  input: { borderWidth: 1, borderColor: '#D9E0E8', borderRadius: 12, paddingHorizontal: 14, height: 52, color: ThemeColor.primary },
  primaryButton: { backgroundColor: '#FFCB09', borderRadius: 12, minHeight: 50, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  primaryButtonText: { color: '#0A2540', fontWeight: '700' },
  secondaryButton: { borderWidth: 1, borderColor: '#D9E0E8', borderRadius: 12, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  secondaryButtonText: { color: ThemeColor.primary, fontWeight: '700' },
  link: { color: ThemeColor.primary, textAlign: 'center', fontWeight: '600', padding: 8 },
  message: { color: ThemeColor.primary, marginTop: 18, lineHeight: 21 },
});
