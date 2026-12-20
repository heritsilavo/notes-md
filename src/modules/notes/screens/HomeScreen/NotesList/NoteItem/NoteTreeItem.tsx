import React, { useState } from 'react';
import { Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import { Portal } from 'react-native-paper';
import { NoteDTO } from '../../../../../../types/model/note';
import { useNavigation, NavigationProp, ParamListBase } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { EnumRouteNames } from '../../../../../../types/enum-route-names';
import { getNoteColors } from '../../../../../../functions/NotesItem/get-note-color';
import { ThemeColor } from '../../../../../../constants/colors';
import ContextualMenuModal from './Modals/ContextualMenuModal';
import ConfirmDeleteModal from './Modals/ConfirmDeleteModal';
import ShareNoteModal from './Modals/ShareNoteModal';
import { useAuth } from '../../../../../../contexts/AuthContext';
import { useConnectionState } from '../../../../../../app/connection/ConnectionStateContext';
import Toast from 'react-native-toast-message';
import { RemoteNoteService } from '../../../../../../services/remote-notes-services';
import { connectionService } from '../../../../../../services/conneciont-service';
import { WatermelonNoteService } from '../../../../../../services/watermelon-notes-service';
import { useRefreshNote } from '../../HomeScreen';
import { WatermelonWaitingActionService } from '../../../../../../services/watermelon-waiting-action-service';

type NoteTreeItemData = NoteDTO & { enfantNotes?: NoteTreeItemData[] };

type NoteTreeItemProps = {
  item: NoteTreeItemData;
  index: number;
};

export const NoteTreeItem: React.FC<NoteTreeItemProps> = ({ item }) => {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const [expanded, setExpanded] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [shareVisible, setShareVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const { backgroundColor, textColor } = getNoteColors(item.typenote);
  const { user } = useAuth();
  const connectionState = useConnectionState();
  const refreshNote = useRefreshNote();
  const canShare = !!user && !!item.supabase_id && item.synced &&
    !!connectionState?.isConnected && !!connectionState.isInternetReachable;

  const handlePress = () => {
    navigation.navigate(EnumRouteNames.NOTE_EDITOR, {
      note: item,
      isEditing: false,
      isExistingNote: true,
    });
  };

  const handleEdit = () => {
    setMenuVisible(false);
    navigation.navigate(EnumRouteNames.NOTE_EDITOR, {
      note: item,
      isEditing: true,
      isExistingNote: true,
    });
  };

  const confirmDelete = async () => {
    setBusy(true);
    let localDeleteCommitted = false;
    try {
      await WatermelonNoteService.deleteWithWaitingAction(item.id);
      localDeleteCommitted = true;
      setDeleteVisible(false);
      refreshNote();
      if (user && connectionState?.isConnected && connectionState.isInternetReachable && await connectionService.isConnected()) {
        const result = await WatermelonWaitingActionService.applyAndDeleteAll(user.id);
        if (result.failed || result.applied === 0) {
          Toast.show({ type: 'error', text1: 'Suppression locale enregistrée', text2: 'La synchronisation reste en attente.' });
          return;
        }
      }
      Toast.show({ type: 'success', text1: 'Note supprimée', text2: 'La suppression est enregistrée localement.' });
    } catch (error) {
      Toast.show({ type: 'error', text1: localDeleteCommitted ? 'Suppression locale enregistrée' : 'Erreur de suppression', text2: localDeleteCommitted ? 'La synchronisation reste en attente.' : error instanceof Error ? error.message : 'Réessaie plus tard.' });
    } finally {
      setBusy(false);
    }
  };

  const handleSendCopy = async (email: string) => {
    if (!canShare || !item.supabase_id) return;
    try {
      setBusy(true);
      const copiedNoteId = await RemoteNoteService.copyToUser(item.supabase_id, email);
      if (!copiedNoteId) throw new Error('Compte destinataire introuvable ou envoi refusé.');
      setShareVisible(false);
      Toast.show({ type: 'success', text1: 'Copie envoyée', text2: 'Le destinataire recevra une note indépendante.' });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Envoi impossible', text2: error instanceof Error ? error.message : 'Réessaie plus tard.' });
    } finally {
      setBusy(false);
    }
  };

  const hasChildren = item.enfantNotes && item.enfantNotes.length > 0;

  return (
    <View>
      <View style={styles.rowWrap}>
        <View style={[styles.hierarchyBar, { backgroundColor: ThemeColor.primary, opacity: 0.18 }]} />
        <View style={[styles.row, { backgroundColor, borderColor: ThemeColor.primary + '22', shadowColor: ThemeColor.primary + '33' }]}>
          {hasChildren ? (
            <TouchableOpacity onPress={() => setExpanded(value => !value)} style={styles.arrowButton}>
              <Icon name={expanded ? 'expand-more' : 'chevron-right'} size={26} color={ThemeColor.primary} />
            </TouchableOpacity>
          ) : (
            <View style={styles.arrowPlaceholder} />
          )}
          <TouchableOpacity
            style={[styles.noteButton, { backgroundColor, borderColor: ThemeColor.primary + '22' }]}
            onPress={handlePress}
            activeOpacity={0.7}
          >
            <Text style={[styles.noteTitle, { color: textColor }]} numberOfLines={1}>{item.nom_note}</Text>
            {Array.isArray(item.categorie) && item.categorie.length > 0 && (
              <View style={styles.categoriesContainer}>
                {item.categorie.map((category, index) => (
                  <Text key={`${category}${index}`} style={styles.categoryBadge}>{category}</Text>
                ))}
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.optionsButton}
            onPress={() => setMenuVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Options de la note"
            hitSlop={8}
          >
            <Text style={styles.optionsText}>⋯</Text>
          </TouchableOpacity>
        </View>
      </View>

      {expanded && hasChildren && (
        <View style={styles.childrenContainer}>
          {item.enfantNotes!.map((child, index) => (
            <NoteTreeItem key={child.id} item={child} index={index} />
          ))}
        </View>
      )}

      <Portal>
        <ContextualMenuModal
          visible={menuVisible}
          hideDialog={() => setMenuVisible(false)}
          handleEditNote={handleEdit}
          handleDeleteNote={() => {
            setMenuVisible(false);
            setDeleteVisible(true);
          }}
          handleShareNote={() => {
            setMenuVisible(false);
            setShareVisible(true);
          }}
          canShare={canShare}
        />
        <ConfirmDeleteModal
          deleteVisible={deleteVisible}
          hideDeleteDialog={() => setDeleteVisible(false)}
          confirmDelete={confirmDelete}
        />
        <ShareNoteModal
          visible={shareVisible}
          busy={busy}
          onDismiss={() => setShareVisible(false)}
          onSendCopy={handleSendCopy}
        />
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  rowWrap: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  hierarchyBar: {
    width: 4,
    borderRadius: 2,
    marginRight: 8,
    marginVertical: 4,
    alignSelf: 'stretch',
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 0,
    borderRadius: 8,
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 4,
  },
  arrowButton: {
    marginRight: 6,
    padding: 2,
    borderRadius: 16,
    backgroundColor: ThemeColor.secondary + '22',
  },
  arrowPlaceholder: {
    width: 26,
    height: 26,
    marginRight: 6,
  },
  noteButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    justifyContent: 'center',
    borderWidth: 1,
  },
  optionsButton: {
    width: 42,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsText: {
    color: ThemeColor.primary,
    fontSize: 26,
    lineHeight: 30,
  },
  noteTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.1,
    marginBottom: 2,
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 2,
  },
  categoryBadge: {
    backgroundColor: '#E0E7FF',
    color: '#1A365D',
    fontSize: 11,
    fontWeight: '700',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginRight: 4,
    marginBottom: 2,
    overflow: 'hidden',
  },
  childrenContainer: {
    marginLeft: 32,
    borderLeftWidth: 2,
    borderLeftColor: ThemeColor.primary + '18',
    paddingLeft: 8,
    marginTop: 2,
  },
});
