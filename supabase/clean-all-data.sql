-- DANGER: This script will DELETE ALL DATA from the database
-- Only run this in development/testing environments
-- NEVER run this on production!

-- Disable triggers temporarily for faster deletion
SET session_replication_role = 'replica';

-- Delete data in correct order (respecting foreign key constraints)
-- Start with tables that have foreign keys pointing to other tables

-- Delete downloads (references configs and users)
TRUNCATE TABLE downloads CASCADE;

-- Delete configs (references users, orders, servers)
TRUNCATE TABLE configs CASCADE;

-- Delete orders (references users, packages, servers)
TRUNCATE TABLE orders CASCADE;

-- Delete subscriptions (references users and packages)
TRUNCATE TABLE subscriptions CASCADE;

-- Delete purchases (references users and packages)
TRUNCATE TABLE purchases CASCADE;

-- Delete sessions (references users)
TRUNCATE TABLE sessions CASCADE;

-- Delete posts (references users as author)
TRUNCATE TABLE posts CASCADE;

-- Delete bank_accounts (no foreign keys)
TRUNCATE TABLE bank_accounts CASCADE;

-- Delete offers (promo codes table)
TRUNCATE TABLE offers CASCADE;

-- Delete packages (no foreign keys, but referenced by others - already cleared)
TRUNCATE TABLE packages CASCADE;

-- Delete servers (no foreign keys, but referenced by others - already cleared)
TRUNCATE TABLE servers CASCADE;

-- Finally delete users (referenced by many tables - already cleared)
TRUNCATE TABLE users CASCADE;

-- Re-enable triggers
SET session_replication_role = 'origin';

-- Verify all tables are empty
SELECT 'users' as table_name, COUNT(*) as row_count FROM users
UNION ALL SELECT 'sessions', COUNT(*) FROM sessions
UNION ALL SELECT 'packages', COUNT(*) FROM packages
UNION ALL SELECT 'servers', COUNT(*) FROM servers
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'configs', COUNT(*) FROM configs
UNION ALL SELECT 'subscriptions', COUNT(*) FROM subscriptions
UNION ALL SELECT 'purchases', COUNT(*) FROM purchases
UNION ALL SELECT 'downloads', COUNT(*) FROM downloads
UNION ALL SELECT 'posts', COUNT(*) FROM posts
UNION ALL SELECT 'bank_accounts', COUNT(*) FROM bank_accounts
UNION ALL SELECT 'offers', COUNT(*) FROM offers;
