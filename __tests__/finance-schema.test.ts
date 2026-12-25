import {migrations} from '../src/database/migrations';
import {schema} from '../src/database/schema';

describe('Finance WatermelonDB schema', () => {
  it('adds Finance categories in schema version 10 without replacing existing tables', () => {
    expect(schema.version).toBe(10);
    expect(Object.keys(schema.tables)).toEqual(
      expect.arrayContaining([
        'notes',
        'waiting_action',
        'roadmaps',
        'roadmap_nodes',
        'financial_accounts',
        'financial_transactions',
        'financial_planned_transactions',
        'finance_weekly_budgets',
        'finance_settings',
        'financial_audit_events',
        'finance_activities',
        'finance_activity_cycles',
        'finance_cycle_headcount_events',
        'finance_cycle_sales',
        'finance_sale_receipts',
        'finance_cycle_costs',
        'finance_stock_items',
        'finance_stock_movements',
        'finance_equipment',
        'finance_categories',
      ]),
    );
  });

  it('keeps the v6 migration and appends contiguous migrations through v10', () => {
    expect(migrations.sortedMigrations.map(migration => migration.toVersion)).toEqual([6, 7, 8, 9, 10]);
    expect(migrations.minVersion).toBe(5);
    expect(migrations.maxVersion).toBe(10);
  });

  it('adds only the category table when upgrading v9 to v10', () => {
    const migration = migrations.sortedMigrations.find(item => item.toVersion === 10);
    expect(migration?.steps).toEqual([
      expect.objectContaining({type: 'create_table', schema: expect.objectContaining({name: 'finance_categories'})}),
    ]);
  });
});
