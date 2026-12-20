# Sistem Peminjaman Barang UKM

Pembaruan frontend dan paket laporan Anggota 2: [catatan hasil dan dokumen](docs/anggota-2/README.md).

**Muhammad Yusuf Arrayyan · G1A024009**<br>
Anggota 1 · Backend dan Data · Pemrograman Berbasis Kerangka Kerja · Informatika Universitas Bengkulu

[Buka aplikasi](https://pinjam-ukm-unib-ya.vercel.app/) · [Laporan Word](docs/Muhammad%20Yusuf%20Arrayyan%20G1A024009.docx) · [Laporan PDF](docs/Muhammad%20Yusuf%20Arrayyan%20G1A024009.pdf) · [Panduan demo](docs/Panduan%20Demo.md)

Pihak luar dapat mengajukan peminjaman tanpa login melalui UKM Robloxian. Formulir mewajibkan nama lengkap, nomor HP, asal instansi, barang, tanggal, dan jumlah. Sistem menampilkan jadwal terisi, stok tersedia, dan estimasi biaya harian. Permintaan berstatus menunggu, lalu disetujui atau ditolak sekretariat. Peminjam yang sudah disetujui dapat dipantau sampai dikembalikan.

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

Akun admin memakai `admin@ukm.test`. Akun `andi@ukm.test` dan `sari@ukm.test` dapat dipakai sebagai simulasi peran non-admin, tetapi tidak dapat mencatat atau mengubah peminjaman luar. Kata sandi demo acak dibuat saat seed pertama. Lihat hanya di komputer lokal dengan `Get-Content .\data\demo.json`. Jangan kirim folder data, cookie sesi atau berkas .env.

## Demo API di PowerShell

Buka terminal kedua di folder proyek setelah server aktif. Contoh ini membuat satu pinjaman nyata di database lokal dan langsung mencatat pengembaliannya. Gunakan pada data awal dengan stok tersedia.

```powershell
$api = 'http://127.0.0.1:3000/api'
$akun = Get-Content ./data/demo.json -Raw | ConvertFrom-Json
$admin = @{email='admin@ukm.test'; password=$akun.'admin@ukm.test'} | ConvertTo-Json
Invoke-RestMethod "$api/login" -Method Post -ContentType application/json -Body $admin -SessionVariable pengurus
$barang = Invoke-RestMethod "$api/items" -WebSession $pengurus
$id = ($barang | Where-Object name -eq Proyektor).id
$hari = [DateTime]::UtcNow.AddHours(7).ToString('yyyy-MM-dd')
$form = @{item_id=$id; quantity=1; start_date=$hari; end_date=$hari; borrower_name='Himpunan Teknik'; borrower_origin='FT UNIB'; borrower_contact='08123456789'} | ConvertTo-Json
$pinjam = Invoke-RestMethod "$api/loans" -Method Post -ContentType application/json -Body $form -WebSession $pengurus
$pinjam
$body = @{status='returned'} | ConvertTo-Json
Invoke-RestMethod "$api/loans/$($pinjam.id)/status" -Method Patch -ContentType application/json -Body $body -WebSession $pengurus
```

## Kontrak untuk frontend

Gunakan URL relatif dengan awalan /api dan Content-Type application/json. Gunakan proxy dev server untuk /api dengan Host asli dipertahankan agar Origin cocok. Browser mengirim cookie sid secara otomatis pada origin yang sama. Sesi berakhir setelah 8 jam. Simpan halaman admin di rute yang dilindungi middleware admin. Jangan menaruh HTML privat di folder statis publik.

| Metode dan jalur setelah /api | Akses | Isi dan hasil |
|---|---|---|
| GET /catalog | Publik | Nama, stok total, tarif per unit per hari, ID dan unit tersedia hari ini |
| GET /public/items/:id | Publik | Detail, unit tersedia, tarif, dan jadwal peminjaman aktif pada rentang tanggal |
| POST /public/loans | Publik | Tanpa login. Nama lengkap, nomor HP, asal instansi, barang, kuantitas, dan tanggal |
| POST /public/track | Publik | tracking_code dan nomor HP yang dipakai saat mengajukan |
| POST /login | Publik | email, password → id, name, email, role dan cookie |
| GET /me · POST /logout | Login | Profil aktif · hapus sesi |
| GET /admin | Admin | Ringkasan peminjaman aktif, dikembalikan, dan terlambat |
| GET /items | Login | Array barang dengan id, name, stock |
| GET /items/:id | Login | Detail. Tambahkan ?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD untuk available |
| POST /items · PUT /items/:id | Admin | name, stock, dan rental_fee (semuanya bilangan bulat yang valid) |
| DELETE /items/:id | Admin | Hanya barang tanpa riwayat |
| GET /loans · GET /loans/:id | Admin | Semua catatan peminjaman luar beserta peminjam dan barang |
| POST /loans | Admin | item_id, quantity, start_date, end_date, borrower_name, borrower_origin, borrower_contact |
| PATCH /loans/:id/status | Admin | pending dapat approved/rejected; approved dapat returned |

POST pembuatan memberi 201, hapus dan logout memberi 204, sukses lainnya 200. Kesalahan berbentuk `{"error":"pesan"}`. Gunakan 400 untuk format salah, 401 untuk login, 403 untuk hak akses, 404 untuk data tidak ditemukan atau milik orang lain, 409 untuk konflik, 422 untuk input tidak valid, dan 429 untuk pembatasan login.

## Demo online

https://pinjam-ukm-unib-ya.vercel.app menyediakan katalog publik dan dashboard pengurus untuk pencatatan peminjaman luar. GET /api/catalog terbuka untuk melihat stok hari ini. Untuk demo PowerShell di atas, ganti URL dasar menjadi https://pinjam-ukm-unib-ya.vercel.app/api dan gunakan data/hosting.json pada komputer pemilik. Kredensial hosting terpisah dari akun lokal.

Vercel Hobby menjalankan api/index.js di Singapura. Setiap permintaan API membaca salinan SQLite privat dari Vercel Blob dan perubahan disimpan dengan pemeriksaan versi. Jika dua penulisan bertabrakan, muat ulang data sebelum mencoba lagi. Arsitektur ini untuk demo kecil dengan data sintetis. Batas penggunaan paket gratis berlaku. Jangan menjalankan scripts/init-host.js pada penyimpanan yang sudah diisi.
