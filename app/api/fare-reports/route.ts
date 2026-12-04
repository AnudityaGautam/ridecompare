import { NextRequest, NextResponse } from 'next/server';
import {
  areLocationsIdentical,
  fareReportSchema,
  isValidFareForDistance,
} from '@/lib/validation';
import { estimateRouteMetrics } from '@/lib/location';
import { checkDuplicateSubmission, checkRateLimit } from '@/lib/rate-limit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { findOrCreateRoute } from '@/lib/supabase/route-service';

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = fareReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? 'Invalid fare report input.',
      },
      { status: 400 }
    );
  }

  const { pickup, drop, provider, vehicleType, fareInr, notes } = parsed.data;

  if (areLocationsIdentical(pickup, drop)) {
    return NextResponse.json(
      { error: 'Pickup and destination cannot be the same.' },
      { status: 400 }
    );
  }

  const { distanceKm } = estimateRouteMetrics(pickup, drop);
  const fareValidity = isValidFareForDistance(fareInr, distanceKm);
  if (!fareValidity.valid) {
    return NextResponse.json(
      { error: fareValidity.reason ?? 'Invalid fare amount.' },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          'Community reporting requires Supabase configuration. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable submissions.',
      },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const clientIp = getClientIp(request);
  const rateKey = user ? `user:${user.id}` : `ip:${clientIp}`;
  const rateCheck = checkRateLimit(rateKey, 8, 15 * 60 * 1000);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: `Too many fare reports submitted. Please wait ${rateCheck.retryAfterSec}s before submitting again.`,
      },
      { status: 429 }
    );
  }

  const dupKey = `${rateKey}:${provider}:${vehicleType}:${pickup.lat.toFixed(
    3
  )},${pickup.lng.toFixed(3)}:${drop.lat.toFixed(3)},${drop.lng.toFixed(3)}`;
  if (checkDuplicateSubmission(dupKey, 5 * 60 * 1000)) {
    return NextResponse.json(
      {
        error:
          'You recently submitted a fare for this exact route and provider. Please wait a few minutes before submitting again.',
      },
      { status: 409 }
    );
  }

  const routeId = await findOrCreateRoute(pickup, drop);
  if (!routeId) {
    return NextResponse.json(
      { error: 'Could not save route for this report. Please try again.' },
      { status: 500 }
    );
  }

  const { data: inserted, error: insertError } = await supabase
    .from('fare_reports')
    .insert({
      route_id: routeId,
      provider,
      vehicle_type: vehicleType,
      fare_inr: fareInr,
      reported_by: user?.id ?? null,
      reporter_fingerprint: user ? null : clientIp,
      notes: notes ?? null,
    } as never)
    .select('id, route_id, provider, vehicle_type, fare_inr, notes, created_at')
    .single();

  if (insertError || !inserted) {
    return NextResponse.json(
      { error: 'Failed to store fare report. Please try again.' },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      report: inserted,
      label: 'Community reported',
      message: 'Thank you! Your fare report has been added to the community pool.',
    },
    { status: 201 }
  );
}
