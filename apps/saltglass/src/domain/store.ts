import { PermissionError, RuleError, type DataStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';
import { checkText } from '@x10/shared/lib';

import {
  limits,
  type Callout,
  type CalloutLevel,
  type DeliveryStatus,
  type Depot,
  type PlowRoute,
  type SaltDelivery,
  type Schema,
  type Storm,
} from '../model';
import { SALTGLASS_CONFIG } from './config';
import { isSofterLevel } from './readiness';

export interface SaltglassSnapshot {
  depots: Depot[];
  routes: PlowRoute[];
  storms: Storm[];
  deliveries: SaltDelivery[];
  callouts: Callout[];
}

export async function loadSnapshot(store: DataStore<Schema>): Promise<SaltglassSnapshot> {
  const [depots, routes, storms, deliveries, callouts] = await Promise.all([
    store.repo('Depot').list({ orderBy: { field: 'name', dir: 'asc' }, limit: 200 }),
    store.repo('PlowRoute').list({ orderBy: { field: 'priority', dir: 'asc' }, limit: 500 }),
    store.repo('Storm').list({ orderBy: { field: 'startsAt', dir: 'asc' }, limit: 100 }),
    store.repo('SaltDelivery').list({ orderBy: { field: 'expectedAt', dir: 'asc' }, limit: 500 }),
    store.repo('Callout').list({ orderBy: { field: 'decidedAt', dir: 'desc' }, limit: 500 }),
  ]);
  return { depots, routes, storms, deliveries, callouts };
}

export async function updateDepotStock(
  store: DataStore<Schema>,
  me: Person,
  depotId: string,
  patch: { stockTonnes: number; brineLitres: number; trucks: number },
): Promise<Depot> {
  const existing = await store.repo('Depot').get(depotId);
  if (!existing) throw new RuleError('Depot not found.');
  if (existing.createdBy !== me.sub && !me.isAdmin) {
    throw new PermissionError('Only the depot creator or Maintenance Manager can edit this depot.');
  }
  if (patch.stockTonnes < 0 || patch.stockTonnes > existing.capacityTonnes) {
    throw new RuleError(`Stock must be between 0 and ${existing.capacityTonnes} tonnes.`);
  }
  if (patch.brineLitres < 0 || patch.trucks < 0) {
    throw new RuleError('Brine litres and truck count cannot be negative.');
  }
  return store.repo('Depot').update(depotId, {
    stockTonnes: patch.stockTonnes,
    brineLitres: Math.round(patch.brineLitres),
    trucks: Math.round(patch.trucks),
  });
}

export async function addSaltDelivery(
  store: DataStore<Schema>,
  me: Person,
  input: { depotId: string; expectedAt: string; tonnes: number; status: DeliveryStatus },
): Promise<SaltDelivery> {
  if (input.tonnes <= 0 || input.tonnes > 500) {
    throw new RuleError('Delivery tonnes must be between 1 and 500.');
  }
  return store.repo('SaltDelivery').create({
    depotId: input.depotId,
    expectedAt: new Date(input.expectedAt).toISOString(),
    tonnes: input.tonnes,
    status: input.status,
    createdBy: me.sub,
  });
}

export async function updateDeliveryStatus(
  store: DataStore<Schema>,
  me: Person,
  deliveryId: string,
  status: DeliveryStatus,
): Promise<SaltDelivery> {
  const existing = await store.repo('SaltDelivery').get(deliveryId);
  if (!existing) throw new RuleError('Delivery not found.');
  if (existing.createdBy !== me.sub && !me.isAdmin) {
    throw new PermissionError('Only the creator or Maintenance Manager can update this delivery.');
  }
  return store.repo('SaltDelivery').update(deliveryId, { status });
}

export async function createStorm(
  store: DataStore<Schema>,
  me: Person,
  input: {
    name: string;
    startsAt: string;
    endsAt: string;
    snowCm: number;
    pavementTempC: number;
    freezingRain: boolean;
  },
): Promise<Storm> {
  const err = checkText(input.name, { ...limits.stormName, label: 'Storm name' });
  if (err) throw new RuleError(err);
  const startMs = new Date(input.startsAt).getTime();
  const endMs = new Date(input.endsAt).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    throw new RuleError('Storm end time must be after start time.');
  }
  return store.repo('Storm').create({
    name: input.name.trim(),
    startsAt: new Date(startMs).toISOString(),
    endsAt: new Date(endMs).toISOString(),
    snowCm: Math.max(0, input.snowCm),
    pavementTempC: input.pavementTempC,
    freezingRain: input.freezingRain,
    createdBy: me.sub,
  });
}

/** Rule 5: Record an immutable Callout decision (admin-only; softer override needs 30+ char reason). */
export async function recordCallout(
  store: DataStore<Schema>,
  me: Person,
  input: {
    depotId: string;
    stormId: string;
    level: CalloutLevel;
    modelLevel: CalloutLevel;
    reason: string;
  },
  now = new Date(),
): Promise<Callout> {
  if (!me.isAdmin) {
    throw new PermissionError('Only the Maintenance Manager (admin) can record a callout decision.');
  }
  const trimmed = input.reason.trim();
  if (isSofterLevel(input.level, input.modelLevel) && trimmed.length < SALTGLASS_CONFIG.overrideReasonMinChars) {
    throw new RuleError(
      `Choosing "${input.level}" below the model's "${input.modelLevel}" requires a reason of at least ${SALTGLASS_CONFIG.overrideReasonMinChars} characters.`,
    );
  }
  if (trimmed.length > limits.calloutReason.max) {
    throw new RuleError(`Reason must be at most ${limits.calloutReason.max} characters.`);
  }
  return store.repo('Callout').create({
    depotId: input.depotId,
    stormId: input.stormId,
    level: input.level,
    modelLevel: input.modelLevel,
    reason: trimmed || `Confirmed model recommendation (${input.modelLevel}).`,
    decidedBy: me.sub,
    decidedAt: now.toISOString(),
  });
}
