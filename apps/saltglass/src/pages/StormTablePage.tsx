import { useCallback, useState } from 'react';
import { CloudSnow } from 'lucide-react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Table,
  TableWrap,
  Td,
  Th,
  Toast,
  Tr,
} from '@x10/shared/ui';

import { applicationRate } from '../domain/readiness';
import { createStorm, loadSnapshot } from '../domain/store';
import type { Schema } from '../model';

export function StormTablePage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadSnapshot(store), [store]);
  const state = useAsync(load, [load]);

  const [name, setName] = useState('');
  const [durationHours, setDurationHours] = useState('12');
  const [snowCm, setSnowCm] = useState('18');
  const [pavementTempC, setPavementTempC] = useState('-5');
  const [freezingRain, setFreezingRain] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me) return;
    setErr(null);
    setSaving(true);
    try {
      const start = new Date(Date.now() + 18 * 3_600_000);
      start.setUTCMinutes(0, 0, 0);
      const end = new Date(start.getTime() + Number(durationHours) * 3_600_000);
      await createStorm(store, me, {
        name,
        startsAt: start.toISOString(),
        endsAt: end.toISOString(),
        snowCm: Number(snowCm),
        pavementTempC: Number(pavementTempC),
        freezingRain,
      });
      setName('');
      await state.reload();
      setToast('Storm forecast added.');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Storm Table" subtitle="Active and upcoming storm forecasts with computed salt application rates." />

      <DataState state={state} isEmpty={(d) => d.storms.length === 0}>
        {(d) => (
          <>
            <Section title="Tracked storms">
              <TableWrap label="Storm forecasts">
                <Table>
                  <thead>
                    <tr>
                      <Th>Storm</Th>
                      <Th>Starts (UTC)</Th>
                      <Th numeric>Duration</Th>
                      <Th numeric>Snow cm</Th>
                      <Th numeric>Pavement °C</Th>
                      <Th numeric>Rate kg/lane-km</Th>
                      <Th>Advisory</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.storms.map((s) => {
                      const dur = Math.round((new Date(s.endsAt).getTime() - new Date(s.startsAt).getTime()) / 3_600_000);
                      const rate = applicationRate(s.pavementTempC, s.freezingRain);
                      return (
                        <Tr key={s.id}>
                          <Td className="font-medium text-fg">{s.name}</Td>
                          <Td className="font-mono text-xs">{s.startsAt.slice(0, 16).replace('T', ' ')}</Td>
                          <Td numeric>{dur}h</Td>
                          <Td numeric>{s.snowCm} cm</Td>
                          <Td numeric>{s.pavementTempC} °C</Td>
                          <Td numeric>{rate.effectiveKgPerLaneKm}</Td>
                          <Td>
                            {rate.ineffective ? (
                              <Badge tone="bad">{rate.warning}</Badge>
                            ) : s.freezingRain ? (
                              <Badge tone="warn">1.5× freezing rain</Badge>
                            ) : rate.preWet ? (
                              <Badge tone="brand">Pre-wet</Badge>
                            ) : (
                              <Badge tone="ok">Standard salt</Badge>
                            )}
                          </Td>
                        </Tr>
                      );
                    })}
                  </tbody>
                </Table>
              </TableWrap>
            </Section>

            <Section title="Add storm forecast">
              <Card>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Storm name" htmlFor="storm-name" required>
                      <Input id="storm-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Lake-Effect Squall #15" />
                    </Field>
                    <Field label="Duration (hours)" htmlFor="storm-dur" required>
                      <Input id="storm-dur" type="number" min={1} max={72} value={durationHours} onChange={(e) => setDurationHours(e.target.value)} />
                    </Field>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Snowfall (cm)" htmlFor="storm-snow">
                      <Input id="storm-snow" type="number" step="0.5" min={0} value={snowCm} onChange={(e) => setSnowCm(e.target.value)} />
                    </Field>
                    <Field label="Pavement temperature (°C)" htmlFor="storm-temp">
                      <Input id="storm-temp" type="number" step="0.5" value={pavementTempC} onChange={(e) => setPavementTempC(e.target.value)} />
                    </Field>
                  </div>
                  <Checkbox label="Freezing rain expected (multiplies salt rate by 1.5×)" checked={freezingRain} onChange={setFreezingRain} />
                  <InlineError error={err} />
                  <div className="flex justify-end">
                    <Button type="submit" variant="primary" icon={<CloudSnow className="h-4 w-4" />} busy={saving}>
                      Add storm
                    </Button>
                  </div>
                </form>
              </Card>
            </Section>
          </>
        )}
      </DataState>

      {toast && <Toast message={toast} tone="ok" onDone={() => setToast(null)} />}
    </div>
  );
}
