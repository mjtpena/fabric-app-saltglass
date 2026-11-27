import { FIXED_NOW, testStore } from '@x10/shared/test';

import { personas } from '../app.config';
import { defs } from '../model';
import { seed } from '../seed';
import { SALTGLASS_CONFIG } from './config';
import {
  applicationRate,
  draftMutualAidNote,
  evaluateDepotStorm,
  hourglassNeckWidthPx,
  trucksNeededForRoute,
} from './readiness';
import { loadSnapshot, recordCallout } from './store';

describe('Saltglass domain rules & acceptance criteria', () => {
  it('AC1: At -5 °C rate is 100 kg/lane-km, at -10 °C rate is 0 with abrasive warning, and freezing rain multiplies by 1.5', () => {
    const rMinus5 = applicationRate(-5, false);
    expect(rMinus5.effectiveKgPerLaneKm).toBe(100);
    expect(rMinus5.ineffective).toBe(false);
    expect(rMinus5.warning).toBeNull();

    const rMinus10 = applicationRate(-10, false);
    expect(rMinus10.effectiveKgPerLaneKm).toBe(0);
    expect(rMinus10.ineffective).toBe(true);
    expect(rMinus10.warning).toBe(SALTGLASS_CONFIG.abrasiveWarning);

    expect(applicationRate(-0.5, false).effectiveKgPerLaneKm).toBe(50);
    expect(applicationRate(-3, false).effectiveKgPerLaneKm).toBe(70);
    expect(applicationRate(-8, false).effectiveKgPerLaneKm).toBe(130);
    expect(applicationRate(-8, false).preWet).toBe(true);
    expect(applicationRate(-5, true).effectiveKgPerLaneKm).toBe(150);
    expect(applicationRate(-10, true).effectiveKgPerLaneKm).toBe(0);
  });

  it('AC2: Seeded North Ridge Barn runout hour is 11; ordered delivery is not counted and hour-13 delivery lands after runout', async () => {
    const store = await testStore(defs, { personas, fn: seed, now: FIXED_NOW });
    const snap = await loadSnapshot(store);
    expect(snap.depots).toHaveLength(6);
    expect(snap.routes).toHaveLength(31);

    const storm = snap.storms[0];
    const northRidge = snap.depots.find((d) => d.name === 'North Ridge Barn')!;
    const ev = evaluateDepotStorm(northRidge, snap.routes, snap.deliveries, storm);

    expect(ev.runoutHour).toBe(11);
    expect(ev.deliveriesAfterRunout).toHaveLength(1);
    expect(ev.timeline[11].stockTonnes).toBeLessThan(0);
    // Counting the ordered delivery at hour 8 would have hidden the runout!
    expect(ev.timeline[11].stockIfOrderedCounted).toBeGreaterThan(0);
    expect(ev.modelLevel).toBe('mutual-aid');
  });

  it('AC3: Trucks needed for a priority-1 route with a 90-minute cycle is 2, and Cedar Creek is 2 trucks short', async () => {
    expect(trucksNeededForRoute({ priority: 1, cycleMin: 90 })).toBe(2);
    expect(trucksNeededForRoute({ priority: 1, cycleMin: 60 })).toBe(1);
    expect(trucksNeededForRoute({ priority: 2, cycleMin: 120 })).toBe(1);
    expect(trucksNeededForRoute({ priority: 2, cycleMin: 150 })).toBe(2);
    expect(trucksNeededForRoute({ priority: 3, cycleMin: 120 })).toBe(0);

    const store = await testStore(defs, { personas, fn: seed, now: FIXED_NOW });
    const snap = await loadSnapshot(store);
    const cedar = snap.depots.find((d) => d.name === 'Cedar Creek Yard')!;
    const ev = evaluateDepotStorm(cedar, snap.routes, snap.deliveries, snap.storms[0]);
    expect(ev.trucksShort).toBe(2);
    expect(ev.modelLevel).toBe('call-in');
  });

  it('AC4: mutual-aid is model level for shortfall depot; choosing standby requires 30+ char reason and admin role', async () => {
    const store = await testStore(defs, { personas, fn: seed, now: FIXED_NOW });
    const [manager, supervisor] = await store.repo('Person').list();
    const snap = await loadSnapshot(store);
    const northRidge = snap.depots.find((d) => d.name === 'North Ridge Barn')!;
    const storm = snap.storms[0];
    const ev = evaluateDepotStorm(northRidge, snap.routes, snap.deliveries, storm);
    expect(ev.modelLevel).toBe('mutual-aid');

    // Non-admin rejected
    await expect(
      recordCallout(store, supervisor, {
        depotId: northRidge.id,
        stormId: storm.id,
        level: 'mutual-aid',
        modelLevel: ev.modelLevel,
        reason: 'Confirming mutual aid.',
      }),
    ).rejects.toThrow(/admin/i);

    // Softer override with < 30 chars rejected
    await expect(
      recordCallout(store, manager, {
        depotId: northRidge.id,
        stormId: storm.id,
        level: 'standby',
        modelLevel: ev.modelLevel,
        reason: 'Too short override note',
      }),
    ).rejects.toThrow(/at least 30/);

    // Softer override with >= 30 chars succeeds
    const created = await recordCallout(store, manager, {
      depotId: northRidge.id,
      stormId: storm.id,
      level: 'standby',
      modelLevel: ev.modelLevel,
      reason: 'Regional contractor confirmed early 30-tonne transfer before storm hour nine.',
    });
    expect(created.level).toBe('standby');

    // Draft mutual-aid note includes shortfall
    const note = draftMutualAidNote(ev, manager.displayName);
    expect(note).toContain('North Ridge Barn');
    expect(note).toContain('COPY ONLY');
  });

  it('AC5: Hourglass neck width scales monotonically with active burn per hour', () => {
    const wLow = hourglassNeckWidthPx(2.0);
    const wHigh = hourglassNeckWidthPx(8.0);
    expect(wHigh).toBeGreaterThan(wLow);
  });
});
