import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {Button, Dialog, Icon, Portal, Text, TextInput} from 'react-native-paper';
import {
  canonicalCategoryId,
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  cleanCategoryLabel,
  DEFAULT_CATEGORY_COLOR,
  DEFAULT_CATEGORY_ICON,
  findSimilarCategories,
  normalizeCategoryName,
  sameCategory,
} from '../../domain/categories';
import type {FinanceCategory} from '../../domain/categories';

type Props = {
  value: string | null;
  onChange: (id: string | null) => void;
  categories: readonly FinanceCategory[];
  ranked: readonly FinanceCategory[];
  onCreate: (label: string, icon: string, color: string) => Promise<FinanceCategory>;
  optional?: boolean;
};

function CategoryChip({category, selected, onPress}: {
  category: FinanceCategory;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={category.label}
      accessibilityState={{selected}}
      onPress={onPress}
      style={[styles.chip, {borderColor: selected ? category.color : '#DCE3E9',
        backgroundColor: selected ? `${category.color}18` : '#FFFFFF'}]}>
      <Icon source={category.icon} color={category.color} size={18} />
      <Text style={[styles.chipText, selected && {color: category.color, fontWeight: '700'}]}>{category.label}</Text>
      {selected ? <Icon source="check" color={category.color} size={15} /> : null}
    </Pressable>
  );
}

export default function FinanceCategorySelector({
  value, onChange, categories, ranked, onCreate, optional = false,
}: Props) {
  const [panel, setPanel] = useState<'list' | 'create' | null>(null);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [icon, setIcon] = useState(DEFAULT_CATEGORY_ICON);
  const [color, setColor] = useState(DEFAULT_CATEGORY_COLOR);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const selected = categories.find(category => sameCategory(category.id, value));
  const visible = ranked.slice(0, 6);
  if (selected && !visible.some(category => category.id === selected.id)) {
    visible.splice(Math.max(0, visible.length - 1), 1, selected);
  } else if (value && !selected && canonicalCategoryId(value)) {
    visible.splice(Math.max(0, visible.length - 1), 1, {
      id: canonicalCategoryId(value)!, label: value, icon: DEFAULT_CATEGORY_ICON,
      color: DEFAULT_CATEGORY_COLOR, source: 'legacy',
    });
  }
  const filtered = useMemo(() => {
    const query = normalizeCategoryName(search);
    return ranked.filter(category => normalizeCategoryName(category.label).includes(query));
  }, [ranked, search]);
  const exact = categories.find(category => normalizeCategoryName(category.label) === normalizeCategoryName(draft));
  const similar = useMemo(() => exact ? [exact] : findSimilarCategories(draft, categories), [draft, categories, exact]);

  const close = () => {
    setPanel(null);
    setSearch('');
    setDraft('');
    setError('');
    setIcon(DEFAULT_CATEGORY_ICON);
    setColor(DEFAULT_CATEGORY_COLOR);
  };
  const select = (category: FinanceCategory) => {
    onChange(category.id);
    close();
  };
  const create = async () => {
    if (!cleanCategoryLabel(draft) || exact || busy) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      select(await onCreate(draft, icon, color));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Création impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text variant="labelLarge">Catégorie{optional ? ' (facultative)' : ''}</Text>
      <View style={styles.chips}>
        {visible.map(category => (
          <CategoryChip key={category.id} category={category}
            selected={sameCategory(category.id, value)} onPress={() => select(category)} />
        ))}
      </View>
      <View style={styles.actions}>
        <Button compact onPress={() => setPanel('list')}>Voir toutes les catégories</Button>
        {optional && value ? <Button compact onPress={() => onChange(null)}>Retirer</Button> : null}
      </View>
      <Portal>
        <Dialog visible={panel !== null} onDismiss={() => { if (!busy) {close();} }}>
          <Dialog.Title>{panel === 'create' ? 'Créer une catégorie' : 'Choisir une catégorie'}</Dialog.Title>
          {panel === 'list' ? <>
            <Dialog.Content>
              <TextInput label="Rechercher une catégorie" value={search} onChangeText={setSearch} mode="outlined" />
            </Dialog.Content>
            <Dialog.ScrollArea style={styles.scrollArea}>
              <ScrollView keyboardShouldPersistTaps="handled">
                {filtered.map(category => (
                  <Pressable key={category.id} accessibilityRole="button"
                    accessibilityState={{selected: sameCategory(category.id, value)}}
                    onPress={() => select(category)} style={styles.listRow}>
                    <Icon source={category.icon} color={category.color} size={22} />
                    <Text style={styles.rowText}>{category.label}</Text>
                    {sameCategory(category.id, value) ? <Icon source="check" color={category.color} size={20} /> : null}
                  </Pressable>
                ))}
                {!filtered.length ? <Text style={styles.empty}>Aucune catégorie trouvée.</Text> : null}
              </ScrollView>
            </Dialog.ScrollArea>
            <Dialog.Actions>
              <Button onPress={close}>Fermer</Button>
              <Button onPress={() => {setDraft(search); setError(''); setPanel('create');}}>Créer une catégorie</Button>
            </Dialog.Actions>
          </> : panel === 'create' ? <>
            <Dialog.ScrollArea style={styles.scrollArea}>
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.createForm}>
                <TextInput label="Nom de la catégorie" value={draft} onChangeText={setDraft} maxLength={60} mode="outlined" />
                {similar.length ? <View style={styles.suggestions}>
                  <Text variant="labelLarge">Catégories proches</Text>
                  {similar.map(category => <CategoryChip key={category.id} category={category}
                    selected={false} onPress={() => select(category)} />)}
                </View> : null}
                <Text variant="labelLarge">Icône</Text>
                <View style={styles.chips}>
                  {CATEGORY_ICONS.map(item => <Pressable key={item} accessibilityRole="button"
                    accessibilityLabel={`Icône ${item}`} accessibilityState={{selected: icon === item}}
                    onPress={() => setIcon(item)} style={[styles.option, icon === item && styles.optionSelected]}>
                    <Icon source={item} size={21} color={color} />
                  </Pressable>)}
                </View>
                <Text variant="labelLarge">Couleur</Text>
                <View style={styles.chips}>
                  {CATEGORY_COLORS.map(item => <Pressable key={item} accessibilityRole="button"
                    accessibilityLabel={`Couleur ${item}`} accessibilityState={{selected: color === item}}
                    onPress={() => setColor(item)} style={[styles.option, color === item && styles.optionSelected]}>
                    <View style={[styles.swatch, {backgroundColor: item}]} />
                  </Pressable>)}
                </View>
                {exact ? <Text style={styles.error}>Cette catégorie existe déjà. Sélectionne-la ci-dessus.</Text> : null}
                {error ? <Text style={styles.error}>{error}</Text> : null}
              </ScrollView>
            </Dialog.ScrollArea>
            <Dialog.Actions>
              <Button disabled={busy} onPress={() => {setPanel('list'); setError('');}}>Retour</Button>
              <Button disabled={!cleanCategoryLabel(draft) || !!exact || busy} loading={busy} onPress={create}>Créer</Button>
            </Dialog.Actions>
          </> : null}
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {gap: 8},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 6},
  chip: {flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1,
    borderRadius: 18, paddingHorizontal: 9, paddingVertical: 6},
  chipText: {fontSize: 13},
  actions: {flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap'},
  scrollArea: {maxHeight: 360, paddingHorizontal: 0},
  listRow: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 20},
  rowText: {flex: 1},
  createForm: {paddingHorizontal: 20, paddingVertical: 12, gap: 10},
  suggestions: {gap: 6, alignItems: 'flex-start'},
  option: {width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: '#DCE3E9', alignItems: 'center', justifyContent: 'center'},
  optionSelected: {borderColor: '#286C9B', borderWidth: 2, backgroundColor: '#EAF3FA'},
  swatch: {width: 20, height: 20, borderRadius: 10},
  empty: {padding: 16, color: '#687887'},
  error: {color: '#B3261E'},
});
