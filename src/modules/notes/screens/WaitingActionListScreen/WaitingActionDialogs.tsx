import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {Button, Divider, Modal, Portal} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {WaitingActionDTO} from '../../../../types/model/waiting-action';
import {ThemeColor} from '../../../../constants/colors';
import {getWaitingActionNoteTitle, getWaitingActionStyle} from './waiting-action-presentation';

type WaitingActionDialogsProps = {
  action: WaitingActionDTO | null;
  visible: boolean;
  confirmVisible: boolean;
  deleting: boolean;
  onDismiss: () => void;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
};

export default function WaitingActionDialogs({
  action, visible, confirmVisible, deleting, onDismiss, onRequestDelete,
  onCancelDelete, onConfirmDelete,
}: WaitingActionDialogsProps) {
  const presentation = action ? getWaitingActionStyle(action.type_action) : null;
  return (
    <Portal>
      <Modal visible={visible} onDismiss={onDismiss} contentContainerStyle={styles.detailModal}>
        {action && presentation && <View>
          <View style={styles.header}>
            <Icon name={presentation.icon} size={28} color={presentation.color} />
            <Text style={[styles.title, {color: presentation.color}]}>{action.type_action} Action</Text>
          </View>
          <Divider style={styles.divider} />
          <Detail label="Note Title" value={getWaitingActionNoteTitle(action)} />
          <Detail label="Scheduled for" value={new Date(action.note.before.date_heure_note || action.note.after.date_heure_note).toLocaleString()} />
          {action.type_action === 'UPDATE' && <>
            <Text style={styles.label}>Changes:</Text>
            {Object.entries(action.note.changes).map(([key, value]) => {
              const text = String(value);
              return <Text key={key} style={styles.value}>{key}: {text.substring(0, 50)}{text.length > 50 ? '...' : ''}</Text>;
            })}
          </>}
          <Detail label="Action Time" value={new Date(action.time).toLocaleString()} />
          <View style={styles.buttons}>
            <Button mode="outlined" onPress={onDismiss} style={styles.cancel}>Close</Button>
            <Button mode="contained" onPress={onRequestDelete} buttonColor="#F44336">Delete</Button>
          </View>
        </View>}
      </Modal>
      <Modal visible={confirmVisible} onDismiss={onCancelDelete} contentContainerStyle={styles.confirmModal}>
        <Text style={styles.confirmTitle}>Confirm Deletion</Text>
        <Text style={styles.value}>Are you sure you want to delete this waiting action? This action cannot be undone.</Text>
        <View style={styles.buttons}>
          <Button mode="outlined" onPress={onCancelDelete} style={styles.cancel}>Cancel</Button>
          <Button mode="contained" onPress={onConfirmDelete} buttonColor="#F44336" loading={deleting} disabled={deleting}>Delete</Button>
        </View>
      </Modal>
    </Portal>
  );
}

function Detail({label, value}: {label: string; value: string}) {
  return <><Text style={styles.label}>{label}:</Text><Text style={styles.value}>{value}</Text></>;
}

const styles = StyleSheet.create({
  detailModal: {backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 8},
  confirmModal: {backgroundColor: 'white', padding: 20, margin: 40, borderRadius: 8},
  header: {flexDirection: 'row', alignItems: 'center', marginBottom: 10},
  title: {fontSize: 20, fontWeight: 'bold', marginLeft: 10},
  divider: {marginVertical: 10, backgroundColor: '#F5F5F5'},
  label: {fontSize: 14, fontWeight: 'bold', color: ThemeColor.primary, marginTop: 8},
  value: {fontSize: 14, color: '#333333', marginBottom: 8},
  buttons: {flexDirection: 'row', justifyContent: 'flex-end', marginTop: 20},
  cancel: {marginRight: 10, borderColor: ThemeColor.primary},
  confirmTitle: {fontSize: 18, fontWeight: 'bold', color: '#F44336', marginBottom: 10},
});
