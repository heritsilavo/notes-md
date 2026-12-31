import {
  buildCategoryBreakdown,
  buildCycleFlows,
  buildCycleReport,
  cycleLabel,
} from '../src/modules/finance/domain/reports';
import {asPositiveAmountMGA} from '../src/modules/finance/domain/money';
import {asISODateTime} from '../src/modules/finance/domain/types';
import type {FinancialTransaction} from '../src/modules/finance/domain/types';

const base = {status: 'effective' as const, description: ''};

function expense(id: string, amount: number, occurredAt: string, categoryId: string | null = null): FinancialTransaction {
  return {...base, id, type: 'expense', accountId: 'a1', amountMGA: asPositiveAmountMGA(amount), occurredAt: asISODateTime(occurredAt), categoryId};
}

function income(id: string, amount: number, occurredAt: string): FinancialTransaction {
  return {...base, id, type: 'income', accountId: 'a1', amountMGA: asPositiveAmountMGA(amount), occurredAt: asISODateTime(occurredAt), categoryId: null};
}

const transactions: FinancialTransaction[] = [
  income('i1', 300000, '2026-11-25T08:00:00.000Z'),
  expense('e1', 50000, '2026-11-26T08:00:00.000Z', 'food'),
  expense('e2', 20000, '2026-12-03T08:00:00.000Z', 'transport'),
  expense('e3', 30000, '2026-12-05T08:00:00.000Z', 'food'),
  income('i2', 300000, '2026-12-25T08:00:00.000Z'),
  {...expense('x1', 99999, '2026-12-06T08:00:00.000Z'), status: 'cancelled'},
  {
    ...base,
    id: 't1',
    type: 'transfer',
    sourceAccountId: 'a1',
    destinationAccountId: 'a2',
    amountMGA: asPositiveAmountMGA(40000),
    occurredAt: asISODateTime('2026-12-07T08:00:00.000Z'),
  },
];

describe('finance reports', () => {
  it('nomme un cycle par ses dates', () => {
    expect(cycleLabel('2026-12')).toBe('25 déc. – 24 janv. 2027');
    expect(cycleLabel('2026-12', 1)).toBe('1 déc. – 31 déc. 2026');
  });

  it('agrège les flux effectifs par cycle de paie, sans annulations ni virements', () => {
    const flows = buildCycleFlows(transactions, asISODateTime('2026-12-31T08:00:00.000Z'), 3);
    expect(flows.map(item => item.cycle)).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(flows[1]).toMatchObject({shortLabel: '25 nov.', incomeMGA: 300000, expenseMGA: 100000, netMGA: 200000});
    expect(flows[2]).toMatchObject({incomeMGA: 300000, expenseMGA: 0, netMGA: 300000});
    expect(flows[0]).toMatchObject({incomeMGA: 0, expenseMGA: 0, netMGA: 0});
  });

  it('change de cycle à minuit heure de Madagascar', () => {
    const edge = [expense('before', 1, '2026-12-24T20:59:59.000Z'), expense('after', 10, '2026-12-24T21:00:00.000Z')];
    const flows = buildCycleFlows(edge, asISODateTime('2026-12-31T12:00:00.000Z'), 2);
    expect(flows.map(item => item.expenseMGA)).toEqual([1, 10]);
  });

  it('répartit les dépenses d’un cycle par catégorie, du plus fort au plus faible', () => {
    const shares = buildCategoryBreakdown(transactions, '2026-11');
    expect(shares.map(item => [item.categoryId, item.amountMGA])).toEqual([['food', 80000], ['transport', 20000]]);
    expect(shares.reduce((sum, item) => sum + item.share, 0)).toBeCloseTo(1);
  });

  it('compare le cycle au précédent', () => {
    const previous = expense('old', 50000, '2026-11-24T08:00:00.000Z', 'food');
    const report = buildCycleReport([...transactions, previous], '2026-11');
    expect(report).toMatchObject({incomeMGA: 300000, expenseMGA: 100000, netMGA: 200000, transactionCount: 4, previousExpenseMGA: 50000});
    expect(report.savingsRate).toBeCloseTo(2 / 3);
    expect(report.expenseVariation).toBeCloseTo(1);
    expect(report.topCategories[0]).toMatchObject({categoryId: 'food', amountMGA: 80000});
  });

  it('laisse les taux et variations à null sans référence', () => {
    const report = buildCycleReport([expense('e', 1000, '2026-12-26T08:00:00.000Z')], '2026-12');
    expect(report.savingsRate).toBeNull();
    expect(report.expenseVariation).toBeNull();
    expect(buildCategoryBreakdown([], '2026-12')).toEqual([]);
  });
});
