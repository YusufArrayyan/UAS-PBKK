# Demo dan tanya jawab Anggota 1

**Muhammad Yusuf Arrayyan · G1A024009**<br>
Sistem Peminjaman Barang UKM · Universitas Bengkulu

## Paparan teknis singkat

“Dua anggota bisa meminta proyektor yang sama pada jam yang berdekatan. Karena itu, sistem memeriksa jumlah unit di setiap tanggal sebelum menyimpan pengajuan. Pengurus tetap memutuskan apakah pengajuan layak disetujui. Data pemohon selalu diambil dari sesi, sehingga anggota tidak dapat membuat pinjaman atas nama orang lain.”

## Demonstrasi lima menit

Gunakan [panduan instalasi](../README.md) untuk menyiapkan database lokal dengan stok awal. Buka dua profil browser terpisah agar sesi anggota dan admin tidak tertukar. Gunakan data demo lokal dan tutup file kredensial sebelum membagikan layar.

| Waktu | Aksi | Hal yang diperlihatkan |
|---|---|---|
| 0–1 menit | Masuk sebagai Andi, cari Proyektor, lalu pilih hari ini. | Stok awal dua unit. |
| 1–2 menit | Ajukan dua unit untuk hari ini. Buka Pinjaman Saya. | Pengajuan berstatus Menunggu. |
| 2–3 menit | Kembali ke katalog. Pilih Cek tanggal lain untuk Proyektor dan coba ajukan satu unit pada hari yang sama. | Sistem menolak bentrok. Tutup formulir. |
| 3–4 menit | Masuk sebagai admin di profil kedua, periksa nama dan tanggal, lalu setujui pengajuan Andi. | Hanya pengurus yang memiliki tombol persetujuan. |
| 4–5 menit | Catat pengembalian sebagai admin. Muat ulang riwayat dan katalog Andi. | Status Dikembalikan dan stok kembali dua unit. |

## Jawaban teknis

**Kalau pengajuan otomatis diperiksa, mengapa masih perlu admin?** Stok menjawab apakah barang tersedia. Pengurus memeriksa kelayakan penggunaannya dan memastikan barang benar-benar kembali.

**Apa yang mencegah perubahan data orang lain?** Server mengambil identitas dari sesi. Pinjaman dengan pemilik berbeda tidak ditampilkan kepada anggota lain. Rute keputusan memerlukan peran admin.

**Bagaimana saat dua orang mengajukan unit terakhir bersamaan?** Di lokal, transaksi SQLite mengunci proses penulisan sebelum pengecekan stok. Pada Vercel, penulisan juga memeriksa versi berkas privat. Jika versi berubah, server menolak penyimpanan dan pengguna harus memuat ulang.

**Apa bukti perbaikan teknis?** Tes ID lama membuktikan bahwa setelah pembatalan, keputusan yang memakai ID tersebut gagal dengan HTTP 404. Pengajuan baru tetap menunggu.

**Apa keterbatasannya?** Stok dihitung berdasarkan tanggal. Keterlambatan ditandai tetapi tidak otomatis memperpanjang reservasi. Pengurus tetap perlu mengecek barang fisik. Uji efektivitas pada pengguna masih menunggu kelompok.

## Pembagian bahan untuk slide kelompok

Gunakan contoh dua proyektor untuk menjelaskan opsi A dan B, [diagram arsitektur dan ERD](Rancangan%20Sistem.md) untuk memaparkan aliran data, lalu [hasil terminal](Hasil%20Pengujian.txt) untuk menunjukkan pengujian teknis. Pisahkan hasil tes teknis dari data keberhasilan tugas dan waktu pengguna.
