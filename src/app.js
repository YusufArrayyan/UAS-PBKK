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
  app.get('/api/catalog', (req,res) => res.json(db.prepare('SELECT id,name,stock,rental_fee FROM items ORDER BY stock=0,id').all()
    .map(item => ({...item, available:item.stock-peak(db,item.id,today(),today())}))));
  app.get('/api/public/items/:id', (req,res) => {
    const item = itemById(db, id(req.params.id));
    const { start_date, end_date } = req.query;
    let available = item.stock;
    if (start_date !== undefined || end_date !== undefined) {
      check(day(start_date) <= day(end_date) && start_date >= today(), 422, 'Rentang tanggal tidak valid.');
      available = item.stock - peak(db, item.id, start_date, end_date);
    }
    const bookings = db.prepare(`SELECT start_date,end_date,quantity,status FROM loans
      WHERE item_id=? AND status IN ('pending','approved') AND end_date>=?
      ORDER BY start_date`).all(item.id, today());
    res.json({ ...item, available, bookings });
  });
  app.post('/api/public/loans', (req,res) => {
    const body = req.body || {};
    const fullName = typeof body.borrower_name === 'string' ? body.borrower_name.trim() : '';
    const phone = typeof body.borrower_phone === 'string' ? body.borrower_phone.trim() : '';
    const origin = typeof body.borrower_origin === 'string' ? body.borrower_origin.trim() : '';
    check(fullName.length >= 3 && fullName.length <= 100, 422, 'Isi nama lengkap, maksimal 100 karakter.');
    check(/^[0-9+(). -]{8,20}$/.test(phone), 422, 'Isi nomor HP yang valid.');
    check(origin.length >= 2 && origin.length <= 100, 422, 'Isi asal instansi, maksimal 100 karakter.');
    const row = transaction(db, () => {
      const values = validateLoan(db, body, 0, false);
      const item = itemById(db, body.item_id);
      const dayCount = Math.floor((Date.parse(body.end_date) - Date.parse(body.start_date)) / 86400000) + 1;
      const totalFee = item.rental_fee * body.quantity * dayCount;
      let borrower = db.prepare('SELECT id FROM borrowers WHERE name=? AND origin=? AND contact=?')
        .get(fullName, origin, phone);
      if (!borrower) {
        borrower = { id: db.prepare('INSERT INTO borrowers(name,origin,contact) VALUES (?,?,?)')
          .run(fullName, origin, phone).lastInsertRowid };
      }
      const adminUser = db.prepare("SELECT id FROM users WHERE role='admin' ORDER BY id LIMIT 1").get();
      check(adminUser, 500, 'Belum ada akun pengurus.');
      const result = db.prepare(`INSERT INTO loans(user_id,borrower_id,item_id,quantity,start_date,end_date,status,total_fee)
        VALUES (?,?,?,?,?,?,'pending',?)`).run(adminUser.id, borrower.id, ...values, totalFee);
      const year = new Date().getFullYear();
      const code = 'RBX-' + year + '-' + String(result.lastInsertRowid).padStart(6,'0');
      db.prepare('UPDATE loans SET tracking_code=? WHERE id=?').run(code, result.lastInsertRowid);
      return db.prepare(`SELECT l.*,b.name AS borrower,b.origin AS borrower_origin,b.contact AS borrower_contact,
        i.name AS item_name,i.rental_fee FROM loans l
        JOIN borrowers b ON b.id=l.borrower_id JOIN items i ON i.id=l.item_id WHERE l.id=?`)
        .get(result.lastInsertRowid);
    });
    res.status(201).json(row);
  });
  app.post('/api/public/track', (req,res) => {
    const code = typeof req.body?.tracking_code === 'string' ? req.body.tracking_code.trim().toUpperCase() : '';
    const phone = typeof req.body?.borrower_phone === 'string' ? req.body.borrower_phone.trim() : '';
    check(/^RBX-\d{4}-\d{6}$/.test(code), 422, 'Format kode peminjaman tidak valid.');
    check(phone.length >= 8 && phone.length <= 20, 422, 'Isi nomor HP yang dipakai saat mengajukan.');
    const row = db.prepare(`SELECT l.tracking_code,l.status,l.quantity,l.start_date,l.end_date,l.total_fee,
      l.created_at,l.returned_at,b.origin AS borrower_origin,i.name AS item_name,i.rental_fee
      FROM loans l JOIN borrowers b ON b.id=l.borrower_id JOIN items i ON i.id=l.item_id
      WHERE l.tracking_code=? AND b.contact=?`).get(code, phone);
    check(row, 404, 'Kode peminjaman atau nomor HP tidak cocok.');
    if (row.status === 'approved' && row.end_date < today()) row.status = 'late';
    res.json(row);
  });
  auth(app, db);
  app.get(['/admin','/api/admin'], admin, (req,res) => res.json({
    pending: db.prepare("SELECT COUNT(*) AS n FROM loans WHERE status='pending'").get().n,
    active: db.prepare("SELECT COUNT(*) AS n FROM loans WHERE status='approved'").get().n,
    returned: db.prepare("SELECT COUNT(*) AS n FROM loans WHERE status='returned'").get().n,
    late: db.prepare("SELECT COUNT(*) AS n FROM loans WHERE status='approved' AND end_date<date('now','+7 hours')").get().n
  }));

  app.get('/api/items', (req,res) => res.json(db.prepare('SELECT * FROM items ORDER BY name').all()));
  app.get('/api/items/:id', (req,res) => {
    const item = itemById(db, id(req.params.id));
    const { start_date, end_date } = req.query;
    if (start_date !== undefined || end_date !== undefined) {
      check(day(start_date) <= day(end_date), 422, 'Rentang tanggal tidak valid.');
      item.available = item.stock - peak(db, item.id, start_date, end_date);
    }
    res.json(item);
  });

  function saveItem(req,res) {
    const { name, stock, rental_fee } = req.body || {};
    check(typeof name === 'string' && name.trim() && name.trim().length <= 100, 422, 'Isi nama barang, maksimal 100 karakter.');
    number(stock, 0);
    number(rental_fee, 0);
    check(Number.isInteger(rental_fee) && rental_fee >= 0, 422, 'Tarif sewa tidak valid.');
    const result = transaction(db, () => {
      const key = req.params.id ? id(req.params.id) : 0;
      check(!db.prepare('SELECT 1 FROM items WHERE name=? AND id<>?').get(name.trim(), key), 409, 'Nama barang sudah digunakan.');
      if (!key) {
        const info = db.prepare('INSERT INTO items(name,stock,rental_fee) VALUES (?,?,?)').run(name.trim(), stock, rental_fee);
        return itemById(db, info.lastInsertRowid);
      }
      itemById(db, key);
      check(stock >= peak(db, key), 409, 'Stok di bawah jumlah yang sudah dipesan.');
      db.prepare('UPDATE items SET name=?,stock=?,rental_fee=? WHERE id=?').run(name.trim(), stock, rental_fee, key);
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

  const query = `SELECT l.*,b.name AS borrower,b.origin AS borrower_origin,b.contact AS borrower_contact,
    i.name AS item_name,i.rental_fee,u.name AS recorded_by FROM loans l
    JOIN borrowers b ON b.id=l.borrower_id LEFT JOIN users u ON u.id=l.handled_by
    JOIN items i ON i.id=l.item_id`;
  function loan(user, key) {
    const row = db.prepare(query + ' WHERE l.id=?').get(key);
    check(user.role === 'admin' && row, 404, 'Pinjaman tidak ditemukan.');
    return row;
  }
  app.get('/api/loans', admin, (req,res) => res.json(db.prepare(query + ' ORDER BY l.id DESC').all()));
  app.get('/api/loans/:id', admin, (req,res) => res.json(loan(req.user, id(req.params.id))));
  app.post('/api/loans', admin, (req,res) => {
    const body = req.body || {};
    const borrowerName = typeof body.borrower_name === 'string' ? body.borrower_name.trim() : '';
    const borrowerOrigin = typeof body.borrower_origin === 'string' ? body.borrower_origin.trim() : '';
    const borrowerContact = typeof body.borrower_contact === 'string' ? body.borrower_contact.trim() : '';
    check(borrowerName && borrowerName.length <= 100, 422, 'Isi nama peminjam luar, maksimal 100 karakter.');
    check(borrowerOrigin && borrowerOrigin.length <= 100, 422, 'Isi instansi atau asal peminjam, maksimal 100 karakter.');
    check(borrowerContact.length <= 100, 422, 'Kontak maksimal 100 karakter.');
    const row = transaction(db, () => {
      const values = validateLoan(db, req.body || {}, 0, true);
      let borrower = db.prepare('SELECT id FROM borrowers WHERE name=? AND origin=? AND contact=?')
        .get(borrowerName, borrowerOrigin, borrowerContact);
      if (!borrower) {
        borrower = { id: db.prepare('INSERT INTO borrowers(name,origin,contact) VALUES (?,?,?)')
          .run(borrowerName, borrowerOrigin, borrowerContact).lastInsertRowid };
      }
      const item = itemById(db, body.item_id);
      const dayCount = Math.floor((Date.parse(body.end_date) - Date.parse(body.start_date)) / 86400000) + 1;
      const totalFee = item.rental_fee * body.quantity * dayCount;
      const result = db.prepare(`INSERT INTO loans(user_id,borrower_id,item_id,quantity,start_date,end_date,status,handled_by,total_fee)
        VALUES (?,?,?,?,?,?, 'approved', ?, ?)`)
        .run(req.user.id, borrower.id, ...values, req.user.id, totalFee);
      return loan(req.user, result.lastInsertRowid);
    });
    res.status(201).json(row);
  });

  app.patch('/api/loans/:id/status', admin, (req,res) => {
    const status = req.body?.status;
    const key = id(req.params.id);
    const row = transaction(db, () => {
      const old = loan(req.user, key);
      if (status === 'approved') {
        check(old.status === 'pending', 409, 'Permintaan sudah diproses.');
        validateLoan(db, old, key, true);
        db.prepare("UPDATE loans SET status='approved',handled_by=? WHERE id=?").run(req.user.id,key);
      } else if (status === 'rejected') {
        check(old.status === 'pending', 409, 'Permintaan sudah diproses.');
        db.prepare("UPDATE loans SET status='rejected',handled_by=? WHERE id=?").run(req.user.id,key);
      } else if (status === 'returned') {
        check(old.status === 'approved' && old.start_date <= today(), 409, 'Pinjaman belum dimulai atau tidak aktif.');
        db.prepare("UPDATE loans SET status='returned',returned_at=CURRENT_TIMESTAMP WHERE id=?").run(key);
      } else check(false, 422, 'Status harus approved, rejected, atau returned.');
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
