import {buildCycleBudgetOverview} from '../src/modules/finance/domain/cycle-budgets';
import {asNonNegativeAmountMGA, asPositiveAmountMGA} from '../src/modules/finance/domain/money';
import {
  getPayCycleDates,
  getPayCycleDaysLeft,
  getPayCycleKeyForInstant,
  getPayCycleRangeForInstant,
  getPayCycleRangeForKey,
  shiftPayCycleKey,
} from '../src/modules/finance/domain/periods';
import {asISODateTime} from '../src/modules/finance/domain/types';
import type {CycleBudget, FinancialTransaction} from '../src/modules/finance/domain/types';

const at = (value: string) => asISODateTime(value);

describe('Cycles de paie', () => {
  it('rattache chaque instant à un seul cycle, sans trou, pour tous les jours de paie', () => {
    for (const payDay of [1, 25, 29, 30, 31]) {
      for (let day = 0; day < 430; day += 1) {
        const instant = at(new Date(Date.UTC(2027, 10, 20 + day, 9)).toISOString());
        const key = getPayCycleKeyForInstant(instant, payDay);
        const range = getPayCycleRangeForKey(key, payDay);
        expect(Date.parse(instant)).toBeGreaterThanOrEqual(Date.parse(range.startInclusive));
        expect(Date.parse(instant)).toBeLessThan(Date.parse(range.endExclusive));
        expect(range).toEqual(getPayCycleRangeForInstant(instant, payDay));
        expect(getPayCycleRangeForKey(shiftPayCycleKey(key, 1), payDay).startInclusive).toBe(range.endExclusive);
      }
    }
  });

  it('donne les dates incluses, y compris en février', () => {
    expect(getPayCycleDates('2026-12', 25)).toEqual({firstDay: '2026-12-25', lastDay: '2027-01-24'});
    expect(getPayCycleDates('2027-01', 31)).toEqual({firstDay: '2027-01-31', lastDay: '2027-02-27'});
    expect(shiftPayCycleKey('2026-12', 1)).toBe('2027-01');
    expect(shiftPayCycleKey('2027-01', -1)).toBe('2026-12');
  });

  it('compte les jours restants, aujourd’hui compris', () => {
    expect(getPayCycleDaysLeft('2026-12', at('2026-12-31T08:00:00.000Z'))).toBe(25);
    expect(getPayCycleDaysLeft('2026-12', at('2027-01-24T08:00:00.000Z'))).toBe(1);
    expect(getPayCycleDaysLeft('2026-12', at('2027-01-25T08:00:00.000Z'))).toBe(0);
    expect(getPayCycleDaysLeft('2027-01', at('2026-12-31T08:00:00.000Z'))).toBe(31);
  });

  it('refuse un jour de paie hors limites', () => {
    expect(() => getPayCycleKeyForInstant(at('2026-12-31T08:00:00.000Z'), 0)).toThrow();
  });
});

describe('Enveloppes par cycle', () => {
  const now = at('2026-12-31T08:00:00.000Z');
  const budget = (id: string, categoryId: string, amount: number, cycleKey = '2026-12'): CycleBudget =>
    ({id, categoryId, cycleKey, allocatedMGA: asNonNegativeAmountMGA(amount)});
  const operation = (id: string, amount: number, categoryId: string | null, occurredAt: string, extra = {}) => ({
    id, type: 'expense', accountId: 'a', status: 'effective', description: '', categoryId,
    amountMGA: asPositiveAmountMGA(amount), occurredAt: at(occurredAt), ...extra,
  }) as FinancialTransaction;

  const transactions = [
    operation('1', 30_000, 'Transport', '2026-12-26T08:00:00.000Z'),
    operation('2', 10_000, ' transport ', '2027-01-10T08:00:00.000Z'),
    operation('3', 60_000, 'Courses', '2026-12-28T08:00:00.000Z'),
    operation('4', 7_000, 'Loisirs', '2026-12-28T08:00:00.000Z'),
    operation('5', 3_000, null, '2026-12-28T08:00:00.000Z'),
    operation('avant', 99_000, 'Transport', '2026-12-24T08:00:00.000Z'),
    operation('annulée', 99_000, 'Transport', '2026-12-28T08:00:00.000Z', {status: 'cancelled'}),
    operation('paie', 300_000, null, '2026-12-25T08:00:00.000Z', {type: 'income'}),
  ];

  it('déduit les dépenses du cycle et isole celles sans enveloppe', () => {
    const overview = buildCycleBudgetOverview(
      [budget('t', 'Transport', 100_000), budget('c', 'Courses', 50_000), budget('old', 'Loisirs', 1, '2026-11')],
      transactions, '2026-12', now,
    );
    expect(overview.envelopes.map(item => [item.budget.id, item.spentMGA, item.remainingMGA, item.exceeded])).toEqual([
      ['c', 60_000, -10_000, true],
      ['t', 40_000, 60_000, false],
    ]);
    expect(overview).toMatchObject({
      allocatedMGA: 150_000, coveredSpentMGA: 100_000, remainingMGA: 50_000,
      uncoveredMGA: 10_000, incomeMGA: 300_000, expenseMGA: 110_000, daysLeft: 25, perDayMGA: 2_000,
    });
    expect(overview.uncovered).toEqual([{categoryId: 'Loisirs', amountMGA: 7_000}, {categoryId: null, amountMGA: 3_000}]);
  });

  it('ne propose pas de rythme sans enveloppe, une fois épuisée ou cycle terminé', () => {
    expect(buildCycleBudgetOverview([], transactions, '2026-12', now).perDayMGA).toBeNull();
    expect(buildCycleBudgetOverview([budget('c', 'Courses', 10)], transactions, '2026-12', now).perDayMGA).toBeNull();
    expect(buildCycleBudgetOverview([budget('c', 'Courses', 10, '2026-10')], [], '2026-10', now).perDayMGA).toBeNull();
  });

  it('garde les enveloppes dans leur cycle quand le jour de paie change', () => {
    const overview = buildCycleBudgetOverview([budget('t', 'Transport', 100_000)], transactions, '2026-12', now, {payDay: 28});
    expect(overview.envelopes).toHaveLength(1);
    expect(overview.envelopes[0].spentMGA).toBe(10_000);
  });
});
