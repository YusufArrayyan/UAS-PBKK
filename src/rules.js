function check(ok, status, message) {
  if (!ok) throw Object.assign(new Error(message), { status });
}

function id(value) {
  check(/^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)), 400, 'ID tidak valid.');
  return Number(value);
}

function number(value, min = 1) {
  check(Number.isInteger(value) && value >= min && value <= 100000, 422, 'Jumlah harus bilangan bulat ' + min + '–100000.');
  return value;
}

function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());
}

function day(value) {
  check(typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value,
    422, 'Gunakan tanggal kalender YYYY-MM-DD yang valid.');
  return value;
}

// Potong tiap interval ke rentang permintaan. Pada hari yang sama,
// hitung semua awal sebelum akhir karena tanggal kembali masih dipesan.
function peak(db, item, start = today(), end = '9999-12-31', except = 0) {
  const rows = db.prepare(`SELECT start_date,end_date,quantity FROM loans
    WHERE item_id=? AND status IN ('pending','approved') AND id<>?
    AND start_date<=? AND end_date>=?`).all(item, except, end, start);
  const events = [];
  for (const row of rows) {
    events.push([row.start_date < start ? start : row.start_date, row.quantity]);
    events.push([row.end_date > end ? end : row.end_date, -row.quantity]);
  }
  events.sort(([a,x],[b,y]) => a === b ? y - x : a < b ? -1 : 1);
  let used = 0, max = 0;
  for (const [,delta] of events) {
    used += delta;
    max = Math.max(max, used);
  }
  return max;
}

function itemById(db, key) {
  const item = db.prepare('SELECT * FROM items WHERE id=?').get(key);
  check(item, 404, 'Barang tidak ditemukan.');
  return item;
}

function validateLoan(db, body, except = 0, approval = false) {
  const { item_id, quantity, start_date, end_date } = body;
  check(Number.isSafeInteger(item_id) && item_id > 0, 422, 'Pilih barang yang valid.');
  number(quantity);
  check(day(start_date) <= day(end_date), 422, 'Tanggal selesai mendahului tanggal mulai.');
  check((approval ? end_date : start_date) >= today(), 422, 'Tanggal sudah lewat.');
  const free = itemById(db, item_id).stock - peak(db, item_id, start_date, end_date, except);
  check(quantity <= free, 409, 'Stok tidak cukup. Tersedia ' + free + ' unit untuk rentang ini.');
  return [item_id, quantity, start_date, end_date];
}

module.exports = { check, id, number, today, day, peak, itemById, validateLoan };
