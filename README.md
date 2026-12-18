# Sistem Peminjaman Barang UKM

**Muhammad Yusuf Arrayyan · G1A024009**<br>
Anggota 1 · Backend dan Data · Pemrograman Berbasis Kerangka Kerja · Informatika Universitas Bengkulu

[Buka aplikasi](https://pinjam-ukm-unib-ya.vercel.app/) · [Laporan Word](docs/Muhammad%20Yusuf%20Arrayyan%20G1A024009.docx) · [Laporan PDF](docs/Muhammad%20Yusuf%20Arrayyan%20G1A024009.pdf) · [Panduan demo](docs/Panduan%20Demo.md)

Anggota memilih barang dan tanggal. Sistem memeriksa stok sebelum pengurus menyetujui permintaan. Pengurus kemudian mencatat pengembalian.

| Tahap | Hasil dan bukti |
|---|---|
| 1 · Kebutuhan dan proposal | [Kebutuhan, pilihan framework dan perbandingan dua desain](docs/Rancangan%20Sistem.md) |
| 2 · Arsitektur dan data | [Diagram dan ERD](docs/Rancangan%20Sistem.md#diagram-arsitektur), [migrasi](migrations), [seeder](src/setup.js) |
| 3 · Implementasi | [Login dan peran](src/auth.js), [CRUD](src/app.js), [aturan stok](src/rules.js), [antarmuka](public) |
| 4 · Pengujian | [14 tes lulus](docs/Hasil%20Pengujian.txt) · [Kode tes](test/api.test.js) |
| 5 · Bukti individu | [Logbook, refleksi dan penilaian sejawat](docs/Logbook%20dan%20Refleksi.md) |

Penilaian sejawat, hasil uji pengguna dan revisi berdasarkan umpan balik menunggu data dari kelompok.

**Lingkungan aplikasi** · Express 5, Node.js 24.15+ dan SQLite bawaan Node. Diuji pada Node 24.18 di Windows. Antarmuka web tersedia di public/.

## Menjalankan secara lokal

Dari folder yang memuat package.json, jalankan perintah berikut.

```powershell
npm ci
npm run migrate
npm run seed
npm test
npm start
```

Buka http://127.0.0.1:3000/ untuk membuka katalog. Hentikan dengan Ctrl+C. Variabel PORT dapat disetel sebelum menjalankan server. Migrasi yang sudah tercatat dilewati saat startup. Seeder menambah akun dan nama barang contoh yang belum ada.

Akun admin memakai `admin@ukm.test`. Anggota memakai `andi@ukm.test` dan `sari@ukm.test`. Kata sandi demo acak dibuat saat seed pertama. Lihat hanya di komputer lokal dengan `Get-Content .\data\demo.json`. Jangan kirim folder data, cookie sesi atau berkas .env. Setiap rekan menjalankan seed sendiri.

## Demo API di PowerShell

Buka terminal kedua di folder proyek setelah server aktif. Contoh ini membuat satu pinjaman nyata di database lokal dan langsung mencatat pengembaliannya. Gunakan pada data awal dengan stok tersedia.

```powershell
$api = 'http://127.0.0.1:3000/api'
$akun = Get-Content ./data/demo.json -Raw | ConvertFrom-Json
$anggota = @{email='andi@ukm.test'; password=$akun.'andi@ukm.test'} | ConvertTo-Json
$admin = @{email='admin@ukm.test'; password=$akun.'admin@ukm.test'} | ConvertTo-Json
Invoke-RestMethod "$api/login" -Method Post -ContentType application/json -Body $anggota -SessionVariable peminjam
Invoke-RestMethod "$api/login" -Method Post -ContentType application/json -Body $admin -SessionVariable pengurus
$barang = Invoke-RestMethod "$api/items" -WebSession $peminjam
$id = ($barang | Where-Object name -eq Proyektor).id
$hari = [DateTime]::UtcNow.AddHours(7).ToString('yyyy-MM-dd')
$form = @{item_id=$id; quantity=1; start_date=$hari; end_date=$hari} | ConvertTo-Json
$pinjam = Invoke-RestMethod "$api/loans" -Method Post -ContentType application/json -Body $form -WebSession $peminjam
$pinjam
foreach ($status in 'approved','returned') {
  $body = @{status=$status} | ConvertTo-Json
  Invoke-RestMethod "$api/loans/$($pinjam.id)/status" -Method Patch -ContentType application/json -Body $body -WebSession $pengurus
}
```

## Kontrak untuk frontend

Gunakan URL relatif dengan awalan /api dan Content-Type application/json. Gunakan proxy dev server untuk /api dengan Host asli dipertahankan agar Origin cocok. Browser mengirim cookie sid secara otomatis pada origin yang sama. Sesi berakhir setelah 8 jam. Simpan halaman admin di rute yang dilindungi middleware admin. Jangan menaruh HTML privat di folder statis publik.

| Metode dan jalur setelah /api | Akses | Isi dan hasil |
|---|---|---|
| GET /catalog | Publik | Nama, stok total, ID dan unit tersedia hari ini |
| POST /login | Publik | email, password → id, name, email, role dan cookie |
| GET /me · POST /logout | Login | Profil aktif · hapus sesi |
| GET /admin | Admin | Jumlah pending dan approved. /admin juga dilindungi |
| GET /items | Login | Array barang dengan id, name, stock |
| GET /items/:id | Login | Detail. Tambahkan ?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD untuk available |
| POST /items · PUT /items/:id | Admin | name dan stock, bilangan bulat 0–100000 |
| DELETE /items/:id | Admin | Hanya barang tanpa riwayat |
| GET /loans · GET /loans/:id | Login | Anggota melihat milik sendiri, admin melihat semua. Termasuk borrower dan item_name |
| POST /loans · PUT /loans/:id | Anggota | item_id, quantity, start_date, end_date. PUT hanya milik sendiri yang pending |
| DELETE /loans/:id | Anggota | Batalkan pengajuan sendiri yang pending |
| PATCH /loans/:id/status | Admin | status bernilai approved, rejected atau returned |

POST pembuatan memberi 201, hapus dan logout memberi 204, sukses lainnya 200. Kesalahan berbentuk `{"error":"pesan"}`. Gunakan 400 untuk format salah, 401 untuk login, 403 untuk hak akses, 404 untuk data tidak ditemukan atau milik orang lain, 409 untuk konflik, 422 untuk input tidak valid, dan 429 untuk pembatasan login.

## Demo online

https://pinjam-ukm-unib-ya.vercel.app menyediakan katalog, login anggota, dan dashboard pengurus. GET /api/catalog terbuka untuk melihat stok hari ini. Untuk demo PowerShell di atas, ganti URL dasar menjadi https://pinjam-ukm-unib-ya.vercel.app/api dan gunakan data/hosting.json pada komputer pemilik. Kredensial hosting terpisah dari akun lokal.

Vercel Hobby menjalankan api/index.js di Singapura. Setiap permintaan API membaca salinan SQLite privat dari Vercel Blob dan perubahan disimpan dengan pemeriksaan versi. Jika dua penulisan bertabrakan, muat ulang data sebelum mencoba lagi. Arsitektur ini untuk demo kecil dengan data sintetis. Batas penggunaan paket gratis berlaku. Jangan menjalankan scripts/init-host.js pada penyimpanan yang sudah diisi.
