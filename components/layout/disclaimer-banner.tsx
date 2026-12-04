import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

export function DisclaimerBanner() {
  return (
    <footer className="mt-8 border-t border-border bg-muted/50 pt-5 pb-28 md:pb-6">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-2 sm:items-center">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent sm:mt-0" />
          <p>
            Fares are community-reported estimates. Actual prices may differ.
            Not affiliated with Uber, Ola, or Rapido.
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0 pl-5.5 sm:pl-0">
          <Link href="/about" className="hover:text-foreground underline-offset-4 hover:underline">
            How it works
          </Link>
          <Link href="/settings#legal" className="hover:text-foreground underline-offset-4 hover:underline">
            Privacy & Terms
          </Link>
        </div>
      </div>
    </footer>
  );
}
