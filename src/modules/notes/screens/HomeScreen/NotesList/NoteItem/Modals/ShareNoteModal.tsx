import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ThemeColor } from '../../../../../../../constants/colors';

type ShareNoteModalProps = {
  visible: boolean;
  busy: boolean;
  onDismiss: () => void;
  onSendCopy: (email: string) => Promise<void>;
};

export default function ShareNoteModal({ visible, busy, onDismiss, onSendCopy }: ShareNoteModalProps) {
  const [email, setEmail] = useState('');

  const close = () => {
    if (busy) return;
    setEmail('');
    onDismiss();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Envoyer une copie</Text>
          <Text style={styles.subtitle}>Le destinataire recevra sa propre note. Ta note originale restera inchangée.</Text>
          <TextInput
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor="#8A96A6"
            style={styles.input}
          />
          <TouchableOpacity style={styles.primaryButton} disabled={busy} onPress={() => onSendCopy(email)}>
            <Text style={styles.primaryText}>{busy ? 'Envoi…' : 'Envoyer la copie'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelButton} disabled={busy} onPress={close}>
            <Text style={styles.cancelText}>Annuler</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(10,37,64,0.45)' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 22, gap: 12 },
  title: { color: ThemeColor.primary, fontSize: 21, fontWeight: '700', textAlign: 'center' },
  subtitle: { color: '#617086', lineHeight: 20, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#D9E0E8', borderRadius: 12, paddingHorizontal: 14, height: 50, color: ThemeColor.primary },
  primaryButton: { backgroundColor: '#FFCB09', borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: ThemeColor.primary, fontWeight: '700' },
  cancelButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: '#617086', fontWeight: '600' },
});
