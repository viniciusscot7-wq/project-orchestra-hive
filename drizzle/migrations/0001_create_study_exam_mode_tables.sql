CREATE TABLE public.study_profiles (
  user_id uuid PRIMARY KEY,
  exam text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_profiles TO authenticated;
GRANT ALL ON public.study_profiles TO service_role;
ALTER TABLE public.study_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read own profile" ON public.study_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Students insert own profile" ON public.study_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Students update own profile" ON public.study_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Students delete own profile" ON public.study_profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.study_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  exam text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  topic text NOT NULL DEFAULT '',
  correct integer NOT NULL DEFAULT 0,
  total integer NOT NULL DEFAULT 0,
  seconds integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_records TO authenticated;
GRANT ALL ON public.study_records TO service_role;
ALTER TABLE public.study_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read own records" ON public.study_records FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Students insert own records" ON public.study_records FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Students update own records" ON public.study_records FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Students delete own records" ON public.study_records FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX study_records_user_day_idx ON public.study_records (user_id, created_at);

CREATE TABLE public.study_errors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  question jsonb NOT NULL,
  exam text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  wrong_answer text NOT NULL DEFAULT '',
  seen_at timestamptz NOT NULL DEFAULT now(),
  solved boolean NOT NULL DEFAULT false
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_errors TO authenticated;
GRANT ALL ON public.study_errors TO service_role;
ALTER TABLE public.study_errors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read own errors" ON public.study_errors FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Students insert own errors" ON public.study_errors FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Students update own errors" ON public.study_errors FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Students delete own errors" ON public.study_errors FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX study_errors_user_seen_idx ON public.study_errors (user_id, seen_at);

CREATE TABLE public.study_reviews (
  user_id uuid NOT NULL,
  card_id text NOT NULL,
  card jsonb NOT NULL,
  exam text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  box smallint NOT NULL DEFAULT 1,
  due_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, card_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_reviews TO authenticated;
GRANT ALL ON public.study_reviews TO service_role;
ALTER TABLE public.study_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read own reviews" ON public.study_reviews FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Students insert own reviews" ON public.study_reviews FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Students update own reviews" ON public.study_reviews FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Students delete own reviews" ON public.study_reviews FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX study_reviews_due_idx ON public.study_reviews (user_id, due_at);