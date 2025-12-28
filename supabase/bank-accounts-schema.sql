-- Bank Details Schema for DragonForce VPN Portal
-- Run this in Supabase SQL Editor

-- Bank accounts table
CREATE TABLE IF NOT EXISTS bank_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_name VARCHAR(100) NOT NULL,
  account_name VARCHAR(100) NOT NULL,
  account_number VARCHAR(50) NOT NULL,
  branch VARCHAR(100),
  swift_code VARCHAR(20),
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for active banks
CREATE INDEX IF NOT EXISTS idx_bank_accounts_active ON bank_accounts(is_active, display_order);

-- RLS for bank_accounts
ALTER TABLE bank_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access to bank_accounts" ON bank_accounts
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Public read access to active bank_accounts" ON bank_accounts
  FOR SELECT USING (is_active = true);

-- Trigger to update updated_at
CREATE TRIGGER update_bank_accounts_updated_at
  BEFORE UPDATE ON bank_accounts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
