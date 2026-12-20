CREATE TABLE borrowers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 100),
  origin TEXT NOT NULL CHECK(length(trim(origin)) BETWEEN 1 AND 100),
  contact TEXT NOT NULL DEFAULT '' CHECK(length(contact) <= 100),
  UNIQUE(name,origin,contact)
) STRICT;

ALTER TABLE loans ADD COLUMN borrower_id INTEGER REFERENCES borrowers(id);
CREATE INDEX loan_borrower ON loans(borrower_id);
