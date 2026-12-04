-- 002_rls_policies.sql
-- Enable Row Level Security on all user and community tables

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fare_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;

-- PROFILES: Users can read and modify only their own profile
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ROUTES: Publicly readable for comparisons; insertable via authenticated/public route creation
CREATE POLICY "routes_select_public"
  ON public.routes
  FOR SELECT
  USING (true);

CREATE POLICY "routes_insert_public"
  ON public.routes
  FOR INSERT
  WITH CHECK (true);

-- FARE REPORTS:
-- Public can read aggregate/report data (API & RPCs omit user identifiers).
-- Inserts must be validated server-side; direct client inserts require auth.uid() match or null.
CREATE POLICY "fare_reports_select_public"
  ON public.fare_reports
  FOR SELECT
  USING (true);

CREATE POLICY "fare_reports_insert_authenticated_or_anon"
  ON public.fare_reports
  FOR INSERT
  WITH CHECK (
    reported_by IS NULL OR auth.uid() = reported_by
  );

-- SAVED ROUTES: Strict user ownership
CREATE POLICY "saved_routes_select_own"
  ON public.saved_routes
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "saved_routes_insert_own"
  ON public.saved_routes
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "saved_routes_update_own"
  ON public.saved_routes
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "saved_routes_delete_own"
  ON public.saved_routes
  FOR DELETE
  USING (auth.uid() = user_id);

-- SEARCH HISTORY: Strict user ownership
CREATE POLICY "search_history_select_own"
  ON public.search_history
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "search_history_insert_own"
  ON public.search_history
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "search_history_delete_own"
  ON public.search_history
  FOR DELETE
  USING (auth.uid() = user_id);
