import { afterEach, describe, expect, it } from 'vitest';
import { buildProviderDeepLink, detectPlatform } from '@/lib/deep-links';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { checkDuplicateSubmission, checkRateLimit, clearRateLimitStores } from '@/lib/rate-limit';
import { areLocationsIdentical, fareReportSchema, savedRouteCreateSchema } from '@/lib/validation';

const PICKUP = {
  label: 'Indiranagar Metro Station, Bengaluru',
  shortName: 'Indiranagar Metro',
  lat: 12.9784,
  lng: 77.6408,
};

const DROP = {
  label: 'Koramangala 4th Block, Bengaluru',
  shortName: 'Koramangala',
  lat: 12.9352,
  lng: 77.6245,
};

describe('Provider Deep Links', () => {
  it('generates prefilled Uber universal link with pickup and dropoff coordinates', () => {
    const link = buildProviderDeepLink('uber', PICKUP, DROP, 'android');
    expect(link.routePrefilled).toBe(true);
    expect(link.url).toContain('https://m.uber.com/ul/');
    expect(link.url).toContain('12.978400');
    expect(link.url).toContain('77.624500');
    expect(link.ctaLabel).toBe('Check on Uber');
  });

  it('marks Ola and Rapido as non-prefilled and provides transparent fallback URLs', () => {
    const ola = buildProviderDeepLink('ola', PICKUP, DROP, 'ios');
    expect(ola.routePrefilled).toBe(false);
    expect(ola.url).toBe('https://book.olacabs.com/');
    expect(ola.helperNote.toLowerCase()).toContain('manually');

    const rapido = buildProviderDeepLink('rapido', PICKUP, DROP, 'desktop');
    expect(rapido.routePrefilled).toBe(false);
    expect(rapido.url).toBe('https://www.rapido.bike/');
    expect(rapido.helperNote.toLowerCase()).toContain('manually');
  });

  it('detects platform from user agent string', () => {
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 14)')).toBe('android');
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)')).toBe('ios');
    expect(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('desktop');
  });
});

describe('Environment, Validation & Rate Limiting', () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalKey;
    clearRateLimitStores();
  });

  it('gracefully detects missing Supabase credentials', () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    expect(isSupabaseConfigured()).toBe(false);
  });

  it('detects identical pickup and drop locations', () => {
    expect(areLocationsIdentical(PICKUP, { ...PICKUP })).toBe(true);
    expect(areLocationsIdentical(PICKUP, DROP)).toBe(false);
  });

  it('validates fare report and saved route schemas', () => {
    const validReport = fareReportSchema.safeParse({
      pickup: PICKUP,
      drop: DROP,
      provider: 'ola',
      vehicleType: 'auto',
      fareInr: 135,
    });
    expect(validReport.success).toBe(true);

    const invalidFare = fareReportSchema.safeParse({
      pickup: PICKUP,
      drop: DROP,
      provider: 'ola',
      vehicleType: 'auto',
      fareInr: 2,
    });
    expect(invalidFare.success).toBe(false);

    const savedOk = savedRouteCreateSchema.safeParse({
      pickup: PICKUP,
      drop: DROP,
      nickname: 'Office Commute',
    });
    expect(savedOk.success).toBe(true);
  });

  it('enforces server-side rate limits and duplicate submission protection', () => {
    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit('user:1', 3, 60_000, 1000 + i).allowed).toBe(true);
    }
    expect(checkRateLimit('user:1', 3, 60_000, 1005).allowed).toBe(false);

    expect(checkDuplicateSubmission('fp:1', 60_000, 1000)).toBe(false);
    expect(checkDuplicateSubmission('fp:1', 60_000, 5000)).toBe(true);
  });
});
