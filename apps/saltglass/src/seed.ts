import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { Schema } from './model';

function addHoursIso(base: Date, hours: number): string {
  return new Date(base.getTime() + hours * 3_600_000).toISOString();
}

/**
 * Deterministic seed for Saltglass (Day 10.5):
 * - 6 depots, 31 plow routes
 * - 14-hour storm starting in 9 hours at -6 °C pavement (100 kg/lane-km)
 * - North Ridge Barn: runs out in hour 11 (burn 6.0 t/h, stock 63 t) with in-transit delivery at hour 13 + ordered at hour 8
 * - Cedar Creek Yard: 2 trucks short (4 trucks vs 6 needed, incl. P1 90-min cycle route needing 2 trucks)
 * - Harbour Point Shed: comfortable (standby)
 * - Millbrook Depot: has a delivery already received
 */
export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const [manager, supervisor] = ctx.people;
  const supSub = supervisor?.sub ?? manager.sub;

  const depotRepo = store.repo('Depot');
  const routeRepo = store.repo('PlowRoute');
  const stormRepo = store.repo('Storm');
  const deliveryRepo = store.repo('SaltDelivery');
  const calloutRepo = store.repo('Callout');

  const stormStart = new Date(ctx.now.getTime() + 9 * 3_600_000);
  stormStart.setUTCMinutes(0, 0, 0);

  const primaryStorm = await stormRepo.create({
    name: 'Nor’easter Clipper #14',
    startsAt: stormStart.toISOString(),
    endsAt: addHoursIso(stormStart, 14),
    snowCm: 24,
    pavementTempC: -6,
    freezingRain: false,
    createdBy: manager.sub,
  });

  // Secondary storm (colder, below -9 °C for Spreader Chart & Storm Table comparison)
  await stormRepo.create({
    name: 'Arctic Squall Watch',
    startsAt: addHoursIso(stormStart, 56),
    endsAt: addHoursIso(stormStart, 66),
    snowCm: 14,
    pavementTempC: -11,
    freezingRain: false,
    createdBy: manager.sub,
  });

  // 6 Depots
  const northRidge = await depotRepo.create({
    name: 'North Ridge Barn',
    stockTonnes: 63,
    capacityTonnes: 180,
    brineLitres: 14500,
    trucks: 6,
    createdBy: supSub,
  });

  const cedarCreek = await depotRepo.create({
    name: 'Cedar Creek Yard',
    stockTonnes: 195,
    capacityTonnes: 240,
    brineLitres: 18000,
    trucks: 4, // 2 trucks short (needs 6)
    createdBy: supSub,
  });

  const harbourPoint = await depotRepo.create({
    name: 'Harbour Point Shed',
    stockTonnes: 225,
    capacityTonnes: 260,
    brineLitres: 24000,
    trucks: 6,
    createdBy: supSub,
  });

  const millbrook = await depotRepo.create({
    name: 'Millbrook Depot',
    stockTonnes: 178,
    capacityTonnes: 220,
    brineLitres: 16500,
    trucks: 5,
    createdBy: supSub,
  });

  const westgate = await depotRepo.create({
    name: 'Westgate Salt Barn',
    stockTonnes: 138,
    capacityTonnes: 200,
    brineLitres: 8200,
    trucks: 5,
    createdBy: supSub,
  });

  const highlandPass = await depotRepo.create({
    name: 'Highland Pass Outpost',
    stockTonnes: 122,
    capacityTonnes: 180,
    brineLitres: 11000,
    trucks: 6,
    createdBy: supSub,
  });

  // 31 PlowRoutes total (6 + 5 + 5 + 5 + 5 + 5 = 31)
  const routeDefs: Array<{ depotId: string; name: string; laneKm: number; priority: number; cycleMin: number }> = [
    // North Ridge Barn (6 routes -> active burn at 100 kg/lane-km = 6.0 t/h; stock 63 t -> runout at hour 11!)
    { depotId: northRidge.id, name: 'NR-1 Ridge Expressway', laneKm: 18, priority: 1, cycleMin: 60 },
    { depotId: northRidge.id, name: 'NR-2 Hospital Loop', laneKm: 15, priority: 1, cycleMin: 60 },
    { depotId: northRidge.id, name: 'NR-3 North Arterial', laneKm: 12, priority: 1, cycleMin: 60 },
    { depotId: northRidge.id, name: 'NR-4 School Collector', laneKm: 16, priority: 2, cycleMin: 60 },
    { depotId: northRidge.id, name: 'NR-5 Transit Feeder', laneKm: 14, priority: 2, cycleMin: 60 },
    { depotId: northRidge.id, name: 'NR-6 Industrial Spur', laneKm: 20, priority: 3, cycleMin: 120 },

    // Cedar Creek Yard (5 routes -> trucks needed = 2 + 1 + 1 + 1 + 1 = 6; depot has 4 -> 2 trucks short!)
    { depotId: cedarCreek.id, name: 'CC-1 Valley Parkway', laneKm: 22, priority: 1, cycleMin: 90 },
    { depotId: cedarCreek.id, name: 'CC-2 Creek Bridge', laneKm: 14, priority: 1, cycleMin: 60 },
    { depotId: cedarCreek.id, name: 'CC-3 Civic Trunk', laneKm: 12, priority: 1, cycleMin: 60 },
    { depotId: cedarCreek.id, name: 'CC-4 Market Collector', laneKm: 16, priority: 2, cycleMin: 120 },
    { depotId: cedarCreek.id, name: 'CC-5 Orchard Lane', laneKm: 15, priority: 2, cycleMin: 120 },

    // Harbour Point Shed (5 routes -> comfortable)
    { depotId: harbourPoint.id, name: 'HP-1 Port Causeway', laneKm: 16, priority: 1, cycleMin: 60 },
    { depotId: harbourPoint.id, name: 'HP-2 Ferry Approach', laneKm: 14, priority: 1, cycleMin: 60 },
    { depotId: harbourPoint.id, name: 'HP-3 Quay Boulevard', laneKm: 18, priority: 2, cycleMin: 90 },
    { depotId: harbourPoint.id, name: 'HP-4 Pier Access', laneKm: 12, priority: 2, cycleMin: 120 },
    { depotId: harbourPoint.id, name: 'HP-5 Marina Estates', laneKm: 14, priority: 3, cycleMin: 120 },

    // Millbrook Depot (5 routes -> received delivery)
    { depotId: millbrook.id, name: 'MB-1 Millbrook Bypass', laneKm: 15, priority: 1, cycleMin: 60 },
    { depotId: millbrook.id, name: 'MB-2 Station Corridor', laneKm: 13, priority: 1, cycleMin: 60 },
    { depotId: millbrook.id, name: 'MB-3 River Road', laneKm: 16, priority: 2, cycleMin: 120 },
    { depotId: millbrook.id, name: 'MB-4 Tannery Row', laneKm: 12, priority: 2, cycleMin: 120 },
    { depotId: millbrook.id, name: 'MB-5 Meadow Lanes', laneKm: 15, priority: 3, cycleMin: 120 },

    // Westgate Salt Barn (5 routes)
    { depotId: westgate.id, name: 'WG-1 Westgate Belt', laneKm: 17, priority: 1, cycleMin: 60 },
    { depotId: westgate.id, name: 'WG-2 Freight Ramp', laneKm: 15, priority: 1, cycleMin: 60 },
    { depotId: westgate.id, name: 'WG-3 Foundry Ave', laneKm: 14, priority: 2, cycleMin: 90 },
    { depotId: westgate.id, name: 'WG-4 Depot Link', laneKm: 12, priority: 2, cycleMin: 120 },
    { depotId: westgate.id, name: 'WG-5 West Hills', laneKm: 16, priority: 3, cycleMin: 120 },

    // Highland Pass Outpost (5 routes)
    { depotId: highlandPass.id, name: 'HL-1 Summit Grade', laneKm: 19, priority: 1, cycleMin: 60 },
    { depotId: highlandPass.id, name: 'HL-2 Switchback South', laneKm: 16, priority: 1, cycleMin: 60 },
    { depotId: highlandPass.id, name: 'HL-3 Pine Ridge', laneKm: 14, priority: 2, cycleMin: 90 },
    { depotId: highlandPass.id, name: 'HL-4 Timberline', laneKm: 12, priority: 2, cycleMin: 120 },
    { depotId: highlandPass.id, name: 'HL-5 Quarry Road', laneKm: 14, priority: 3, cycleMin: 120 },
  ];

  for (const r of routeDefs) {
    await routeRepo.create({ ...r, createdBy: supSub });
  }

  // Deliveries
  // North Ridge Barn: in-transit 15 t at hour 13 (after hour-11 runout; shortfall remains -> mutual-aid) + ordered 40 t at hour 8 (dotted, not counted)
  await deliveryRepo.create({
    depotId: northRidge.id,
    expectedAt: addHoursIso(stormStart, 13),
    tonnes: 15,
    status: 'in-transit',
    createdBy: supSub,
  });
  await deliveryRepo.create({
    depotId: northRidge.id,
    expectedAt: addHoursIso(stormStart, 8),
    tonnes: 40,
    status: 'ordered',
    createdBy: supSub,
  });

  // Millbrook Depot: already received delivery
  await deliveryRepo.create({
    depotId: millbrook.id,
    expectedAt: addHoursIso(stormStart, -4),
    tonnes: 45,
    status: 'received',
    createdBy: supSub,
  });

  // Westgate & Highland Pass: in-transit top-ups
  await deliveryRepo.create({
    depotId: westgate.id,
    expectedAt: addHoursIso(stormStart, 6),
    tonnes: 30,
    status: 'in-transit',
    createdBy: supSub,
  });
  await deliveryRepo.create({
    depotId: highlandPass.id,
    expectedAt: addHoursIso(stormStart, 5),
    tonnes: 35,
    status: 'in-transit',
    createdBy: supSub,
  });

  // One already-decided Callout (Harbour Point Shed confirmed standby) so others show undecided in Today
  await calloutRepo.create({
    depotId: harbourPoint.id,
    stormId: primaryStorm.id,
    level: 'standby',
    modelLevel: 'standby',
    reason: 'Comfortable salt stock and full six-truck fleet ready for primary shift.',
    decidedBy: manager.sub,
    decidedAt: ctx.now.toISOString(),
  });
}
