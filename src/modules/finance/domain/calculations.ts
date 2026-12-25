import {addMoneyMGA, asMoneyMGA} from './money';
import type {MoneyMGA} from './money';
import {containsInstant, getWeekRangeForInstant} from './periods';
import {sameCategory} from './categories';
import type {
  BalanceResult,
  FinancialAccount,
  FinancialTransaction,
  ISODateTime,
  TimeRange,
} from './types';

export function calculateAccountBalance(
  account: FinancialAccount,
  transactions: readonly FinancialTransaction[],
): BalanceResult {
  if (account.openingBalanceMGA === null || account.openingAt === null) {
    return {status: 'unknown', reason: 'opening-balance-required'};
  }

  const openingAt = Date.parse(account.openingAt);
  let amount = account.openingBalanceMGA;

  for (const transaction of transactions) {
    if (transaction.status !== 'effective' || Date.parse(transaction.occurredAt) < openingAt) {
      continue;
    }

    let delta = 0;
    switch (transaction.type) {
      case 'income':
        if (transaction.accountId === account.id) {
          delta = transaction.amountMGA;
        }
        break;
      case 'expense':
        if (transaction.accountId === account.id) {
          delta = -transaction.amountMGA;
        }
        break;
      case 'transfer':
        if (transaction.sourceAccountId === account.id) {
          delta = -transaction.amountMGA;
        }
        if (transaction.destinationAccountId === account.id) {
          delta += transaction.amountMGA;
        }
        break;
      case 'adjustment':
        if (transaction.accountId === account.id) {
          delta = transaction.direction === 'increase'
            ? transaction.amountMGA
            : -transaction.amountMGA;
        }
        break;
    }

    if (delta !== 0) {
      amount = addMoneyMGA(amount, asMoneyMGA(delta));
    }
  }

  return {status: 'known', amountMGA: amount};
}

export function calculateTotalBalance(
  accounts: readonly FinancialAccount[],
  transactions: readonly FinancialTransaction[],
): BalanceResult {
  if (accounts.length === 0) {
    return {status: 'unknown', reason: 'opening-balance-required'};
  }

  let total: MoneyMGA = asMoneyMGA(0);
  for (const account of accounts) {
    const balance = calculateAccountBalance(account, transactions);
    if (balance.status === 'unknown') {
      return balance;
    }
    total = addMoneyMGA(total, balance.amountMGA);
  }
  return {status: 'known', amountMGA: total};
}

export type WeeklySpendingSummary = {
  range: TimeRange;
  amountMGA: MoneyMGA;
  transactionIds: string[];
};

export function calculateWeeklySpending(
  transactions: readonly FinancialTransaction[],
  selectedInstant: ISODateTime,
  options: {categoryId?: string; timeZone?: string} = {},
): WeeklySpendingSummary {
  const range = getWeekRangeForInstant(selectedInstant, options.timeZone);
  let amount = asMoneyMGA(0);
  const transactionIds: string[] = [];

  for (const transaction of transactions) {
    if (
      transaction.type !== 'expense' ||
      transaction.status !== 'effective' ||
      (options.categoryId !== undefined && !sameCategory(transaction.categoryId, options.categoryId)) ||
      !containsInstant(range, transaction.occurredAt)
    ) {
      continue;
    }
    amount = addMoneyMGA(amount, asMoneyMGA(transaction.amountMGA));
    transactionIds.push(transaction.id);
  }

  return {range, amountMGA: amount, transactionIds};
}

export type EnvelopeSummary = {
  remainingMGA: MoneyMGA;
  usagePercent: number | null;
  exceeded: boolean;
};

export function calculateEnvelope(
  allocatedMGA: MoneyMGA,
  spentMGA: MoneyMGA,
): EnvelopeSummary {
  if (allocatedMGA < 0 || spentMGA < 0) {
    throw new Error('Une enveloppe et sa consommation doivent être positives ou nulles.');
  }
  return {
    remainingMGA: asMoneyMGA(allocatedMGA - spentMGA),
    usagePercent: allocatedMGA === 0 ? null : (spentMGA / allocatedMGA) * 100,
    exceeded: spentMGA > allocatedMGA,
  };
}
