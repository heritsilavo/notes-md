import {addMoneyMGA, asMoneyMGA} from './money';
import {calculateAccountBalance, calculateTotalBalance, calculateWeeklySpending} from './calculations';
import {containsInstant, getWeekRangeForInstant, getWeekStartLocalDateForInstant} from './periods';
import {calculateSavingsBalances} from './savings-calculations';
import {asISODateTime} from './types';
import type {MoneyMGA} from './money';
import type {
  FinancialAccount,
  FinancialTransaction,
  ISODateTime,
  LocalDate,
  PlannedFinancialTransaction,
  SavingsAllocationEvent,
  SavingsGoal,
  TimeRange,
} from './types';
import type {AccountSavingsSummary} from './savings-calculations';

function shiftLocalDate(dateValue: string, offset: number): LocalDate {
  const [year, month, day] = dateValue.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + offset));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}` as LocalDate;
}

function noonUtc(dateValue: string): ISODateTime {
  return asISODateTime(new Date(`${dateValue}T12:00:00.000Z`));
}

export type WeeklyComparison = {
  currentRange: TimeRange;
  previousRange: TimeRange;
  currentMGA: MoneyMGA;
  previousMGA: MoneyMGA;
  differenceMGA: MoneyMGA;
  percentDifference: number | null;
};

export function calculateCompletedWeeklyComparison(
  transactions: readonly FinancialTransaction[],
  now: ISODateTime,
  timeZone = 'Indian/Antananarivo',
): WeeklyComparison {
  const currentWeekStart = getWeekStartLocalDateForInstant(now, timeZone);
  const previousWeekStart = shiftLocalDate(currentWeekStart, -7);
  const weekBeforePreviousStart = shiftLocalDate(currentWeekStart, -14);
  const previousAnchor = noonUtc(previousWeekStart);
  const olderAnchor = noonUtc(weekBeforePreviousStart);
  const current = calculateWeeklySpending(transactions, previousAnchor, {timeZone});
  const previous = calculateWeeklySpending(transactions, olderAnchor, {timeZone});
  const differenceMGA = asMoneyMGA(current.amountMGA - previous.amountMGA);
  return {
    currentRange: current.range,
    previousRange: previous.range,
    currentMGA: current.amountMGA,
    previousMGA: previous.amountMGA,
    differenceMGA,
    percentDifference: previous.amountMGA > 0
      ? (differenceMGA / previous.amountMGA) * 100
      : null,
  };
}

export type CashProjection = {
  currentMGA: MoneyMGA | null;
  projectedMGA: MoneyMGA | null;
  projectedFreeMGA: MoneyMGA | null;
  plannedIncomeMGA: MoneyMGA;
  plannedExpensesMGA: MoneyMGA;
  period: TimeRange;
  status: 'known' | 'unknown';
  freeAmountNeedsAllocationReview: boolean;
};

export function calculateEmergencyFundRunwayMonths(
  fundedEmergencyMGA: number | null,
  essentialMonthlyMGA: number | null,
): number | null {
  if (
    fundedEmergencyMGA === null ||
    essentialMonthlyMGA === null ||
    !Number.isSafeInteger(fundedEmergencyMGA) ||
    !Number.isSafeInteger(essentialMonthlyMGA) ||
    fundedEmergencyMGA < 0 ||
    essentialMonthlyMGA <= 0
  ) {
    return null;
  }
  return fundedEmergencyMGA / essentialMonthlyMGA;
}

export function calculateLiquidEmergencyAllocationMGA(
  accounts: readonly FinancialAccount[],
  goals: readonly SavingsGoal[],
  allocationEvents: readonly SavingsAllocationEvent[],
  accountSummaries: readonly AccountSavingsSummary[],
): MoneyMGA | null {
  const emergencyGoals = goals.filter(goal => goal.active && goal.kind === 'emergency');
  if (emergencyGoals.length === 0) {
    return null;
  }

  const balances = calculateSavingsBalances(allocationEvents);
  const summaryByAccountId = new Map(accountSummaries.map(summary => [summary.accountId, summary]));
  let totalLiquid = asMoneyMGA(0);
  for (const goal of emergencyGoals) {
    if ((balances.byGoal[goal.id] ?? 0) < 0) {
      return null;
    }
    for (const account of accounts) {
      const allocated = balances.byGoalAccount[JSON.stringify([goal.id, account.id])] ?? 0;
      if (allocated < 0) {
        return null;
      }
      if (allocated === 0 || !['cash', 'bank', 'mobile-money'].includes(account.kind)) {
        continue;
      }
      const summary = summaryByAccountId.get(account.id);
      if (!summary?.covered) {
        return null;
      }
      totalLiquid = addMoneyMGA(totalLiquid, asMoneyMGA(allocated));
    }
  }
  return totalLiquid;
}

export function projectCashToDate(
  accounts: readonly FinancialAccount[],
  transactions: readonly FinancialTransaction[],
  plannedTransactions: readonly PlannedFinancialTransaction[],
  allocationEvents: readonly SavingsAllocationEvent[],
  start: ISODateTime,
  end: ISODateTime,
): CashProjection {
  const period = {startInclusive: start, endExclusive: end};
  const current = calculateTotalBalance(accounts, transactions);
  let plannedIncomeMGA = asMoneyMGA(0);
  let plannedExpensesMGA = asMoneyMGA(0);

  for (const item of plannedTransactions) {
    if (item.status !== 'planned' || !containsInstant(period, item.dueAt)) {
      continue;
    }
    if (item.type === 'income') {
      plannedIncomeMGA = addMoneyMGA(plannedIncomeMGA, asMoneyMGA(item.amountMGA));
    } else {
      plannedExpensesMGA = addMoneyMGA(plannedExpensesMGA, asMoneyMGA(item.amountMGA));
    }
  }

  if (current.status === 'unknown') {
    return {
      currentMGA: null,
      projectedMGA: null,
      projectedFreeMGA: null,
      plannedIncomeMGA,
      plannedExpensesMGA,
      period,
      status: 'unknown',
      freeAmountNeedsAllocationReview: false,
    };
  }

  const projectedMGA = asMoneyMGA(current.amountMGA + plannedIncomeMGA - plannedExpensesMGA);
  const allocationBalances = calculateSavingsBalances(allocationEvents);
  const totalAllocatedMGA = accounts.reduce(
    (total, account) => addMoneyMGA(total, allocationBalances.byAccount[account.id] ?? asMoneyMGA(0)),
    asMoneyMGA(0),
  );
  const hasPlannedExpenses = plannedExpensesMGA > 0;
  const allocationsCovered = accounts.every(account => {
    const allocatedMGA = allocationBalances.byAccount[account.id] ?? 0;
    if (allocatedMGA < 0) {
      return false;
    }
    if (allocatedMGA === 0) {
      return true;
    }
    const balance = calculateAccountBalance(account, transactions);
    return balance.status === 'known' && allocatedMGA <= balance.amountMGA;
  });
  const freeAmountNeedsAllocationReview = !allocationsCovered || (hasPlannedExpenses && totalAllocatedMGA > 0);
  return {
    currentMGA: current.amountMGA,
    projectedMGA,
    projectedFreeMGA: freeAmountNeedsAllocationReview
      ? null
      : asMoneyMGA(projectedMGA - totalAllocatedMGA),
    plannedIncomeMGA,
    plannedExpensesMGA,
    period,
    status: 'known',
    freeAmountNeedsAllocationReview,
  };
}

export function getCompletedWeekRange(now: ISODateTime, timeZone = 'Indian/Antananarivo'): TimeRange {
  const weekStart = getWeekStartLocalDateForInstant(now, timeZone);
  return getWeekRangeForInstant(noonUtc(shiftLocalDate(weekStart, -7)), timeZone);
}
