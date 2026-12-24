import React, {useCallback, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {NavigationProp, ParamListBase, useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button, Card, Divider, Text} from 'react-native-paper';
import AppSwitcher from '../../../../app/modules/AppSwitcher/AppSwitcher';
import {ThemeColor} from '../../../../constants/colors';
import {calculateAccountBalance, calculateEnvelope, calculateTotalBalance, calculateWeeklySpending} from '../../domain/calculations';
import {asNonNegativeAmountMGA} from '../../domain/money';
import {asISODateTime} from '../../domain/types';
import {getPayCycleRangeForInstant, getWeekStartLocalDateForInstant} from '../../domain/periods';
import {FinanceLocalService} from '../../infrastructure/finance-local-service';
import {formatFinanceDate, formatLocalDate, formatMoneyMGA, transactionLabel} from '../../format-finance';
import type {FinancialAccount, FinancialTransaction, PlannedFinancialTransaction} from '../../domain/types';
import {EnumRouteNames} from '../../../../types/enum-route-names';

type Props = {navigation: NavigationProp<ParamListBase>};

type DashboardData = {
  accounts: FinancialAccount[];
  transactions: FinancialTransaction[];
  planned: PlannedFinancialTransaction[];
  balance: ReturnType<typeof calculateTotalBalance>;
  spending: ReturnType<typeof calculateWeeklySpending>;
  envelope: ReturnType<typeof calculateEnvelope> | null;
  weekStart: string;
  nextPayAt: string;
  expectedSalaryMGA: number | null;
};

export default function FinanceHomeScreen({navigation}: Props) {
  const focused = useIsFocused();
  const [data, setData] = useState<DashboardData | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setFailed(false);
      const [accounts, transactions, planned, budgets, settings] = await Promise.all([
        FinanceLocalService.getAccounts(),
        FinanceLocalService.getTransactions(),
        FinanceLocalService.getPlannedTransactions(),
        FinanceLocalService.getWeeklyBudgets(),
        FinanceLocalService.getSettings(),
      ]);
      const now = asISODateTime(new Date());
      const spending = calculateWeeklySpending(transactions, now, {timeZone: settings.timeZone});
      const payCycle = getPayCycleRangeForInstant(now, settings.payDay, settings.timeZone);
      const weekStart = getWeekStartLocalDateForInstant(now, settings.timeZone);
      const weekBudgets = budgets.filter(budget => budget.weekStart === weekStart);
      const totalAllocation = weekBudgets.reduce((sum, budget) => sum + budget.allocatedMGA, 0);
      const envelope = weekBudgets.length
        ? calculateEnvelope(asNonNegativeAmountMGA(totalAllocation), spending.amountMGA)
        : null;
      setData({
        accounts,
        transactions,
        planned: planned.filter(item => item.status === 'planned'),
        balance: calculateTotalBalance(accounts, transactions),
        spending,
        envelope,
        weekStart,
        nextPayAt: payCycle.endExclusive,
        expectedSalaryMGA: settings.expectedSalaryMGA,
      });
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (focused) {
      load();
    }
  }, [focused, load]);

  const navigate = (route: EnumRouteNames) => navigation.navigate(route);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text variant="headlineSmall" style={styles.title}>Finance</Text>
            <Text variant="bodyMedium" style={styles.subtitle}>Suivi local de la semaine</Text>
          </View>
          <AppSwitcher navigation={navigation} currentApp="finance" />
        </View>

        {failed ? (
          <Card style={styles.card}><Card.Content><Text>Impossible de charger les données Finance.</Text><Button onPress={load}>Réessayer</Button></Card.Content></Card>
        ) : null}

        <Card style={styles.balanceCard}>
          <Card.Content>
            <Text variant="labelLarge" style={styles.onPrimary}>Trésorerie enregistrée</Text>
            <Text variant="headlineMedium" style={styles.balance}>
              {data?.balance.status === 'known'
                ? formatMoneyMGA(data.balance.amountMGA)
                : 'À renseigner'}
            </Text>
            <Text variant="bodySmall" style={styles.onPrimary}>
              Calculée depuis les soldes d’ouverture confirmés et les opérations effectives.
            </Text>
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium">Cette semaine</Text>
            <Text variant="bodySmall" style={styles.muted}>{data?.weekStart ?? '—'} · lundi au dimanche</Text>
            <Divider style={styles.divider} />
            <View style={styles.metricRow}>
              <Text>Dépenses effectives</Text>
              <Text variant="titleMedium">{formatMoneyMGA(data?.spending.amountMGA ?? null)}</Text>
            </View>
            <View style={styles.metricRow}>
              <Text>Enveloppes prévues</Text>
              <Text variant="titleMedium">
                {data?.envelope ? formatMoneyMGA(data.envelope.remainingMGA) : 'À configurer'}
              </Text>
            </View>
            {data?.envelope?.exceeded ? (
              <Text style={styles.warning}>Le total effectif dépasse les enveloppes de la semaine.</Text>
            ) : null}
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium">Cycle de paie</Text>
            <Text>Prochaine paie attendue le {data ? formatLocalDate(data.nextPayAt) : '—'}</Text>
            <Text variant="bodySmall" style={styles.muted}>
              Référence : {formatMoneyMGA(data?.expectedSalaryMGA ?? null)} · aucun encaissement automatique
            </Text>
          </Card.Content>
        </Card>

        <View style={styles.actions}>
          <Button mode="contained" icon="plus" onPress={() => navigate(EnumRouteNames.FINANCE_OPERATIONS)}>Nouvelle opération</Button>
        </View>

        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.metricRow}>
              <Text variant="titleMedium">Comptes</Text>
              <Button compact onPress={() => navigate(EnumRouteNames.FINANCE_ACCOUNTS)}>Gérer</Button>
            </View>
            {data?.accounts.length ? data.accounts.map(account => {
              const accountBalance = calculateAccountBalance(account, data.transactions);
              return (
                <View key={account.id} style={styles.metricRow}>
                  <Text>{account.name}{account.active ? '' : ' · archivé'}</Text>
                  <Text>{accountBalance.status === 'known'
                    ? formatMoneyMGA(accountBalance.amountMGA)
                    : 'À renseigner'}</Text>
                </View>
              );
            }) : <Text style={styles.muted}>Aucun compte. Ajoute un compte et renseigne son solde daté pour afficher la trésorerie.</Text>}
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.metricRow}>
              <Text variant="titleMedium">À venir</Text>
              <Text>{data?.planned.length ?? 0}</Text>
            </View>
            {data?.planned.length ? data.planned.slice(0, 4).map(item => (
              <View key={item.id} style={styles.metricRow}>
                <Text>{item.description || transactionLabel(item.type)}</Text>
                <Text>{formatMoneyMGA(item.amountMGA)}</Text>
              </View>
            )) : <Text style={styles.muted}>Aucune opération planifiée.</Text>}
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.metricRow}>
              <Text variant="titleMedium">Dernières opérations</Text>
              <Button compact onPress={() => navigate(EnumRouteNames.FINANCE_OPERATIONS)}>Historique</Button>
            </View>
            {data?.transactions.length ? data.transactions.slice(0, 5).map(transaction => (
              <View key={transaction.id} style={styles.transactionRow}>
                <View style={styles.transactionDescription}>
                  <Text>{transaction.description || transactionLabel(transaction.type)}</Text>
                  <Text variant="bodySmall" style={styles.muted}>{formatFinanceDate(transaction.occurredAt)}</Text>
                </View>
                <Text>{formatMoneyMGA(transaction.amountMGA)}</Text>
              </View>
            )) : <Text style={styles.muted}>Aucune opération effective enregistrée.</Text>}
          </Card.Content>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#F5F7FA'},
  content: {padding: 16, paddingBottom: 32, gap: 14},
  header: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  title: {color: ThemeColor.primary, fontWeight: '700'},
  subtitle: {color: '#566676'},
  card: {borderRadius: 16, backgroundColor: '#FFFFFF'},
  balanceCard: {borderRadius: 16, backgroundColor: ThemeColor.primary},
  onPrimary: {color: '#FFFFFF'},
  balance: {color: '#FFFFFF', fontWeight: '700', marginVertical: 6},
  divider: {marginVertical: 12},
  metricRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 8},
  transactionRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingVertical: 8},
  transactionDescription: {flex: 1},
  muted: {color: '#687887'},
  warning: {color: '#9B3F00', marginTop: 8},
  actions: {gap: 8},
});
