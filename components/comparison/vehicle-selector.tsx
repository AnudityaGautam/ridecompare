'use client';

import type { VehicleType } from '@/types';
import { ALL_VEHICLE_TYPES, cn, VEHICLE_LABELS } from '@/lib/utils';

interface VehicleSelectorProps {
  selected: VehicleType;
  onChange: (vehicle: VehicleType) => void;
}

export function VehicleSelector({ selected, onChange }: VehicleSelectorProps) {
  return (
    <div
      role="tablist"
      aria-label="Vehicle category"
      className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
    >
      {ALL_VEHICLE_TYPES.map((vt) => {
        const active = selected === vt;
        return (
          <button
            key={vt}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(vt)}
            className={cn(
              'shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer',
              active
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            {VEHICLE_LABELS[vt]}
          </button>
        );
      })}
    </div>
  );
}
