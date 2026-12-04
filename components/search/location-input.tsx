'use client';

import * as React from 'react';
import { Loader2, LocateFixed, MapPin, X } from 'lucide-react';
import type { LocationPoint } from '@/types';
import { searchLocations } from '@/lib/location';
import { cn } from '@/lib/utils';

interface LocationInputProps {
  id: string;
  label: string;
  placeholder: string;
  value: LocationPoint | null;
  onChange: (point: LocationPoint | null) => void;
  dotColorClass?: string;
  onDetectCurrentLocation?: () => void;
  detectingLocation?: boolean;
  error?: string | null;
}

export function LocationInput({
  id,
  label,
  placeholder,
  value,
  onChange,
  dotColorClass = 'bg-accent',
  onDetectCurrentLocation,
  detectingLocation = false,
  error,
}: LocationInputProps) {
  const [query, setQuery] = React.useState(value?.label ?? '');
  const [suggestions, setSuggestions] = React.useState<LocationPoint[]>([]);
  const [isOpen, setIsOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const [lookupError, setLookupError] = React.useState<string | null>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setQuery(value?.label ?? '');
  }, [value]);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  React.useEffect(() => {
    const trimmed = query.trim();
    if (value && trimmed === value.label) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }

    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsOpen(false);
      setLookupError(null);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setLookupError(null);
      try {
        const results = await searchLocations(trimmed, controller.signal);
        setSuggestions(results);
        setIsOpen(true);
        setActiveIndex(results.length > 0 ? 0 : -1);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setLookupError('Could not load suggestions. Check your connection.');
          setSuggestions([]);
          setIsOpen(true);
        }
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, value]);

  const handleSelect = (point: LocationPoint) => {
    onChange(point);
    setQuery(point.label);
    setSuggestions([]);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleClear = () => {
    setQuery('');
    onChange(null);
    setSuggestions([]);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) {
      if (e.key === 'Escape') setIsOpen(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1
      );
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const listboxId = `${id}-listbox`;

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
      >
        {label}
      </label>

      <div
        className={cn(
          'flex items-center gap-2.5 rounded-2xl border bg-background px-3.5 py-1.5 transition-all focus-within:ring-2 focus-within:ring-ring',
          error ? 'border-destructive' : 'border-border'
        )}
      >
        <span
          className={cn('h-2.5 w-2.5 shrink-0 rounded-full', dotColorClass)}
          aria-hidden="true"
        />

        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined
          }
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (value) onChange(null);
          }}
          onFocus={() => {
            if (suggestions.length > 0) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className="h-10 w-full bg-transparent text-sm font-medium text-foreground placeholder:text-muted-foreground focus:outline-none"
        />

        {loading && (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
        )}

        {query.length > 0 && !loading && (
          <button
            type="button"
            onClick={handleClear}
            aria-label={`Clear ${label}`}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {onDetectCurrentLocation && (
          <button
            type="button"
            onClick={onDetectCurrentLocation}
            disabled={detectingLocation}
            aria-label="Use current location"
            title="Use current location"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-accent/10 px-2.5 text-xs font-semibold text-accent transition-colors hover:bg-accent/20 disabled:opacity-50 cursor-pointer"
          >
            {detectingLocation ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Current</span>
          </button>
        )}
      </div>

      {error && (
        <p className="mt-1.5 text-xs font-medium text-destructive">{error}</p>
      )}

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl border border-border bg-card p-1.5 shadow-xl"
        >
          {lookupError ? (
            <li className="px-3 py-2.5 text-xs text-muted-foreground">
              {lookupError}
            </li>
          ) : suggestions.length === 0 ? (
            <li className="px-3 py-2.5 text-xs text-muted-foreground">
              No matching places found in India. Try adding a city or landmark.
            </li>
          ) : (
            suggestions.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <li
                  key={`${item.placeId ?? item.label}-${idx}`}
                  id={`${id}-option-${idx}`}
                  role="option"
                  aria-selected={active}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(item);
                  }}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={cn(
                    'flex cursor-pointer items-start gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-colors',
                    active
                      ? 'bg-accent/10 text-foreground'
                      : 'text-foreground hover:bg-muted/70'
                  )}
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {item.shortName ?? item.label.split(',')[0]}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.label}
                    </p>
                  </div>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
