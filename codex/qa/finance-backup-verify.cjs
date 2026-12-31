// Vérifie la structure et les références d’un export Finance de recette.
const assert = require('node:assert/strict');
const fs = require('node:fs');

const expected = [
  'financial_accounts', 'financial_transactions', 'financial_planned_transactions',
  'finance_weekly_budgets', 'finance_settings', 'financial_audit_events',
  'finance_savings_goals', 'finance_savings_allocation_events',
  'finance_planned_savings_allocations', 'finance_recurring_rules',
  'finance_activities', 'finance_activity_cycles', 'finance_cycle_headcount_events',
  'finance_cycle_sales', 'finance_sale_receipts', 'finance_cycle_costs',
  'finance_stock_items', 'finance_stock_movements', 'finance_equipment',
];
const references = {
  account_id: 'financial_accounts', source_account_id: 'financial_accounts',
  destination_account_id: 'financial_accounts', salary_account_id: 'financial_accounts',
  transaction_id: 'financial_transactions', matched_transaction_id: 'financial_transactions',
  related_transaction_id: 'financial_transactions', purchase_transaction_id: 'financial_transactions',
  recurring_rule_id: 'finance_recurring_rules', goal_id: 'finance_savings_goals',
  applied_event_id: 'finance_savings_allocation_events', reversal_of_event_id: 'finance_savings_allocation_events',
  activity_id: 'finance_activities', cycle_id: 'finance_activity_cycles', sale_id: 'finance_cycle_sales',
  planned_transaction_id: 'financial_planned_transactions', stock_item_id: 'finance_stock_items',
};

const backup = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
assert.equal(backup.format, 'notemd-finance-backup');
assert.equal(backup.formatVersion, 1);
assert.ok([9, 10, 11].includes(backup.databaseSchemaVersion));
if (backup.databaseSchemaVersion >= 10) {expected.push('finance_categories');}
if (backup.databaseSchemaVersion >= 11) {expected.push('finance_cycle_budgets');}
assert.deepEqual(Object.keys(backup.tables).sort(), [...expected].sort());
const ids = Object.fromEntries(expected.map(table => {
  const rows = backup.tables[table];
  assert.ok(Array.isArray(rows));
  const values = rows.map(row => row.id);
  assert.ok(values.every(id => typeof id === 'string' && id.length > 0));
  assert.equal(new Set(values).size, values.length, `Identifiants en double dans ${table}`);
  return [table, new Set(values)];
}));
let checked = 0;
for (const table of expected) {
  for (const row of backup.tables[table]) {
    for (const [field, target] of Object.entries(references)) {
      if (row[field] !== null && row[field] !== undefined) {
        assert.ok(ids[target].has(row[field]), `Référence absente ${table}.${field}`);
        checked++;
      }
    }
  }
}
process.stdout.write(JSON.stringify({formatVersion: 1, schemaVersion: backup.databaseSchemaVersion, tables: expected.length, references: checked,
  counts: Object.fromEntries(expected.map(table => [table, backup.tables[table].length]))}, null, 2) + '\n');
