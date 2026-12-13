// Exécuter avec Node 22.13+ depuis la racine du dépôt.
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { readFileSync, mkdtempSync, rmSync } = require('node:fs')
const { join } = require('node:path')
const { tmpdir } = require('node:os')
const { DatabaseSync } = require('node:sqlite')
const ts = require('typescript')
const { stepsForMigration } = require('@nozbe/watermelondb/Schema/migrations/stepsForMigration')
const { encodeSchema, encodeMigrationSteps } = require('@nozbe/watermelondb/adapters/sqlite/encodeSchema')

function loadSource(source) {
  const result = {}
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  new Function('exports', 'require', js)(result, require)
  return result
}

const old = loadSource(execFileSync('git', ['show', 'c598c88:src/database/schema.ts'], { encoding: 'utf8' }))
const { schema } = loadSource(readFileSync('src/database/schema.ts', 'utf8'))
const { migrations } = loadSource(readFileSync('src/database/migrations.ts', 'utf8'))
assert.equal(old.schema.version, 5)
assert.equal(schema.version, 6)
const steps = stepsForMigration({ migrations, fromVersion: 5, toVersion: 6 })
assert.deepEqual(steps.map(step => step.schema.name), ['roadmaps', 'roadmap_nodes'])
for (const step of steps) assert.deepEqual(step.schema, schema.tables[step.schema.name])

const dir = mkdtempSync(join(tmpdir(), 'notemd-v6-'))
const file = join(dir, 'fixture.sqlite')
const fresh = new DatabaseSync(':memory:')
let db = new DatabaseSync(file)
const snapshot = () => ['notes', 'waiting_action'].map(table =>
  db.prepare('SELECT * FROM ' + table + ' ORDER BY id').all())
const structure = database => database.prepare(
  "SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY name"
).all()

try {
  fresh.exec(encodeSchema(schema))
  db.exec(encodeSchema(old.schema))
  db.exec(`PRAGMA user_version = 5;
    INSERT INTO notes (id, _status, _changed, supabase_id, nom_note, contenu_note, synced)
      VALUES ('local', 'updated', 'contenu_note', 'remote', 'Essai', '# Hors ligne', 0);
    INSERT INTO waiting_action (id, _status, _changed, type_action, note, time)
      VALUES ('job', 'created', '', 'update', '{"id":"local","supabase_id":"remote"}', 123);`)
  const before = snapshot()
  db.exec('BEGIN; ' + encodeMigrationSteps(steps) + '; PRAGMA user_version = 6; COMMIT;')
  assert.deepEqual(structure(db), structure(fresh))
  db.exec(`INSERT INTO roadmaps (id, _status, _changed, title) VALUES ('r', 'created', '', 'Test');
    INSERT INTO roadmap_nodes (id, _status, _changed, roadmap_id, "order", status)
      VALUES ('n', 'created', '', 'r', 0, 'locked');`)
  db.close()
  db = new DatabaseSync(file)
  assert.equal(db.prepare('PRAGMA user_version').get().user_version, 6)
  assert.deepEqual(snapshot(), before)
  assert.equal(db.prepare('SELECT count(*) AS n FROM roadmap_nodes JOIN roadmaps ON roadmaps.id = roadmap_id').get().n, 1)
  assert.deepEqual(stepsForMigration({ migrations, fromVersion: 6, toVersion: 6 }), [])
  console.log('OK v5 -> v6 : structure, note, file, roadmap et étape après réouverture')
} finally {
  db.close()
  fresh.close()
  rmSync(dir, { recursive: true, force: true })
}
