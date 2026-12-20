const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { open } = require('../src/db');
const { seed } = require('../src/setup');
const { createApp } = require('../src/app');
const { today } = require('../src/rules');

const db = open(':memory:');
const accounts = { 'admin@ukm.test': randomUUID(), 'andi@ukm.test': randomUUID() };
let server, url, admin, andi;
const loans = '/api/loans';
const date = offset => new Date(Date.parse(today()) + 86400000 * offset).toISOString().slice(0,10);
const recordRequest = (quantity=1, start=0, end=1) => ({
  item_id: 1, quantity, start_date: date(start), end_date: date(end),
  borrower_name: 'Himpunan Teknik', borrower_origin: 'FT UNIB', borrower_contact: '08123456789'
});

async function call(cookie, method, path, expected, body) {
  const res = await fetch(url + path, {
    method, headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const json = res.status === 204 ? null : await res.json();
  assert.equal(res.status, expected, method + ' ' + path + ' ' + JSON.stringify(json));
  if (path === '/api/login' && expected === 200) {
    assert.ok(!json.password_hash);
    return res.headers.get('set-cookie').split(';')[0];
  }
  return json;
}
const record = body => call(admin,'POST',loans,201,body || recordRequest());

before(async () => {
  seed(db, accounts);
  server = createApp(db).listen(0,'127.0.0.1');
  await once(server,'listening');
  url = 'http://127.0.0.1:' + server.address().port;
  [admin,andi] = await Promise.all(Object.entries(accounts).map(([email,password]) =>
    call('','POST','/api/login',200,{email,password})));
});
beforeEach(() => db.exec("DELETE FROM loans; DELETE FROM sqlite_sequence WHERE name='loans'"));
after(() => { server.close(); db.close(); });

test('Hanya admin yang dapat mencatat peminjaman luar', async () => {
  await call(andi,'POST',loans,403,recordRequest());
  const row = await record();
  assert.equal(row.status,'approved');
  assert.equal(row.borrower,'Himpunan Teknik');
  assert.equal(row.borrower_origin,'FT UNIB');
});

test('Identitas peminjam luar wajib lengkap', async () => {
  await call(admin,'POST',loans,422,{...recordRequest(),borrower_name:''});
  await call(admin,'POST',loans,422,{...recordRequest(),borrower_origin:''});
});

test('Stok dan rentang tanggal diperiksa secara atomik', async () => {
  await record(recordRequest(2));
  await call(admin,'POST',loans,409,recordRequest(1,0,1));
  await call(admin,'POST',loans,422,recordRequest(1,2,1));
  await call(admin,'POST',loans,422,recordRequest(0));
  await call(admin,'POST',loans,409,{...recordRequest(),item_id:4});
});

test('Peminjaman langsung mengurangi stok tersedia', async () => {
  await record(recordRequest(1,0,0));
  const catalog = await call('','GET','/api/catalog',200);
  assert.equal(catalog.find(item => item.id === 1).available,1);
});

test('Pengembalian melepas reservasi dan mencatat waktu', async () => {
  await record(recordRequest(2,0,0));
  await call(admin,'PATCH',loans+'/1/status',200,{status:'returned'});
  const row = await call(admin,'GET',loans+'/1',200);
  assert.equal(row.status,'returned');
  assert.ok(row.returned_at);
});

test('Pengembalian sebelum tanggal mulai ditolak', async () => {
  await record(recordRequest(1,1,2));
  await call(admin,'PATCH',loans+'/1/status',409,{status:'returned'});
});

test('Dashboard dan pembacaan data diproteksi admin', async () => {
  await record();
  await call(andi,'GET',loans,403);
  await call(andi,'GET','/admin',403);
  assert.equal((await call(admin,'GET',loans,200)).length,1);
  assert.equal((await call(admin,'GET','/api/admin',200)).active,1);
});

test('Pihak luar dapat mengajukan peminjaman tanpa login', async () => {
  const body = {
    item_id: 1, quantity: 1, start_date: date(0), end_date: date(1),
    borrower_name: 'Budi Santoso', borrower_phone: '081234567890', borrower_origin: 'Himpunan A'
  };
  const row = await call('','POST','/api/public/loans',201,body);
  assert.equal(row.status,'pending');
  assert.equal(row.borrower,'Budi Santoso');
  assert.equal(row.total_fee,100000);
  assert.match(row.tracking_code,/^RBX-\d{4}-\d{6}$/);
  const tracked = await call('','POST','/api/public/track',200,{
    tracking_code:row.tracking_code,borrower_phone:'081234567890'
  });
  assert.equal(tracked.status,'pending');
  await call('','POST','/api/public/loans',409,{...body,quantity:2});
  await call(admin,'PATCH','/api/loans/1/status',200,{status:'approved'});
});

test('Katalog publik tidak memerlukan login', async () => {
  await record(recordRequest(1,0,0));
  await call('','GET','/api/catalog',200);
  await call('','GET',loans,401);
});
