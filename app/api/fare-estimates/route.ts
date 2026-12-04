import { NextRequest, NextResponse } from 'next/server';
import type { VehicleType } from '@/types';
import { ALL_PROVIDERS, ALL_VEHICLE_TYPES } from '@/lib/utils';
import {
  calculateAllProviderEstimates,
  findLowestEstimateProvider,
  REPORT_WINDOW_DAYS,
} from '@/lib/fare-estimation';
import { fetchMatchingFareReports } from '@/lib/supabase/route-service';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const pickupLat = Number.parseFloat(searchParams.get('pickupLat') ?? '');
  const pickupLng = Number.parseFloat(searchParams.get('pickupLng') ?? '');
  const dropLat = Number.parseFloat(searchParams.get('dropLat') ?? '');
  const dropLng = Number.parseFloat(searchParams.get('dropLng') ?? '');
  const distanceKmParam = searchParams.get('distanceKm');
  const distanceKm = distanceKmParam
    ? Number.parseFloat(distanceKmParam)
    : undefined;

  const vehicleParam = (searchParams.get('vehicleType') ?? 'auto') as VehicleType;
  const vehicleType: VehicleType = ALL_VEHICLE_TYPES.includes(vehicleParam)
    ? vehicleParam
    : 'auto';

  if (
    !Number.isFinite(pickupLat) ||
    !Number.isFinite(pickupLng) ||
    !Number.isFinite(dropLat) ||
    !Number.isFinite(dropLng)
  ) {
    return NextResponse.json(
      { error: 'Valid pickup and destination coordinates are required.' },
      { status: 400 }
    );
  }

  const { reports, configured } = await fetchMatchingFareReports(
    pickupLat,
    pickupLng,
    dropLat,
    dropLng
  );

  const estimates = calculateAllProviderEstimates(reports, vehicleType, {
    distanceKm: Number.isFinite(distanceKm) ? distanceKm : undefined,
  });

  const lowestProvider = findLowestEstimateProvider(estimates);
  const totalEligibleReports = ALL_PROVIDERS.reduce(
    (sum, p) => sum + estimates[p].reportCount,
    0
  );

  return NextResponse.json({
    estimates,
    lowestProvider,
    vehicleType,
    totalEligibleReports,
    reportingPeriodDays: REPORT_WINDOW_DAYS,
    backendConfigured: configured,
  });
}
