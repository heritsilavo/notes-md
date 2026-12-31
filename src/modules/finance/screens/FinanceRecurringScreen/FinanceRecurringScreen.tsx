import React, {useCallback, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {NavigationProp, ParamListBase, useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button, Card, RadioButton, SegmentedButtons, Text, TextInput} from 'react-native-paper';
import {asPositiveAmountMGA} from '../../domain/money';
import {asLocalDate} from '../../domain/types';
import type {FinancialAccount, RecurringCadence} from '../../domain/types';
import {FinanceLocalService} from '../../infrastructure/finance-local-service';
import {formatMoneyMGA} from '../../format-finance';
import FinanceCategorySelector from '../../components/FinanceCategorySelector/FinanceCategorySelector';
import FinanceFormModal from '../../components/FinanceFormModal/FinanceFormModal';
import FinanceScreenIntro from '../../components/FinanceScreenIntro/FinanceScreenIntro';
import {useFinanceCategories} from '../../hooks/useFinanceCategories';
import {categoryLabel} from '../../domain/categories';

type Props = {navigation: NavigationProp<ParamListBase>};

function dateAfterDays(days: number): string {
  const value = new Date();
  value.setUTCDate(value.getUTCDate() + days);
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, '0')}-${String(value.getUTCDate()).padStart(2, '0')}`;
}

export default function FinanceRecurringScreen({navigation}: Props) {
  const focused = useIsFocused();
  const {categories, ranked, refresh: refreshCategories, createCategory} = useFinanceCategories();
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [rules, setRules] = useState<Awaited<ReturnType<typeof FinanceLocalService.getRecurringRules>>>([]);
  const [planned, setPlanned] = useState<Awaited<ReturnType<typeof FinanceLocalService.getPlannedTransactions>>>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [cadence, setCadence] = useState<RecurringCadence>('monthly');
  const [intervalCount, setIntervalCount] = useState('1');
  const [nextDueOn, setNextDueOn] = useState(dateAfterDays(1));
  const [categoryId, setCategoryId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [variableAmounts, setVariableAmounts] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [showRuleForm, setShowRuleForm] = useState(false);
  const [variableRuleId, setVariableRuleId] = useState<string | null>(null);
  const variableRule = rules.find(rule => rule.id === variableRuleId);

  const load = useCallback(async () => {
    const [nextAccounts, nextRules, nextPlanned] = await Promise.all([
      FinanceLocalService.getAccounts(),
      FinanceLocalService.getRecurringRules(),
      FinanceLocalService.getPlannedTransactions(),
      refreshCategories(),
    ]);
    setAccounts(nextAccounts);
    setRules(nextRules);
    setPlanned(nextPlanned);
    if (!accountId) {
      setAccountId(nextAccounts.find(item => item.active)?.id ?? '');
    }
  }, [accountId, refreshCategories]);

  useEffect(() => {
    if (focused) {
      load().catch(() => setMessage('Impossible de charger les charges récurrentes.'));
    }
  }, [focused, load]);

  const saveRule = async () => {
    setMessage('');
    const normalizedAmount = amount.replace(/[\s\u00a0]/g, '');
    const parsedAmount = normalizedAmount === '' ? null : Number(normalizedAmount);
    const parsedInterval = Number(intervalCount);
    if (!name.trim()) {
      setMessage('Saisis un nom de charge.');
      return;
    }
    if (parsedAmount !== null && (!/^\d+$/.test(normalizedAmount) || !Number.isSafeInteger(parsedAmount) || parsedAmount <= 0)) {
      setMessage('Le montant fixe doit être un entier positif.');
      return;
    }
    if (!/^\d+$/.test(intervalCount) || !Number.isSafeInteger(parsedInterval) || parsedInterval < 1) {
      setMessage('L’intervalle doit être un entier positif.');
      return;
    }
    try {
      await FinanceLocalService.createRecurringRule({
        name,
        amountMGA: parsedAmount === null ? null : asPositiveAmountMGA(parsedAmount),
        cadence,
        intervalCount: parsedInterval,
        nextDueOn: asLocalDate(nextDueOn),
        accountId,
        categoryId: categoryId.trim() || null,
        description: description.trim() || name.trim(),
      });
      setName('');
      setDescription('');
      setAmount('');
      setCategoryId('');
      setShowRuleForm(false);
      setMessage('Charge enregistrée. Les échéances restent prévues jusqu’à confirmation du paiement.');
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Création impossible.');
    }
  };

  const generateFixedOccurrences = async () => {
    setBusy(true);
    setMessage('');
    try {
      const created = await FinanceLocalService.generateRecurringOccurrences(dateAfterDays(60));
      setMessage(created ? `${created} échéance(s) prévue(s) créée(s).` : 'Aucune nouvelle échéance fixe à créer.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Génération impossible.');
    } finally {
      setBusy(false);
      await load();
    }
  };

  const createVariableOccurrence = async (ruleId: string) => {
    const normalized = (variableAmounts[ruleId] ?? '').replace(/[\s\u00a0]/g, '');
    const parsed = Number(normalized);
    if (!/^\d+$/.test(normalized) || !Number.isSafeInteger(parsed) || parsed <= 0) {
      setMessage('Saisis le montant estimé de cette échéance.');
      return;
    }
    setBusy(true);
    try {
      await FinanceLocalService.createNextRecurringOccurrence(ruleId, parsed);
      setVariableAmounts(current => ({...current, [ruleId]: ''}));
      setVariableRuleId(null);
      setMessage('Occurrence prévue créée ; elle ne change pas encore le solde.');
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Création de l’échéance impossible.');
    } finally {
      setBusy(false);
    }
  };

  const toggleRule = async (id: string, active: boolean) => {
    try {
      await FinanceLocalService.setRecurringRuleActive(id, active);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Modification impossible.');
    }
  };

  const skipOccurrence = async (id: string) => {
    setBusy(true);
    setMessage('');
    try {
      await FinanceLocalService.skipRecurringOccurrence(id);
      setMessage('Échéance ignorée et conservée dans l’historique.');
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Échéance impossible à ignorer.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineSmall" style={styles.title}>Charges récurrentes</Text>
        <FinanceScreenIntro text="Une charge récurrente (loyer, abonnement) crée des échéances prévues. Rien n’est payé automatiquement : tu confirmes chaque paiement dans Opérations." />
        <Button mode="contained" onPress={() => { setMessage(''); setName(''); setDescription(''); setAmount(''); setShowRuleForm(true); }}>Nouvelle charge récurrente</Button>

        <Card style={styles.card}>
          <Card.Content style={styles.form}>
            <Text variant="titleMedium">Génération des échéances fixes</Text>
            <Text style={styles.muted}>Crée les occurrences prévues dans les 60 prochains jours. Répéter l’action ne duplique pas une même date.</Text>
            <Button mode="outlined" onPress={generateFixedOccurrences} disabled={busy}>Générer les échéances fixes</Button>
          </Card.Content>
        </Card>

        {planned.some(item => item.recurringRuleId) ? (
          <Card style={styles.card}>
            <Card.Content style={styles.form}>
              <Text variant="titleMedium">Échéances récurrentes</Text>
              {planned.filter(item => item.recurringRuleId).map(item => (
                <View key={item.id} style={styles.occurrence}>
                  <Text>{item.description || 'Charge récurrente'} · {formatMoneyMGA(item.amountMGA)}</Text>
                  <Text style={styles.muted}>{item.dueAt.slice(0, 10)} · {item.status === 'planned' ? 'prévue' : item.status === 'paid' ? 'payée' : item.status === 'skipped' ? 'ignorée' : 'annulée'}</Text>
                  {item.status === 'planned' ? (
                    <Button compact disabled={busy} onPress={() => skipOccurrence(item.id)}>Ignorer cette échéance</Button>
                  ) : null}
                </View>
              ))}
            </Card.Content>
          </Card>
        ) : null}

        <Text variant="titleLarge">Règles</Text>
        {rules.length ? rules.map(rule => (
          <Card key={rule.id} style={styles.card}>
            <Card.Content style={styles.form}>
              <View style={styles.row}>
                <Text variant="titleMedium">{rule.name}{rule.active ? '' : ' · en pause'}</Text>
                <Button compact onPress={() => toggleRule(rule.id, !rule.active)}>{rule.active ? 'Mettre en pause' : 'Reprendre'}</Button>
              </View>
              <Text style={styles.muted}>
                {rule.cadence === 'monthly' ? 'Chaque' : 'Toutes les'} {rule.intervalCount} période(s) · prochaine le {rule.nextDueOn} · {formatMoneyMGA(rule.amountMGA)}
              </Text>
              <Text style={styles.muted}>
                {accounts.find(account => account.id === rule.accountId)?.name ?? 'Compte introuvable'}
                {rule.categoryId ? ` · ${categoryLabel(rule.categoryId, categories)}` : ''}
              </Text>
              {rule.active && rule.amountMGA === null ? (
                <Button mode="outlined" onPress={() => { setMessage(''); setVariableRuleId(rule.id); }} disabled={busy}>Saisir le montant de l’échéance</Button>
              ) : null}
            </Card.Content>
          </Card>
        )) : <Card style={styles.card}><Card.Content><Text>Aucune règle récurrente.</Text></Card.Content></Card>}

        {message ? <Text style={styles.message}>{message}</Text> : null}
        <Button onPress={() => navigation.goBack()}>Retour</Button>
      </ScrollView>

      <FinanceFormModal
        error={message}
        visible={showRuleForm}
        title="Nouvelle règle"
        onDismiss={() => setShowRuleForm(false)}
        footer={(
          <>
            <Button onPress={() => setShowRuleForm(false)}>Annuler</Button>
            <Button mode="contained" onPress={saveRule} disabled={!accountId || busy}>Enregistrer la règle</Button>
          </>
        )}>
        <TextInput label="Nom" value={name} onChangeText={setName} mode="outlined" />
        <TextInput label="Description affichée (facultative)" value={description} onChangeText={setDescription} mode="outlined" />
        <TextInput label="Montant fixe (laisser vide si variable)" value={amount} onChangeText={setAmount} keyboardType="number-pad" mode="outlined" />
        <SegmentedButtons
          value={cadence}
          onValueChange={value => setCadence(value as RecurringCadence)}
          buttons={[{value: 'monthly', label: 'Mensuelle'}, {value: 'weekly', label: 'Hebdomadaire'}]}
        />
        <TextInput label="Répéter chaque (périodes)" value={intervalCount} onChangeText={setIntervalCount} keyboardType="number-pad" mode="outlined" />
        <TextInput label="Prochaine échéance (AAAA-MM-JJ)" value={nextDueOn} onChangeText={setNextDueOn} mode="outlined" />
        <FinanceCategorySelector value={categoryId} onChange={id => setCategoryId(id ?? '')}
          categories={categories} ranked={ranked} onCreate={createCategory} optional />
        <Text variant="titleSmall">Compte prévu</Text>
        <RadioButton.Group value={accountId} onValueChange={setAccountId}>
          {accounts.filter(account => account.active).map(account => (
            <RadioButton.Item key={account.id} label={account.name} value={account.id} />
          ))}
        </RadioButton.Group>
      </FinanceFormModal>

      <FinanceFormModal
        error={message}
        visible={variableRuleId !== null}
        title={`Échéance : ${variableRule?.name ?? ''}`}
        onDismiss={() => setVariableRuleId(null)}
        footer={(
          <>
            <Button onPress={() => setVariableRuleId(null)}>Annuler</Button>
            <Button mode="outlined" onPress={() => { if (variableRuleId) { createVariableOccurrence(variableRuleId); } }} disabled={busy}>Créer la prochaine occurrence</Button>
          </>
        )}>
        <TextInput
          label="Montant estimé pour cette échéance (Ar)"
          value={variableRule ? (variableAmounts[variableRule.id] ?? '') : ''}
          onChangeText={value => { if (variableRule) { setVariableAmounts(current => ({...current, [variableRule.id]: value})); } }}
          keyboardType="number-pad"
          mode="outlined"
        />
      </FinanceFormModal>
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
  occurrence: {gap: 4, paddingVertical: 6},
  message: {color: '#0A6637'},
});
