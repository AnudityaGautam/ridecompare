import { NextRequest, NextResponse } from 'next/server';
import { estimateRouteMetrics } from '@/lib/location';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const pickupLat = Number.parseFloat(searchParams.get('pickupLat') ?? '');
  const pickupLng = Number.parseFloat(searchParams.get('pickupLng') ?? '');
  const dropLat = Number.parseFloat(searchParams.get('dropLat') ?? '');
  const dropLng = Number.parseFloat(searchParams.get('dropLng') ?? '');

  if (
    !Number.isFinite(pickupLat) ||
    !Number.isFinite(pickupLng) ||
    !Number.isFinite(dropLat) ||
    !Number.isFinite(dropLng)
  ) {
    return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 });
  }

  const fallback = estimateRouteMetrics(
    { lat: pickupLat, lng: pickupLng },
    { lat: dropLat, lng: dropLng }
  );

  try {
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${pickupLng},${pickupLat};${dropLng},${dropLat}?overview=false`;
    const res = await fetch(osrmUrl, {
      signal: AbortSignal.timeout(4000),
      next: { revalidate: 3600 },
    });

    if (res.ok) {
      const json = (await res.json()) as {
        routes?: Array<{ distance?: number; duration?: number }>;
      };
      const route = json.routes?.[0];
      if (route?.distance && route?.duration) {
        const distanceKm = Number(Math.max(0.4, route.distance / 1000).toFixed(1));
        // Add a realistic urban traffic & pickup buffer (~1.25x free-flow OSRM duration)
        const durationMin = Math.max(4, Math.round((route.duration / 60) * 1.25));
        return NextResponse.json({
          distanceKm,
          durationMin,
          source: 'osrm',
        });
      }
    }
  } catch {
    // Fall back to Haversine road estimate
  }

  return NextResponse.json({
    ...fallback,
    source: 'estimated',
  });
}
