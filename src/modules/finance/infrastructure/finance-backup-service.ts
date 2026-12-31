import {NativeModules} from 'react-native';
import type Model from '@nozbe/watermelondb/Model';
import {database} from '../../../database';
import {schema} from '../../../database/schema';
import {
  FINANCE_BACKUP_FORMAT,
  FINANCE_BACKUP_FORMAT_VERSION,
  FINANCE_TABLES,
  parseFinanceBackup,
} from './finance-backup-format';
import type {BackupRecord, FinanceBackup, FinanceTableName} from './finance-backup-format';

export type {FinanceBackup} from './finance-backup-format';

type FinanceBackupExportNativeModule = {
  exportJson(fileName: string, json: string): Promise<boolean>;
  openJson?(): Promise<string | null>;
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
      format: FINANCE_BACKUP_FORMAT,
      formatVersion: FINANCE_BACKUP_FORMAT_VERSION,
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

  /** Fait choisir un fichier et le valide, sans rien modifier. Rend null si l’utilisateur annule. */
  async pickBackup(): Promise<FinanceBackup | null> {
    const nativeModule = NativeModules.FinanceBackupExport as
      | FinanceBackupExportNativeModule
      | undefined;
    if (!nativeModule?.openJson) {
      throw new Error('La restauration Finance n’est pas disponible dans cette version de l’application.');
    }
    const text = await nativeModule.openJson();
    return text === null ? null : parseFinanceBackup(text);
  },

  /** Remplace toutes les données Finance par celles de la sauvegarde. Notes et Roadmaps ne sont pas touchées. */
  async restoreBackup(backup: FinanceBackup): Promise<void> {
    await database.write(async () => {
      const removed: Model[] = [];
      const created: Model[] = [];
      for (const tableName of FINANCE_TABLES) {
        const collection = database.get<Model>(tableName);
        const current = await collection.query().fetch();
        removed.push(...current.map(model => model.prepareDestroyPermanently()));
        created.push(...backup.tables[tableName].map(row => collection.prepareCreateFromDirtyRaw(row)));
      }
      // Un seul batch, donc une seule transaction SQLite : tout est remplacé, ou rien ne l’est.
      // Les suppressions passent d’abord, car la sauvegarde peut reprendre les mêmes identifiants.
      try {
        await database.batch([...removed, ...created]);
      } catch {
        throw new Error('La restauration a échoué et tes données n’ont pas été modifiées. Redémarre l’application avant de réessayer.');
      }
    });
  },
};
