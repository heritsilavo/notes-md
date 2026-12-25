jest.mock('../src/database', () => ({
  database: {
    get: jest.fn(),
    write: jest.fn(async (operation: () => Promise<unknown>) => operation()),
  },
}));

import {database} from '../src/database';
import {FinanceCategoryService} from '../src/modules/finance/infrastructure/finance-category-service';
import {FinanceLocalService} from '../src/modules/finance/infrastructure/finance-local-service';
import {categoryIdForName} from '../src/modules/finance/domain/categories';
import {asNonNegativeAmountMGA} from '../src/modules/finance/domain/money';
import {asWeekStartLocalDate} from '../src/modules/finance/domain/types';

type Row = Record<string, any>;

function collection(rows: Row[]) {
  return {
    query: jest.fn(() => ({fetch: jest.fn(async () => [...rows])})),
    create: jest.fn(async (mutate: (row: Row) => void) => {
      const row: Row = {id: String(rows.length + 1)};
      mutate(row);
      row.update = async (change: (target: Row) => void) => {change(row); return row;};
      rows.push(row);
      return row;
    }),
  };
}

describe('Finance category storage', () => {
  it('persists custom categories, reuses normalized names, and exposes historical labels', async () => {
    const custom: Row[] = [];
    const collections: Record<string, ReturnType<typeof collection>> = {
      finance_categories: collection(custom),
      financial_transactions: collection([
        {type: 'expense', status: 'effective', category_id: 'Ancien poste', occurred_at: new Date('2026-12-23T12:00:00Z')},
        {type: 'expense', status: 'cancelled', category_id: 'Transport', occurred_at: new Date('2026-12-24T12:00:00Z')},
      ]),
      financial_planned_transactions: collection([
        {type: 'expense', status: 'planned', category_id: 'Transport', due_at: new Date('2026-12-25T12:00:00Z')},
        {type: 'expense', status: 'paid', category_id: 'Transport', due_at: new Date('2026-12-25T12:00:00Z')},
      ]),
      finance_weekly_budgets: collection([{category_id: 'Budget ancien'}]),
      finance_recurring_rules: collection([{category_id: 'Charge ancienne'}]),
    };
    (database.get as jest.Mock).mockImplementation((table: string) => collections[table]);

    const first = await FinanceCategoryService.createCategory('  Élevage   de poules ', 'paw', '#347453');
    const duplicate = await FinanceCategoryService.createCategory('ELEVAGE DE POULES', 'tag-outline', '#526878');
    const preset = await FinanceCategoryService.createCategory(' TRANSPORT ', 'tag-outline', '#526878');
    expect(first).toMatchObject({label: 'Élevage de poules', source: 'custom'});
    expect(duplicate).toEqual(first);
    expect(preset).toMatchObject({label: 'Transport', source: 'preset'});
    expect(custom).toHaveLength(1);

    const reloaded = await FinanceCategoryService.getCatalog();
    expect(reloaded.categories).toEqual(expect.arrayContaining([
      first,
      expect.objectContaining({label: 'Ancien poste', source: 'legacy'}),
      expect.objectContaining({label: 'Budget ancien', source: 'legacy'}),
      expect.objectContaining({label: 'Charge ancienne', source: 'legacy'}),
    ]));
    expect(reloaded.usage).toHaveLength(2);
    await expect(FinanceCategoryService.createCategory(' ', 'paw', '#347453')).rejects.toThrow();
    await expect(FinanceCategoryService.createCategory('Jardin', 'invalid', '#347453')).rejects.toThrow();
  });
});

describe('Finance legacy budgets', () => {
  it('updates matching historical rows without rewriting their category or creating duplicates', async () => {
    const weekStart = asWeekStartLocalDate('2026-12-21');
    const budget: Row = {id: 'budget-old', week_start: weekStart, category_id: ' transport ', allocated_mga: 20_000};
    budget.update = async (change: (row: Row) => void) => {change(budget); return budget;};
    const budgets = collection([budget]);
    (database.get as jest.Mock).mockReturnValue(budgets);

    const saved = await FinanceLocalService.saveWeeklyBudget({
      weekStart, categoryId: categoryIdForName('Transport'), allocatedMGA: asNonNegativeAmountMGA(30_000),
    });
    expect(saved).toMatchObject({id: 'budget-old', categoryId: ' transport ', allocatedMGA: 30_000});
    expect(budgets.create).not.toHaveBeenCalled();
    await FinanceLocalService.saveWeeklyBudget({
      weekStart, categoryId: categoryIdForName('Santé'), allocatedMGA: asNonNegativeAmountMGA(15_000),
    }, 'budget-old');
    expect(budget.category_id).toBe(categoryIdForName('Santé'));
    expect(budget.allocated_mga).toBe(15_000);
    const other: Row = {id: 'budget-other', week_start: weekStart, category_id: 'Transport', allocated_mga: 5_000};
    (budgets.query as jest.Mock).mockReturnValue({fetch: async () => [budget, other]});
    await expect(FinanceLocalService.saveWeeklyBudget({
      weekStart, categoryId: categoryIdForName('Transport'), allocatedMGA: asNonNegativeAmountMGA(1),
    }, 'budget-old')).rejects.toThrow('existe déjà');
    expect(budget.category_id).toBe(categoryIdForName('Santé'));
    expect(other.allocated_mga).toBe(5_000);
    await expect(FinanceLocalService.saveWeeklyBudget({
      weekStart, categoryId: categoryIdForName('Transport'), allocatedMGA: asNonNegativeAmountMGA(1),
    }, 'unknown')).rejects.toThrow();
  });
});
