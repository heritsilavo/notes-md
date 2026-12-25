import React, {useCallback, useEffect, useState} from 'react';
import {Alert, ScrollView, StyleSheet, View} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {NavigationProp, ParamListBase, useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button, Card, Dialog, Divider, Portal, RadioButton, SegmentedButtons, Text, TextInput} from 'react-native-paper';
import {FinanceLocalService} from '../../infrastructure/finance-local-service';
import FinanceCategorySelector from '../../components/FinanceCategorySelector/FinanceCategorySelector';
import {useFinanceCategories} from '../../hooks/useFinanceCategories';
import {categoryLabel, normalizeCategoryName} from '../../domain/categories';
import {asISODateTime} from '../../domain/types';
import {calculateAccountBalance} from '../../domain/calculations';
import {calculateSavingsBalances} from '../../domain/savings-calculations';
import {asPositiveAmountMGA} from '../../domain/money';
import {formatFinanceDate, formatMoneyMGA, transactionLabel} from '../../format-finance';
import type {FinancialAccount, FinancialTransaction, PlannedFinancialTransaction, SavingsAllocationEvent, SavingsGoal} from '../../domain/types';
import {EnumRouteNames} from '../../../../types/enum-route-names';

type Props = {navigation: NavigationProp<ParamListBase>};
type TransactionType = 'expense' | 'income' | 'transfer';
type EntryMode = 'effective' | 'planned';

export default function FinanceOperationsScreen({navigation}: Props) {
  const focused = useIsFocused();
  const {categories, ranked, refresh: refreshCategories, createCategory} = useFinanceCategories();
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([]);
  const [planned, setPlanned] = useState<PlannedFinancialTransaction[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [allocationEvents, setAllocationEvents] = useState<SavingsAllocationEvent[]>([]);
  const [type, setType] = useState<TransactionType>('expense');
  const [mode, setMode] = useState<EntryMode>('effective');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [operationDate, setOperationDate] = useState(new Date());
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<FinancialTransaction | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editReason, setEditReason] = useState('');
  const [editDate, setEditDate] = useState(new Date());
  const [editDatePickerVisible, setEditDatePickerVisible] = useState(false);
  const [accountId, setAccountId] = useState('');
  const [destinationAccountId, setDestinationAccountId] = useState('');
  const [reserveInputs, setReserveInputs] = useState<Record<string, string>>({});
  const [pendingPayment, setPendingPayment] = useState<PlannedFinancialTransaction | null>(null);
  const [paymentReserveInputs, setPaymentReserveInputs] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [nextAccounts, nextTransactions, nextPlanned, nextGoals, nextAllocationEvents] = await Promise.all([
      FinanceLocalService.getAccounts(),
      FinanceLocalService.getTransactions(),
      FinanceLocalService.getPlannedTransactions(),
      FinanceLocalService.getSavingsGoals(),
      FinanceLocalService.getSavingsAllocationEvents(),
      refreshCategories(),
    ]);
    setAccounts(nextAccounts);
    setTransactions(nextTransactions);
    setPlanned(nextPlanned);
    setSavingsGoals(nextGoals);
    setAllocationEvents(nextAllocationEvents);
    if (!accountId && nextAccounts.length) {
      setAccountId(nextAccounts[0].id);
    }
    if (!destinationAccountId && nextAccounts.length > 1) {
      setDestinationAccountId(nextAccounts.find(item => item.id !== nextAccounts[0].id)?.id ?? '');
    }
  }, [accountId, destinationAccountId, refreshCategories]);

  useEffect(() => {
    if (focused) {
      load().catch(() => setError('Impossible de charger les opérations.'));
    }
  }, [focused, load]);

  const save = async () => {
    setError('');
    const normalized = amount.replace(/[\s\u00a0]/g, '');
    const parsed = Number(normalized);
    if (!/^\d+$/.test(normalized) || !Number.isSafeInteger(parsed) || parsed <= 0) {
      setError('Saisis un montant entier positif en ariary.');
      return;
    }
    if (!accountId) {
      setError('Ajoute d’abord un compte.');
      return;
    }
    if (type === 'transfer' && (!destinationAccountId || destinationAccountId === accountId)) {
      setError('Choisis deux comptes différents pour le transfert.');
      return;
    }
    if (mode === 'planned' && type === 'transfer') {
      setError('Les transferts planifiés ne sont pas disponibles dans ce socle.');
      return;
    }
    if (type === 'expense' && !category.trim()) {
      setError('Choisis une catégorie pour cette dépense.');
      return;
    }
    setBusy(true);
    try {
      const amountMGA = asPositiveAmountMGA(parsed);
      const occurredAt = asISODateTime(operationDate);
      if (mode === 'planned') {
        await FinanceLocalService.createPlannedTransaction({
          type: type as 'income' | 'expense',
          accountId,
          amountMGA,
          dueAt: occurredAt,
          categoryId: type === 'expense' ? category.trim() : null,
          description: description.trim(),
        });
      } else {
        const common = {
          amountMGA,
          occurredAt,
          status: 'effective' as const,
          categoryId: type === 'expense' ? category.trim() : null,
          description: description.trim(),
        };
        if (type === 'transfer') {
          const reassignments = Object.entries(reserveInputs)
            .map(([goalId, value]) => ({goalId, amountMGA: Number(value.replace(/[\s\u00a0]/g, ''))}))
            .filter(item => Number.isSafeInteger(item.amountMGA) && item.amountMGA > 0);
          await FinanceLocalService.createTransferWithSavingsReassignments({
            ...common,
            type: 'transfer',
            sourceAccountId: accountId,
            destinationAccountId,
          }, reassignments);
        } else if (type === 'expense') {
          const releases = mode === 'effective'
            ? Object.entries(reserveInputs)
              .map(([goalId, value]) => ({goalId, amountMGA: Number(value.replace(/[\s\u00a0]/g, ''))}))
              .filter(item => Number.isSafeInteger(item.amountMGA) && item.amountMGA > 0)
            : [];
          await FinanceLocalService.createExpenseWithSavingsReleases({
            ...common,
            type: 'expense',
            accountId,
          }, releases);
        } else {
          await FinanceLocalService.createTransaction({
            ...common,
            type,
            accountId,
          });
        }
      }
      setAmount('');
      setCategory('');
      setDescription('');
      setReserveInputs({});
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  };

  const markPaid = (item: PlannedFinancialTransaction) => {
    setPaymentReserveInputs({});
    setPendingPayment(item);
  };

  const confirmPlannedPayment = async () => {
    if (!pendingPayment) {
      return;
    }
    const releases = Object.entries(paymentReserveInputs)
      .map(([goalId, value]) => ({goalId, amountMGA: Number(value.replace(/[\s\u00a0]/g, ''))}))
      .filter(item => Number.isSafeInteger(item.amountMGA) && item.amountMGA > 0);
    setBusy(true);
    try {
      await FinanceLocalService.markPlannedAsPaid(pendingPayment.id, asISODateTime(new Date()), releases);
      setPendingPayment(null);
      setPaymentReserveInputs({});
      await load();
    } catch (payError) {
      setError(payError instanceof Error ? payError.message : 'Paiement impossible.');
    } finally {
      setBusy(false);
    }
  };

  const cancelTransaction = (transaction: FinancialTransaction) => {
    Alert.alert('Annuler cette opération ?', 'Elle restera dans l’historique avec le statut annulé.', [
      {text: 'Garder', style: 'cancel'},
      {
        text: 'Annuler l’opération',
        style: 'destructive',
        onPress: async () => {
          try {
            await FinanceLocalService.cancelTransaction(transaction.id, 'Annulée depuis l’historique Finance.');
            await load();
          } catch (cancelError) {
            setError(cancelError instanceof Error ? cancelError.message : 'Annulation impossible.');
          }
        },
      },
    ]);
  };

  const cancelPlanned = async (item: PlannedFinancialTransaction) => {
    try {
      await FinanceLocalService.cancelPlannedTransaction(item.id);
      await load();
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : 'Annulation impossible.');
    }
  };

  const beginEdit = (transaction: FinancialTransaction) => {
    setEditing(transaction);
    setEditAmount(String(transaction.amountMGA));
    setEditCategory(transaction.categoryId ?? '');
    setEditDescription(transaction.description ?? '');
    setEditReason('');
    setEditDate(new Date(transaction.occurredAt));
  };

  const saveCorrection = async () => {
    if (!editing) {
      return;
    }
    const normalized = editAmount.replace(/[\s\u00a0]/g, '');
    const parsed = Number(normalized);
    if (!/^\d+$/.test(normalized) || !Number.isSafeInteger(parsed) || parsed <= 0) {
      setError('Saisis un montant entier positif en ariary.');
      return;
    }
    if (!editReason.trim()) {
      setError('Indique pourquoi l’opération est corrigée.');
      return;
    }
    if (editing.type === 'expense' && !editCategory.trim()) {
      setError('Choisis une catégorie pour cette dépense.');
      return;
    }
    setBusy(true);
    try {
      const common = {
        amountMGA: asPositiveAmountMGA(parsed),
        occurredAt: asISODateTime(editDate),
        status: 'effective' as const,
        categoryId: editing.type === 'expense' ? editCategory.trim() : editing.categoryId ?? null,
        description: editDescription.trim(),
      };
      if (editing.type === 'transfer') {
        await FinanceLocalService.replaceTransaction(editing.id, {
          ...common,
          type: 'transfer',
          sourceAccountId: editing.sourceAccountId,
          destinationAccountId: editing.destinationAccountId,
        }, editReason.trim());
      } else if (editing.type === 'adjustment') {
        await FinanceLocalService.replaceTransaction(editing.id, {
          ...common,
          type: 'adjustment',
          accountId: editing.accountId,
          direction: editing.direction,
          justification: editing.justification,
        }, editReason.trim());
      } else {
        await FinanceLocalService.replaceTransaction(editing.id, {
          ...common,
          type: editing.type,
          accountId: editing.accountId,
        }, editReason.trim());
      }
      setEditing(null);
      setError('');
      await load();
    } catch (correctionError) {
      setError(correctionError instanceof Error ? correctionError.message : 'Correction impossible.');
    } finally {
      setBusy(false);
    }
  };

  const filteredTransactions = transactions.filter(transaction => {
    const query = normalizeCategoryName(search);
    if (!query) {
      return true;
    }
    const fields = [transaction.description ?? '', categoryLabel(transaction.categoryId, categories), transactionLabel(transaction.type)];
    return fields.some(field => normalizeCategoryName(field).includes(query));
  });

  const visibleAccounts = accounts.filter(item => item.active);
  const savingsBalances = calculateSavingsBalances(allocationEvents);
  const selectedAccount = accounts.find(item => item.id === accountId);
  const selectedBalance = selectedAccount ? calculateAccountBalance(selectedAccount, transactions) : null;
  const selectedAllocatedMGA = savingsBalances.byAccount[accountId] ?? 0;
  const selectedReserveNeedsReview = selectedAllocatedMGA !== 0 && (
    selectedBalance?.status !== 'known' || selectedAllocatedMGA < 0 || selectedAllocatedMGA > selectedBalance.amountMGA
  );
  const selectedFreeMGA = selectedBalance?.status === 'known' && !selectedReserveNeedsReview
    ? selectedBalance.amountMGA - selectedAllocatedMGA
    : null;
  const parsedEntryAmount = Number(amount.replace(/[\s\u00a0]/g, ''));
  const reserveNeeded = Number.isSafeInteger(parsedEntryAmount) && parsedEntryAmount > 0
    ? Math.min(selectedAllocatedMGA, Math.max(0, parsedEntryAmount - (selectedFreeMGA ?? 0)))
    : 0;
  const selectedReserveGoals = savingsGoals.filter(goal => (savingsBalances.byGoalAccount[JSON.stringify([goal.id, accountId])] ?? 0) > 0);
  const plannedAccount = pendingPayment?.accountId ? accounts.find(item => item.id === pendingPayment.accountId) : undefined;
  const plannedAccountBalance = plannedAccount ? calculateAccountBalance(plannedAccount, transactions) : null;
  const plannedAllocatedMGA = pendingPayment?.accountId ? savingsBalances.byAccount[pendingPayment.accountId] ?? 0 : 0;
  const plannedReserveNeedsReview = pendingPayment?.type === 'expense' && plannedAllocatedMGA !== 0 && (
    plannedAccountBalance?.status !== 'known' || plannedAllocatedMGA < 0 || plannedAllocatedMGA > plannedAccountBalance.amountMGA
  );
  const plannedFreeMGA = plannedAccountBalance?.status === 'known' && !plannedReserveNeedsReview
    ? plannedAccountBalance.amountMGA - plannedAllocatedMGA
    : null;
  const plannedReserveNeeded = pendingPayment && pendingPayment.type === 'expense' && !plannedReserveNeedsReview
    ? Math.min(plannedAllocatedMGA, Math.max(0, pendingPayment.amountMGA - (plannedFreeMGA ?? 0)))
    : 0;
  const paymentReserveGoals = pendingPayment?.accountId
    ? savingsGoals.filter(goal => (savingsBalances.byGoalAccount[JSON.stringify([goal.id, pendingPayment.accountId])] ?? 0) > 0)
    : [];
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineSmall" style={styles.title}>Opérations</Text>
        <Card style={styles.card}>
          <Card.Content style={styles.form}>
            <Text variant="titleMedium">Ajouter</Text>
            <SegmentedButtons
              value={type}
              onValueChange={value => {
                setType(value as TransactionType);
                setReserveInputs({});
                if (value === 'transfer') {
                  setMode('effective');
                }
              }}
              buttons={[
                {value: 'expense', label: 'Dépense'},
                {value: 'income', label: 'Revenu'},
                {value: 'transfer', label: 'Transfert'},
              ]}
            />
            {type !== 'transfer' ? (
              <SegmentedButtons
                value={mode}
                onValueChange={value => setMode(value as EntryMode)}
                buttons={[
                  {value: 'effective', label: 'Effectuée'},
                  {value: 'planned', label: 'Prévue'},
                ]}
              />
            ) : null}
            <TextInput label="Montant (Ar)" value={amount} onChangeText={setAmount} keyboardType="number-pad" mode="outlined" />
            {type === 'expense' ? <FinanceCategorySelector value={category} onChange={id => setCategory(id ?? '')}
              categories={categories} ranked={ranked} onCreate={createCategory} /> : null}
            <TextInput label="Description (facultative)" value={description} onChangeText={setDescription} mode="outlined" />
            <Text variant="labelLarge">{mode === 'planned' && type !== 'transfer' ? 'Date prévue' : 'Date de l’opération'}</Text>
            <Button mode="outlined" onPress={() => setDatePickerVisible(true)}>
              {formatFinanceDate(operationDate.toISOString())}
            </Button>
            <Text variant="labelLarge">{type === 'transfer' ? 'Compte source' : 'Compte'}</Text>
            {visibleAccounts.length ? (
              <RadioButton.Group value={accountId} onValueChange={setAccountId}>
                {visibleAccounts.map(item => <RadioButton.Item key={item.id} label={item.name} value={item.id} />)}
              </RadioButton.Group>
            ) : <Button onPress={() => navigation.navigate(EnumRouteNames.FINANCE_ACCOUNTS)}>Ajouter un compte</Button>}
            {type === 'transfer' ? <>
              <Text variant="labelLarge">Compte destinataire</Text>
              <RadioButton.Group value={destinationAccountId} onValueChange={setDestinationAccountId}>
                {visibleAccounts.filter(item => item.id !== accountId).map(item => <RadioButton.Item key={item.id} label={item.name} value={item.id} />)}
              </RadioButton.Group>
            </> : null}
            {selectedAccount ? (
              <Text variant="bodySmall" style={styles.muted}>
                Solde : {selectedBalance?.status === 'known' ? formatMoneyMGA(selectedBalance.amountMGA) : 'à renseigner'}
                {' · '}Réservé : {formatMoneyMGA(selectedAllocatedMGA)}
                {' · '}Libre : {formatMoneyMGA(selectedFreeMGA)}
              </Text>
            ) : null}
            {mode === 'effective' && reserveNeeded > 0 && (type === 'expense' || type === 'transfer') ? (
              <Card style={styles.reserveCard}>
                <Card.Content style={styles.form}>
                  <Text variant="titleSmall">
                    {type === 'expense' ? 'Libération de réserve requise' : 'Réaffectation de réserve requise'}
                  </Text>
                  <Text style={styles.muted}>
                    {formatMoneyMGA(reserveNeeded)} doit venir des objectifs. Saisis la part de chaque objectif ; le total doit correspondre exactement.
                  </Text>
                  {selectedReserveGoals.map(goal => (
                    <TextInput
                      key={goal.id}
                      label={`${goal.name} · affecté ${formatMoneyMGA(savingsBalances.byGoalAccount[JSON.stringify([goal.id, accountId])] ?? 0)}`}
                      value={reserveInputs[goal.id] ?? ''}
                      onChangeText={value => setReserveInputs(current => ({...current, [goal.id]: value}))}
                      keyboardType="number-pad"
                      mode="outlined"
                    />
                  ))}
                </Card.Content>
              </Card>
            ) : null}
            {mode === 'effective' && selectedReserveNeedsReview && (type === 'expense' || type === 'transfer') ? (
              <Text style={styles.error}>Le solde est inconnu ou les réserves dépassent les fonds connus. Rapproche/régularise ce compte avant cette opération.</Text>
            ) : null}
            <Text variant="bodySmall" style={styles.muted}>
              {mode === 'planned' && type !== 'transfer'
                ? 'Cette opération est enregistrée comme prévue et ne modifie aucun solde.'
                : 'La date de l’opération peut être modifiée avant l’enregistrement.'}
            </Text>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button mode="contained" loading={busy} disabled={busy || visibleAccounts.length === 0 || (mode === 'effective' && selectedReserveNeedsReview && (type === 'expense' || type === 'transfer'))} onPress={save}>
              Enregistrer
            </Button>
          </Card.Content>
        </Card>

        <Text variant="titleLarge" style={styles.sectionTitle}>Planifiées</Text>
        {planned.filter(item => item.status === 'planned').length ? planned.filter(item => item.status === 'planned').map(item => (
          <Card key={item.id} style={styles.card}>
            <Card.Content>
              <View style={styles.row}>
                <View style={styles.description}>
                  <Text>{item.description || transactionLabel(item.type)}</Text>
                  <Text variant="bodySmall" style={styles.muted}>{formatFinanceDate(item.dueAt)} · Prévu
                    {item.categoryId ? ` · ${categoryLabel(item.categoryId, categories)}` : ''}</Text>
                </View>
                <Text>{formatMoneyMGA(item.amountMGA)}</Text>
              </View>
              <View style={styles.actionRow}>
                <Button compact onPress={() => markPaid(item)}>Marquer payée</Button>
                <Button compact textColor="#A52A2A" onPress={() => cancelPlanned(item)}>Annuler</Button>
              </View>
            </Card.Content>
          </Card>
        )) : <Text style={styles.muted}>Aucune opération planifiée.</Text>}

        <Text variant="titleLarge" style={styles.sectionTitle}>Historique effectif</Text>
        <TextInput label="Rechercher une opération" value={search} onChangeText={setSearch} mode="outlined" />
        {filteredTransactions.length ? filteredTransactions.map(transaction => (
          <Card key={transaction.id} style={styles.card}>
            <Card.Content>
              <View style={styles.row}>
                <View style={styles.description}>
                  <Text>{transaction.description || transactionLabel(transaction.type)}</Text>
                  <Text variant="bodySmall" style={styles.muted}>{formatFinanceDate(transaction.occurredAt)} · {transactionLabel(transaction.type)}
                    {transaction.categoryId ? ` · ${categoryLabel(transaction.categoryId, categories)}` : ''}
                    {transaction.status === 'cancelled' ? ' · Annulée' : ''}</Text>
                </View>
                <Text>{formatMoneyMGA(transaction.amountMGA)}</Text>
              </View>
              {transaction.status === 'effective' ? <View style={styles.actionRow}>
                <Button compact onPress={() => beginEdit(transaction)}>Corriger</Button>
                <Button compact textColor="#A52A2A" onPress={() => cancelTransaction(transaction)}>Annuler</Button>
              </View> : null}
            </Card.Content>
          </Card>
        )) : <Text style={styles.muted}>{search ? 'Aucune opération trouvée.' : 'Aucune opération enregistrée.'}</Text>}
        <Divider />
      </ScrollView>
      <Portal>
        <Dialog visible={!!pendingPayment} onDismiss={() => setPendingPayment(null)}>
          <Dialog.Title>Confirmer le paiement</Dialog.Title>
          <Dialog.ScrollArea>
            <ScrollView contentContainerStyle={styles.form}>
              <Text>{pendingPayment?.description || 'Opération planifiée'} · {formatMoneyMGA(pendingPayment?.amountMGA ?? null)}</Text>
              {plannedReserveNeeded > 0 ? (
                <>
                  <Text style={styles.muted}>Libère exactement {formatMoneyMGA(plannedReserveNeeded)} depuis les objectifs utilisés. La libération et le paiement seront enregistrés ensemble.</Text>
                  {paymentReserveGoals.map(goal => (
                    <TextInput
                      key={goal.id}
                      label={`${goal.name} · affecté ${formatMoneyMGA(savingsBalances.byGoalAccount[JSON.stringify([goal.id, pendingPayment?.accountId])] ?? 0)}`}
                      value={paymentReserveInputs[goal.id] ?? ''}
                      onChangeText={value => setPaymentReserveInputs(current => ({...current, [goal.id]: value}))}
                      keyboardType="number-pad"
                      mode="outlined"
                    />
                  ))}
                </>
              ) : null}
              {plannedReserveNeedsReview ? (
                <Text style={styles.error}>Le solde est inconnu ou les réserves dépassent les fonds connus. Rapproche/régularise ce compte avant le paiement.</Text>
              ) : null}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setPendingPayment(null)} disabled={busy}>Annuler</Button>
            <Button loading={busy} disabled={busy || !!plannedReserveNeedsReview} onPress={confirmPlannedPayment}>Confirmer payée</Button>
          </Dialog.Actions>
        </Dialog>
        <Dialog visible={!!editing} onDismiss={() => setEditing(null)}>
          <Dialog.Title>Corriger l’opération</Dialog.Title>
          <Dialog.ScrollArea>
            <ScrollView contentContainerStyle={styles.form}>
              <TextInput label="Montant (Ar)" value={editAmount} onChangeText={setEditAmount} keyboardType="number-pad" mode="outlined" />
              {editing?.type === 'expense' ? <FinanceCategorySelector value={editCategory} onChange={id => setEditCategory(id ?? '')}
                categories={categories} ranked={ranked} onCreate={createCategory} /> : null}
              <TextInput label="Description" value={editDescription} onChangeText={setEditDescription} mode="outlined" />
              <Button mode="outlined" onPress={() => setEditDatePickerVisible(true)}>{formatFinanceDate(editDate.toISOString())}</Button>
              <TextInput label="Motif de correction (obligatoire)" value={editReason} onChangeText={setEditReason} mode="outlined" multiline />
              {error ? <Text style={styles.error}>{error}</Text> : null}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setEditing(null)}>Annuler</Button>
            <Button loading={busy} disabled={busy} onPress={saveCorrection}>Enregistrer</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      {datePickerVisible ? (
        <DateTimePicker
          value={operationDate}
          mode="date"
          onChange={(event, selectedDate) => {
            setDatePickerVisible(false);
            if (event.type === 'set' && selectedDate) {
              setOperationDate(selectedDate);
            }
          }}
        />
      ) : null}
      {editDatePickerVisible ? (
        <DateTimePicker
          value={editDate}
          mode="date"
          onChange={(event, selectedDate) => {
            setEditDatePickerVisible(false);
            if (event.type === 'set' && selectedDate) {
              setEditDate(selectedDate);
            }
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#F5F7FA'},
  content: {padding: 16, paddingBottom: 24, gap: 12},
  title: {fontWeight: '700'},
  sectionTitle: {marginTop: 8},
  card: {backgroundColor: '#FFFFFF', borderRadius: 14},
  form: {gap: 12},
  row: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12},
  description: {flex: 1},
  actionRow: {flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8},
  muted: {color: '#687887'},
  error: {color: '#B3261E'},
  reserveCard: {backgroundColor: '#FFF8E8'},
});
