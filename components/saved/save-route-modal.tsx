'use client';

import * as React from 'react';
import Link from 'next/link';
import { Bookmark, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { LocationPoint } from '@/types';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface SaveRouteModalProps {
  open: boolean;
  onClose: () => void;
  pickup: LocationPoint;
  drop: LocationPoint;
}

export function SaveRouteModal({
  open,
  onClose,
  pickup,
  drop,
}: SaveRouteModalProps) {
  const defaultNickname = `${pickup.shortName ?? pickup.label.split(',')[0]} → ${
    drop.shortName ?? drop.label.split(',')[0]
  }`.slice(0, 60);

  const [nickname, setNickname] = React.useState(defaultNickname);
  const [saving, setSaving] = React.useState(false);
  const [needsAuth, setNeedsAuth] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setNickname(defaultNickname);
      setNeedsAuth(false);
      setError(null);
    }
  }, [open, defaultNickname]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await fetch('/api/saved-routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pickup, drop, nickname: nickname.trim() }),
      });

      if (res.status === 401) {
        setNeedsAuth(true);
        return;
      }

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not save route.');
        return;
      }

      toast.success('Route saved to your account.');
      onClose();
    } catch {
      setError('Network error while saving route.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Save this route"
      description="Give this journey a nickname for one-tap comparisons later."
    >
      {needsAuth ? (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Sign in to synchronize saved routes across your devices. Basic fare
            comparisons always work without an account.
          </p>
          <div className="flex gap-2.5">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Cancel
            </Button>
            <Link href="/auth/login" className="flex-1">
              <Button className="w-full">Sign in to Save</Button>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="route-nickname-input"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Route Nickname
            </label>
            <Input
              id="route-nickname-input"
              type="text"
              maxLength={60}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="e.g. Home → Metro Station"
              required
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

          <div className="flex gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" />
                  Save Route
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
