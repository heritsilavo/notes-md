import React from 'react';
import {Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {gold, ink, ui} from '../roadmapStyles';

interface Props {
  visible: boolean;
  title: string;
  onDismiss: () => void;
  onConfirm: () => void;
  confirmLabel: string;
  confirmDisabled?: boolean;
  busy?: boolean;
  destructive?: boolean;
  children: React.ReactNode;
}

export default function RoadmapModal({visible, title, onDismiss, onConfirm,
  confirmLabel, confirmDisabled, busy, destructive, children}: Props) {
  return <Modal visible={visible} transparent animationType="fade"
    onRequestClose={onDismiss} statusBarTranslucent>
    <View style={styles.overlay}>
      <View style={styles.panel}>
        <Text style={styles.title}>{title}</Text>
        <ScrollView style={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        <View style={styles.actions}>
          <TouchableOpacity accessibilityRole="button" disabled={busy}
            onPress={onDismiss} style={styles.cancel}>
            <Text style={styles.cancelText}>Annuler</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button"
            disabled={busy || confirmDisabled} onPress={onConfirm}
            style={[styles.confirm, destructive && styles.destructive,
              (busy || confirmDisabled) && styles.disabled]}>
            <Text style={styles.confirmText}>{busy ? 'Patientez…' : confirmLabel}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  overlay: {flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#0A2540B8'},
  panel: {backgroundColor: 'white', borderRadius: 24, padding: 20, maxHeight: '82%'},
  title: {...ui.heading, fontSize: 22, marginBottom: 14},
  content: {flexGrow: 0},
  actions: {flexDirection: 'row', gap: 12, marginTop: 20},
  cancel: {flex: 1, alignItems: 'center', padding: 14, borderRadius: 12,
    borderWidth: 1, borderColor: '#CFDAE6'},
  cancelText: {color: ink, fontWeight: '700'},
  confirm: {flex: 1, alignItems: 'center', padding: 14, borderRadius: 12,
    backgroundColor: gold},
  destructive: {backgroundColor: '#B63838'},
  disabled: {opacity: 0.5},
  confirmText: {color: ink, fontWeight: '700'},
});
