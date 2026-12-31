import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Alert, ScrollView, StyleSheet, View} from 'react-native';
import {NavigationProp, ParamListBase, useIsFocused} from '@react-navigation/native';
import {Picker} from '@react-native-picker/picker';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button, Card, Divider, SegmentedButtons, Text, TextInput} from 'react-native-paper';
import FinanceFormModal from '../../components/FinanceFormModal/FinanceFormModal';
import FinanceScreenIntro from '../../components/FinanceScreenIntro/FinanceScreenIntro';
import {FinanceActivityService} from '../../infrastructure/finance-activity-service';
import {FinanceLocalService} from '../../infrastructure/finance-local-service';
import {simulateCapacity} from '../../domain/activities';
import type {
  FinanceActivity,
  FinanceActivityCycle,
  FinanceCycleSummary,
  FinanceEquipment,
  FinanceStockItem,
  UnassignedFinanceExpense,
} from '../../infrastructure/finance-activity-service';
import type {FinancialAccount} from '../../domain/types';
import {formatFinanceDate, formatMoneyMGA} from '../../format-finance';

type Props = {navigation: NavigationProp<ParamListBase>};
type DialogKind =
  | 'activity'
  | 'cycle'
  | 'opening'
  | 'headcount'
  | 'sale'
  | 'receipt'
  | 'planned-cost'
  | 'link-cost'
  | 'stock-item'
  | 'stock-opening'
  | 'stock-adjustment'
  | 'stock-purchase'
  | 'stock-consumption'
  | 'equipment'
  | null;

function todayInput(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function dateInputToIso(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    throw new Error('La date doit utiliser le format AAAA-MM-JJ.');
  }
  const date = new Date(`${value.trim()}T12:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value.trim()) {
    throw new Error('Saisis une date valide.');
  }
  return date.toISOString();
}

function parsePositiveInteger(value: string, label: string): number {
  const normalized = value.replace(/[\s\u00a0]/g, '');
  const parsed = Number(normalized);
  if (!/^\d+$/.test(normalized) || !Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${label} doit être un entier positif.`);
  }
  return parsed;
}

function parseMoney(value: string, label: string, optional = false): number | null {
  const normalized = value.replace(/[\s\u00a0]/g, '');
  if (optional && !normalized) {
    return null;
  }
  const parsed = Number(normalized);
  if (!/^\d+$/.test(normalized) || !Number.isSafeInteger(parsed) || parsed < 0) {
    throw new Error(`${label} doit être un montant entier MGA positif ou nul.`);
  }
  return parsed;
}

function parseQuantityMilli(value: string): number {
  const normalized = value.replace(/[\s\u00a0]/g, '').replace(',', '.');
  const match = /^(\d+)(?:\.(\d{1,3}))?$/.exec(normalized);
  if (!match) {
    throw new Error('La quantité doit être positive, avec au plus trois décimales.');
  }
  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? '').padEnd(3, '0'));
  const quantity = whole * 1000 + fraction;
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error('La quantité doit être positive et sûre.');
  }
  return quantity;
}

function formatQuantity(quantityMilli: number, unit: string): string {
  const quantity = (quantityMilli / 1000).toLocaleString('fr-FR', {maximumFractionDigits: 3});
  return `${quantity} ${unit}`;
}

function parseOptionalNumber(value: string): number | null {
  const normalized = value.trim().replace(',', '.');
  if (!normalized) {
    return null;
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export default function FinanceActivitiesScreen({navigation}: Props) {
  const focused = useIsFocused();
  const [activities, setActivities] = useState<FinanceActivity[]>([]);
  const [cycles, setCycles] = useState<FinanceActivityCycle[]>([]);
  const [selectedActivityId, setSelectedActivityId] = useState('');
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [summary, setSummary] = useState<FinanceCycleSummary | null>(null);
  const [cycleSummaries, setCycleSummaries] = useState<FinanceCycleSummary[]>([]);
  const [stockItems, setStockItems] = useState<FinanceStockItem[]>([]);
  const [equipment, setEquipment] = useState<FinanceEquipment[]>([]);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [unassignedExpenses, setUnassignedExpenses] = useState<UnassignedFinanceExpense[]>([]);
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState('');
  const [activityKind, setActivityKind] = useState<'livestock' | 'other'>('livestock');
  const [unitName, setUnitName] = useState('poulets');
  const [cycleDate, setCycleDate] = useState(todayInput());
  const [openingCount, setOpeningCount] = useState('');
  const [quantity, setQuantity] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [costType, setCostType] = useState('Soins');
  const [eventType, setEventType] = useState<'addition' | 'mortality' | 'other-exit' | 'correction-increase' | 'correction-decrease'>('mortality');
  const [stockAdjustmentDirection, setStockAdjustmentDirection] = useState<'in' | 'out'>('out');
  const [selectedSaleId, setSelectedSaleId] = useState('');
  const [selectedStockItemId, setSelectedStockItemId] = useState('');
  const [selectedExpenseId, setSelectedExpenseId] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [dateValue, setDateValue] = useState(todayInput());
  const [simulationMortality, setSimulationMortality] = useState('');
  const [simulationSalePrice, setSimulationSalePrice] = useState('');
  const [simulationUnitCost, setSimulationUnitCost] = useState('');
  const [simulationStarterCost, setSimulationStarterCost] = useState('');

  const selectedActivity = activities.find(activity => activity.id === selectedActivityId) ?? null;
  const selectedCycle = cycles.find(cycle => cycle.id === selectedCycleId) ?? null;
  const liveSales = summary?.sales.filter(sale => sale.status === 'confirmed') ?? [];
  const selectedStockItem = stockItems.find(item => item.id === selectedStockItemId) ?? stockItems[0] ?? null;
  const selectedExpense = unassignedExpenses.find(expense => expense.id === selectedExpenseId) ?? unassignedExpenses[0] ?? null;
  const selectedAccount = accounts.find(account => account.id === selectedAccountId) ?? accounts.find(account => account.active) ?? null;

  const load = useCallback(async () => {
    const [nextActivities, nextAccounts, nextExpenses] = await Promise.all([
      FinanceActivityService.getActivities(),
      FinanceLocalService.getAccounts(),
      FinanceActivityService.getUnassignedExpenses(),
    ]);
    setActivities(nextActivities);
    setAccounts(nextAccounts);
    setUnassignedExpenses(nextExpenses);
    const activityId = nextActivities.some(item => item.id === selectedActivityId)
      ? selectedActivityId
      : nextActivities[0]?.id ?? '';
    setSelectedActivityId(activityId);
    if (!activityId) {
      setCycles([]);
      setSummary(null);
      setCycleSummaries([]);
      setStockItems([]);
      setEquipment([]);
      return;
    }
    const [nextCycles, nextStockItems, nextEquipment] = await Promise.all([
      FinanceActivityService.getCycles(activityId),
      FinanceActivityService.getStockItems(activityId),
      FinanceActivityService.getEquipment(activityId),
    ]);
    setCycles(nextCycles);
    setStockItems(nextStockItems);
    setEquipment(nextEquipment);
    const cycleId = nextCycles.some(item => item.id === selectedCycleId)
      ? selectedCycleId
      : nextCycles.find(item => item.status === 'active')?.id ?? nextCycles[0]?.id ?? '';
    setSelectedCycleId(cycleId);
    const nextSummaries = await Promise.all(nextCycles.map(item => FinanceActivityService.getCycleSummary(item.id)));
    setCycleSummaries(nextSummaries);
    setSummary(nextSummaries.find(item => item.cycle.id === cycleId) ?? null);
    if (!selectedStockItemId || !nextStockItems.some(item => item.id === selectedStockItemId)) {
      setSelectedStockItemId(nextStockItems[0]?.id ?? '');
    }
    if (!selectedExpenseId || !nextExpenses.some(item => item.id === selectedExpenseId)) {
      setSelectedExpenseId(nextExpenses[0]?.id ?? '');
    }
    if (!selectedAccountId || !nextAccounts.some(item => item.id === selectedAccountId && item.active)) {
      setSelectedAccountId(nextAccounts.find(item => item.active)?.id ?? '');
    }
  }, [selectedActivityId, selectedAccountId, selectedCycleId, selectedExpenseId, selectedStockItemId]);

  useEffect(() => {
    if (focused) {
      load().catch(error => setMessage(error instanceof Error ? error.message : 'Impossible de charger les activités.'));
    }
  }, [focused, load]);

  const runAction = async (action: () => Promise<void>, successMessage: string | null) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
      if (successMessage !== null) {
        setMessage(successMessage);
      }
      setDialog(null);
      setName('');
      setQuantity('');
      setAmount('');
      setDescription('');
      setOpeningCount('');
      setDateValue(todayInput());
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!dialog) {
      return;
    }
    if (dialog === 'activity') {
      return runAction(async () => {
        const created = await FinanceActivityService.createActivity({name, kind: activityKind, unitName});
        setSelectedActivityId(created.id);
        setSelectedCycleId('');
      }, 'Activité créée. Aucun compte ni mouvement financier n’a été ajouté.');
    }
    if (dialog === 'cycle') {
      return runAction(async () => {
        if (!selectedActivity) {
          throw new Error('Choisis une activité avant de créer un cycle.');
        }
        const count = openingCount.trim() ? parsePositiveInteger(openingCount, 'L’effectif d’ouverture') : null;
        const created = await FinanceActivityService.createCycle({
          activityId: selectedActivity.id,
          name,
          startedAt: dateInputToIso(cycleDate),
          description,
        });
        if (count !== null) {
          await FinanceActivityService.recordOpeningCount({
            cycleId: created.id,
            quantity: count,
            happenedAt: dateInputToIso(cycleDate),
          });
        }
        setSelectedCycleId(created.id);
      }, 'Cycle créé. Les données d’ouverture restent celles que tu as confirmées.');
    }
    if (!selectedCycle) {
      setMessage('Choisis un cycle.');
      return;
    }
    if (dialog === 'opening') {
      return runAction(() => FinanceActivityService.recordOpeningCount({
        cycleId: selectedCycle.id,
        quantity: parsePositiveInteger(openingCount, 'L’effectif d’ouverture'),
        happenedAt: dateInputToIso(dateValue),
      }), 'Effectif de reprise confirmé.');
    }
    if (dialog === 'headcount') {
      return runAction(() => FinanceActivityService.recordHeadcountEvent({
        cycleId: selectedCycle.id,
        type: eventType,
        quantity: parsePositiveInteger(quantity, 'La quantité'),
        happenedAt: dateInputToIso(dateValue),
        reason: description,
      }), 'Mouvement d’effectif enregistré.');
    }
    if (dialog === 'sale') {
      return runAction(() => FinanceActivityService.recordSale({
        cycleId: selectedCycle.id,
        quantity: parsePositiveInteger(quantity, 'La quantité vendue'),
        amountMGA: parsePositiveInteger(amount, 'Le montant de la vente'),
        soldAt: dateInputToIso(dateValue),
        description,
      }).then(() => undefined), 'Vente confirmée et effectif mis à jour. L’encaissement reste distinct.');
    }
    if (dialog === 'receipt') {
      const sale = liveSales.find(item => item.id === selectedSaleId && item.outstandingMGA > 0)
        ?? liveSales.find(item => item.outstandingMGA > 0);
      if (!sale || !selectedAccount) {
        setMessage('Choisis une vente avec un solde à encaisser et un compte actif.');
        return;
      }
      return runAction(() => FinanceActivityService.recordSaleReceipt({
        saleId: sale.id,
        accountId: selectedAccount.id,
        amountMGA: parsePositiveInteger(amount, 'Le montant encaissé'),
        receivedAt: dateInputToIso(dateValue),
      }).then(() => undefined), 'Encaissement ajouté une seule fois au journal Finance.');
    }
    if (dialog === 'planned-cost') {
      if (!selectedAccount) {
        setMessage('Crée ou active un compte Finance avant de prévoir un coût.');
        return;
      }
      return runAction(() => FinanceActivityService.createPlannedCycleCost({
        cycleId: selectedCycle.id,
        amountMGA: parsePositiveInteger(amount, 'Le coût prévu'),
        dueAt: dateInputToIso(dateValue),
        accountId: selectedAccount.id,
        costType,
        description,
      }), 'Coût prévu enregistré. Il ne modifie pas le solde réel.');
    }
    if (dialog === 'link-cost') {
      if (!selectedExpense) {
        setMessage('Aucune dépense effective non affectée n’est disponible.');
        return;
      }
      return runAction(() => FinanceActivityService.linkExpenseToCycle({
        cycleId: selectedCycle.id,
        transactionId: selectedExpense.id,
        costType,
        description,
      }), 'Dépense existante attribuée au cycle, sans nouvelle sortie de trésorerie.');
    }
    if (dialog === 'stock-item') {
      if (!selectedActivity) {
        setMessage('Choisis une activité.');
        return;
      }
      return runAction(() => FinanceActivityService.createStockItem({activityId: selectedActivity.id, name, unit: unitName})
        .then(() => undefined), 'Article de stock ajouté.');
    }
    if (dialog === 'stock-opening') {
      if (!selectedStockItem) {
        setMessage('Ajoute un article avant son inventaire.');
        return;
      }
      return runAction(() => FinanceActivityService.recordStockOpening({
        stockItemId: selectedStockItem.id,
        quantityMilli: parseQuantityMilli(quantity),
        amountMGA: parseMoney(amount, 'Le coût connu', true),
        happenedAt: dateInputToIso(dateValue),
      }), 'Inventaire d’ouverture enregistré. La valorisation reste inconnue si son coût est vide.');
    }
    if (dialog === 'stock-adjustment') {
      if (!selectedStockItem) {
        setMessage('Ajoute un article de stock avant de le corriger.');
        return;
      }
      return runAction(() => FinanceActivityService.recordStockAdjustment({
        stockItemId: selectedStockItem.id,
        direction: stockAdjustmentDirection,
        quantityMilli: parseQuantityMilli(quantity),
        amountMGA: stockAdjustmentDirection === 'in' ? parseMoney(amount, 'Le coût ajouté', true) : null,
        happenedAt: dateInputToIso(dateValue),
        reason: description,
      }).then(() => undefined), 'Correction de stock enregistrée avec son motif.');
    }
    if (dialog === 'stock-purchase') {
      if (!selectedStockItem || !selectedExpense) {
        setMessage('Choisis un article et une dépense effective non affectée.');
        return;
      }
      return runAction(() => FinanceActivityService.linkExpenseToStockPurchase({
        stockItemId: selectedStockItem.id,
        transactionId: selectedExpense.id,
        quantityMilli: parseQuantityMilli(quantity),
        reason: description,
      }), 'Achat relié au stock et à sa dépense Finance existante.');
    }
    if (dialog === 'stock-consumption') {
      if (!selectedStockItem) {
        setMessage('Ajoute un article de stock avant de le consommer.');
        return;
      }
      return runAction(async () => {
        const cost = await FinanceActivityService.recordStockConsumption({
          stockItemId: selectedStockItem.id,
          cycleId: selectedCycle.id,
          quantityMilli: parseQuantityMilli(quantity),
          happenedAt: dateInputToIso(dateValue),
          reason: description,
        });
        setMessage(cost === null
          ? 'Consommation enregistrée. Son coût reste inconnu tant que le stock d’ouverture n’est pas valorisé.'
          : `Consommation enregistrée pour ${formatMoneyMGA(cost)}.`);
      }, null);
    }
    if (dialog === 'equipment') {
      if (!selectedActivity || !selectedExpense) {
        setMessage('Choisis une activité et une dépense effective non affectée.');
        return;
      }
      return runAction(() => FinanceActivityService.linkExpenseToEquipment({
        activityId: selectedActivity.id,
        transactionId: selectedExpense.id,
        name,
        note: description,
      }).then(() => undefined), 'Équipement relié à sa dépense, hors marge du cycle.');
    }
  };

  const simulation = useMemo(() => {
    const mortality = parseOptionalNumber(simulationMortality);
    const salePrice = parseOptionalNumber(simulationSalePrice);
    const unitCost = parseOptionalNumber(simulationUnitCost);
    const starterCost = parseOptionalNumber(simulationStarterCost);
    try {
      return [50, 70, 100].map(startingCount => simulateCapacity({
        startingCount,
        mortalityPercent: mortality,
        salePricePerUnitMGA: salePrice,
        purchaseCostPerUnitMGA: unitCost,
        starterCostsMGA: starterCost,
      }));
    } catch {
      return [];
    }
  }, [simulationMortality, simulationSalePrice, simulationStarterCost, simulationUnitCost]);

  const closeCycle = () => {
    if (!selectedCycle) {
      return;
    }
    Alert.alert('Clore ce cycle ?', 'La clôture est définitive : tu ne pourras plus y ajouter de vente, de coût ou de mouvement.', [
      {text: 'Garder ouvert', style: 'cancel'},
      {
        text: 'Clore le cycle',
        style: 'destructive',
        onPress: () => runAction(() => FinanceActivityService.closeCycle(selectedCycle.id, new Date().toISOString()),
          'Cycle clôturé. Son résultat reste inconnu si des coûts sont incomplets.'),
      },
    ]);
  };

  const openDialog = (kind: Exclude<DialogKind, null>) => {
    setMessage('');
    setDialog(kind);
    setDateValue(todayInput());
    setName('');
    setQuantity('');
    setAmount('');
    setDescription('');
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text variant="headlineSmall" style={styles.title}>Activités et élevage</Text>
            <Text variant="bodySmall" style={styles.muted}>Suivi local · trésorerie dans les comptes Finance</Text>
          </View>
          <Button compact onPress={() => navigation.goBack()}>Retour</Button>
        </View>

        <FinanceScreenIntro text="Une activité (par exemple un élevage) suit ses cycles, ses ventes et ses coûts. Commence par créer une activité, puis ouvre un cycle." />
        {message ? <Card style={styles.message}><Card.Content><Text>{message}</Text></Card.Content></Card> : null}

        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.row}>
              <Text variant="titleMedium">Activités</Text>
              <Button compact icon="plus" onPress={() => openDialog('activity')}>Ajouter</Button>
            </View>
            {activities.length ? activities.map(activity => (
              <Button
                key={activity.id}
                mode={activity.id === selectedActivityId ? 'contained-tonal' : 'text'}
                onPress={() => {
                  setSelectedActivityId(activity.id);
                  setSelectedCycleId('');
                }}>
                {activity.name} · {activity.kind === 'livestock' ? 'élevage' : 'autre'}
              </Button>
            )) : <Text style={styles.muted}>Aucune activité. La création n’ajoute ni compte, ni solde, ni mouvement.</Text>}
            {selectedActivity ? <Text variant="bodySmall" style={styles.muted}>Unité de suivi : {selectedActivity.unitName}</Text> : null}
          </Card.Content>
        </Card>

        {selectedActivity ? (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.row}>
                <Text variant="titleMedium">Cycles</Text>
                <Button compact icon="plus" onPress={() => {
                  setCycleDate(todayInput());
                  openDialog('cycle');
                }}>Nouveau</Button>
              </View>
              {cycles.length ? cycles.map(cycle => (
                <Button
                  key={cycle.id}
                  mode={cycle.id === selectedCycleId ? 'contained-tonal' : 'text'}
                  contentStyle={styles.cycleButton}
                  onPress={() => setSelectedCycleId(cycle.id)}>
                  {cycle.name} · {cycle.status === 'active' ? 'en cours' : cycle.status === 'closed' ? 'clos' : 'préparation'}
                </Button>
              )) : <Text style={styles.muted}>Aucun cycle pour cette activité.</Text>}
            </Card.Content>
          </Card>
        ) : null}

        {selectedCycle && summary ? (
          <>
            <Card style={styles.card}>
              <Card.Content>
                <View style={styles.row}>
                  <Text variant="titleMedium">{selectedCycle.name}</Text>
                  {selectedCycle.status === 'active' ? <Button compact onPress={closeCycle}>Clore</Button> : null}
                </View>
                <Text variant="bodySmall" style={styles.muted}>Début : {formatFinanceDate(selectedCycle.startedAt)}</Text>
                {summary.headcount.status === 'known' ? (
                  <>
                    <View style={styles.metricRow}><Text>Effectif restant</Text><Text>{summary.headcount.remainingCount} {selectedActivity?.unitName}</Text></View>
                    <View style={styles.metricRow}><Text>Vendus</Text><Text>{summary.headcount.soldCount}</Text></View>
                    <View style={styles.metricRow}><Text>Mortalité</Text><Text>{summary.headcount.mortalityCount} · {summary.headcount.mortalityPercent?.toFixed(1)} %</Text></View>
                  </>
                ) : selectedCycle.status === 'preparation' ? (
                  <Button mode="outlined" onPress={() => openDialog('opening')}>Confirmer l’effectif de départ</Button>
                ) : <Text style={styles.muted}>Effectif d’ouverture à renseigner.</Text>}
                <Divider style={styles.divider} />
                <View style={styles.metricRow}><Text>Ventes confirmées</Text><Text>{formatMoneyMGA(summary.salesRevenueMGA)}</Text></View>
                <View style={styles.metricRow}><Text>Encaissements effectifs</Text><Text>{formatMoneyMGA(summary.cashReceivedMGA)}</Text></View>
                <View style={styles.metricRow}><Text>Reste à encaisser</Text><Text>{formatMoneyMGA(summary.outstandingSalesMGA)}</Text></View>
                <View style={styles.metricRow}><Text>Dépenses payées attribuées</Text><Text>{formatMoneyMGA(summary.directCostsMGA)}</Text></View>
                <View style={styles.metricRow}><Text>Coût du stock consommé</Text><Text>{summary.stockConsumptionCostsMGA === null ? 'À renseigner' : formatMoneyMGA(summary.stockConsumptionCostsMGA)}</Text></View>
                <View style={styles.metricRow}><Text>Coûts prévus</Text><Text>{formatMoneyMGA(summary.plannedCostsMGA)}</Text></View>
                <View style={styles.metricRow}>
                  <Text>Résultat hors équipement</Text>
                  <Text>{summary.financial.resultMGA === null
                    ? 'À renseigner'
                    : `${formatMoneyMGA(summary.financial.resultMGA)} · ${summary.financial.status === 'confirmed' ? 'confirmé' : 'provisoire'}`}</Text>
                </View>
                <View style={styles.metricRow}><Text>Coût par unité vendue</Text><Text>{formatMoneyMGA(summary.financial.costPerSoldUnitMGA)}</Text></View>
                <View style={styles.metricRow}>
                  <Text>Seuil indicatif de rentabilité</Text>
                  <Text>{summary.financial.breakEvenSoldCount === null
                    ? 'À renseigner'
                    : `${summary.financial.breakEvenSoldCount} ${selectedActivity?.unitName ?? 'unités'}`}</Text>
                </View>
                <Text variant="bodySmall" style={styles.muted}>
                  Le seuil utilise le prix moyen des unités vendues. Les ventes comptent à la confirmation ; les encaissements sont séparés. L’équipement est hors marge.
                </Text>
              </Card.Content>
            </Card>

            {selectedCycle.status === 'active' ? (
              <Card style={styles.card}>
                <Card.Content>
                  <Text variant="titleMedium">Cycle</Text>
                  <View style={styles.actionGrid}>
                    <Button mode="outlined" onPress={() => openDialog('headcount')}>Effectif / mortalité</Button>
                    <Button mode="outlined" onPress={() => openDialog('sale')}>Enregistrer une vente</Button>
                    {summary.outstandingSalesMGA > 0 ? <Button mode="outlined" onPress={() => openDialog('receipt')}>Encaisser une vente</Button> : null}
                    <Button mode="outlined" onPress={() => openDialog('planned-cost')}>Prévoir un coût</Button>
                    <Button mode="outlined" onPress={() => openDialog('link-cost')}>Attribuer une dépense payée</Button>
                    <Button mode="outlined" onPress={() => openDialog('stock-consumption')}>Consommer du stock</Button>
                  </View>
                </Card.Content>
              </Card>
            ) : null}

            {liveSales.length ? (
              <Card style={styles.card}>
                <Card.Content>
                  <Text variant="titleMedium">Ventes</Text>
                  {liveSales.map(sale => (
                    <View key={sale.id} style={styles.listRow}>
                      <View style={styles.listText}>
                        <Text>{sale.quantity} {selectedActivity?.unitName} · {formatMoneyMGA(sale.amountMGA)}</Text>
                        <Text variant="bodySmall" style={styles.muted}>{sale.description || formatFinanceDate(sale.soldAt)}</Text>
                      </View>
                      <Text variant="bodySmall">Reçu {formatMoneyMGA(sale.receivedMGA)}</Text>
                    </View>
                  ))}
                </Card.Content>
              </Card>
            ) : null}
          </>
        ) : null}

        {cycleSummaries.length > 1 ? (
          <Card style={styles.card}>
            <Card.Content>
              <Text variant="titleMedium">Comparaison des cycles de cette activité</Text>
              {cycleSummaries.map(item => (
                <View key={item.cycle.id} style={styles.listRow}>
                  <View style={styles.listText}>
                    <Text>{item.cycle.name} · {item.headcount.soldCount ?? '—'} vendus</Text>
                    <Text variant="bodySmall" style={styles.muted}>
                      {item.financial.status === 'unknown' ? 'Coûts incomplets' : `${item.financial.status === 'confirmed' ? 'Confirmé' : 'Provisoire'} · résultat ${formatMoneyMGA(item.financial.resultMGA)}`}
                    </Text>
                  </View>
                </View>
              ))}
            </Card.Content>
          </Card>
        ) : null}

        {selectedActivity ? (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.row}>
                <Text variant="titleMedium">Stocks et équipement</Text>
                <Button compact icon="plus" onPress={() => openDialog('stock-item')}>Article</Button>
              </View>
              {stockItems.length ? stockItems.map(item => (
                <View key={item.id} style={styles.listRow}>
                  <View style={styles.listText}>
                    <Text>{item.name}</Text>
                    <Text variant="bodySmall" style={styles.muted}>
                      {formatQuantity(item.quantityMilli, item.unit)} · valeur {item.valueMGA === null ? 'À renseigner' : formatMoneyMGA(item.valueMGA)}
                    </Text>
                  </View>
                </View>
              )) : <Text style={styles.muted}>Aucun stock suivi.</Text>}
              <View style={styles.actionGrid}>
                {stockItems.length ? <Button mode="outlined" onPress={() => openDialog('stock-opening')}>Inventaire d’ouverture</Button> : null}
                {stockItems.length ? <Button mode="outlined" onPress={() => openDialog('stock-adjustment')}>Corriger le stock</Button> : null}
                {stockItems.length && unassignedExpenses.length ? <Button mode="outlined" onPress={() => openDialog('stock-purchase')}>Lier achat de stock</Button> : null}
                {unassignedExpenses.length ? <Button mode="outlined" onPress={() => openDialog('equipment')}>Lier équipement</Button> : null}
              </View>
              {equipment.length ? equipment.map(item => (
                <View key={item.id} style={styles.listRow}>
                  <View style={styles.listText}>
                    <Text>{item.name} · équipement durable</Text>
                    <Text variant="bodySmall" style={styles.muted}>{formatMoneyMGA(item.purchaseAmountMGA)} · exclu des coûts de cycle</Text>
                  </View>
                </View>
              )) : <Text variant="bodySmall" style={styles.muted}>Les achats reliés à un équipement sont suivis à part et n’entrent pas dans la marge initiale.</Text>}
            </Card.Content>
          </Card>
        ) : null}

        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium">Scénarios 50 / 70 / 100</Text>
            <Text variant="bodySmall" style={styles.muted}>Estimations sur des entrées copiées ; elles ne créent aucune vente, dépense ou transaction réelle.</Text>
            <View style={styles.inputGrid}>
              <TextInput label="Mortalité estimée (%)" value={simulationMortality} onChangeText={setSimulationMortality} keyboardType="decimal-pad" mode="outlined" />
              <TextInput label="Prix de vente par unité (Ar)" value={simulationSalePrice} onChangeText={setSimulationSalePrice} keyboardType="number-pad" mode="outlined" />
              <TextInput label="Coût d’achat par unité (Ar)" value={simulationUnitCost} onChangeText={setSimulationUnitCost} keyboardType="number-pad" mode="outlined" />
              <TextInput label="Aliments et soins de départ (Ar)" value={simulationStarterCost} onChangeText={setSimulationStarterCost} keyboardType="number-pad" mode="outlined" />
            </View>
            {simulation.map(item => (
              <View key={item.startingCount} style={styles.listRow}>
                <View style={styles.listText}>
                  <Text>{item.startingCount} {selectedActivity?.unitName ?? 'unités'} · ventes estimées {item.expectedSoldCount ?? '—'}</Text>
                  <Text variant="bodySmall" style={styles.muted}>
                    Résultat {item.estimatedResultMGA === null ? 'À renseigner' : formatMoneyMGA(item.estimatedResultMGA)} · seuil {item.breakEvenSoldCount ?? '—'} unités · relance {formatMoneyMGA(item.restartCashMGA)}
                  </Text>
                </View>
              </View>
            ))}
          </Card.Content>
        </Card>

        {!activities.length ? (
          <Card style={styles.card}>
            <Card.Content>
              <Text variant="bodyMedium">Aucune donnée historique Finance n’est importée. Crée une activité et confirme un inventaire daté pour démarrer.</Text>
            </Card.Content>
          </Card>
        ) : null}
      </ScrollView>

      <FinanceFormModal
        error={message}
        visible={dialog !== null}
        title={dialogTitle(dialog)}
        onDismiss={() => setDialog(null)}
        footer={
          <>
            <Button disabled={busy} onPress={() => setDialog(null)}>Annuler</Button>
            <Button loading={busy} disabled={busy} onPress={save}>Enregistrer</Button>
          </>
        }>
              {dialog === 'activity' ? (
                <>
                  <TextInput label="Nom de l’activité" value={name} onChangeText={setName} mode="outlined" />
                  <Text style={styles.fieldLabel}>Type</Text>
                  <SegmentedButtons
                    value={activityKind}
                    onValueChange={value => setActivityKind(value as 'livestock' | 'other')}
                    buttons={[{value: 'livestock', label: 'Élevage'}, {value: 'other', label: 'Autre'}]}
                  />
                  <TextInput label="Unité (ex. poulets, kg)" value={unitName} onChangeText={setUnitName} mode="outlined" style={styles.input} />
                </>
              ) : null}
              {dialog === 'cycle' ? (
                <>
                  <TextInput label="Nom du cycle / lot" value={name} onChangeText={setName} mode="outlined" />
                  <TextInput label="Date de début (AAAA-MM-JJ)" value={cycleDate} onChangeText={setCycleDate} mode="outlined" style={styles.input} />
                  <TextInput label="Effectif de reprise confirmé (facultatif)" value={openingCount} onChangeText={setOpeningCount} keyboardType="number-pad" mode="outlined" style={styles.input} />
                  <TextInput label="Note (facultative)" value={description} onChangeText={setDescription} mode="outlined" style={styles.input} />
                  <Text variant="bodySmall" style={styles.muted}>Sans effectif confirmé, le cycle reste en préparation.</Text>
                </>
              ) : null}
              {dialog === 'opening' ? (
                <>
                  <TextInput label="Effectif vivant confirmé" value={openingCount} onChangeText={setOpeningCount} keyboardType="number-pad" mode="outlined" />
                  <TextInput label="Date d’inventaire (AAAA-MM-JJ)" value={dateValue} onChangeText={setDateValue} mode="outlined" style={styles.input} />
                </>
              ) : null}
              {dialog === 'headcount' ? (
                <>
                  <Text style={styles.fieldLabel}>Mouvement</Text>
                  <Picker selectedValue={eventType} onValueChange={value => setEventType(value)}>
                    <Picker.Item label="Mortalité" value="mortality" />
                    <Picker.Item label="Entrée / ajout" value="addition" />
                    <Picker.Item label="Autre sortie" value="other-exit" />
                    <Picker.Item label="Correction : ajouter" value="correction-increase" />
                    <Picker.Item label="Correction : retirer" value="correction-decrease" />
                  </Picker>
                  <TextInput label="Quantité" value={quantity} onChangeText={setQuantity} keyboardType="number-pad" mode="outlined" />
                  <TextInput label="Date (AAAA-MM-JJ)" value={dateValue} onChangeText={setDateValue} mode="outlined" style={styles.input} />
                  <TextInput label="Motif / note" value={description} onChangeText={setDescription} mode="outlined" style={styles.input} />
                </>
              ) : null}
              {dialog === 'sale' ? (
                <>
                  <TextInput label={`Quantité vendue (${selectedActivity?.unitName ?? 'unités'})`} value={quantity} onChangeText={setQuantity} keyboardType="number-pad" mode="outlined" />
                  <TextInput label="Montant total confirmé (Ar)" value={amount} onChangeText={setAmount} keyboardType="number-pad" mode="outlined" style={styles.input} />
                  <TextInput label="Date de vente (AAAA-MM-JJ)" value={dateValue} onChangeText={setDateValue} mode="outlined" style={styles.input} />
                  <TextInput label="Note / acheteur" value={description} onChangeText={setDescription} mode="outlined" style={styles.input} />
                  <Text variant="bodySmall" style={styles.muted}>Le chiffre d’affaires est reconnu ici ; l’argent encaissé se saisit séparément.</Text>
                </>
              ) : null}
              {dialog === 'receipt' ? (
                <>
                  <Text style={styles.fieldLabel}>Vente à encaisser</Text>
                  <Picker selectedValue={selectedSaleId || liveSales.find(sale => sale.outstandingMGA > 0)?.id} onValueChange={value => setSelectedSaleId(value)}>
                    {liveSales.filter(sale => sale.outstandingMGA > 0).map(sale => (
                      <Picker.Item key={sale.id} label={`${sale.description || sale.quantity + ' unités'} · restant ${formatMoneyMGA(sale.outstandingMGA)}`} value={sale.id} />
                    ))}
                  </Picker>
                  <Text style={styles.fieldLabel}>Compte Finance</Text>
                  <Picker selectedValue={selectedAccount?.id} onValueChange={value => setSelectedAccountId(value)}>
                    {accounts.filter(account => account.active).map(account => <Picker.Item key={account.id} label={account.name} value={account.id} />)}
                  </Picker>
                  <TextInput label="Montant reçu (Ar)" value={amount} onChangeText={setAmount} keyboardType="number-pad" mode="outlined" />
                  <TextInput label="Date de réception (AAAA-MM-JJ)" value={dateValue} onChangeText={setDateValue} mode="outlined" style={styles.input} />
                </>
              ) : null}
              {dialog === 'planned-cost' ? (
                <>
                  <TextInput label="Type de coût" value={costType} onChangeText={setCostType} mode="outlined" />
                  <TextInput label="Description" value={description} onChangeText={setDescription} mode="outlined" style={styles.input} />
                  <TextInput label="Montant prévu (Ar)" value={amount} onChangeText={setAmount} keyboardType="number-pad" mode="outlined" style={styles.input} />
                  <TextInput label="Échéance (AAAA-MM-JJ)" value={dateValue} onChangeText={setDateValue} mode="outlined" style={styles.input} />
                  <Text style={styles.fieldLabel}>Compte Finance prévu</Text>
                  <Picker selectedValue={selectedAccount?.id} onValueChange={value => setSelectedAccountId(value)}>
                    {accounts.filter(account => account.active).map(account => <Picker.Item key={account.id} label={account.name} value={account.id} />)}
                  </Picker>
                </>
              ) : null}
              {dialog === 'link-cost' ? (
                <>
                  <Text style={styles.fieldLabel}>Dépense effective non attribuée</Text>
                  <Picker selectedValue={selectedExpense?.id} onValueChange={value => setSelectedExpenseId(value)}>
                    {unassignedExpenses.map(expense => <Picker.Item key={expense.id} label={`${formatMoneyMGA(expense.amountMGA)} · ${expense.description}`} value={expense.id} />)}
                  </Picker>
                  <TextInput label="Type de coût" value={costType} onChangeText={setCostType} mode="outlined" style={styles.input} />
                  <TextInput label="Note (facultative)" value={description} onChangeText={setDescription} mode="outlined" style={styles.input} />
                  <Text variant="bodySmall" style={styles.muted}>La dépense est déjà dans le journal Finance ; cette action ne crée aucun second mouvement.</Text>
                </>
              ) : null}
              {dialog === 'stock-item' ? (
                <>
                  <TextInput label="Nom (aliment, soin, combustible…)" value={name} onChangeText={setName} mode="outlined" />
                  <TextInput label="Unité (kg, sac, litre…)" value={unitName} onChangeText={setUnitName} mode="outlined" style={styles.input} />
                </>
              ) : null}
              {dialog === 'stock-opening' ? (
                <>
                  <TextInput label={`Quantité disponible (${selectedStockItem?.unit ?? 'unité'})`} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" mode="outlined" />
                  <TextInput label="Coût total connu du stock (Ar, facultatif)" value={amount} onChangeText={setAmount} keyboardType="number-pad" mode="outlined" style={styles.input} />
                  <TextInput label="Date de l’inventaire (AAAA-MM-JJ)" value={dateValue} onChangeText={setDateValue} mode="outlined" style={styles.input} />
                </>
              ) : null}
              {dialog === 'stock-adjustment' ? (
                <>
                  <Text style={styles.fieldLabel}>Mouvement</Text>
                  <SegmentedButtons
                    value={stockAdjustmentDirection}
                    onValueChange={value => setStockAdjustmentDirection(value as 'in' | 'out')}
                    buttons={[{value: 'out', label: 'Sortie / perte'}, {value: 'in', label: 'Entrée'}]}
                  />
                  <TextInput label={`Quantité corrigée (${selectedStockItem?.unit ?? 'unité'})`} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" mode="outlined" style={styles.input} />
                  {stockAdjustmentDirection === 'in' ? <TextInput label="Coût ajouté connu (Ar, facultatif)" value={amount} onChangeText={setAmount} keyboardType="number-pad" mode="outlined" style={styles.input} /> : null}
                  <TextInput label="Date (AAAA-MM-JJ)" value={dateValue} onChangeText={setDateValue} mode="outlined" style={styles.input} />
                  <TextInput label="Motif obligatoire" value={description} onChangeText={setDescription} mode="outlined" style={styles.input} />
                </>
              ) : null}
              {dialog === 'stock-purchase' ? (
                <>
                  <Text style={styles.fieldLabel}>Dépense effective d’achat</Text>
                  <Picker selectedValue={selectedExpense?.id} onValueChange={value => setSelectedExpenseId(value)}>
                    {unassignedExpenses.map(expense => <Picker.Item key={expense.id} label={`${formatMoneyMGA(expense.amountMGA)} · ${expense.description}`} value={expense.id} />)}
                  </Picker>
                  <TextInput label={`Quantité achetée (${selectedStockItem?.unit ?? 'unité'})`} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" mode="outlined" />
                  <TextInput label="Note (facultative)" value={description} onChangeText={setDescription} mode="outlined" style={styles.input} />
                </>
              ) : null}
              {dialog === 'stock-consumption' ? (
                <>
                  <Text style={styles.fieldLabel}>Article de stock</Text>
                  <Picker selectedValue={selectedStockItem?.id} onValueChange={value => setSelectedStockItemId(value)}>
                    {stockItems.filter(item => item.active).map(item => <Picker.Item key={item.id} label={`${item.name} · ${formatQuantity(item.quantityMilli, item.unit)}`} value={item.id} />)}
                  </Picker>
                  <TextInput label={`Quantité consommée (${selectedStockItem?.unit ?? 'unité'})`} value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" mode="outlined" />
                  <TextInput label="Date (AAAA-MM-JJ)" value={dateValue} onChangeText={setDateValue} mode="outlined" style={styles.input} />
                  <TextInput label="Note (facultative)" value={description} onChangeText={setDescription} mode="outlined" style={styles.input} />
                  <Text variant="bodySmall" style={styles.muted}>La consommation est valorisée au coût moyen pondéré. Elle ne crée pas de mouvement de trésorerie.</Text>
                </>
              ) : null}
              {dialog === 'equipment' ? (
                <>
                  <Text style={styles.fieldLabel}>Dépense effective de l’équipement</Text>
                  <Picker selectedValue={selectedExpense?.id} onValueChange={value => setSelectedExpenseId(value)}>
                    {unassignedExpenses.map(expense => <Picker.Item key={expense.id} label={`${formatMoneyMGA(expense.amountMGA)} · ${expense.description}`} value={expense.id} />)}
                  </Picker>
                  <TextInput label="Nom de l’équipement" value={name} onChangeText={setName} mode="outlined" />
                  <TextInput label="Note (facultative)" value={description} onChangeText={setDescription} mode="outlined" style={styles.input} />
                  <Text variant="bodySmall" style={styles.muted}>L’achat reste visible dans la trésorerie ; il est exclu de la marge initiale des cycles.</Text>
                </>
              ) : null}
      </FinanceFormModal>
    </SafeAreaView>
  );
}

function dialogTitle(dialog: DialogKind): string {
  switch (dialog) {
    case 'activity': return 'Nouvelle activité';
    case 'cycle': return 'Nouveau cycle';
    case 'opening': return 'Confirmer l’inventaire d’ouverture';
    case 'headcount': return 'Mouvement d’effectif';
    case 'sale': return 'Vente confirmée';
    case 'receipt': return 'Encaissement de vente';
    case 'planned-cost': return 'Coût planifié';
    case 'link-cost': return 'Attribuer une dépense';
    case 'stock-item': return 'Nouvel article de stock';
    case 'stock-opening': return 'Inventaire de stock';
    case 'stock-adjustment': return 'Correction du stock';
    case 'stock-purchase': return 'Relier un achat de stock';
    case 'stock-consumption': return 'Consommation de stock';
    case 'equipment': return 'Équipement durable';
    default: return '';
  }
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#F5F7FA'},
  content: {padding: 16, paddingBottom: 32, gap: 12},
  header: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8},
  headerText: {flex: 1},
  title: {fontWeight: '700'},
  muted: {color: '#687887'},
  card: {backgroundColor: '#FFFFFF', borderRadius: 14},
  message: {backgroundColor: '#EEF4FA', borderRadius: 12},
  row: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8},
  metricRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 8},
  listRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingVertical: 8},
  listText: {flex: 1},
  cycleButton: {justifyContent: 'flex-start'},
  divider: {marginVertical: 12},
  actionGrid: {gap: 8, marginTop: 10},
  inputGrid: {gap: 8, marginTop: 12},
  fieldLabel: {marginTop: 8},
  input: {marginTop: 8},
});
