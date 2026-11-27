/**
 * App configuration (JSX-free: tools/seed-fabric.mjs loads this in Node).
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-manager', name: 'Owen Gallagher', email: 'owen.gallagher@northworks.example', isAdmin: true, role: 'Maintenance Manager' },
  { sub: 'demo-supervisor', name: 'Priya Nair', email: 'priya.nair@northworks.example', isAdmin: false, role: 'Depot Supervisor' },
];

export const config: AppConfig<Schema> = {
  appId: 'saltglass',
  title: 'Saltglass',
  tagline: 'Salt and Plow Readiness',
  accent: 'jade',
  // Brass-capped hourglass glyph (24x24)
  logoPaths: [
    'M6 3h12',
    'M6 21h12',
    'M7 3v3.5c0 2.5 3.5 4.2 5 5.5-1.5 1.3-5 3-5 5.5V21',
    'M17 3v3.5c0 2.5-3.5 4.2-5 5.5 1.5 1.3 5 3 5 5.5V21',
    'M9.5 18.5h5',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Workbench', end: true },
    { to: '/barn', label: 'Barn' },
    { to: '/storms', label: 'Storm Table' },
    { to: '/spreader', label: 'Spreader Chart' },
    { to: '/callouts', label: 'Callout Board' },
    { to: '/mutual-aid', label: 'Mutual-Aid Note' },
    { to: '/about', label: 'About' },
  ],
};
