-- Add server_type column to servers table
-- server_type: 'regular' (normal servers), 'torrent' (torrent-specific servers)

ALTER TABLE servers ADD COLUMN IF NOT EXISTS server_type VARCHAR(20) DEFAULT 'regular';

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_servers_server_type ON servers(server_type);

-- Example: Update existing servers if needed
-- UPDATE servers SET server_type = 'torrent' WHERE name ILIKE '%torrent%';
