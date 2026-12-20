import {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, Text, View} from 'react-native';
import {ThemeColor} from '../../../../constants/colors';
import CustomHeader from '../../../../components/CustomHeader/CustomHeader';
import Loading from '../../../../components/Loading/Loading';
import {useAuth} from '../../../../contexts/AuthContext';
import {WatermelonWaitingActionService} from '../../../../services/watermelon-waiting-action-service';
import {WaitingActionDTO} from '../../../../types/model/waiting-action';
import WaitingActionCard from './WaitingActionCard';
import WaitingActionDialogs from './WaitingActionDialogs';

export default function WaitingActionListScreen() {
  const {user} = useAuth();
  const [actions, setActions] = useState<WaitingActionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [selectedAction, setSelectedAction] = useState<WaitingActionDTO | null>(null);
  const [visible, setVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const refreshActions = useCallback(async () => {
    try {
      setLoading(true);
      setActions(await WatermelonWaitingActionService.getAllWaitingAction(user?.id));
    } catch (error) {
      console.error('Error fetching waiting actions:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { refreshActions(); }, [refreshActions]);

  const showAction = (action: WaitingActionDTO) => {
    setSelectedAction(action);
    setVisible(true);
  };

  const closeDetails = () => setVisible(false);

  const deleteAction = async () => {
    if (!selectedAction) return;
    try {
      setDeleting(true);
      await WatermelonWaitingActionService.deleteWaitingAction(selectedAction.id, user?.id);
      setConfirmVisible(false);
      setVisible(false);
      setSelectedAction(null);
      await refreshActions();
    } catch (error) {
      console.error('Error deleting action:', error);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <View style={styles.container}>
      <CustomHeader title="Waiting Actions" />
      {!actions.length ? (
        <View style={styles.empty}><Text style={styles.emptyText}>No waiting actions found.</Text></View>
      ) : (
        <FlatList data={actions} keyExtractor={action => action.id}
          contentContainerStyle={styles.list}
          renderItem={({item}) => <WaitingActionCard action={item} onPress={showAction} />} />
      )}
      <WaitingActionDialogs action={selectedAction} visible={visible}
        confirmVisible={confirmVisible} deleting={deleting} onDismiss={closeDetails}
        onRequestDelete={() => setConfirmVisible(true)}
        onCancelDelete={() => setConfirmVisible(false)} onConfirmDelete={deleteAction} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: ThemeColor.background},
  empty: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  emptyText: {fontSize: 18, color: '#333333'},
  list: {padding: 16},
});
