import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { findOrCreateRoute } from '@/lib/supabase/route-service';
import { locationPointSchema } from '@/lib/validation';
import { z } from 'zod';

const searchHistoryInputSchema = z.object({
  pickup: locationPointSchema,
  drop: locationPointSchema,
});

interface SearchHistoryRow {
  id: string;
  searched_at: string;
  routes: {
    pickup_label: string;
    pickup_lat: number;
    pickup_lng: number;
    drop_label: string;
    drop_lat: number;
    drop_lng: number;
  } | null;
}

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ items: [] });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ items: [] });
  }

  const { data } = await supabase
    .from('search_history')
    .select(
      'id, searched_at, routes(pickup_label, pickup_lat, pickup_lng, drop_label, drop_lat, drop_lng)'
    )
    .eq('user_id', user.id)
    .order('searched_at', { ascending: false })
    .limit(6);

  const rows = (data ?? []) as unknown as SearchHistoryRow[];
  const items = rows
    .filter((r) => r.routes !== null)
    .map((r) => ({
      id: r.id,
      searchedAt: r.searched_at,
      pickup: {
        label: r.routes!.pickup_label,
        shortName: r.routes!.pickup_label.split(',')[0],
        lat: r.routes!.pickup_lat,
        lng: r.routes!.pickup_lng,
      },
      drop: {
        label: r.routes!.drop_label,
        shortName: r.routes!.drop_label.split(',')[0],
        lat: r.routes!.drop_lat,
        lng: r.routes!.drop_lng,
      },
    }));

  return NextResponse.json({ items });
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ synced: false });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ synced: false });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = searchHistoryInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid route' }, { status: 400 });
  }

  const routeId = await findOrCreateRoute(parsed.data.pickup, parsed.data.drop);
  if (!routeId) {
    return NextResponse.json({ synced: false });
  }

  await supabase.from('search_history').insert({
    user_id: user.id,
    route_id: routeId,
  } as never);

  return NextResponse.json({ synced: true }, { status: 201 });
}
