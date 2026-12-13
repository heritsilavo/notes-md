// Prepare a disposable v5 database, then inspect the copy migrated by Android.
const assert = require('node:assert/strict')
const {execFileSync} = require('node:child_process')
const {existsSync} = require('node:fs')
const {DatabaseSync} = require('node:sqlite')
const ts = require('typescript')
const {encodeSchema} = require('@nozbe/watermelondb/adapters/sqlite/encodeSchema')

function loadSchema(source) {
  const exports = {}
  const javascript = ts.transpileModule(source, {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020},
  }).outputText
  new Function('exports', 'require', javascript)(exports, require)
  return exports.schema
}

const [mode, file] = process.argv.slice(2)
assert.ok(['prepare', 'verify', 'verify-relations'].includes(mode) && file,
  'Usage: node scripts/check-android-migration-v6.cjs prepare|verify|verify-relations FILE')

if (mode === 'prepare') {
  const schema = loadSchema(execFileSync('git',
    ['show', 'c598c88:src/database/schema.ts'], {encoding: 'utf8'}))
  assert.equal(schema.version, 5)
  assert.ok(!existsSync(file), 'Le fichier de test existe déjà')
  const db = new DatabaseSync(file)
  try {
    db.exec(encodeSchema(schema))
    db.exec('PRAGMA user_version = 5')
    db.prepare(`INSERT INTO notes
      (id, _status, _changed, supabase_id, nom_note, contenu_note,
       categorie, synced, date_creation, date_heure_note, visible_pour_date_seulement,
       typenote, status, user_id, parents, enfants)
      VALUES (?, 'synced', '', ?, ?, ?, '[]', 1, ?, ?, 0,
              'note', 'synced', '', '[]', '[]')`)
      .run('qa-local-note', 'qa-remote-note', 'Migration QA', '# Données conservées',
        1765584000000, 1765584000000)
    db.prepare(`INSERT INTO waiting_action
      (id, _status, _changed, type_action, note, time)
      VALUES (?, 'created', '', 'qa-pending', '{}', ?)`)
      .run('qa-pending-action', 1765584000000)
  } finally {
    db.close()
  }
  console.log('Base v5 de test préparée')
} else {
  const db = new DatabaseSync(file, {readOnly: true})
  try {
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok')
    assert.equal(db.prepare('PRAGMA user_version').get().user_version, 6)
    assert.deepEqual(db.prepare(`SELECT name FROM sqlite_master
      WHERE type = 'table' AND name IN ('roadmaps', 'roadmap_nodes') ORDER BY name`).all()
      .map(row => row.name), ['roadmap_nodes', 'roadmaps'])
    const note = db.prepare('SELECT id, supabase_id, nom_note, contenu_note FROM notes WHERE id = ?')
      .get('qa-local-note')
    assert.deepEqual({...note}, {
      id: 'qa-local-note', supabase_id: 'qa-remote-note',
      nom_note: 'Migration QA', contenu_note: '# Données conservées',
    })
    assert.equal(db.prepare('SELECT count(*) AS count FROM waiting_action WHERE id = ?')
      .get('qa-pending-action').count, 1)
    if (mode === 'verify-relations') {
      const roadmap = db.prepare('SELECT id FROM roadmaps WHERE title = ?').get('QAdeps1213')
      assert.ok(roadmap)
      const nodes = db.prepare(`SELECT title, status, dependencies FROM roadmap_nodes
        WHERE roadmap_id = ? ORDER BY "order"`).all(roadmap.id)
      assert.equal(nodes.length, 1)
      assert.equal(nodes[0].title, 'Beta')
      assert.equal(nodes[0].status, 'unlocked')
      assert.deepEqual(JSON.parse(nodes[0].dependencies), [])
    }
    console.log('Migration Android v5 vers v6 validée, note et opération conservées')
  } finally {
    db.close()
  }
}
