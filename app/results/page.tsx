'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Clock,
  Info,
  MapPin,
  MessageSquarePlus,
  Route as RouteIcon,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type {
  FareEstimateResult,
  LocationPoint,
  Provider,
  VehicleType,
} from '@/types';
import {
  ALL_PROVIDERS,
  formatDistanceKm,
  formatDurationMin,
  formatINR,
  PROVIDER_META,
  VEHICLE_LABELS,
} from '@/lib/utils';
import { estimateRouteMetrics } from '@/lib/location';
import { findBestRide, type BestRideResult } from '@/lib/fare-estimation';
import {
  buildProviderDeepLink,
  detectPlatform,
  openProviderLink,
} from '@/lib/deep-links';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { VehicleSelector } from '@/components/comparison/vehicle-selector';
import { ComparisonSkeleton } from '@/components/comparison/comparison-skeleton';
import { FareReportModal } from '@/components/reports/fare-report-modal';
import { SaveRouteModal } from '@/components/saved/save-route-modal';

interface EstimatesResponse {
  estimates: Record<Provider, FareEstimateResult>;
  lowestProvider: Provider | null;
  vehicleType: VehicleType;
  totalEligibleReports: number;
  reportingPeriodDays: number;
  backendConfigured: boolean;
}

interface RankedProvider {
  provider: Provider;
  estimate: FareEstimateResult;
  rank: number;
}

function fareLabel(estimate: FareEstimateResult): string {
  if (estimate.status === 'available' && estimate.medianInr !== null) {
    return formatINR(estimate.medianInr);
  }
  if (estimate.indicativeLowInr !== null && estimate.indicativeHighInr !== null) {
    return `${formatINR(estimate.indicativeLowInr)}–${formatINR(estimate.indicativeHighInr)}`;
  }
  return '—';
}

function confidenceLabel(estimate: FareEstimateResult): string {
  if (estimate.status === 'available') {
    const reports = `${estimate.reportCount} report${estimate.reportCount === 1 ? '' : 's'}`;
    const confidence = estimate.confidence === 'none' ? 'estimating' : estimate.confidence;
    return `${reports} · ${confidence} confidence`;
  }
  if (estimate.status === 'insufficient_data') {
    return `${estimate.reportCount} of 3 reports needed`;
  }
  return 'Indicative estimate only';
}

function ProviderRankCard({
  ranked,
  isWinner,
  onOpen,
}: {
  ranked: RankedProvider;
  isWinner: boolean;
  onOpen: (provider: Provider) => void;
}) {
  const meta = PROVIDER_META[ranked.provider];
  const fare = fareLabel(ranked.estimate);
  const confidence = confidenceLabel(ranked.estimate);

  return (
    <Card
      className={
        isWinner
          ? 'border-2 border-accent shadow-lg ring-1 ring-accent/20'
          : 'border border-border'
      }
    >
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            {isWinner ? (
              <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            ) : null}
            <div className="min-w-0">
              <p className="truncate text-base font-bold text-foreground">
                {meta.name}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {meta.tagline}
              </p>
            </div>
          </div>
          <Badge
            variant={isWinner ? 'default' : 'secondary'}
            className="shrink-0"
          >
            #{ranked.rank}
          </Badge>
        </div>

        <div>
          <p className="text-2xl font-extrabold leading-tight text-foreground">
            {fare}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{confidence}</p>
        </div>

        <Button
          size="sm"
          className={`w-full ${meta.buttonClass}`}
          onClick={() => onOpen(ranked.provider)}
        >
          Open {meta.name}
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </CardContent>
    </Card>
  );
}

function BestRideHero({
  best,
  onOpen,
}: {
  best: BestRideResult;
  onOpen: (provider: Provider) => void;
}) {
  const meta = PROVIDER_META[best.provider];
  const runnerUp = PROVIDER_META[best.runnerUpProvider];

  return (
    <Card className="overflow-hidden border-accent/40 bg-gradient-to-br from-accent/15 via-accent/5 to-transparent shadow-md">
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2 min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-accent">
              <Sparkles className="h-3.5 w-3.5" />
              Best ride for this route
            </p>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                {meta.name}
              </h2>
              <span className="text-2xl font-extrabold text-accent sm:text-3xl">
                ₹{best.bestFareInr}
              </span>
            </div>
            <p className="max-w-xl text-sm leading-snug text-muted-foreground">
              {best.reason}
            </p>
            <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Trophy className="h-3.5 w-3.5" />
              Save ~₹{best.savingsInr} vs {runnerUp.name}
            </p>
          </div>
          <div className="shrink-0 sm:w-44">
            <Button
              size="lg"
              className={`w-full ${meta.buttonClass}`}
              onClick={() => onOpen(best.provider)}
            >
              Open {meta.name}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ResultsContent() {
  const searchParams = useSearchParams();

  const pickupLabel = searchParams.get('pickupLabel') ?? '';
  const pickupLat = Number.parseFloat(searchParams.get('pickupLat') ?? '');
  const pickupLng = Number.parseFloat(searchParams.get('pickupLng') ?? '');
  const dropLabel = searchParams.get('dropLabel') ?? '';
  const dropLat = Number.parseFloat(searchParams.get('dropLat') ?? '');
  const dropLng = Number.parseFloat(searchParams.get('dropLng') ?? '');

  const hasValidRoute =
    Boolean(pickupLabel && dropLabel) &&
    Number.isFinite(pickupLat) &&
    Number.isFinite(pickupLng) &&
    Number.isFinite(dropLat) &&
    Number.isFinite(dropLng);

  const pickup: LocationPoint | null = React.useMemo(
    () =>
      hasValidRoute
        ? {
            label: pickupLabel,
            shortName: pickupLabel.split(',')[0],
            lat: pickupLat,
            lng: pickupLng,
          }
        : null,
    [hasValidRoute, pickupLabel, pickupLat, pickupLng]
  );

  const drop: LocationPoint | null = React.useMemo(
    () =>
      hasValidRoute
        ? {
            label: dropLabel,
            shortName: dropLabel.split(',')[0],
            lat: dropLat,
            lng: dropLng,
          }
        : null,
    [hasValidRoute, dropLabel, dropLat, dropLng]
  );

  const fallbackMetrics = React.useMemo(
    () => (pickup && drop ? estimateRouteMetrics(pickup, drop) : null),
    [pickup, drop]
  );

  const [metrics, setMetrics] = React.useState<{
    distanceKm: number;
    durationMin: number;
  } | null>(fallbackMetrics);

  React.useEffect(() => {
    setMetrics(fallbackMetrics);
    if (!pickup || !drop) return;
    const qs = new URLSearchParams({
      pickupLat: String(pickup.lat),
      pickupLng: String(pickup.lng),
      dropLat: String(drop.lat),
      dropLng: String(drop.lng),
    });
    fetch(`/api/route-metrics?${qs.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((m: { distanceKm?: number; durationMin?: number } | null) => {
        if (m?.distanceKm && m?.durationMin) {
          setMetrics({ distanceKm: m.distanceKm, durationMin: m.durationMin });
        }
      })
      .catch(() => {});
  }, [pickup, drop, fallbackMetrics]);

  const initialVehicleParam = searchParams.get('vehicleType') as VehicleType | null;
  const validInitialVehicle: VehicleType =
    initialVehicleParam &&
    ['bike', 'auto', 'cab_mini', 'cab_sedan', 'cab_suv', 'other'].includes(
      initialVehicleParam
    )
      ? initialVehicleParam
      : 'auto';

  const [vehicleType, setVehicleType] =
    React.useState<VehicleType>(validInitialVehicle);
  const [loading, setLoading] = React.useState(true);
  const [fetchError, setFetchError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<EstimatesResponse | null>(null);
  const [reportModalOpen, setReportModalOpen] = React.useState(false);
  const [reportProvider, setReportProvider] = React.useState<Provider>('uber');
  const [saveModalOpen, setSaveModalOpen] = React.useState(false);
  const [openedProviderBanner, setOpenedProviderBanner] =
    React.useState<Provider | null>(null);

  const fetchEstimates = React.useCallback(async () => {
    if (!pickup || !drop || !metrics) return;
    setLoading(true);
    setFetchError(null);
    try {
      const qs = new URLSearchParams({
        pickupLat: String(pickup.lat),
        pickupLng: String(pickup.lng),
        dropLat: String(drop.lat),
        dropLng: String(drop.lng),
        vehicleType,
        distanceKm: String(metrics.distanceKm),
      });
      const res = await fetch(`/api/fare-estimates?${qs.toString()}`);
      if (!res.ok) {
        setFetchError('Could not load fare estimates. Please try again.');
        return;
      }
      const json = (await res.json()) as EstimatesResponse;
      setData(json);
    } catch {
      setFetchError('Network error while loading fare estimates.');
    } finally {
      setLoading(false);
    }
  }, [pickup, drop, metrics, vehicleType]);

  React.useEffect(() => {
    fetchEstimates();
  }, [fetchEstimates]);

  const rankedProviders: RankedProvider[] = React.useMemo(() => {
    if (!data) return [];
    const items = ALL_PROVIDERS.map((provider) => {
      const est = data.estimates[provider];
      let sortKey = Number.POSITIVE_INFINITY;
      if (est && est.status === 'available' && est.medianInr !== null) {
        sortKey = est.medianInr;
      } else if (
        est &&
        est.indicativeLowInr !== null &&
        est.indicativeHighInr !== null
      ) {
        sortKey = (est.indicativeLowInr + est.indicativeHighInr) / 2;
      }
      return { provider, estimate: est, sortKey };
    });
    items.sort((a, b) => a.sortKey - b.sortKey);
    return items
      .filter((item) => item.estimate)
      .map((item, idx) => ({
        provider: item.provider,
        estimate: item.estimate,
        rank: idx + 1,
      }));
  }, [data]);

  const bestRide = React.useMemo(() => {
    if (!data) return null;
    return findBestRide(data.estimates, vehicleType);
  }, [data, vehicleType]);

  const handleOpenProvider = (provider: Provider) => {
    if (!pickup || !drop) return;
    const platform = detectPlatform();
    const link = buildProviderDeepLink(provider, pickup, drop, platform);
    openProviderLink(link);
    setOpenedProviderBanner(provider);
  };

  if (!pickup || !drop || !metrics) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
        <Card>
          <CardContent className="space-y-4 p-8">
            <h1 className="text-xl font-bold text-foreground">No route selected</h1>
            <p className="text-sm text-muted-foreground">
              Enter your pickup and destination on the home screen to compare
              Uber, Ola, and Rapido.
            </p>
            <Link href="/">
              <Button>
                <ArrowLeft className="h-4 w-4" />
                Back to Search
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-2">
              <div className="flex items-start gap-2.5">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
                <p className="truncate text-sm font-semibold text-foreground">
                  {pickup.label}
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                <p className="truncate text-sm font-semibold text-foreground">
                  {drop.label}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <RouteIcon className="h-3.5 w-3.5 text-accent" />~
                  {formatDistanceKm(metrics.distanceKm)} est. distance
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-accent" />~
                  {formatDurationMin(metrics.durationMin)} est. travel time
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link href="/">
                <Button variant="outline" size="sm">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Edit route
                </Button>
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSaveModalOpen(true)}
              >
                <Bookmark className="h-3.5 w-3.5" />
                Save
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setReportProvider('uber');
                  setReportModalOpen(true);
                }}
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                Report Fare
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {openedProviderBanner && (
        <Card className="border-accent/40 bg-accent/5">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-foreground">
                Back from checking {PROVIDER_META[openedProviderBanner].name}?
              </p>
              <p className="text-xs text-muted-foreground">
                Share the fare you saw to improve community estimates for this
                route.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => {
                setReportProvider(openedProviderBanner);
                setReportModalOpen(true);
              }}
            >
              What fare did you see?
            </Button>
          </CardContent>
        </Card>
      )}

      {!loading && data && bestRide ? (
        <BestRideHero best={bestRide} onOpen={handleOpenProvider} />
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <VehicleSelector selected={vehicleType} onChange={setVehicleType} />
        <Badge variant="secondary" className="self-start sm:self-auto">
          {VEHICLE_LABELS[vehicleType]} · Last 7 days · 300m match
        </Badge>
      </div>

      {fetchError ? (
        <Card>
          <CardContent className="space-y-3 p-6 text-center">
            <p className="text-sm font-medium text-destructive">{fetchError}</p>
            <Button size="sm" onClick={fetchEstimates}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : loading || !data ? (
        <ComparisonSkeleton />
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {rankedProviders.map((ranked) => (
            <ProviderRankCard
              key={ranked.provider}
              ranked={ranked}
              isWinner={bestRide?.provider === ranked.provider}
              onOpen={handleOpenProvider}
            />
          ))}
        </div>
      )}

      <Card className="bg-muted/30">
        <CardContent className="flex flex-col gap-2 p-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2 sm:items-center">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent sm:mt-0" />
            <span>
              Showing{' '}
              <strong className="text-foreground">
                {data?.totalEligibleReports ?? 0}
              </strong>{' '}
              eligible community reports for{' '}
              <strong className="text-foreground">
                {VEHICLE_LABELS[vehicleType]}
              </strong>{' '}
              within 300m over the last {data?.reportingPeriodDays ?? 7} days.
              Minimum 3 reports required per provider to display a community
              estimate.
            </span>
          </div>
          <Link
            href="/about"
            className="shrink-0 font-semibold text-accent hover:underline"
          >
            Methodology
          </Link>
        </CardContent>
      </Card>

      <FareReportModal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        pickup={pickup}
        drop={drop}
        initialProvider={reportProvider}
        initialVehicleType={vehicleType}
        onSubmitted={fetchEstimates}
      />

      <SaveRouteModal
        open={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        pickup={pickup}
        drop={drop}
      />
    </div>
  );
}

export default function ResultsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          <ComparisonSkeleton />
        </div>
      }
    >
      <ResultsContent />
    </React.Suspense>
  );
}