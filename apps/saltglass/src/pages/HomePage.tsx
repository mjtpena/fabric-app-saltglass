import { useCallback, useMemo, useState } from 'react';
import { CloudSnow, HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Dialog,
  FloatingPanel,
  Kbd,
  Legend,
  LensBar,
  StagePage,
  TodayPanel,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
  useThemeColors,
  type TodayItem,
} from '@x10/shared/ui';

import { personas } from '../app.config';
import { evaluateDepotStorm } from '../domain/readiness';
import { loadSnapshot } from '../domain/store';
import type { Schema } from '../model';
import { HourglassWorkbenchSvg } from '../stage/HourglassWorkbenchSvg';
import { WorkbenchList } from '../stage/WorkbenchList';
import {
  SALT_LENSES,
  formatLevelLabel,
  legendForSaltLens,
  type DepotWorkbenchItem,
  type SaltLensId,
} from '../stage/types';

export function HomePage() {
  const { store, me, switchPersona } = useApp<Schema>();
  const colors = useThemeColors();

  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<SaltLensId>('days-of-cover');
  const [stormHour, setStormHour] = useState<number>(6);
  const [focusedDepotId, setFocusedDepotId] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);

  const load = useCallback(() => loadSnapshot(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const computed = useMemo(() => {
    const data = state.data;
    if (!data || data.storms.length === 0) return null;
    const storm = data.storms[0];
    const items: DepotWorkbenchItem[] = data.depots.map((depot) => {
      const ev = evaluateDepotStorm(depot, data.routes, data.deliveries, storm);
      const deliveries = data.deliveries.filter((d) => d.depotId === depot.id);
      const callout = data.callouts.find((c) => c.depotId === depot.id && c.stormId === storm.id) ?? null;
      return { eval: ev, deliveries, callout };
    });

    const maxHours = items[0]?.eval.timelineHours ?? 18;
    const todayItems: TodayItem[] = [];

    // 1. Depots that run out before storm end
    const runoutDepots = items
      .filter((i) => i.eval.runoutHour !== null && i.eval.runoutHour <= i.eval.stormDurationHours)
      .sort((a, b) => (a.eval.runoutHour ?? 99) - (b.eval.runoutHour ?? 99));
    if (runoutDepots[0]) {
      const d = runoutDepots[0];
      todayItems.push({
        id: `runout-${d.eval.depot.id}`,
        title: `${d.eval.depot.name} runs out at H${d.eval.runoutHour}`,
        severity: 'bad',
        value: `H${d.eval.runoutHour}`,
        unit: 'runout',
        lens: 'runout-hour',
        meta: `${d.eval.shortfallTonnes.toFixed(0)} t shortfall · model recommends mutual aid`,
        onClick: () => {
          setLens('runout-hour');
          setStormHour(d.eval.runoutHour ?? 11);
          setFocusedDepotId(d.eval.depot.id);
        },
      });
    }

    // 2. Deliveries landing after runout hour
    const lateDel = items.find((i) => i.eval.deliveriesAfterRunout.length > 0);
    if (lateDel) {
      const del = lateDel.eval.deliveriesAfterRunout[0];
      const delH = Math.round((new Date(del.expectedAt).getTime() - new Date(storm.startsAt).getTime()) / 3_600_000);
      todayItems.push({
        id: `late-${del.id}`,
        title: `In-transit salt lands after runout`,
        severity: 'warn',
        value: `H${delH}`,
        unit: `+${del.tonnes}t`,
        lens: 'days-of-cover',
        meta: `${lateDel.eval.depot.name} empties at H${lateDel.eval.runoutHour} before truck arrives`,
        onClick: () => {
          setLens('days-of-cover');
          setStormHour(delH);
          setFocusedDepotId(lateDel.eval.depot.id);
        },
      });
    }

    // 3. Trucks short
    const shortFleet = items.find((i) => i.eval.trucksShort > 0);
    if (shortFleet) {
      todayItems.push({
        id: `fleet-${shortFleet.eval.depot.id}`,
        title: `${shortFleet.eval.depot.name} short on plows`,
        severity: 'warn',
        value: `−${shortFleet.eval.trucksShort}`,
        unit: 'trucks',
        lens: 'truck-readiness',
        meta: `${shortFleet.eval.depot.trucks}/${shortFleet.eval.trucksNeeded} ready · model recommends call-in`,
        onClick: () => {
          setLens('truck-readiness');
          setFocusedDepotId(shortFleet.eval.depot.id);
        },
      });
    }

    // 4. Undecided callouts
    const undecided = items.filter((i) => !i.callout);
    if (undecided.length > 0) {
      todayItems.push({
        id: 'undecided-callouts',
        title: `${undecided.length} callouts awaiting decision`,
        severity: 'brand',
        value: `${undecided.length}`,
        unit: 'open',
        lens: 'days-of-cover',
        meta: `Manager sign-off needed before ${storm.name} hits`,
        onClick: () => {
          setFocusedDepotId(undecided[0].eval.depot.id);
        },
      });
    }

    return { storm, items, maxHours, todayItems };
  }, [state.data]);

  const focusedItem = useMemo(
    () => computed?.items.find((i) => i.eval.depot.id === focusedDepotId) ?? null,
    [computed, focusedDepotId],
  );

  const roleOptions = useMemo(
    () => personas.map((p) => ({ value: p.sub, label: p.isAdmin ? 'Manager' : 'Supervisor', name: p.name })),
    [],
  );

  useHotkeys({
    'shift+?': () => setHelpOpen((o) => !o),
    escape: () => setFocusedDepotId(null),
    '[': () => setStormHour((h) => Math.max(0, h - 1)),
    ']': () => setStormHour((h) => Math.min(computed?.maxHours ?? 18, h + 1)),
  });

  const legendItems = useMemo(
    () => legendForSaltLens(lens, colors.accent[9], colors.ok, colors.warn, colors.bad, colors.muted),
    [lens, colors],
  );

  const stageElement = (
    <DataState state={state} isEmpty={(d) => d.depots.length === 0}>
      {() =>
        computed ? (
          <div className="relative h-full w-full md:w-[calc(100%-var(--side-w,0px))]">
            <HourglassWorkbenchSvg
              items={computed.items}
              lens={lens}
              stormHour={stormHour}
              focusedDepotId={focusedDepotId}
              onSelectDepot={setFocusedDepotId}
            />

            {/* Floating storm hour scrubber */}
            <div className="pointer-events-auto absolute top-14 left-3 right-3 z-10 flex flex-wrap items-center gap-2 md:top-[96px] md:left-4 md:right-auto">
              <FloatingPanel padding="sm" className="flex items-center gap-2.5">
                <CloudSnow className="h-3.5 w-3.5 text-accent-11" />
                <label htmlFor="storm-hour-scrubber" className="font-mono text-xs font-medium text-fg">
                  Storm H{stormHour} / {computed.maxHours}
                </label>
                <input
                  id="storm-hour-scrubber"
                  data-testid="storm-scrubber"
                  type="range"
                  min={0}
                  max={computed.maxHours}
                  step={1}
                  value={stormHour}
                  onChange={(e) => setStormHour(Number(e.target.value))}
                  aria-label="Scrub storm hour"
                  className="w-28 accent-[var(--accent-9)]"
                />
                <span className="font-mono text-xs text-muted">
                  {computed.storm.pavementTempC} °C · {computed.items[0]?.eval.rate.effectiveKgPerLaneKm ?? 0} kg/lane-km
                </span>
              </FloatingPanel>
            </div>

            {/* Focused depot inspector */}
            {focusedItem && (
              <FloatingPanel
                padding="md"
                title={focusedItem.eval.depot.name}
                actions={
                  <Button size="sm" variant="ghost" onClick={() => setFocusedDepotId(null)}>
                    Close
                  </Button>
                }
                className="pointer-events-auto absolute bottom-20 left-4 z-20 w-[min(340px,calc(100%-2rem))]"
              >
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      tone={
                        focusedItem.eval.modelLevel === 'mutual-aid'
                          ? 'bad'
                          : focusedItem.eval.modelLevel === 'call-in'
                            ? 'warn'
                            : 'ok'
                      }
                    >
                      Model: {formatLevelLabel(focusedItem.eval.modelLevel)}
                    </Badge>
                    <span className="font-mono text-xs text-muted">
                      {focusedItem.eval.activeBurnTonnesPerHour.toFixed(2)} t/h
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                    <div>
                      <div className="text-muted">Stock H{stormHour}</div>
                      <div className="text-sm font-semibold text-fg">
                        {focusedItem.eval.timeline[Math.min(stormHour, focusedItem.eval.timeline.length - 1)].stockTonnes.toFixed(0)} t
                      </div>
                    </div>
                    <div>
                      <div className="text-muted">Runout</div>
                      <div className="text-sm font-semibold text-fg">
                        {focusedItem.eval.runoutHour !== null ? `Hour ${focusedItem.eval.runoutHour}` : 'None'}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted">Trucks</div>
                      <div className="text-sm font-semibold text-fg">
                        {focusedItem.eval.depot.trucks}/{focusedItem.eval.trucksNeeded}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <Link to="/callouts" className="text-xs font-medium text-accent-11 hover:underline">
                      Callout Board →
                    </Link>
                    {focusedItem.eval.shortfallTonnes > 0 && (
                      <Link to="/mutual-aid" className="text-xs font-medium text-accent-11 hover:underline">
                        Draft Mutual-Aid Note →
                      </Link>
                    )}
                  </div>
                </div>
              </FloatingPanel>
            )}
          </div>
        ) : null
      }
    </DataState>
  );

  return (
    <>
      <StagePage
        label="Saltglass hourglass workbench"
        view={view}
        title="The Hourglass Row"
        meta={
          computed
            ? `${computed.items.length} depots · ${computed.storm.name} (${computed.storm.pavementTempC} °C)`
            : 'Loading salt barn…'
        }
        breadcrumb={
          focusedItem
            ? [{ label: 'Workbench', onClick: () => setFocusedDepotId(null) }, { label: focusedItem.eval.depot.name }]
            : [{ label: 'Workbench' }]
        }
        topRight={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              icon={<HelpCircle className="h-4 w-4" />}
              aria-label="Keyboard shortcuts"
              onClick={() => setHelpOpen(true)}
            />
            <ViewToggle
              value={view}
              onChange={setView}
              stageLabel="Workbench"
              listLabel="List"
              glass={view === 'stage'}
            />
          </div>
        }
        lenses={<LensBar lenses={SALT_LENSES} value={lens} onChange={setLens} />}
        legend={<Legend title="Hourglass key" items={legendItems} collapsible defaultOpen={false} />}
        bottomRight={
          <ViewAsSwitch
            options={roleOptions}
            value={me?.sub ?? personas[0].sub}
            onChange={(sub) => switchPersona?.(sub)}
          />
        }
        side={
          <TodayPanel
            bare
            title="Today"
            date={computed?.storm.name ?? 'Storm watch'}
            items={computed?.todayItems ?? []}
            activeId={focusedDepotId ?? undefined}
            onSelect={(item) => item.onClick?.()}
          />
        }
        sideCount={computed?.todayItems.length ?? 0}
        stage={stageElement}
        list={
          computed ? (
            <WorkbenchList
              items={computed.items}
              stormHour={stormHour}
              onSelectDepot={(id) => {
                setFocusedDepotId(id);
                setView('stage');
              }}
            />
          ) : null
        }
      />

      <Dialog open={helpOpen} onClose={() => setHelpOpen(false)} title="Keyboard shortcuts">
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span>Switch lenses</span>
            <span className="flex gap-1">
              <Kbd>1</Kbd>–<Kbd>5</Kbd>
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Toggle Workbench / List view</span>
            <Kbd>L</Kbd>
          </div>
          <div className="flex items-center justify-between">
            <span>Cycle View-as persona</span>
            <Kbd>V</Kbd>
          </div>
          <div className="flex items-center justify-between">
            <span>Step storm hour scrubber</span>
            <span className="flex gap-1">
              <Kbd>[</Kbd> <Kbd>]</Kbd>
            </span>
          </div>
        </div>
      </Dialog>
    </>
  );
}
