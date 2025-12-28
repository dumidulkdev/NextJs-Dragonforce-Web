-- Orders/Checkout Schema for DragonForce VPN Portal
-- Run this in Supabase SQL Editor

-- Add server_tier column to servers table
ALTER TABLE servers ADD COLUMN IF NOT EXISTS server_tier VARCHAR(20) DEFAULT 'lowend';
-- server_tier: 'lowend' (free), 'highend' (+3000 LKR)

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  package_id UUID NOT NULL REFERENCES packages(id),
  server_id UUID NOT NULL REFERENCES servers(id),

  -- Quantity & Pricing
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price DECIMAL(10, 2) NOT NULL, -- Original package price
  highend_fee DECIMAL(10, 2) DEFAULT 0, -- 3000 LKR if highend server
  discount_amount DECIMAL(10, 2) DEFAULT 0, -- Promo code discount
  total_price DECIMAL(10, 2) NOT NULL, -- Final price after all calculations

  -- Promo Code
  promo_code VARCHAR(50), -- Applied promo code
  discount_percentage INTEGER, -- % discount from promo

  -- Verification Token
  verification_token VARCHAR(6) NOT NULL, -- 6-digit token for payment

  -- Payment Details
  payment_slip_url TEXT, -- Uploaded payment slip URL
  payment_slip_path TEXT, -- Storage path for cleanup

  -- Status
  status VARCHAR(20) DEFAULT 'pending', -- pending, approved, rejected, completed
  admin_notes TEXT, -- Notes from admin when processing

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  processed_at TIMESTAMP WITH TIME ZONE -- When admin processes the order
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_verification_token ON orders(verification_token);

-- RLS for orders
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access to orders" ON orders
  FOR ALL USING (auth.role() = 'service_role');

-- Trigger to update updated_at
CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Storage bucket for payment slips (run in Supabase Dashboard -> Storage)
-- Create a bucket named 'payment-slips' with these settings:
-- - Public: false (private bucket)
-- - File size limit: 5MB
-- - Allowed mime types: image/jpeg, image/png, image/webp, application/pdf
