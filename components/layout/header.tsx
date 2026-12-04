'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MotionConfig, motion } from 'framer-motion';
import { MapPin, Navigation, User } from 'lucide-react';
import { ThemeToggle } from './theme-toggle';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';

export function Header() {
  const pathname = usePathname();
  const [userEmail, setUserEmail] = React.useState<string | null>(null);
  const [cityLabel, setCityLabel] = React.useState<string>('India');

  React.useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  React.useEffect(() => {
    try {
      const stored = localStorage.getItem('ridecompare:last_city');
      if (stored) setCityLabel(stored);
    } catch {
      // ignore storage errors
    }
  }, []);

  const navLinks = [
    { href: '/', label: 'Compare' },
    { href: '/saved', label: 'Saved' },
    { href: '/about', label: 'About' },
    { href: '/settings', label: 'Settings' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-highlight text-highlight-foreground -rotate-6">
              <Navigation className="h-4.5 w-4.5 fill-current" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-foreground max-[359px]:sr-only">
              RideCompare
            </span>
          </Link>

          <span className="hidden items-center gap-1 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-muted-foreground sm:inline-flex">
            <MapPin className="h-3 w-3 text-accent" />
            <span className="max-w-[120px] truncate">{cityLabel}</span>
          </span>
        </div>

        <MotionConfig reducedMotion="user">
          <nav
            className="hidden items-center gap-1 rounded-full border border-border bg-card p-1 md:flex"
            aria-label="Primary navigation"
          >
            {navLinks.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/' || pathname.startsWith('/results')
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative rounded-full px-4 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="header-nav-pill"
                      className="absolute inset-0 rounded-full bg-primary"
                      transition={{ type: 'spring', damping: 30, stiffness: 380 }}
                    />
                  )}
                  <span className="relative">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </MotionConfig>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href={userEmail ? '/settings' : '/auth/login'}
            className={cn(
              'inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              userEmail && 'border-accent/30 bg-accent/5'
            )}
            aria-label={userEmail ? 'Account settings' : 'Sign in'}
          >
            <User className="h-3.5 w-3.5 text-accent" />
            <span className="max-w-[96px] truncate">
              {userEmail ? userEmail.split('@')[0] : 'Sign in'}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
