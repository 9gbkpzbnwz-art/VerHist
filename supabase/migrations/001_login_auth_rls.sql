-- VerHist: Username/Password Authentication, Revocable Sessions & RLS Isolation
-- Run this script once in Supabase Dashboard -> SQL Editor

-- 1. Server-only accounts table mapping unique usernames to auth.users(id)
CREATE TABLE IF NOT EXISTS public.student_accounts (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL,
  display_name text NOT NULL DEFAULT 'Абітурієнт',
  password_hash text NOT NULL,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz NULL,
  CONSTRAINT student_accounts_username_format CHECK (username ~ '^[a-z0-9][a-z0-9._-]{2,31}$')
);

CREATE UNIQUE INDEX IF NOT EXISTS student_accounts_username_lower_uidx
  ON public.student_accounts (lower(username));

-- Strict RLS: completely block direct browser (anon/authenticated) access to password hashes & user list.
-- Only the server backend using SUPABASE_SERVICE_ROLE_KEY can read/write student_accounts.
ALTER TABLE public.student_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.student_accounts FROM anon, authenticated;

-- 2. Server-only revocable sessions table (prevents token replay after logout)
CREATE TABLE IF NOT EXISTS public.student_sessions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.student_accounts(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS student_sessions_user_id_idx
  ON public.student_sessions (user_id);

ALTER TABLE public.student_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.student_sessions FROM anon, authenticated;

-- 3. Ensure learning_progress exists and enforces strict per-user RLS isolation
CREATE TABLE IF NOT EXISTS public.learning_progress (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  completed_lessons text[] DEFAULT '{}'::text[],
  points integer DEFAULT 0,
  streak integer DEFAULT 0,
  last_study_date text NULL,
  quiz_results jsonb DEFAULT '{}'::jsonb,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.learning_progress FROM anon;

DROP POLICY IF EXISTS "Users can view own progress" ON public.learning_progress;
DROP POLICY IF EXISTS "Users can insert own progress" ON public.learning_progress;
DROP POLICY IF EXISTS "Users can update own progress" ON public.learning_progress;
DROP POLICY IF EXISTS "Users can delete own progress" ON public.learning_progress;

CREATE POLICY "Users can view own progress"
  ON public.learning_progress
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own progress"
  ON public.learning_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own progress"
  ON public.learning_progress
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own progress"
  ON public.learning_progress
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
