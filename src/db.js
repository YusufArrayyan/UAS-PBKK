const { DatabaseSync } = require('node:sqlite');
const { readFileSync, readdirSync } = require('node:fs');
const path = require('node:path');

function transaction(db, work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function open(file) {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');
  const dir = path.join(__dirname, '../migrations');
  transaction(db, () => {
    db.exec('CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)');
    // Nomor migrasi tetap sama meski judul berkas berubah.
    const applied = new Set(db.prepare('SELECT name FROM migrations').all()
      .map(row => row.name.split(/[ _]/)[0]));
    const seen = new Set();
    for (const name of readdirSync(dir).filter(n => n.endsWith('.sql')).sort()) {
      const version = name.split(/[ _]/)[0];
      if (!/^\d{3}$/.test(version) || seen.has(version)) throw Error('Nomor migrasi tidak valid: ' + name);
      seen.add(version);
      if (applied.has(version)) continue;
      db.exec(readFileSync(path.join(dir, name), 'utf8'));
      db.prepare('INSERT INTO migrations VALUES (?)').run(name);
    }
  });
  return db;
}

module.exports = { open, transaction };
