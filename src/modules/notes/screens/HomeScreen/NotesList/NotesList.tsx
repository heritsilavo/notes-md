import React, {useCallback, useMemo, useState} from 'react';
import {RefreshControl, StyleSheet, Text, View} from 'react-native';
import {NoteDTO} from '../../../../../types/model/note';
import {ThemeColor} from '../../../../../constants/colors';
import {ResponsiveGrid} from '../../../../../components/MyFlexibleGrid/responsive-grid/ResponsiveGrid';
import NoteItem from './NoteItem/NoteItem';
import NotesListControls from './NotesListControls';
import {NotesListeWithChilds} from './NotesListeWIthChilds';
import {sortNotes} from './notes-list-preferences';
import {useNotesListPreferences} from './useNotesListPreferences';

interface NotesListProps {
  liste: NoteDTO[];
  onRefresh: () => Promise<void>;
}

export default function NotesList({liste, onRefresh}: NotesListProps) {
  const [refreshing, setRefreshing] = useState(false);
  const {viewType, setViewType, sortBy, setSortBy, sortOrder, setSortOrder} = useNotesListPreferences();
  const sortedNotes = useMemo(() => sortNotes(liste, sortBy, sortOrder), [liste, sortBy, sortOrder]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try { await onRefresh(); } finally { setRefreshing(false); }
  }, [onRefresh]);

  const renderItem = useCallback(({item, index}: {item: typeof sortedNotes[number]; index: number}) => (
    <View style={viewType === 'LISTE' ? styles.listItemWrapper : styles.itemWrapper}>
      <NoteItem item={item} index={index} />
    </View>
  ), [viewType]);

  if (!liste.length) {
    return <View style={styles.emptyContainer}><Text style={styles.emptyText}>Aucune note disponible</Text></View>;
  }

  return (
    <View style={styles.container}>
      <NotesListControls viewType={viewType} sortBy={sortBy} sortOrder={sortOrder}
        onViewChange={setViewType}
        onSortChange={(nextSortBy, nextOrder) => { setSortBy(nextSortBy); setSortOrder(nextOrder); }} />
      {viewType === 'CARDS' ? (
        <ResponsiveGrid data={sortedNotes} maxItemsPerColumn={2} renderItem={renderItem}
          keyExtractor={item => item.id} virtualization virtualizedBufferFactor={2}
          showScrollIndicator={false} style={styles.grid} itemContainerStyle={styles.itemContainer}
          bounces refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh}
            colors={[ThemeColor.primary]} tintColor={ThemeColor.primary} />} />
      ) : <NotesListeWithChilds notes={sortedNotes} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, paddingHorizontal: 16, width: '100%'},
  grid: {flex: 1, backgroundColor: 'transparent'},
  itemContainer: {padding: 8},
  itemWrapper: {flex: 1, height: '100%'},
  listItemWrapper: {width: '100%'},
  emptyContainer: {flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 60, width: '100%'},
  emptyText: {fontSize: 16, color: '#9CA3AF', textAlign: 'center', fontWeight: '500'},
});
