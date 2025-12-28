-- Add backup_configs table for admin-managed backup configurations
-- These configs are shown to all users when enabled

CREATE TABLE IF NOT EXISTS backup_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    isp VARCHAR(50),
    config_data TEXT NOT NULL,
    is_visible BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for visibility lookups
CREATE INDEX IF NOT EXISTS idx_backup_configs_visible ON backup_configs(is_visible);

-- Create index for ISP lookups
CREATE INDEX IF NOT EXISTS idx_backup_configs_isp ON backup_configs(isp);

-- Add global setting to hide all backup configs at once
CREATE TABLE IF NOT EXISTS app_settings (
    key VARCHAR(100) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default setting for backup configs visibility (manual admin control)
INSERT INTO app_settings (key, value)
VALUES ('backup_configs_enabled', '{"enabled": false}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- Insert default setting for backup system auto status (triggered by server health)
INSERT INTO app_settings (key, value)
VALUES ('backup_configs_status', '{"enabled": false, "reason": "System initialized", "autoTriggered": false}'::jsonb)
ON CONFLICT (key) DO NOTHING;
