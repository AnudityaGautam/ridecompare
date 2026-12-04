import type { LocationPoint } from '@/types';
import type { RawFareReport } from '@/lib/fare-estimation';
import { createServerSupabaseClient } from './server';

interface RpcFareReportRow {
  id: string;
  route_id: string;
  provider: string;
  vehicle_type: string;
  fare_inr: number;
  notes: string | null;
  created_at: string;
}

export async function findOrCreateRoute(
  pickup: LocationPoint,
  drop: LocationPoint
): Promise<string | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  // Look for an existing canonical route with matching rounded coordinates (~11m precision)
  const latDelta = 0.0005;
  const lngDelta = 0.0005;

  const { data: existing } = await supabase
    .from('routes')
    .select('id')
    .gte('pickup_lat', pickup.lat - latDelta)
    .lte('pickup_lat', pickup.lat + latDelta)
    .gte('pickup_lng', pickup.lng - lngDelta)
    .lte('pickup_lng', pickup.lng + lngDelta)
    .gte('drop_lat', drop.lat - latDelta)
    .lte('drop_lat', drop.lat + latDelta)
    .gte('drop_lng', drop.lng - lngDelta)
    .lte('drop_lng', drop.lng + lngDelta)
    .limit(1)
    .maybeSingle();

  const existingRow = existing as { id: string } | null;
  if (existingRow?.id) {
    return existingRow.id;
  }

  const { data: inserted, error } = await supabase
    .from('routes')
    .insert({
      pickup_label: pickup.label,
      pickup_lat: pickup.lat,
      pickup_lng: pickup.lng,
      drop_label: drop.label,
      drop_lat: drop.lat,
      drop_lng: drop.lng,
    } as never)
    .select('id')
    .single();

  if (error || !inserted) {
    return null;
  }

  return (inserted as { id: string }).id;
}

export async function fetchMatchingFareReports(
  pickupLat: number,
  pickupLng: number,
  dropLat: number,
  dropLng: number,
  radiusMeters = 300,
  days = 7
): Promise<{ reports: RawFareReport[]; configured: boolean }> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { reports: [], configured: false };
  }

  const { data, error } = await (supabase as unknown as {
    rpc: (
      fn: string,
      args: Record<string, number>
    ) => Promise<{ data: RpcFareReportRow[] | null; error: unknown }>;
  }).rpc('get_matching_fare_reports', {
    p_pickup_lat: pickupLat,
    p_pickup_lng: pickupLng,
    p_drop_lat: dropLat,
    p_drop_lng: dropLng,
    p_radius_meters: radiusMeters,
    p_days: days,
  });

  if (error || !data) {
    return { reports: [], configured: true };
  }

  const reports: RawFareReport[] = data.map((row) => ({
    id: row.id,
    provider: row.provider,
    vehicleType: row.vehicle_type,
    fareInr: Number(row.fare_inr),
    createdAt: row.created_at,
  }));

  return { reports, configured: true };
}
