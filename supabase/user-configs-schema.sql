-- User Configs Schema Update for DragonForce VPN Portal
-- Run this in Supabase SQL Editor

-- Drop the old configs table structure and recreate with new schema
-- WARNING: This will delete existing config data. Skip if you have important data.

-- First, drop dependent tables/constraints if any
DROP TABLE IF EXISTS downloads CASCADE;

-- Recreate configs table with order relation and config type
DROP TABLE IF EXISTS configs CASCADE;

CREATE TABLE configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  server_id UUID NOT NULL REFERENCES servers(id),

  -- Config details
  config_name VARCHAR(100) NOT NULL, -- Admin-defined name for easy identification
  config_type VARCHAR(20) NOT NULL, -- 'highend', 'torrent', 'lowend'
  config_data TEXT NOT NULL, -- The actual V2Ray config string

  -- Status
  is_active BOOLEAN DEFAULT true,
  downloads INTEGER DEFAULT 0,

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE, -- Optional expiry based on package duration

  -- Ensure unique config per order+type
  UNIQUE(order_id, config_type)
);

-- Indexes
CREATE INDEX idx_configs_user_id ON configs(user_id);
CREATE INDEX idx_configs_order_id ON configs(order_id);
CREATE INDEX idx_configs_is_active ON configs(is_active);

-- RLS
ALTER TABLE configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access to configs" ON configs
  FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Users can view their own configs" ON configs
  FOR SELECT USING (auth.uid() = user_id);

-- Recreate downloads table
CREATE TABLE IF NOT EXISTS downloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  config_id UUID NOT NULL REFERENCES configs(id) ON DELETE CASCADE,
  downloaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_downloads_user_id ON downloads(user_id);
CREATE INDEX idx_downloads_config_id ON downloads(config_id);

ALTER TABLE downloads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access to downloads" ON downloads
  FOR ALL USING (auth.role() = 'service_role');
