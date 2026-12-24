import {Q} from '@nozbe/watermelondb';
import {database} from '../../../database';
import FinancialAccountModel from '../../../models/FinancialAccountModel';
import FinancialAuditEventModel from '../../../models/FinancialAuditEventModel';
import FinancialPlannedTransactionModel from '../../../models/FinancialPlannedTransactionModel';
import FinancialTransactionModel from '../../../models/FinancialTransactionModel';
import FinanceActivityModel from '../../../models/FinanceActivityModel';
import FinanceActivityCycleModel from '../../../models/FinanceActivityCycleModel';
import FinanceCycleCostModel from '../../../models/FinanceCycleCostModel';
import FinanceCycleHeadcountEventModel from '../../../models/FinanceCycleHeadcountEventModel';
import FinanceCycleSaleModel from '../../../models/FinanceCycleSaleModel';
import FinanceEquipmentModel from '../../../models/FinanceEquipmentModel';
import FinanceSaleReceiptModel from '../../../models/FinanceSaleReceiptModel';
import FinanceStockItemModel from '../../../models/FinanceStockItemModel';
import FinanceStockMovementModel from '../../../models/FinanceStockMovementModel';
import {
  calculateCycleFinancialSummary,
  calculateHeadcount,
  calculateWeightedAverageStock,
} from '../domain/activities';
import {alignDateOnlyTimestamp} from '../domain/periods';
import type {
  FinanceActivityKind,
  FinanceCycleStatus,
  HeadcountEventType,
  HeadcountSummary,
  StockMovementInput,
  StockMovementType,
} from '../domain/activities';
import {asISODateTime} from '../domain/types';

export type FinanceActivity = {
  id: string;
  name: string;
  kind: FinanceActivityKind;
  unitName: string;
  active: boolean;
};

export type FinanceActivityCycle = {
  id: string;
  activityId: string;
  name: string;
  startedAt: string;
  closedAt: string | null;
  status: FinanceCycleStatus;
  description: string | null;
};

export type FinanceSale = {
  id: string;
  cycleId: string;
  soldAt: string;
  quantity: number;
  amountMGA: number;
  description: string | null;
  status: 'confirmed' | 'cancelled';
  receivedMGA: number;
  outstandingMGA: number;
};

export type FinanceStockItem = {
  id: string;
  activityId: string;
  name: string;
  unit: string;
  active: boolean;
  quantityMilli: number;
  valueMGA: number | null;
};

export type FinanceEquipment = {
  id: string;
  activityId: string;
  name: string;
  acquiredAt: string | null;
  purchaseAmountMGA: number | null;
  purchaseTransactionId: string | null;
  active: boolean;
  note: string | null;
};

export type UnassignedFinanceExpense = {
  id: string;
  occurredAt: string;
  amountMGA: number;
  accountId: string;
  description: string;
};

export type FinanceCycleSummary = {
  cycle: FinanceActivityCycle;
  headcount: HeadcountSummary;
  salesRevenueMGA: number;
  cashReceivedMGA: number;
  outstandingSalesMGA: number;
  directCostsMGA: number;
  plannedCostsMGA: number;
  stockConsumptionCostsMGA: number | null;
  costsComplete: boolean;
  financial: ReturnType<typeof calculateCycleFinancialSummary>;
  sales: FinanceSale[];
};

function activityToDomain(model: FinanceActivityModel): FinanceActivity {
  if (model.kind !== 'livestock' && model.kind !== 'other') {
    throw new Error('Type d’activité Finance inconnu.');
  }
  return {
    id: model.id,
    name: model.name,
    kind: model.kind,
    unitName: model.unit_name,
    active: model.active,
  };
}

function cycleToDomain(model: FinanceActivityCycleModel): FinanceActivityCycle {
  if (model.status !== 'preparation' && model.status !== 'active' && model.status !== 'closed') {
    throw new Error('Statut de cycle Finance inconnu.');
  }
  return {
    id: model.id,
    activityId: model.activity_id,
    name: model.name,
    startedAt: asISODateTime(model.started_at),
    closedAt: model.closed_at ? asISODateTime(model.closed_at) : null,
    status: model.status,
    description: model.description,
  };
}

function saleToDomain(
  model: FinanceCycleSaleModel,
  receivedMGA = 0,
): FinanceSale {
  if (model.status !== 'confirmed' && model.status !== 'cancelled') {
    throw new Error('Statut de vente Finance inconnu.');
  }
  return {
    id: model.id,
    cycleId: model.cycle_id,
    soldAt: asISODateTime(model.sold_at),
    quantity: model.quantity,
    amountMGA: model.amount_mga,
    description: model.description,
    status: model.status,
    receivedMGA,
    outstandingMGA: model.status === 'confirmed' ? Math.max(0, model.amount_mga - receivedMGA) : 0,
  };
}

function stockMovementToInput(model: FinanceStockMovementModel): StockMovementInput {
  if (
    model.movement_type !== 'opening' &&
    model.movement_type !== 'purchase' &&
    model.movement_type !== 'consumption' &&
    model.movement_type !== 'adjustment-in' &&
    model.movement_type !== 'adjustment-out'
  ) {
    throw new Error('Type de mouvement de stock inconnu.');
  }
  return {
    id: model.id,
    type: model.movement_type as StockMovementType,
    quantityMilli: model.quantity_milli,
    amountMGA: model.amount_mga,
    happenedAt: asISODateTime(model.happened_at),
    sequence: model.sequence,
  };
}

function assertPositiveInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${label} doit être un entier positif.`);
  }
}

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${label} doit être un entier positif ou nul.`);
  }
}

function assertActiveCycle(cycle: FinanceActivityCycleModel): void {
  if (cycle.status !== 'active') {
    throw new Error('Ce mouvement exige un cycle en cours.');
  }
}

function eventToInput(model: FinanceCycleHeadcountEventModel) {
  return {
    type: model.event_type as HeadcountEventType,
    quantity: model.quantity,
    happenedAt: asISODateTime(model.happened_at),
    sequence: model.sequence,
  };
}

async function getHeadcountModels(cycleId: string): Promise<FinanceCycleHeadcountEventModel[]> {
  return database.get<FinanceCycleHeadcountEventModel>('finance_cycle_headcount_events')
    .query(Q.where('cycle_id', cycleId)).fetch();
}

async function assertTransactionNotAllocated(transactionId: string): Promise<void> {
  const [cycleCosts, stockMovements, equipment, receipts] = await Promise.all([
    database.get<FinanceCycleCostModel>('finance_cycle_costs')
      .query(Q.where('transaction_id', transactionId)).fetch(),
    database.get<FinanceStockMovementModel>('finance_stock_movements')
      .query(Q.where('transaction_id', transactionId)).fetch(),
    database.get<FinanceEquipmentModel>('finance_equipment')
      .query(Q.where('purchase_transaction_id', transactionId)).fetch(),
    database.get<FinanceSaleReceiptModel>('finance_sale_receipts')
      .query(Q.where('transaction_id', transactionId)).fetch(),
  ]);
  const plannedCosts = await database.get<FinanceCycleCostModel>('finance_cycle_costs').query().fetch();
  const paidPlannedTransactionIds = plannedCosts
    .map(cost => cost.planned_transaction_id)
    .filter((id): id is string => Boolean(id));
  const plannedTransactions = paidPlannedTransactionIds.length
    ? await database.get<FinancialPlannedTransactionModel>('financial_planned_transactions')
      .query(Q.where('id', Q.oneOf(paidPlannedTransactionIds))).fetch()
    : [];
  const matchedToPlan = plannedTransactions.some(plan => plan.matched_transaction_id === transactionId);
  if (cycleCosts.length || stockMovements.length || equipment.length || receipts.length || matchedToPlan) {
    throw new Error('Cette transaction Finance est déjà associée à une activité.');
  }
}

async function getEffectiveExpense(transactionId: string): Promise<FinancialTransactionModel> {
  const model = await database.get<FinancialTransactionModel>('financial_transactions').find(transactionId);
  if (model.type !== 'expense' || model.status !== 'effective' || !model.account_id) {
    throw new Error('Choisis une dépense Finance effective et non annulée.');
  }
  return model;
}

async function createAuditEvent(
  transaction: FinancialTransactionModel,
  eventType: string,
  description: string,
): Promise<void> {
  await database.get<FinancialAuditEventModel>('financial_audit_events').create(event => {
    event.transaction_id = transaction.id;
    event.event_type = eventType;
    event.happened_at = new Date();
    event.reason = null;
    event.before_json = null;
    event.after_json = JSON.stringify({
      type: transaction.type,
      amountMGA: transaction.amount_mga,
      occurredAt: asISODateTime(transaction.occurred_at),
      accountId: transaction.account_id,
      description,
    });
  });
}

function nextSequence(models: Array<{sequence: number}>): number {
  return models.reduce((maximum, item) => Math.max(maximum, item.sequence), 0) + 1;
}

function assertNotBackdated(happenedAt: Date, movements: FinanceStockMovementModel[]): void {
  const latest = movements.reduce((maximum, movement) => Math.max(maximum, movement.happened_at.getTime()), 0);
  if (happenedAt.getTime() < latest) {
    throw new Error('Ajoute ce mouvement après les mouvements de stock déjà saisis.');
  }
}

export const FinanceActivityService = {
  async getActivities(): Promise<FinanceActivity[]> {
    const models = await database.get<FinanceActivityModel>('finance_activities').query().fetch();
    return models.map(activityToDomain).sort((left, right) => left.name.localeCompare(right.name));
  },

  async createActivity(input: {
    name: string;
    kind: FinanceActivityKind;
    unitName: string;
  }): Promise<FinanceActivity> {
    const name = input.name.trim();
    const unitName = input.unitName.trim();
    if (!name || !unitName) {
      throw new Error('Donne un nom à l’activité et à son unité de suivi.');
    }
    if (input.kind !== 'livestock' && input.kind !== 'other') {
      throw new Error('Type d’activité inconnu.');
    }
    let created!: FinanceActivityModel;
    await database.write(async () => {
      created = await database.get<FinanceActivityModel>('finance_activities').create(model => {
        model.name = name;
        model.kind = input.kind;
        model.unit_name = unitName;
        model.active = true;
      });
    });
    return activityToDomain(created);
  },

  async getCycles(activityId: string): Promise<FinanceActivityCycle[]> {
    const models = await database.get<FinanceActivityCycleModel>('finance_activity_cycles')
      .query(Q.where('activity_id', activityId)).fetch();
    return models.map(cycleToDomain).sort(
      (left, right) => Date.parse(right.startedAt) - Date.parse(left.startedAt),
    );
  },

  async createCycle(input: {
    activityId: string;
    name: string;
    startedAt: string;
    description?: string;
  }): Promise<FinanceActivityCycle> {
    const name = input.name.trim();
    const startedAt = asISODateTime(input.startedAt);
    if (!name) {
      throw new Error('Donne un nom au cycle.');
    }
    let created!: FinanceActivityCycleModel;
    await database.write(async () => {
      await database.get<FinanceActivityModel>('finance_activities').find(input.activityId);
      created = await database.get<FinanceActivityCycleModel>('finance_activity_cycles').create(model => {
        model.activity_id = input.activityId;
        model.name = name;
        model.started_at = new Date(startedAt);
        model.closed_at = null;
        model.status = 'preparation';
        model.description = input.description?.trim() || null;
      });
    });
    return cycleToDomain(created);
  },

  async recordOpeningCount(input: {
    cycleId: string;
    quantity: number;
    happenedAt: string;
  }): Promise<void> {
    assertPositiveInteger(input.quantity, 'L’effectif d’ouverture');
    const happenedAt = asISODateTime(input.happenedAt);
    await database.write(async () => {
      const cycle = await database.get<FinanceActivityCycleModel>('finance_activity_cycles').find(input.cycleId);
      if (cycle.status !== 'preparation') {
        throw new Error('L’effectif d’ouverture se confirme une seule fois, au démarrage du cycle.');
      }
      if (Date.parse(happenedAt) < cycle.started_at.getTime()) {
        throw new Error('La date d’ouverture ne peut pas précéder le début du cycle.');
      }
      const existing = await getHeadcountModels(input.cycleId);
      if (existing.length) {
        throw new Error('Ce cycle contient déjà un mouvement d’effectif.');
      }
      await database.get<FinanceCycleHeadcountEventModel>('finance_cycle_headcount_events').create(model => {
        model.cycle_id = input.cycleId;
        model.event_type = 'opening';
        model.quantity = input.quantity;
        model.happened_at = new Date(happenedAt);
        model.sequence = 1;
        model.reason = 'Effectif de reprise confirmé par l’utilisateur.';
        model.sale_id = null;
      });
      await cycle.update(model => {
        model.status = 'active';
      });
    });
  },

  async recordHeadcountEvent(input: {
    cycleId: string;
    type: Exclude<HeadcountEventType, 'opening' | 'sale'>;
    quantity: number;
    happenedAt: string;
    reason?: string;
  }): Promise<void> {
    assertPositiveInteger(input.quantity, 'La quantité');
    if (
      input.type !== 'addition' && input.type !== 'mortality' &&
      input.type !== 'other-exit' && input.type !== 'correction-increase' &&
      input.type !== 'correction-decrease'
    ) {
      throw new Error('Type de mouvement d’effectif inconnu.');
    }
    if ((input.type === 'correction-increase' || input.type === 'correction-decrease') && !input.reason?.trim()) {
      throw new Error('Une correction d’effectif doit être justifiée.');
    }
    const happenedAt = asISODateTime(input.happenedAt);
    await database.write(async () => {
      const cycle = await database.get<FinanceActivityCycleModel>('finance_activity_cycles').find(input.cycleId);
      assertActiveCycle(cycle);
      const existing = await getHeadcountModels(input.cycleId);
      const normalizedReason = input.reason?.trim() || null;
      const duplicate = existing.find(event =>
        event.event_type === input.type &&
        event.quantity === input.quantity &&
        event.happened_at.getTime() === Date.parse(happenedAt) &&
        event.reason === normalizedReason,
      );
      if (duplicate) {
        return;
      }
      const candidate = {
        type: input.type,
        quantity: input.quantity,
        happenedAt,
        sequence: nextSequence(existing),
      };
      calculateHeadcount([...existing.map(eventToInput), candidate]);
      await database.get<FinanceCycleHeadcountEventModel>('finance_cycle_headcount_events').create(model => {
        model.cycle_id = input.cycleId;
        model.event_type = input.type;
        model.quantity = input.quantity;
        model.happened_at = new Date(happenedAt);
        model.sequence = candidate.sequence;
        model.reason = normalizedReason;
        model.sale_id = null;
      });
    });
  },

  async closeCycle(cycleId: string, closedAt: string): Promise<void> {
    await database.write(async () => {
      const cycle = await database.get<FinanceActivityCycleModel>('finance_activity_cycles').find(cycleId);
      assertActiveCycle(cycle);
      const date = alignDateOnlyTimestamp(closedAt, cycle.started_at);
      calculateHeadcount((await getHeadcountModels(cycleId)).map(eventToInput));
      if (Date.parse(date) < cycle.started_at.getTime()) {
        throw new Error('La clôture ne peut pas précéder le début du cycle.');
      }
      await cycle.update(model => {
        model.status = 'closed';
        model.closed_at = new Date(date);
      });
    });
  },

  async recordSale(input: {
    cycleId: string;
    quantity: number;
    amountMGA: number;
    soldAt: string;
    description?: string;
  }): Promise<FinanceSale> {
    assertPositiveInteger(input.quantity, 'La quantité vendue');
    assertPositiveInteger(input.amountMGA, 'Le montant de la vente');
    const soldAt = asISODateTime(input.soldAt);
    let created!: FinanceCycleSaleModel;
    await database.write(async () => {
      const cycle = await database.get<FinanceActivityCycleModel>('finance_activity_cycles').find(input.cycleId);
      assertActiveCycle(cycle);
      const saleCollection = database.get<FinanceCycleSaleModel>('finance_cycle_sales');
      const existingSales = await saleCollection.query(Q.where('cycle_id', input.cycleId)).fetch();
      const normalizedDescription = input.description?.trim() || null;
      const duplicate = existingSales.find(sale =>
        sale.status === 'confirmed' &&
        sale.sold_at.getTime() === Date.parse(soldAt) &&
        sale.quantity === input.quantity &&
        sale.amount_mga === input.amountMGA &&
        sale.description === normalizedDescription,
      );
      if (duplicate) {
        created = duplicate;
        return;
      }
      const headcountModels = await getHeadcountModels(input.cycleId);
      const sequence = nextSequence(headcountModels);
      calculateHeadcount([...headcountModels.map(eventToInput), {
        type: 'sale',
        quantity: input.quantity,
        happenedAt: soldAt,
        sequence,
      }]);
      created = await saleCollection.create(model => {
        model.cycle_id = input.cycleId;
        model.sold_at = new Date(soldAt);
        model.quantity = input.quantity;
        model.amount_mga = input.amountMGA;
        model.description = normalizedDescription;
        model.status = 'confirmed';
      });
      await database.get<FinanceCycleHeadcountEventModel>('finance_cycle_headcount_events').create(model => {
        model.cycle_id = input.cycleId;
        model.event_type = 'sale';
        model.quantity = input.quantity;
        model.happened_at = new Date(soldAt);
        model.sequence = sequence;
        model.reason = input.description?.trim() || 'Vente confirmée.';
        model.sale_id = created.id;
      });
    });
    return saleToDomain(created);
  },

  async recordSaleReceipt(input: {
    saleId: string;
    accountId: string;
    amountMGA: number;
    receivedAt: string;
  }): Promise<string> {
    assertPositiveInteger(input.amountMGA, 'Le montant encaissé');
    const receivedAt = asISODateTime(input.receivedAt);
    let transactionId = '';
    await database.write(async () => {
      const sale = await database.get<FinanceCycleSaleModel>('finance_cycle_sales').find(input.saleId);
      if (sale.status !== 'confirmed') {
        throw new Error('Seule une vente confirmée peut recevoir un encaissement.');
      }
      const account = await database.get<FinancialAccountModel>('financial_accounts').find(input.accountId);
      if (!account.active) {
        throw new Error('Choisis un compte Finance actif pour cet encaissement.');
      }
      const receipts = await database.get<FinanceSaleReceiptModel>('finance_sale_receipts')
        .query(Q.where('sale_id', input.saleId)).fetch();
      const transactionModels = receipts.length
        ? await database.get<FinancialTransactionModel>('financial_transactions')
          .query(Q.where('id', Q.oneOf(receipts.map(receipt => receipt.transaction_id)))).fetch()
        : [];
      const transactionById = new Map(transactionModels.map(transaction => [transaction.id, transaction]));
      const duplicate = receipts.find(receipt => {
        const transaction = transactionById.get(receipt.transaction_id);
        return receipt.amount_mga === input.amountMGA &&
          receipt.received_at.getTime() === Date.parse(receivedAt) &&
          transaction?.type === 'income' && transaction.status === 'effective' &&
          transaction.account_id === input.accountId;
      });
      if (duplicate) {
        transactionId = duplicate.transaction_id;
        return;
      }
      const receivedSoFar = receipts.reduce((sum, receipt) => {
        const transaction = transactionById.get(receipt.transaction_id);
        return transaction?.type === 'income' && transaction.status === 'effective'
          ? sum + transaction.amount_mga
          : sum;
      }, 0);
      if (input.amountMGA > sale.amount_mga - receivedSoFar) {
        throw new Error('Le montant encaissé dépasse le solde restant de la vente.');
      }

      const description = `Encaissement — ${sale.description?.trim() || 'vente du cycle'}`;
      const transaction = await database.get<FinancialTransactionModel>('financial_transactions').create(model => {
        model.type = 'income';
        model.occurred_at = new Date(receivedAt);
        model.amount_mga = input.amountMGA;
        model.status = 'effective';
        model.account_id = input.accountId;
        model.source_account_id = null;
        model.destination_account_id = null;
        model.direction = null;
        model.category_id = null;
        model.description = description;
        model.justification = null;
      });
      transactionId = transaction.id;
      await database.get<FinanceSaleReceiptModel>('finance_sale_receipts').create(model => {
        model.sale_id = sale.id;
        model.transaction_id = transaction.id;
        model.amount_mga = input.amountMGA;
        model.received_at = new Date(receivedAt);
      });
      await createAuditEvent(transaction, 'livestock-sale-receipt', description);
    });
    return transactionId;
  },

  async getCycleSummary(cycleId: string): Promise<FinanceCycleSummary> {
    const cycleModel = await database.get<FinanceActivityCycleModel>('finance_activity_cycles').find(cycleId);
    const cycle = cycleToDomain(cycleModel);
    const [headcountModels, saleModels, receiptModels, costModels, transactionModels, plannedModels, stockItems] = await Promise.all([
      getHeadcountModels(cycleId),
      database.get<FinanceCycleSaleModel>('finance_cycle_sales').query(Q.where('cycle_id', cycleId)).fetch(),
      database.get<FinanceSaleReceiptModel>('finance_sale_receipts').query().fetch(),
      database.get<FinanceCycleCostModel>('finance_cycle_costs').query(Q.where('cycle_id', cycleId)).fetch(),
      database.get<FinancialTransactionModel>('financial_transactions').query().fetch(),
      database.get<FinancialPlannedTransactionModel>('financial_planned_transactions').query().fetch(),
      database.get<FinanceStockItemModel>('finance_stock_items').query().fetch(),
    ]);
    const transactionById = new Map(transactionModels.map(transaction => [transaction.id, transaction]));
    const plannedById = new Map(plannedModels.map(planned => [planned.id, planned]));
    const salesInCycle = saleModels.filter(sale => sale.status === 'confirmed');
    const receiptsBySale = new Map<string, number>();
    for (const receipt of receiptModels) {
      const transaction = transactionById.get(receipt.transaction_id);
      if (transaction?.type === 'income' && transaction.status === 'effective') {
        receiptsBySale.set(receipt.sale_id, (receiptsBySale.get(receipt.sale_id) ?? 0) + transaction.amount_mga);
      }
    }
    const sales = saleModels.map(sale => saleToDomain(sale, receiptsBySale.get(sale.id) ?? 0));
    const salesRevenueMGA = salesInCycle.reduce((sum, sale) => sum + sale.amount_mga, 0);
    const cashReceivedMGA = salesInCycle.reduce(
      (sum, sale) => sum + (receiptsBySale.get(sale.id) ?? 0),
      0,
    );
    const headcount = calculateHeadcount(headcountModels.map(eventToInput));

    let directCostsMGA = 0;
    let plannedCostsMGA = 0;
    let costsComplete = true;
    for (const cost of costModels) {
      if (Boolean(cost.transaction_id) === Boolean(cost.planned_transaction_id)) {
        costsComplete = false;
        continue;
      }
      if (cost.transaction_id) {
        const transaction = transactionById.get(cost.transaction_id);
        if (transaction?.type === 'expense' && transaction.status === 'effective') {
          directCostsMGA += transaction.amount_mga;
        } else {
          costsComplete = false;
        }
        continue;
      }
      const planned = plannedById.get(cost.planned_transaction_id!);
      if (!planned) {
        costsComplete = false;
      } else if (planned.status === 'planned') {
        plannedCostsMGA += planned.amount_mga;
      } else if (planned.status === 'paid' && planned.matched_transaction_id) {
        const transaction = transactionById.get(planned.matched_transaction_id);
        if (transaction?.type === 'expense' && transaction.status === 'effective') {
          directCostsMGA += transaction.amount_mga;
        } else {
          costsComplete = false;
        }
      }
    }

    let stockConsumptionCostsMGA = 0;
    let stockCostsComplete = true;
    for (const item of stockItems) {
      if (item.activity_id !== cycleModel.activity_id) {
        continue;
      }
      const movements = await database.get<FinanceStockMovementModel>('finance_stock_movements')
        .query(Q.where('stock_item_id', item.id)).fetch();
      try {
        const valuation = calculateWeightedAverageStock(movements.map(stockMovementToInput));
        for (const movement of valuation.movements) {
          const source = movements.find(candidate => candidate.id === movement.id);
          if (source?.cycle_id === cycleId && source.movement_type === 'consumption') {
            if (movement.allocatedCostMGA === null) {
              stockCostsComplete = false;
            } else {
              stockConsumptionCostsMGA += movement.allocatedCostMGA;
            }
          }
        }
      } catch {
        stockCostsComplete = false;
      }
    }
    costsComplete = costsComplete && stockCostsComplete;

    const financial = calculateCycleFinancialSummary({
      salesRevenueMGA,
      soldCount: headcount.soldCount ?? 0,
      directCostsMGA,
      stockConsumptionCostsMGA,
      costsComplete,
      closed: cycle.status === 'closed',
    });
    return {
      cycle,
      headcount,
      salesRevenueMGA,
      cashReceivedMGA,
      outstandingSalesMGA: Math.max(0, salesRevenueMGA - cashReceivedMGA),
      directCostsMGA,
      plannedCostsMGA,
      stockConsumptionCostsMGA: stockCostsComplete ? stockConsumptionCostsMGA : null,
      costsComplete,
      financial,
      sales,
    };
  },

  async linkExpenseToCycle(input: {
    cycleId: string;
    transactionId: string;
    costType: string;
    description?: string;
  }): Promise<void> {
    const costType = input.costType.trim();
    if (!costType) {
      throw new Error('Choisis un type de coût.');
    }
    await database.write(async () => {
      const cycle = await database.get<FinanceActivityCycleModel>('finance_activity_cycles').find(input.cycleId);
      if (cycle.status === 'preparation') {
        throw new Error('Démarre le cycle avant d’y attribuer une dépense.');
      }
      const transaction = await getEffectiveExpense(input.transactionId);
      const existing = await database.get<FinanceCycleCostModel>('finance_cycle_costs')
        .query(Q.where('transaction_id', transaction.id)).fetch();
      if (existing[0]) {
        if (existing[0].cycle_id === input.cycleId && existing[0].cost_type === costType) {
          return;
        }
        throw new Error('Cette transaction Finance est déjà associée à une activité.');
      }
      await assertTransactionNotAllocated(transaction.id);
      await database.get<FinanceCycleCostModel>('finance_cycle_costs').create(model => {
        model.cycle_id = input.cycleId;
        model.cost_type = costType;
        model.transaction_id = transaction.id;
        model.planned_transaction_id = null;
        model.description = input.description?.trim() || transaction.description || costType;
      });
    });
  },

  async createPlannedCycleCost(input: {
    cycleId: string;
    amountMGA: number;
    dueAt: string;
    accountId: string;
    costType: string;
    description: string;
  }): Promise<void> {
    assertPositiveInteger(input.amountMGA, 'Le coût planifié');
    const dueAt = asISODateTime(input.dueAt);
    const description = input.description.trim();
    const costType = input.costType.trim();
    if (!description || !costType) {
      throw new Error('Renseigne la description et le type du coût prévu.');
    }
    await database.write(async () => {
      const cycle = await database.get<FinanceActivityCycleModel>('finance_activity_cycles').find(input.cycleId);
      if (cycle.status !== 'active') {
        throw new Error('Un coût prévu exige un cycle en cours.');
      }
      const account = await database.get<FinancialAccountModel>('financial_accounts').find(input.accountId);
      if (!account.active) {
        throw new Error('Choisis un compte Finance actif.');
      }
      const existingCosts = await database.get<FinanceCycleCostModel>('finance_cycle_costs')
        .query(Q.where('cycle_id', input.cycleId)).fetch();
      const existingPlans = await database.get<FinancialPlannedTransactionModel>('financial_planned_transactions').query().fetch();
      const planById = new Map(existingPlans.map(plan => [plan.id, plan]));
      const duplicate = existingCosts.find(cost => {
        if (cost.cost_type !== costType || cost.description !== description || !cost.planned_transaction_id) {
          return false;
        }
        const plan = planById.get(cost.planned_transaction_id);
        return plan?.status === 'planned' && plan.amount_mga === input.amountMGA &&
          plan.due_at.getTime() === Date.parse(dueAt) && plan.account_id === input.accountId;
      });
      if (duplicate) {
        return;
      }
      const planned = await database.get<FinancialPlannedTransactionModel>('financial_planned_transactions').create(model => {
        model.due_at = new Date(dueAt);
        model.amount_mga = input.amountMGA;
        model.type = 'expense';
        model.account_id = input.accountId;
        model.category_id = null;
        model.description = description;
        model.status = 'planned';
        model.matched_transaction_id = null;
        model.recurring_rule_id = null;
        model.occurrence_key = null;
      });
      await database.get<FinanceCycleCostModel>('finance_cycle_costs').create(model => {
        model.cycle_id = input.cycleId;
        model.cost_type = costType;
        model.transaction_id = null;
        model.planned_transaction_id = planned.id;
        model.description = description;
      });
    });
  },

  async getUnassignedExpenses(): Promise<UnassignedFinanceExpense[]> {
    const [transactions, costs, stockMovements, equipment, receipts, planned] = await Promise.all([
      database.get<FinancialTransactionModel>('financial_transactions').query().fetch(),
      database.get<FinanceCycleCostModel>('finance_cycle_costs').query().fetch(),
      database.get<FinanceStockMovementModel>('finance_stock_movements').query().fetch(),
      database.get<FinanceEquipmentModel>('finance_equipment').query().fetch(),
      database.get<FinanceSaleReceiptModel>('finance_sale_receipts').query().fetch(),
      database.get<FinancialPlannedTransactionModel>('financial_planned_transactions').query().fetch(),
    ]);
    const allocatedIds = new Set<string>([
      ...costs.map(cost => cost.transaction_id).filter((id): id is string => Boolean(id)),
      ...stockMovements.map(movement => movement.transaction_id).filter((id): id is string => Boolean(id)),
      ...equipment.map(item => item.purchase_transaction_id).filter((id): id is string => Boolean(id)),
      ...receipts.map(receipt => receipt.transaction_id),
      ...planned.filter(item => item.status === 'paid' && item.matched_transaction_id &&
        costs.some(cost => cost.planned_transaction_id === item.id))
        .map(item => item.matched_transaction_id as string),
    ]);
    return transactions
      .filter(transaction => transaction.type === 'expense' && transaction.status === 'effective' &&
        transaction.account_id && !allocatedIds.has(transaction.id))
      .map(transaction => ({
        id: transaction.id,
        occurredAt: asISODateTime(transaction.occurred_at),
        amountMGA: transaction.amount_mga,
        accountId: transaction.account_id!,
        description: transaction.description || 'Dépense sans libellé',
      }))
      .sort((left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt));
  },

  async getStockItems(activityId: string): Promise<FinanceStockItem[]> {
    const items = await database.get<FinanceStockItemModel>('finance_stock_items')
      .query(Q.where('activity_id', activityId)).fetch();
    const output: FinanceStockItem[] = [];
    for (const item of items) {
      const movements = await database.get<FinanceStockMovementModel>('finance_stock_movements')
        .query(Q.where('stock_item_id', item.id)).fetch();
      const valuation = calculateWeightedAverageStock(movements.map(stockMovementToInput));
      output.push({
        id: item.id,
        activityId: item.activity_id,
        name: item.name,
        unit: item.unit,
        active: item.active,
        quantityMilli: valuation.quantityMilli,
        valueMGA: valuation.valueMGA,
      });
    }
    return output.sort((left, right) => left.name.localeCompare(right.name));
  },

  async createStockItem(input: {activityId: string; name: string; unit: string}): Promise<FinanceStockItem> {
    const name = input.name.trim();
    const unit = input.unit.trim();
    if (!name || !unit) {
      throw new Error('Donne un nom au stock et à son unité.');
    }
    let created!: FinanceStockItemModel;
    await database.write(async () => {
      await database.get<FinanceActivityModel>('finance_activities').find(input.activityId);
      created = await database.get<FinanceStockItemModel>('finance_stock_items').create(model => {
        model.activity_id = input.activityId;
        model.name = name;
        model.unit = unit;
        model.active = true;
      });
    });
    return {
      id: created.id,
      activityId: created.activity_id,
      name: created.name,
      unit: created.unit,
      active: created.active,
      quantityMilli: 0,
      valueMGA: 0,
    };
  },

  async recordStockOpening(input: {
    stockItemId: string;
    quantityMilli: number;
    amountMGA: number | null;
    happenedAt: string;
  }): Promise<void> {
    assertPositiveInteger(input.quantityMilli, 'La quantité de stock');
    if (input.amountMGA !== null) {
      assertNonNegativeInteger(input.amountMGA, 'Le coût d’ouverture du stock');
    }
    const happenedAt = asISODateTime(input.happenedAt);
    await database.write(async () => {
      await database.get<FinanceStockItemModel>('finance_stock_items').find(input.stockItemId);
      const movements = await database.get<FinanceStockMovementModel>('finance_stock_movements')
        .query(Q.where('stock_item_id', input.stockItemId)).fetch();
      if (movements.length) {
        const existing = movements.find(movement =>
          movement.movement_type === 'opening' &&
          movement.quantity_milli === input.quantityMilli &&
          movement.amount_mga === input.amountMGA &&
          movement.happened_at.getTime() === Date.parse(happenedAt),
        );
        if (existing) {
          return;
        }
        throw new Error('Le stock a déjà un historique. Utilise un mouvement d’entrée.');
      }
      await database.get<FinanceStockMovementModel>('finance_stock_movements').create(model => {
        model.stock_item_id = input.stockItemId;
        model.cycle_id = null;
        model.movement_type = 'opening';
        model.quantity_milli = input.quantityMilli;
        model.amount_mga = input.amountMGA;
        model.transaction_id = null;
        model.happened_at = new Date(happenedAt);
        model.sequence = 1;
        model.reason = 'Inventaire d’ouverture confirmé par l’utilisateur.';
      });
    });
  },

  async recordStockAdjustment(input: {
    stockItemId: string;
    direction: 'in' | 'out';
    quantityMilli: number;
    amountMGA: number | null;
    happenedAt: string;
    reason: string;
  }): Promise<number | null> {
    assertPositiveInteger(input.quantityMilli, 'La quantité de correction');
    if (!input.reason.trim()) {
      throw new Error('Une correction de stock doit être justifiée.');
    }
    if (input.direction === 'in' && input.amountMGA !== null) {
      assertNonNegativeInteger(input.amountMGA, 'Le coût ajouté au stock');
    }
    const happenedAt = asISODateTime(input.happenedAt);
    const movementType: StockMovementType = input.direction === 'in' ? 'adjustment-in' : 'adjustment-out';
    let allocatedCostMGA: number | null = null;
    await database.write(async () => {
      const item = await database.get<FinanceStockItemModel>('finance_stock_items').find(input.stockItemId);
      const movements = await database.get<FinanceStockMovementModel>('finance_stock_movements')
        .query(Q.where('stock_item_id', item.id)).fetch();
      const date = new Date(happenedAt);
      assertNotBackdated(date, movements);
      const sequence = nextSequence(movements);
      const candidate = {
        id: 'new-adjustment',
        type: movementType,
        quantityMilli: input.quantityMilli,
        amountMGA: input.direction === 'in' ? input.amountMGA : null,
        happenedAt,
        sequence,
      };
      const valuation = calculateWeightedAverageStock([...movements.map(stockMovementToInput), candidate]);
      allocatedCostMGA = valuation.movements.find(movement => movement.id === candidate.id)?.allocatedCostMGA ?? null;
      await database.get<FinanceStockMovementModel>('finance_stock_movements').create(model => {
        model.stock_item_id = item.id;
        model.cycle_id = null;
        model.movement_type = movementType;
        model.quantity_milli = input.quantityMilli;
        model.amount_mga = allocatedCostMGA;
        model.transaction_id = null;
        model.happened_at = date;
        model.sequence = sequence;
        model.reason = input.reason.trim();
      });
    });
    return allocatedCostMGA;
  },

  async linkExpenseToStockPurchase(input: {
    stockItemId: string;
    transactionId: string;
    quantityMilli: number;
    reason?: string;
  }): Promise<void> {
    assertPositiveInteger(input.quantityMilli, 'La quantité achetée');
    await database.write(async () => {
      const item = await database.get<FinanceStockItemModel>('finance_stock_items').find(input.stockItemId);
      if (!item.active) {
        throw new Error('Réactive le produit avant d’ajouter un achat.');
      }
      const transaction = await getEffectiveExpense(input.transactionId);
      const existing = await database.get<FinanceStockMovementModel>('finance_stock_movements')
        .query(Q.where('transaction_id', transaction.id)).fetch();
      if (existing[0]) {
        if (existing[0].stock_item_id === item.id && existing[0].movement_type === 'purchase' &&
          existing[0].quantity_milli === input.quantityMilli) {
          return;
        }
        throw new Error('Cette dépense Finance est déjà associée à une activité.');
      }
      await assertTransactionNotAllocated(transaction.id);
      const movements = await database.get<FinanceStockMovementModel>('finance_stock_movements')
        .query(Q.where('stock_item_id', item.id)).fetch();
        const latest = movements.reduce<Date | null>((date, movement) =>
          !date || movement.happened_at > date ? movement.happened_at : date, null);
        const happenedAt = new Date(alignDateOnlyTimestamp(transaction.occurred_at, latest));
      assertNotBackdated(happenedAt, movements);
      const candidate = {
        id: 'new-purchase',
        type: 'purchase' as StockMovementType,
        quantityMilli: input.quantityMilli,
        amountMGA: transaction.amount_mga,
        happenedAt: asISODateTime(happenedAt),
        sequence: nextSequence(movements),
      };
      calculateWeightedAverageStock([...movements.map(stockMovementToInput), candidate]);
      await database.get<FinanceStockMovementModel>('finance_stock_movements').create(model => {
        model.stock_item_id = item.id;
        model.cycle_id = null;
        model.movement_type = 'purchase';
        model.quantity_milli = input.quantityMilli;
        model.amount_mga = transaction.amount_mga;
        model.transaction_id = transaction.id;
        model.happened_at = new Date(happenedAt);
        model.sequence = candidate.sequence;
        model.reason = input.reason?.trim() || transaction.description || 'Achat de stock lié à une dépense Finance.';
      });
    });
  },

  async recordStockConsumption(input: {
    stockItemId: string;
    cycleId: string;
    quantityMilli: number;
    happenedAt: string;
    reason?: string;
  }): Promise<number | null> {
    assertPositiveInteger(input.quantityMilli, 'La quantité consommée');
    const happenedAt = asISODateTime(input.happenedAt);
    let costMGA: number | null = null;
    await database.write(async () => {
      const cycle = await database.get<FinanceActivityCycleModel>('finance_activity_cycles').find(input.cycleId);
      assertActiveCycle(cycle);
      const item = await database.get<FinanceStockItemModel>('finance_stock_items').find(input.stockItemId);
      if (item.activity_id !== cycle.activity_id) {
        throw new Error('Le produit de stock et le cycle doivent appartenir à la même activité.');
      }
      const movements = await database.get<FinanceStockMovementModel>('finance_stock_movements')
        .query(Q.where('stock_item_id', item.id)).fetch();
      const date = new Date(happenedAt);
      const normalizedReason = input.reason?.trim() || 'Consommation attribuée au cycle.';
      const duplicate = movements.find(movement =>
        movement.cycle_id === cycle.id &&
        movement.movement_type === 'consumption' &&
        movement.quantity_milli === input.quantityMilli &&
        movement.happened_at.getTime() === date.getTime() &&
        movement.reason === normalizedReason,
      );
      if (duplicate) {
        costMGA = duplicate.amount_mga;
        return;
      }
      assertNotBackdated(date, movements);
      const candidate = {
        id: 'new-consumption',
        type: 'consumption' as StockMovementType,
        quantityMilli: input.quantityMilli,
        amountMGA: null,
        happenedAt,
        sequence: nextSequence(movements),
      };
      const valuation = calculateWeightedAverageStock([...movements.map(stockMovementToInput), candidate]);
      costMGA = valuation.movements.find(movement => movement.id === candidate.id)?.allocatedCostMGA ?? null;
      await database.get<FinanceStockMovementModel>('finance_stock_movements').create(model => {
        model.stock_item_id = item.id;
        model.cycle_id = cycle.id;
        model.movement_type = 'consumption';
        model.quantity_milli = input.quantityMilli;
        model.amount_mga = costMGA;
        model.transaction_id = null;
        model.happened_at = date;
        model.sequence = candidate.sequence;
        model.reason = normalizedReason;
      });
    });
    return costMGA;
  },

  async linkExpenseToEquipment(input: {
    activityId: string;
    transactionId: string;
    name: string;
    note?: string;
  }): Promise<FinanceEquipment> {
    const name = input.name.trim();
    if (!name) {
      throw new Error('Donne un nom à l’équipement.');
    }
    let created!: FinanceEquipmentModel;
    await database.write(async () => {
      await database.get<FinanceActivityModel>('finance_activities').find(input.activityId);
      const transaction = await getEffectiveExpense(input.transactionId);
      const existing = await database.get<FinanceEquipmentModel>('finance_equipment')
        .query(Q.where('purchase_transaction_id', transaction.id)).fetch();
      if (existing[0]) {
        if (existing[0].activity_id === input.activityId && existing[0].name === name) {
          created = existing[0];
          return;
        }
        throw new Error('Cette transaction Finance est déjà associée à une activité.');
      }
      await assertTransactionNotAllocated(transaction.id);
      created = await database.get<FinanceEquipmentModel>('finance_equipment').create(model => {
        model.activity_id = input.activityId;
        model.name = name;
        model.acquired_at = transaction.occurred_at;
        model.purchase_amount_mga = transaction.amount_mga;
        model.purchase_transaction_id = transaction.id;
        model.active = true;
        model.note = input.note?.trim() || null;
      });
    });
    return {
      id: created.id,
      activityId: created.activity_id,
      name: created.name,
      acquiredAt: created.acquired_at ? asISODateTime(created.acquired_at) : null,
      purchaseAmountMGA: created.purchase_amount_mga,
      purchaseTransactionId: created.purchase_transaction_id,
      active: created.active,
      note: created.note,
    };
  },

  async getEquipment(activityId: string): Promise<FinanceEquipment[]> {
    const models = await database.get<FinanceEquipmentModel>('finance_equipment')
      .query(Q.where('activity_id', activityId)).fetch();
    return models.map(model => ({
      id: model.id,
      activityId: model.activity_id,
      name: model.name,
      acquiredAt: model.acquired_at ? asISODateTime(model.acquired_at) : null,
      purchaseAmountMGA: model.purchase_amount_mga,
      purchaseTransactionId: model.purchase_transaction_id,
      active: model.active,
      note: model.note,
    }));
  },
};
