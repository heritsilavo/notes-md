import {getPayCycleDates, getPayCycleKeyForInstant, shiftPayCycleKey} from './periods';
import type {FinancialTransaction, ISODateTime, PayCycleKey} from './types';

// Rapports par cycle de paie calculés localement à partir des opérations effectives.
// Les virements internes et les corrections d’ajustement ne sont pas des revenus ni des dépenses.

export const FINANCE_TIME_ZONE = 'Indian/Antananarivo';

const MONTH_LABELS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export type CycleFlow = {
  cycle: PayCycleKey;
  label: string;
  shortLabel: string;
  incomeMGA: number;
  expenseMGA: number;
  netMGA: number;
};

export type CategoryShare = {
  categoryId: string | null;
  amountMGA: number;
  share: number; // 0 à 1, par rapport aux dépenses du cycle
};

export type CycleReport = {
  cycle: PayCycleKey;
  label: string;
  incomeMGA: number;
  expenseMGA: number;
  netMGA: number;
  transactionCount: number;
  // (revenus - dépenses) / revenus ; null sans revenu
  savingsRate: number | null;
  previousCycle: PayCycleKey;
  previousExpenseMGA: number;
  // (dépenses - dépenses du cycle précédent) / dépenses du cycle précédent ; null si pas de référence
  expenseVariation: number | null;
  topCategories: CategoryShare[];
};

/** « 25 déc. – 24 janv. 2027 » */
export function cycleLabel(cycle: PayCycleKey, payDay = 25): string {
  const {firstDay, lastDay} = getPayCycleDates(cycle, payDay);
  return `${dayLabel(firstDay)} – ${dayLabel(lastDay)} ${lastDay.slice(0, 4)}`;
}

function dayLabel(localDate: string): string {
  const [, month, day] = localDate.split('-').map(Number);
  return `${day} ${MONTH_LABELS[month - 1]}`;
}

function effectiveFlows(transactions: readonly FinancialTransaction[]) {
  return transactions.filter(
    transaction =>
      transaction.status === 'effective' &&
      (transaction.type === 'income' || transaction.type === 'expense'),
  );
}

/** Les `count` derniers cycles, du plus ancien au plus récent, se terminant par celui de `now`. */
export function buildCycleFlows(
  transactions: readonly FinancialTransaction[],
  now: ISODateTime,
  count = 6,
  payDay = 25,
  timeZone = FINANCE_TIME_ZONE,
): CycleFlow[] {
  const keys: PayCycleKey[] = [];
  let cursor = getPayCycleKeyForInstant(now, payDay, timeZone);
  for (let index = 0; index < count; index += 1) {
    keys.unshift(cursor);
    cursor = shiftPayCycleKey(cursor, -1);
  }
  const totals = new Map<PayCycleKey, {income: number; expense: number}>(
    keys.map(key => [key, {income: 0, expense: 0}]),
  );
  for (const transaction of effectiveFlows(transactions)) {
    const bucket = totals.get(getPayCycleKeyForInstant(transaction.occurredAt, payDay, timeZone));
    if (!bucket) {
      continue;
    }
    if (transaction.type === 'income') {
      bucket.income += transaction.amountMGA;
    } else {
      bucket.expense += transaction.amountMGA;
    }
  }
  return keys.map(key => {
    const bucket = totals.get(key)!;
    return {
      cycle: key,
      label: cycleLabel(key, payDay),
      shortLabel: dayLabel(getPayCycleDates(key, payDay).firstDay),
      incomeMGA: bucket.income,
      expenseMGA: bucket.expense,
      netMGA: bucket.income - bucket.expense,
    };
  });
}

/** Répartition des dépenses effectives d’un cycle, triée du plus fort au plus faible montant. */
export function buildCategoryBreakdown(
  transactions: readonly FinancialTransaction[],
  cycle: PayCycleKey,
  payDay = 25,
  timeZone = FINANCE_TIME_ZONE,
): CategoryShare[] {
  const totals = new Map<string | null, number>();
  let total = 0;
  for (const transaction of effectiveFlows(transactions)) {
    if (transaction.type !== 'expense' || getPayCycleKeyForInstant(transaction.occurredAt, payDay, timeZone) !== cycle) {
      continue;
    }
    const key = transaction.categoryId ?? null;
    totals.set(key, (totals.get(key) ?? 0) + transaction.amountMGA);
    total += transaction.amountMGA;
  }
  return [...totals.entries()]
    .map(([categoryId, amountMGA]) => ({
      categoryId,
      amountMGA,
      share: total > 0 ? amountMGA / total : 0,
    }))
    .sort((left, right) => right.amountMGA - left.amountMGA);
}

export function buildCycleReport(
  transactions: readonly FinancialTransaction[],
  cycle: PayCycleKey,
  payDay = 25,
  timeZone = FINANCE_TIME_ZONE,
): CycleReport {
  const previous = shiftPayCycleKey(cycle, -1);
  let income = 0;
  let expense = 0;
  let previousExpense = 0;
  let count = 0;
  for (const transaction of effectiveFlows(transactions)) {
    const key = getPayCycleKeyForInstant(transaction.occurredAt, payDay, timeZone);
    if (key === cycle) {
      count += 1;
      if (transaction.type === 'income') {
        income += transaction.amountMGA;
      } else {
        expense += transaction.amountMGA;
      }
    } else if (key === previous && transaction.type === 'expense') {
      previousExpense += transaction.amountMGA;
    }
  }
  return {
    cycle,
    label: cycleLabel(cycle, payDay),
    incomeMGA: income,
    expenseMGA: expense,
    netMGA: income - expense,
    transactionCount: count,
    savingsRate: income > 0 ? (income - expense) / income : null,
    previousCycle: previous,
    previousExpenseMGA: previousExpense,
    expenseVariation: previousExpense > 0 ? (expense - previousExpense) / previousExpense : null,
    topCategories: buildCategoryBreakdown(transactions, cycle, payDay, timeZone).slice(0, 3),
  };
}
