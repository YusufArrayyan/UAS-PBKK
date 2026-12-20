# Demo dan tanya jawab Anggota 1

**Muhammad Yusuf Arrayyan · G1A024009**<br>
Sistem Peminjaman Barang UKM · Universitas Bengkulu

## Paparan teknis singkat

“Pihak luar meminjam perlengkapan kepada UKM. Sekretariat mencatat identitas peminjam, asal instansi, barang, tanggal, dan jumlah. Sistem memeriksa stok pada rentang tanggal sebelum menyimpan catatan sebagai peminjaman aktif.”

## Demonstrasi lima menit

Gunakan [panduan instalasi](../README.md) untuk menyiapkan database lokal dengan stok awal. Masuk sebagai admin/pengurus. Gunakan data demo sintetis dan tutup file kredensial sebelum membagikan layar.

| Waktu | Aksi | Hal yang diperlihatkan |
|---|---|---|
| 0–1 menit | Masuk sebagai admin, pilih Proyektor. | Stok awal dua unit. |
| 1–2 menit | Klik Catat Peminjaman. Isi Himpunan Teknik, FT UNIB, dan tanggal hari ini. | Identitas pihak luar tersimpan. |
| 2–3 menit | Catat dua unit untuk rentang hari yang sama. | Sistem menyimpan status Aktif dan menolak catatan melebihi stok. |
| 3–4 menit | Buka dashboard dan filter status Aktif. | Riwayat menampilkan peminjam luar, asal, jumlah, dan tanggal. |
| 4–5 menit | Catat pengembalian sebagai admin. | Status Dikembalikan dan stok aktif kembali tersedia. |

## Jawaban teknis

**Mengapa admin mencatat langsung, bukan pihak luar mengajukan?** Setelah asumsi divalidasi, proses nyata dilakukan sekretariat UKM. Pihak luar tidak memiliki akun; sekretariat memasukkan identitas dan jadwal ke sistem.

**Apa yang mencegah akses tidak sah?** Server memvalidasi sesi pada setiap rute privat dan memeriksa role admin sebelum data peminjaman dapat dibaca atau diubah.

**Bagaimana saat dua orang mengajukan unit terakhir bersamaan?** Di lokal, transaksi SQLite mengunci proses penulisan sebelum pengecekan stok. Pada Vercel, penulisan juga memeriksa versi berkas privat. Jika versi berubah, server menolak penyimpanan dan pengguna harus memuat ulang.

**Apa bukti perbaikan teknis?** Tes membuktikan bahwa akun non-admin ditolak mencatat atau membaca catatan, stok tidak terlampaui, dan pengembalian melepas reservasi.

**Apa keterbatasannya?** Stok dihitung berdasarkan tanggal. Keterlambatan ditandai tetapi tidak otomatis memperpanjang reservasi. Pengurus tetap perlu mengecek barang fisik. Uji efektivitas pada pengguna masih menunggu kelompok.

## Pembagian bahan untuk slide kelompok

Gunakan contoh dua proyektor untuk menjelaskan opsi A dan B, [diagram arsitektur dan ERD](Rancangan%20Sistem.md) untuk memaparkan aliran data, lalu [hasil terminal](Hasil%20Pengujian.txt) untuk menunjukkan pengujian teknis. Pisahkan hasil tes teknis dari data keberhasilan tugas dan waktu pengguna.
