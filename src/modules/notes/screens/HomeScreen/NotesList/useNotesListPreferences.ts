import {useEffect, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {NotesSortBy, NotesSortOrder, NotesViewType} from './notes-list-preferences';

const STORAGE_KEYS = {
  viewType: 'notesList_viewType',
  sortBy: 'notesList_sortBy',
  sortOrder: 'notesList_sortOrder',
};

export function useNotesListPreferences() {
  const [viewType, setViewType] = useState<NotesViewType>('CARDS');
  const [sortBy, setSortBy] = useState<NotesSortBy>('date');
  const [sortOrder, setSortOrder] = useState<NotesSortOrder>('desc');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(STORAGE_KEYS.viewType),
      AsyncStorage.getItem(STORAGE_KEYS.sortBy),
      AsyncStorage.getItem(STORAGE_KEYS.sortOrder),
    ]).then(([storedView, storedSort, storedOrder]) => {
      if (!active) return;
      if (storedView === 'CARDS' || storedView === 'LISTE') setViewType(storedView);
      if (storedSort === 'date' || storedSort === 'name') setSortBy(storedSort);
      if (storedOrder === 'asc' || storedOrder === 'desc') setSortOrder(storedOrder);
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEYS.viewType, viewType);
  }, [ready, viewType]);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEYS.sortBy, sortBy);
  }, [ready, sortBy]);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEYS.sortOrder, sortOrder);
  }, [ready, sortOrder]);

  return {viewType, setViewType, sortBy, setSortBy, sortOrder, setSortOrder};
}
