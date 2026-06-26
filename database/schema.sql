-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enums for payment methods and transaction types
DO $$ BEGIN
    CREATE TYPE payment_method AS ENUM ('DP2P', 'USDT_CRYPTO', 'ECOCASH', 'INNBUCKS', 'CASH');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE transaction_type AS ENUM ('DEPOSIT', 'WITHDRAWAL', 'INTERNAL_TRANSFER');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 1. Transactions Table
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    created_by UUID REFERENCES auth.users(id),
    type transaction_type NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    
    -- Double entry core fields
    credit_method payment_method NOT NULL, -- Where money came IN (Source)
    credit_amount NUMERIC(12, 2) NOT NULL,
    
    debit_method payment_method NOT NULL,  -- Where money went OUT (Destination)
    debit_amount NUMERIC(12, 2) NOT NULL,
    
    fee_amount NUMERIC(12, 2) DEFAULT 0.00 NOT NULL,
    notes TEXT
);

-- 2. Running Balances (Real-time pool status)
CREATE TABLE IF NOT EXISTS wallet_balances (
    method payment_method PRIMARY KEY,
    current_balance NUMERIC(12, 2) DEFAULT 0.00 NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 3. Daily Closing Balances (Historical Snapshot)
CREATE TABLE IF NOT EXISTS daily_closing_balances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    snapshot_date DATE NOT NULL UNIQUE,
    dp2p_close NUMERIC(12, 2) NOT NULL,
    crypto_close NUMERIC(12, 2) NOT NULL,
    ecocash_close NUMERIC(12, 2) NOT NULL,
    innbucks_close NUMERIC(12, 2) NOT NULL,
    cash_close NUMERIC(12, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Insert starting balances for each method if they do not exist
INSERT INTO wallet_balances (method, current_balance)
VALUES 
    ('DP2P', 0.00),
    ('USDT_CRYPTO', 0.00),
    ('ECOCASH', 0.00),
    ('INNBUCKS', 0.00),
    ('CASH', 0.00)
ON CONFLICT (method) DO NOTHING;

-- 4. Trigger to automatically update running balances when transactions are created
CREATE OR REPLACE FUNCTION update_wallet_balances_on_transaction()
RETURNS TRIGGER AS $$
BEGIN
    -- Credit Wallet (money coming in: balance INCREASES)
    UPDATE wallet_balances
    SET current_balance = current_balance + NEW.credit_amount,
        updated_at = NOW()
    WHERE method = NEW.credit_method;

    -- Debit Wallet (money going out: balance DECREASES)
    UPDATE wallet_balances
    SET current_balance = current_balance - NEW.debit_amount,
        updated_at = NOW()
    WHERE method = NEW.debit_method;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Set up the trigger
DROP TRIGGER IF EXISTS trg_update_wallet_balances ON transactions;
CREATE TRIGGER trg_update_wallet_balances
AFTER INSERT ON transactions
FOR EACH ROW
EXECUTE FUNCTION update_wallet_balances_on_transaction();

-- Enable Row Level Security (RLS)
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_closing_balances ENABLE ROW LEVEL SECURITY;

-- Simple policies (allow authenticated access for admin role operations)
CREATE POLICY "Allow authenticated read on transactions" 
ON transactions FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated insert on transactions" 
ON transactions FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated read on wallet_balances" 
ON wallet_balances FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated update on wallet_balances" 
ON wallet_balances FOR UPDATE TO authenticated USING (true);

CREATE POLICY "Allow authenticated read on daily_closing_balances" 
ON daily_closing_balances FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated insert on daily_closing_balances" 
ON daily_closing_balances FOR INSERT TO authenticated WITH CHECK (true);
