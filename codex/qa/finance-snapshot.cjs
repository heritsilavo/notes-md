// Lit uniquement la base du paquet synthétique de recette, puis efface la copie temporaire.
const {spawnSync} = require('node:child_process');
const {DatabaseSync} = require('node:sqlite');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const packageName = 'com.notemd.dev.financerecette';

function runAdb(args, binary = false) {
  const result = spawnSync('adb', args, {encoding: binary ? null : 'utf8', timeout: 60000, maxBuffer: 64 * 1024 * 1024});
  if (result.error || result.status !== 0) {throw new Error('Lecture du paquet de recette impossible.');}
  return result.stdout;
}

if (runAdb(['shell', 'am', 'get-current-user']).trim() !== '0') {
  throw new Error('Profil Android inattendu.');
}

const files = ['notesApp.db', 'notesApp.db-wal', 'notesApp.db-shm'];
const available = new Set(runAdb(['shell', 'run-as', packageName, 'ls', '-1']).trim().split(/\r?\n/));
if (!available.has(files[0])) {throw new Error('Base de recette introuvable.');}
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'notemd-finance-qa-'));
let database;
try {
  for (const name of files.filter(file => available.has(file))) {
    fs.writeFileSync(path.join(directory, name), runAdb(['exec-out', 'run-as', packageName, 'cat', name], true));
  }
  database = new DatabaseSync(path.join(directory, files[0]), {readOnly: true});
  const all = sql => database.prepare(sql).all();
  const tables = all("SELECT name FROM sqlite_master WHERE type='table' AND (name LIKE 'finance_%' OR name LIKE 'financial_%') ORDER BY name");
  const counts = Object.fromEntries(tables.map(({name}) => [name, all(`SELECT count(*) AS n FROM ${name}`)[0].n]));
  const result = {
    version: all('PRAGMA user_version')[0].user_version,
    integrity: all('PRAGMA integrity_check')[0].integrity_check,
    counts,
    accounts: all('SELECT id, name, opening_balance_mga FROM financial_accounts ORDER BY name'),
    transactions: all('SELECT type, amount_mga, status, description, account_id, source_account_id, destination_account_id FROM financial_transactions ORDER BY occurred_at'),
    planned: all('SELECT type, amount_mga, status, description, matched_transaction_id FROM financial_planned_transactions ORDER BY due_at'),
    savings: all('SELECT event_type, amount_mga, related_transaction_id FROM finance_savings_allocation_events ORDER BY happened_at'),
    cycles: all('SELECT name, status FROM finance_activity_cycles'),
    sales: all('SELECT quantity, amount_mga, status FROM finance_cycle_sales'),
    stock: all('SELECT movement_type, quantity_milli, amount_mga FROM finance_stock_movements ORDER BY sequence'),
  };
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
} finally {
  database?.close();
  for (const name of [...files, 'notesApp.db-journal']) {
    const file = path.join(directory, name);
    if (fs.existsSync(file)) {fs.unlinkSync(file);}
  }
  fs.rmdirSync(directory);
}
