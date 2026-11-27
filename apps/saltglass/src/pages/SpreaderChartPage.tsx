import { useCallback, useMemo, useState } from 'react';

import { SimpleBarChart } from '@x10/shared/charts';
import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Callout,
  Card,
  DataState,
  FilterSelect,
  PageHeader,
  Section,
  Table,
  TableWrap,
  Td,
  Th,
  Toolbar,
  Tr,
} from '@x10/shared/ui';

import { applicationRate, evaluateDepotStorm } from '../domain/readiness';
import { loadSnapshot } from '../domain/store';
import type { Schema } from '../model';

const TEMP_BANDS = [-0.5, -2.5, -5.5, -8.0, -10.0];

export function SpreaderChartPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadSnapshot(store), [store]);
  const state = useAsync(load, [load]);
  const [depotId, setDepotId] = useState('');

  const rateCurve = useMemo(
    () =>
      TEMP_BANDS.map((t) => ({
        temp: `${t} °C`,
        Dry: applicationRate(t, false).effectiveKgPerLaneKm,
        'Freezing Rain': applicationRate(t, true).effectiveKgPerLaneKm,
      })),
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Spreader Chart" subtitle="Application rates by pavement temperature and hourly burn by plow route." />

      <DataState state={state} isEmpty={(d) => d.depots.length === 0 || d.storms.length === 0}>
        {(d) => {
          const storm = d.storms[0];
          const selectedDepot = d.depots.find((x) => x.id === depotId) ?? d.depots[0];
          const ev = evaluateDepotStorm(selectedDepot, d.routes, d.deliveries, storm);

          return (
            <>
              <Section title="Application rate by pavement temperature (kg / lane-km)">
                <Card>
                  <SimpleBarChart
                    title="Salt application rate curve"
                    summary="Dry rock salt and freezing-rain multiplied application rates across pavement temperature bands."
                    bare
                    data={rateCurve}
                    xKey="temp"
                    series={[
                      { key: 'Dry', label: 'Standard (kg/lane-km)' },
                      { key: 'Freezing Rain', label: 'Freezing rain 1.5×' },
                    ]}
                    height={230}
                  />
                </Card>
                <Callout tone="warn" title="Below −9 °C cutoff">
                  At pavement temperatures below −9 °C, NaCl application rate drops to 0 kg/lane-km: use abrasives or an anti-icing blend.
                </Callout>
              </Section>

              <Section title={`Route burn breakdown · ${selectedDepot.name}`}>
                <Toolbar>
                  <FilterSelect
                    label="Depot"
                    value={selectedDepot.id}
                    onChange={setDepotId}
                    options={d.depots.map((x) => ({ value: x.id, label: x.name }))}
                  />
                  <Badge tone="brand">{ev.activeBurnTonnesPerHour.toFixed(2)} t/h active burn</Badge>
                  <Badge tone="neutral">{ev.routes.length} routes · {ev.trucksNeeded} trucks needed</Badge>
                </Toolbar>

                <TableWrap label="Route burn rates">
                  <Table density="compact">
                    <thead>
                      <tr>
                        <Th>Route</Th>
                        <Th numeric>Priority</Th>
                        <Th numeric>Lane-km</Th>
                        <Th numeric>Cycle min</Th>
                        <Th numeric>Passes/h</Th>
                        <Th numeric>Burn t/h</Th>
                        <Th numeric>Trucks needed</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {ev.routes.map((r) => (
                        <Tr key={r.route.id}>
                          <Td className="font-medium text-fg">{r.route.name}</Td>
                          <Td numeric>P{r.route.priority}</Td>
                          <Td numeric>{r.route.laneKm}</Td>
                          <Td numeric>{r.route.cycleMin} min</Td>
                          <Td numeric>{r.passesPerHour > 0 ? r.passesPerHour.toFixed(2) : 'Post-storm'}</Td>
                          <Td numeric>{r.burnTonnesPerHour > 0 ? r.burnTonnesPerHour.toFixed(2) : `${r.postStormTonnes.toFixed(1)} t`}</Td>
                          <Td numeric>{r.trucksNeeded}</Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </Section>
            </>
          );
        }}
      </DataState>
    </div>
  );
}
