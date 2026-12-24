jest.mock('../src/database', () => ({
  database: {
    get: jest.fn(),
    write: jest.fn(async (operation: () => Promise<unknown> | unknown) => operation()),
  },
}));

import {database} from '../src/database';
import {FinanceLocalService} from '../src/modules/finance/infrastructure/finance-local-service';

describe('FinanceLocalService planned payment', () => {
  it('creates one effective transaction and links it when a planned operation is paid twice', async () => {
    const planned = {
      id: 'planned-1',
      due_at: new Date('2026-12-24T21:00:00.000Z'),
      amount_mga: 30_000,
      type: 'expense',
      account_id: 'cash-1',
      category_id: 'farm-charcoal',
      description: 'Charbon',
      status: 'planned',
      matched_transaction_id: null as string | null,
      async update(mutator: (value: typeof planned) => void) {
        mutator(planned);
        return planned;
      },
    };
    const transactions = new Map<string, Record<string, unknown>>();
    const transactionCollection = {
      create: jest.fn(async (mutator: (value: Record<string, unknown>) => void) => {
        const model: Record<string, unknown> = {id: 'transaction-1'};
        mutator(model);
        transactions.set(model.id as string, model);
        return model;
      }),
      find: jest.fn(async (id: string) => transactions.get(id)),
      query: jest.fn(() => ({fetch: jest.fn(async () => [...transactions.values()])})),
    };
    const plannedCollection = {find: jest.fn(async () => planned)};
    const auditCollection = {create: jest.fn(async () => undefined)};
    const accountCollection = {find: jest.fn(async () => ({
      id: 'cash-1',
      name: 'Cash',
      kind: 'cash',
      opening_balance_mga: null,
      opening_at: null,
      active: true,
    }))};
    const allocationEventCollection = {query: jest.fn(() => ({fetch: jest.fn(async () => [])}))};
    const get = database.get as jest.Mock;
    get.mockImplementation((table: string) => {
      if (table === 'financial_accounts') {
        return accountCollection;
      }
      if (table === 'financial_planned_transactions') {
        return plannedCollection;
      }
      if (table === 'financial_transactions') {
        return transactionCollection;
      }
      if (table === 'finance_savings_allocation_events') {
        return allocationEventCollection;
      }
      if (table === 'finance_savings_goals') {
        return {find: jest.fn(async (id: string) => ({id}))};
      }
      if (table === 'financial_audit_events') {
        return auditCollection;
      }
      throw new Error(`Unexpected table ${table}`);
    });

    const first = await FinanceLocalService.markPlannedAsPaid(
      'planned-1',
      '2026-12-25T08:00:00.000Z',
    );
    const second = await FinanceLocalService.markPlannedAsPaid(
      'planned-1',
      '2026-12-25T09:00:00.000Z',
    );

    expect(transactionCollection.create).toHaveBeenCalledTimes(1);
    expect(planned.status).toBe('paid');
    expect(planned.matched_transaction_id).toBe('transaction-1');
    expect(first).toEqual(second);
    expect(first).toMatchObject({
      type: 'expense',
      accountId: 'cash-1',
      amountMGA: 30_000,
      status: 'effective',
    });
    expect(auditCollection.create).toHaveBeenCalledTimes(1);
    expect(accountCollection.find).toHaveBeenCalledTimes(2);
  });
});

describe('FinanceLocalService account opening', () => {
  it('confirms an unknown opening once without overwriting an existing balance', async () => {
    const account = {
      id: 'cash-1', name: 'Cash', kind: 'cash', active: true,
      opening_balance_mga: null as number | null,
      opening_at: null as Date | null,
      async update(mutator: (model: typeof account) => void) {
        mutator(account);
        return account;
      },
    };
    const find = jest.fn(async () => account);
    (database.get as jest.Mock).mockReturnValue({find});

    await expect(FinanceLocalService.confirmAccountOpeningBalance({
      accountId: account.id, openingBalanceMGA: -1, openingAt: '2026-12-24T08:00:00.000Z',
    })).rejects.toThrow();
    expect(find).not.toHaveBeenCalled();

    const confirmed = await FinanceLocalService.confirmAccountOpeningBalance({
      accountId: account.id, openingBalanceMGA: 12000, openingAt: '2026-12-24T08:00:00.000Z',
    });
    expect(confirmed).toMatchObject({openingBalanceMGA: 12000, openingAt: '2026-12-24T08:00:00.000Z'});
    await expect(FinanceLocalService.confirmAccountOpeningBalance({
      accountId: account.id, openingBalanceMGA: 15000, openingAt: '2026-12-24T09:00:00.000Z',
    })).rejects.toThrow('déjà renseigné');
    expect(account.opening_balance_mga).toBe(12000);
  });
});
