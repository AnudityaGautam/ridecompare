import { describe, expect, it } from 'vitest';
import {
  calculateAllProviderEstimates,
  calculateDistanceBasedEstimate,
  calculateEstimateForProvider,
  computeMedian,
  computePercentile,
  findLowestEstimateProvider,
  type RawFareReport,
} from '@/lib/fare-estimation';
import { isValidFareForDistance } from '@/lib/validation';

const NOW = new Date('2026-11-30T12:00:00Z').getTime();
const hoursAgo = (h: number) => new Date(NOW - h * 3600 * 1000).toISOString();
const daysAgo = (d: number) =>
  new Date(NOW - d * 24 * 3600 * 1000).toISOString();

const PICKUP = { lat: 12.9716, lng: 77.5946 }; // Bengaluru MG Road
const DROP = { lat: 12.9352, lng: 77.6245 }; // Koramangala

describe('Fare Estimation Engine', () => {
  it('returns no_data when no reports exist', () => {
    const res = calculateEstimateForProvider([], 'uber', 'auto', {
      nowMs: NOW,
    });
    expect(res.status).toBe('no_data');
    expect(res.medianInr).toBeNull();
    expect(res.reportCount).toBe(0);
    expect(res.message).toBe('Not enough community data yet.');
  });

  it('enforces the 3-report minimum requirement', () => {
    const twoReports: RawFareReport[] = [
      {
        id: '1',
        provider: 'uber',
        vehicleType: 'auto',
        fareInr: 120,
        createdAt: hoursAgo(2),
      },
      {
        id: '2',
        provider: 'uber',
        vehicleType: 'auto',
        fareInr: 140,
        createdAt: hoursAgo(1),
      },
    ];

    const insufficient = calculateEstimateForProvider(
      twoReports,
      'uber',
      'auto',
      { nowMs: NOW }
    );
    expect(insufficient.status).toBe('insufficient_data');
    expect(insufficient.reportCount).toBe(2);
    expect(insufficient.medianInr).toBeNull();
    expect(insufficient.message).toContain('Price varies');
  });

  it('excludes reports older than 7 days', () => {
    const reports: RawFareReport[] = [
      {
        id: '1',
        provider: 'ola',
        vehicleType: 'cab_mini',
        fareInr: 200,
        createdAt: daysAgo(1),
      },
      {
        id: '2',
        provider: 'ola',
        vehicleType: 'cab_mini',
        fareInr: 220,
        createdAt: daysAgo(3),
      },
      {
        id: '3',
        provider: 'ola',
        vehicleType: 'cab_mini',
        fareInr: 240,
        createdAt: daysAgo(8), // outside 7-day window
      },
    ];

    const res = calculateEstimateForProvider(reports, 'ola', 'cab_mini', {
      nowMs: NOW,
    });
    expect(res.status).toBe('insufficient_data');
    expect(res.reportCount).toBe(2);
  });

  it('enforces 300m route matching tolerance', () => {
    const reports: RawFareReport[] = [
      {
        id: '1',
        provider: 'rapido',
        vehicleType: 'bike',
        fareInr: 55,
        createdAt: hoursAgo(3),
        pickupLat: 12.9718, // ~22m away
        pickupLng: 77.5947,
        dropLat: 12.9353,
        dropLng: 77.6246,
      },
      {
        id: '2',
        provider: 'rapido',
        vehicleType: 'bike',
        fareInr: 60,
        createdAt: hoursAgo(2),
        pickupLat: 12.972, // ~45m away
        pickupLng: 77.5948,
        dropLat: 12.9351,
        dropLng: 77.6244,
      },
      {
        id: '3',
        provider: 'rapido',
        vehicleType: 'bike',
        fareInr: 65,
        createdAt: hoursAgo(1),
        pickupLat: 12.985, // > 1.4km away -> should be excluded
        pickupLng: 77.61,
        dropLat: 12.9352,
        dropLng: 77.6245,
      },
    ];

    const res = calculateEstimateForProvider(reports, 'rapido', 'bike', {
      pickup: PICKUP,
      drop: DROP,
      nowMs: NOW,
    });
    expect(res.status).toBe('insufficient_data');
    expect(res.reportCount).toBe(2);
  });

  it('matches vehicle categories separately and computes median & percentiles', () => {
    const reports: RawFareReport[] = [
      {
        id: '1',
        provider: 'uber',
        vehicleType: 'auto',
        fareInr: 110,
        createdAt: hoursAgo(5),
      },
      {
        id: '2',
        provider: 'uber',
        vehicleType: 'auto',
        fareInr: 120,
        createdAt: hoursAgo(4),
      },
      {
        id: '3',
        provider: 'uber',
        vehicleType: 'auto',
        fareInr: 130,
        createdAt: hoursAgo(3),
      },
      {
        id: '4',
        provider: 'uber',
        vehicleType: 'auto',
        fareInr: 150,
        createdAt: hoursAgo(1),
      },
      // Different vehicle category should not mix into 'auto'
      {
        id: '5',
        provider: 'uber',
        vehicleType: 'cab_suv',
        fareInr: 450,
        createdAt: hoursAgo(1),
      },
    ];

    const res = calculateEstimateForProvider(reports, 'uber', 'auto', {
      nowMs: NOW,
    });
    expect(res.status).toBe('available');
    expect(res.reportCount).toBe(4);
    expect(res.medianInr).toBe(125);
    expect(res.lowInr).toBe(118);
    expect(res.highInr).toBe(135);
    expect(res.lastReportedAt).toBe(hoursAgo(1));
  });

  it('computes median and percentiles accurately', () => {
    expect(computeMedian([100, 120, 140])).toBe(120);
    expect(computeMedian([100, 120, 140, 160])).toBe(130);
    expect(computePercentile([100, 120, 140, 160], 0.25)).toBe(115);
    expect(computePercentile([100, 120, 140, 160], 0.75)).toBe(145);
  });

  it('rejects invalid and extreme fares', () => {
    expect(isValidFareForDistance(5).valid).toBe(false);
    expect(isValidFareForDistance(30000).valid).toBe(false);
    expect(isValidFareForDistance(5000, 2).valid).toBe(false);
    expect(isValidFareForDistance(145, 5.2).valid).toBe(true);
  });

  it('identifies lowest provider only when >= 2 providers have comparable estimates', () => {
    const reports: RawFareReport[] = [
      // Uber Auto (3 reports, median 140)
      { id: 'u1', provider: 'uber', vehicleType: 'auto', fareInr: 130, createdAt: hoursAgo(2) },
      { id: 'u2', provider: 'uber', vehicleType: 'auto', fareInr: 140, createdAt: hoursAgo(2) },
      { id: 'u3', provider: 'uber', vehicleType: 'auto', fareInr: 150, createdAt: hoursAgo(2) },
      // Rapido Auto (3 reports, median 115)
      { id: 'r1', provider: 'rapido', vehicleType: 'auto', fareInr: 110, createdAt: hoursAgo(2) },
      { id: 'r2', provider: 'rapido', vehicleType: 'auto', fareInr: 115, createdAt: hoursAgo(2) },
      { id: 'r3', provider: 'rapido', vehicleType: 'auto', fareInr: 120, createdAt: hoursAgo(2) },
    ];

    const estimates = calculateAllProviderEstimates(reports, 'auto', {
      nowMs: NOW,
    });
    expect(findLowestEstimateProvider(estimates)).toBe('rapido');

    // Only 1 provider eligible -> should return null
    const singleProviderOnly = calculateAllProviderEstimates(
      reports.slice(0, 3),
      'auto',
      { nowMs: NOW }
    );
    expect(findLowestEstimateProvider(singleProviderOnly)).toBeNull();
  });

  it('computes indicative distance-based fare range when distanceKm is provided', () => {
    const bikeEst = calculateDistanceBasedEstimate('rapido', 'bike', 8);
    expect(bikeEst.lowInr).not.toBeNull();
    expect(bikeEst.highInr).not.toBeNull();
    expect(bikeEst.highInr!).toBeGreaterThan(bikeEst.lowInr!);

    const suvEst = calculateDistanceBasedEstimate('uber', 'cab_suv', 8);
    expect(suvEst.lowInr!).toBeGreaterThan(bikeEst.lowInr!);

    const res = calculateEstimateForProvider([], 'ola', 'cab_mini', {
      distanceKm: 6.5,
      nowMs: NOW,
    });
    expect(res.status).toBe('no_data');
    expect(res.indicativeLowInr).not.toBeNull();
    expect(res.indicativeHighInr).not.toBeNull();
  });
});
