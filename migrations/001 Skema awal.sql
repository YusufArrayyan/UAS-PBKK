CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','anggota'))
) STRICT;

CREATE TABLE items (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK(length(trim(name)) BETWEEN 1 AND 100),
  stock INTEGER NOT NULL CHECK(stock BETWEEN 0 AND 100000)
) STRICT;

CREATE TABLE loans (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  item_id INTEGER NOT NULL REFERENCES items(id),
  quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 100000),
  start_date TEXT NOT NULL CHECK(date(start_date) IS start_date),
  end_date TEXT NOT NULL CHECK(date(end_date) IS end_date AND end_date >= start_date),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','returned')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  handled_by INTEGER REFERENCES users(id),
  returned_at TEXT
) STRICT;
CREATE INDEX loan_schedule ON loans(item_id,status,start_date,end_date);
CREATE INDEX loan_owner ON loans(user_id);

CREATE TABLE sessions (
  digest TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
) STRICT;
