jest.mock('../src/database', () => {
  const {Database} = require('@nozbe/watermelondb');
  const {default: LokiJSAdapter} = require('@nozbe/watermelondb/adapters/lokijs');
  const {LokiMemoryAdapter} = require('lokijs');
  const {schema: appSchema} = require('../src/database/schema');
  const {default: Model} = require('@nozbe/watermelondb/Model');
  const adapter = new LokiJSAdapter({
    schema: appSchema,
    dbName: 'finance-backup-test',
    useWebWorker: false,
    useIncrementalIndexedDB: false,
    extraLokiOptions: {autosave: false},
    _testLokiAdapter: new LokiMemoryAdapter(),
  });
  // LokiJS crée avant de supprimer ; SQLite exécute les opérations dans l’ordre reçu, ce que ce découpage reproduit.
  const batch = adapter.batch.bind(adapter);
  adapter.batch = (operations: [string][], callback: (result: any) => void) => {
    const removals = operations.filter(([type]) => type === 'destroyPermanently');
    const others = operations.filter(([type]) => type !== 'destroyPermanently');
    batch(removals, (result: any) => (result.error ? callback(result) : batch(others, callback)));
  };
  const modelClasses = Object.keys(appSchema.tables).map(table => {
    class TableModel extends Model {}
    (TableModel as unknown as {table: string}).table = table;
    return TableModel;
  });
  return {database: new Database({adapter, modelClasses})};
});

import {NativeModules} from 'react-native';
import {database} from '../src/database';
import {schema} from '../src/database/schema';
import {FINANCE_TABLES, parseFinanceBackup} from '../src/modules/finance/infrastructure/finance-backup-format';
import {FinanceBackupService} from '../src/modules/finance/infrastructure/finance-backup-service';

const account = {id: 'cash', name: 'Espèces', kind: 'cash', opening_balance_mga: 5000, opening_at: 1, active: true};
const expense = {
  id: 'tx', type: 'expense', occurred_at: 2, amount_mga: 1200, status: 'effective', account_id: 'cash',
  source_account_id: null, destination_account_id: null, direction: null, category_id: 'Transport',
  description: 'Bus', justification: null,
};

function makeBackup(change: (backup: any) => void = () => {}): string {
  const tables: Record<string, unknown[]> = Object.fromEntries(FINANCE_TABLES.map(table => [table, []]));
  tables.financial_accounts = [{...account}];
  tables.financial_transactions = [{...expense}];
  const backup = {
    format: 'notemd-finance-backup', formatVersion: 1, databaseSchemaVersion: schema.version,
    exportedAt: '2026-12-31T10:00:00.000Z', tables,
  };
  change(backup);
  return JSON.stringify(backup);
}

async function rows(table: string) {
  return (await database.get(table).query().fetch()).map(model => model._raw as any);
}

describe('Finance backup validation', () => {
  it('covers every Finance table of the schema', () => {
    const financeTables = Object.keys(schema.tables).filter(table => /^financ/.test(table));
    expect([...FINANCE_TABLES].sort()).toEqual(financeTables.sort());
  });

  it('accepts older backups without the tables added since', () => {
    const backup = parseFinanceBackup(makeBackup(value => {
      value.databaseSchemaVersion = 9;
      delete value.tables.finance_categories;
      delete value.tables.finance_cycle_budgets;
    }));
    expect(backup.tables.finance_cycle_budgets).toEqual([]);
    expect(backup.tables.financial_transactions).toEqual([expense]);
  });

  it.each<[string, (backup: any) => void, RegExp]>([
    ['another format', value => {value.format = 'other';}, /pas une sauvegarde/],
    ['a newer schema', value => {value.databaseSchemaVersion = schema.version + 1;}, /plus récente/],
    ['a missing table', value => {delete value.tables.finance_cycle_budgets;}, /absente/],
    ['a duplicated id', value => {value.tables.financial_accounts.push({...account});}, /double/],
    ['a missing account', value => {value.tables.financial_accounts = [];}, /sans correspondance/],
    ['a decimal amount', value => {value.tables.financial_transactions[0].amount_mga = 1.5;}, /invalide/],
    ['a wrong type', value => {value.tables.financial_accounts[0].active = 'yes';}, /invalide/],
    ['an unknown status', value => {value.tables.financial_transactions[0].status = 'x';}, /inconnu/],
    ['an operation without account', value => {value.tables.financial_transactions[0].account_id = null;}, /compte manquant/],
  ])('rejects %s', (_name, change, message) => {
    expect(() => parseFinanceBackup(makeBackup(change))).toThrow(message);
  });

  it('rejects a file that is not JSON', () => {
    expect(() => parseFinanceBackup('bonjour')).toThrow(/pas une sauvegarde/);
  });
});

describe('Finance backup restore', () => {
  it('replaces Finance data, keeps shared ids and leaves notes untouched', async () => {
    await database.write(async () => {
      await database.batch([
        database.get('financial_accounts').prepareCreateFromDirtyRaw({...account, name: 'Ancien nom'}),
        database.get('financial_accounts').prepareCreateFromDirtyRaw({...account, id: 'other', name: 'À retirer'}),
        database.get('notes').prepareCreateFromDirtyRaw({id: 'note'}),
      ]);
    });

    await FinanceBackupService.restoreBackup(parseFinanceBackup(makeBackup()));

    expect(await rows('financial_accounts')).toEqual([expect.objectContaining(account)]);
    expect(await rows('financial_transactions')).toEqual([expect.objectContaining(expense)]);
    expect((await rows('notes')).map(row => row.id)).toEqual(['note']);
  });

  it('exports a file that restores identically', async () => {
    let exported = '';
    NativeModules.FinanceBackupExport = {
      exportJson: async (_name: string, json: string) => {exported = json; return true;},
      openJson: async () => exported,
    };
    await FinanceBackupService.exportBackup();
    const backup = await FinanceBackupService.pickBackup();
    expect(backup?.tables).toEqual(JSON.parse(exported).tables);
    expect(backup?.tables.financial_accounts).toEqual([account]);
  });

  it('changes nothing when the choice is cancelled', async () => {
    NativeModules.FinanceBackupExport = {openJson: async () => null};
    expect(await FinanceBackupService.pickBackup()).toBeNull();
  });
});
