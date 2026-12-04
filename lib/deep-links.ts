import type { LocationPoint, Provider } from '@/types';

export type ClientPlatform = 'android' | 'ios' | 'desktop';

export interface ProviderLinkResult {
  provider: Provider;
  url: string;
  webFallbackUrl: string;
  appSchemeUrl?: string;
  routePrefilled: boolean;
  ctaLabel: string;
  helperNote: string;
}

export function detectPlatform(userAgent?: string): ClientPlatform {
  const ua =
    userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const lower = ua.toLowerCase();
  if (/android/.test(lower)) return 'android';
  if (/iphone|ipad|ipod/.test(lower)) return 'ios';
  return 'desktop';
}

function truncateNickname(point: LocationPoint): string {
  const base = point.shortName || point.label.split(',')[0] || 'Location';
  return base.trim().slice(0, 60);
}

export function buildProviderDeepLink(
  provider: Provider,
  pickup: LocationPoint,
  drop: LocationPoint,
  platform: ClientPlatform = detectPlatform()
): ProviderLinkResult {
  if (provider === 'uber') {
    // Uber's documented Universal Link supports pickup & dropoff coordinates across mobile & web
    const params = new URLSearchParams({
      action: 'setPickup',
      'pickup[latitude]': pickup.lat.toFixed(6),
      'pickup[longitude]': pickup.lng.toFixed(6),
      'pickup[nickname]': truncateNickname(pickup),
      'dropoff[latitude]': drop.lat.toFixed(6),
      'dropoff[longitude]': drop.lng.toFixed(6),
      'dropoff[nickname]': truncateNickname(drop),
    });

    const universalUrl = `https://m.uber.com/ul/?${params.toString()}`;
    const appSchemeUrl =
      platform !== 'desktop'
        ? `uber://?${params.toString()}`
        : undefined;

    return {
      provider: 'uber',
      url: universalUrl,
      webFallbackUrl: universalUrl,
      appSchemeUrl,
      routePrefilled: true,
      ctaLabel: 'Check on Uber',
      helperNote:
        'Opens Uber with your pickup and destination coordinates prefilled.',
    };
  }

  if (provider === 'ola') {
    // Ola does not expose a reliably documented public deep-link schema for arbitrary route prefilling.
    // Open Ola's official booking web entry and inform the user transparently.
    const webFallbackUrl = 'https://book.olacabs.com/';
    return {
      provider: 'ola',
      url: webFallbackUrl,
      webFallbackUrl,
      appSchemeUrl: platform === 'android' ? 'olacabs://' : undefined,
      routePrefilled: false,
      ctaLabel: 'Check on Ola',
      helperNote:
        'Opens Ola booking. You may need to confirm your pickup and destination manually.',
    };
  }

  // Rapido does not expose a publicly documented route-prefilled universal link.
  const webFallbackUrl = 'https://www.rapido.bike/';
  return {
    provider: 'rapido',
    url: webFallbackUrl,
    webFallbackUrl,
    appSchemeUrl: platform !== 'desktop' ? 'rapido://' : undefined,
    routePrefilled: false,
    ctaLabel: 'Check on Rapido',
    helperNote:
      'Opens Rapido. You may need to enter your pickup and destination manually.',
  };
}

export function openProviderLink(link: ProviderLinkResult): void {
  if (typeof window === 'undefined') return;
  if (link.appSchemeUrl) {
    const start = Date.now();
    window.location.href = link.appSchemeUrl;
    window.setTimeout(() => {
      if (Date.now() - start < 2000 && document.visibilityState === 'visible') {
        window.open(link.webFallbackUrl, '_blank', 'noopener,noreferrer');
      }
    }, 1200);
    return;
  }
  window.open(link.url, '_blank', 'noopener,noreferrer');
}
