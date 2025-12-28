-- Migration to add server tier restriction to offers/promo codes
-- Run this in Supabase SQL Editor

-- Add server_tier_restriction column to offers table
ALTER TABLE offers ADD COLUMN IF NOT EXISTS server_tier_restriction VARCHAR(20) DEFAULT 'all';
-- Values: 'all', 'lowend', 'highend', 'torrent'

-- Comment for clarity
COMMENT ON COLUMN offers.server_tier_restriction IS 'Restrict promo code to specific server tier: all (no restriction), lowend, highend, or torrent';
