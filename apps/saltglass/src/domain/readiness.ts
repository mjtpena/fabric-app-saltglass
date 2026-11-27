import type { CalloutLevel, Depot, PlowRoute, SaltDelivery, Storm } from '../model';
import { SALTGLASS_CONFIG } from './config';

export interface ApplicationRateResult {
  baseKgPerLaneKm: number;
  effectiveKgPerLaneKm: number;
  preWet: boolean;
  ineffective: boolean;
  warning: string | null;
}

export interface RouteBurnDetail {
  route: PlowRoute;
  passesPerHour: number;
  burnTonnesPerHour: number;
  postStormTonnes: number;
  trucksNeeded: number;
}

export interface TimelinePoint {
  hour: number;
  timestampIso: string;
  burnThisHour: number;
  cumulativeBurn: number;
  inTransitArrived: number;
  orderedArrived: number;
  stockTonnes: number;
  stockIfOrderedCounted: number;
}

export interface DepotStormEvaluation {
  depot: Depot;
  storm: Storm;
  stormDurationHours: number;
  timelineHours: number;
  rate: ApplicationRateResult;
  routes: RouteBurnDetail[];
  activeBurnTonnesPerHour: number;
  postStormBurnTonnes: number;
  totalStormNeedTonnes: number;
  inTransitTonnes: number;
  orderedTonnes: number;
  receivedTonnes: number;
  timeline: TimelinePoint[];
  runoutHour: number | null;
  minStockTonnes: number;
  shortfallTonnes: number;
  reorderTonnes: number;
  trucksNeeded: number;
  trucksShort: number;
  truckReadiness: number;
  daysOfCover: number;
  priority1LaneKm: number;
  totalLaneKm: number;
  modelLevel: CalloutLevel;
  neckWidthPx: number;
  deliveriesAfterRunout: SaltDelivery[];
}

const LEVEL_RANK: Record<CalloutLevel, number> = {
  standby: 0,
  'call-in': 1,
  'mutual-aid': 2,
};

export function isSofterLevel(chosen: CalloutLevel, modelLevel: CalloutLevel): boolean {
  return LEVEL_RANK[chosen] < LEVEL_RANK[modelLevel];
}

/** Rule 1: Application rate (kg per lane-km) by pavement temperature and freezing rain. */
export function applicationRate(pavementTempC: number, freezingRain: boolean): ApplicationRateResult {
  if (pavementTempC < SALTGLASS_CONFIG.ineffectiveTempC) {
    return {
      baseKgPerLaneKm: 0,
      effectiveKgPerLaneKm: 0,
      preWet: false,
      ineffective: true,
      warning: SALTGLASS_CONFIG.abrasiveWarning,
    };
  }

  let base = 130;
  let preWet = false;
  if (pavementTempC >= -1) {
    base = 50;
  } else if (pavementTempC >= -4) {
    base = 70;
  } else if (pavementTempC >= -7) {
    base = 100;
  } else {
    base = 130;
    preWet = true;
  }

  const effective = freezingRain ? base * SALTGLASS_CONFIG.freezingRainMultiplier : base;
  return {
    baseKgPerLaneKm: base,
    effectiveKgPerLaneKm: effective,
    preWet,
    ineffective: false,
    warning: null,
  };
}

/** Rule 4: Trucks needed per route = ceil(cycleMin / targetReturnMin) (P1: 60, P2: 120, P3: 0 during storm). */
export function trucksNeededForRoute(route: Pick<PlowRoute, 'priority' | 'cycleMin'>): number {
  const target = SALTGLASS_CONFIG.targetReturnMin[route.priority];
  if (!target) return 0;
  return Math.max(1, Math.ceil(route.cycleMin / target));
}

/** Rule 2: Per-route passes per hour during storm and burn in tonnes/hour. */
export function evaluateRouteBurn(route: PlowRoute, effectiveKgPerLaneKm: number): RouteBurnDetail {
  const tonnesPerPass = (route.laneKm * effectiveKgPerLaneKm) / 1000;
  if (route.priority === 1) {
    const passesPerHour = 60 / route.cycleMin;
    return {
      route,
      passesPerHour,
      burnTonnesPerHour: tonnesPerPass * passesPerHour,
      postStormTonnes: 0,
      trucksNeeded: trucksNeededForRoute(route),
    };
  }
  if (route.priority === 2) {
    const passesPerHour = 60 / route.cycleMin / 2;
    return {
      route,
      passesPerHour,
      burnTonnesPerHour: tonnesPerPass * passesPerHour,
      postStormTonnes: 0,
      trucksNeeded: trucksNeededForRoute(route),
    };
  }
  // Priority 3: one pass after the storm ends
  return {
    route,
    passesPerHour: 0,
    burnTonnesPerHour: 0,
    postStormTonnes: tonnesPerPass,
    trucksNeeded: 0,
  };
}

/** Map active burn per hour deterministically to hourglass neck width (px). */
export function hourglassNeckWidthPx(activeBurnTonnesPerHour: number): number {
  const { min, max, maxBurnTph } = SALTGLASS_CONFIG.neckWidthRangePx;
  const clamped = Math.max(0, Math.min(maxBurnTph, activeBurnTonnesPerHour));
  return Number((min + (clamped / maxBurnTph) * (max - min)).toFixed(1));
}

/** Full Rules 1–5 evaluation of a depot against a storm. */
export function evaluateDepotStorm(
  depot: Depot,
  routes: PlowRoute[],
  deliveries: SaltDelivery[],
  storm: Storm,
): DepotStormEvaluation {
  const startMs = new Date(storm.startsAt).getTime();
  const endMs = new Date(storm.endsAt).getTime();
  const stormDurationHours = Math.max(1, Math.round((endMs - startMs) / 3_600_000));
  const timelineHours = stormDurationHours + SALTGLASS_CONFIG.postStormHours;

  const rate = applicationRate(storm.pavementTempC, storm.freezingRain);
  const depotRoutes = routes.filter((r) => r.depotId === depot.id);
  const routeDetails = depotRoutes.map((r) => evaluateRouteBurn(r, rate.effectiveKgPerLaneKm));

  const activeBurnTonnesPerHour = routeDetails.reduce((s, r) => s + r.burnTonnesPerHour, 0);
  const postStormBurnTonnes = routeDetails.reduce((s, r) => s + r.postStormTonnes, 0);
  const totalStormNeedTonnes = activeBurnTonnesPerHour * stormDurationHours + postStormBurnTonnes;

  const depotDeliveries = deliveries.filter((d) => d.depotId === depot.id);
  const inTransitDeliveries = depotDeliveries.filter((d) => d.status === 'in-transit');
  const orderedDeliveries = depotDeliveries.filter((d) => d.status === 'ordered');
  const receivedDeliveries = depotDeliveries.filter((d) => d.status === 'received');

  const inTransitTonnes = inTransitDeliveries.reduce((s, d) => s + d.tonnes, 0);
  const orderedTonnes = orderedDeliveries.reduce((s, d) => s + d.tonnes, 0);
  const receivedTonnes = receivedDeliveries.reduce((s, d) => s + d.tonnes, 0);

  // Rule 3: Hour-by-hour stock timeline from t = 0 to stormEnd + 4h
  const timeline: TimelinePoint[] = [];
  let runoutHour: number | null = null;
  let minStockTonnes = depot.stockTonnes;

  for (let t = 0; t <= timelineHours; t++) {
    const tMs = startMs + t * 3_600_000;
    const burnThisHour =
      t === 0
        ? 0
        : t <= stormDurationHours
          ? activeBurnTonnesPerHour
          : t === stormDurationHours + 1
            ? postStormBurnTonnes
            : 0;
    const cumulativeBurn =
      t <= stormDurationHours
        ? activeBurnTonnesPerHour * t
        : activeBurnTonnesPerHour * stormDurationHours + (t >= stormDurationHours + 1 ? postStormBurnTonnes : 0);

    const inTransitArrived = inTransitDeliveries
      .filter((d) => new Date(d.expectedAt).getTime() <= tMs)
      .reduce((s, d) => s + d.tonnes, 0);
    const orderedArrived = orderedDeliveries
      .filter((d) => new Date(d.expectedAt).getTime() <= tMs)
      .reduce((s, d) => s + d.tonnes, 0);

    const stockTonnes = Number((depot.stockTonnes - cumulativeBurn + inTransitArrived).toFixed(2));
    const stockIfOrderedCounted = Number((stockTonnes + orderedArrived).toFixed(2));

    if (stockTonnes < 0 && runoutHour === null) {
      runoutHour = t;
    }
    if (stockTonnes < minStockTonnes) {
      minStockTonnes = stockTonnes;
    }

    timeline.push({
      hour: t,
      timestampIso: new Date(tMs).toISOString(),
      burnThisHour: Number(burnThisHour.toFixed(2)),
      cumulativeBurn: Number(cumulativeBurn.toFixed(2)),
      inTransitArrived: Number(inTransitArrived.toFixed(2)),
      orderedArrived: Number(orderedArrived.toFixed(2)),
      stockTonnes,
      stockIfOrderedCounted,
    });
  }

  // Shortfall = peak deficit below 0 (or final shortfall after in-transit)
  const shortfallTonnes = Number(Math.max(0, -minStockTonnes, totalStormNeedTonnes - depot.stockTonnes - inTransitTonnes).toFixed(1));
  const reorderTonnes = Number(
    Math.max(
      0,
      SALTGLASS_CONFIG.reserveCapacityFraction * depot.capacityTonnes +
        totalStormNeedTonnes -
        depot.stockTonnes -
        inTransitTonnes,
    ).toFixed(1),
  );

  // Rule 4: Trucks needed & readiness
  const trucksNeeded = routeDetails.reduce((s, r) => s + r.trucksNeeded, 0);
  const trucksShort = Math.max(0, trucksNeeded - depot.trucks);
  const truckReadiness = trucksNeeded > 0 ? depot.trucks / trucksNeeded : 1;

  // Rule 5: Model callout level
  const modelLevel: CalloutLevel =
    shortfallTonnes > 0 ? 'mutual-aid' : truckReadiness < 1 ? 'call-in' : 'standby';

  const daysOfCover =
    activeBurnTonnesPerHour > 0 ? Number((depot.stockTonnes / (activeBurnTonnesPerHour * 24)).toFixed(2)) : 99;
  const priority1LaneKm = depotRoutes.filter((r) => r.priority === 1).reduce((s, r) => s + r.laneKm, 0);
  const totalLaneKm = depotRoutes.reduce((s, r) => s + r.laneKm, 0);

  const deliveriesAfterRunout =
    runoutHour !== null
      ? inTransitDeliveries.filter((d) => new Date(d.expectedAt).getTime() > startMs + runoutHour! * 3_600_000)
      : [];

  return {
    depot,
    storm,
    stormDurationHours,
    timelineHours,
    rate,
    routes: routeDetails,
    activeBurnTonnesPerHour: Number(activeBurnTonnesPerHour.toFixed(2)),
    postStormBurnTonnes: Number(postStormBurnTonnes.toFixed(2)),
    totalStormNeedTonnes: Number(totalStormNeedTonnes.toFixed(1)),
    inTransitTonnes: Number(inTransitTonnes.toFixed(1)),
    orderedTonnes: Number(orderedTonnes.toFixed(1)),
    receivedTonnes: Number(receivedTonnes.toFixed(1)),
    timeline,
    runoutHour,
    minStockTonnes: Number(minStockTonnes.toFixed(1)),
    shortfallTonnes,
    reorderTonnes,
    trucksNeeded,
    trucksShort,
    truckReadiness: Number(truckReadiness.toFixed(2)),
    daysOfCover,
    priority1LaneKm: Number(priority1LaneKm.toFixed(1)),
    totalLaneKm: Number(totalLaneKm.toFixed(1)),
    modelLevel,
    neckWidthPx: hourglassNeckWidthPx(activeBurnTonnesPerHour),
    deliveriesAfterRunout,
  };
}

/** Draft a copy-only mutual-aid request note from the depot's shortfall (Rule 5: never sent by app). */
export function draftMutualAidNote(ev: DepotStormEvaluation, requesterName: string): string {
  const requestTonnes = Math.max(10, Math.ceil(ev.shortfallTonnes / 5) * 5);
  return [
    `MUTUAL-AID SALT REQUEST (DRAFT — COPY ONLY)`,
    `Depot: ${ev.depot.name}`,
    `Storm: ${ev.storm.name} (${ev.stormDurationHours}h, pavement ${ev.storm.pavementTempC} °C)`,
    `Current stock: ${ev.depot.stockTonnes.toFixed(1)} t / ${ev.depot.capacityTonnes.toFixed(0)} t capacity`,
    `Active burn rate: ${ev.activeBurnTonnesPerHour.toFixed(2)} t/h · Runout hour: ${ev.runoutHour !== null ? `Hour ${ev.runoutHour}` : 'None'}`,
    `In-transit deliveries: ${ev.inTransitTonnes.toFixed(1)} t`,
    `Calculated shortfall: ${ev.shortfallTonnes.toFixed(1)} t`,
    `Requested mutual-aid transfer: ${requestTonnes} tonnes rock salt`,
    `Prepared by: ${requesterName}`,
  ].join('\n');
}
