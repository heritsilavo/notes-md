import React, { useState } from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ThemeColor } from '../../constants/colors';
import { useAuth } from '../../contexts/AuthContext';

export default function BiometricLockScreen() {
  const { authenticateBiometric, signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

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

  const usePassword = async () => {
    await signOut();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>NoteMD verrouillé</Text>
        <Text style={styles.subtitle}>Confirme ton identité pour retrouver ta session.</Text>
        <TouchableOpacity style={styles.primaryButton} onPress={unlock} disabled={busy}>
          {busy ? <ActivityIndicator color={ThemeColor.primary} /> : <Text style={styles.primaryButtonText}>Déverrouiller avec l’empreinte</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryButton} onPress={usePassword} disabled={busy}>
          <Text style={styles.secondaryButtonText}>Utiliser le mot de passe</Text>
        </TouchableOpacity>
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
  message: { color: ThemeColor.primary, marginTop: 18, textAlign: 'center', lineHeight: 21 },
});
