'use client';

import * as React from 'react';
import type { LocationPoint } from '@/types';
import { reverseGeocode } from '@/lib/location';

interface UseLocationState {
  loading: boolean;
  error: string | null;
  detectCurrentLocation: () => Promise<LocationPoint | null>;
  clearError: () => void;
}

export function useLocation(): UseLocationState {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const clearError = React.useCallback(() => setError(null), []);

  const detectCurrentLocation = React.useCallback(async (): Promise<LocationPoint | null> => {
    setError(null);

    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      setError('Geolocation is not supported by your browser.');
      return null;
    }

    setLoading(true);

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        });
      });

      const point = await reverseGeocode(
        position.coords.latitude,
        position.coords.longitude
      );
      return point;
    } catch (err) {
      const geoErr = err as GeolocationPositionError | undefined;
      if (geoErr?.code === 1) {
        setError(
          'Location permission was denied. Please enter your pickup address manually.'
        );
      } else if (geoErr?.code === 2) {
        setError('Unable to determine your current location. Please search manually.');
      } else if (geoErr?.code === 3) {
        setError('Location request timed out. Please try again or type your pickup.');
      } else {
        setError('Could not access your location. Please enter it manually.');
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { loading, error, detectCurrentLocation, clearError };
}
