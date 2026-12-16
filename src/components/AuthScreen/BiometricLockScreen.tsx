import React, { useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ThemeColor } from '../../constants/colors';
import { useAuth } from '../../contexts/AuthContext';

export default function BiometricLockScreen() {
  const { authenticateBiometric, authenticateWithPassword, user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [passwordMode, setPasswordMode] = useState(false);
  const [password, setPassword] = useState('');

  const unlock = async () => {
    setBusy(true);
    setMessage('');
    try {
      await authenticateBiometric();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Déverrouillage biométrique impossible.');
    } finally {
      setBusy(false);
    }
  };

  const usePassword = () => {
    setMessage('');
    setPasswordMode(true);
  };

  const verifyPassword = async () => {
    setBusy(true);
    setMessage('');
    try {
      await authenticateWithPassword(password);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Vérification du mot de passe impossible.');
    } finally {
      setPassword('');
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>NoteMD verrouillé</Text>
        {passwordMode ? (
          <>
            <Text style={styles.subtitle}>
              Saisis le mot de passe du compte {user?.email || 'connecté'} pour déverrouiller ta session.
            </Text>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              editable={!busy}
              onChangeText={setPassword}
              onSubmitEditing={verifyPassword}
              placeholder="Mot de passe"
              placeholderTextColor="#8A96A6"
              returnKeyType="done"
              secureTextEntry
              style={styles.input}
              value={password}
            />
            <TouchableOpacity style={styles.primaryButton} onPress={verifyPassword} disabled={busy}>
              {busy ? <ActivityIndicator color={ThemeColor.primary} /> : <Text style={styles.primaryButtonText}>Vérifier le mot de passe</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => { setPassword(''); setPasswordMode(false); setMessage(''); }} disabled={busy}>
              <Text style={styles.secondaryButtonText}>Retour à l’empreinte</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.subtitle}>Confirme ton identité pour retrouver ta session.</Text>
            <TouchableOpacity style={styles.primaryButton} onPress={unlock} disabled={busy}>
              {busy ? <ActivityIndicator color={ThemeColor.primary} /> : <Text style={styles.primaryButtonText}>Déverrouiller avec l’empreinte</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={usePassword} disabled={busy}>
              <Text style={styles.secondaryButtonText}>Utiliser le mot de passe</Text>
            </TouchableOpacity>
          </>
        )}
        {!!message && <Text style={styles.message}>{message}</Text>}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: ThemeColor.background },
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: ThemeColor.background },
  title: { color: ThemeColor.primary, fontSize: 28, fontWeight: '700', textAlign: 'center' },
  subtitle: { color: '#617086', fontSize: 15, marginTop: 10, marginBottom: 28, textAlign: 'center' },
  primaryButton: { backgroundColor: '#FFCB09', borderRadius: 12, minHeight: 52, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  primaryButtonText: { color: ThemeColor.primary, fontWeight: '700' },
  secondaryButton: { borderWidth: 1, borderColor: '#D9E0E8', borderRadius: 12, minHeight: 52, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  secondaryButtonText: { color: ThemeColor.primary, fontWeight: '700' },
  input: { borderWidth: 1, borderColor: '#D9E0E8', borderRadius: 12, paddingHorizontal: 14, height: 52, color: ThemeColor.primary, backgroundColor: '#FFFFFF', marginTop: 18 },
  message: { color: ThemeColor.primary, marginTop: 18, textAlign: 'center', lineHeight: 21 },
});
