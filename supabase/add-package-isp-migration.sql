-- Add ISP column to packages table
-- isp: Sri Lankan ISP provider (mobitel, dialog, slt, hutch, airtel)

ALTER TABLE packages ADD COLUMN IF NOT EXISTS isp VARCHAR(50);

-- Create index for ISP lookups
CREATE INDEX IF NOT EXISTS idx_packages_isp ON packages(isp);
