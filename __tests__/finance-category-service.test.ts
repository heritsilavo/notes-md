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
      finance_cycle_budgets: collection([{category_id: 'Budget du cycle'}]),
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
      expect.objectContaining({label: 'Budget du cycle', source: 'legacy'}),
      expect.objectContaining({label: 'Charge ancienne', source: 'legacy'}),
    ]));
    expect(reloaded.usage).toHaveLength(2);
    await expect(FinanceCategoryService.createCategory(' ', 'paw', '#347453')).rejects.toThrow();
    await expect(FinanceCategoryService.createCategory('Jardin', 'invalid', '#347453')).rejects.toThrow();
  });
});

describe('Finance pay cycle budgets', () => {
  const row = (values: Row): Row => {
    const target: Row = {...values};
    target.update = async (change: (item: Row) => void) => {change(target); return target;};
    return target;
  };

  function mockBudgets(rows: Row[]) {
    const budgets = {
      ...collection(rows),
      // Les requêtes du service filtrent toujours sur une seule colonne.
      query: jest.fn((clause: any) => ({
        fetch: async () => rows.filter(item => item[clause.left] === clause.comparison.right.value),
      })),
      prepareCreate: jest.fn((mutate: (item: Row) => void) => {
        const created: Row = {id: `copy-${rows.length + 1}`};
        mutate(created);
        rows.push(created);
        return created;
      }),
    };
    (database.get as jest.Mock).mockReturnValue(budgets);
    (database as any).batch = jest.fn(async () => undefined);
    return budgets;
  }

  const input = (cycleKey: string, name: string, amount: number) => ({
    cycleKey, categoryId: categoryIdForName(name), allocatedMGA: asNonNegativeAmountMGA(amount),
  });

  it('creates and edits an envelope, and refuses duplicates in the same cycle only', async () => {
    const rows = [row({id: 'transport', cycle_key: '2026-12', category_id: ' transport ', allocated_mga: 20_000})];
    mockBudgets(rows);

    await expect(FinanceLocalService.saveCycleBudget(input('2026-12', 'Transport', 1))).rejects.toThrow('existe déjà');
    expect(rows[0].allocated_mga).toBe(20_000);
    await FinanceLocalService.saveCycleBudget(input('2027-01', 'Transport', 5_000));
    expect(rows).toHaveLength(2);

    const edited = await FinanceLocalService.saveCycleBudget(input('2026-12', 'Santé', 15_000), 'transport');
    expect(edited).toMatchObject({id: 'transport', cycleKey: '2026-12', allocatedMGA: 15_000});
    await expect(FinanceLocalService.saveCycleBudget(input('2027-01', 'Santé', 1), 'transport')).rejects.toThrow('cycle sélectionné');
    await expect(FinanceLocalService.saveCycleBudget(input('2026-13', 'Santé', 1))).rejects.toThrow('AAAA-MM');
  });

  it('copies missing envelopes without overwriting the target cycle', async () => {
    const rows = [
      row({id: 'a', cycle_key: '2026-12', category_id: 'Transport', allocated_mga: 20_000}),
      row({id: 'b', cycle_key: '2026-12', category_id: 'Santé', allocated_mga: 10_000}),
      row({id: 'c', cycle_key: '2027-01', category_id: 'transport', allocated_mga: 99_000}),
    ];
    mockBudgets(rows);

    await expect(FinanceLocalService.copyCycleBudgets('2026-12', '2027-01')).resolves.toBe(1);
    expect(rows.filter(item => item.cycle_key === '2027-01').map(item => [item.category_id, item.allocated_mga]))
      .toEqual([['transport', 99_000], ['Santé', 10_000]]);
    await expect(FinanceLocalService.copyCycleBudgets('2026-12', '2027-01')).resolves.toBe(0);
  });
});
