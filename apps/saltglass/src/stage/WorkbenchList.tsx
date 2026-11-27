import { Badge, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import { formatLevelLabel, type DepotWorkbenchItem } from './types';

interface Props {
  items: DepotWorkbenchItem[];
  stormHour: number;
  onSelectDepot: (depotId: string) => void;
}

export function WorkbenchList({ items, stormHour, onSelectDepot }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="m-0 text-base font-semibold text-fg">Depot Readiness Table (Hour {stormHour})</h2>
        <span className="font-mono text-xs text-muted">Hourglass neck width maps directly to burn t/h</span>
      </div>
      <TableWrap label="Depot salt stock, burn rate, runout hour, and callout level">
        <Table>
          <thead>
            <tr>
              <Th>Depot</Th>
              <Th numeric>Stock (H{stormHour})</Th>
              <Th numeric>Capacity</Th>
              <Th numeric>Burn t/h</Th>
              <Th numeric>Runout</Th>
              <Th numeric>Trucks</Th>
              <Th numeric>Reorder</Th>
              <Th>Model level</Th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const ev = item.eval;
              const pt = ev.timeline[Math.min(stormHour, ev.timeline.length - 1)];
              const tone = ev.modelLevel === 'mutual-aid' ? 'bad' : ev.modelLevel === 'call-in' ? 'warn' : 'ok';
              return (
                <Tr
                  key={ev.depot.id}
                  onClick={() => onSelectDepot(ev.depot.id)}
                  data-testid={`list-depot-${ev.depot.id}`}
                  data-burn-tph={ev.activeBurnTonnesPerHour.toFixed(2)}
                >
                  <Td className="font-medium text-fg">{ev.depot.name}</Td>
                  <Td numeric>{pt.stockTonnes.toFixed(1)} t</Td>
                  <Td numeric muted>{ev.depot.capacityTonnes.toFixed(0)} t</Td>
                  <Td numeric data-testid={`list-burn-${ev.depot.id}`}>
                    {ev.activeBurnTonnesPerHour.toFixed(2)}
                  </Td>
                  <Td numeric>{ev.runoutHour !== null ? `Hour ${ev.runoutHour}` : '—'}</Td>
                  <Td numeric>{`${ev.depot.trucks}/${ev.trucksNeeded}`}</Td>
                  <Td numeric>{ev.reorderTonnes > 0 ? `${ev.reorderTonnes.toFixed(0)} t` : '—'}</Td>
                  <Td>
                    <Badge tone={tone}>{formatLevelLabel(ev.modelLevel)}</Badge>
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      </TableWrap>
    </div>
  );
}
