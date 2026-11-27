import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type DeliveryStatus = 'ordered' | 'in-transit' | 'received';
export type CalloutLevel = 'standby' | 'call-in' | 'mutual-aid';

export const limits = {
  depotName: { min: 3, max: 60 },
  routeName: { min: 3, max: 60 },
  stormName: { min: 3, max: 60 },
  calloutReason: { min: 0, max: 400 },
  overrideReasonMin: 30,
} as const;

export interface Depot {
  id: string;
  name: string;
  stockTonnes: number;
  capacityTonnes: number;
  brineLitres: number;
  trucks: number;
  createdBy: string;
}

export interface PlowRoute {
  id: string;
  depotId: string;
  name: string;
  laneKm: number;
  priority: number;
  cycleMin: number;
  createdBy: string;
}

export interface Storm {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
  snowCm: number;
  pavementTempC: number;
  freezingRain: boolean;
  createdBy: string;
}

export interface SaltDelivery {
  id: string;
  depotId: string;
  expectedAt: string;
  tonnes: number;
  status: DeliveryStatus;
  createdBy: string;
}

export interface Callout {
  id: string;
  depotId: string;
  stormId: string;
  level: CalloutLevel;
  modelLevel: CalloutLevel;
  reason: string;
  decidedBy: string;
  decidedAt: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Depot: Depot;
  PlowRoute: PlowRoute;
  Storm: Storm;
  SaltDelivery: SaltDelivery;
  Callout: Callout;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Depot: {
    name: 'Depot',
    fields: {
      id: 'uuid',
      name: 'text',
      stockTonnes: 'decimal',
      capacityTonnes: 'decimal',
      brineLitres: 'int',
      trucks: 'int',
      createdBy: 'text',
    },
  },
  PlowRoute: {
    name: 'PlowRoute',
    fields: {
      id: 'uuid',
      depotId: 'uuid',
      name: 'text',
      laneKm: 'decimal',
      priority: 'int',
      cycleMin: 'int',
      createdBy: 'text',
    },
  },
  Storm: {
    name: 'Storm',
    fields: {
      id: 'uuid',
      name: 'text',
      startsAt: 'date',
      endsAt: 'date',
      snowCm: 'decimal',
      pavementTempC: 'decimal',
      freezingRain: 'bool',
      createdBy: 'text',
    },
  },
  SaltDelivery: {
    name: 'SaltDelivery',
    fields: {
      id: 'uuid',
      depotId: 'uuid',
      expectedAt: 'date',
      tonnes: 'decimal',
      status: 'text',
      createdBy: 'text',
    },
  },
  Callout: {
    name: 'Callout',
    fields: {
      id: 'uuid',
      depotId: 'uuid',
      stormId: 'uuid',
      level: 'text',
      modelLevel: 'text',
      reason: 'text',
      decidedBy: 'text',
      decidedAt: 'date',
    },
  },
};
