# Saltglass

Turn each winter storm forecast into tonnes per hour, plow trucks needed, and an hour-by-hour stock timeline with the in-transit deliveries that will actually arrive. Saltglass names the exact hour a depot runs out and recommends stand by, call in, or mutual aid — while letting the Maintenance Manager override softer with a logged reason. It plans depots and routes, not drivers.

![Screenshot](apps/saltglass/docs/screenshot.png)


## This repository

```text
apps/saltglass/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem and method

A winter-maintenance depot holds a salt barn, a brine tank, and a plow fleet. A storm's salt burn depends on pavement temperature (more salt per lane-km as temperature drops, and none below −9 °C where abrasives or anti-icing blends are required), route priority cycle intervals, and whether incoming deliveries are truly in transit or merely ordered. Saltglass computes hour-by-hour stock timelines to storm end + 4 hours, flags runout hours and late deliveries, sizes plow trucks by priority return cycle, and drafts copy-only mutual-aid notes from calculated shortfalls.

## What it looks like

The home centrepiece is a row of six tall frosted-glass hourglasses with turned brass caps standing on a cold-barn workbench (SVG). Each upper chamber holds salt proportional to stock against capacity, the lower chamber gathers salt spread so far, and the glass neck width matches the depot's burn in tonnes per hour. Hovering salt sacks drop into the funnel at their in-transit arrival hour, while ordered deliveries stay dotted and uncounted.

- **Lenses (`1`–`5`):** Cover (days of cover), Runout (etched runout hour), Trucks (fleet readiness), Brine (tank gauge), P1 Cover (Priority 1 arterial share).
- **Tools:** **Barn** (stock, brine, trucks, deliveries), **Storm Table** (forecasts & rates), **Spreader Chart** (temperature rate curve & route burn), **Callout Board** (model vs manager decision with 30-char softer override guard), **Mutual-Aid Note** (drafted request, copy only).
- **Fallbacks:** Pure SVG centrepiece works everywhere (including `?nowebgl` and reduced motion), paired with an accessible Depot Readiness List view (`L`).

## Prerequisites

- Microsoft Fabric Apps workload enabled on a Fabric capacity with Edit permission in your workspace.
- Node.js 20+ (Node 24 recommended).
- Depot supervisors and Maintenance Managers signed in with Entra ID.

## Run locally

```bash
# From the repository root
npm install

# Offline demo mode (in-memory store, deterministic seed, persona switcher)
npm run dev -w @x10/saltglass

# Live Fabric mode
npm run dev:fabric -w @x10/saltglass
```

## Deploy

```bash
cd apps/saltglass
npx rayfin up --workspace-id <workspace-id>
```

## Seed

```bash
cd apps/saltglass
npm run seed:fabric -- --admin-email you@org.com
```

The first persona (`Owen Gallagher`, Maintenance Manager) is the default admin in demo mode. In Fabric mode, pass `--admin-email` to grant manager callout authority.

## How it works

### Entities

| Entity | Key fields | Row-level security |
| --- | --- | --- |
| `Depot` | `name`, `stockTonnes`, `capacityTonnes`, `brineLitres`, `trucks`, `createdBy` | Authenticated read; create/update/delete `claims.sub.eq(item.createdBy)` |
| `PlowRoute` | `depotId`, `name`, `laneKm`, `priority`, `cycleMin`, `createdBy` | Authenticated read; create/update/delete `claims.sub.eq(item.createdBy)` |
| `Storm` | `name`, `startsAt`, `endsAt`, `snowCm`, `pavementTempC`, `freezingRain`, `createdBy` | Authenticated read; create/update/delete `claims.sub.eq(item.createdBy)` |
| `SaltDelivery` | `depotId`, `expectedAt`, `tonnes`, `status`, `createdBy` | Authenticated read; create/update/delete `claims.sub.eq(item.createdBy)` |
| `Callout` | `depotId`, `stormId`, `level`, `modelLevel`, `reason`, `decidedBy`, `decidedAt` | Authenticated read; create `claims.sub.eq(item.decidedBy)`; no update/delete; admin enforced in domain |

### Rules & security enforcement

- **Application rate (Rule 1):** `≥ −1 °C` 50; `−1 to −4` 70; `−4 to −7` 100; `−7 to −9` 130 (pre-wet); `< −9 °C` 0 with warning `"use abrasives or an anti-icing blend"`. Freezing rain multiplies by `1.5`.
- **Hourly burn (Rule 2):** `Σ laneKm × (rate/1000) × passesPerHour`; P1 `60/cycleMin`, P2 half rate, P3 one pass post-storm; timeline runs to storm end + 4 hours.
- **Stock timeline (Rule 3):** Counts only `in-transit` deliveries (`ordered` shown dotted, uncounted). `reorder = max(0, 0.2 × capacity + storm need − stock − in-transit)`.
- **Trucks needed (Rule 4):** `ceil(cycleMin / targetReturnMin)` (P1: 60 min, P2: 120 min); readiness = `trucks / Σ needed`.
- **Callout & override (Rule 5):** `mutual-aid` on shortfall, `call-in` if readiness `< 1`, else `standby`. Softer override requires 30+ character reason and Maintenance Manager (admin) role in `src/domain/store.ts`.

## Known limits

- Maintenance Manager admin-only restriction on `Callout` creation is enforced in the domain layer (`PermissionError`) because Rayfin's policy DSL validates `claims.sub.eq(item.decidedBy)` rather than an admin claim.
- Saltglass supports winter maintenance planning; it is not road-safety, engineering, or compliance advice.

## Later

- Live RWIS pavement temperature sensor feeds and AVL plow-spread telemetry via Rayfin connectors.
- Multi-storm cumulative winter salt budget tracking across the full season.

## Gallery

- **Title:** 12 Days of Fabric Apps: Day 10.5 – Saltglass
- **Blurb:** A winter storm's salt burn hinges on pavement temperature, priority route cycles, and whether salt deliveries are truly in transit. Saltglass renders every depot as a frosted-glass hourglass on a cold-barn workbench: neck width tracks tonnes burned per hour, etched ticks mark the exact runout hour, and hovering sacks drop in on arrival. Maintenance managers compare model recommendations against their callout decisions with logged override reasons and copy-only mutual-aid drafts. Built with Microsoft Fabric Apps for AI at Work.
- **Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
