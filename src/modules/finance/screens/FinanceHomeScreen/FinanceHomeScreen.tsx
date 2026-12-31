import React, {useCallback, useEffect, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {NavigationProp, ParamListBase, useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button, Card, Divider, Icon, Text} from 'react-native-paper';
import AppSwitcher from '../../../../app/modules/AppSwitcher/AppSwitcher';
import {ThemeColor} from '../../../../constants/colors';
import {EnumRouteNames} from '../../../../types/enum-route-names';
import CycleSummaryCard from '../../components/CycleSummaryCard/CycleSummaryCard';
import EnvelopeProgress from '../../components/EnvelopeProgress/EnvelopeProgress';
import {calculateAccountBalance, calculateTotalBalance} from '../../domain/calculations';
import {buildCycleBudgetOverview} from '../../domain/cycle-budgets';
import type {CycleBudgetOverview} from '../../domain/cycle-budgets';
import type {FinanceCategory} from '../../domain/categories';
import {getPayCycleKeyForInstant, getPayCycleRangeForKey} from '../../domain/periods';
import {cycleLabel} from '../../domain/reports';
import {asISODateTime} from '../../domain/types';
import type {FinancialAccount, FinancialTransaction, PlannedFinancialTransaction} from '../../domain/types';
import {formatFinanceDate, formatLocalDate, formatMoneyMGA, transactionLabel} from '../../format-finance';
import {FinanceCategoryService} from '../../infrastructure/finance-category-service';
import {FinanceLocalService} from '../../infrastructure/finance-local-service';

type Props = {navigation: NavigationProp<ParamListBase>};

type DashboardData = {
  accounts: FinancialAccount[];
  transactions: FinancialTransaction[];
  planned: PlannedFinancialTransaction[];
  categories: FinanceCategory[];
  balance: ReturnType<typeof calculateTotalBalance>;
  overview: CycleBudgetOverview;
  hasEverBudgeted: boolean;
  cycleDates: string;
  nextPayAt: string;
  expectedSalaryMGA: number | null;
};

type SetupStep = {label: string; hint: string; done: boolean; route: EnumRouteNames};

const HOME_ENVELOPES = 4;

export default function FinanceHomeScreen({navigation}: Props) {
  const focused = useIsFocused();
  const [data, setData] = useState<DashboardData | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setFailed(false);
      const [accounts, transactions, planned, budgets, settings, catalog] = await Promise.all([
        FinanceLocalService.getAccounts(),
        FinanceLocalService.getTransactions(),
        FinanceLocalService.getPlannedTransactions(),
        FinanceLocalService.getCycleBudgets(),
        FinanceLocalService.getSettings(),
        FinanceCategoryService.getCatalog(),
      ]);
      const now = asISODateTime(new Date());
      const cycle = getPayCycleKeyForInstant(now, settings.payDay, settings.timeZone);
      setData({
        accounts,
        transactions,
        planned: planned.filter(item => item.status === 'planned'),
        categories: catalog.categories,
        balance: calculateTotalBalance(accounts, transactions),
        overview: buildCycleBudgetOverview(budgets, transactions, cycle, now, settings),
        hasEverBudgeted: budgets.length > 0,
        cycleDates: cycleLabel(cycle, settings.payDay),
        nextPayAt: getPayCycleRangeForKey(cycle, settings.payDay, settings.timeZone).endExclusive,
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
  const overview = data?.overview;
  const steps: SetupStep[] = data ? [
    {label: 'Ajoute un compte', hint: 'Espèces, banque ou mobile money, avec son solde.', done: data.accounts.length > 0, route: EnumRouteNames.FINANCE_ACCOUNTS},
    {label: 'Indique ta paie', hint: 'Le jour et le montant attendu définissent ton cycle.', done: data.expectedSalaryMGA !== null, route: EnumRouteNames.FINANCE_SETTINGS},
    {label: 'Crée tes enveloppes', hint: 'Un montant par catégorie pour tenir jusqu’à la prochaine paie.', done: data.hasEverBudgeted, route: EnumRouteNames.FINANCE_BUDGETS},
  ] : [];
  const showSetup = data !== null && (data.accounts.length === 0 || !data.hasEverBudgeted);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text variant="headlineSmall" style={styles.title}>Finance</Text>
            <Text variant="bodyMedium" style={styles.muted}>{data ? `Cycle : ${data.cycleDates}` : 'Chargement…'}</Text>
          </View>
          <AppSwitcher navigation={navigation} currentApp="finance" />
        </View>

        {failed ? (
          <Card style={styles.card}><Card.Content><Text>Impossible de charger les données Finance.</Text><Button onPress={load}>Réessayer</Button></Card.Content></Card>
        ) : null}

        {overview ? (
          <CycleSummaryCard overview={overview}>
            <Button
              mode="contained"
              icon="plus"
              buttonColor={ThemeColor.secondary}
              textColor={ThemeColor.primary}
              style={styles.heroButton}
              onPress={() => navigation.navigate(EnumRouteNames.FINANCE_OPERATIONS, {openForm: true})}>
              Nouvelle opération
            </Button>
          </CycleSummaryCard>
        ) : null}

        {showSetup ? (
          <Card style={styles.card}>
            <Card.Content>
              <Text variant="titleMedium">Pour bien démarrer</Text>
              {steps.map(step => (
                <Pressable key={step.route} accessibilityRole="button" accessibilityState={{checked: step.done}} onPress={() => navigate(step.route)} style={styles.step}>
                  <Icon source={step.done ? 'check-circle' : 'circle-outline'} size={24} color={step.done ? '#2E7D32' : '#687887'} />
                  <View style={styles.flex}>
                    <Text variant="titleSmall">{step.label}</Text>
                    <Text variant="bodySmall" style={styles.muted}>{step.hint}</Text>
                  </View>
                  <Icon source="chevron-right" size={22} color="#687887" />
                </Pressable>
              ))}
            </Card.Content>
          </Card>
        ) : null}

        {overview && !showSetup ? (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.row}>
                <Text variant="titleMedium">Enveloppes du cycle</Text>
                <Button compact onPress={() => navigate(EnumRouteNames.FINANCE_BUDGETS)}>
                  {overview.envelopes.length ? 'Tout voir' : 'Préparer'}
                </Button>
              </View>
              {overview.envelopes.length ? overview.envelopes.slice(0, HOME_ENVELOPES).map(envelope => (
                <EnvelopeProgress
                  key={envelope.budget.id}
                  envelope={envelope}
                  categories={data?.categories ?? []}
                  onPress={() => navigate(EnumRouteNames.FINANCE_BUDGETS)}
                />
              )) : (
                <Text style={styles.muted}>Nouveau cycle : reprends tes enveloppes du cycle précédent ou crées-en de nouvelles.</Text>
              )}
            </Card.Content>
          </Card>
        ) : null}

        {data && overview ? (
          <Card style={styles.card}>
            <Card.Content>
              <Text variant="titleMedium">Entrées et sorties du cycle</Text>
              <View style={styles.row}><Text>Revenus reçus</Text><Text style={styles.income}>+ {formatMoneyMGA(overview.incomeMGA)}</Text></View>
              <View style={styles.row}><Text>Dépenses</Text><Text style={styles.expense}>− {formatMoneyMGA(overview.expenseMGA)}</Text></View>
              <Divider style={styles.divider} />
              <Text variant="bodySmall" style={styles.muted}>
                Prochaine paie le {formatLocalDate(data.nextPayAt)}
                {data.expectedSalaryMGA === null ? '' : ` · ${formatMoneyMGA(data.expectedSalaryMGA)} attendus`}
              </Text>
            </Card.Content>
          </Card>
        ) : null}

        {data?.accounts.length ? (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.row}>
                <Text variant="titleMedium">Argent sur tes comptes</Text>
                <Button compact onPress={() => navigate(EnumRouteNames.FINANCE_ACCOUNTS)}>Gérer</Button>
              </View>
              <Text variant="headlineSmall" style={styles.title}>
                {data.balance.status === 'known' ? formatMoneyMGA(data.balance.amountMGA) : 'Solde à renseigner'}
              </Text>
              {data.accounts.map(account => {
                const accountBalance = calculateAccountBalance(account, data.transactions);
                return (
                  <View key={account.id} style={styles.row}>
                    <Text style={styles.flex}>{account.name}{account.active ? '' : ' · archivé'}</Text>
                    <Text>{accountBalance.status === 'known' ? formatMoneyMGA(accountBalance.amountMGA) : 'À renseigner'}</Text>
                  </View>
                );
              })}
            </Card.Content>
          </Card>
        ) : null}

        {data?.planned.length ? (
          <Card style={styles.card}>
            <Card.Content>
              <Text variant="titleMedium">À venir ({data.planned.length})</Text>
              {data.planned.slice(0, 4).map(item => (
                <View key={item.id} style={styles.row}>
                  <View style={styles.flex}>
                    <Text>{item.description || transactionLabel(item.type)}</Text>
                    <Text variant="bodySmall" style={styles.muted}>{formatLocalDate(item.dueAt)}</Text>
                  </View>
                  <Text>{formatMoneyMGA(item.amountMGA)}</Text>
                </View>
              ))}
            </Card.Content>
          </Card>
        ) : null}

        {data?.transactions.length ? (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.row}>
                <Text variant="titleMedium">Dernières opérations</Text>
                <Button compact onPress={() => navigate(EnumRouteNames.FINANCE_OPERATIONS)}>Historique</Button>
              </View>
              {data.transactions.slice(0, 5).map(transaction => (
                <View key={transaction.id} style={styles.row}>
                  <View style={styles.flex}>
                    <Text>{transaction.description || transactionLabel(transaction.type)}</Text>
                    <Text variant="bodySmall" style={styles.muted}>{formatFinanceDate(transaction.occurredAt)}</Text>
                  </View>
                  <Text>{formatMoneyMGA(transaction.amountMGA)}</Text>
                </View>
              ))}
            </Card.Content>
          </Card>
        ) : null}

        <Button mode="outlined" icon="chart-line" onPress={() => navigate(EnumRouteNames.FINANCE_ANALYTICS)}>Voir mes analyses</Button>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#F5F7FA'},
  content: {padding: 16, paddingBottom: 32, gap: 14},
  header: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  title: {color: ThemeColor.primary, fontWeight: '700'},
  muted: {color: '#687887'},
  card: {borderRadius: 16, backgroundColor: '#FFFFFF'},
  heroButton: {marginTop: 8},
  step: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8},
  flex: {flex: 1},
  row: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 8},
  divider: {marginVertical: 10},
  income: {color: '#2E7D32', fontWeight: '700'},
  expense: {color: '#B3261E', fontWeight: '700'},
});
