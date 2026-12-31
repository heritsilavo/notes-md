import {Q} from '@nozbe/watermelondb';
import {database} from '../../../database';
import FinanceCycleBudgetModel from '../../../models/FinanceCycleBudgetModel';
import FinanceRecurringRuleModel from '../../../models/FinanceRecurringRuleModel';
import FinanceSavingsAllocationEventModel from '../../../models/FinanceSavingsAllocationEventModel';
import FinancePlannedSavingsAllocationModel from '../../../models/FinancePlannedSavingsAllocationModel';
import FinanceSavingsGoalModel from '../../../models/FinanceSavingsGoalModel';
import FinanceSettingsModel from '../../../models/FinanceSettingsModel';
import FinancialAccountModel from '../../../models/FinancialAccountModel';
import FinancialAuditEventModel from '../../../models/FinancialAuditEventModel';
import FinancialPlannedTransactionModel from '../../../models/FinancialPlannedTransactionModel';
import FinancialTransactionModel from '../../../models/FinancialTransactionModel';
import {calculateAccountBalance} from '../domain/calculations';
import {sameCategory} from '../domain/categories';
import {asMoneyMGA, asNonNegativeAmountMGA, asPositiveAmountMGA} from '../domain/money';
import {calculateSavingsBalances, calculateSavingsOverview} from '../domain/savings-calculations';
import {advanceRecurringDate, recurringDateToInstant} from '../domain/recurring';
import {
  assertFinancialTransaction,
  asISODateTime,
  asLocalDate,
  asPayCycleKey,
} from '../domain/types';
import type {
  CycleBudget,
  FinancialAccount,
  FinancialAccountKind,
  FinancialTransaction,
  FinanceRecurringRule,
  NewFinancialTransaction,
  PayCycleKey,
  PlannedFinancialTransaction,
  PlannedSavingsAllocation,
  RecurringCadence,
  SavingsAllocationEvent,
  SavingsAllocationEventType,
  SavingsGoal,
  SavingsGoalKind,
} from '../domain/types';

export type FinanceSettings = {
  payDay: number;
  timeZone: string;
  expectedSalaryMGA: number | null;
  salaryAccountId: string | null;
  essentialMonthlyMGA: number | null;
};

const DEFAULT_SETTINGS: FinanceSettings = {
  payDay: 25,
  timeZone: 'Indian/Antananarivo',
  expectedSalaryMGA: null,
  salaryAccountId: null,
  essentialMonthlyMGA: null,
};

function accountToDomain(model: FinancialAccountModel): FinancialAccount {
  return {
    id: model.id,
    name: model.name,
    kind: model.kind as FinancialAccountKind,
    openingBalanceMGA: model.opening_balance_mga === null
      ? null
      : asMoneyMGA(model.opening_balance_mga),
    openingAt: model.opening_at ? asISODateTime(model.opening_at) : null,
    active: model.active,
  };
}

function transactionToDomain(model: FinancialTransactionModel): FinancialTransaction {
  const common = {
    id: model.id,
    occurredAt: asISODateTime(model.occurred_at),
    amountMGA: asPositiveAmountMGA(model.amount_mga),
    status: model.status as 'effective' | 'cancelled',
    categoryId: model.category_id,
    description: model.description ?? undefined,
  };
  let transaction: FinancialTransaction;

  switch (model.type) {
    case 'income':
    case 'expense':
      if (!model.account_id) {
        throw new Error('Compte manquant sur une transaction Finance.');
      }
      transaction = {...common, type: model.type, accountId: model.account_id};
      break;
    case 'transfer':
      if (!model.source_account_id || !model.destination_account_id) {
        throw new Error('Comptes manquants sur un transfert Finance.');
      }
      transaction = {
        ...common,
        type: 'transfer',
        sourceAccountId: model.source_account_id,
        destinationAccountId: model.destination_account_id,
      };
      break;
    case 'adjustment':
      if (!model.account_id || !model.direction || !model.justification) {
        throw new Error('Données manquantes sur un ajustement Finance.');
      }
      transaction = {
        ...common,
        type: 'adjustment',
        accountId: model.account_id,
        direction: model.direction as 'increase' | 'decrease',
        justification: model.justification,
      };
      break;
    default:
      throw new Error('Type de transaction Finance inconnu.');
  }
  assertFinancialTransaction(transaction);
  return transaction;
}

function plannedToDomain(model: FinancialPlannedTransactionModel): PlannedFinancialTransaction {
  if (model.type !== 'income' && model.type !== 'expense') {
    throw new Error('Type d’opération planifiée Finance inconnu.');
  }
  if (model.status !== 'planned' && model.status !== 'paid' && model.status !== 'cancelled' && model.status !== 'skipped') {
    throw new Error('Statut d’opération planifiée Finance inconnu.');
  }
  return {
    id: model.id,
    dueAt: asISODateTime(model.due_at),
    amountMGA: asPositiveAmountMGA(model.amount_mga),
    type: model.type,
    accountId: model.account_id,
    categoryId: model.category_id,
    description: model.description,
    status: model.status,
    matchedTransactionId: model.matched_transaction_id,
    recurringRuleId: model.recurring_rule_id,
    occurrenceKey: model.occurrence_key,
  };
}

function savingsGoalToDomain(model: FinanceSavingsGoalModel): SavingsGoal {
  const targetDate = model.target_date
    ? asLocalDate(new Date(model.target_date).toISOString().slice(0, 10))
    : null;
  return {
    id: model.id,
    name: model.name,
    kind: model.kind as SavingsGoalKind,
    targetMGA: model.target_mga === null ? null : asPositiveAmountMGA(model.target_mga),
    targetDate,
    active: model.active,
  };
}

function allocationEventToDomain(model: FinanceSavingsAllocationEventModel): SavingsAllocationEvent {
  return {
    id: model.id,
    goalId: model.goal_id,
    accountId: model.account_id,
    type: model.event_type as SavingsAllocationEventType,
    amountMGA: asPositiveAmountMGA(model.amount_mga),
    happenedAt: asISODateTime(model.happened_at),
    groupId: model.group_id,
    relatedTransactionId: model.related_transaction_id,
    reversalOfEventId: model.reversal_of_event_id,
    reason: model.reason,
  };
}

function plannedSavingsAllocationToDomain(model: FinancePlannedSavingsAllocationModel): PlannedSavingsAllocation {
  if (model.status !== 'planned' && model.status !== 'applied' && model.status !== 'cancelled') {
    throw new Error('Statut d’affectation planifiée inconnu.');
  }
  return {
    id: model.id,
    goalId: model.goal_id,
    accountId: model.account_id,
    amountMGA: asPositiveAmountMGA(model.amount_mga),
    dueOn: asLocalDate(model.due_on.toISOString().slice(0, 10)),
    status: model.status,
    reason: model.reason,
    appliedEventId: model.applied_event_id,
  };
}

function recurringRuleToDomain(model: FinanceRecurringRuleModel): FinanceRecurringRule {
  return {
    id: model.id,
    name: model.name,
    amountMGA: model.amount_mga === null ? null : asPositiveAmountMGA(model.amount_mga),
    cadence: model.cadence as RecurringCadence,
    intervalCount: model.interval_count,
    anchorDay: model.anchor_day,
    nextDueOn: asLocalDate(model.next_due_on),
    accountId: model.account_id,
    categoryId: model.category_id,
    description: model.description,
    active: model.active,
  };
}

type AllocationEventInput = Omit<SavingsAllocationEvent, 'id'>;

async function createAllocationEvent(input: AllocationEventInput): Promise<FinanceSavingsAllocationEventModel> {
  const collection = database.get<FinanceSavingsAllocationEventModel>('finance_savings_allocation_events');
  return collection.create(model => {
    model.goal_id = input.goalId;
    model.account_id = input.accountId;
    model.event_type = input.type;
    model.amount_mga = input.amountMGA;
    model.happened_at = new Date(input.happenedAt);
    model.group_id = input.groupId;
    model.related_transaction_id = input.relatedTransactionId;
    model.reversal_of_event_id = input.reversalOfEventId;
    model.reason = input.reason;
  });
}

type AccountAllocationState = {
  account: FinancialAccount;
  balanceMGA: number | null;
  byGoal: Record<string, number>;
  totalAllocatedMGA: number;
};

async function readAccountAllocationState(accountId: string): Promise<AccountAllocationState> {
  const accountModel = await database.get<FinancialAccountModel>('financial_accounts').find(accountId);
  const account = accountToDomain(accountModel);
  const [transactionModels, eventModels] = await Promise.all([
    database.get<FinancialTransactionModel>('financial_transactions').query().fetch(),
    database.get<FinanceSavingsAllocationEventModel>('finance_savings_allocation_events').query().fetch(),
  ]);
  const transactions = transactionModels.map(transactionToDomain);
  const events = eventModels.map(allocationEventToDomain);
  const accountBalance = calculateAccountBalance(account, transactions);
  const allocationBalances = calculateSavingsBalances(events);
  const byGoal: Record<string, number> = {};
  for (const event of events) {
    if (event.accountId === accountId) {
      const key = JSON.stringify([event.goalId, accountId]);
      byGoal[event.goalId] = allocationBalances.byGoalAccount[key] ?? 0;
    }
  }
  return {
    account,
    balanceMGA: accountBalance.status === 'known' ? accountBalance.amountMGA : null,
    byGoal,
    totalAllocatedMGA: allocationBalances.byAccount[accountId] ?? 0,
  };
}

function getRequiredReserveAmount(amountMGA: number, balanceMGA: number | null, allocatedMGA: number): number {
  if (allocatedMGA < 0) {
    throw new Error('Le solde affecté de ce compte doit être régularisé avant cette opération.');
  }
  if (balanceMGA !== null && allocatedMGA > balanceMGA) {
    throw new Error('Les réserves dépassent le solde du compte et doivent être régularisées avant cette opération.');
  }
  if (allocatedMGA > 0 && balanceMGA === null) {
    throw new Error('Le solde du compte est inconnu ; les réserves ne peuvent pas être utilisées sûrement.');
  }
  const freeMGA = balanceMGA === null ? 0 : balanceMGA - allocatedMGA;
  return Math.min(allocatedMGA, Math.max(0, amountMGA - freeMGA));
}

function validateGoalEventBalance(
  state: AccountAllocationState,
  goalId: string,
  amountMGA: number,
): void {
  if (!Number.isSafeInteger(amountMGA) || amountMGA <= 0) {
    throw new Error('Une affectation doit être un montant entier positif en ariary.');
  }
  if ((state.byGoal[goalId] ?? 0) < amountMGA) {
    throw new Error('Le montant à libérer dépasse la réserve affectée à cet objectif.');
  }
}

function localDateAtNoon(date: string): Date {
  return new Date(`${date}T12:00:00.000Z`);
}

function budgetToDomain(model: FinanceCycleBudgetModel): CycleBudget {
  return {
    id: model.id,
    cycleKey: asPayCycleKey(model.cycle_key),
    categoryId: model.category_id,
    allocatedMGA: asNonNegativeAmountMGA(model.allocated_mga),
  };
}

function applyTransaction(model: FinancialTransactionModel, input: NewFinancialTransaction): void {
  model.type = input.type;
  model.occurred_at = new Date(input.occurredAt);
  model.amount_mga = input.amountMGA;
  model.status = input.status;
  model.category_id = input.categoryId ?? null;
  model.description = input.description ?? null;
  model.account_id = 'accountId' in input ? input.accountId : null;
  model.source_account_id = input.type === 'transfer' ? input.sourceAccountId : null;
  model.destination_account_id = input.type === 'transfer' ? input.destinationAccountId : null;
  model.direction = input.type === 'adjustment' ? input.direction : null;
  model.justification = input.type === 'adjustment' ? input.justification : null;
}

async function ensureAccountsExist(input: NewFinancialTransaction): Promise<void> {
  const accountIds = input.type === 'transfer'
    ? [input.sourceAccountId, input.destinationAccountId]
    : [input.accountId];
  const collection = database.get<FinancialAccountModel>('financial_accounts');
  for (const id of accountIds) {
    try {
      await collection.find(id);
    } catch {
      throw new Error('Un compte de cette transaction n’existe pas.');
    }
  }
}

async function createAuditEvent(
  transactionId: string,
  eventType: string,
  reason: string | null,
  before: FinancialTransaction | null,
  after: FinancialTransaction | null,
): Promise<void> {
  const collection = database.get<FinancialAuditEventModel>('financial_audit_events');
  await collection.create(event => {
    event.transaction_id = transactionId;
    event.event_type = eventType;
    event.happened_at = new Date();
    event.reason = reason;
    event.before_json = before ? JSON.stringify(before) : null;
    event.after_json = after ? JSON.stringify(after) : null;
  });
}

export const FinanceLocalService = {
  async getAccounts(): Promise<FinancialAccount[]> {
    const models = await database.get<FinancialAccountModel>('financial_accounts').query().fetch();
    return models.map(accountToDomain);
  },

  async createAccount(input: Omit<FinancialAccount, 'id'>): Promise<FinancialAccount> {
    if (!input.name.trim()) {
      throw new Error('Le compte doit avoir un nom.');
    }
    if ((input.openingBalanceMGA === null) !== (input.openingAt === null)) {
      throw new Error('Le solde d’ouverture et sa date doivent être renseignés ensemble.');
    }
    if (input.openingBalanceMGA !== null && !Number.isSafeInteger(input.openingBalanceMGA)) {
      throw new Error('Le solde d’ouverture doit être un entier sûr en MGA.');
    }
    if (input.openingAt !== null && Number.isNaN(Date.parse(input.openingAt))) {
      throw new Error('La date du solde d’ouverture est invalide.');
    }
    const collection = database.get<FinancialAccountModel>('financial_accounts');
    let created!: FinancialAccountModel;
    await database.write(async () => {
      created = await collection.create(model => {
        model.name = input.name.trim();
        model.kind = input.kind;
        model.opening_balance_mga = input.openingBalanceMGA;
        model.opening_at = input.openingAt ? new Date(input.openingAt) : null;
        model.active = input.active;
      });
    });
    return accountToDomain(created);
  },

  async confirmAccountOpeningBalance(input: {
    accountId: string;
    openingBalanceMGA: number;
    openingAt: string;
  }): Promise<FinancialAccount> {
    const balance = asNonNegativeAmountMGA(input.openingBalanceMGA);
    const openingAt = asISODateTime(input.openingAt);
    let updated!: FinancialAccountModel;
    await database.write(async () => {
      const account = await database.get<FinancialAccountModel>('financial_accounts').find(input.accountId);
      if (account.opening_balance_mga !== null || account.opening_at !== null) {
        throw new Error('Le solde d’ouverture de ce compte est déjà renseigné.');
      }
      updated = await account.update(model => {
        model.opening_balance_mga = balance;
        model.opening_at = new Date(openingAt);
      });
    });
    return accountToDomain(updated);
  },

  async getTransactions(): Promise<FinancialTransaction[]> {
    const models = await database.get<FinancialTransactionModel>('financial_transactions').query().fetch();
    return models.map(transactionToDomain).sort(
      (left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt),
    );
  },

  async createTransaction(input: NewFinancialTransaction): Promise<FinancialTransaction> {
    assertFinancialTransaction({...input, id: 'pending-local-id'});
    if (input.status !== 'effective') {
      throw new Error('Une transaction créée doit être effective.');
    }
    const collection = database.get<FinancialTransactionModel>('financial_transactions');
    let created!: FinancialTransactionModel;
    await database.write(async () => {
      await ensureAccountsExist(input);
      created = await collection.create(model => applyTransaction(model, input));
      await createAuditEvent(created.id, 'created', null, null, transactionToDomain(created));
    });
    return transactionToDomain(created);
  },

  async createExpenseWithSavingsReleases(
    input: NewFinancialTransaction,
    releases: Array<{goalId: string; amountMGA: number}>,
  ): Promise<FinancialTransaction> {
    assertFinancialTransaction({...input, id: 'pending-local-id'});
    if (input.type !== 'expense' || input.status !== 'effective') {
      throw new Error('Les libérations de réserve ne peuvent accompagner qu’une dépense effective.');
    }
    const releaseByGoal = new Map<string, number>();
    for (const release of releases) {
      if (releaseByGoal.has(release.goalId)) {
        throw new Error('Chaque objectif ne peut apparaître qu’une fois dans les libérations.');
      }
      releaseByGoal.set(release.goalId, release.amountMGA);
    }
    const collection = database.get<FinancialTransactionModel>('financial_transactions');
    let created!: FinancialTransactionModel;
    await database.write(async () => {
      await ensureAccountsExist(input);
      const state = await readAccountAllocationState(input.accountId);
      const required = getRequiredReserveAmount(input.amountMGA, state.balanceMGA, state.totalAllocatedMGA);
      const requested = [...releaseByGoal.values()].reduce((sum, amount) => sum + amount, 0);
      if (requested !== required) {
        throw new Error(`Libère exactement ${required} Ar depuis les objectifs pour couvrir cette dépense.`);
      }
      const goalsCollection = database.get<FinanceSavingsGoalModel>('finance_savings_goals');
      for (const [goalId, amountMGA] of releaseByGoal) {
        validateGoalEventBalance(state, goalId, amountMGA);
        await goalsCollection.find(goalId);
      }
      created = await collection.create(model => applyTransaction(model, input));
      const now = asISODateTime(input.occurredAt);
      for (const [goalId, amountMGA] of releaseByGoal) {
        await createAllocationEvent({
          goalId,
          accountId: input.accountId,
          type: 'release',
          amountMGA: asPositiveAmountMGA(amountMGA),
          happenedAt: now,
          groupId: created.id,
          relatedTransactionId: created.id,
          reversalOfEventId: null,
          reason: 'Libération liée à une dépense effective.',
        });
      }
      await createAuditEvent(created.id, 'created-with-savings-release', null, null, transactionToDomain(created));
    });
    return transactionToDomain(created);
  },

  async createTransferWithSavingsReassignments(
    input: NewFinancialTransaction,
    reassignments: Array<{goalId: string; amountMGA: number}>,
  ): Promise<FinancialTransaction> {
    assertFinancialTransaction({...input, id: 'pending-local-id'});
    if (input.type !== 'transfer' || input.status !== 'effective') {
      throw new Error('Les réaffectations de réserve ne peuvent accompagner qu’un transfert effectif.');
    }
    const reassignmentByGoal = new Map<string, number>();
    for (const reassignment of reassignments) {
      if (reassignmentByGoal.has(reassignment.goalId)) {
        throw new Error('Chaque objectif ne peut apparaître qu’une fois dans les réaffectations.');
      }
      reassignmentByGoal.set(reassignment.goalId, reassignment.amountMGA);
    }
    const collection = database.get<FinancialTransactionModel>('financial_transactions');
    let created!: FinancialTransactionModel;
    await database.write(async () => {
      await ensureAccountsExist(input);
      const source = await readAccountAllocationState(input.sourceAccountId);
      const destination = await readAccountAllocationState(input.destinationAccountId);
      const required = getRequiredReserveAmount(input.amountMGA, source.balanceMGA, source.totalAllocatedMGA);
      const requested = [...reassignmentByGoal.values()].reduce((sum, amount) => sum + amount, 0);
      if (requested !== required) {
        throw new Error(`Réaffecte exactement ${required} Ar de réserves vers le compte destinataire.`);
      }
      if (required > 0 && destination.balanceMGA === null) {
        throw new Error('Le solde du compte destinataire doit être connu pour y conserver une réserve.');
      }
      if (destination.balanceMGA !== null && destination.totalAllocatedMGA > destination.balanceMGA) {
        throw new Error('Les réserves du compte destinataire doivent être régularisées avant ce transfert.');
      }
      const goalsCollection = database.get<FinanceSavingsGoalModel>('finance_savings_goals');
      for (const [goalId, amountMGA] of reassignmentByGoal) {
        validateGoalEventBalance(source, goalId, amountMGA);
        await goalsCollection.find(goalId);
      }
      if (destination.balanceMGA !== null && required > destination.balanceMGA + input.amountMGA - destination.totalAllocatedMGA) {
        throw new Error('Le compte destinataire ne peut pas couvrir cette réserve après le transfert.');
      }
      created = await collection.create(model => applyTransaction(model, input));
      const now = asISODateTime(input.occurredAt);
      for (const [goalId, amountMGA] of reassignmentByGoal) {
        await createAllocationEvent({
          goalId,
          accountId: input.sourceAccountId,
          type: 'reallocation-out',
          amountMGA: asPositiveAmountMGA(amountMGA),
          happenedAt: now,
          groupId: created.id,
          relatedTransactionId: created.id,
          reversalOfEventId: null,
          reason: 'Réaffectation accompagnant un transfert.',
        });
        await createAllocationEvent({
          goalId,
          accountId: input.destinationAccountId,
          type: 'reallocation-in',
          amountMGA: asPositiveAmountMGA(amountMGA),
          happenedAt: now,
          groupId: created.id,
          relatedTransactionId: created.id,
          reversalOfEventId: null,
          reason: 'Réaffectation accompagnant un transfert.',
        });
      }
      await createAuditEvent(created.id, 'transfer-with-savings-reassignment', null, null, transactionToDomain(created));
    });
    return transactionToDomain(created);
  },

  async replaceTransaction(
    id: string,
    replacement: NewFinancialTransaction,
    reason: string,
  ): Promise<FinancialTransaction> {
    assertFinancialTransaction({...replacement, id});
    if (replacement.status !== 'effective') {
      throw new Error('Une correction doit rester une transaction effective.');
    }
    if (!reason.trim()) {
      throw new Error('Une correction doit être justifiée.');
    }
    const collection = database.get<FinancialTransactionModel>('financial_transactions');
    let updated!: FinancialTransactionModel;
    await database.write(async () => {
      const model = await collection.find(id);
      const before = transactionToDomain(model);
      if (before.status === 'cancelled') {
        throw new Error('Une transaction annulée ne peut pas être modifiée.');
      }
      const linkedSavingsEvents = await database.get<FinanceSavingsAllocationEventModel>(
        'finance_savings_allocation_events',
      ).query(Q.where('related_transaction_id', id)).fetch();
      if (linkedSavingsEvents.some(event => event.event_type !== 'reversal')) {
        throw new Error('Cette opération utilise une réserve. Annule-la puis recrée-la avec les nouvelles affectations.');
      }
      await ensureAccountsExist(replacement);
      updated = await model.update(current => applyTransaction(current, replacement));
      await createAuditEvent(id, 'corrected', reason.trim(), before, transactionToDomain(updated));
    });
    return transactionToDomain(updated);
  },

  async cancelTransaction(id: string, reason: string): Promise<void> {
    if (!reason.trim()) {
      throw new Error('Une annulation doit être justifiée.');
    }
    const collection = database.get<FinancialTransactionModel>('financial_transactions');
    await database.write(async () => {
      const model = await collection.find(id);
      const before = transactionToDomain(model);
      if (before.status === 'cancelled') {
        return;
      }
      const linkedSavingsEvents = await database.get<FinanceSavingsAllocationEventModel>(
        'finance_savings_allocation_events',
      ).query(Q.where('related_transaction_id', id)).fetch();
      for (const event of linkedSavingsEvents) {
        if (event.event_type === 'reversal') {
          continue;
        }
        await createAllocationEvent({
          goalId: event.goal_id,
          accountId: event.account_id,
          type: 'reversal',
          amountMGA: asPositiveAmountMGA(event.amount_mga),
          happenedAt: asISODateTime(new Date()),
          groupId: event.group_id,
          relatedTransactionId: id,
          reversalOfEventId: event.id,
          reason: 'Restauration automatique de la réserve après annulation de l’opération.',
        });
      }
      const updated = await model.update(current => {
        current.status = 'cancelled';
      });
      await createAuditEvent(id, 'cancelled', reason.trim(), before, transactionToDomain(updated));
    });
  },

  async getPlannedTransactions(): Promise<PlannedFinancialTransaction[]> {
    const models = await database.get<FinancialPlannedTransactionModel>(
      'financial_planned_transactions',
    ).query().fetch();
    return models.map(plannedToDomain).sort(
      (left, right) => Date.parse(left.dueAt) - Date.parse(right.dueAt),
    );
  },

  async createPlannedTransaction(
    input: Omit<PlannedFinancialTransaction, 'id' | 'status' | 'matchedTransactionId'>,
  ): Promise<PlannedFinancialTransaction> {
    if (!Number.isSafeInteger(input.amountMGA) || input.amountMGA <= 0) {
      throw new Error('Un montant planifié doit être un entier positif sûr.');
    }
    const dueAt = asISODateTime(input.dueAt);
    const collection = database.get<FinancialPlannedTransactionModel>(
      'financial_planned_transactions',
    );
    let created!: FinancialPlannedTransactionModel;
    await database.write(async () => {
      created = await collection.create(model => {
        model.due_at = new Date(dueAt);
        model.amount_mga = input.amountMGA;
        model.type = input.type;
        model.account_id = input.accountId;
        model.category_id = input.categoryId;
        model.description = input.description;
        model.status = 'planned';
        model.matched_transaction_id = null;
        model.recurring_rule_id = null;
        model.occurrence_key = null;
      });
    });
    return plannedToDomain(created);
  },

  async markPlannedAsPaid(
    id: string,
    occurredAt: string,
    reserveReleases: Array<{goalId: string; amountMGA: number}> = [],
  ): Promise<FinancialTransaction> {
    const plannedCollection = database.get<FinancialPlannedTransactionModel>(
      'financial_planned_transactions',
    );
    const transactionCollection = database.get<FinancialTransactionModel>('financial_transactions');
    const paidAt = asISODateTime(occurredAt);
    let result!: FinancialTransaction;

    await database.write(async () => {
      const planned = await plannedCollection.find(id);
      if (planned.status === 'paid' && planned.matched_transaction_id) {
        result = transactionToDomain(await transactionCollection.find(planned.matched_transaction_id));
        return;
      }
      if (planned.status !== 'planned') {
        throw new Error('Seule une opération planifiée peut être marquée payée.');
      }
      if (!planned.account_id) {
        throw new Error('Choisis le compte de l’opération avant de la marquer payée.');
      }
      const plannedAccountId = planned.account_id;

      const input: NewFinancialTransaction = {
        type: planned.type as 'income' | 'expense',
        accountId: plannedAccountId,
        amountMGA: asPositiveAmountMGA(planned.amount_mga),
        occurredAt: paidAt,
        status: 'effective',
        categoryId: planned.category_id,
        description: planned.description,
      };
      assertFinancialTransaction(input);
      await ensureAccountsExist(input);
      if (input.type !== 'expense' && reserveReleases.length) {
        throw new Error('Une libération de réserve ne peut accompagner qu’une dépense.');
      }
      let releaseByGoal = new Map<string, number>();
      if (input.type === 'expense') {
        for (const release of reserveReleases) {
          if (releaseByGoal.has(release.goalId)) {
            throw new Error('Chaque objectif ne peut apparaître qu’une fois dans les libérations.');
          }
          releaseByGoal.set(release.goalId, release.amountMGA);
        }
        const state = await readAccountAllocationState(plannedAccountId);
        const required = getRequiredReserveAmount(input.amountMGA, state.balanceMGA, state.totalAllocatedMGA);
        const requested = [...releaseByGoal.values()].reduce((sum, amount) => sum + amount, 0);
        if (requested !== required) {
          throw new Error(`Libère exactement ${required} Ar depuis les objectifs pour couvrir ce paiement.`);
        }
        const goalsCollection = database.get<FinanceSavingsGoalModel>('finance_savings_goals');
        for (const [goalId, amountMGA] of releaseByGoal) {
          validateGoalEventBalance(state, goalId, amountMGA);
          await goalsCollection.find(goalId);
        }
      }
      const created = await transactionCollection.create(model => applyTransaction(model, input));
      const after = transactionToDomain(created);
      for (const [goalId, amountMGA] of releaseByGoal) {
        await createAllocationEvent({
          goalId,
          accountId: plannedAccountId,
          type: 'release',
          amountMGA: asPositiveAmountMGA(amountMGA),
          happenedAt: paidAt,
          groupId: created.id,
          relatedTransactionId: created.id,
          reversalOfEventId: null,
          reason: 'Libération liée au paiement d’une opération planifiée.',
        });
      }
      await planned.update(current => {
        current.status = 'paid';
        current.matched_transaction_id = created.id;
      });
      await createAuditEvent(created.id, 'planned-payment', null, null, after);
      result = after;
    });
    return result;
  },

  async cancelPlannedTransaction(id: string): Promise<void> {
    const collection = database.get<FinancialPlannedTransactionModel>(
      'financial_planned_transactions',
    );
    await database.write(async () => {
      const planned = await collection.find(id);
      if (planned.status === 'paid') {
        throw new Error('Une opération déjà payée ne peut pas être annulée comme prévue.');
      }
      if (planned.status === 'planned') {
        await planned.update(model => {
          model.status = 'cancelled';
        });
      }
    });
  },

  async getSavingsGoals(): Promise<SavingsGoal[]> {
    const models = await database.get<FinanceSavingsGoalModel>('finance_savings_goals').query().fetch();
    return models.map(savingsGoalToDomain);
  },

  async getPlannedSavingsAllocations(): Promise<PlannedSavingsAllocation[]> {
    const models = await database.get<FinancePlannedSavingsAllocationModel>(
      'finance_planned_savings_allocations',
    ).query().fetch();
    return models.map(plannedSavingsAllocationToDomain).sort((left, right) => left.dueOn.localeCompare(right.dueOn));
  },

  async createPlannedSavingsAllocation(input: {
    goalId: string;
    accountId: string;
    amountMGA: number;
    dueOn: string;
    reason: string;
  }): Promise<PlannedSavingsAllocation> {
    const amountMGA = asPositiveAmountMGA(input.amountMGA);
    const dueOn = asLocalDate(input.dueOn);
    if (!input.reason.trim()) {
      throw new Error('Indique le motif de cette affectation prévue.');
    }
    let created!: FinancePlannedSavingsAllocationModel;
    await database.write(async () => {
      const goal = await database.get<FinanceSavingsGoalModel>('finance_savings_goals').find(input.goalId);
      const account = await database.get<FinancialAccountModel>('financial_accounts').find(input.accountId);
      if (!goal.active || !account.active) {
        throw new Error('Choisis un objectif et un compte actifs pour cette affectation prévue.');
      }
      created = await database.get<FinancePlannedSavingsAllocationModel>(
        'finance_planned_savings_allocations',
      ).create(model => {
        model.goal_id = input.goalId;
        model.account_id = input.accountId;
        model.amount_mga = amountMGA;
        model.due_on = localDateAtNoon(dueOn);
        model.status = 'planned';
        model.reason = input.reason.trim();
        model.applied_event_id = null;
      });
    });
    return plannedSavingsAllocationToDomain(created);
  },

  async applyPlannedSavingsAllocation(id: string, appliedAt?: string): Promise<SavingsAllocationEvent> {
    const appliedHappenedAt = asISODateTime(appliedAt ?? new Date());
    let result!: SavingsAllocationEvent;
    await database.write(async () => {
      const planned = await database.get<FinancePlannedSavingsAllocationModel>(
        'finance_planned_savings_allocations',
      ).find(id);
      if (planned.status === 'applied' && planned.applied_event_id) {
        const event = await database.get<FinanceSavingsAllocationEventModel>(
          'finance_savings_allocation_events',
        ).find(planned.applied_event_id);
        result = allocationEventToDomain(event);
        return;
      }
      if (planned.status !== 'planned') {
        throw new Error('Seule une affectation prévue peut être confirmée.');
      }
      const goal = await database.get<FinanceSavingsGoalModel>('finance_savings_goals').find(planned.goal_id);
      if (!goal.active) {
        throw new Error('Réactive l’objectif avant de confirmer cette affectation.');
      }
      const state = await readAccountAllocationState(planned.account_id);
      if (!state.account.active || state.balanceMGA === null) {
        throw new Error('Le compte doit être actif et son solde connu pour confirmer cette affectation.');
      }
      if (state.totalAllocatedMGA < 0 || state.totalAllocatedMGA > state.balanceMGA) {
        throw new Error('Les affectations du compte doivent être régularisées avant confirmation.');
      }
      if (planned.amount_mga > state.balanceMGA - state.totalAllocatedMGA) {
        throw new Error('Le montant libre du compte ne couvre pas cette affectation prévue.');
      }
      const event = await createAllocationEvent({
        goalId: planned.goal_id,
        accountId: planned.account_id,
        type: 'contribution',
        amountMGA: asPositiveAmountMGA(planned.amount_mga),
        happenedAt: appliedHappenedAt,
        groupId: planned.id,
        relatedTransactionId: null,
        reversalOfEventId: null,
        reason: planned.reason,
      });
      await planned.update(model => {
        model.status = 'applied';
        model.applied_event_id = event.id;
      });
      result = allocationEventToDomain(event);
    });
    return result;
  },

  async cancelPlannedSavingsAllocation(id: string): Promise<void> {
    await database.write(async () => {
      const planned = await database.get<FinancePlannedSavingsAllocationModel>(
        'finance_planned_savings_allocations',
      ).find(id);
      if (planned.status === 'cancelled') {
        return;
      }
      if (planned.status !== 'planned') {
        throw new Error('Une affectation déjà confirmée ne peut pas être annulée comme prévue.');
      }
      await planned.update(model => {
        model.status = 'cancelled';
      });
    });
  },

  async createSavingsGoal(input: Omit<SavingsGoal, 'id' | 'active'>): Promise<SavingsGoal> {
    if (!input.name.trim()) {
      throw new Error('L’objectif doit avoir un nom.');
    }
    if (input.targetMGA !== null && (!Number.isSafeInteger(input.targetMGA) || input.targetMGA <= 0)) {
      throw new Error('La cible doit être un montant entier positif ou rester non renseignée.');
    }
    if (input.targetDate !== null) {
      asLocalDate(input.targetDate);
    }
    const collection = database.get<FinanceSavingsGoalModel>('finance_savings_goals');
    let created!: FinanceSavingsGoalModel;
    await database.write(async () => {
      created = await collection.create(model => {
        model.name = input.name.trim();
        model.kind = input.kind;
        model.target_mga = input.targetMGA;
        model.target_date = input.targetDate ? localDateAtNoon(input.targetDate) : null;
        model.active = true;
      });
    });
    return savingsGoalToDomain(created);
  },

  async setSavingsGoalActive(id: string, active: boolean): Promise<void> {
    const collection = database.get<FinanceSavingsGoalModel>('finance_savings_goals');
    await database.write(async () => {
      const goal = await collection.find(id);
      if (!active) {
        const events = (await database.get<FinanceSavingsAllocationEventModel>(
          'finance_savings_allocation_events',
        ).query(Q.where('goal_id', id)).fetch()).map(allocationEventToDomain);
        const allocated = calculateSavingsBalances(events).byGoal[id] ?? 0;
        if (allocated > 0) {
          throw new Error('Libère ou réaffecte les fonds de cet objectif avant de l’archiver.');
        }
        const pendingAllocations = await database.get<FinancePlannedSavingsAllocationModel>(
          'finance_planned_savings_allocations',
        ).query(Q.where('goal_id', id), Q.where('status', 'planned')).fetch();
        if (pendingAllocations.length > 0) {
          throw new Error('Annule ou confirme les affectations prévues avant d’archiver cet objectif.');
        }
      }
      await goal.update(model => {
        model.active = active;
      });
    });
  },

  async getSavingsAllocationEvents(): Promise<SavingsAllocationEvent[]> {
    const models = await database.get<FinanceSavingsAllocationEventModel>(
      'finance_savings_allocation_events',
    ).query().fetch();
    return models.map(allocationEventToDomain).sort(
      (left, right) => Date.parse(left.happenedAt) - Date.parse(right.happenedAt),
    );
  },

  async getSavingsOverview() {
    const [accountModels, transactionModels, goalModels, eventModels] = await Promise.all([
      database.get<FinancialAccountModel>('financial_accounts').query().fetch(),
      database.get<FinancialTransactionModel>('financial_transactions').query().fetch(),
      database.get<FinanceSavingsGoalModel>('finance_savings_goals').query().fetch(),
      database.get<FinanceSavingsAllocationEventModel>('finance_savings_allocation_events').query().fetch(),
    ]);
    const accounts = accountModels.map(accountToDomain);
    const transactions = transactionModels.map(transactionToDomain);
    const goals = goalModels.map(savingsGoalToDomain);
    const events = eventModels.map(allocationEventToDomain);
    return calculateSavingsOverview(accounts, transactions, goals, events);
  },

  async createSavingsAllocation(
    input: {goalId: string; accountId: string; amountMGA: number; type: 'opening' | 'contribution'; reason: string},
  ): Promise<SavingsAllocationEvent> {
    const amountMGA = asPositiveAmountMGA(input.amountMGA);
    if (!input.reason.trim()) {
      throw new Error('Indique l’origine ou le motif de cette affectation.');
    }
    let created!: FinanceSavingsAllocationEventModel;
    await database.write(async () => {
      const goal = await database.get<FinanceSavingsGoalModel>('finance_savings_goals').find(input.goalId);
      if (!goal.active) {
        throw new Error('Réactive l’objectif avant d’y affecter de nouveaux fonds.');
      }
      const state = await readAccountAllocationState(input.accountId);
      if (!state.account.active) {
        throw new Error('Choisis un compte actif pour adosser cette affectation.');
      }
      if (state.balanceMGA === null) {
        throw new Error('Le solde du compte doit être connu avant d’y affecter une réserve.');
      }
      if (state.totalAllocatedMGA > state.balanceMGA) {
        throw new Error('Les affectations actuelles dépassent le solde du compte et doivent être régularisées.');
      }
      if (state.totalAllocatedMGA < 0) {
        throw new Error('Le registre des affectations de ce compte doit être régularisé.');
      }
      if (amountMGA > state.balanceMGA - state.totalAllocatedMGA) {
        throw new Error('Le compte ne dispose pas d’assez de montant libre pour cette affectation.');
      }
      created = await createAllocationEvent({
        goalId: input.goalId,
        accountId: input.accountId,
        type: input.type,
        amountMGA,
        happenedAt: asISODateTime(new Date()),
        groupId: null,
        relatedTransactionId: null,
        reversalOfEventId: null,
        reason: input.reason.trim(),
      });
    });
    return allocationEventToDomain(created);
  },

  async releaseSavingsAllocation(input: {
    goalId: string;
    accountId: string;
    amountMGA: number;
    reason: string;
  }): Promise<SavingsAllocationEvent> {
    const amountMGA = asPositiveAmountMGA(input.amountMGA);
    if (!input.reason.trim()) {
      throw new Error('Indique pourquoi les fonds sont libérés.');
    }
    let created!: FinanceSavingsAllocationEventModel;
    await database.write(async () => {
      const state = await readAccountAllocationState(input.accountId);
      validateGoalEventBalance(state, input.goalId, amountMGA);
      created = await createAllocationEvent({
        goalId: input.goalId,
        accountId: input.accountId,
        type: 'release',
        amountMGA,
        happenedAt: asISODateTime(new Date()),
        groupId: null,
        relatedTransactionId: null,
        reversalOfEventId: null,
        reason: input.reason.trim(),
      });
    });
    return allocationEventToDomain(created);
  },

  async reallocateSavings(input: {
    fromGoalId: string;
    fromAccountId: string;
    toGoalId: string;
    toAccountId: string;
    amountMGA: number;
    reason: string;
  }): Promise<void> {
    const amountMGA = asPositiveAmountMGA(input.amountMGA);
    if (!input.reason.trim()) {
      throw new Error('Indique pourquoi les fonds sont réaffectés.');
    }
    if (input.fromGoalId === input.toGoalId && input.fromAccountId === input.toAccountId) {
      throw new Error('Choisis un objectif ou un compte de destination différent.');
    }
    await database.write(async () => {
      const source = await readAccountAllocationState(input.fromAccountId);
      const destination = await readAccountAllocationState(input.toAccountId);
      validateGoalEventBalance(source, input.fromGoalId, amountMGA);
      const destinationGoal = await database.get<FinanceSavingsGoalModel>('finance_savings_goals').find(input.toGoalId);
      if (!destinationGoal.active) {
        throw new Error('L’objectif de destination doit être actif.');
      }
      if (!destination.account.active || destination.balanceMGA === null) {
        throw new Error('Le compte destinataire doit être actif et avoir un solde connu.');
      }
      if (input.toAccountId !== input.fromAccountId && amountMGA > destination.balanceMGA - destination.totalAllocatedMGA) {
        throw new Error('Le compte destinataire ne dispose pas d’assez de montant libre.');
      }
      const outgoing = await createAllocationEvent({
        goalId: input.fromGoalId,
        accountId: input.fromAccountId,
        type: 'reallocation-out',
        amountMGA,
        happenedAt: asISODateTime(new Date()),
        groupId: null,
        relatedTransactionId: null,
        reversalOfEventId: null,
        reason: input.reason.trim(),
      });
      await outgoing.update(model => {
        model.group_id = outgoing.id;
      });
      await createAllocationEvent({
        goalId: input.toGoalId,
        accountId: input.toAccountId,
        type: 'reallocation-in',
        amountMGA,
        happenedAt: asISODateTime(new Date()),
        groupId: outgoing.id,
        relatedTransactionId: null,
        reversalOfEventId: null,
        reason: input.reason.trim(),
      });
    });
  },

  async getRecurringRules(): Promise<FinanceRecurringRule[]> {
    const models = await database.get<FinanceRecurringRuleModel>('finance_recurring_rules').query().fetch();
    return models.map(recurringRuleToDomain).sort((left, right) => left.nextDueOn.localeCompare(right.nextDueOn));
  },

  async createRecurringRule(input: Omit<FinanceRecurringRule, 'id' | 'active' | 'anchorDay'>): Promise<FinanceRecurringRule> {
    if (!input.name.trim()) {
      throw new Error('La charge récurrente doit avoir un nom.');
    }
    if (!Number.isSafeInteger(input.intervalCount) || input.intervalCount < 1) {
      throw new Error('La fréquence doit avancer d’au moins une période.');
    }
    if (input.cadence !== 'weekly' && input.cadence !== 'monthly') {
      throw new Error('Fréquence récurrente inconnue.');
    }
    if (input.amountMGA !== null && (!Number.isSafeInteger(input.amountMGA) || input.amountMGA <= 0)) {
      throw new Error('Le montant fixe doit être un entier positif en ariary.');
    }
    const nextDueOn = asLocalDate(input.nextDueOn);
    const [, , day] = nextDueOn.split('-').map(Number);
    let created!: FinanceRecurringRuleModel;
    await database.write(async () => {
      const account = await database.get<FinancialAccountModel>('financial_accounts').find(input.accountId);
      if (!account.active) {
        throw new Error('Choisis un compte actif pour la charge récurrente.');
      }
      created = await database.get<FinanceRecurringRuleModel>('finance_recurring_rules').create(model => {
        model.name = input.name.trim();
        model.amount_mga = input.amountMGA;
        model.cadence = input.cadence;
        model.interval_count = input.intervalCount;
        model.anchor_day = input.cadence === 'monthly' ? day : null;
        model.next_due_on = nextDueOn;
        model.account_id = input.accountId;
        model.category_id = input.categoryId;
        model.description = input.description.trim();
        model.active = true;
      });
    });
    return recurringRuleToDomain(created);
  },

  async setRecurringRuleActive(id: string, active: boolean): Promise<void> {
    await database.write(async () => {
      const rule = await database.get<FinanceRecurringRuleModel>('finance_recurring_rules').find(id);
      await rule.update(model => {
        model.active = active;
      });
    });
  },

  async skipRecurringOccurrence(id: string): Promise<void> {
    await database.write(async () => {
      const planned = await database.get<FinancialPlannedTransactionModel>(
        'financial_planned_transactions',
      ).find(id);
      if (planned.status !== 'planned' || !planned.recurring_rule_id) {
        throw new Error('Seule une échéance récurrente prévue peut être ignorée.');
      }
      await planned.update(model => {
        model.status = 'skipped';
      });
    });
  },

  async reconcileAccount(input: {
    accountId: string;
    observedBalanceMGA: number;
    reason: string;
    observedAt?: string;
  }): Promise<FinancialTransaction | null> {
    if (!Number.isSafeInteger(input.observedBalanceMGA)) {
      throw new Error('Le solde observé doit être un entier MGA sûr.');
    }
    if (!input.reason.trim()) {
      throw new Error('Indique pourquoi le solde est rapproché.');
    }
    const observedAt = asISODateTime(input.observedAt ?? new Date());
    let result: FinancialTransaction | null = null;
    await database.write(async () => {
      const [accountModels, transactionModels] = await Promise.all([
        database.get<FinancialAccountModel>('financial_accounts').query().fetch(),
        database.get<FinancialTransactionModel>('financial_transactions').query().fetch(),
      ]);
      const accounts = accountModels.map(accountToDomain);
      const transactions = transactionModels.map(transactionToDomain);
      const account = accounts.find(item => item.id === input.accountId);
      if (!account) {
        throw new Error('Compte de rapprochement introuvable.');
      }
      const balance = calculateAccountBalance(account, transactions);
      if (balance.status === 'unknown') {
        throw new Error('Renseigne un solde d’ouverture daté avant le rapprochement.');
      }
      const difference = input.observedBalanceMGA - balance.amountMGA;
      if (difference === 0) {
        return;
      }
      const adjustment: NewFinancialTransaction = {
        type: 'adjustment',
        accountId: input.accountId,
        direction: difference > 0 ? 'increase' : 'decrease',
        amountMGA: asPositiveAmountMGA(Math.abs(difference)),
        occurredAt: observedAt,
        status: 'effective',
        justification: input.reason.trim(),
      };
      assertFinancialTransaction(adjustment);
      const created = await database.get<FinancialTransactionModel>('financial_transactions').create(
        model => applyTransaction(model, adjustment),
      );
      result = transactionToDomain(created);
      await createAuditEvent(created.id, 'reconciled', input.reason.trim(), null, result);
    });
    return result;
  },

  async createNextRecurringOccurrence(id: string, amountOverrideMGA?: number): Promise<PlannedFinancialTransaction> {
    let created!: FinancialPlannedTransactionModel;
    await database.write(async () => {
      const rule = await database.get<FinanceRecurringRuleModel>('finance_recurring_rules').find(id);
      if (!rule.active) {
        throw new Error('Cette charge récurrente est en pause.');
      }
      const amount = amountOverrideMGA ?? rule.amount_mga;
      if (amount === null || !Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error('Saisis un montant entier positif pour cette échéance.');
      }
      const plannedCollection = database.get<FinancialPlannedTransactionModel>('financial_planned_transactions');
      const existing = await plannedCollection.query(
        Q.where('recurring_rule_id', rule.id),
        Q.where('occurrence_key', rule.next_due_on),
      ).fetch();
      if (existing[0]) {
        created = existing[0];
      } else {
        created = await plannedCollection.create(model => {
          model.due_at = new Date(recurringDateToInstant(rule.next_due_on as FinanceRecurringRule['nextDueOn']));
          model.amount_mga = amount;
          model.type = 'expense';
          model.account_id = rule.account_id;
          model.category_id = rule.category_id;
          model.description = rule.description || rule.name;
          model.status = 'planned';
          model.matched_transaction_id = null;
          model.recurring_rule_id = rule.id;
          model.occurrence_key = rule.next_due_on;
        });
      }
      const nextDueOn = advanceRecurringDate(
        rule.next_due_on as FinanceRecurringRule['nextDueOn'],
        rule.cadence as RecurringCadence,
        rule.interval_count,
        rule.anchor_day,
      );
      await rule.update(model => {
        model.next_due_on = nextDueOn;
      });
    });
    return plannedToDomain(created);
  },

  async generateRecurringOccurrences(untilDate: string): Promise<number> {
    const validUntilDate = asLocalDate(untilDate);
    let createdCount = 0;
    await database.write(async () => {
      const rules = await database.get<FinanceRecurringRuleModel>('finance_recurring_rules').query(
        Q.where('active', true),
      ).fetch();
      const plannedCollection = database.get<FinancialPlannedTransactionModel>('financial_planned_transactions');
      for (const rule of rules) {
        if (rule.amount_mga === null) {
          continue;
        }
        let nextDueOn = rule.next_due_on as FinanceRecurringRule['nextDueOn'];
        let iterations = 0;
        while (nextDueOn <= validUntilDate && iterations < 120) {
          const occurrenceKey = nextDueOn;
          const existing = await plannedCollection.query(
            Q.where('recurring_rule_id', rule.id),
            Q.where('occurrence_key', occurrenceKey),
          ).fetch();
          if (!existing[0]) {
            await plannedCollection.create(model => {
              model.due_at = new Date(recurringDateToInstant(nextDueOn));
              model.amount_mga = rule.amount_mga!;
              model.type = 'expense';
              model.account_id = rule.account_id;
              model.category_id = rule.category_id;
              model.description = rule.description || rule.name;
              model.status = 'planned';
              model.matched_transaction_id = null;
              model.recurring_rule_id = rule.id;
              model.occurrence_key = occurrenceKey;
            });
            createdCount += 1;
          }
          nextDueOn = advanceRecurringDate(
            nextDueOn,
            rule.cadence as RecurringCadence,
            rule.interval_count,
            rule.anchor_day,
          );
          iterations += 1;
        }
        if (iterations > 0) {
          await rule.update(model => {
            model.next_due_on = nextDueOn;
          });
        }
      }
    });
    return createdCount;
  },

  async getCycleBudgets(): Promise<CycleBudget[]> {
    const models = await database.get<FinanceCycleBudgetModel>('finance_cycle_budgets').query().fetch();
    return models.map(budgetToDomain);
  },

  async saveCycleBudget(input: Omit<CycleBudget, 'id'>, editingId?: string): Promise<CycleBudget> {
    const cycleKey = asPayCycleKey(input.cycleKey);
    if (!input.categoryId.trim()) {
      throw new Error('L’enveloppe doit avoir une catégorie.');
    }
    const amount = asNonNegativeAmountMGA(input.allocatedMGA);
    const collection = database.get<FinanceCycleBudgetModel>('finance_cycle_budgets');
    let saved!: FinanceCycleBudgetModel;
    await database.write(async () => {
      const cycleBudgets = await collection.query(Q.where('cycle_key', cycleKey)).fetch();
      const duplicate = cycleBudgets.find(model =>
        model.id !== editingId && sameCategory(model.category_id, input.categoryId));
      if (duplicate) {
        throw new Error('Une enveloppe existe déjà pour cette catégorie dans ce cycle.');
      }
      if (editingId) {
        const editing = cycleBudgets.find(model => model.id === editingId);
        if (!editing) {
          throw new Error('Cette enveloppe ne fait pas partie du cycle sélectionné.');
        }
        saved = await editing.update(model => {
          model.category_id = input.categoryId;
          model.allocated_mga = amount;
        });
      } else {
        saved = await collection.create(model => {
          model.cycle_key = cycleKey;
          model.category_id = input.categoryId;
          model.allocated_mga = amount;
        });
      }
    });
    return budgetToDomain(saved);
  },

  /** Copie les enveloppes d’un cycle vers un autre, sans toucher aux catégories déjà présentes. */
  async copyCycleBudgets(fromKey: PayCycleKey, toKey: PayCycleKey): Promise<number> {
    const source = asPayCycleKey(fromKey);
    const target = asPayCycleKey(toKey);
    const collection = database.get<FinanceCycleBudgetModel>('finance_cycle_budgets');
    let copied = 0;
    await database.write(async () => {
      const [sourceBudgets, targetBudgets] = await Promise.all([
        collection.query(Q.where('cycle_key', source)).fetch(),
        collection.query(Q.where('cycle_key', target)).fetch(),
      ]);
      const missing = sourceBudgets.filter(model =>
        !targetBudgets.some(existing => sameCategory(existing.category_id, model.category_id)));
      await database.batch(...missing.map(model => collection.prepareCreate(created => {
        created.cycle_key = target;
        created.category_id = model.category_id;
        created.allocated_mga = model.allocated_mga;
      })));
      copied = missing.length;
    });
    return copied;
  },

  async deleteCycleBudget(id: string): Promise<void> {
    await database.write(async () => {
      const model = await database.get<FinanceCycleBudgetModel>('finance_cycle_budgets').find(id);
      await model.destroyPermanently();
    });
  },

  async getSettings(): Promise<FinanceSettings> {
    const matches = await database.get<FinanceSettingsModel>('finance_settings').query(
      Q.where('singleton_key', 'default'),
    ).fetch();
    if (!matches[0]) {
      return {...DEFAULT_SETTINGS};
    }
    return {
      payDay: matches[0].pay_day,
      timeZone: matches[0].time_zone,
      expectedSalaryMGA: matches[0].salary_amount_mga,
      salaryAccountId: matches[0].salary_account_id,
      essentialMonthlyMGA: matches[0].essential_monthly_mga,
    };
  },

  async saveSettings(settings: FinanceSettings): Promise<FinanceSettings> {
    if (!Number.isInteger(settings.payDay) || settings.payDay < 1 || settings.payDay > 31) {
      throw new Error('Le jour de paie doit être compris entre 1 et 31.');
    }
    if (
      settings.expectedSalaryMGA !== null &&
      (!Number.isSafeInteger(settings.expectedSalaryMGA) || settings.expectedSalaryMGA < 0)
    ) {
      throw new Error('Le salaire attendu doit être un entier MGA positif ou nul.');
    }
    if (
      settings.essentialMonthlyMGA !== null &&
      (!Number.isSafeInteger(settings.essentialMonthlyMGA) || settings.essentialMonthlyMGA <= 0)
    ) {
      throw new Error('Le budget essentiel mensuel doit être un entier MGA positif ou nul.');
    }
    const formatter = new Intl.DateTimeFormat('en', {timeZone: settings.timeZone});
    formatter.format(0);
    const collection = database.get<FinanceSettingsModel>('finance_settings');
    let saved!: FinanceSettingsModel;
    await database.write(async () => {
      const matches = await collection.query(Q.where('singleton_key', 'default')).fetch();
      if (matches[0]) {
        saved = await matches[0].update(model => {
          model.pay_day = settings.payDay;
          model.time_zone = settings.timeZone;
          model.salary_amount_mga = settings.expectedSalaryMGA;
          model.salary_account_id = settings.salaryAccountId;
          model.essential_monthly_mga = settings.essentialMonthlyMGA;
        });
      } else {
        saved = await collection.create(model => {
          model.singleton_key = 'default';
          model.pay_day = settings.payDay;
          model.time_zone = settings.timeZone;
          model.salary_amount_mga = settings.expectedSalaryMGA;
          model.salary_account_id = settings.salaryAccountId;
          model.essential_monthly_mga = settings.essentialMonthlyMGA;
        });
      }
    });
    return {
      payDay: saved.pay_day,
      timeZone: saved.time_zone,
      expectedSalaryMGA: saved.salary_amount_mga,
      salaryAccountId: saved.salary_account_id,
      essentialMonthlyMGA: saved.essential_monthly_mga,
    };
  },
};
