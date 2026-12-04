-- 003_postgis_indexes.sql
-- Spatial and B-tree indexes for fast 300m route matching and 7-day fare lookups

CREATE INDEX IF NOT EXISTS idx_routes_pickup_geom
  ON public.routes USING GIST (pickup_geom);

CREATE INDEX IF NOT EXISTS idx_routes_drop_geom
  ON public.routes USING GIST (drop_geom);

CREATE INDEX IF NOT EXISTS idx_fare_reports_route_id
  ON public.fare_reports (route_id);

CREATE INDEX IF NOT EXISTS idx_fare_reports_provider_vehicle_created
  ON public.fare_reports (provider, vehicle_type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_fare_reports_created_at
  ON public.fare_reports (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_saved_routes_user_created
  ON public.saved_routes (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_search_history_user_searched
  ON public.search_history (user_id, searched_at DESC);

-- RPC for PostGIS-backed 300m route matching within the last N days.
-- Intentionally omits reported_by and reporter_fingerprint for privacy.
CREATE OR REPLACE FUNCTION public.get_matching_fare_reports(
  p_pickup_lat DOUBLE PRECISION,
  p_pickup_lng DOUBLE PRECISION,
  p_drop_lat DOUBLE PRECISION,
  p_drop_lng DOUBLE PRECISION,
  p_radius_meters DOUBLE PRECISION DEFAULT 300,
  p_days INTEGER DEFAULT 7
)
RETURNS TABLE (
  id UUID,
  route_id UUID,
  provider TEXT,
  vehicle_type TEXT,
  fare_inr NUMERIC,
  notes TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  WITH target_points AS (
    SELECT
      ST_SetSRID(ST_MakePoint(p_pickup_lng, p_pickup_lat), 4326)::geography AS pickup_pt,
      ST_SetSRID(ST_MakePoint(p_drop_lng, p_drop_lat), 4326)::geography AS drop_pt
  )
  SELECT
    fr.id,
    fr.route_id,
    fr.provider,
    fr.vehicle_type,
    fr.fare_inr,
    fr.notes,
    fr.created_at
  FROM public.fare_reports fr
  INNER JOIN public.routes r ON r.id = fr.route_id
  CROSS JOIN target_points tp
  WHERE fr.created_at >= (now() - make_interval(days => p_days))
    AND ST_DWithin(r.pickup_geom, tp.pickup_pt, p_radius_meters)
    AND ST_DWithin(r.drop_geom, tp.drop_pt, p_radius_meters)
  ORDER BY fr.created_at DESC
  LIMIT 500;
$$;
