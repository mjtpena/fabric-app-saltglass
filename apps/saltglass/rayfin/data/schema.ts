import { AppMarker } from './AppMarker.js';
import { Callout } from './Callout.js';
import { Depot } from './Depot.js';
import { Person } from './Person.js';
import { PlowRoute } from './PlowRoute.js';
import { SaltDelivery } from './SaltDelivery.js';
import { Storm } from './Storm.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Depot: Depot;
  PlowRoute: PlowRoute;
  Storm: Storm;
  SaltDelivery: SaltDelivery;
  Callout: Callout;
};

export const schema = [Person, AppMarker, Depot, PlowRoute, Storm, SaltDelivery, Callout];
