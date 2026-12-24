import React, {useCallback, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {NavigationProp, ParamListBase, useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button, Card, RadioButton, Text, TextInput} from 'react-native-paper';
import {asISODateTime} from '../../domain/types';
import {
  calculateCompletedWeeklyComparison,
  calculateEmergencyFundRunwayMonths,
  calculateLiquidEmergencyAllocationMGA,
  getCompletedWeekRange,
  projectCashToDate,
} from '../../domain/analytics';
import {calculateNetAllocationRate} from '../../domain/savings-calculations';
import {getPayCycleRangeForInstant} from '../../domain/periods';
import {FinanceLocalService} from '../../infrastructure/finance-local-service';
import type {FinanceSettings} from '../../infrastructure/finance-local-service';
import type {FinancialAccount} from '../../domain/types';
import {formatMoneyMGA, formatLocalDate} from '../../format-finance';

type Props = {navigation: NavigationProp<ParamListBase>};
type AnalyticsData = {
  accounts: FinancialAccount[];
  transactions: Awaited<ReturnType<typeof FinanceLocalService.getTransactions>>;
  planned: Awaited<ReturnType<typeof FinanceLocalService.getPlannedTransactions>>;
  goals: Awaited<ReturnType<typeof FinanceLocalService.getSavingsGoals>>;
  events: Awaited<ReturnType<typeof FinanceLocalService.getSavingsAllocationEvents>>;
  overview: Awaited<ReturnType<typeof FinanceLocalService.getSavingsOverview>>;
  settings: FinanceSettings;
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

  const load = useCallback(async () => {
    const [accounts, transactions, planned, goals, events, overview, settings] = await Promise.all([
      FinanceLocalService.getAccounts(),
      FinanceLocalService.getTransactions(),
      FinanceLocalService.getPlannedTransactions(),
      FinanceLocalService.getSavingsGoals(),
      FinanceLocalService.getSavingsAllocationEvents(),
      FinanceLocalService.getSavingsOverview(),
      FinanceLocalService.getSettings(),
    ]);
    setData({accounts, transactions, planned, goals, events, overview, settings, now: asISODateTime(new Date())});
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
  const weekly = data ? calculateCompletedWeeklyComparison(data.transactions, data.now, data.settings.timeZone) : null;
  const completedWeek = data ? getCompletedWeekRange(data.now, data.settings.timeZone) : null;
  const allocationRate = data && completedWeek
    ? calculateNetAllocationRate(data.events, data.transactions, completedWeek)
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
        <Text style={styles.muted}>Les chiffres calculés restent locaux ; les projections sont des estimations à partir des opérations planifiées.</Text>

        <Card style={styles.card}>
          <Card.Content style={styles.form}>
            <Text variant="titleMedium">Dépenses par semaine complète</Text>
            {weekly ? (
              <>
                <Text style={styles.muted}>{formatLocalDate(weekly.currentRange.startInclusive, data?.settings.timeZone)} → {formatLocalDate(new Date(Date.parse(weekly.currentRange.endExclusive) - 1).toISOString(), data?.settings.timeZone)}</Text>
                <View style={styles.row}><Text>Dernière semaine complète</Text><Text>{formatMoneyMGA(weekly.currentMGA)}</Text></View>
                <View style={styles.row}><Text>Semaine complète précédente</Text><Text>{formatMoneyMGA(weekly.previousMGA)}</Text></View>
                <View style={styles.row}><Text>Écart</Text><Text>{formatMoneyMGA(weekly.differenceMGA)}</Text></View>
                <Text style={styles.muted}>{weekly.percentDifference === null
                  ? 'Pourcentage non défini : aucune dépense sur la période précédente.'
                  : `Variation : ${weekly.percentDifference.toFixed(1)} %`}</Text>
              </>
            ) : <Text>À renseigner</Text>}
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content style={styles.form}>
            <Text variant="titleMedium">Épargne affectée — dernière semaine complète</Text>
            <View style={styles.row}><Text>Montant net affecté</Text><Text>{formatMoneyMGA(allocationRate?.netAllocatedMGA ?? null)}</Text></View>
            <View style={styles.row}><Text>Revenus effectifs</Text><Text>{formatMoneyMGA(allocationRate?.effectiveIncomeMGA ?? null)}</Text></View>
            <Text style={styles.muted}>{allocationRate?.percent === null || allocationRate?.percent === undefined
              ? 'Taux non défini : aucun revenu effectif sur cette période.'
              : `Taux d’affectation nette : ${allocationRate.percent.toFixed(1)} %`}</Text>
            <View style={styles.row}><Text>Autonomie du fonds d’urgence</Text><Text>{emergencyRunway === null ? 'À renseigner' : `${emergencyRunway.toFixed(1)} mois`}</Text></View>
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
            <Button mode="contained" onPress={reconcile} disabled={busy || !selectedAccount}>Enregistrer le rapprochement</Button>
            <Text style={styles.muted}>Un écart devient un ajustement justifié dans le journal. Une observation identique ne crée rien.</Text>
          </Card.Content>
        </Card>

        {message ? <Text style={styles.message}>{message}</Text> : null}
        <Button onPress={() => navigation.goBack()}>Retour</Button>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#F5F7FA'},
  content: {padding: 16, paddingBottom: 28, gap: 12},
  title: {fontWeight: '700'},
  muted: {color: '#687887'},
  card: {backgroundColor: '#FFFFFF', borderRadius: 14},
  form: {gap: 10},
  row: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8},
  warning: {color: '#9B3F00'},
  message: {color: '#0A6637'},
});
