-- ============================================================
--  REPAIR SCRIPT — run ONCE in the Supabase SQL Editor
--  ------------------------------------------------------------
--  Only needed if you ran an OLDER version of schema.sql that
--  lacked UNIQUE(username) on admin_credentials and could have
--  inserted duplicate rows when executed more than once.
--  Safe to run even on a healthy database.
-- ============================================================

-- 1. Remove duplicate admin rows (keeps the lowest id)
DELETE FROM admin_credentials
WHERE id > (
  SELECT MIN(id) FROM admin_credentials c2
  WHERE c2.username = admin_credentials.username
);

-- 2. Enforce one row per username going forward
--    (skip if the constraint already exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'admin_credentials_username_key'
      AND conrelid = 'admin_credentials'::regclass
  ) THEN
    ALTER TABLE admin_credentials
      ADD CONSTRAINT admin_credentials_username_key UNIQUE (username);
  END IF;
END $$;

-- 3. Make sure exactly one admin row exists
INSERT INTO admin_credentials (username, pwd_hash)
SELECT 'admin', '$2a$12$placeholder_run_edge_function_to_set_password'
WHERE NOT EXISTS (SELECT 1 FROM admin_credentials WHERE username = 'admin');

-- Done. After this, call the init endpoint once to set the real
-- password hash (see SUPABASE-SETUP.md → "Initialize the admin password").
