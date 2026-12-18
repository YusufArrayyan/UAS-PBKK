# Rancangan backend dan bahan proposal Anggota 1

**Muhammad Yusuf Arrayyan · G1A024009**

## Masukan Lampiran A, baris 3 dan 4

Pengunjung dapat mencari barang di katalog. Anggota masuk untuk memeriksa sisa stok pada tanggal tertentu, mengajukan jumlah unit, memperbaiki atau membatalkan permintaan tertunda, serta melihat riwayat sendiri. Pengurus perlu mengelola barang, memeriksa semua permintaan, menyetujui atau menolak, lalu mencatat pengembalian. Server harus mencegah anggota mengakses fungsi pengurus dan menolak pemesanan melebihi stok.

| Pilihan | Cara kerja | Kelebihan | Risiko |
|---|---|---|---|
| A · Persetujuan manual penuh | Semua permintaan masuk antrean. Pengurus membandingkan jadwal satu per satu. | Mudah dibuat dan pengurus bebas mengatur prioritas. | Dua pengajuan dapat berebut unit terakhir. Anggota baru mendapat kepastian setelah diperiksa. |
| B · Cek otomatis lalu persetujuan pengurus | Server memeriksa tanggal dan jumlah sebelum menyimpan. Pengurus tetap memutuskan kelayakan. | Anggota segera tahu kekurangan stok. Pengajuan bersamaan diperiksa bergiliran. | Pengajuan tertunda menahan stok sehingga pengurus perlu rutin membersihkan antrean. |

**Pilihan awal B.** Jika dua anggota meminta masing-masing dua proyektor pada hari yang sama dan stok hanya dua, satu pengajuan masuk antrean. Pemohon kedua langsung dapat memilih tanggal lain. Kelompok perlu mengonfirmasi kebijakan penahanan stok dengan pengurus saat wawancara.

Express dipilih karena routing dan middleware dapat memisahkan autentikasi dari aturan peminjaman, serta tim dapat memakai JavaScript di kedua sisi. SQLite cukup untuk demo satu UKM tanpa layanan database tambahan. Pada pembagian MVC, model dan aturan data berada di migrasi, db.js dan rules.js, controller HTTP berada di app.js dan auth.js, sedangkan view berada di direktori public. Controller mengembalikan JSON.

## Diagram arsitektur

```mermaid
flowchart LR
    U[Anggota atau pengurus] --> V[Antarmuka web]
    V -->|HTTP JSON dan cookie| A[Express]
    A -->|Katalog publik| R
    A -->|Akses privat| M[Middleware sesi dan peran]
    M --> C[Controller barang dan pinjaman]
    C --> R[Validasi dan hitung stok]
    R --> D[(SQLite)]
    C -->|Transaksi tulis| D
    M -->|Sesi dan pengguna| D
    C -->|JSON| V
```

## ERD

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : memiliki
    USERS ||--o{ LOANS : mengajukan
    USERS o|--o{ LOANS : memutuskan
    ITEMS ||--o{ LOANS : dipinjam
    USERS {
        int id PK
        text name
        text email UK
        text password_hash
        text role
    }
    ITEMS {
        int id PK
        text name UK
        int stock
    }
    LOANS {
        int id PK
        int user_id FK
        int item_id FK
        int quantity
        text start_date
        text end_date
        text status
        text created_at
        int handled_by FK
        text returned_at
    }
    SESSIONS {
        text digest PK
        int user_id FK
        int expires_at
    }
```

Satu pengajuan berisi satu jenis barang dengan satu atau lebih unit. handled_by menunjuk admin yang memutuskan permintaan. Waktu audit dicatat dalam UTC, tanggal pinjam mengikuti WIB. Tabel migrations hanya melacak berkas SQL yang sudah diterapkan.

## Aturan dan contoh untuk demo

1. Anggota mengirim jumlah bulat positif dan tanggal mulai hari ini atau sesudahnya. Tanggal akhir boleh sama dengan tanggal mulai. Identitas pemohon berasal dari sesi.
2. Pengajuan pending dan approved menahan unit pada kedua tanggal batas. Ketika mengedit atau menyetujui, server mengecualikan pengajuan yang diperiksa. Transaksi BEGIN IMMEDIATE mencakup pemeriksaan dan penulisan untuk menghindari perebutan unit terakhir.
3. Misalnya satu proyektor dipinjam Senin dan satu lagi Rabu. Dari dua unit, satu tetap tersedia untuk permintaan Senin–Rabu. Algoritma mengurutkan kejadian mulai dan akhir, kemudian mencari jumlah maksimum yang digunakan bersamaan. Biayanya O(n log n) untuk n jadwal terkait.
4. Admin dapat mengubah pending menjadi approved atau rejected. Pengembalian hanya berlaku untuk approved sejak tanggal mulai. Rejected dan returned melepas reservasi. Pengurangan stok tidak boleh melanggar jadwal yang masih berlaku.
5. Batas rancangan saat ini adalah ketersediaan berdasarkan jadwal. Barang yang terlambat kembali tidak otomatis memperpanjang reservasi. Pengurus perlu memeriksa kondisi fisik sebelum menyerahkan barang. Antarmuka menandai pinjaman approved yang melewati tanggal akhir sebagai terlambat.

## Bahan tanya jawab

**Mengapa tidak cukup menyembunyikan tombol admin?** Permintaan HTTP bisa dikirim langsung. Middleware memeriksa peran dari database pada setiap permintaan. Saat membaca pinjaman, server juga memeriksa pemilik.

**Mengapa stok katalog tidak dikurangi permanen saat disetujui?** Stok katalog menyatakan kapasitas fisik. Jumlah yang bisa dipinjam bergantung pada rentang tanggal. Mengurangi kapasitas permanen akan menghalangi pemesanan di tanggal lain.

**Apa yang diperbaiki saat pengujian teknis?** ID yang digunakan ulang setelah pembatalan dapat membuat tindakan dari daftar lama mengenai pemohon lain. Migrasi kedua memakai AUTOINCREMENT. Tes regresi memastikan keputusan untuk ID yang dibatalkan menghasilkan 404 dan pengajuan baru tetap pending.
