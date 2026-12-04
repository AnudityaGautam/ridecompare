'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Bookmark,
  Check,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { SavedRouteItem } from '@/types';
import { buildResultsUrl } from '@/components/search/route-search-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export default function SavedRoutesPage() {
  const router = useRouter();
  const [items, setItems] = React.useState<SavedRouteItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [unauthenticated, setUnauthenticated] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editNickname, setEditNickname] = React.useState('');

  const loadSavedRoutes = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/saved-routes');
      if (res.status === 401) {
        setUnauthenticated(true);
        setItems([]);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { items?: SavedRouteItem[] };
        setUnauthenticated(false);
        setItems(data.items ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadSavedRoutes();
  }, [loadSavedRoutes]);

  const handleRename = async (id: string) => {
    const trimmed = editNickname.trim();
    if (!trimmed) return;

    const res = await fetch(`/api/saved-routes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: trimmed }),
    });

    if (res.ok) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, nickname: trimmed } : item
        )
      );
      setEditingId(null);
      toast.success('Route nickname updated.');
    } else {
      toast.error('Failed to update nickname.');
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/saved-routes/${id}`, {
      method: 'DELETE',
    });

    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast.success('Saved route removed.');
    } else {
      toast.error('Failed to remove saved route.');
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Saved Routes
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            One-tap comparisons for your frequent daily journeys.
          </p>
        </div>
        <Link href="/">
          <Button variant="outline" size="sm">
            New Search
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : unauthenticated ? (
        <Card>
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
              <Bookmark className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-foreground">
                Sign in to sync your saved routes
              </h2>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                Save journeys like Home → College or Home → Airport and access
                them across your phone and desktop.
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <Link href="/auth/login">
                <Button>Sign In</Button>
              </Link>
              <Link href="/auth/signup">
                <Button variant="outline">Create Account</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center space-y-3">
            <Bookmark className="mx-auto h-8 w-8 text-muted-foreground" />
            <h2 className="text-base font-semibold text-foreground">
              No saved routes yet
            </h2>
            <p className="text-sm text-muted-foreground">
              Search a route and tap &ldquo;Save&rdquo; on the comparison screen
              to bookmark it here.
            </p>
            <Link href="/" className="inline-block pt-2">
              <Button>Compare a Route</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <Card key={item.id}>
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <Input
                            value={editNickname}
                            onChange={(e) => setEditNickname(e.target.value)}
                            maxLength={60}
                            className="h-9"
                            aria-label="Edit route nickname"
                          />
                          <Button
                            size="icon"
                            variant="outline"
                            onClick={() => handleRename(item.id)}
                            aria-label="Save nickname"
                            className="h-9 w-9 shrink-0"
                          >
                            <Check className="h-4 w-4 text-emerald-600" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                            aria-label="Cancel edit"
                            className="h-9 w-9 shrink-0"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <h3 className="text-base font-semibold text-foreground truncate">
                          {item.nickname}
                        </h3>
                      )}

                      <p className="text-xs text-muted-foreground truncate">
                        {item.pickup.label}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        → {item.drop.label}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditNickname(item.nickname);
                        }}
                        aria-label={`Edit ${item.nickname}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDelete(item.id)}
                        aria-label={`Delete ${item.nickname}`}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        onClick={() =>
                          router.push(buildResultsUrl(item.pickup, item.drop))
                        }
                      >
                        <span>Compare</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
