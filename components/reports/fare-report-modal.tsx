'use client';

import * as React from 'react';
import { Loader2, IndianRupee } from 'lucide-react';
import { toast } from 'sonner';
import type { LocationPoint, Provider, VehicleType } from '@/types';
import {
  ALL_PROVIDERS,
  ALL_VEHICLE_TYPES,
  cn,
  formatINR,
  PROVIDER_META,
  VEHICLE_LABELS,
} from '@/lib/utils';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface FareReportModalProps {
  open: boolean;
  onClose: () => void;
  pickup: LocationPoint;
  drop: LocationPoint;
  initialProvider?: Provider;
  initialVehicleType?: VehicleType;
  onSubmitted?: () => void;
}

export function FareReportModal({
  open,
  onClose,
  pickup,
  drop,
  initialProvider = 'uber',
  initialVehicleType = 'auto',
  onSubmitted,
}: FareReportModalProps) {
  const [provider, setProvider] = React.useState<Provider>(initialProvider);
  const [vehicleType, setVehicleType] =
    React.useState<VehicleType>(initialVehicleType);
  const [fareInput, setFareInput] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setProvider(initialProvider);
      setVehicleType(initialVehicleType);
      setError(null);
    }
  }, [open, initialProvider, initialVehicleType]);

  const parsedFare = Number.parseFloat(fareInput);
  const fareValid =
    Number.isFinite(parsedFare) && parsedFare >= 10 && parsedFare <= 25000;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fareValid) {
      setError('Please enter a valid fare between ₹10 and ₹25,000.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/fare-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pickup,
          drop,
          provider,
          vehicleType,
          fareInr: Math.round(parsedFare),
          notes: notes.trim() || undefined,
        }),
      });

      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not submit fare report.');
        return;
      }

      toast.success(
        data.message ?? 'Fare report submitted as community reported.'
      );
      setFareInput('');
      setNotes('');
      onSubmitted?.();
      onClose();
    } catch {
      setError('Network error while submitting report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="What fare did you see?"
      description="Help fellow commuters with an honest, community-reported estimate."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Provider
          </label>
          <div className="grid grid-cols-3 gap-2">
            {ALL_PROVIDERS.map((p) => {
              const active = provider === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProvider(p)}
                  className={cn(
                    'rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all cursor-pointer',
                    active
                      ? 'border-accent bg-accent/10 text-accent ring-1 ring-accent'
                      : 'border-border bg-background text-foreground hover:bg-muted'
                  )}
                >
                  {PROVIDER_META[p].name}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Vehicle Type
          </label>
          <div className="grid grid-cols-3 gap-2">
            {ALL_VEHICLE_TYPES.map((vt) => {
              const active = vehicleType === vt;
              return (
                <button
                  key={vt}
                  type="button"
                  onClick={() => setVehicleType(vt)}
                  className={cn(
                    'rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer',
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

        <div>
          <label
            htmlFor="fare-inr-input"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Fare in INR
          </label>
          <div className="relative">
            <IndianRupee className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="fare-inr-input"
              type="number"
              inputMode="numeric"
              min={10}
              max={25000}
              step={1}
              placeholder="e.g. 145"
              value={fareInput}
              onChange={(e) => setFareInput(e.target.value)}
              className="pl-9 text-base font-semibold"
              required
            />
          </div>
          {fareValid && (
            <p className="mt-1 text-xs text-muted-foreground">
              Formatted: <span className="font-semibold text-foreground">{formatINR(parsedFare)}</span> • Marked as &ldquo;Community reported&rdquo;
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="fare-notes-input"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Optional Notes (surge, traffic, wait time)
          </label>
          <Input
            id="fare-notes-input"
            type="text"
            maxLength={280}
            placeholder="e.g. Slight rain surge at 6:30 PM"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
          >
            {error}
          </div>
        )}

        <div className="flex gap-2.5 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="flex-1"
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" className="flex-1" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              'Submit Fare'
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
