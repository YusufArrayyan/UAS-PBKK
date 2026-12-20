ALTER TABLE loans ADD COLUMN tracking_code TEXT;
CREATE UNIQUE INDEX loan_tracking_code ON loans(tracking_code) WHERE tracking_code IS NOT NULL;
