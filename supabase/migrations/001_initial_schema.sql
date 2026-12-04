-- 001_initial_schema.sql
-- Enable PostGIS for geographic route matching
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Profiles table linked to Supabase auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT CHECK (display_name IS NULL OR char_length(display_name) <= 80),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Automatically create a profile row when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Canonical routes with PostGIS geography points
CREATE TABLE IF NOT EXISTS public.routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pickup_label TEXT NOT NULL CHECK (char_length(trim(pickup_label)) BETWEEN 2 AND 200),
  pickup_lat DOUBLE PRECISION NOT NULL CHECK (pickup_lat BETWEEN -90 AND 90),
  pickup_lng DOUBLE PRECISION NOT NULL CHECK (pickup_lng BETWEEN -180 AND 180),
  drop_label TEXT NOT NULL CHECK (char_length(trim(drop_label)) BETWEEN 2 AND 200),
  drop_lat DOUBLE PRECISION NOT NULL CHECK (drop_lat BETWEEN -90 AND 90),
  drop_lng DOUBLE PRECISION NOT NULL CHECK (drop_lng BETWEEN -180 AND 180),
  pickup_geom GEOGRAPHY(Point, 4326) GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint(pickup_lng, pickup_lat), 4326)::geography
  ) STORED,
  drop_geom GEOGRAPHY(Point, 4326) GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint(drop_lng, drop_lat), 4326)::geography
  ) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT routes_distinct_points CHECK (
    abs(pickup_lat - drop_lat) > 0.0001 OR abs(pickup_lng - drop_lng) > 0.0001
  )
);

-- Community-reported fares
CREATE TABLE IF NOT EXISTS public.fare_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID NOT NULL REFERENCES public.routes(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('uber', 'ola', 'rapido')),
  vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('bike', 'auto', 'cab_mini', 'cab_sedan', 'cab_suv', 'other')),
  fare_inr NUMERIC(10, 2) NOT NULL CHECK (fare_inr >= 10 AND fare_inr <= 25000),
  reported_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reporter_fingerprint TEXT,
  notes TEXT CHECK (notes IS NULL OR char_length(notes) <= 280),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- User saved routes
CREATE TABLE IF NOT EXISTS public.saved_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  route_id UUID NOT NULL REFERENCES public.routes(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL CHECK (char_length(trim(nickname)) BETWEEN 1 AND 60),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT saved_routes_user_route_unique UNIQUE (user_id, route_id)
);

-- Authenticated user search history
CREATE TABLE IF NOT EXISTS public.search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  route_id UUID NOT NULL REFERENCES public.routes(id) ON DELETE CASCADE,
  searched_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
