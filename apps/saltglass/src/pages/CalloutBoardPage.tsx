import { useCallback, useState } from 'react';
import { ShieldAlert } from 'lucide-react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Callout,
  Card,
  DataState,
  Field,
  InlineError,
  PageHeader,
  Section,
  Select,
  Table,
  TableWrap,
  Td,
  TextArea,
  Th,
  Toast,
  Tr,
} from '@x10/shared/ui';

import { SALTGLASS_CONFIG } from '../domain/config';
import { evaluateDepotStorm, isSofterLevel } from '../domain/readiness';
import { loadSnapshot, recordCallout } from '../domain/store';
import { limits, type CalloutLevel, type Schema } from '../model';
import { formatLevelLabel } from '../stage/types';

export function CalloutBoardPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadSnapshot(store), [store]);
  const state = useAsync(load, [load]);

  const [depotId, setDepotId] = useState('');
  const [level, setLevel] = useState<CalloutLevel>('standby');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Callout Board"
        subtitle="Compare model recommendations against Maintenance Manager callout decisions."
      />

      <DataState state={state} isEmpty={(d) => d.depots.length === 0 || d.storms.length === 0}>
        {(d) => {
          const storm = d.storms[0];
          const evals = d.depots.map((depot) => evaluateDepotStorm(depot, d.routes, d.deliveries, storm));
          const selectedEval = evals.find((e) => e.depot.id === depotId) ?? evals[0];
          const softer = isSofterLevel(level, selectedEval.modelLevel);

          const handleSubmit = async (e: React.FormEvent) => {
            e.preventDefault();
            if (!me) return;
            setErr(null);
            setSaving(true);
            try {
              await recordCallout(store, me, {
                depotId: selectedEval.depot.id,
                stormId: storm.id,
                level,
                modelLevel: selectedEval.modelLevel,
                reason,
              });
              setReason('');
              await state.reload();
              setToast(`Callout recorded for ${selectedEval.depot.name}.`);
            } catch (error) {
              setErr(error instanceof Error ? error.message : 'Save failed');
            } finally {
              setSaving(false);
            }
          };

          const depotNameMap = new Map(d.depots.map((x) => [x.id, x.name]));

          return (
            <>
              <div className="grid gap-6 lg:grid-cols-2">
                <Section title="Model recommendations">
                  <TableWrap label="Depot callout recommendations">
                    <Table density="compact">
                      <thead>
                        <tr>
                          <Th>Depot</Th>
                          <Th numeric>Runout</Th>
                          <Th numeric>Trucks</Th>
                          <Th>Model level</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {evals.map((ev) => (
                          <Tr key={ev.depot.id} onClick={() => setDepotId(ev.depot.id)} selected={ev.depot.id === selectedEval.depot.id}>
                            <Td className="font-medium text-fg">{ev.depot.name}</Td>
                            <Td numeric>{ev.runoutHour !== null ? `H${ev.runoutHour}` : '—'}</Td>
                            <Td numeric>{`${ev.depot.trucks}/${ev.trucksNeeded}`}</Td>
                            <Td>
                              <Badge tone={ev.modelLevel === 'mutual-aid' ? 'bad' : ev.modelLevel === 'call-in' ? 'warn' : 'ok'}>
                                {formatLevelLabel(ev.modelLevel)}
                              </Badge>
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </Section>

                <Section title="Record manager decision">
                  <Card>
                    {!me?.isAdmin && (
                      <Callout tone="info" title="Manager sign-off required" className="mb-4">
                        Switch to Maintenance Manager (admin) to record an immutable callout decision.
                      </Callout>
                    )}
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <Field label="Depot" htmlFor="co-depot">
                        <Select id="co-depot" value={selectedEval.depot.id} onChange={(e) => setDepotId(e.target.value)}>
                          {evals.map((ev) => (
                            <option key={ev.depot.id} value={ev.depot.id}>
                              {ev.depot.name} (model: {formatLevelLabel(ev.modelLevel)})
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Chosen level" htmlFor="co-level">
                        <Select id="co-level" value={level} onChange={(e) => setLevel(e.target.value as CalloutLevel)}>
                          <option value="standby">Stand by</option>
                          <option value="call-in">Call in</option>
                          <option value="mutual-aid">Mutual aid</option>
                        </Select>
                      </Field>
                      <Field
                        label={softer ? `Override reason (${SALTGLASS_CONFIG.overrideReasonMinChars}+ chars required)` : 'Decision note'}
                        htmlFor="co-reason"
                        required={softer}
                        counter={{ value: reason.trim().length, max: limits.calloutReason.max }}
                      >
                        <TextArea
                          id="co-reason"
                          rows={3}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder={softer ? 'Explain why a softer callout than the model is safe (30+ chars)...' : 'Optional confirmation note'}
                        />
                      </Field>
                      <InlineError error={err} />
                      <div className="flex justify-end">
                        <Button type="submit" variant="primary" icon={<ShieldAlert className="h-4 w-4" />} busy={saving}>
                          Record callout
                        </Button>
                      </div>
                    </form>
                  </Card>
                </Section>
              </div>

              <Section title="Immutable callout log">
                <TableWrap label="Recorded callout decisions">
                  <Table density="compact">
                    <thead>
                      <tr>
                        <Th>Depot</Th>
                        <Th>Model</Th>
                        <Th>Decision</Th>
                        <Th>Reason</Th>
                        <Th>Decided (UTC)</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.callouts.map((c) => (
                        <Tr key={c.id}>
                          <Td className="font-medium text-fg">{depotNameMap.get(c.depotId) ?? c.depotId}</Td>
                          <Td>{formatLevelLabel(c.modelLevel)}</Td>
                          <Td>
                            <Badge tone={c.level === 'mutual-aid' ? 'bad' : c.level === 'call-in' ? 'warn' : 'ok'}>
                              {formatLevelLabel(c.level)}
                            </Badge>
                          </Td>
                          <Td>{c.reason}</Td>
                          <Td className="font-mono text-xs">{c.decidedAt.slice(0, 16).replace('T', ' ')}</Td>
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

      {toast && <Toast message={toast} tone="ok" onDone={() => setToast(null)} />}
    </div>
  );
}
