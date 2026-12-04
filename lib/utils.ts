import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Provider, VehicleType } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatFareRange(low: number, high: number): string {
  if (Math.round(low) === Math.round(high)) {
    return formatINR(low);
  }
  return `${formatINR(low)}–${formatINR(high)}`;
}

export function formatRelativeTime(isoTimestamp: string, nowMs = Date.now()): string {
  const thenMs = new Date(isoTimestamp).getTime();
  if (Number.isNaN(thenMs)) return 'Recently';

  const diffSeconds = Math.max(0, Math.floor((nowMs - thenMs) / 1000));
  if (diffSeconds < 60) return 'Just now';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes} ${diffMinutes === 1 ? 'minute' : 'minutes'} ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
}

export function formatDistanceKm(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1)} km`;
}

export function formatDurationMin(minutes: number): string {
  const rounded = Math.max(1, Math.round(minutes));
  if (rounded < 60) {
    return `${rounded} min`;
  }
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
}

export const PROVIDER_META: Record<
  Provider,
  {
    id: Provider;
    name: string;
    tagline: string;
    accentClass: string;
    badgeClass: string;
    borderClass: string;
    buttonClass: string;
  }
> = {
  uber: {
    id: 'uber',
    name: 'Uber',
    tagline: 'Global rides, cabs & autos',
    accentClass: 'text-zinc-950 dark:text-zinc-50',
    badgeClass: 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950',
    borderClass: 'border-zinc-900/15 dark:border-zinc-100/15',
    buttonClass:
      'bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200',
  },
  ola: {
    id: 'ola',
    name: 'Ola',
    tagline: 'Cabs, autos & local rides',
    accentClass: 'text-emerald-700 dark:text-emerald-400',
    badgeClass: 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950',
    borderClass: 'border-emerald-500/25 dark:border-emerald-400/20',
    buttonClass:
      'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400',
  },
  rapido: {
    id: 'rapido',
    name: 'Rapido',
    tagline: 'Bike taxis, autos & cabs',
    accentClass: 'text-amber-600 dark:text-amber-400',
    badgeClass: 'bg-amber-400 text-zinc-950 dark:bg-amber-400 dark:text-zinc-950',
    borderClass: 'border-amber-400/40 dark:border-amber-400/25',
    buttonClass:
      'bg-amber-400 text-zinc-950 hover:bg-amber-500 dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300',
  },
};

export const VEHICLE_LABELS: Record<VehicleType, string> = {
  bike: 'Bike',
  auto: 'Auto',
  cab_mini: 'Car (4-Seater)',
  cab_sedan: 'Sedan',
  cab_suv: '7-Seater (SUV)',
  other: 'Other',
};

export const ALL_PROVIDERS: Provider[] = ['uber', 'ola', 'rapido'];

export const ALL_VEHICLE_TYPES: VehicleType[] = [
  'bike',
  'auto',
  'cab_mini',
  'cab_sedan',
  'cab_suv',
  'other',
];
