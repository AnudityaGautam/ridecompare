'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  ExternalLink,
  Info,
  Sparkles,
  TrendingDown,
  Users,
} from 'lucide-react';
import type { FareEstimateResult, LocationPoint, Provider } from '@/types';
import {
  cn,
  formatFareRange,
  formatRelativeTime,
  PROVIDER_META,
  VEHICLE_LABELS,
} from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { buildProviderDeepLink, openProviderLink } from '@/lib/deep-links';

interface ProviderCardProps {
  provider: Provider;
  estimate: FareEstimateResult;
  pickup: LocationPoint;
  drop: LocationPoint;
  isLowestEstimate: boolean;
  index: number;
  onProviderOpened?: (provider: Provider) => void;
}

const CONFIDENCE_LABELS: Record<
  FareEstimateResult['confidence'],
  { label: string; variant: 'success' | 'default' | 'warning' | 'secondary' }
> = {
  high: { label: 'High confidence', variant: 'success' },
  medium: { label: 'Recent reports', variant: 'default' },
  low: { label: 'Low sample / older', variant: 'warning' },
  none: { label: 'No data yet', variant: 'secondary' },
};

export function ProviderCard({
  provider,
  estimate,
  pickup,
  drop,
  isLowestEstimate,
  index,
  onProviderOpened,
}: ProviderCardProps) {
  const meta = PROVIDER_META[provider];
  const deepLink = React.useMemo(
    () => buildProviderDeepLink(provider, pickup, drop),
    [provider, pickup, drop]
  );

  const confidenceMeta = CONFIDENCE_LABELS[estimate.confidence];

  const handleOpenProvider = () => {
    openProviderLink(deepLink);
    onProviderOpened?.(provider);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: index * 0.05 }}
      className="h-full"
    >
      <Card
        className={cn(
          'relative flex h-full flex-col justify-between overflow-hidden transition-shadow hover:shadow-md',
          meta.borderClass,
          isLowestEstimate && 'ring-2 ring-emerald-500/50'
        )}
      >
        <CardContent className="flex flex-1 flex-col justify-between p-5">
          <div>
            {/* Top Row: Provider Name + Lowest Badge */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'inline-flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold shadow-xs',
                    meta.badgeClass
                  )}
                  aria-hidden="true"
                >
                  {meta.name[0]}
                </span>
                <div>
                  <h3 className="text-base font-bold tracking-tight text-foreground">
                    {meta.name}
                  </h3>
                  <p className="text-xs text-muted-foreground">{meta.tagline}</p>
                </div>
              </div>

              {isLowestEstimate ? (
                <Badge variant="success" className="shrink-0">
                  <TrendingDown className="h-3 w-3" />
                  Lowest est.
                </Badge>
              ) : (
                <Badge variant={confidenceMeta.variant} className="shrink-0">
                  {confidenceMeta.label}
                </Badge>
              )}
            </div>

            {/* Fare Display */}
            <div className="mt-5 rounded-2xl border border-border/80 bg-muted/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {VEHICLE_LABELS[estimate.vehicleType]}
                </span>
                {estimate.status === 'available' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-accent">
                    <Sparkles className="h-3 w-3" />
                    Community reported
                  </span>
                )}
              </div>

              {estimate.status === 'available' &&
              estimate.lowInr !== null &&
              estimate.highInr !== null ? (
                <div className="mt-2">
                  <p className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {formatFareRange(estimate.lowInr, estimate.highInr)}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Users className="h-3.5 w-3.5 text-accent" />
                    {estimate.message}
                  </p>
                </div>
              ) : estimate.indicativeLowInr !== null &&
                estimate.indicativeHighInr !== null ? (
                <div className="mt-2">
                  <p className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {formatFareRange(
                      estimate.indicativeLowInr,
                      estimate.indicativeHighInr
                    )}
                  </p>
                  <p className="mt-1 text-xs font-medium text-muted-foreground">
                    Indicative distance estimate • Price varies
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {estimate.reportCount > 0
                      ? `${estimate.reportCount} community ${
                          estimate.reportCount === 1 ? 'report' : 'reports'
                        } so far (3 needed for verified range)`
                      : 'Based on route distance. Check provider for live fare.'}
                  </p>
                </div>
              ) : estimate.status === 'insufficient_data' ? (
                <div className="mt-2">
                  <p className="text-xl font-bold tracking-tight text-foreground">
                    Price varies
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Check the provider for the latest fare. ({estimate.reportCount}{' '}
                    {estimate.reportCount === 1 ? 'report' : 'reports'} so far — 3
                    needed)
                  </p>
                </div>
              ) : (
                <div className="mt-2">
                  <p className="text-lg font-semibold tracking-tight text-foreground">
                    Not enough community data yet.
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Price varies. Check {meta.name} directly and report what you see.
                  </p>
                </div>
              )}

              {estimate.lastReportedAt && (
                <p className="mt-2.5 flex items-center gap-1.5 border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  Last reported {formatRelativeTime(estimate.lastReportedAt)}
                </p>
              )}
            </div>
          </div>

          {/* CTA & Deep-Link Transparency */}
          <div className="mt-5 space-y-2">
            <Button
              type="button"
              onClick={handleOpenProvider}
              className={cn('w-full', meta.buttonClass)}
            >
              <span>{deepLink.ctaLabel}</span>
              <ExternalLink className="h-4 w-4" />
            </Button>

            <p className="flex items-start gap-1.5 text-[11px] leading-snug text-muted-foreground">
              <Info className="mt-0.5 h-3 w-3 shrink-0" />
              <span>{deepLink.helperNote}</span>
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
