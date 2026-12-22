import React, {useState} from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Divider, Menu} from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {ThemeColor} from '../../../../../constants/colors';
import {NotesSortBy, NotesSortOrder, NotesViewType} from './notes-list-preferences';

type NotesListControlsProps = {
  viewType: NotesViewType;
  sortBy: NotesSortBy;
  sortOrder: NotesSortOrder;
  onViewChange: (view: NotesViewType) => void;
  onSortChange: (sortBy: NotesSortBy, sortOrder: NotesSortOrder) => void;
};

export default function NotesListControls({
  viewType, sortBy, sortOrder, onViewChange, onSortChange,
}: NotesListControlsProps) {
  const [sortVisible, setSortVisible] = useState(false);
  const [viewVisible, setViewVisible] = useState(false);
  const sortLabel = `${sortBy === 'date' ? 'Date' : 'Nom'} ${sortOrder === 'asc' ? '↑' : '↓'}`;

  const sortItem = (by: NotesSortBy, order: NotesSortOrder, title: string, icon: string) => (
    <Menu.Item key={title} onPress={() => { onSortChange(by, order); setSortVisible(false); }}
      title={title} leadingIcon={() => <Icon name={icon} size={18} color="#6B7280" />}
      titleStyle={[styles.menuItemText, sortBy === by && sortOrder === order && styles.activeMenuText]} />
  );

  return (
    <View style={styles.container}>
      <Menu visible={sortVisible} onDismiss={() => setSortVisible(false)} contentStyle={styles.menuContent}
        anchor={<TouchableOpacity style={styles.dropdownButton} onPress={() => setSortVisible(true)} activeOpacity={0.7}>
          <Icon name="swap-vert" size={18} color={ThemeColor.primary} style={styles.buttonIcon} />
          <Text style={styles.buttonText}>Tri: {sortLabel}</Text>
          <Icon name="keyboard-arrow-down" size={18} color="#63758A" />
        </TouchableOpacity>}>
        {sortItem('date', 'desc', 'Date (récent → ancien)', 'access-time')}
        {sortItem('date', 'asc', 'Date (ancien → récent)', 'access-time')}
        <Divider style={styles.divider} />
        {sortItem('name', 'asc', 'Nom (A → Z)', 'sort-by-alpha')}
        {sortItem('name', 'desc', 'Nom (Z → A)', 'sort-by-alpha')}
      </Menu>
      <Menu visible={viewVisible} onDismiss={() => setViewVisible(false)} contentStyle={styles.menuContent}
        anchor={<TouchableOpacity style={styles.dropdownButton} onPress={() => setViewVisible(true)} activeOpacity={0.7}>
          <Icon name={viewType === 'CARDS' ? 'grid-view' : 'view-list'} size={18} color={ThemeColor.primary} style={styles.buttonIcon} />
          <Text style={styles.buttonText}>Vue: {viewType === 'CARDS' ? 'Grille' : 'Liste'}</Text>
          <Icon name="keyboard-arrow-down" size={18} color="#63758A" />
        </TouchableOpacity>}>
        {(['CARDS', 'LISTE'] as const).map(view => (
          <Menu.Item key={view} onPress={() => { onViewChange(view); setViewVisible(false); }}
            title={view === 'CARDS' ? 'Grille' : 'Liste'}
            leadingIcon={() => <Icon name={view === 'CARDS' ? 'grid-view' : 'view-list'} size={18} color="#6B7280" />}
            titleStyle={[styles.menuItemText, viewType === view && styles.activeMenuText]} />
        ))}
      </Menu>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flexDirection: 'row', alignItems: 'center', paddingVertical: 4, paddingHorizontal: 4, marginBottom: 10, gap: 10},
  dropdownButton: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F5F7FA', minHeight: 44, minWidth: 150},
  buttonIcon: {marginRight: 6},
  buttonText: {fontSize: 13, fontWeight: '600', color: ThemeColor.primary, flex: 1, textAlign: 'left'},
  menuContent: {backgroundColor: 'white', borderRadius: 12, marginTop: 4, shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.1, shadowRadius: 8, elevation: 8},
  menuItemText: {fontSize: 14, color: '#334155'},
  activeMenuText: {color: ThemeColor.primary, fontWeight: '600'},
  divider: {backgroundColor: '#F3F4F6', height: 1, marginVertical: 4},
});
