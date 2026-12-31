import {NativeModules} from 'react-native';
import type Model from '@nozbe/watermelondb/Model';
import {database} from '../../../database';
import {schema} from '../../../database/schema';

const FINANCE_TABLES = [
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

type FinanceTableName = typeof FINANCE_TABLES[number];
type BackupRecord = Record<string, unknown> & {id: string};

type FinanceBackupExportNativeModule = {
  exportJson(fileName: string, json: string): Promise<boolean>;
};

function makeBackupFileName(date: Date): string {
  const stamp = date.toISOString().replace(/[:.]/g, '-');
  return `notemd-finance-backup-${stamp}.json`;
}

async function readFinanceTables(): Promise<Record<FinanceTableName, BackupRecord[]>> {
  return database.write(async () => {
    const tables = {} as Record<FinanceTableName, BackupRecord[]>;

    for (const tableName of FINANCE_TABLES) {
      const tableSchema = schema.tables[tableName];
      const columnNames = Object.keys(tableSchema.columns);
      const models = await database.get<Model>(tableName).query().fetch();

      tables[tableName] = models.map(model => {
        const raw = model._raw as unknown as Record<string, unknown>;
        const record: BackupRecord = {id: model.id};
        for (const columnName of columnNames) {
          record[columnName] = raw[columnName] ?? null;
        }
        return record;
      });
    }

    return tables;
  });
}

export const FinanceBackupService = {
  async exportBackup(): Promise<'saved' | 'cancelled'> {
    const nativeModule = NativeModules.FinanceBackupExport as
      | FinanceBackupExportNativeModule
      | undefined;
    if (!nativeModule) {
      throw new Error('L’export de sauvegarde Finance n’est disponible que sur Android.');
    }

    const exportedAt = new Date();
    const tables = await readFinanceTables();
    const backup = {
      format: 'notemd-finance-backup',
      formatVersion: 1,
      databaseSchemaVersion: schema.version,
      exportedAt: exportedAt.toISOString(),
      tables,
    };
    const saved = await nativeModule.exportJson(
      makeBackupFileName(exportedAt),
      JSON.stringify(backup, null, 2),
    );
    return saved ? 'saved' : 'cancelled';
  },
};
