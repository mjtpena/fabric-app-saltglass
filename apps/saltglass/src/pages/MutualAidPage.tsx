import { useCallback, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Callout,
  Card,
  CopyButton,
  DataState,
  FilterSelect,
  PageHeader,
  Section,
  Toolbar,
} from '@x10/shared/ui';

import { draftMutualAidNote, evaluateDepotStorm } from '../domain/readiness';
import { loadSnapshot } from '../domain/store';
import type { Schema } from '../model';

export function MutualAidPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadSnapshot(store), [store]);
  const state = useAsync(load, [load]);
  const [depotId, setDepotId] = useState('');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mutual-Aid Note"
        subtitle="Draft a rock-salt transfer request from the calculated shortfall. Copy only — never sent by the app."
      />

      <DataState state={state} isEmpty={(d) => d.depots.length === 0 || d.storms.length === 0}>
        {(d) => {
          const storm = d.storms[0];
          const evals = d.depots.map((depot) => evaluateDepotStorm(depot, d.routes, d.deliveries, storm));
          const shortfallDefault = evals.find((e) => e.shortfallTonnes > 0) ?? evals[0];
          const selected = evals.find((e) => e.depot.id === depotId) ?? shortfallDefault;
          const draft = draftMutualAidNote(selected, me?.displayName ?? 'Maintenance Manager');

          return (
            <>
              <Toolbar>
                <FilterSelect
                  label="Depot"
                  value={selected.depot.id}
                  onChange={setDepotId}
                  options={evals.map((e) => ({
                    value: e.depot.id,
                    label: `${e.depot.name}${e.shortfallTonnes > 0 ? ` (−${e.shortfallTonnes.toFixed(0)} t)` : ''}`,
                  }))}
                />
                <Badge tone={selected.shortfallTonnes > 0 ? 'bad' : 'ok'}>
                  {selected.shortfallTonnes > 0 ? `Shortfall: ${selected.shortfallTonnes.toFixed(1)} t` : 'No salt shortfall'}
                </Badge>
              </Toolbar>

              <Section
                title="Draft request note"
                actions={<CopyButton text={draft} label="Copy request note" variant="secondary" />}
              >
                <Card>
                  <pre className="m-0 overflow-x-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-fg">
                    {draft}
                  </pre>
                </Card>
              </Section>

              <Callout tone="info" title="Human-in-the-loop dispatch">
                Saltglass calculates shortfall quantities and drafts this note for your neighbour depot or county dispatch. It never sends messages or orders automatically.
              </Callout>
            </>
          );
        }}
      </DataState>
    </div>
  );
}
