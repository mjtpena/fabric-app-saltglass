import { Callout, Card, PageHeader, Section, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import { SALTGLASS_CONFIG } from '../domain/config';

export function AboutPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="About Saltglass"
        subtitle="Salt burn forecasting, fleet sizing, and callout readiness for winter maintenance depots."
      />

      <Card className="space-y-3 text-sm text-fg">
        <p className="m-0">
          Saltglass turns each storm forecast into tonnes per hour, plow trucks needed, and an hour-by-hour stock timeline
          showing when in-transit deliveries land. It names the exact hour a depot empties and recommends stand by, call in,
          or mutual aid — while allowing the Maintenance Manager to override softer with a logged reason.
        </p>
        <p className="m-0 text-muted">
          Saltglass plans depots, salt barns, and plow routes; it does not schedule individual drivers.
        </p>
      </Card>

      <Section title="Readiness rules and thresholds">
        <TableWrap label="Saltglass domain rules">
          <Table density="compact">
            <thead>
              <tr>
                <Th>Rule</Th>
                <Th>Definition</Th>
                <Th numeric>Threshold</Th>
              </tr>
            </thead>
            <tbody>
              <Tr>
                <Td className="font-medium">1. Application rate</Td>
                <Td>≥ −1 °C: 50; −1 to −4: 70; −4 to −7: 100; −7 to −9: 130 (pre-wet); &lt; −9 °C: 0 with abrasive warning. Freezing rain × {SALTGLASS_CONFIG.freezingRainMultiplier}.</Td>
                <Td numeric>−9 °C cutoff</Td>
              </Tr>
              <Tr>
                <Td className="font-medium">2. Hourly burn</Td>
                <Td>Σ laneKm × (rate/1000) × passes/h. P1 continuous (60/cycleMin), P2 half rate, P3 one pass post-storm. Timeline runs to storm end + {SALTGLASS_CONFIG.postStormHours}h.</Td>
                <Td numeric>+{SALTGLASS_CONFIG.postStormHours}h tail</Td>
              </Tr>
              <Tr>
                <Td className="font-medium">3. Stock timeline</Td>
                <Td>Counts only in-transit deliveries (ordered shown dotted). Reorder = max(0, 20% capacity + storm need − stock − in-transit).</Td>
                <Td numeric>20% reserve</Td>
              </Tr>
              <Tr>
                <Td className="font-medium">4. Truck readiness</Td>
                <Td>Trucks needed per route = ceil(cycleMin / targetReturnMin) (P1: 60 min, P2: 120 min). Readiness = trucks / Σ needed.</Td>
                <Td numeric>60 / 120 min</Td>
              </Tr>
              <Tr>
                <Td className="font-medium">5. Callout &amp; override</Td>
                <Td>mutual-aid if shortfall remains; call-in if readiness &lt; 1; else standby. Softer override needs {SALTGLASS_CONFIG.overrideReasonMinChars}+ char reason.</Td>
                <Td numeric>≥ {SALTGLASS_CONFIG.overrideReasonMinChars} chars</Td>
              </Tr>
            </tbody>
          </Table>
        </TableWrap>
      </Section>

      <Callout tone="info" title="Operational planning notice">
        Saltglass supports winter maintenance planning; it is not road-safety, engineering, or compliance advice.
        Built by Datachain Consulting for AI @Work. Runs on Microsoft Fabric Apps.
      </Callout>
    </div>
  );
}
