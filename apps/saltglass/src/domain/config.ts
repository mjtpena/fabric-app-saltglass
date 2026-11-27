/**
 * Domain constants and thresholds for Saltglass (Day 10.5).
 */
export const SALTGLASS_CONFIG = {
  /** Application rate tiers (kg per lane-km) by pavement temperature (°C). */
  rateTiers: [
    { minTempC: -1, kgPerLaneKm: 50, label: '≥ −1 °C', note: 'Dry rock salt' },
    { minTempC: -4, kgPerLaneKm: 70, label: '−1 to −4 °C', note: 'Standard spread' },
    { minTempC: -7, kgPerLaneKm: 100, label: '−4 to −7 °C', note: 'Heavy spread' },
    { minTempC: -9, kgPerLaneKm: 130, label: '−7 to −9 °C', note: 'Pre-wet required' },
  ],
  /** Below this pavement temperature, NaCl is ineffective. */
  ineffectiveTempC: -9,
  /** Warning shown when pavement temperature is below −9 °C. */
  abrasiveWarning: 'use abrasives or an anti-icing blend',
  /** Freezing rain multiplier on application rate. */
  freezingRainMultiplier: 1.5,
  /** Post-storm cleanup window in hours appended to the storm timeline. */
  postStormHours: 4,
  /** Reserve fraction of depot capacity kept in reorder target (20%). */
  reserveCapacityFraction: 0.2,
  /** Target return intervals (minutes) by route priority for truck sizing. */
  targetReturnMin: {
    1: 60,
    2: 120,
  } as Record<number, number>,
  /** Minimum characters for a softer-than-model callout override reason. */
  overrideReasonMinChars: 30,
  /** Hourglass neck width range (px) mapped linearly from burn per hour. */
  neckWidthRangePx: { min: 10, max: 40, maxBurnTph: 12 },
} as const;
