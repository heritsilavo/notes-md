import React, {useCallback, useEffect, useState} from 'react';
import {Alert, ScrollView, StyleSheet, View} from 'react-native';
import {NavigationProp, ParamListBase, useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button, Card, Divider, Text, TextInput} from 'react-native-paper';
import {ThemeColor} from '../../../../constants/colors';
import {EnumRouteNames} from '../../../../types/enum-route-names';
import {FinanceLocalService} from '../../infrastructure/finance-local-service';
import type {FinanceSettings} from '../../infrastructure/finance-local-service';
import {asNonNegativeAmountMGA} from '../../domain/money';
import {asISODateTime} from '../../domain/types';
import type {CycleBudget, FinancialTransaction, PayCycleKey} from '../../domain/types';
import {buildCycleBudgetOverview} from '../../domain/cycle-budgets';
import {getPayCycleKeyForInstant, shiftPayCycleKey} from '../../domain/periods';
import {categoryLabel} from '../../domain/categories';
import {formatMoneyMGA} from '../../format-finance';
import CycleNavigator from '../../components/CycleNavigator/CycleNavigator';
import CycleSummaryCard from '../../components/CycleSummaryCard/CycleSummaryCard';
import EnvelopeProgress from '../../components/EnvelopeProgress/EnvelopeProgress';
import FinanceCategorySelector from '../../components/FinanceCategorySelector/FinanceCategorySelector';
import FinanceFormModal from '../../components/FinanceFormModal/FinanceFormModal';
import FinanceScreenIntro from '../../components/FinanceScreenIntro/FinanceScreenIntro';
import {useFinanceCategories} from '../../hooks/useFinanceCategories';

type Props = {navigation: NavigationProp<ParamListBase>};
type BudgetsData = {budgets: CycleBudget[]; transactions: FinancialTransaction[]; settings: FinanceSettings};

export default function FinanceBudgetsScreen({navigation}: Props) {
  const focused = useIsFocused();
  const {categories, ranked, refresh: refreshCategories, createCategory} = useFinanceCategories();
  const [data, setData] = useState<BudgetsData | null>(null);
  const [selectedCycle, setSelectedCycle] = useState<PayCycleKey | null>(null);
  const [category, setCategory] = useState('');
  const [editingId, setEditingId] = useState<string | undefined>();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    const [budgets, transactions, settings] = await Promise.all([
      FinanceLocalService.getCycleBudgets(),
      FinanceLocalService.getTransactions(),
      FinanceLocalService.getSettings(),
      refreshCategories(),
    ]);
    setData({budgets, transactions, settings});
  }, [refreshCategories]);

  useEffect(() => {
    if (focused) {
      load().catch(() => setError('Impossible de charger les enveloppes.'));
    }
  }, [focused, load]);

  const openForm = (values: {id?: string; categoryId?: string; amount?: string} = {}) => {
    setEditingId(values.id);
    setCategory(values.categoryId ?? '');
    setAmount(values.amount ?? '');
    setError('');
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setError('');
  };

  const run = async (operation: () => Promise<unknown>) => {
    setError('');
    setBusy(true);
    try {
      await operation();
      setShowForm(false);
      await load();
    } catch (operationError) {
      setError(operationError instanceof Error ? operationError.message : 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <View style={styles.content}>
          <Text variant="headlineSmall" style={styles.title}>Enveloppes</Text>
          <Text style={error ? styles.error : styles.muted}>{error || 'Chargement…'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const {budgets, transactions, settings} = data;
  const now = asISODateTime(new Date());
  const currentCycle = getPayCycleKeyForInstant(now, settings.payDay, settings.timeZone);
  const cycle = selectedCycle ?? currentCycle;
  const previousCycle = shiftPayCycleKey(cycle, -1);
  const overview = buildCycleBudgetOverview(budgets, transactions, cycle, now, settings);
  const previousCount = budgets.filter(item => item.cycleKey === previousCycle).length;
  const toAllocateMGA = settings.expectedSalaryMGA === null
    ? null
    : settings.expectedSalaryMGA - overview.allocatedMGA;

  const save = () => {
    const normalized = amount.replace(/[\s\u00a0\u202f]/g, '');
    const parsed = Number(normalized);
    if (!category.trim()) {
      setError('Choisis une catégorie.');
      return;
    }
    if (!/^\d+$/.test(normalized) || !Number.isSafeInteger(parsed)) {
      setError('Saisis un montant entier en ariary, zéro compris.');
      return;
    }
    run(() => FinanceLocalService.saveCycleBudget({
      cycleKey: cycle,
      categoryId: category.trim(),
      allocatedMGA: asNonNegativeAmountMGA(parsed),
    }, editingId));
  };

  const confirmDelete = () => {
    if (!editingId) {return;}
    Alert.alert(
      'Supprimer cette enveloppe ?',
      'Seul le plafond de ce cycle est supprimé. Tes opérations restent enregistrées.',
      [
        {text: 'Annuler', style: 'cancel'},
        {text: 'Supprimer', style: 'destructive', onPress: () => run(() => FinanceLocalService.deleteCycleBudget(editingId))},
      ],
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineSmall" style={styles.title}>Enveloppes</Text>
        <CycleNavigator
          cycle={cycle}
          currentCycle={currentCycle}
          payDay={settings.payDay}
          maxCycle={shiftPayCycleKey(currentCycle, 1)}
          onChange={setSelectedCycle}
        />

        {overview.envelopes.length ? (
          <>
            <CycleSummaryCard overview={overview} />
            {toAllocateMGA !== null ? (
              <Text style={toAllocateMGA < 0 ? styles.warning : styles.muted}>
                {toAllocateMGA < 0
                  ? `Tes enveloppes dépassent ton salaire attendu de ${formatMoneyMGA(-toAllocateMGA)}.`
                  : `Il reste ${formatMoneyMGA(toAllocateMGA)} de ton salaire attendu à répartir ou à épargner.`}
              </Text>
            ) : null}
            <Card style={styles.card}>
              <Card.Content>
                {overview.envelopes.map((envelope, index) => (
                  <View key={envelope.budget.id}>
                    {index > 0 ? <Divider /> : null}
                    <EnvelopeProgress
                      envelope={envelope}
                      categories={categories}
                      onPress={() => openForm({
                        id: envelope.budget.id,
                        categoryId: envelope.budget.categoryId,
                        amount: String(envelope.budget.allocatedMGA),
                      })}
                    />
                  </View>
                ))}
                <Text variant="bodySmall" style={styles.muted}>Touche une enveloppe pour la modifier ou la supprimer.</Text>
              </Card.Content>
            </Card>
          </>
        ) : (
          <FinanceScreenIntro text="Répartis ton salaire en enveloppes : un montant par catégorie, valable d’une paie à la suivante. Chaque dépense de la catégorie est déduite automatiquement." />
        )}

        {previousCount > 0 && !overview.envelopes.length ? (
          <Button
            mode="contained"
            icon="content-copy"
            disabled={busy}
            onPress={() => run(() => FinanceLocalService.copyCycleBudgets(previousCycle, cycle))}>
            Reprendre les enveloppes du cycle précédent ({previousCount})
          </Button>
        ) : null}
        <Button
          mode={previousCount > 0 && !overview.envelopes.length ? 'outlined' : 'contained'}
          icon="plus"
          onPress={() => openForm()}>
          Nouvelle enveloppe
        </Button>
        {error && !showForm ? <Text style={styles.error}>{error}</Text> : null}

        {overview.uncovered.length ? (
          <Card style={styles.card}>
            <Card.Content>
              <Text variant="titleMedium">Dépenses sans enveloppe</Text>
              <Text variant="bodySmall" style={styles.muted}>Ces dépenses du cycle ne sont comptées dans aucune enveloppe.</Text>
              {overview.uncovered.map(item => (
                <View key={item.categoryId ?? 'none'} style={styles.row}>
                  <View style={styles.flex}>
                    <Text>{item.categoryId ? categoryLabel(item.categoryId, categories) : 'Sans catégorie'}</Text>
                    <Text variant="bodySmall" style={styles.muted}>{formatMoneyMGA(item.amountMGA)}</Text>
                  </View>
                  {item.categoryId ? (
                    <Button compact onPress={() => openForm({categoryId: item.categoryId!})}>Créer l’enveloppe</Button>
                  ) : null}
                </View>
              ))}
            </Card.Content>
          </Card>
        ) : null}

        <Button icon="calendar" onPress={() => navigation.navigate(EnumRouteNames.FINANCE_SETTINGS)}>
          Jour de paie : le {settings.payDay} · Modifier
        </Button>
      </ScrollView>

      <FinanceFormModal
        error={error}
        visible={showForm}
        title={editingId ? 'Modifier l’enveloppe' : 'Nouvelle enveloppe'}
        onDismiss={closeForm}
        footer={(
          <>
            {editingId ? <Button textColor="#B3261E" disabled={busy} onPress={confirmDelete}>Supprimer</Button> : null}
            <Button disabled={busy} onPress={closeForm}>Annuler</Button>
            <Button mode="contained" disabled={busy} onPress={save}>Enregistrer</Button>
          </>
        )}>
        <FinanceCategorySelector value={category} onChange={id => setCategory(id ?? '')}
          categories={categories} ranked={ranked} onCreate={createCategory} />
        <TextInput label="Montant pour tout le cycle (Ar)" value={amount} onChangeText={setAmount} keyboardType="number-pad" mode="outlined" />
      </FinanceFormModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#F5F7FA'},
  content: {padding: 16, paddingBottom: 24, gap: 14},
  title: {color: ThemeColor.primary, fontWeight: '700'},
  muted: {color: '#687887'},
  card: {backgroundColor: '#FFFFFF', borderRadius: 16},
  row: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 10},
  flex: {flex: 1},
  error: {color: '#B3261E'},
  warning: {color: '#9B3F00'},
});
