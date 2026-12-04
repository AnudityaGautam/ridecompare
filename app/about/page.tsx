import Link from 'next/link';
import { BarChart3, Clock, MapPin, ShieldCheck, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          About RideCompare
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          RideCompare is an independent community-powered comparison platform. It
          does not operate rides or provide official provider pricing. Estimates
          are based on user-submitted fare reports. Actual prices may differ.
        </p>
      </div>

      <Card className="border-accent/30 bg-accent/5">
        <CardContent className="p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <ShieldCheck className="h-4.5 w-4.5 text-accent" />
            Our Transparency Commitment
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Uber, Ola, and Rapido do not provide public real-time fare APIs for
            third-party comparison apps. RideCompare never scrapes private apps
            and never fabricates prices. Every estimate shown is computed from
            real community reports submitted by commuters.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-accent" />
              300m Route Matching
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-muted-foreground">
            Using PostGIS geographic queries, we only match fare reports whose
            pickup and destination coordinates fall within 300 metres of your
            searched route.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-accent" />
              7-Day Freshness Window
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-muted-foreground">
            Only reports submitted within the last 7 days are included in
            estimates so stale seasonal fares do not skew today&apos;s range.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Users className="h-4 w-4 text-accent" />
              Minimum 3 Reports
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-muted-foreground">
            A single report is never shown as an estimate. At least 3 eligible
            reports for the same provider and vehicle category are required.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <BarChart3 className="h-4 w-4 text-accent" />
              Median & Percentile Range
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-muted-foreground">
            We compute the 25th–75th percentile range around the median fare and
            filter extreme statistical outliers to resist manipulation.
          </CardContent>
        </Card>
      </div>

      <div className="pt-2">
        <Link href="/">
          <Button>Compare a Route</Button>
        </Link>
      </div>
    </div>
  );
}
