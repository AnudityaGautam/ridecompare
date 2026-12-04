import { z } from 'zod';
import { ALL_PROVIDERS, ALL_VEHICLE_TYPES } from './utils';

export const locationPointSchema = z.object({
  label: z.string().trim().min(2, 'Location name is required').max(200),
  shortName: z.string().trim().max(100).optional(),
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  placeId: z.string().trim().max(200).optional(),
});

export const fareReportSchema = z.object({
  pickup: locationPointSchema,
  drop: locationPointSchema,
  provider: z.enum(ALL_PROVIDERS as [string, ...string[]]),
  vehicleType: z.enum(ALL_VEHICLE_TYPES as [string, ...string[]]),
  fareInr: z
    .number()
    .finite()
    .min(10, 'Fare must be at least ₹10')
    .max(25000, 'Fare cannot exceed ₹25,000'),
  notes: z
    .string()
    .trim()
    .max(280, 'Notes must be 280 characters or fewer')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export const savedRouteCreateSchema = z.object({
  pickup: locationPointSchema,
  drop: locationPointSchema,
  nickname: z
    .string()
    .trim()
    .min(1, 'Nickname is required')
    .max(60, 'Nickname must be 60 characters or fewer'),
});

export const savedRouteUpdateSchema = z.object({
  nickname: z
    .string()
    .trim()
    .min(1, 'Nickname is required')
    .max(60, 'Nickname must be 60 characters or fewer'),
});

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function areLocationsIdentical(
  a: { lat: number; lng: number; label: string },
  b: { lat: number; lng: number; label: string }
): boolean {
  const distanceMeters = haversineDistanceMeters(a.lat, a.lng, b.lat, b.lng);
  if (distanceMeters < 50) return true;
  return (
    a.label.trim().toLowerCase() === b.label.trim().toLowerCase() &&
    distanceMeters < 200
  );
}

export function isValidFareForDistance(
  fareInr: number,
  distanceKm?: number
): { valid: boolean; reason?: string } {
  if (!Number.isFinite(fareInr) || fareInr < 10 || fareInr > 25000) {
    return { valid: false, reason: 'Fare must be between ₹10 and ₹25,000.' };
  }

  // Sanity guard for obviously fabricated extreme fares relative to distance
  if (typeof distanceKm === 'number' && Number.isFinite(distanceKm) && distanceKm > 0.5) {
    const perKm = fareInr / distanceKm;
    if (perKm > 500 && fareInr > 1000) {
      return {
        valid: false,
        reason: 'Reported fare appears unusually high for this route distance.',
      };
    }
    if (distanceKm > 10 && fareInr < 15) {
      return {
        valid: false,
        reason: 'Reported fare appears unusually low for this route distance.',
      };
    }
  }

  return { valid: true };
}
