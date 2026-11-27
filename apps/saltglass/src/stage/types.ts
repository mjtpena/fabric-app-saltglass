import type { LegendItem, LensOption } from '@x10/shared/ui';

import type { DepotStormEvaluation } from '../domain/readiness';
import type { Callout, SaltDelivery } from '../model';

export type SaltLensId = 'days-of-cover' | 'runout-hour' | 'truck-readiness' | 'brine' | 'priority-coverage';

export const SALT_LENSES: LensOption<SaltLensId>[] = [
  { value: 'days-of-cover', label: 'Cover', description: 'Upper chamber stock relative to capacity and continuous storm burn.' },
  { value: 'runout-hour', label: 'Runout', description: 'Highlights the etched hour where the upper chamber empties before storm end.' },
  { value: 'truck-readiness', label: 'Trucks', description: 'Available plow trucks versus trucks needed for Priority 1 and 2 return cycles.' },
  { value: 'brine', label: 'Brine', description: 'Pre-wet brine tank reserves at each depot.' },
  { value: 'priority-coverage', label: 'P1 Cover', description: 'Priority 1 arterial lane-kilometres compared to total depot network.' },
];

export interface DepotWorkbenchItem {
  eval: DepotStormEvaluation;
  deliveries: SaltDelivery[];
  callout: Callout | null;
}

export function legendForSaltLens(
  lens: SaltLensId,
  accent: string,
  ok: string,
  warn: string,
  bad: string,
  muted: string,
): LegendItem[] {
  switch (lens) {
    case 'days-of-cover':
      return [
        { label: 'Salt in upper chamber', color: accent, shape: 'square' },
        { label: 'In-transit sack (counted)', color: ok, shape: 'dot' },
        { label: 'Ordered sack (dotted, uncounted)', color: muted, shape: 'dash' },
        { label: 'Neck width = burn t/h', color: warn, shape: 'line' },
      ];
    case 'runout-hour':
      return [
        { label: 'Runs out during storm', color: bad, shape: 'dot' },
        { label: 'Tight margin (< 20% cap)', color: warn, shape: 'dot' },
        { label: 'Clears storm + 4h', color: ok, shape: 'dot' },
      ];
    case 'truck-readiness':
      return [
        { label: 'Fleet short (< 1.00)', color: warn, shape: 'dot' },
        { label: 'Fleet ready (≥ 1.00)', color: ok, shape: 'dot' },
      ];
    case 'brine':
      return [
        { label: 'High brine (≥ 15k L)', color: accent, shape: 'dot' },
        { label: 'Moderate (10–15k L)', color: ok, shape: 'dot' },
        { label: 'Low brine (< 10k L)', color: warn, shape: 'dot' },
      ];
    case 'priority-coverage':
      return [
        { label: 'Priority 1 arterial share', color: accent, shape: 'dot' },
        { label: 'Secondary & cleanup', color: muted, shape: 'ring' },
      ];
  }
}

export function formatLevelLabel(level: string): string {
  if (level === 'mutual-aid') return 'Mutual aid';
  if (level === 'call-in') return 'Call in';
  return 'Stand by';
}
