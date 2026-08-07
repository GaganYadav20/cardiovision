-- ============================================
-- CardioVision - Add Users & Profiles (Migration)
-- ============================================
-- Run once against existing databases that were created from
-- cardiovision_schema.sql BEFORE the users/profiles feature.
-- (The earlier migration_remove_auth.sql dropped the `users` table.)
--
-- This migration:
--   1. Re-creates the `users` table (app-generated UUIDs)
--   2. Creates the `profiles` table
--   3. Adds primary keys, the email unique constraint, the per-user
--      profile uniqueness constraint, and the profiles -> users FK
--
-- Idempotent: safe to re-run.

BEGIN;

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;

-- ---------------------------------------------------------------------------
-- 1. users table
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
    id uuid NOT NULL,
    first_name character varying(255),
    last_name character varying(255),
    email character varying(255) NOT NULL,
    phone character varying(255),
    avatar_url character varying(255),
    password_hash character varying(255),
    role character varying(255),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------------
-- 2. profiles table
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id bigint NOT NULL,
    profile_name character varying(255) NOT NULL,
    patient_name character varying(255) NOT NULL,
    date_of_birth date,
    gender character varying(255),
    relationship character varying(255),
    notes text,
    user_id uuid NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE SEQUENCE IF NOT EXISTS public.profiles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

ALTER SEQUENCE public.profiles_id_seq OWNED BY public.profiles.id;

ALTER TABLE public.profiles ALTER COLUMN id SET DEFAULT nextval('public.profiles_id_seq'::regclass);

-- ---------------------------------------------------------------------------
-- 3. Constraints (idempotent)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_pkey') THEN
        ALTER TABLE public.users ADD CONSTRAINT users_pkey PRIMARY KEY (id);
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_pkey') THEN
        ALTER TABLE public.profiles ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'users_email_key') THEN
        ALTER TABLE public.users ADD CONSTRAINT users_email_key UNIQUE (email);
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'uk_profiles_user_patient') THEN
        ALTER TABLE public.profiles ADD CONSTRAINT uk_profiles_user_patient UNIQUE (user_id, patient_name, date_of_birth, gender);
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_user_id_fkey') THEN
        ALTER TABLE public.profiles ADD CONSTRAINT profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);
    END IF;
END $$;

COMMIT;
