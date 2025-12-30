-- Create PostgreSQL user for urao-helper application
-- Run this with: psql -U postgres -d urao_helper -f scripts/create-db-user.sql

-- Create user if it doesn't exist
DO
$$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_user WHERE usename = 'urao_user') THEN
    CREATE USER urao_user WITH PASSWORD 'changeme123';
    RAISE NOTICE 'User urao_user created successfully';
  ELSE
    -- User exists, update password to match .env
    ALTER USER urao_user WITH PASSWORD 'changeme123';
    RAISE NOTICE 'User urao_user already exists - password updated';
  END IF;
END
$$;

-- Grant all privileges on database
GRANT ALL PRIVILEGES ON DATABASE urao_helper TO urao_user;

-- Grant privileges on all tables in public schema
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO urao_user;

-- Grant privileges on all sequences (for auto-increment IDs)
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO urao_user;

-- Set default privileges for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO urao_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO urao_user;

-- Verify user was created
SELECT usename, usecreatedb, usesuper FROM pg_user WHERE usename = 'urao_user';

\echo ''
\echo '✓ User setup complete!'
\echo ''
\echo 'You can now test the connection with:'
\echo '  npx tsx scripts/test-db-connection.ts'
