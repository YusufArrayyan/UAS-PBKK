const express = require('express');
const { auth, admin, sessionKey } = require('./auth');
const { transaction } = require('./db');
const { check, id, number, today, day, peak, itemById, validateLoan } = require('./rules');

function createApp(db) {
  const app = express();
  if (process.env.VERCEL === '1') app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((req,res,next) => {
    res.set('Cache-Control','no-store');
    if (!['GET','HEAD'].includes(req.method)) {
      check(!req.headers.origin || req.headers.origin === req.protocol + '://' + req.get('host'),
        403, 'Asal permintaan tidak diizinkan.');
    }
    next();
  });
  app.use(express.json({ limit: '16kb' }), sessionKey);
  app.use(express.static(require('node:path').join(__dirname, '../public')));
  app.get('/api/catalog', (req,res) => res.json(db.prepare('SELECT id,name,stock FROM items ORDER BY stock=0,id').all()
    .map(item => ({...item, available:item.stock-peak(db,item.id,today(),today())}))));
  auth(app, db);
  app.get(['/admin','/api/admin'], (req,res) => res.json({
    pending: db.prepare("SELECT COUNT(*) AS n FROM loans WHERE status='pending'").get().n,
    approved: db.prepare("SELECT COUNT(*) AS n FROM loans WHERE status='approved'").get().n
  }));

  app.get('/api/items', (req,res) => res.json(db.prepare('SELECT * FROM items ORDER BY name').all()));
  app.get('/api/items/:id', (req,res) => {
    const item = itemById(db, id(req.params.id));
    const { start_date, end_date } = req.query;
    if (start_date !== undefined || end_date !== undefined) {
      check(day(start_date) <= day(end_date) && start_date >= today(), 422, 'Rentang tanggal tidak valid.');
      item.available = item.stock - peak(db, item.id, start_date, end_date);
    }
    res.json(item);
  });

  function saveItem(req,res) {
    const { name, stock } = req.body || {};
    check(typeof name === 'string' && name.trim() && name.trim().length <= 100, 422, 'Isi nama barang, maksimal 100 karakter.');
    number(stock, 0);
    const result = transaction(db, () => {
      const key = req.params.id ? id(req.params.id) : 0;
      check(!db.prepare('SELECT 1 FROM items WHERE name=? AND id<>?').get(name.trim(), key), 409, 'Nama barang sudah digunakan.');
      if (!key) {
        const info = db.prepare('INSERT INTO items(name,stock) VALUES (?,?)').run(name.trim(), stock);
        return itemById(db, info.lastInsertRowid);
      }
      itemById(db, key);
      check(stock >= peak(db, key), 409, 'Stok di bawah jumlah yang sudah dipesan.');
      db.prepare('UPDATE items SET name=?,stock=? WHERE id=?').run(name.trim(), stock, key);
      return itemById(db, key);
    });
    res.status(req.params.id ? 200 : 201).json(result);
  }
  app.post('/api/items', admin, saveItem);
  app.put('/api/items/:id', admin, saveItem);
  app.delete('/api/items/:id', admin, (req,res) => {
    const key = id(req.params.id);
    transaction(db, () => {
      itemById(db, key);
      check(!db.prepare('SELECT 1 FROM loans WHERE item_id=?').get(key), 409, 'Barang memiliki riwayat pinjaman.');
      db.prepare('DELETE FROM items WHERE id=?').run(key);
    });
    res.sendStatus(204);
  });

  const query = `SELECT l.*,u.name AS borrower,i.name AS item_name FROM loans l
    JOIN users u ON l.user_id=u.id JOIN items i ON l.item_id=i.id`;
  function loan(user, key) {
    const row = db.prepare(query + ' WHERE l.id=?').get(key);
    check(row && (user.role === 'admin' || row.user_id === user.id), 404, 'Pinjaman tidak ditemukan.');
    return row;
  }
  app.get('/api/loans', (req,res) => res.json(db.prepare(query +
    ' WHERE ? OR l.user_id=? ORDER BY l.id DESC').all(Number(req.user.role === 'admin'), req.user.id)));
  app.get('/api/loans/:id', (req,res) => res.json(loan(req.user, id(req.params.id))));
  app.post('/api/loans', (req,res) => {
    check(req.user.role === 'anggota', 403, 'Gunakan akun anggota untuk meminjam.');
    const row = transaction(db, () => {
      const values = validateLoan(db, req.body || {});
      const result = db.prepare('INSERT INTO loans(user_id,item_id,quantity,start_date,end_date) VALUES (?,?,?,?,?)')
        .run(req.user.id, ...values);
      return loan(req.user, result.lastInsertRowid);
    });
    res.status(201).json(row);
  });

  function changePending(req,res) {
    const key = id(req.params.id);
    const row = transaction(db, () => {
      const old = loan(req.user, key);
      check(old.user_id === req.user.id, 403, 'Hanya pemohon yang dapat mengubah pengajuan.');
      check(old.status === 'pending', 409, 'Pengajuan sudah diproses.');
      if (req.method === 'DELETE') {
        db.prepare('DELETE FROM loans WHERE id=?').run(key);
        return;
      }
      const values = validateLoan(db, req.body || {}, key);
      db.prepare('UPDATE loans SET item_id=?,quantity=?,start_date=?,end_date=? WHERE id=?').run(...values, key);
      return loan(req.user, key);
    });
    if (row) res.json(row);
    else res.sendStatus(204);
  }
  app.put('/api/loans/:id', changePending);
  app.delete('/api/loans/:id', changePending);
  app.patch('/api/loans/:id/status', admin, (req,res) => {
    const status = req.body?.status;
    check(['approved','rejected','returned'].includes(status), 422, 'Status tidak valid.');
    const key = id(req.params.id);
    const row = transaction(db, () => {
      const old = loan(req.user, key);
      if (status === 'returned') {
        check(old.status === 'approved' && old.start_date <= today(), 409, 'Pinjaman belum dimulai atau tidak aktif.');
        db.prepare("UPDATE loans SET status='returned',returned_at=CURRENT_TIMESTAMP WHERE id=?").run(key);
      } else {
        check(old.status === 'pending', 409, 'Pengajuan sudah diproses.');
        if (status === 'approved') validateLoan(db, old, key, true);
        db.prepare('UPDATE loans SET status=?,handled_by=? WHERE id=?').run(status, req.user.id, key);
      }
      return loan(req.user, key);
    });
    res.json(row);
  });

  app.use((req,res) => res.status(404).json({ error: 'Rute tidak ditemukan.' }));
  app.use((err,req,res,next) => {
    const code = err.status || 500;
    if (code >= 500) console.error(err);
    const message = code >= 500 ? 'Gangguan pada server.' : err.type ? 'Periksa format dan ukuran JSON.' : err.message;
    res.status(code).json({ error: message });
  });
  return app;
}

module.exports = { createApp };
