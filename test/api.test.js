const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { open } = require('../src/db');
const { seed } = require('../src/setup');
const { createApp } = require('../src/app');
const { today } = require('../src/rules');

const db = open(':memory:');
const accounts = Object.fromEntries(['admin','andi','sari'].map(n => [n+'@ukm.test',randomUUID()]));
let server, url, admin, andi, sari;
const items = '/api/items', loans = '/api/loans';
const date = offset => new Date(Date.parse(today()) + 86400000 * offset).toISOString().slice(0,10);
const request = (quantity=1, start=0, end=1) => ({
  item_id: 1, quantity, start_date: date(start), end_date: date(end)
});

async function call(cookie, method, path, expected, body) {
  const res = await fetch(url + path, {
    method, headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const json = res.status === 204 ? null : await res.json();
  assert.equal(res.status, expected, method + ' ' + path + ' ' + JSON.stringify(json));
  if (path === '/api/login' && expected === 200) {
    assert.ok(!json.password_hash);
    assert.match(res.headers.get('set-cookie'), /HttpOnly/);
    return res.headers.get('set-cookie').split(';')[0];
  }
  return json;
}
const apply = (body=request()) => call(andi,'POST',loans,201,body);
const decide = (status, code=200) => call(admin,'PATCH',loans+'/1/status',code,{status});

before(async () => {
  seed(db,accounts);
  seed(db,accounts);
  server = createApp(db).listen(0,'127.0.0.1');
  await once(server,'listening');
  url = 'http://127.0.0.1:' + server.address().port;
  [admin,andi,sari] = await Promise.all(Object.entries(accounts).map(([email,password]) =>
    call('','POST','/api/login',200,{email,password})));
});
beforeEach(() => db.exec("DELETE FROM loans; DELETE FROM sqlite_sequence WHERE name='loans'"));
after(() => { server.close(); db.close(); });

test('Login gagal, sesi kosong dan hak admin', async () => {
  await call('','POST','/api/login',401,{email:'andi@ukm.test',password:randomUUID()});
  await call('','GET',items,401);
  await call(andi,'GET','/admin',403);
  await call(admin,'GET','/admin',200);
  await call(andi,'POST',items,403,{name:'X',stock:1});
  await call(andi,'PATCH',loans+'/1/status',403,{status:'approved'});
});

test('CRUD barang, nama duplikat dan stok negatif', async () => {
  assert.equal((await call(andi,'GET',items,200)).length,4);
  const data = {name:'Layar',stock:3};
  const {id} = await call(admin,'POST',items,201,data);
  await call(admin,'POST',items,409,data);
  const path = items+'/'+id;
  await call(admin,'PUT',path,422,{...data,stock:-1});
  await call(admin,'PUT',path,200,{...data,stock:4});
  assert.equal((await call(andi,'GET',path,200)).stock,4);
  await call(admin,'DELETE',path,204);
  await call(admin,'GET',path,404);
});

test('Validasi tanggal, kuantitas dan stok nol', async () => {
  for (const body of [request(0),request(1.5),request(1,2,1),request(1,-1),{...request(),end_date:'2099-02-29'}])
    await call(andi,'POST',loans,422,body);
  await call(andi,'POST',loans,409,{...request(),item_id:4});
});

test('Pemilik dan status ditentukan server, riwayat bersifat privat', async () => {
  const row = await apply({...request(),user_id:3,status:'approved'});
  assert.equal(row.status,'pending');
  assert.equal(row.borrower,'andi');
  assert.deepEqual(await call(sari,'GET',loans,200),[]);
  for (const method of ['GET','PUT','DELETE'])
    await call(sari,method,loans+'/1',404,method === 'PUT' ? request() : undefined);
  assert.equal((await call(admin,'GET',loans,200)).length,1);
});

test('Perubahan milik sendiri tidak menghitung pesanan dua kali dan dapat dibatalkan', async () => {
  await apply(request(2));
  await call(andi,'PUT',loans+'/1',200,request(2,1,3));
  await call(andi,'PUT',loans+'/1',409,request(3));
  assert.equal((await call(andi,'GET',loans+'/1',200)).quantity,2);
  await call(andi,'DELETE',loans+'/1',204);
  await call(andi,'GET',loans+'/1',404);
});

test('Batas akhir inklusif, stok terlindungi dan penolakan melepas slot', async () => {
  await apply(request(2));
  await call(sari,'POST',loans,409,request(1,1,2));
  await call(admin,'PUT',items+'/1',409,{name:'Proyektor',stock:1});
  await call(admin,'DELETE',items+'/1',409);
  await decide('rejected');
  await call(sari,'POST',loans,201,request(2));
});

test('Puncak harian untuk dua jadwal terpisah', async () => {
  await apply(request(1,0,0));
  await apply(request(1,2,2));
  const row = await call(sari,'GET',items+'/1?start_date='+date(0)+'&end_date='+date(2),200);
  assert.equal(row.available,1);
  await call(sari,'POST',loans,201,request(1,0,2));
});

test('Persetujuan, penguncian riwayat dan pengembalian', async () => {
  await apply(request(2));
  await decide('returned',409);
  await decide('approved');
  await decide('rejected',409);
  await call(andi,'DELETE',loans+'/1',409);
  await call(sari,'POST',loans,409,request());
  assert.ok((await decide('returned')).returned_at);
  await decide('returned',409);
  await apply(request(2));
});

test('Pengajuan bersamaan tidak melampaui kapasitas', async () => {
  const results = await Promise.all([sari,andi].map(cookie => fetch(url+loans,{
    method:'POST',headers:{ cookie,'Content-Type':'application/json' },body:JSON.stringify(request(2))
  })));
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
});

test('ID pengajuan yang dibatalkan tidak menunjuk pemohon baru', async () => {
  await apply();
  await call(andi,'DELETE',loans+'/1',204);
  const next = await call(sari,'POST',loans,201,request());
  assert.notEqual(next.id,1);
  await decide('approved',404);
  assert.equal((await call(sari,'GET',loans+'/'+next.id,200)).status,'pending');
});

test('Katalog publik hanya menampilkan barang dan sisa stok hari ini', async () => {
  await apply(request(1,0,0));
  const catalog = await call('','GET','/api/catalog',200);
  assert.deepEqual(catalog.find(item => item.id === 1), {
    id:1, name:'Proyektor', stock:2, available:1
  });
  await call('','GET',loans,401);
});

test('Pengembalian sebelum tanggal mulai ditolak', async () => {
  await apply(request(1,1,2));
  await decide('approved');
  await decide('returned',409);
  assert.equal((await call(andi,'GET',loans+'/1',200)).status,'approved');
});

test('Migrasi lama tetap dikenali setelah berkas diganti nama', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'ukm-'));
  const file = path.join(dir,'uji.sqlite');
  let sample = open(file);
  try {
    sample.exec(`UPDATE migrations SET name='001_initial.sql' WHERE name LIKE '001%';
      UPDATE migrations SET name='002_stable_ids.sql' WHERE name LIKE '002%';
      INSERT INTO items(name,stock) VALUES ('Papan',1)`);
    sample.close();
    sample = open(file);
    assert.equal(sample.prepare('SELECT COUNT(*) AS n FROM migrations').get().n,2);
    assert.equal(sample.prepare('SELECT stock FROM items WHERE name=?').get('Papan').stock,1);
  } finally {
    if (sample.isOpen) sample.close();
    fs.unlinkSync(file);
    fs.rmdirSync(dir);
  }
});

test('Logout membatalkan sesi di server', async () => {
  await call(sari,'POST','/api/logout',204);
  await call(sari,'GET','/api/me',401);
});
