import {addMoneyMGA, asMoneyMGA} from './money';
import {calculateAccountBalance, calculateTotalBalance} from './calculations';
import {containsInstant} from './periods';
import type {MoneyMGA} from './money';
import type {
  BalanceResult,
  FinancialAccount,
  FinancialTransaction,
  SavingsAllocationEvent,
  SavingsGoal,
  TimeRange,
} from './types';

export type SavingsBalances = {
  byGoal: Record<string, MoneyMGA>;
  byAccount: Record<string, MoneyMGA>;
  byGoalAccount: Record<string, MoneyMGA>;
};

function goalAccountKey(goalId: string, accountId: string): string {
  return JSON.stringify([goalId, accountId]);
}

function signedAllocationAmount(
  event: SavingsAllocationEvent,
  eventsById: ReadonlyMap<string, SavingsAllocationEvent>,
  visited: ReadonlySet<string> = new Set(),
): number {
  switch (event.type) {
    case 'opening':
    case 'contribution':
    case 'reallocation-in':
      return event.amountMGA;
    case 'release':
    case 'reallocation-out':
      return -event.amountMGA;
    case 'reversal': {
      if (!event.reversalOfEventId || visited.has(event.reversalOfEventId)) {
        throw new Error('Événement de restauration Finance invalide.');
      }
      const original = eventsById.get(event.reversalOfEventId);
      if (!original) {
        throw new Error('Événement d’affectation restauré introuvable.');
      }
      const nextVisited = new Set(visited);
      nextVisited.add(event.reversalOfEventId);
      return -signedAllocationAmount(original, eventsById, nextVisited);
    }
    default:
      throw new Error('Type d’événement d’affectation Finance inconnu.');
  }
}

export function calculateSavingsBalances(
  events: readonly SavingsAllocationEvent[],
): SavingsBalances {
  const eventsById = new Map(events.map(event => [event.id, event]));
  const result: SavingsBalances = {byGoal: {}, byAccount: {}, byGoalAccount: {}};

  for (const event of events) {
    const delta = asMoneyMGA(signedAllocationAmount(event, eventsById));
    const pairKey = goalAccountKey(event.goalId, event.accountId);
    result.byGoal[event.goalId] = addMoneyMGA(result.byGoal[event.goalId] ?? asMoneyMGA(0), delta);
    result.byAccount[event.accountId] = addMoneyMGA(result.byAccount[event.accountId] ?? asMoneyMGA(0), delta);
    result.byGoalAccount[pairKey] = addMoneyMGA(result.byGoalAccount[pairKey] ?? asMoneyMGA(0), delta);
  }
  return result;
}

export type AccountSavingsSummary = {
  accountId: string;
  balance: BalanceResult;
  allocatedMGA: MoneyMGA;
  freeMGA: MoneyMGA | null;
  covered: boolean;
};

export type GoalSavingsSummary = {
  goal: SavingsGoal;
  allocatedMGA: MoneyMGA;
  fundedMGA: MoneyMGA | null;
  progressPercent: number | null;
};

export type SavingsOverview = {
  totalBalance: BalanceResult;
  totalAllocatedMGA: MoneyMGA;
  totalFreeMGA: MoneyMGA | null;
  accounts: AccountSavingsSummary[];
  goals: GoalSavingsSummary[];
};

export function calculateSavingsOverview(
  accounts: readonly FinancialAccount[],
  transactions: readonly FinancialTransaction[],
  goals: readonly SavingsGoal[],
  events: readonly SavingsAllocationEvent[],
): SavingsOverview {
  const balances = calculateSavingsBalances(events);
  const accountSummaries = accounts.map(account => {
    const balance = calculateAccountBalance(account, transactions);
    const allocatedMGA = balances.byAccount[account.id] ?? asMoneyMGA(0);
    const covered = balance.status === 'known' && allocatedMGA >= 0 && allocatedMGA <= balance.amountMGA;
    return {
      accountId: account.id,
      balance,
      allocatedMGA,
      freeMGA: covered && balance.status === 'known'
        ? asMoneyMGA(balance.amountMGA - allocatedMGA)
        : null,
      covered,
    };
  });
  const totalAllocatedMGA = accounts.reduce(
    (total, account) => addMoneyMGA(total, balances.byAccount[account.id] ?? asMoneyMGA(0)),
    asMoneyMGA(0),
  );
  const allAccountsCovered = accountSummaries.every(summary => summary.covered);
  const totalBalance = calculateTotalBalance(accounts, transactions);
  const totalFreeMGA = totalBalance.status === 'known' && allAccountsCovered
    ? asMoneyMGA(totalBalance.amountMGA - totalAllocatedMGA)
    : null;

  const goalSummaries = goals.map(goal => {
    const allocatedMGA = balances.byGoal[goal.id] ?? asMoneyMGA(0);
    const goalAccounts = accountSummaries.filter(summary =>
      (balances.byGoalAccount[goalAccountKey(goal.id, summary.accountId)] ?? 0) > 0,
    );
    const hasNegativeAccountAllocation = accountSummaries.some(summary =>
      (balances.byGoalAccount[goalAccountKey(goal.id, summary.accountId)] ?? 0) < 0,
    );
    const funded = !hasNegativeAccountAllocation && goalAccounts.every(summary => summary.covered);
    const fundedMGA = funded && allocatedMGA >= 0 ? allocatedMGA : null;
    return {
      goal,
      allocatedMGA,
      fundedMGA,
      progressPercent: fundedMGA !== null && goal.targetMGA !== null && goal.targetMGA > 0
        ? (fundedMGA / goal.targetMGA) * 100
        : null,
    };
  });

  return {
    totalBalance,
    totalAllocatedMGA,
    totalFreeMGA,
    accounts: accountSummaries,
    goals: goalSummaries,
  };
}

function netContributionDelta(
  event: SavingsAllocationEvent,
  eventsById: ReadonlyMap<string, SavingsAllocationEvent>,
  visited: ReadonlySet<string> = new Set(),
): number {
  if (event.type === 'contribution') {
    return event.amountMGA;
  }
  if (event.type === 'release') {
    return -event.amountMGA;
  }
  if (event.type !== 'reversal') {
    return 0;
  }
  if (!event.reversalOfEventId || visited.has(event.reversalOfEventId)) {
    throw new Error('Événement de restauration Finance invalide.');
  }
  const original = eventsById.get(event.reversalOfEventId);
  if (!original) {
    throw new Error('Événement d’affectation restauré introuvable.');
  }
  const nextVisited = new Set(visited);
  nextVisited.add(event.reversalOfEventId);
  return -netContributionDelta(original, eventsById, nextVisited);
}

export type NetAllocationRate = {
  netAllocatedMGA: MoneyMGA;
  effectiveIncomeMGA: MoneyMGA;
  percent: number | null;
};

export function calculateNetAllocationRate(
  events: readonly SavingsAllocationEvent[],
  transactions: readonly FinancialTransaction[],
  range: TimeRange,
): NetAllocationRate {
  const eventsById = new Map(events.map(event => [event.id, event]));
  let netAllocatedMGA = asMoneyMGA(0);
  for (const event of events) {
    if (containsInstant(range, event.happenedAt)) {
      netAllocatedMGA = addMoneyMGA(
        netAllocatedMGA,
        asMoneyMGA(netContributionDelta(event, eventsById)),
      );
    }
  }
  let effectiveIncomeMGA = asMoneyMGA(0);
  for (const transaction of transactions) {
    if (
      transaction.type === 'income' &&
      transaction.status === 'effective' &&
      containsInstant(range, transaction.occurredAt)
    ) {
      effectiveIncomeMGA = addMoneyMGA(effectiveIncomeMGA, asMoneyMGA(transaction.amountMGA));
    }
  }
  return {
    netAllocatedMGA,
    effectiveIncomeMGA,
    percent: effectiveIncomeMGA > 0 ? (netAllocatedMGA / effectiveIncomeMGA) * 100 : null,
  };
}
