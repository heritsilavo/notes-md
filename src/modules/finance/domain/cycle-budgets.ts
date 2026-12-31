import {calculateEnvelope} from './calculations';
import type {EnvelopeSummary} from './calculations';
import {sameCategory} from './categories';
import {asMoneyMGA} from './money';
import {containsInstant, getPayCycleDaysLeft, getPayCycleRangeForKey} from './periods';
import type {CycleBudget, FinancialTransaction, ISODateTime, PayCycleKey} from './types';

export type CycleEnvelope = EnvelopeSummary & {
  budget: CycleBudget;
  spentMGA: number;
};

export type UncoveredSpending = {categoryId: string | null; amountMGA: number};

export type CycleBudgetOverview = {
  cycleKey: PayCycleKey;
  envelopes: CycleEnvelope[];
  allocatedMGA: number;
  // Dépenses des catégories qui ont une enveloppe.
  coveredSpentMGA: number;
  remainingMGA: number;
  // Dépenses des catégories sans enveloppe, de la plus forte à la plus faible.
  uncovered: UncoveredSpending[];
  uncoveredMGA: number;
  incomeMGA: number;
  expenseMGA: number;
  daysLeft: number;
  // Montant dépensable par jour jusqu'à la fin du cycle ; null si terminé, sans enveloppe ou épuisé.
  perDayMGA: number | null;
};

/** Vue d'un cycle de paie : enveloppes, dépenses hors enveloppe et rythme restant. */
export function buildCycleBudgetOverview(
  budgets: readonly CycleBudget[],
  transactions: readonly FinancialTransaction[],
  cycleKey: PayCycleKey,
  now: ISODateTime,
  options: {payDay?: number; timeZone?: string} = {},
): CycleBudgetOverview {
  const range = getPayCycleRangeForKey(cycleKey, options.payDay, options.timeZone);
  const inCycle = transactions.filter(item => item.status === 'effective' && containsInstant(range, item.occurredAt));
  const expenses = inCycle.filter(item => item.type === 'expense');
  const cycleBudgets = budgets.filter(item => item.cycleKey === cycleKey);
  const sum = (items: readonly {amountMGA: number}[]) => items.reduce((total, item) => total + item.amountMGA, 0);

  const envelopes = cycleBudgets.map(budget => {
    const spentMGA = sum(expenses.filter(item => sameCategory(item.categoryId, budget.categoryId)));
    return {budget, spentMGA, ...calculateEnvelope(budget.allocatedMGA, asMoneyMGA(spentMGA))};
  }).sort((left, right) => (right.usagePercent ?? Infinity) - (left.usagePercent ?? Infinity)
    || right.budget.allocatedMGA - left.budget.allocatedMGA);

  const uncovered: UncoveredSpending[] = [];
  for (const expense of expenses) {
    if (cycleBudgets.some(budget => sameCategory(expense.categoryId, budget.categoryId))) {
      continue;
    }
    const categoryId = expense.categoryId ?? null;
    const existing = uncovered.find(item => item.categoryId === categoryId
      || (categoryId !== null && sameCategory(item.categoryId, categoryId)));
    if (existing) {
      existing.amountMGA += expense.amountMGA;
    } else {
      uncovered.push({categoryId, amountMGA: expense.amountMGA});
    }
  }
  uncovered.sort((left, right) => right.amountMGA - left.amountMGA);

  const expenseMGA = sum(expenses);
  const uncoveredMGA = sum(uncovered);
  const coveredSpentMGA = expenseMGA - uncoveredMGA;
  const allocatedMGA = cycleBudgets.reduce((total, item) => total + item.allocatedMGA, 0);
  const remainingMGA = allocatedMGA - coveredSpentMGA;
  const daysLeft = getPayCycleDaysLeft(cycleKey, now, options.payDay, options.timeZone);
  return {
    cycleKey,
    envelopes,
    allocatedMGA,
    coveredSpentMGA,
    remainingMGA,
    uncovered,
    uncoveredMGA,
    incomeMGA: sum(inCycle.filter(item => item.type === 'income')),
    expenseMGA,
    daysLeft,
    perDayMGA: daysLeft > 0 && remainingMGA > 0 ? Math.floor(remainingMGA / daysLeft) : null,
  };
}
