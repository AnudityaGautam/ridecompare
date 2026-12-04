'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, ArrowUpDown, Clock, History, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import type { LocationPoint, RecentSearchItem, VehicleType } from '@/types';
import { LocationInput } from './location-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLocation } from '@/hooks/use-location';
import { areLocationsIdentical } from '@/lib/validation';
import {
  clearLocalRecentSearches,
  getLocalRecentSearches,
  saveLocalRecentSearch,
} from '@/lib/location';
import { cn, formatRelativeTime, VEHICLE_LABELS } from '@/lib/utils';

const PRIMARY_VEHICLES: VehicleType[] = ['bike', 'auto', 'cab_mini', 'cab_suv'];

export function buildResultsUrl(
  pickup: LocationPoint,
  drop: LocationPoint,
  vehicleType: VehicleType = 'auto'
): string {
  const params = new URLSearchParams({
    pickupLabel: pickup.label,
    pickupLat: String(pickup.lat),
    pickupLng: String(pickup.lng),
    dropLabel: drop.label,
    dropLat: String(drop.lat),
    dropLng: String(drop.lng),
    vehicleType,
  });
  return `/results?${params.toString()}`;
}

export function RouteSearchForm() {
  const router = useRouter();
  const {
    loading: detectingLocation,
    error: geoError,
    detectCurrentLocation,
    clearError: clearGeoError,
  } = useLocation();

  const [pickup, setPickup] = React.useState<LocationPoint | null>(null);
  const [drop, setDrop] = React.useState<LocationPoint | null>(null);
  const [vehicleType, setVehicleType] = React.useState<VehicleType>('auto');
  const [formError, setFormError] = React.useState<string | null>(null);
  const [recentSearches, setRecentSearches] = React.useState<RecentSearchItem[]>(
    []
  );

  React.useEffect(() => {
    const local = getLocalRecentSearches();
    setRecentSearches(local);

    fetch('/api/search-history')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: RecentSearchItem[] } | null) => {
        if (data?.items && data.items.length > 0) {
          setRecentSearches(data.items);
        }
      })
      .catch(() => {
        // Ignore when offline or unauthenticated
      });
  }, []);

  const handleDetectCurrentLocation = async () => {
    setFormError(null);
    const point = await detectCurrentLocation();
    if (point) {
      setPickup(point);
    }
  };

  const handleSwap = () => {
    setFormError(null);
    const prevPickup = pickup;
    setPickup(drop);
    setDrop(prevPickup);
  };

  const navigateToComparison = (p: LocationPoint, d: LocationPoint) => {
    const updated = saveLocalRecentSearch(p, d);
    setRecentSearches(updated);

    // Fire-and-forget sync for authenticated users
    fetch('/api/search-history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pickup: p, drop: d }),
    }).catch(() => {});

    router.push(buildResultsUrl(p, d, vehicleType));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    clearGeoError();

    if (!pickup) {
      setFormError('Please select a pickup location from the suggestions.');
      return;
    }
    if (!drop) {
      setFormError('Please select a destination from the suggestions.');
      return;
    }
    if (areLocationsIdentical(pickup, drop)) {
      setFormError('Pickup and destination cannot be the same location.');
      return;
    }

    navigateToComparison(pickup, drop);
  };

  const handleClearRecent = () => {
    clearLocalRecentSearches();
    setRecentSearches([]);
  };

  return (
    <div className="space-y-6">
      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <Card className="overflow-visible border-border/90 shadow-lg shadow-slate-950/5 dark:shadow-black/30">
          <CardContent className="p-4 sm:p-6">
            <form onSubmit={handleSubmit} className="space-y-3" noValidate>
              <LocationInput
                id="pickup-input"
                label="Pickup"
                placeholder="Search pickup area, metro, or landmark..."
                value={pickup}
                onChange={(val) => {
                  setPickup(val);
                  setFormError(null);
                  clearGeoError();
                }}
                dotColorClass="bg-emerald-500"
                onDetectCurrentLocation={handleDetectCurrentLocation}
                detectingLocation={detectingLocation}
                error={geoError}
              />

              <div className="relative flex items-center justify-end pr-2 -my-1 z-10">
                <button
                  type="button"
                  onClick={handleSwap}
                  aria-label="Swap pickup and destination"
                  title="Swap pickup and destination"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-all hover:border-accent/40 hover:text-foreground active:scale-95 cursor-pointer"
                >
                  <ArrowUpDown className="h-4 w-4" />
                </button>
              </div>

              <LocationInput
                id="drop-input"
                label="Destination"
                placeholder="Where are you heading?"
                value={drop}
                onChange={(val) => {
                  setDrop(val);
                  setFormError(null);
                }}
                dotColorClass="bg-accent"
              />

              <div className="pt-1">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Vehicle Type
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PRIMARY_VEHICLES.map((vt) => {
                    const active = vehicleType === vt;
                    return (
                      <button
                        key={vt}
                        type="button"
                        onClick={() => setVehicleType(vt)}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer',
                          active
                            ? 'border-accent bg-accent/10 text-accent ring-1 ring-accent'
                            : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                        )}
                      >
                        {VEHICLE_LABELS[vt]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
                >
                  {formError}
                </div>
              )}

              <div className="pt-2">
                <Button type="submit" size="lg" className="w-full text-base">
                  <span>Compare Rides</span>
                  <ArrowRight className="h-4.5 w-4.5" />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>

      {recentSearches.length > 0 && (
        <section aria-labelledby="recent-routes-heading" className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2
              id="recent-routes-heading"
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              <History className="h-3.5 w-3.5" />
              Recent Searches
            </h2>
            <button
              type="button"
              onClick={handleClearRecent}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              Clear
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {recentSearches.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToComparison(item.pickup, item.drop)}
                className="group flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-3.5 text-left transition-all hover:border-accent/40 hover:shadow-sm cursor-pointer"
              >
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {item.pickup.shortName ?? item.pickup.label.split(',')[0]}{' '}
                    <span className="text-muted-foreground font-normal">→</span>{' '}
                    {item.drop.shortName ?? item.drop.label.split(',')[0]}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {item.drop.label}
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {formatRelativeTime(item.searchedAt)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
