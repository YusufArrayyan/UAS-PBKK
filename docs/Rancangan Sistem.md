# Rancangan Sistem Pencatatan Peminjaman Luar UKM

**Muhammad Yusuf Arrayyan - G1A024009**

## Masalah dan asumsi

Peminjaman barang UKM kepada pihak luar dicatat melalui buku atau chat sehingga identitas peminjam, jadwal, stok, dan pengembalian mudah tidak sinkron. Pengguna sistem adalah pengurus/sekretariat UKM. Pihak luar tidak memiliki akun dan tidak mengajukan permintaan melalui aplikasi.

## Alternatif desain

| Pilihan | Cara kerja | Keunggulan | Risiko |
|---|---|---|---|
| A. Pencatatan tanpa validasi | Admin mencatat barang dan tanggal tanpa menghitung bentrok. | Cepat dan mudah dibuat. | Satu barang dapat tercatat melebihi stok. |
| B. Pencatatan dengan pemeriksaan stok | Admin mengisi identitas dan jadwal; server memeriksa stok pada rentang tanggal sebelum menyimpan. | Mencegah bentrok dan menghasilkan status peminjaman langsung. | Membutuhkan aturan tanggal dan transaksi atomik. |

Pilihan awal adalah B. Peminjaman dicatat langsung sebagai aktif. Sistem menghitung peminjaman berstatus approved pada rentang tanggal, sehingga pengembalian melepas kapasitas untuk jadwal lain.

## Arsitektur

Express menangani HTTP, middleware autentikasi/otorisasi, controller, dan JSON. SQLite menyimpan user, borrower, item, loan, dan session. MVC setara:

- View: `public/`
- Controller: `src/app.js` dan `src/auth.js`
- Model/data dan aturan: `src/db.js`, `src/rules.js`, migrasi dan seeder

## ERD

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : memiliki
    USERS ||--o{ LOANS : mencatat
    BORROWERS ||--o{ LOANS : meminjam
    ITEMS ||--o{ LOANS : dipinjam

    USERS {
        int id PK
        text name
        text email UK
        text password_hash
        text role
    }
    BORROWERS {
        int id PK
        text name
        text origin
        text contact
    }
    ITEMS {
        int id PK
        text name UK
        int stock
    }
    LOANS {
        int id PK
        int user_id FK
        int borrower_id FK
        int item_id FK
        int quantity
        text start_date
        text end_date
        text status
        int handled_by FK
        text returned_at
    }
    SESSIONS {
        text digest PK
        int user_id FK
        int expires_at
    }
```

## Alur utama

1. Admin masuk.
2. Admin memilih barang.
3. Admin mengisi nama, asal, kontak, tanggal, dan jumlah peminjam luar.
4. Server memvalidasi data dan mengecek stok pada rentang tanggal.
5. Server menyimpan borrower dan loan berstatus aktif dalam satu transaksi.
6. Dashboard menampilkan catatan dan status terlambat.
7. Setelah barang kembali, admin mengubah status menjadi dikembalikan.

## Aturan stok

- Peminjaman aktif dan terlambat menahan unit sampai dikembalikan.
- Tanggal mulai dan akhir inklusif.
- Pencatatan dapat dilakukan pada tanggal sebelumnya untuk rekonsiliasi catatan lama.
- Dua transaksi pencatatan tidak boleh melebihi stok.
- Pengembalian hanya dapat dilakukan pada atau sesudah tanggal mulai.
