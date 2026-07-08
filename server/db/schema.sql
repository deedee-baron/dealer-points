-- Run this once to set up the database

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'staff',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dealers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  account_number VARCHAR(50) UNIQUE NOT NULL,
  accrual_rate NUMERIC(6,4) NOT NULL DEFAULT 1.0,
  coop_pct NUMERIC(6,4) NOT NULL DEFAULT 2.0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  dealer_id INTEGER NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  description VARCHAR(500),
  sales_amount NUMERIC(14,2) DEFAULT 0,
  points NUMERIC(14,2) NOT NULL,
  coop_amount NUMERIC(14,2) NOT NULL,
  type VARCHAR(10) NOT NULL CHECK (type IN ('earn','redeem')),
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS import_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  filename VARCHAR(255),
  rows_imported INTEGER DEFAULT 0,
  rows_skipped INTEGER DEFAULT 0,
  imported_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_transactions_dealer ON transactions(dealer_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date DESC);
