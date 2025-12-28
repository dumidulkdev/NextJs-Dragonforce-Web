-- Migration to add torrent server tier support
-- Run this in Supabase SQL Editor

-- Update server_tier comment to include torrent
COMMENT ON COLUMN servers.server_tier IS 'Server tier: lowend (base price), highend (+3000 LKR, includes torrent), torrent (Rs. 3500 standalone)';

-- Add tier_fee column if it doesn't exist (handles both fresh installs and migrations)
DO $$
BEGIN
    -- Check if highend_fee exists and rename it
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'highend_fee') THEN
        ALTER TABLE orders RENAME COLUMN highend_fee TO tier_fee;
    -- If tier_fee doesn't exist either, create it
    ELSIF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'tier_fee') THEN
        ALTER TABLE orders ADD COLUMN tier_fee DECIMAL(10, 2) DEFAULT 0;
    END IF;
END $$;

-- Add server_tier column to orders for tracking
ALTER TABLE orders ADD COLUMN IF NOT EXISTS server_tier VARCHAR(20) DEFAULT 'lowend';

-- Comment for clarity
COMMENT ON COLUMN orders.tier_fee IS 'Tier fee: highend = Rs. 3000 (includes torrent), torrent = Rs. 3500 (standalone)';
COMMENT ON COLUMN orders.server_tier IS 'Server tier at time of purchase: lowend, highend, or torrent';
