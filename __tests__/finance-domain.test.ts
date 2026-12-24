import {
  calculateAccountBalance,
  calculateEnvelope,
  calculateTotalBalance,
  calculateWeeklySpending,
} from '../src/modules/finance/domain/calculations';
import {
  asMoneyMGA,
  asNonNegativeAmountMGA,
  asPositiveAmountMGA,
} from '../src/modules/finance/domain/money';
import {
  getPayCycleRangeForInstant,
  getWeekRangeForInstant,
} from '../src/modules/finance/domain/periods';
import {
  asISODateTime,
  asLocalDate,
  asWeekStartLocalDate,
  FinancialAccount,
  FinancialTransaction,
} from '../src/modules/finance/domain/types';

const instant = (value: string) => asISODateTime(value);

function account(
  id: string,
  openingBalanceMGA: number | null,
  openingAt = '2026-12-01T00:00:00.000Z',
): FinancialAccount {
  return {
    id,
    name: id,
    kind: 'cash',
    openingBalanceMGA: openingBalanceMGA === null ? null : asMoneyMGA(openingBalanceMGA),
    openingAt: openingBalanceMGA === null ? null : instant(openingAt),
    active: true,
  };
}

function income(id: string, accountId: string, amount: number, occurredAt: string): FinancialTransaction {
  return {
    id,
    type: 'income',
    accountId,
    amountMGA: asPositiveAmountMGA(amount),
    occurredAt: instant(occurredAt),
    status: 'effective',
  };
}

function expense(
  id: string,
  accountId: string,
  amount: number,
  occurredAt: string,
  categoryId = 'food',
): FinancialTransaction {
  return {
    id,
    type: 'expense',
    accountId,
    amountMGA: asPositiveAmountMGA(amount),
    occurredAt: instant(occurredAt),
    status: 'effective',
    categoryId,
  };
}

describe('Finance domain amounts', () => {
  it('accepts only safe integer ariary amounts', () => {
    expect(() => asMoneyMGA(1.5)).toThrow('Un montant MGA doit être un entier sûr.');
    expect(() => asMoneyMGA(Number.MAX_SAFE_INTEGER + 1)).toThrow();
    expect(() => asPositiveAmountMGA(0)).toThrow();
    expect(() => asNonNegativeAmountMGA(-1)).toThrow();
  });

  it('validates local calendar dates', () => {
    expect(asLocalDate('2026-12-25')).toBe('2026-12-25');
    expect(() => asLocalDate('2026-02-30')).toThrow('La date locale n’existe pas.');
    expect(asWeekStartLocalDate('2026-12-21')).toBe('2026-12-21');
    expect(() => asWeekStartLocalDate('2026-12-22')).toThrow(
      'Une enveloppe hebdomadaire doit commencer un lundi.',
    );
  });
});

describe('Finance balances', () => {
  it('applies confirmed income, spending and transfers without changing total cash', () => {
    const cash = account('cash', 100_000);
    const bank = account('bank', 70_000);
    const transactions: FinancialTransaction[] = [
      income('salary', 'cash', 20_000, '2026-12-02T10:00:00.000Z'),
      expense('food', 'cash', 15_000, '2026-12-03T10:00:00.000Z'),
      {
        id: 'transfer',
        type: 'transfer',
        sourceAccountId: 'cash',
        destinationAccountId: 'bank',
        amountMGA: asPositiveAmountMGA(70_000),
        occurredAt: instant('2026-12-04T10:00:00.000Z'),
        status: 'effective',
      },
    ];

    expect(calculateAccountBalance(cash, transactions)).toEqual({
      status: 'known',
      amountMGA: asMoneyMGA(35_000),
    });
    expect(calculateAccountBalance(bank, transactions)).toEqual({
      status: 'known',
      amountMGA: asMoneyMGA(140_000),
    });
    expect(calculateTotalBalance([cash, bank], transactions)).toEqual({
      status: 'known',
      amountMGA: asMoneyMGA(175_000),
    });
  });

  it('excludes cancelled operations and movements before the opening balance date', () => {
    const cash = account('cash', 10_000, '2026-12-03T00:00:00.000Z');
    const cancelled = {
      ...expense('cancelled', 'cash', 1_000, '2026-12-04T00:00:00.000Z'),
      status: 'cancelled' as const,
    };
    const transactions = [
      expense('before-opening', 'cash', 5_000, '2026-12-02T23:59:59.000Z'),
      cancelled,
    ];

    expect(calculateAccountBalance(cash, transactions)).toEqual({
      status: 'known',
      amountMGA: asMoneyMGA(10_000),
    });
  });

  it('returns unknown when the opening balance is not confirmed', () => {
    expect(calculateAccountBalance(account('cash', null), [])).toEqual({
      status: 'unknown',
      reason: 'opening-balance-required',
    });
    expect(calculateTotalBalance([account('cash', null)], [])).toEqual({
      status: 'unknown',
      reason: 'opening-balance-required',
    });
  });

  it('keeps inactive account balances in total cash', () => {
    const archived = {...account('archived', 40_000), active: false};
    expect(calculateTotalBalance([archived], [])).toEqual({
      status: 'known',
      amountMGA: asMoneyMGA(40_000),
    });
  });
});

describe('Finance periods and weekly envelopes', () => {
  it('uses Monday to Monday in the Madagascar timezone', () => {
    const range = getWeekRangeForInstant(instant('2026-12-27T20:59:59.000Z'));
    expect(range).toEqual({
      startInclusive: instant('2026-12-20T21:00:00.000Z'),
      endExclusive: instant('2026-12-27T21:00:00.000Z'),
    });
  });

  it('counts only effective expenses in the selected weekly category', () => {
    const transactions: FinancialTransaction[] = [
      expense('food-1', 'cash', 15_000, '2026-12-21T21:00:00.000Z'),
      expense('transport', 'cash', 5_000, '2026-12-22T10:00:00.000Z', 'transport'),
      income('income', 'cash', 50_000, '2026-12-22T11:00:00.000Z'),
      expense('next-week', 'cash', 9_000, '2026-12-27T21:00:00.000Z'),
    ];
    const summary = calculateWeeklySpending(
      transactions,
      instant('2026-12-24T00:00:00.000Z'),
      {categoryId: 'food'},
    );

    expect(summary.amountMGA).toBe(asMoneyMGA(15_000));
    expect(summary.transactionIds).toEqual(['food-1']);
  });

  it('keeps the pay cycle separate and starts it on the configured local day', () => {
    const beforePayday = getPayCycleRangeForInstant(instant('2026-12-24T20:59:59.000Z'));
    const onPayday = getPayCycleRangeForInstant(instant('2026-12-24T21:00:00.000Z'));

    expect(beforePayday).toEqual({
      startInclusive: instant('2026-11-24T21:00:00.000Z'),
      endExclusive: instant('2026-12-24T21:00:00.000Z'),
    });
    expect(onPayday).toEqual({
      startInclusive: instant('2026-12-24T21:00:00.000Z'),
      endExclusive: instant('2027-01-24T21:00:00.000Z'),
    });
  });

  it('allows a negative remaining envelope and leaves usage undefined at zero budget', () => {
    expect(calculateEnvelope(asMoneyMGA(100), asMoneyMGA(125))).toEqual({
      remainingMGA: asMoneyMGA(-25),
      usagePercent: 125,
      exceeded: true,
    });
    expect(calculateEnvelope(asMoneyMGA(0), asMoneyMGA(0))).toEqual({
      remainingMGA: asMoneyMGA(0),
      usagePercent: null,
      exceeded: false,
    });
  });
});
