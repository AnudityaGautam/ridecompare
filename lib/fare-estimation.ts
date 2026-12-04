import type {
  EstimateConfidence,
  FareEstimateResult,
  LocationPoint,
  Provider,
  VehicleType,
} from '@/types';
import { ALL_PROVIDERS, PROVIDER_META } from './utils';
import { haversineDistanceMeters, isValidFareForDistance } from './validation';

export const MIN_ELIGIBLE_REPORTS = 3;
export const REPORT_WINDOW_DAYS = 7;
export const MAX_ROUTE_TOLERANCE_METERS = 300;

interface TariffSpec {
  baseFare: number;
  baseKmIncluded: number;
  perKmLow: number;
  perKmHigh: number;
  perMinLow: number;
  perMinHigh: number;
  minFare: number;
}

const DISTANCE_TARIFFS: Record<VehicleType, Record<Provider, TariffSpec>> = {
  bike: {
    rapido: { baseFare: 20, baseKmIncluded: 1.5, perKmLow: 5.5, perKmHigh: 7.5, perMinLow: 0.3, perMinHigh: 0.6, minFare: 25 },
    uber: { baseFare: 22, baseKmIncluded: 1.5, perKmLow: 6.0, perKmHigh: 8.5, perMinLow: 0.4, perMinHigh: 0.7, minFare: 29 },
    ola: { baseFare: 22, baseKmIncluded: 1.5, perKmLow: 6.0, perKmHigh: 8.5, perMinLow: 0.4, perMinHigh: 0.7, minFare: 29 },
  },
  auto: {
    rapido: { baseFare: 30, baseKmIncluded: 1.5, perKmLow: 11.0, perKmHigh: 14.0, perMinLow: 0.4, perMinHigh: 0.8, minFare: 35 },
    uber: { baseFare: 32, baseKmIncluded: 1.5, perKmLow: 12.0, perKmHigh: 15.5, perMinLow: 0.5, perMinHigh: 1.0, minFare: 39 },
    ola: { baseFare: 32, baseKmIncluded: 1.5, perKmLow: 12.0, perKmHigh: 15.0, perMinLow: 0.5, perMinHigh: 1.0, minFare: 39 },
  },
  cab_mini: {
    rapido: { baseFare: 50, baseKmIncluded: 2.0, perKmLow: 13.5, perKmHigh: 17.0, perMinLow: 0.8, perMinHigh: 1.2, minFare: 75 },
    uber: { baseFare: 55, baseKmIncluded: 2.0, perKmLow: 14.5, perKmHigh: 18.5, perMinLow: 1.0, perMinHigh: 1.5, minFare: 85 },
    ola: { baseFare: 52, baseKmIncluded: 2.0, perKmLow: 14.0, perKmHigh: 18.0, perMinLow: 0.9, perMinHigh: 1.4, minFare: 80 },
  },
  cab_sedan: {
    rapido: { baseFare: 65, baseKmIncluded: 2.0, perKmLow: 16.0, perKmHigh: 20.0, perMinLow: 1.0, perMinHigh: 1.5, minFare: 95 },
    uber: { baseFare: 70, baseKmIncluded: 2.0, perKmLow: 17.0, perKmHigh: 21.5, perMinLow: 1.2, perMinHigh: 1.8, minFare: 105 },
    ola: { baseFare: 68, baseKmIncluded: 2.0, perKmLow: 16.5, perKmHigh: 21.0, perMinLow: 1.1, perMinHigh: 1.6, minFare: 100 },
  },
  cab_suv: {
    rapido: { baseFare: 90, baseKmIncluded: 2.0, perKmLow: 20.0, perKmHigh: 25.0, perMinLow: 1.3, perMinHigh: 1.9, minFare: 135 },
    uber: { baseFare: 100, baseKmIncluded: 2.0, perKmLow: 22.0, perKmHigh: 27.5, perMinLow: 1.5, perMinHigh: 2.2, minFare: 155 },
    ola: { baseFare: 95, baseKmIncluded: 2.0, perKmLow: 21.0, perKmHigh: 26.5, perMinLow: 1.4, perMinHigh: 2.0, minFare: 145 },
  },
  other: {
    rapido: { baseFare: 45, baseKmIncluded: 1.5, perKmLow: 13.0, perKmHigh: 17.0, perMinLow: 0.7, perMinHigh: 1.1, minFare: 65 },
    uber: { baseFare: 50, baseKmIncluded: 1.5, perKmLow: 14.0, perKmHigh: 18.0, perMinLow: 0.8, perMinHigh: 1.2, minFare: 75 },
    ola: { baseFare: 50, baseKmIncluded: 1.5, perKmLow: 14.0, perKmHigh: 18.0, perMinLow: 0.8, perMinHigh: 1.2, minFare: 75 },
  },
};

export function calculateDistanceBasedEstimate(
  provider: Provider,
  vehicleType: VehicleType,
  distanceKm?: number,
  durationMin?: number
): { lowInr: number | null; highInr: number | null } {
  if (
    typeof distanceKm !== 'number' ||
    !Number.isFinite(distanceKm) ||
    distanceKm <= 0
  ) {
    return { lowInr: null, highInr: null };
  }

  const tariff = DISTANCE_TARIFFS[vehicleType][provider];
  const billableKm = Math.max(0, distanceKm - tariff.baseKmIncluded);
  const estMinutes =
    typeof durationMin === 'number' && Number.isFinite(durationMin) && durationMin > 0
      ? durationMin
      : Math.max(5, Math.round((distanceKm / 22) * 60));

  const lowRaw = Math.max(
    tariff.minFare,
    tariff.baseFare + billableKm * tariff.perKmLow + estMinutes * tariff.perMinLow
  );
  const highRaw = Math.max(
    lowRaw + 10,
    tariff.baseFare + billableKm * tariff.perKmHigh + estMinutes * tariff.perMinHigh
  );

  return {
    lowInr: Math.round(lowRaw / 5) * 5,
    highInr: Math.round(highRaw / 5) * 5,
  };
}

export interface RawFareReport {
  id: string;
  provider: string;
  vehicleType: string;
  fareInr: number;
  createdAt: string;
  pickupLat?: number;
  pickupLng?: number;
  dropLat?: number;
  dropLng?: number;
  distanceKm?: number;
}

export function computePercentile(sortedValues: number[], p: number): number {
  if (sortedValues.length === 0) return 0;
  if (sortedValues.length === 1) return sortedValues[0];

  const index = (sortedValues.length - 1) * p;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sortedValues[lower];

  const weight = index - lower;
  return sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight;
}

export function computeMedian(sortedValues: number[]): number {
  return computePercentile(sortedValues, 0.5);
}

export function filterOutliers(sortedValues: number[]): number[] {
  if (sortedValues.length < 5) return sortedValues;
  const q1 = computePercentile(sortedValues, 0.25);
  const q3 = computePercentile(sortedValues, 0.75);
  const iqr = q3 - q1;
  if (iqr <= 0) return sortedValues;

  const lowerFence = Math.max(10, q1 - 3 * iqr);
  const upperFence = q3 + 3 * iqr;
  const filtered = sortedValues.filter((v) => v >= lowerFence && v <= upperFence);
  return filtered.length >= MIN_ELIGIBLE_REPORTS ? filtered : sortedValues;
}

export function isReportWithinWindow(
  createdAt: string,
  nowMs: number = Date.now(),
  windowDays: number = REPORT_WINDOW_DAYS
): boolean {
  const ts = new Date(createdAt).getTime();
  if (Number.isNaN(ts)) return false;
  const maxAgeMs = windowDays * 24 * 60 * 60 * 1000;
  return nowMs - ts <= maxAgeMs && ts <= nowMs + 60_000;
}

export function isReportWithinRouteTolerance(
  report: RawFareReport,
  pickup: Pick<LocationPoint, 'lat' | 'lng'>,
  drop: Pick<LocationPoint, 'lat' | 'lng'>,
  toleranceMeters: number = MAX_ROUTE_TOLERANCE_METERS
): boolean {
  if (
    report.pickupLat === undefined ||
    report.pickupLng === undefined ||
    report.dropLat === undefined ||
    report.dropLng === undefined
  ) {
    return true;
  }

  const pickupDist = haversineDistanceMeters(
    report.pickupLat,
    report.pickupLng,
    pickup.lat,
    pickup.lng
  );
  const dropDist = haversineDistanceMeters(
    report.dropLat,
    report.dropLng,
    drop.lat,
    drop.lng
  );

  return pickupDist <= toleranceMeters && dropDist <= toleranceMeters;
}

export function calculateEstimateForProvider(
  reports: RawFareReport[],
  provider: Provider,
  vehicleType: VehicleType,
  options?: {
    pickup?: Pick<LocationPoint, 'lat' | 'lng'>;
    drop?: Pick<LocationPoint, 'lat' | 'lng'>;
    distanceKm?: number;
    nowMs?: number;
  }
): FareEstimateResult {
  const nowMs = options?.nowMs ?? Date.now();
  const indicative = calculateDistanceBasedEstimate(
    provider,
    vehicleType,
    options?.distanceKm
  );

  const matching = reports.filter((r) => {
    if (r.provider !== provider || r.vehicleType !== vehicleType) return false;
    if (!isReportWithinWindow(r.createdAt, nowMs)) return false;

    const fareCheck = isValidFareForDistance(r.fareInr, options?.distanceKm);
    if (!fareCheck.valid) return false;

    if (options?.pickup && options?.drop) {
      if (!isReportWithinRouteTolerance(r, options.pickup, options.drop)) {
        return false;
      }
    }
    return true;
  });

  if (matching.length === 0) {
    return {
      provider,
      vehicleType,
      status: 'no_data',
      medianInr: null,
      lowInr: null,
      highInr: null,
      indicativeLowInr: indicative.lowInr,
      indicativeHighInr: indicative.highInr,
      reportCount: 0,
      lastReportedAt: null,
      confidence: 'none',
      message: 'Not enough community data yet.',
    };
  }

  const newest = matching.reduce((latest, item) =>
    new Date(item.createdAt).getTime() > new Date(latest.createdAt).getTime()
      ? item
      : latest
  );

  if (matching.length < MIN_ELIGIBLE_REPORTS) {
    return {
      provider,
      vehicleType,
      status: 'insufficient_data',
      medianInr: null,
      lowInr: null,
      highInr: null,
      indicativeLowInr: indicative.lowInr,
      indicativeHighInr: indicative.highInr,
      reportCount: matching.length,
      lastReportedAt: newest.createdAt,
      confidence: 'low',
      message: 'Price varies — check the provider for the latest fare.',
    };
  }

  const sortedFares = matching
    .map((r) => r.fareInr)
    .sort((a, b) => a - b);
  const cleanedFares = filterOutliers(sortedFares);

  const medianInr = Math.round(computeMedian(cleanedFares));
  const lowInr = Math.round(computePercentile(cleanedFares, 0.25));
  const highInr = Math.round(computePercentile(cleanedFares, 0.75));

  const ageHours =
    (nowMs - new Date(newest.createdAt).getTime()) / (1000 * 60 * 60);

  let confidence: EstimateConfidence = 'medium';
  if (cleanedFares.length >= 6 && ageHours <= 24) {
    confidence = 'high';
  } else if (ageHours > 96) {
    confidence = 'low';
  }

  return {
    provider,
    vehicleType,
    status: 'available',
    medianInr,
    lowInr,
    highInr,
    indicativeLowInr: indicative.lowInr,
    indicativeHighInr: indicative.highInr,
    reportCount: cleanedFares.length,
    lastReportedAt: newest.createdAt,
    confidence,
    message: `Community estimate • ${cleanedFares.length} reports`,
  };
}

export function calculateAllProviderEstimates(
  reports: RawFareReport[],
  vehicleType: VehicleType,
  options?: {
    pickup?: Pick<LocationPoint, 'lat' | 'lng'>;
    drop?: Pick<LocationPoint, 'lat' | 'lng'>;
    distanceKm?: number;
    nowMs?: number;
  }
): Record<Provider, FareEstimateResult> {
  const result = {} as Record<Provider, FareEstimateResult>;
  for (const provider of ALL_PROVIDERS) {
    result[provider] = calculateEstimateForProvider(
      reports,
      provider,
      vehicleType,
      options
    );
  }
  return result;
}

export function findLowestEstimateProvider(
  estimates: Record<Provider, FareEstimateResult>
): Provider | null {
  const eligible = ALL_PROVIDERS.map((p) => estimates[p]).filter(
    (e) => e.status === 'available' && e.medianInr !== null
  );

  if (eligible.length < 2) {
    return null;
  }

  const vehicleTypes = new Set(eligible.map((e) => e.vehicleType));
  if (vehicleTypes.size !== 1) {
    return null;
  }

  eligible.sort((a, b) => (a.medianInr ?? Infinity) - (b.medianInr ?? Infinity));
  if (eligible[0].medianInr === eligible[1].medianInr) {
    return null;
  }

  return eligible[0].provider;
}

export interface BestRideResult {
  provider: Provider;
  estimate: FareEstimateResult;
  bestFareInr: number;
  runnerUpProvider: Provider;
  runnerUpFareInr: number;
  savingsInr: number;
  reason: string;
  dataSource: 'community' | 'indicative' | 'mixed';
  confidence: EstimateConfidence;
}

export function findBestRide(
  estimates: Record<Provider, FareEstimateResult>,
  vehicleType: VehicleType
): BestRideResult | null {
  type Candidate = {
    provider: Provider;
    estimate: FareEstimateResult;
    sortFare: number;
    source: 'community' | 'indicative';
  };

  const candidates: Candidate[] = [];

  for (const provider of ALL_PROVIDERS) {
    const est = estimates[provider];
    if (!est || est.vehicleType !== vehicleType) continue;

    if (est.status === 'available' && est.medianInr !== null) {
      candidates.push({
        provider,
        estimate: est,
        sortFare: est.medianInr,
        source: 'community',
      });
    } else if (
      est.indicativeLowInr !== null &&
      est.indicativeHighInr !== null
    ) {
      candidates.push({
        provider,
        estimate: est,
        sortFare: (est.indicativeLowInr + est.indicativeHighInr) / 2,
        source: 'indicative',
      });
    }
  }

  if (candidates.length < 2) return null;

  const communityCandidates = candidates.filter((c) => c.source === 'community');
  const pool = communityCandidates.length >= 2 ? communityCandidates : candidates;
  pool.sort((a, b) => a.sortFare - b.sortFare);

  const winner = pool[0];
  const runnerUp = pool[1];
  const bestFareInr = Math.round(winner.sortFare);
  const runnerUpFareInr = Math.round(runnerUp.sortFare);
  const savingsInr = runnerUpFareInr - bestFareInr;

  if (savingsInr <= 0) return null;

  const winnerName = PROVIDER_META[winner.provider].name;
  const runnerUpName = PROVIDER_META[runnerUp.provider].name;

  let dataSource: BestRideResult['dataSource'];
  let reason: string;

  if (winner.source === 'community' && runnerUp.source === 'community') {
    dataSource = 'community';
    reason = `${winnerName} shows a ₹${bestFareInr} community median on this route — about ₹${savingsInr} cheaper than ${runnerUpName}.`;
  } else if (winner.source === 'indicative' && runnerUp.source === 'indicative') {
    dataSource = 'indicative';
    reason = `${winnerName} has the lowest indicative fare (~₹${bestFareInr}), about ₹${savingsInr} less than ${runnerUpName}. Community data for this route is still building up.`;
  } else {
    dataSource = 'mixed';
    reason = `${winnerName} comes out cheapest at ~₹${bestFareInr}, roughly ₹${savingsInr} less than ${runnerUpName} on this route.`;
  }

  return {
    provider: winner.provider,
    estimate: winner.estimate,
    bestFareInr,
    runnerUpProvider: runnerUp.provider,
    runnerUpFareInr,
    savingsInr,
    reason,
    dataSource,
    confidence: winner.estimate.confidence,
  };
}