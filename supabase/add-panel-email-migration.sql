-- Add panel_email field to configs table
-- This stores the actual email/identifier used in the 3X-UI panel

ALTER TABLE configs ADD COLUMN IF NOT EXISTS panel_email VARCHAR(50);

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_configs_panel_email ON configs(panel_email);

-- Comment
COMMENT ON COLUMN configs.panel_email IS 'The email/identifier used in the 3X-UI panel for traffic tracking';
