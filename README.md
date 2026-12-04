# RideCompare

**One route. Three providers. Smarter rides.**

RideCompare is a mobile-first Progressive Web App (PWA) for Indian commuters to compare community-reported ride fare estimates across **Uber**, **Ola**, and **Rapido** from a single pickup and destination search.

> **Transparency Notice:** RideCompare is an independent community-powered comparison platform. It does not operate rides, scrape private apps, or provide official provider pricing. Fares are community-reported estimates and actual prices may differ.

---

## Features

- **Unified Route Search**: Enter pickup and destination once with place autocomplete, browser geolocation + reverse geocoding, pickup/drop swap, and recent search history.
- **Honest Community Fare Estimates**: Powered by PostGIS 300m route matching, 7-day freshness window, minimum 3-report threshold per provider & vehicle category, median + 25th–75th percentile ranges, and outlier filtering.
- **Provider Deep Links**: Prefilled coordinate handoff for Uber (`m.uber.com/ul/`) and transparent official booking links for Ola and Rapido.
- **Crowdsourced Fare Reporting**: Submit fares seen in INR with validation, duplicate protection, and rate limiting.
- **Saved Routes & Auth**: Supabase email/password authentication, password recovery, and Row Level Security (RLS) for saved routes and search history.
- **Installable PWA**: Web App Manifest, Service Worker, offline fallback page, install prompt, and update notifications.

---

## Prerequisites

- **Node.js** 20+ (tested on Node 24)
- **npm** 10+
- A **Supabase** project (free tier works)
- Optional: **Google Maps API Key** or **Mapbox Access Token** (falls back to OpenStreetMap Nominatim when neither is configured)

---

## Local Installation

```bash
npm install
```

Copy the environment template:

```bash
cp .env.example .env.local
```

---

## Supabase Setup & PostGIS Activation

1. Create a new project at [supabase.com](https://supabase.com).
2. In the Supabase SQL Editor, run the migrations in order:
   - `supabase/migrations/001_initial_schema.sql` (enables `postgis` extension and creates tables + auth trigger)
   - `supabase/migrations/002_rls_policies.sql` (enables Row Level Security policies)
   - `supabase/migrations/003_postgis_indexes.sql` (creates GIST spatial indexes and `get_matching_fare_reports` RPC)
3. Copy your **Project URL** and **Anon Key** from **Project Settings → API** into `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (optional, server-only — never expose to browser)

---

## Google Maps or Mapbox Configuration

- **Mapbox (Recommended)**: Create a public token at [account.mapbox.com](https://account.mapbox.com), restrict it to your authorized domains, and set `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`.
- **Google Maps**: Enable **Places API** and **Geocoding API** in Google Cloud Console, restrict the key by HTTP referrer/domain, and set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`.
- If neither key is provided, `/api/places` automatically falls back to OpenStreetMap Nominatim (`countrycodes=in`).

---

## Local Development & Testing

```bash
# Run development server
npm run dev

# Run TypeScript check
npm run typecheck

# Run ESLint
npm run lint

# Run automated tests (Vitest)
npm test

# Production build
npm run build
```

---

## Production Deployment to Vercel

1. Push your repository to GitHub/GitLab/Bitbucket.
2. Import the project in [vercel.com](https://vercel.com).
3. Add the environment variables from `.env.example` in **Vercel Project Settings → Environment Variables**.
4. Deploy. Vercel automatically builds Next.js and serves the PWA manifest and Service Worker over HTTPS.

---

## PWA Installation

- **Android (Chrome)**: Open the deployed HTTPS URL and tap **Install** on the in-app prompt or browser menu → *Install app*.
- **Desktop (Chrome / Edge)**: Click the install icon in the address bar.
- **iOS (Safari)**: Tap **Share → Add to Home Screen**.

---

## Known Limitations

- Uber, Ola, and Rapido do not expose public real-time fare APIs; estimates depend on community submissions.
- Ola and Rapido do not publish documented universal deep-link parameters for arbitrary route prefilling, so users confirm locations inside their booking flow.
- Without Supabase credentials configured, comparison UI and location search work, while fare submissions and saved routes require Supabase.
