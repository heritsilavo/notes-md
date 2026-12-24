import React, {useCallback, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {NavigationProp, ParamListBase, useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button, Card, Text, TextInput} from 'react-native-paper';
import {FinanceLocalService} from '../../infrastructure/finance-local-service';
import {asNonNegativeAmountMGA} from '../../domain/money';
import {asISODateTime, asWeekStartLocalDate} from '../../domain/types';
import type {LocalDate} from '../../domain/types';
import {getWeekStartLocalDateForInstant} from '../../domain/periods';
import {calculateEnvelope, calculateWeeklySpending} from '../../domain/calculations';
import {formatMoneyMGA} from '../../format-finance';
import type {FinancialTransaction, WeeklyBudget} from '../../domain/types';

type Props = {navigation: NavigationProp<ParamListBase>};

function shiftWeek(weekStart: string, offset: number): LocalDate {
  const [year, month, day] = weekStart.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + offset * 7));
  return asWeekStartLocalDate(
    `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`,
  );
}

export default function FinanceBudgetsScreen({navigation}: Props) {
  const focused = useIsFocused();
  const [weekStart, setWeekStart] = useState(() =>
    asWeekStartLocalDate(getWeekStartLocalDateForInstant(asISODateTime(new Date()))),
  );
  const [budgets, setBudgets] = useState<WeeklyBudget[]>([]);
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [allBudgets, allTransactions] = await Promise.all([
      FinanceLocalService.getWeeklyBudgets(),
      FinanceLocalService.getTransactions(),
    ]);
    setBudgets(allBudgets.filter(item => item.weekStart === weekStart));
    setTransactions(allTransactions);
  }, [weekStart]);

  useEffect(() => {
    if (focused) {
      load().catch(() => setError('Impossible de charger les enveloppes.'));
    }
  }, [focused, load]);

  const save = async () => {
    setError('');
    const normalized = amount.replace(/[\s\u00a0]/g, '');
    const parsed = Number(normalized);
    if (!category.trim()) {
      setError('Saisis une catégorie.');
      return;
    }
    if (!/^\d+$/.test(normalized) || !Number.isSafeInteger(parsed)) {
      setError('Saisis une allocation entière en ariary, zéro compris.');
      return;
    }
    try {
      await FinanceLocalService.saveWeeklyBudget({
        weekStart,
        categoryId: category.trim(),
        allocatedMGA: asNonNegativeAmountMGA(parsed),
      });
      setCategory('');
      setAmount('');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Enregistrement impossible.');
    }
  };

  const selectBudget = (budget: WeeklyBudget) => {
    setCategory(budget.categoryId);
    setAmount(String(budget.allocatedMGA));
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineSmall" style={styles.title}>Enveloppes hebdomadaires</Text>
        <Text style={styles.muted}>Les enveloppes sont des plafonds, pas des comptes ni des dépenses.</Text>
        <View style={styles.weekNavigation}>
          <Button onPress={() => setWeekStart(current => shiftWeek(current, -1))}>← Semaine précédente</Button>
          <Text variant="titleMedium">Dès le {weekStart}</Text>
          <Button onPress={() => setWeekStart(current => shiftWeek(current, 1))}>Suivante →</Button>
        </View>
        <Card style={styles.card}>
          <Card.Content style={styles.form}>
            <Text variant="titleMedium">Ajouter ou modifier une enveloppe</Text>
            <TextInput label="Catégorie" value={category} onChangeText={setCategory} mode="outlined" />
            <TextInput label="Allocation (Ar)" value={amount} onChangeText={setAmount} keyboardType="number-pad" mode="outlined" />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button mode="contained" onPress={save}>Enregistrer l’enveloppe</Button>
          </Card.Content>
        </Card>

        <Text variant="titleLarge">Enveloppes de cette semaine</Text>
        {budgets.length ? budgets.map(budget => {
          const spending = calculateWeeklySpending(transactions, asISODateTime(`${weekStart}T12:00:00.000Z`), {
            categoryId: budget.categoryId,
          });
          const summary = calculateEnvelope(budget.allocatedMGA, spending.amountMGA);
          return (
            <Card key={budget.id} style={styles.card} onPress={() => selectBudget(budget)}>
              <Card.Content>
                <View style={styles.row}>
                  <Text variant="titleMedium">{budget.categoryId}</Text>
                  <Text>{formatMoneyMGA(summary.remainingMGA)} restant</Text>
                </View>
                <Text style={styles.muted}>
                  {formatMoneyMGA(spending.amountMGA)} dépensés sur {formatMoneyMGA(budget.allocatedMGA)}
                </Text>
                {summary.exceeded ? <Text style={styles.warning}>Enveloppe dépassée</Text> : null}
                <Text style={styles.editHint}>Toucher pour modifier</Text>
              </Card.Content>
            </Card>
          );
        }) : <Card style={styles.card}><Card.Content><Text>Aucune enveloppe pour cette semaine. Les budgets des semaines adjacentes ne sont pas copiés automatiquement.</Text></Card.Content></Card>}
        <Button onPress={() => navigation.goBack()}>Retour</Button>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#F5F7FA'},
  content: {padding: 16, paddingBottom: 24, gap: 12},
  title: {fontWeight: '700'},
  muted: {color: '#687887'},
  card: {backgroundColor: '#FFFFFF', borderRadius: 14},
  form: {gap: 12},
  weekNavigation: {alignItems: 'center', gap: 4},
  row: {flexDirection: 'row', justifyContent: 'space-between', gap: 8},
  error: {color: '#B3261E'},
  warning: {color: '#9B3F00', marginTop: 4},
  editHint: {color: '#687887', fontSize: 12, marginTop: 6},
});
