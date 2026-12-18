# Bahan individu Anggota 1 · Backend dan Data

## Logbook Lampiran A

Draf berdasarkan pekerjaan di repositori lokal. Isi identitas dan periksa aktivitas sebelum diserahkan. Bukti dapat diperiksa dengan git show diikuti kode commit.

| Hari/Tanggal | Nama/NPM | Aktivitas dan hasil | Bukti |
|---|---|---|---|
| Jumat, 18 Desember 2026 | [Nama/NPM] | Menyiapkan Express, migrasi, relasi data dan akun sintetis. | 9947e4b |
| Jumat, 18 Desember 2026 | [Nama/NPM] | Menerapkan autentikasi, otorisasi, CRUD dan pemeriksaan jadwal. | 39f137f |
| Jumat, 18 Desember 2026 | [Nama/NPM] | Menangani risiko penggunaan ulang ID dan memeriksa 11 skenario HTTP. | f8b9889 dan hasil-uji.txt |
| Jumat, 18 Desember 2026 | [Nama/NPM] | Menyiapkan bahan proposal, ERD dan arsitektur. Memverifikasi demo dari instalasi bersih hingga returned. | [Desain](desain.md) dan [README](../README.md) |

## Draf refleksi Lampiran B

Sesuaikan dengan pengalaman pribadi, khususnya asumsi awal dan temuan uji pengguna. Draf ini hanya memakai bukti teknis yang tersedia.

Dalam proyek peminjaman barang UKM, saya berfokus pada cara sistem menentukan apakah suatu permintaan bisa dipenuhi. Asumsi awal yang saya tinjau adalah bahwa semua pinjaman yang beririsan dengan rentang permintaan dapat langsung dijumlahkan. Contoh dua peminjaman pada hari yang berbeda memperlihatkan kelemahan pendekatan tersebut. Jika masing-masing memakai satu proyektor pada Senin dan Rabu, satu dari dua proyektor masih tersedia sepanjang Senin sampai Rabu. Pengujian otomatis mengonfirmasi hasil itu.

Rancangan backend menggunakan Express dan SQLite. Saya memisahkan pemeriksaan sesi, aturan peminjaman, dan akses basis data agar setiap bagian dapat diuji. Keputusan yang paling berpengaruh adalah menghitung puncak pemakaian dalam satu rentang tanggal dan memeriksa stok di dalam transaksi yang sama dengan penyimpanan. Ketika dua permintaan bersamaan mencoba memesan seluruh stok, hanya satu yang berhasil.

Saat meninjau pembatalan, saya menemukan risiko lain. Pengurus mungkin masih melihat daftar lama ketika anggota sudah membatalkan permintaannya. Jika nomor tersebut dipakai kembali, persetujuan dapat mengenai orang lain. Perbaikan pada migrasi kedua mencegah penggunaan ulang nomor. Pengujian tambahan memeriksa bahwa permintaan lama tidak ditemukan dan permintaan baru tetap menunggu keputusan.

Pada proyek berikutnya, saya ingin mendiskusikan lebih awal berapa lama pengajuan tertunda boleh menahan stok dan bagaimana pengurus menangani keterlambatan. Hasil pengujian teknis memberi bukti tentang perilaku program. Untuk menilai apakah alurnya memudahkan pengurus, saya masih membutuhkan hasil pengamatan pengguna saat mereka mencoba tugas yang sama.

## Penilaian sejawat Lampiran B

Isi skor 1–4 berdasarkan kontribusi nyata. Sertakan tautan commit, hasil uji atau catatan kerja yang telah diperiksa.

| Rekan | Skor 1–4 | Bukti singkat dan alasan |
|---|---|---|
| Anggota 2 · [Nama] | — | [Bukti integrasi UI dengan API] |
| Anggota 3 · [Nama] | — | [Bukti QA, inovasi atau dokumentasi] |

## Catatan penggunaan AI untuk laporan

Codex digunakan untuk membaca panduan, menyusun rancangan, menghasilkan kode backend dan migrasi, menjalankan pengujian teknis serta menyiapkan draf dokumentasi. Tambahkan rincian peninjauan dan perubahan yang dilakukan sendiri oleh tim. Hasil wawancara, revisi berdasarkan uji pengguna dan penilaian rekan belum tersedia.
