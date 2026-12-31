import {schema} from '../../../database/schema';

export const FINANCE_BACKUP_FORMAT = 'notemd-finance-backup';
export const FINANCE_BACKUP_FORMAT_VERSION = 1;

export const FINANCE_TABLES = [
  'financial_accounts',
  'financial_transactions',
  'financial_planned_transactions',
  'finance_weekly_budgets',
  'finance_cycle_budgets',
  'finance_settings',
  'financial_audit_events',
  'finance_savings_goals',
  'finance_savings_allocation_events',
  'finance_planned_savings_allocations',
  'finance_recurring_rules',
  'finance_categories',
  'finance_activities',
  'finance_activity_cycles',
  'finance_cycle_headcount_events',
  'finance_cycle_sales',
  'finance_sale_receipts',
  'finance_cycle_costs',
  'finance_stock_items',
  'finance_stock_movements',
  'finance_equipment',
] as const;

export type FinanceTableName = typeof FINANCE_TABLES[number];
export type BackupRecord = Record<string, unknown> & {id: string};
export type FinanceBackupTables = Record<FinanceTableName, BackupRecord[]>;
export type FinanceBackup = {
  exportedAt: string;
  databaseSchemaVersion: number;
  tables: FinanceBackupTables;
};

// Premier schéma exporté : toutes les autres tables existaient déjà.
const OLDEST_SCHEMA_VERSION = 9;
const TABLE_ADDED_IN: Partial<Record<FinanceTableName, number>> = {
  finance_categories: 10,
  finance_cycle_budgets: 11,
};

const REFERENCES: Record<string, FinanceTableName> = {
  account_id: 'financial_accounts',
  source_account_id: 'financial_accounts',
  destination_account_id: 'financial_accounts',
  salary_account_id: 'financial_accounts',
  transaction_id: 'financial_transactions',
  matched_transaction_id: 'financial_transactions',
  related_transaction_id: 'financial_transactions',
  purchase_transaction_id: 'financial_transactions',
  planned_transaction_id: 'financial_planned_transactions',
  recurring_rule_id: 'finance_recurring_rules',
  goal_id: 'finance_savings_goals',
  applied_event_id: 'finance_savings_allocation_events',
  reversal_of_event_id: 'finance_savings_allocation_events',
  activity_id: 'finance_activities',
  cycle_id: 'finance_activity_cycles',
  sale_id: 'finance_cycle_sales',
  stock_item_id: 'finance_stock_items',
};

// Valeurs que le domaine refuse à la lecture : les accepter rendrait Finance inutilisable.
const ALLOWED_VALUES: Partial<Record<FinanceTableName, Record<string, readonly string[]>>> = {
  financial_accounts: {kind: ['cash', 'bank', 'mobile-money', 'business', 'custom']},
  financial_transactions: {
    type: ['income', 'expense', 'transfer', 'adjustment'],
    status: ['effective', 'cancelled'],
  },
  financial_planned_transactions: {
    type: ['income', 'expense'],
    status: ['planned', 'paid', 'cancelled', 'skipped'],
  },
  finance_savings_goals: {kind: ['emergency', 'project', 'custom']},
  finance_savings_allocation_events: {
    event_type: ['opening', 'contribution', 'release', 'reallocation-in', 'reallocation-out', 'reversal'],
  },
  finance_recurring_rules: {cadence: ['weekly', 'monthly']},
  finance_activities: {kind: ['livestock', 'other']},
  finance_activity_cycles: {status: ['preparation', 'active', 'closed']},
  finance_cycle_headcount_events: {
    event_type: ['opening', 'addition', 'sale', 'mortality', 'other-exit', 'correction-increase', 'correction-decrease'],
  },
  finance_stock_movements: {
    movement_type: ['opening', 'purchase', 'consumption', 'adjustment-in', 'adjustment-out'],
  },
};

const POSITIVE_AMOUNT_TABLES: readonly FinanceTableName[] = [
  'financial_transactions',
  'financial_planned_transactions',
];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function damaged(detail: string): Error {
  return new Error(`Cette sauvegarde est incomplète ou abîmée (${detail}). Tes données n’ont pas été modifiées.`);
}

function parseRow(table: FinanceTableName, value: unknown): BackupRecord {
  if (!isObject(value) || typeof value.id !== 'string' || value.id === '') {
    throw damaged(`${table} : identifiant manquant`);
  }
  const row: BackupRecord = {id: value.id};
  for (const [name, column] of Object.entries(schema.tables[table].columns)) {
    const cell = value[name] ?? null;
    if (cell === null) {
      if (!column.isOptional) {
        throw damaged(`${table}.${name} manquant`);
      }
    } else if (typeof cell !== column.type) {
      throw damaged(`${table}.${name} invalide`);
    } else if (typeof cell === 'number' && !Number.isFinite(cell)) {
      throw damaged(`${table}.${name} invalide`);
    } else if (name.endsWith('_mga') && !Number.isSafeInteger(cell)) {
      throw damaged(`${table}.${name} invalide`);
    }
    const allowed = ALLOWED_VALUES[table]?.[name];
    if (allowed && !allowed.includes(cell as string)) {
      throw damaged(`${table}.${name} inconnu`);
    }
    row[name] = cell;
  }
  if (POSITIVE_AMOUNT_TABLES.includes(table) && (row.amount_mga as number) <= 0) {
    throw damaged(`${table}.amount_mga invalide`);
  }
  if (table === 'financial_transactions') {
    const complete = row.type === 'transfer'
      ? row.source_account_id && row.destination_account_id && row.source_account_id !== row.destination_account_id
      : row.account_id;
    if (!complete) {
      throw damaged(`${table} : compte manquant`);
    }
  }
  return row;
}

/** Valide entièrement le fichier avant toute écriture : une sauvegarde est restaurée en entier ou pas du tout. */
export function parseFinanceBackup(text: string): FinanceBackup {
  let source: unknown;
  try {
    source = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('Ce fichier n’est pas une sauvegarde Finance NoteMD.');
  }
  if (!isObject(source) || source.format !== FINANCE_BACKUP_FORMAT) {
    throw new Error('Ce fichier n’est pas une sauvegarde Finance NoteMD.');
  }
  const version = source.databaseSchemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < OLDEST_SCHEMA_VERSION) {
    throw damaged('version inconnue');
  }
  if (source.formatVersion !== FINANCE_BACKUP_FORMAT_VERSION || version > schema.version) {
    throw new Error('Cette sauvegarde vient d’une version plus récente de NoteMD. Mets l’application à jour, puis réessaie.');
  }
  if (typeof source.exportedAt !== 'string' || Number.isNaN(Date.parse(source.exportedAt))) {
    throw damaged('date d’export invalide');
  }
  if (!isObject(source.tables)) {
    throw damaged('données absentes');
  }

  const tables = {} as FinanceBackupTables;
  const ids = {} as Record<FinanceTableName, Set<string>>;
  for (const table of FINANCE_TABLES) {
    const rows = source.tables[table];
    if (rows === undefined && version < (TABLE_ADDED_IN[table] ?? 0)) {
      tables[table] = [];
    } else if (Array.isArray(rows)) {
      tables[table] = rows.map(row => parseRow(table, row));
    } else {
      throw damaged(`${table} absente`);
    }
    ids[table] = new Set(tables[table].map(row => row.id));
    if (ids[table].size !== tables[table].length) {
      throw damaged(`${table} : identifiants en double`);
    }
  }
  for (const table of FINANCE_TABLES) {
    for (const row of tables[table]) {
      for (const [field, target] of Object.entries(REFERENCES)) {
        const reference = row[field];
        if (reference && !ids[target].has(reference as string)) {
          throw damaged(`${table}.${field} sans correspondance`);
        }
      }
    }
  }
  return {exportedAt: source.exportedAt, databaseSchemaVersion: version, tables};
}
