# Logbook dan refleksi individu

**Muhammad Yusuf Arrayyan - G1A024009**

## Lampiran A - Logbook kontribusi

| Hari dan tanggal | Nama dan NPM | Aktivitas dan hasil | Bukti Git |
|---|---|---|---|
| 20 Desember 2026 | Muhammad Yusuf Arrayyan - G1A024009 | Merombak asumsi aplikasi menjadi pencatatan peminjaman pihak luar oleh sekretariat UKM. | [repository](https://github.com/YusufArrayyan/UAS-PBKK-ML) |
| 20 Desember 2026 | Muhammad Yusuf Arrayyan - G1A024009 | Menambah entitas borrowers dan migrasi pencatatan identitas peminjam luar. | [migrations/](https://github.com/YusufArrayyan/UAS-PBKK-ML/tree/main/migrations) |
| 20 Desember 2026 | Muhammad Yusuf Arrayyan - G1A024009 | Membatasi pencatatan, pembacaan, dan pengembalian pada peran admin; memperbaiki pemeriksaan stok. | [src/app.js](https://github.com/YusufArrayyan/UAS-PBKK-ML/blob/main/src/app.js) |
| 20 Desember 2026 | Muhammad Yusuf Arrayyan - G1A024009 | Mengubah antarmuka menjadi katalog barang dan dashboard pencatatan peminjaman luar. | [public/app.js](https://github.com/YusufArrayyan/UAS-PBKK-ML/blob/main/public/app.js) |
| 20 Desember 2026 | Muhammad Yusuf Arrayyan - G1A024009 | Menulis dan menjalankan pengujian otomatis untuk alur pencatatan, akses, stok, dan pengembalian. | [test/api.test.js](https://github.com/YusufArrayyan/UAS-PBKK-ML/blob/main/test/api.test.js) |

## Lampiran B - Refleksi individu

Asumsi awal saya adalah pengguna aplikasi adalah anggota UKM yang mengajukan peminjaman. Namun wawasan proses nyata menunjukkan bahwa pihak luar meminjam kepada UKM dan pencatatan dilakukan oleh sekretariat. Bukti dari koreksi kebutuhan ini mengubah model alur dari ajukan, setujui, dan kembalikan menjadi catat, pantau, dan kembalikan. Saya mengubah rancangan agar identitas pihak luar menjadi entitas tersendiri, sedangkan akun yang masuk mewakili pengurus yang mencatat transaksi.

Kontribusi arsitektur yang saya kerjakan meliputi Express, middleware autentikasi, otorisasi admin, SQLite, migrasi, pemeriksaan stok, dan operasi pencatatan dalam transaksi. Saya mengubah relasi loan agar memiliki borrower_id dan user_id pengurus pencatat. Server juga mencegah akun non-admin membuat atau membaca catatan peminjaman.

Setelah pengujian, saya menghapus alur pengajuan anggota, status pending dan rejected, serta tombol yang memperbolehkan peminjam mengubah catatan. UI disesuaikan menjadi formulir identitas peminjam luar dan dashboard pengembalian. Pengujian mencakup akses tanpa izin, identitas wajib, tanggal tidak valid, stok nol atau bentrok, pengembalian sebelum mulai, dan pengembalian yang melepas stok.

Pada proyek berikutnya, saya akan memvalidasi proses dengan pengguna nyata sebelum menetapkan aktor dan status alur. Saya juga akan membuat entitas dan dokumen hanya dari kebutuhan yang telah dibuktikan, lalu menuliskan perubahan asumsi secara terbuka. Pengujian akan dijalankan pada database lokal yang bersih dan dilakukan sebelum dokumentasi agar bukti teknis tidak hanya merupakan narasi.
