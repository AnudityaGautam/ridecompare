import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { findOrCreateRoute } from '@/lib/supabase/route-service';
import { areLocationsIdentical, savedRouteCreateSchema } from '@/lib/validation';

interface SavedRouteRow {
  id: string;
  route_id: string;
  nickname: string;
  created_at: string;
  routes: {
    id: string;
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
    return NextResponse.json({ items: [], backendConfigured: false });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('saved_routes')
    .select(
      'id, route_id, nickname, created_at, routes(id, pickup_label, pickup_lat, pickup_lng, drop_label, drop_lat, drop_lng)'
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: 'Failed to load saved routes.' },
      { status: 500 }
    );
  }

  const rows = (data ?? []) as unknown as SavedRouteRow[];
  const items = rows
    .filter((r) => r.routes !== null)
    .map((r) => ({
      id: r.id,
      routeId: r.route_id,
      nickname: r.nickname,
      createdAt: r.created_at,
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

  return NextResponse.json({ items, backendConfigured: true });
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured.' },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'Please sign in to save routes.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = savedRouteCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid saved route input.' },
      { status: 400 }
    );
  }

  const { pickup, drop, nickname } = parsed.data;
  if (areLocationsIdentical(pickup, drop)) {
    return NextResponse.json(
      { error: 'Pickup and destination cannot be the same.' },
      { status: 400 }
    );
  }

  const routeId = await findOrCreateRoute(pickup, drop);
  if (!routeId) {
    return NextResponse.json(
      { error: 'Could not save route.' },
      { status: 500 }
    );
  }

  const { data, error } = await supabase
    .from('saved_routes')
    .upsert(
      {
        user_id: user.id,
        route_id: routeId,
        nickname,
      } as never,
      { onConflict: 'user_id,route_id' }
    )
    .select('id, route_id, nickname, created_at')
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: 'Failed to save route.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ savedRoute: data }, { status: 201 });
}
