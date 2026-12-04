import { NextRequest, NextResponse } from 'next/server';
import type { LocationPoint } from '@/types';

interface MapboxFeature {
  id: string;
  text: string;
  place_name: string;
  center: [number, number];
}

interface NominatimPlace {
  place_id: number;
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
}

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    osm_id?: number;
    name?: string;
    street?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
    postcode?: string;
    countrycode?: string;
    country?: string;
  };
}

interface GoogleAutocompletePrediction {
  place_id: string;
  description: string;
  structured_formatting?: {
    main_text?: string;
  };
}

function isWithinIndia(lat: number, lng: number): boolean {
  return lat >= 6.0 && lat <= 37.6 && lng >= 68.0 && lng <= 97.6;
}

async function searchWithMapbox(
  query: string,
  token: string
): Promise<LocationPoint[]> {
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
    query
  )}.json?country=in&limit=8&types=poi,address,neighborhood,locality,place&access_token=${encodeURIComponent(
    token
  )}`;
  const res = await fetch(url, { next: { revalidate: 300 } });
  if (!res.ok) return [];
  const data = (await res.json()) as { features?: MapboxFeature[] };
  return (data.features ?? []).map((f) => ({
    label: f.place_name,
    shortName: f.text,
    lng: f.center[0],
    lat: f.center[1],
    placeId: f.id,
  }));
}

async function searchWithGoogle(
  query: string,
  apiKey: string
): Promise<LocationPoint[]> {
  const autoUrl = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
    query
  )}&components=country:in&key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(autoUrl, { cache: 'no-store' });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    predictions?: GoogleAutocompletePrediction[];
  };
  const predictions = (data.predictions ?? []).slice(0, 6);

  const detailed = await Promise.all(
    predictions.map(async (p): Promise<LocationPoint | null> => {
      const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
        p.place_id
      )}&fields=geometry,name,formatted_address&key=${encodeURIComponent(
        apiKey
      )}`;
      const dRes = await fetch(detailsUrl, { cache: 'no-store' });
      if (!dRes.ok) return null;
      const dJson = (await dRes.json()) as {
        result?: {
          name?: string;
          formatted_address?: string;
          geometry?: { location?: { lat: number; lng: number } };
        };
      };
      const loc = dJson.result?.geometry?.location;
      if (!loc) return null;
      return {
        label: dJson.result?.formatted_address ?? p.description,
        shortName:
          dJson.result?.name ?? p.structured_formatting?.main_text ?? p.description,
        lat: loc.lat,
        lng: loc.lng,
        placeId: p.place_id,
      };
    })
  );

  return detailed.filter((item): item is LocationPoint => item !== null);
}

async function searchWithPhoton(query: string): Promise<LocationPoint[]> {
  // Photon provides fast fuzzy/prefix search across all Indian OpenStreetMap localities, sectors, and POIs
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
    query
  )}&limit=10&lat=22.5&lon=78.9&lang=en`;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'RideCompare-PWA/1.0 (https://ridecompare.in)',
      },
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { features?: PhotonFeature[] };
    const results: LocationPoint[] = [];

    for (const f of data.features ?? []) {
      const coords = f.geometry?.coordinates;
      const props = f.properties;
      if (!coords || !props) continue;

      const [lng, lat] = coords;
      const isIndia =
        props.countrycode?.toUpperCase() === 'IN' ||
        props.country?.toLowerCase() === 'india' ||
        isWithinIndia(lat, lng);

      if (!isIndia) continue;

      const parts = [
        props.name,
        props.street,
        props.locality,
        props.district,
        props.city ?? props.county,
        props.state,
        props.postcode,
        'India',
      ].filter((part, idx, arr) => Boolean(part) && arr.indexOf(part) === idx);

      if (parts.length < 2) continue;

      results.push({
        label: parts.join(', '),
        shortName: props.name || parts[0],
        lat,
        lng,
        placeId: props.osm_id ? `photon-${props.osm_id}` : undefined,
      });
    }

    return results;
  } catch {
    return [];
  }
}

async function searchWithNominatim(query: string): Promise<LocationPoint[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&dedupe=1&limit=8&q=${encodeURIComponent(
    query
  )}`;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'RideCompare-PWA/1.0 (https://ridecompare.in)',
        'Accept-Language': 'en-IN,en;q=0.9',
      },
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as NominatimPlace[];
    return data.map((item) => ({
      label: item.display_name,
      shortName: item.name || item.display_name.split(',')[0],
      lat: Number.parseFloat(item.lat),
      lng: Number.parseFloat(item.lon),
      placeId: String(item.place_id),
    }));
  } catch {
    return [];
  }
}

function deduplicateLocations(items: LocationPoint[]): LocationPoint[] {
  const unique: LocationPoint[] = [];
  for (const item of items) {
    const duplicate = unique.some(
      (existing) =>
        Math.abs(existing.lat - item.lat) < 0.0012 &&
        Math.abs(existing.lng - item.lng) < 0.0012
    );
    if (!duplicate) {
      unique.push(item);
    }
    if (unique.length >= 8) break;
  }
  return unique;
}

async function reverseWithMapbox(
  lat: number,
  lng: number,
  token: string
): Promise<LocationPoint | null> {
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?limit=1&access_token=${encodeURIComponent(
    token
  )}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as { features?: MapboxFeature[] };
  const first = data.features?.[0];
  if (!first) return null;
  return {
    label: first.place_name,
    shortName: first.text,
    lat,
    lng,
    placeId: first.id,
  };
}

async function reverseWithGoogle(
  lat: number,
  lng: number,
  apiKey: string
): Promise<LocationPoint | null> {
  const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${encodeURIComponent(
    apiKey
  )}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = (await res.json()) as {
    results?: Array<{ formatted_address: string; place_id: string }>;
  };
  const first = data.results?.[0];
  if (!first) return null;
  return {
    label: first.formatted_address,
    shortName: first.formatted_address.split(',')[0],
    lat,
    lng,
    placeId: first.place_id,
  };
}

async function reverseWithNominatim(
  lat: number,
  lng: number
): Promise<LocationPoint | null> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'RideCompare-PWA/1.0 (https://ridecompare.in)',
      'Accept-Language': 'en-IN,en;q=0.9',
    },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    place_id?: number;
    display_name?: string;
    name?: string;
  };
  if (!data.display_name) return null;
  return {
    label: data.display_name,
    shortName: data.name || data.display_name.split(',')[0],
    lat,
    lng,
    placeId: data.place_id ? String(data.place_id) : undefined,
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');
  const latParam = searchParams.get('lat');
  const lngParam = searchParams.get('lng');

  const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
  const googleKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  try {
    if (latParam && lngParam) {
      const lat = Number.parseFloat(latParam);
      const lng = Number.parseFloat(lngParam);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 });
      }

      let result: LocationPoint | null = null;
      if (mapboxToken) {
        result = await reverseWithMapbox(lat, lng, mapboxToken);
      } else if (googleKey) {
        result = await reverseWithGoogle(lat, lng, googleKey);
      }
      if (!result) {
        result = await reverseWithNominatim(lat, lng);
      }

      return NextResponse.json({
        result: result ?? {
          label: `Pinned Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
          shortName: 'Current Location',
          lat,
          lng,
        },
      });
    }

    if (!query || query.trim().length < 2) {
      return NextResponse.json({ results: [] });
    }

    const trimmed = query.trim();
    let results: LocationPoint[] = [];

    if (mapboxToken) {
      results = await searchWithMapbox(trimmed, mapboxToken);
    } else if (googleKey) {
      results = await searchWithGoogle(trimmed, googleKey);
    }

    if (results.length === 0) {
      const [photonResults, nominatimResults] = await Promise.all([
        searchWithPhoton(trimmed),
        searchWithNominatim(trimmed),
      ]);
      results = deduplicateLocations([...photonResults, ...nominatimResults]);
    }

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json(
      { results: [], error: 'Location lookup unavailable' },
      { status: 200 }
    );
  }
}
