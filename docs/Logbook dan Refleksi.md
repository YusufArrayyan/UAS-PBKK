# Logbook dan refleksi individu

**Muhammad Yusuf Arrayyan · G1A024009**<br>
Anggota 1 · Backend dan Data · Informatika Universitas Bengkulu

## Lampiran A · Logbook kontribusi

| Hari dan tanggal | Nama dan NPM | Aktivitas dan hasil | Bukti Git |
|---|---|---|---|
| Jumat, 18 Desember 2026 | Muhammad Yusuf Arrayyan · G1A024009 | Menyiapkan proyek Express, skema relasional dan seeder untuk tiga akun sintetis serta empat jenis barang. | [9947e4b](https://github.com/YusufArrayyan/UAS-PBKK-ML/commit/9947e4bea80469072f0d566c00952e702cc8fe9f) |
| Jumat, 18 Desember 2026 | Muhammad Yusuf Arrayyan · G1A024009 | Menerapkan login, pembatasan akses, CRUD barang dan pinjaman, serta pemeriksaan stok per rentang tanggal. | [39f137f](https://github.com/YusufArrayyan/UAS-PBKK-ML/commit/39f137ff17e71d651ff1f5ca5ced3833580f2e8a) |
| Jumat, 18 Desember 2026 | Muhammad Yusuf Arrayyan · G1A024009 | Mencegah ID lama menunjuk pemohon baru setelah pembatalan. Sebelas tes HTTP lulus. | [f8b9889](https://github.com/YusufArrayyan/UAS-PBKK-ML/commit/f8b988997735ad6bce83bc604bcf01d6a5879a29) |
| Jumat, 18 Desember 2026 | Muhammad Yusuf Arrayyan · G1A024009 | Menyusun kebutuhan fungsional, alternatif desain, diagram arsitektur, ERD, dan panduan instalasi. | [00acb2f](https://github.com/YusufArrayyan/UAS-PBKK-ML/commit/00acb2fb1cdda09b1b04e522b9da7faf304a38b0) |
| Jumat, 18 Desember 2026 | Muhammad Yusuf Arrayyan · G1A024009 | Menerbitkan API di Vercel dengan penyimpanan privat. Menguji sesi dan penyimpanan pengajuan melalui HTTP. | [0b1da3c](https://github.com/YusufArrayyan/UAS-PBKK-ML/commit/0b1da3cbdf72cdae131d4bf87d51ce047536a49a) |
| Jumat, 18 Desember 2026 | Muhammad Yusuf Arrayyan · G1A024009 | Menghubungkan katalog, riwayat, formulir anggota, dan dashboard pengurus dengan API sebagai dukungan integrasi. | [72c152d](https://github.com/YusufArrayyan/UAS-PBKK-ML/commit/72c152d5dc9bd020178103a4c7c5ed32a3bd04d3) |
| Jumat, 18 Desember 2026 | Muhammad Yusuf Arrayyan · G1A024009 | Menjaga kompatibilitas riwayat migrasi. Menambah tes katalog publik, batas pengembalian dan migrasi hingga 14 tes lulus. | [868ac97](https://github.com/YusufArrayyan/UAS-PBKK-ML/commit/868ac97f4ee0af043687428d61346d0c9d14ee40) |

## Lampiran B · Refleksi individu

Dalam proyek peminjaman barang UKM, saya berfokus pada cara sistem menentukan apakah suatu permintaan bisa dipenuhi. Saya menguji asumsi bahwa semua pinjaman yang beririsan dengan rentang permintaan dapat langsung dijumlahkan. Contoh dua peminjaman pada hari yang berbeda memperlihatkan kelemahan pendekatan tersebut. Jika masing-masing memakai satu proyektor pada Senin dan Rabu, satu dari dua proyektor masih tersedia sepanjang Senin sampai Rabu. Pengujian otomatis mengonfirmasi hasil itu.

Rancangan backend menggunakan Express dan SQLite. Saya memisahkan pemeriksaan sesi, aturan peminjaman, dan akses basis data agar setiap bagian dapat diuji. Keputusan yang paling berpengaruh adalah menghitung puncak pemakaian dalam satu rentang tanggal dan memeriksa stok di dalam transaksi yang sama dengan penyimpanan. Ketika dua permintaan bersamaan mencoba memesan seluruh stok, hanya satu yang berhasil.

Saat meninjau pembatalan, saya menemukan risiko lain. Pengurus mungkin masih melihat daftar lama ketika anggota sudah membatalkan permintaannya. Jika nomor tersebut dipakai kembali, persetujuan dapat mengenai orang lain. Perbaikan pada migrasi kedua mencegah penggunaan ulang nomor. Pengujian tambahan memeriksa bahwa permintaan lama tidak ditemukan dan permintaan baru tetap menunggu keputusan.

Pada proyek berikutnya, saya ingin mendiskusikan lebih awal berapa lama pengajuan tertunda boleh menahan stok dan bagaimana pengurus menangani keterlambatan. Hasil pengujian teknis memberi bukti tentang perilaku program. Untuk menilai apakah alurnya memudahkan pengurus, saya masih membutuhkan hasil pengamatan pengguna saat mereka mencoba tugas yang sama.

## Penilaian sejawat

| Rekan | Skor 1–4 | Bukti kontribusi |
|---|---|---|
| Anggota 2 · Frontend dan Integrasi | Belum dinilai | Belum tersedia |
| Anggota 3 · QA dan Pengembangan | Belum dinilai | Belum tersedia |

Penilaian menunggu bukti kontribusi masing-masing rekan. Uji pengguna dan revisi berdasarkan masukan pengguna belum dilaporkan.

## Penggunaan AI

Codex membantu membaca panduan, menulis kode dan dokumentasi, menguji backend, menerbitkan aplikasi, dan menyusun refleksi berdasarkan catatan teknis. Hasil pengujian otomatis tercatat dalam [bukti terminal](Hasil%20Pengujian.txt).
