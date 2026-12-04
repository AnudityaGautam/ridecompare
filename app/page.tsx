import { RouteLanes } from '@/components/home/route-lanes';
import { RouteSearchForm } from '@/components/search/route-search-form';
import { Check } from 'lucide-react';

const STEPS = [
  {
    title: 'Enter your route once',
    body: 'No more typing the same pickup and destination into three apps.',
  },
  {
    title: 'Check community fare ranges',
    body: 'See what riders have reported near your route.',
  },
  {
    title: 'Open the app you pick',
    body: 'Jump straight to your preferred provider and book there.',
  },
];

const PERKS = [
  'No login required to compare',
  'Installable mobile PWA',
  'Built for Indian cities',
];

const chip =
  'inline-block whitespace-nowrap rounded-lg bg-highlight px-2 text-highlight-foreground';

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-4 sm:px-6 sm:py-8">
      <section className="grid items-center gap-4 rounded-[2rem] bg-highlight px-5 pb-12 pt-7 text-highlight-foreground sm:px-10 sm:pb-16 sm:pt-10 md:grid-cols-2 md:gap-8">
        <div className="space-y-3">
          <h1 className="text-[2.75rem] font-extrabold leading-[0.95] tracking-tight sm:text-6xl">
            Your ride.
            <br />
            Your choice.
          </h1>
          <p className="max-w-sm text-base font-medium leading-snug sm:text-lg">
            Compare Uber, Ola and Rapido before you book.
          </p>
        </div>
        <RouteLanes className="mx-auto w-full max-w-[18rem] md:max-w-md" />
      </section>

      {/* The search form overlaps the hero so it is the first thing to tap */}
      <section className="relative mx-auto -mt-7 max-w-2xl px-2 sm:-mt-10">
        <RouteSearchForm />
      </section>

      <ul className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-medium text-muted-foreground">
        {PERKS.map((perk) => (
          <li key={perk} className="inline-flex items-center gap-1.5">
            <Check className="h-4 w-4 stroke-[3] text-accent" />
            {perk}
          </li>
        ))}
      </ul>

      <section aria-labelledby="how-heading" className="mt-14">
        <h2 id="how-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
          How it works
        </h2>
        <ol className="mt-6 grid md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className="relative flex gap-4 pb-7 last:pb-0 md:block md:pb-0 md:pr-8"
            >
              {/* Road joining this stop to the next */}
              {i < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-5 top-10 border-l-4 border-dotted border-border md:bottom-auto md:left-10 md:right-0 md:top-5 md:border-l-0 md:border-t-4"
                />
              )}
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-bold text-primary-foreground">
                {i + 1}
              </span>
              <div className="md:mt-4">
                <h3 className="text-lg font-semibold leading-snug">{step.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="trust-heading"
        className="mt-14 rounded-[2rem] border border-border bg-card p-6 sm:p-10"
      >
        <h2 id="trust-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
          We never make up a price
        </h2>
        <p className="mt-4 max-w-2xl font-display text-xl font-medium leading-[1.7] sm:text-2xl">
          A fare range appears only when <span className={chip}>at least 3</span>{' '}
          verified-format reports exist <span className={chip}>within 300m</span>{' '}
          over the <span className={chip}>last 7 days</span>.
        </p>
        <p className="mt-3 max-w-xl text-sm text-muted-foreground">
          When data is sparse, we tell you clearly and link directly to each
          provider.
        </p>
      </section>
    </div>
  );
}
