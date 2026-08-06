-- ============================================
-- CardioVision - Remove Authentication (Migration)
-- ============================================
-- Run once against existing databases that were created BEFORE the auth
-- removal. Fresh installs should use cardiovision_schema.sql instead.
--
-- This migration:
--   1. Drops the `users` table
--   2. Drops the `user_id` column from all four business tables
--   3. Removes any foreign-key constraints / indexes left behind by
--      earlier Hibernate-managed schema (ddl-auto: update cannot drop columns)
--
-- Idempotent: safe to re-run.

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Drop any foreign-key constraints that point at the users table
-- ---------------------------------------------------------------------------
DO $$
DECLARE
    fk record;
BEGIN
    FOR fk IN
        SELECT conrelid::regclass AS table_name, conname
        FROM pg_constraint
        WHERE contype = 'f'
          AND confrelid = 'public.users'::regclass
    LOOP
        EXECUTE format('ALTER TABLE %s DROP CONSTRAINT IF EXISTS %I', fk.table_name, fk.conname);
    END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 2. Drop indexes on the user_id columns
-- ---------------------------------------------------------------------------
DO $$
DECLARE
    idx record;
BEGIN
    FOR idx IN
        SELECT schemaname, tablename, indexname
        FROM pg_indexes
        WHERE indexdef ILIKE '%user_id%'
          AND tablename IN ('chat_history', 'dashboard', 'ocr_data', 'predictions')
    LOOP
        EXECUTE format('DROP INDEX IF EXISTS %I.%I', idx.schemaname, idx.indexname);
    END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 3. Drop the user_id columns
-- ---------------------------------------------------------------------------
ALTER TABLE public.chat_history DROP COLUMN IF EXISTS user_id;
ALTER TABLE public.dashboard    DROP COLUMN IF EXISTS user_id;
ALTER TABLE public.ocr_data     DROP COLUMN IF EXISTS user_id;
ALTER TABLE public.predictions  DROP COLUMN IF EXISTS user_id;

-- ---------------------------------------------------------------------------
-- 4. Drop the users table
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS public.users;

COMMIT;
