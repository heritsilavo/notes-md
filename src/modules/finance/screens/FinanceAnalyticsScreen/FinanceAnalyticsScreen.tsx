import React, {useCallback, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {NavigationProp, ParamListBase, useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button, Card, RadioButton, Text, TextInput} from 'react-native-paper';
import {asISODateTime} from '../../domain/types';
import type {FinanceCategory} from '../../domain/categories';
import {
  calculateEmergencyFundRunwayMonths,
  calculateLiquidEmergencyAllocationMGA,
  projectCashToDate,
} from '../../domain/analytics';
import {
  buildCategoryBreakdown,
  buildCycleFlows,
  buildCycleReport,
} from '../../domain/reports';
import {calculateNetAllocationRate} from '../../domain/savings-calculations';
import {getPayCycleKeyForInstant, getPayCycleRangeForInstant, getPayCycleRangeForKey} from '../../domain/periods';
import {FinanceLocalService} from '../../infrastructure/finance-local-service';
import type {FinanceSettings} from '../../infrastructure/finance-local-service';
import {FinanceCategoryService} from '../../infrastructure/finance-category-service';
import type {FinancialAccount, PayCycleKey} from '../../domain/types';
import {formatMoneyMGA, formatLocalDate} from '../../format-finance';
import FinanceFormModal from '../../components/FinanceFormModal/FinanceFormModal';
import FinanceBarChart from '../../components/charts/FinanceBarChart';
import CategoryBars from '../../components/charts/CategoryBars';
import CycleReportCard from '../../components/charts/CycleReportCard';
import CycleNavigator from '../../components/CycleNavigator/CycleNavigator';

type Props = {navigation: NavigationProp<ParamListBase>};
type AnalyticsData = {
  accounts: FinancialAccount[];
  transactions: Awaited<ReturnType<typeof FinanceLocalService.getTransactions>>;
  planned: Awaited<ReturnType<typeof FinanceLocalService.getPlannedTransactions>>;
  goals: Awaited<ReturnType<typeof FinanceLocalService.getSavingsGoals>>;
  events: Awaited<ReturnType<typeof FinanceLocalService.getSavingsAllocationEvents>>;
  overview: Awaited<ReturnType<typeof FinanceLocalService.getSavingsOverview>>;
  settings: FinanceSettings;
  categories: FinanceCategory[];
  now: ReturnType<typeof asISODateTime>;
};

export default function FinanceAnalyticsScreen({navigation}: Props) {
  const focused = useIsFocused();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [accountId, setAccountId] = useState('');
  const [observedBalance, setObservedBalance] = useState('');
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [showReconcile, setShowReconcile] = useState(false);
  const [selectedCycle, setSelectedCycle] = useState<PayCycleKey | null>(null);

  const load = useCallback(async () => {
    const [accounts, transactions, planned, goals, events, overview, settings, catalog] = await Promise.all([
      FinanceLocalService.getAccounts(),
      FinanceLocalService.getTransactions(),
      FinanceLocalService.getPlannedTransactions(),
      FinanceLocalService.getSavingsGoals(),
      FinanceLocalService.getSavingsAllocationEvents(),
      FinanceLocalService.getSavingsOverview(),
      FinanceLocalService.getSettings(),
      FinanceCategoryService.getCatalog(),
    ]);
    setData({
      accounts,
      transactions,
      planned,
      goals,
      events,
      overview,
      settings,
      categories: catalog.categories,
      now: asISODateTime(new Date()),
    });
    if (!accountId) {
      setAccountId(accounts.find(account => account.active)?.id ?? '');
    }
  }, [accountId]);

  useEffect(() => {
    if (focused) {
      load().catch(() => setMessage('Impossible de charger les analyses.'));
    }
  }, [focused, load]);

  const selectedAccount = data?.accounts.find(account => account.id === accountId);
  const selectedAccountSavings = data?.overview.accounts.find(account => account.accountId === accountId);
  const currentCycle = data ? getPayCycleKeyForInstant(data.now, data.settings.payDay, data.settings.timeZone) : null;
  const cycle = selectedCycle ?? currentCycle;
  const allocationRate = data && cycle
    ? calculateNetAllocationRate(
      data.events,
      data.transactions,
      getPayCycleRangeForKey(cycle, data.settings.payDay, data.settings.timeZone),
    )
    : null;
  const payRange = data
    ? getPayCycleRangeForInstant(data.now, data.settings.payDay, data.settings.timeZone)
    : null;
  const projection = data && payRange
    ? projectCashToDate(
      data.accounts,
      data.transactions,
      data.planned,
      data.events,
      data.now,
      payRange.endExclusive,
    )
    : null;
  const emergencyMGA = data
    ? calculateLiquidEmergencyAllocationMGA(data.accounts, data.goals, data.events, data.overview.accounts)
    : null;
  const emergencyRunway = data
    ? calculateEmergencyFundRunwayMonths(emergencyMGA, data.settings.essentialMonthlyMGA)
    : null;

  const cycleFlows = data ? buildCycleFlows(data.transactions, data.now, 6, data.settings.payDay, data.settings.timeZone) : [];
  const cycleReport = data && cycle ? buildCycleReport(data.transactions, cycle, data.settings.payDay, data.settings.timeZone) : null;
  const categoryShares = data && cycle ? buildCategoryBreakdown(data.transactions, cycle, data.settings.payDay, data.settings.timeZone) : [];

  const reconcile = async () => {
    setMessage('');
    const normalized = observedBalance.replace(/[\s\u00a0]/g, '');
    const parsed = Number(normalized);
    if (!/^-?\d+$/.test(normalized) || !Number.isSafeInteger(parsed)) {
      setMessage('Saisis un solde observé en ariary entiers.');
      return;
    }
    if (!accountId) {
      setMessage('Choisis un compte.');
      return;
    }
    setBusy(true);
    try {
      const adjustment = await FinanceLocalService.reconcileAccount({
        accountId,
        observedBalanceMGA: parsed,
        reason,
        observedAt: asISODateTime(new Date()),
      });
      setMessage(adjustment
        ? `Rapprochement enregistré : ajustement de ${formatMoneyMGA(adjustment.amountMGA)}.`
        : 'Le solde observé correspond déjà au solde calculé. Aucun ajustement ajouté.');
      setObservedBalance('');
      setReason('');
      setShowReconcile(false);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Rapprochement impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineSmall" style={styles.title}>Analyses Finance</Text>
        <Text style={styles.muted}>Ces analyses sont calculées sur tes opérations effectives. Les projections sont des estimations.</Text>

        {data && cycle && currentCycle && cycleReport ? (
          <>
            <CycleNavigator
              cycle={cycle}
              currentCycle={currentCycle}
              payDay={data.settings.payDay}
              maxCycle={currentCycle}
              onChange={setSelectedCycle}
            />

            <Card style={styles.card}>
              <Card.Content style={styles.form}>
                <Text variant="titleMedium">Bilan du cycle</Text>
                <Text style={styles.muted}>Résumé du cycle de paie sélectionné, comparé au cycle précédent.</Text>
                <CycleReportCard report={cycleReport} categories={data.categories} />
              </Card.Content>
            </Card>

            <Card style={styles.card}>
              <Card.Content style={styles.form}>
                <Text variant="titleMedium">Revenus et dépenses</Text>
                <Text style={styles.muted}>Compare tes revenus et dépenses sur les 6 derniers cycles de paie. Chaque date est un début de cycle.</Text>
                <FinanceBarChart flows={cycleFlows} selectedCycle={cycle} />
              </Card.Content>
            </Card>

            <Card style={styles.card}>
              <Card.Content style={styles.form}>
                <Text variant="titleMedium">Dépenses par catégorie</Text>
                <Text style={styles.muted}>Où est parti ton argent sur le cycle sélectionné.</Text>
                <CategoryBars shares={categoryShares} categories={data.categories} />
              </Card.Content>
            </Card>
          </>
        ) : null}

        <Text variant="titleLarge" style={styles.sectionTitle} accessibilityRole="header">Détails</Text>

        <Card style={styles.card}>
          <Card.Content style={styles.form}>
            <Text variant="titleMedium">Épargne du cycle sélectionné</Text>
            <View style={styles.row}><Text>Montant net affecté</Text><Text>{formatMoneyMGA(allocationRate?.netAllocatedMGA ?? null)}</Text></View>
            <View style={styles.row}><Text>Revenus effectifs</Text><Text>{formatMoneyMGA(allocationRate?.effectiveIncomeMGA ?? null)}</Text></View>
            <Text style={styles.muted}>{allocationRate?.percent === null || allocationRate?.percent === undefined
              ? 'Taux non défini : aucun revenu effectif sur cette période.'
              : `Taux d’affectation nette : ${allocationRate.percent.toFixed(1)} %`}</Text>
            <View style={styles.row}><Text>Autonomie du fonds d’urgence</Text><Text>{emergencyRunway === null ? 'À renseigner' : `${emergencyRunway.toFixed(1)} mois`}</Text></View>
            <Text style={styles.muted}>Nombre de mois de dépenses essentielles couverts par ton épargne de précaution.</Text>
            {data?.settings.essentialMonthlyMGA === null ? (
              <Text style={styles.muted}>Renseigne les dépenses essentielles mensuelles dans Cycle de paie pour calculer cette autonomie.</Text>
            ) : null}
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content style={styles.form}>
            <Text variant="titleMedium">Projection jusqu’à la prochaine paie</Text>
            <Text style={styles.muted}>{payRange ? `Jusqu’au ${formatLocalDate(payRange.endExclusive, data?.settings.timeZone)}` : 'Période indisponible'}</Text>
            <View style={styles.row}><Text>Trésorerie actuelle</Text><Text>{formatMoneyMGA(projection?.currentMGA ?? null)}</Text></View>
            <View style={styles.row}><Text>Encaissements planifiés</Text><Text>{formatMoneyMGA(projection?.plannedIncomeMGA ?? null)}</Text></View>
            <View style={styles.row}><Text>Décaissements planifiés</Text><Text>{formatMoneyMGA(projection?.plannedExpensesMGA ?? null)}</Text></View>
            <View style={styles.row}><Text>Trésorerie projetée</Text><Text>{formatMoneyMGA(projection?.projectedMGA ?? null)}</Text></View>
            <View style={styles.row}><Text>Projection libre</Text><Text>{formatMoneyMGA(projection?.projectedFreeMGA ?? null)}</Text></View>
            {projection?.freeAmountNeedsAllocationReview ? (
              <Text style={styles.warning}>Les réserves ne sont pas toutes couvertes ou coexistent avec des dépenses planifiées ; la trésorerie libre doit être vérifiée.</Text>
            ) : null}
            <Text style={styles.muted}>Le salaire attendu n’est pas inclus s’il n’existe pas comme opération planifiée.</Text>
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content style={styles.form}>
            <Text variant="titleMedium">Rapprocher un compte</Text>
            <Button mode="contained" onPress={() => { setMessage(''); setShowReconcile(true); }}>Rapprocher le solde</Button>
          </Card.Content>
        </Card>

        {message ? <Text style={styles.message}>{message}</Text> : null}
        <Button onPress={() => navigation.goBack()}>Retour</Button>
      </ScrollView>

      <FinanceFormModal
        error={message}
        visible={showReconcile}
        title="Rapprocher un compte"
        onDismiss={() => setShowReconcile(false)}
        footer={(
          <>
            <Button onPress={() => setShowReconcile(false)}>Annuler</Button>
            <Button mode="contained" onPress={reconcile} disabled={busy || !selectedAccount}>Enregistrer le rapprochement</Button>
          </>
        )}>
        <RadioButton.Group value={accountId} onValueChange={setAccountId}>
          {data?.accounts.map(account => (
            <RadioButton.Item key={account.id} label={account.name} value={account.id} />
          ))}
        </RadioButton.Group>
        <View style={styles.row}>
          <Text>Solde calculé</Text>
          <Text>{formatMoneyMGA(selectedAccountSavings?.balance.status === 'known' ? selectedAccountSavings.balance.amountMGA : null)}</Text>
        </View>
        <View style={styles.row}>
          <Text>Montant affecté / libre</Text>
          <Text>{formatMoneyMGA(selectedAccountSavings?.allocatedMGA ?? null)} / {formatMoneyMGA(selectedAccountSavings?.freeMGA ?? null)}</Text>
        </View>
        <TextInput label="Solde observé (Ar)" value={observedBalance} onChangeText={setObservedBalance} keyboardType="numbers-and-punctuation" mode="outlined" />
        <TextInput label="Motif obligatoire" value={reason} onChangeText={setReason} mode="outlined" />
        <Text style={styles.muted}>Un écart devient un ajustement justifié dans le journal. Une observation identique ne crée rien.</Text>
      </FinanceFormModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#F5F7FA'},
  content: {padding: 16, paddingBottom: 28, gap: 12},
  title: {fontWeight: '700'},
  sectionTitle: {fontWeight: '700', color: '#0A2540', marginTop: 8},
  muted: {color: '#687887'},
  card: {backgroundColor: '#FFFFFF', borderRadius: 14},
  form: {gap: 10},
  row: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8},
  warning: {color: '#9B3F00'},
  message: {color: '#0A6637'},
});
