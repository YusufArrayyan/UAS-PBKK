-- ID lama tidak boleh menunjuk ke objek baru saat formulir masih terbuka.
ALTER TABLE loans RENAME TO old_loans;
ALTER TABLE items RENAME TO old_items;

CREATE TABLE items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK(length(trim(name)) BETWEEN 1 AND 100),
  stock INTEGER NOT NULL CHECK(stock BETWEEN 0 AND 100000)
) STRICT;
INSERT INTO items SELECT * FROM old_items;

CREATE TABLE loans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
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
INSERT INTO loans SELECT * FROM old_loans;
DROP TABLE old_loans;
DROP TABLE old_items;
CREATE INDEX loan_schedule ON loans(item_id,status,start_date,end_date);
CREATE INDEX loan_owner ON loans(user_id);
