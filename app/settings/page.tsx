'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Info,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Shield,
  Sun,
  User,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [userEmail, setUserEmail] = React.useState<string | null>(null);
  const [displayName, setDisplayName] = React.useState<string | null>(null);
  const [loggingOut, setLoggingOut] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const supabase = createClient();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
      setDisplayName(
        (data.user?.user_metadata?.display_name as string | undefined) ?? null
      );
    });
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    if (!supabase) return;
    setLoggingOut(true);
    try {
      await supabase.auth.signOut();
      setUserEmail(null);
      setDisplayName(null);
      toast.success('Signed out.');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const themeOptions = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ] as const;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage appearance, account preferences, and transparency details.
        </p>
      </div>

      {/* Theme */}
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>
            Choose light, dark, or match your device system setting.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-2.5">
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const active = mounted && theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTheme(opt.id)}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition-all cursor-pointer',
                    active
                      ? 'border-accent bg-accent/10 text-accent ring-1 ring-accent'
                      : 'border-border bg-background text-foreground hover:bg-muted'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Account */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-4.5 w-4.5 text-accent" />
            Account
          </CardTitle>
          <CardDescription>
            Your account is used only to sync saved routes and search history.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {userEmail ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                {displayName && (
                  <p className="text-sm font-semibold text-foreground">
                    {displayName}
                  </p>
                )}
                <p className="text-sm text-muted-foreground">{userEmail}</p>
              </div>
              <Button
                variant="outline"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                <LogOut className="h-4 w-4" />
                {loggingOut ? 'Signing out...' : 'Sign Out'}
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                You are currently browsing as a guest.
              </p>
              <div className="flex gap-2">
                <Link href="/auth/login">
                  <Button size="sm">Sign In</Button>
                </Link>
                <Link href="/auth/signup">
                  <Button size="sm" variant="outline">
                    Sign Up
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Legal & Disclaimer */}
      <Card id="legal">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4.5 w-4.5 text-accent" />
            Privacy, Terms & Data Disclaimer
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs leading-relaxed text-muted-foreground sm:text-sm">
          <div>
            <h3 className="font-semibold text-foreground">Data Disclaimer</h3>
            <p className="mt-1">
              Fares displayed on RideCompare are community-reported estimates
              aggregated from user submissions. Actual fares on Uber, Ola, or
              Rapido may differ due to surge pricing, traffic, route changes, or
              vehicle availability. RideCompare is not affiliated with, endorsed
              by, or partnered with Uber, Ola, or Rapido.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-foreground">Privacy Policy</h3>
            <p className="mt-1">
              Location searches are used only to resolve pickup and destination
              coordinates and match community estimates. Saved routes and search
              history are private to your account and protected by Row Level
              Security. Public fare estimates never expose personal user
              identifiers.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-foreground">Terms of Service</h3>
            <p className="mt-1">
              RideCompare is provided as an informational tool on an &ldquo;as
              is&rdquo; basis. By submitting fare reports, you agree to provide
              truthful observations and not submit automated or misleading data.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <span className="inline-flex items-center gap-1.5 text-xs">
              <Mail className="h-3.5 w-3.5 text-accent" />
              Contact: support@ridecompare.example
            </span>
            <Link
              href="/about"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
            >
              <Info className="h-3.5 w-3.5" />
              About RideCompare
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
