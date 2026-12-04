import type { LocationPoint, RecentSearchItem } from '@/types';
import { haversineDistanceMeters } from './validation';

const RECENT_SEARCHES_KEY = 'ridecompare:recent_searches';
const MAX_RECENT_SEARCHES = 6;

export function estimateRouteMetrics(
  pickup: Pick<LocationPoint, 'lat' | 'lng'>,
  drop: Pick<LocationPoint, 'lat' | 'lng'>
): { distanceKm: number; durationMin: number } {
  const straightMeters = haversineDistanceMeters(
    pickup.lat,
    pickup.lng,
    drop.lat,
    drop.lng
  );
  // Road network factor (~1.32x straight-line distance in Indian cities)
  const roadKm = Math.max(0.4, (straightMeters / 1000) * 1.32);
  // Typical Indian urban traffic speed (~22 km/h) + 3 min pickup buffer
  const durationMin = Math.max(4, Math.round((roadKm / 22) * 60 + 3));
  return {
    distanceKm: Number(roadKm.toFixed(1)),
    durationMin,
  };
}

export async function searchLocations(
  query: string,
  signal?: AbortSignal
): Promise<LocationPoint[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const res = await fetch(
    `/api/places?q=${encodeURIComponent(trimmed)}`,
    { signal }
  );
  if (!res.ok) {
    throw new Error('Failed to fetch location suggestions');
  }
  const data = (await res.json()) as { results?: LocationPoint[] };
  return data.results ?? [];
}

export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<LocationPoint> {
  try {
    const res = await fetch(
      `/api/places?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
    );
    if (res.ok) {
      const data = (await res.json()) as { result?: LocationPoint };
      if (data.result) return data.result;
    }
  } catch {
    // Fallback to coordinate label if reverse geocoding fails
  }

  return {
    label: `Current Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    shortName: 'Current Location',
    lat,
    lng,
  };
}

export function getLocalRecentSearches(): RecentSearchItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentSearchItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalRecentSearch(
  pickup: LocationPoint,
  drop: LocationPoint
): RecentSearchItem[] {
  if (typeof window === 'undefined') return [];
  const existing = getLocalRecentSearches().filter(
    (item) =>
      !(
        item.pickup.label === pickup.label &&
        item.drop.label === drop.label
      )
  );

  const next: RecentSearchItem[] = [
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      pickup,
      drop,
      searchedAt: new Date().toISOString(),
    },
    ...existing,
  ].slice(0, MAX_RECENT_SEARCHES);

  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    const cityGuess = pickup.label.split(',').slice(-2, -1)[0]?.trim();
    if (cityGuess) {
      localStorage.setItem('ridecompare:last_city', cityGuess);
    }
  } catch {
    // ignore quota errors
  }

  return next;
}

export function clearLocalRecentSearches(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // ignore
  }
}
