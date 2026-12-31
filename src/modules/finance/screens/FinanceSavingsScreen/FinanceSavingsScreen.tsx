import React, {useCallback, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {NavigationProp, ParamListBase, useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button, Card, RadioButton, SegmentedButtons, Text, TextInput} from 'react-native-paper';
import {asPositiveAmountMGA} from '../../domain/money';
import {calculateSavingsBalances} from '../../domain/savings-calculations';
import {asLocalDate} from '../../domain/types';
import type {FinancialAccount, SavingsGoal, SavingsGoalKind} from '../../domain/types';
import {FinanceLocalService} from '../../infrastructure/finance-local-service';
import {formatMoneyMGA} from '../../format-finance';
import FinanceFormModal from '../../components/FinanceFormModal/FinanceFormModal';
import FinanceScreenIntro from '../../components/FinanceScreenIntro/FinanceScreenIntro';
import {EnumRouteNames} from '../../../../types/enum-route-names';

type AllocationMode = 'contribution' | 'opening' | 'release' | 'planned';
type OpenedForm = 'goal' | 'allocation' | 'reallocation';

function defaultDueDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

type Props = {navigation: NavigationProp<ParamListBase>};

export default function FinanceSavingsScreen({navigation}: Props) {
  const focused = useIsFocused();
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [events, setEvents] = useState<Awaited<ReturnType<typeof FinanceLocalService.getSavingsAllocationEvents>>>([]);
  const [plannedAllocations, setPlannedAllocations] = useState<Awaited<ReturnType<typeof FinanceLocalService.getPlannedSavingsAllocations>>>([]);
  const [overview, setOverview] = useState<Awaited<ReturnType<typeof FinanceLocalService.getSavingsOverview>> | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<SavingsGoalKind>('emergency');
  const [target, setTarget] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [goalId, setGoalId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [mode, setMode] = useState<AllocationMode>('contribution');
  const [amount, setAmount] = useState('');
  const [plannedDueOn, setPlannedDueOn] = useState(defaultDueDate);
  const [reason, setReason] = useState('');
  const [toGoalId, setToGoalId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [reallocationAmount, setReallocationAmount] = useState('');
  const [reallocationReason, setReallocationReason] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [openedForm, setOpenedForm] = useState<OpenedForm | null>(null);

  const load = useCallback(async () => {
    const [nextAccounts, nextGoals, nextEvents, nextOverview, nextPlannedAllocations] = await Promise.all([
      FinanceLocalService.getAccounts(),
      FinanceLocalService.getSavingsGoals(),
      FinanceLocalService.getSavingsAllocationEvents(),
      FinanceLocalService.getSavingsOverview(),
      FinanceLocalService.getPlannedSavingsAllocations(),
    ]);
    setAccounts(nextAccounts);
    setGoals(nextGoals);
    setEvents(nextEvents);
    setOverview(nextOverview);
    setPlannedAllocations(nextPlannedAllocations);
    if (!goalId) {
      const activeGoal = nextGoals.find(item => item.active);
      if (activeGoal) {
        setGoalId(activeGoal.id);
      }
    }
    if (!accountId) {
      const activeAccount = nextAccounts.find(item => item.active);
      if (activeAccount) {
        setAccountId(activeAccount.id);
      }
    }
    if (!toGoalId) {
      const activeGoal = nextGoals.find(item => item.active && item.id !== goalId)
        ?? nextGoals.find(item => item.active);
      if (activeGoal) {
        setToGoalId(activeGoal.id);
      }
    }
    if (!toAccountId) {
      const activeAccount = nextAccounts.find(item => item.active && item.id !== accountId);
      setToAccountId(activeAccount?.id ?? nextAccounts.find(item => item.active)?.id ?? '');
    }
  }, [accountId, goalId, toAccountId, toGoalId]);

  useEffect(() => {
    if (focused) {
      load().catch(() => setMessage('Impossible de charger les objectifs.'));
    }
  }, [focused, load]);

  const saveGoal = async () => {
    setMessage('');
    const normalizedTarget = target.replace(/[\s\u00a0]/g, '');
    const parsedTarget = normalizedTarget === '' ? null : Number(normalizedTarget);
    if (parsedTarget !== null && (!/^\d+$/.test(normalizedTarget) || !Number.isSafeInteger(parsedTarget) || parsedTarget <= 0)) {
      setMessage('La cible doit être un montant entier positif ou rester vide.');
      return;
    }
    try {
      const goal = await FinanceLocalService.createSavingsGoal({
        name,
        kind,
        targetMGA: parsedTarget === null ? null : asPositiveAmountMGA(parsedTarget),
        targetDate: targetDate.trim() ? asLocalDate(targetDate.trim()) : null,
      });
      setName('');
      setTarget('');
      setTargetDate('');
      setGoalId(goal.id);
      setOpenedForm(null);
      setMessage('Objectif créé. Aucun fonds n’a été affecté automatiquement.');
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Création impossible.');
    }
  };

  const saveAllocation = async () => {
    setMessage('');
    const normalized = amount.replace(/[\s\u00a0]/g, '');
    const parsed = Number(normalized);
    if (!/^\d+$/.test(normalized) || !Number.isSafeInteger(parsed) || parsed <= 0) {
      setMessage('Saisis un montant entier positif en ariary.');
      return;
    }
    if (!goalId || !accountId) {
      setMessage('Choisis un objectif et un compte.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'release') {
        await FinanceLocalService.releaseSavingsAllocation({goalId, accountId, amountMGA: parsed, reason});
      } else if (mode === 'planned') {
        await FinanceLocalService.createPlannedSavingsAllocation({
          goalId,
          accountId,
          amountMGA: parsed,
          dueOn: plannedDueOn,
          reason,
        });
      } else {
        await FinanceLocalService.createSavingsAllocation({
          goalId,
          accountId,
          amountMGA: parsed,
          type: mode,
          reason,
        });
      }
      setAmount('');
      setReason('');
      setOpenedForm(null);
      setMessage(mode === 'release'
        ? 'Fonds libérés. Le solde réel du compte n’a pas changé.'
        : mode === 'planned'
          ? 'Affectation prévue enregistrée. Elle ne progresse pas avant confirmation.'
          : 'Fonds affectés. Le solde réel du compte n’a pas changé.');
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Affectation impossible.');
    } finally {
      setBusy(false);
    }
  };

  const applyPlannedAllocation = async (id: string) => {
    setBusy(true);
    setMessage('');
    try {
      await FinanceLocalService.applyPlannedSavingsAllocation(id);
      setMessage('Affectation confirmée et ajoutée aux fonds réels.');
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Confirmation impossible.');
    } finally {
      setBusy(false);
    }
  };

  const cancelPlannedAllocation = async (id: string) => {
    setBusy(true);
    setMessage('');
    try {
      await FinanceLocalService.cancelPlannedSavingsAllocation(id);
      setMessage('Affectation prévue annulée.');
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Annulation impossible.');
    } finally {
      setBusy(false);
    }
  };

  const reallocate = async () => {
    setMessage('');
    const normalized = reallocationAmount.replace(/[\s\u00a0]/g, '');
    const parsed = Number(normalized);
    if (!/^\d+$/.test(normalized) || !Number.isSafeInteger(parsed) || parsed <= 0) {
      setMessage('Saisis un montant de réaffectation entier positif.');
      return;
    }
    setBusy(true);
    try {
      await FinanceLocalService.reallocateSavings({
        fromGoalId: goalId,
        fromAccountId: accountId,
        toGoalId,
        toAccountId,
        amountMGA: parsed,
        reason: reallocationReason,
      });
      setReallocationAmount('');
      setReallocationReason('');
      setOpenedForm(null);
      setMessage('Réaffectation enregistrée sans mouvement de trésorerie.');
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Réaffectation impossible.');
    } finally {
      setBusy(false);
    }
  };

  const allocationBalances = calculateSavingsBalances(events);
  const activeGoals = goals.filter(goal => goal.active);
  const activeAccounts = accounts.filter(account => account.active);
  const canReallocate = activeGoals.length > 0 && activeAccounts.length > 0;
  const openForm = (form: OpenedForm) => {
    setMessage('');
    setName('');
    setTarget('');
    setTargetDate('');
    setAmount('');
    setReason('');
    setReallocationAmount('');
    setReallocationReason('');
    setOpenedForm(form);
  };
  const closeForm = () => setOpenedForm(null);
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineSmall" style={styles.title}>Épargne et objectifs</Text>
        <FinanceScreenIntro text="Une réserve est une partie de l’argent déjà présent dans un compte : elle ne s’ajoute pas à la trésorerie. Crée un objectif, puis mets de côté une partie d’un compte." />
        {activeAccounts.length === 0 ? (
          <Card style={styles.card}>
            <Card.Content style={styles.form}>
              <Text variant="titleMedium">Aucun compte pour l’instant</Text>
              <Text style={styles.muted}>Une réserve se prend sur un compte. Ajoute d’abord un compte pour pouvoir mettre de l’argent de côté.</Text>
              <Button mode="contained" icon="bank-plus" onPress={() => navigation.navigate(EnumRouteNames.FINANCE_ACCOUNTS)}>Ajouter un compte</Button>
            </Card.Content>
          </Card>
        ) : null}
        <Card style={styles.card}>
          <Card.Content style={styles.form}>
            <Text variant="titleMedium">Trésorerie et fonds mis de côté</Text>
            <View style={styles.row}><Text>Trésorerie réelle</Text><Text>{formatMoneyMGA(overview?.totalBalance.status === 'known' ? overview.totalBalance.amountMGA : null)}</Text></View>
            <View style={styles.row}><Text>Mis de côté</Text><Text>{formatMoneyMGA(overview?.totalAllocatedMGA ?? null)}</Text></View>
            <View style={styles.row}><Text>Disponible hors objectifs</Text><Text>{formatMoneyMGA(overview?.totalFreeMGA ?? null)}</Text></View>
            {overview?.totalFreeMGA === null ? <Text style={styles.warning}>Une donnée de solde manque ou une réserve dépasse les fonds connus.</Text> : null}
          </Card.Content>
        </Card>

        <View style={styles.actions}>
          <Button mode="contained" onPress={() => openForm('goal')}>Nouvel objectif</Button>
          <Button mode="outlined" onPress={() => openForm('allocation')}>Mettre de côté</Button>
          {canReallocate ? <Button mode="outlined" onPress={() => openForm('reallocation')}>Déplacer entre objectifs</Button> : null}
        </View>

        <FinanceFormModal
          error={message}
          visible={openedForm === 'goal'}
          title="Créer un objectif"
          onDismiss={closeForm}
          footer={(
            <>
              <Button onPress={closeForm} disabled={busy}>Annuler</Button>
              <Button mode="contained" onPress={saveGoal} disabled={busy}>Créer l’objectif</Button>
            </>
          )}>
          <TextInput label="Nom" value={name} onChangeText={setName} mode="outlined" />
          <SegmentedButtons
            value={kind}
            onValueChange={value => setKind(value as SavingsGoalKind)}
            buttons={[
              {value: 'emergency', label: 'Urgence'},
              {value: 'project', label: 'Projet'},
              {value: 'custom', label: 'Autre'},
            ]}
          />
          <TextInput label="Cible en ariary (facultatif)" value={target} onChangeText={setTarget} keyboardType="number-pad" mode="outlined" />
          <TextInput label="Date cible AAAA-MM-JJ (facultative)" value={targetDate} onChangeText={setTargetDate} mode="outlined" />
        </FinanceFormModal>

        <FinanceFormModal
          error={message}
          visible={openedForm === 'allocation'}
          title="Mettre de côté ou libérer des fonds"
          onDismiss={closeForm}
          footer={(
            <>
              <Button onPress={closeForm} disabled={busy}>Annuler</Button>
              <Button mode="contained" onPress={saveAllocation} disabled={busy || !activeGoals.length || !activeAccounts.length}>
                {mode === 'release' ? 'Libérer les fonds' : mode === 'planned' ? 'Prévoir l’affectation' : 'Mettre de côté'}
              </Button>
            </>
          )}>
          <Text variant="bodySmall" style={styles.muted}>Une affectation d’ouverture décrit une réserve déjà présente ; une nouvelle affectation est datée d’aujourd’hui.</Text>
          <RadioButton.Group value={goalId} onValueChange={setGoalId}>
            {activeGoals.map(goal => <RadioButton.Item key={goal.id} label={goal.name} value={goal.id} />)}
          </RadioButton.Group>
          <RadioButton.Group value={accountId} onValueChange={setAccountId}>
            {activeAccounts.map(account => <RadioButton.Item key={account.id} label={account.name} value={account.id} />)}
          </RadioButton.Group>
          <SegmentedButtons
            value={mode}
            onValueChange={value => setMode(value as AllocationMode)}
            buttons={[
              {value: 'contribution', label: 'Ajouter'},
              {value: 'opening', label: 'Initiale'},
              {value: 'planned', label: 'Prévoir'},
              {value: 'release', label: 'Libérer'},
            ]}
          />
          {mode === 'planned' ? (
            <TextInput label="Date prévue (AAAA-MM-JJ)" value={plannedDueOn} onChangeText={setPlannedDueOn} mode="outlined" />
          ) : null}
          <TextInput label="Montant en ariary" value={amount} onChangeText={setAmount} keyboardType="number-pad" mode="outlined" />
          <TextInput label="Motif" value={reason} onChangeText={setReason} mode="outlined" />
        </FinanceFormModal>

        {plannedAllocations.some(item => item.status === 'planned') ? (
          <Card style={styles.card}>
            <Card.Content style={styles.form}>
              <Text variant="titleMedium">Affectations prévues</Text>
              {plannedAllocations.filter(item => item.status === 'planned').map(item => (
                <View key={item.id} style={styles.plannedItem}>
                  <Text>{goals.find(goal => goal.id === item.goalId)?.name ?? 'Objectif'} · {formatMoneyMGA(item.amountMGA)}</Text>
                  <Text style={styles.muted}>{accounts.find(account => account.id === item.accountId)?.name ?? 'Compte'} · le {item.dueOn}</Text>
                  <Text style={styles.muted}>{item.reason}</Text>
                  <View style={styles.actionRow}>
                    <Button compact disabled={busy} onPress={() => applyPlannedAllocation(item.id)}>Confirmer l’affectation</Button>
                    <Button compact disabled={busy} textColor="#A52A2A" onPress={() => cancelPlannedAllocation(item.id)}>Annuler</Button>
                  </View>
                </View>
              ))}
            </Card.Content>
          </Card>
        ) : null}

        <FinanceFormModal
          error={message}
          visible={openedForm === 'reallocation'}
          title="Déplacer entre objectifs ou comptes"
          onDismiss={closeForm}
          footer={(
            <>
              <Button onPress={closeForm} disabled={busy}>Annuler</Button>
              <Button mode="outlined" onPress={reallocate} disabled={busy || !toGoalId || !toAccountId || (toGoalId === goalId && toAccountId === accountId)}>Réaffecter</Button>
            </>
          )}>
          <Text variant="bodySmall" style={styles.muted}>La réaffectation déplace une réserve sans créer de contribution supplémentaire.</Text>
          <Text variant="labelLarge">Depuis : {activeGoals.find(goal => goal.id === goalId)?.name ?? 'objectif'}</Text>
          <Text variant="labelLarge">Compte source : {activeAccounts.find(account => account.id === accountId)?.name ?? 'compte'}</Text>
          <Text variant="titleSmall">Vers un objectif</Text>
          <RadioButton.Group value={toGoalId} onValueChange={setToGoalId}>
            {activeGoals.map(goal => <RadioButton.Item key={goal.id} label={goal.name} value={goal.id} />)}
          </RadioButton.Group>
          <Text variant="titleSmall">Vers un compte</Text>
          <RadioButton.Group value={toAccountId} onValueChange={setToAccountId}>
            {activeAccounts.map(account => <RadioButton.Item key={account.id} label={account.name} value={account.id} />)}
          </RadioButton.Group>
          <TextInput label="Montant en ariary" value={reallocationAmount} onChangeText={setReallocationAmount} keyboardType="number-pad" mode="outlined" />
          <TextInput label="Motif" value={reallocationReason} onChangeText={setReallocationReason} mode="outlined" />
        </FinanceFormModal>

        <Text variant="titleLarge">Objectifs</Text>
        {goals.length ? goals.map(goal => {
          const summary = overview?.goals.find(item => item.goal.id === goal.id);
          const accountRows = accounts.map(account => {
            const assigned = allocationBalances.byGoalAccount[JSON.stringify([goal.id, account.id])] ?? 0;
            return assigned > 0 ? {account, assigned} : null;
          }).filter((value): value is {account: FinancialAccount; assigned: number} => value !== null);
          return (
            <Card key={goal.id} style={styles.card}>
              <Card.Content>
                <View style={styles.row}>
                  <Text variant="titleMedium">{goal.name}{goal.active ? '' : ' · archivé'}</Text>
                  <Button compact onPress={async () => {
                    try {
                      await FinanceLocalService.setSavingsGoalActive(goal.id, !goal.active);
                      await load();
                    } catch (error) {
                      setMessage(error instanceof Error ? error.message : 'Modification impossible.');
                    }
                  }}>{goal.active ? 'Archiver' : 'Réactiver'}</Button>
                </View>
                <Text style={styles.muted}>
                  {summary?.fundedMGA === null || !summary
                    ? 'Montant mis de côté : à vérifier'
                    : `${formatMoneyMGA(summary.fundedMGA)} mis de côté`}
                  {goal.targetMGA === null ? ' · cible non renseignée' : ` sur ${formatMoneyMGA(goal.targetMGA)}`}
                  {summary?.progressPercent === null || summary?.progressPercent === undefined ? '' : ` · ${summary.progressPercent.toFixed(1)} %`}
                </Text>
                {accountRows.map(row => (
                  <View key={row.account.id} style={styles.row}>
                    <Text style={styles.muted}>{row.account.name}</Text>
                    <Text>{formatMoneyMGA(row.assigned)}</Text>
                  </View>
                ))}
              </Card.Content>
            </Card>
          );
        }) : <Card style={styles.card}><Card.Content><Text>Aucun objectif. Aucun montant de référence n’est ajouté automatiquement.</Text></Card.Content></Card>}

        {message ? <Text style={styles.message}>{message}</Text> : null}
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
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  row: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 4},
  plannedItem: {gap: 4, paddingVertical: 6},
  actionRow: {flexDirection: 'row', justifyContent: 'flex-end'},
  warning: {color: '#9B3F00'},
  message: {color: '#0A6637'},
});
