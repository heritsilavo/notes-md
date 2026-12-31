import React from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {IconButton, Modal, Portal, Surface, Text} from 'react-native-paper';

type Props = {
  visible: boolean;
  title: string;
  onDismiss: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  // Affichée au-dessus des actions, toujours visible même si le formulaire défile.
  error?: string;
  dismissable?: boolean;
};

// Formulaire Finance présenté dans une fenêtre modale commune (en-tête, contenu défilant, actions en bas).
export default function FinanceFormModal({visible, title, onDismiss, children, footer, error, dismissable = true}: Props) {
  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        // Toucher l’extérieur ne ferme pas : la saisie serait perdue par accident.
        dismissable={false}
        dismissableBackButton={dismissable}
        contentContainerStyle={styles.container}>
        <Surface style={styles.sheet} elevation={2}>
          <View style={styles.header}>
            <Text variant="titleLarge" style={styles.title} accessibilityRole="header">{title}</Text>
            <IconButton icon="close" accessibilityLabel="Fermer" onPress={onDismiss} disabled={!dismissable} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
            {children}
          </ScrollView>
          {error ? <Text accessibilityLiveRegion="assertive" style={styles.error}>{error}</Text> : null}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Surface>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  container: {padding: 16, justifyContent: 'center'},
  sheet: {borderRadius: 16, backgroundColor: '#FFFFFF', maxHeight: '90%', overflow: 'hidden'},
  header: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 8, paddingTop: 8},
  title: {flex: 1, fontWeight: '700', color: '#0A2540'},
  body: {paddingHorizontal: 20, paddingBottom: 16, gap: 12},
  error: {color: '#B3261E', paddingHorizontal: 20, paddingVertical: 8},
  footer: {flexDirection: 'row', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#DCE3EA'},
});
