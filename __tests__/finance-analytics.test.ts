import {
  calculateCompletedWeeklyComparison,
  calculateEmergencyFundRunwayMonths,
  calculateLiquidEmergencyAllocationMGA,
  projectCashToDate,
} from '../src/modules/finance/domain/analytics';
import {calculateSavingsOverview} from '../src/modules/finance/domain/savings-calculations';
import {asMoneyMGA, asPositiveAmountMGA} from '../src/modules/finance/domain/money';
import {asISODateTime} from '../src/modules/finance/domain/types';
import type {
  FinancialAccount,
  FinancialTransaction,
  PlannedFinancialTransaction,
  SavingsAllocationEvent,
  SavingsGoal,
} from '../src/modules/finance/domain/types';

const instant = asISODateTime;
const cash: FinancialAccount = {
  id: 'cash', name: 'Cash', kind: 'cash', openingBalanceMGA: asMoneyMGA(100_000),
  openingAt: instant('2026-12-01T00:00:00Z'), active: true,
};
const expense = (id: string, amount: number, date: string): FinancialTransaction => ({
  id, type: 'expense', accountId: cash.id, amountMGA: asPositiveAmountMGA(amount),
  occurredAt: instant(date), status: 'effective',
});
const planned = (id: string, type: 'income' | 'expense', amount: number, date: string): PlannedFinancialTransaction => ({
  id, type, amountMGA: asPositiveAmountMGA(amount), dueAt: instant(date), accountId: cash.id,
  categoryId: null, description: id, status: 'planned', matchedTransactionId: null,
});
const goal: SavingsGoal = {
  id: 'emergency', name: 'Urgence', kind: 'emergency', targetMGA: null, targetDate: null, active: true,
};
const allocation: SavingsAllocationEvent = {
  id: 'opening', goalId: goal.id, accountId: cash.id, type: 'opening', amountMGA: asPositiveAmountMGA(20_000),
  happenedAt: instant('2026-12-01T00:00:00Z'), groupId: null, relatedTransactionId: null,
  reversalOfEventId: null, reason: null,
};

describe('Finance analytics', () => {
  it('compares completed weeks and excludes current and cancelled expenses', () => {
    const summary = calculateCompletedWeeklyComparison([
      expense('previous', 1_000, '2026-12-08T10:00:00Z'),
      expense('last', 3_000, '2026-12-15T10:00:00Z'),
      {...expense('cancelled', 9_000, '2026-12-16T10:00:00Z'), status: 'cancelled'},
      expense('current', 8_000, '2026-12-23T10:00:00Z'),
    ], instant('2026-12-24T10:00:00Z'));
    expect(summary).toMatchObject({currentMGA: 3_000, previousMGA: 1_000, differenceMGA: 2_000, percentDifference: 200});
  });

  it('projects only planned cash within the requested period', () => {
    const result = projectCashToDate([cash], [expense('actual', 20_000, '2026-12-22T10:00:00Z')], [
      planned('income', 'income', 10_000, '2026-12-25T10:00:00Z'),
      planned('expense', 'expense', 7_000, '2026-12-26T10:00:00Z'),
      planned('outside', 'expense', 9_000, '2026-12-28T00:00:00Z'),
      {...planned('paid', 'expense', 5_000, '2026-12-26T10:00:00Z'), status: 'paid'},
    ], [], instant('2026-12-24T00:00:00Z'), instant('2026-12-28T00:00:00Z'));
    expect(result).toMatchObject({
      status: 'known', currentMGA: 80_000, plannedIncomeMGA: 10_000, plannedExpensesMGA: 7_000,
      projectedMGA: 83_000, projectedFreeMGA: 83_000, freeAmountNeedsAllocationReview: false,
    });
  });

  it('keeps reserves out of total cash and requests review of free cash with planned expenses', () => {
    const start = instant('2026-12-24T00:00:00Z');
    const end = instant('2026-12-28T00:00:00Z');
    expect(projectCashToDate([cash], [], [], [allocation], start, end)).toMatchObject({
      currentMGA: 100_000, projectedMGA: 100_000, projectedFreeMGA: 80_000,
    });
    expect(projectCashToDate([cash], [], [planned('expense', 'expense', 7_000, '2026-12-25T10:00:00Z')],
      [allocation], start, end)).toMatchObject({
      projectedMGA: 93_000, projectedFreeMGA: null, freeAmountNeedsAllocationReview: true,
    });
  });

  it('keeps the projection unknown when an opening balance is missing', () => {
    const unknown = {...cash, openingBalanceMGA: null, openingAt: null};
    expect(projectCashToDate([unknown], [], [], [], instant('2026-12-24T00:00:00Z'),
      instant('2026-12-28T00:00:00Z'))).toMatchObject({
      status: 'unknown', currentMGA: null, projectedMGA: null, projectedFreeMGA: null,
    });
  });

  it('counts only covered liquid emergency funds and requires positive monthly essentials', () => {
    const overview = calculateSavingsOverview([cash], [], [goal], [allocation]);
    expect(calculateLiquidEmergencyAllocationMGA([cash], [goal], [allocation], overview.accounts)).toBe(20_000);
    const uncovered = {...cash, openingBalanceMGA: asMoneyMGA(10_000)};
    const uncoveredOverview = calculateSavingsOverview([uncovered], [], [goal], [allocation]);
    expect(calculateLiquidEmergencyAllocationMGA([uncovered], [goal], [allocation], uncoveredOverview.accounts)).toBeNull();
    expect(calculateEmergencyFundRunwayMonths(20_000, 5_000)).toBe(4);
    expect(calculateEmergencyFundRunwayMonths(20_000, 0)).toBeNull();
  });
});
