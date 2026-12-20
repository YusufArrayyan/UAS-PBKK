const fs = require('node:fs');
const { randomBytes } = require('node:crypto');
const { open, transaction } = require('./db');
const { hash } = require('./password');

function seed(db, accounts) {
  transaction(db, () => {
    for (const [email, password] of Object.entries(accounts)) {
      const name = email.split('@')[0];
      db.prepare('INSERT INTO users(name,email,password_hash,role) VALUES (?,?,?,?) ON CONFLICT(email) DO NOTHING')
        .run(name, email, hash(password), name === 'admin' ? 'admin' : 'anggota');
    }
    db.exec(`INSERT INTO items(name,stock,rental_fee) VALUES
      ('Proyektor',2,50000),('Tripod',5,15000),('Mikrofon',3,20000),('Kamera',0,75000)
      ON CONFLICT(name) DO UPDATE SET rental_fee=CASE WHEN items.rental_fee=0 THEN excluded.rental_fee ELSE items.rental_fee END`);
  });
}

function localDb() {
  fs.mkdirSync('data', { recursive: true });
  return open('data/ukm.sqlite');
}

if (require.main === module) {
  const db = localDb();
  console.log('Migrasi selesai.');
  if (process.argv[2] === 'seed') {
    const file = 'data/demo.json';
    if (!fs.existsSync(file)) {
      if (db.prepare('SELECT 1 FROM users LIMIT 1').get()) {
        throw new Error('Akun sudah ada. Pulihkan data/demo.json dari salinan lokal.');
      }
      const accounts = Object.fromEntries(['admin','andi','sari'].map(name =>
        [name + '@ukm.test', randomBytes(12).toString('base64url')]));
      fs.writeFileSync(file, JSON.stringify(accounts, null, 2), { flag: 'wx', mode: 0o600 });
    }
    seed(db, JSON.parse(fs.readFileSync(file, 'utf8')));
    console.log('Data contoh siap. Kredensial lokal di ' + file);
  }
  db.close();
}

module.exports = { seed, localDb };
