import { useCallback, useMemo, useState } from 'react';
import { PackagePlus, Truck } from 'lucide-react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Card,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Toast,
  Tr,
} from '@x10/shared/ui';

import { addSaltDelivery, loadSnapshot, updateDeliveryStatus, updateDepotStock } from '../domain/store';
import type { DeliveryStatus, Schema } from '../model';

export function BarnPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadSnapshot(store), [store]);
  const state = useAsync(load, [load]);

  const depots = state.data?.depots ?? [];
  const deliveries = state.data?.deliveries ?? [];
  const storm = state.data?.storms[0] ?? null;

  const [editDepotId, setEditDepotId] = useState('');
  const [stockTonnes, setStockTonnes] = useState('120');
  const [brineLitres, setBrineLitres] = useState('15000');
  const [trucks, setTrucks] = useState('6');
  const [stockErr, setStockErr] = useState<string | null>(null);
  const [savingStock, setSavingStock] = useState(false);

  const [delDepotId, setDelDepotId] = useState('');
  const [delTonnes, setDelTonnes] = useState('35');
  const [delStatus, setDelStatus] = useState<DeliveryStatus>('in-transit');
  const [delHoursAfterStart, setDelHoursAfterStart] = useState('6');
  const [delErr, setDelErr] = useState<string | null>(null);
  const [savingDel, setSavingDel] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const effectiveDepotId = editDepotId || depots[0]?.id || '';
  const effectiveDelDepotId = delDepotId || depots[0]?.id || '';

  const depotNameMap = useMemo(() => new Map(depots.map((d) => [d.id, d.name])), [depots]);
  const totalStock = depots.reduce((s, d) => s + d.stockTonnes, 0);
  const totalCap = depots.reduce((s, d) => s + d.capacityTonnes, 0);
  const inTransitTotal = deliveries.filter((d) => d.status === 'in-transit').reduce((s, d) => s + d.tonnes, 0);

  const handleStockUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me || !effectiveDepotId) return;
    setStockErr(null);
    setSavingStock(true);
    try {
      await updateDepotStock(store, me, effectiveDepotId, {
        stockTonnes: Number(stockTonnes),
        brineLitres: Number(brineLitres),
        trucks: Number(trucks),
      });
      await state.reload();
      setToast('Depot inventory updated.');
    } catch (err) {
      setStockErr(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSavingStock(false);
    }
  };

  const handleAddDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me || !effectiveDelDepotId) return;
    setDelErr(null);
    setSavingDel(true);
    try {
      const baseMs = storm ? new Date(storm.startsAt).getTime() : Date.now();
      const expectedAt = new Date(baseMs + Number(delHoursAfterStart) * 3_600_000).toISOString();
      await addSaltDelivery(store, me, {
        depotId: effectiveDelDepotId,
        expectedAt,
        tonnes: Number(delTonnes),
        status: delStatus,
      });
      await state.reload();
      setToast('Salt delivery scheduled.');
    } catch (err) {
      setDelErr(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSavingDel(false);
    }
  };

  const handleMarkStatus = async (id: string, nextStatus: DeliveryStatus) => {
    if (!me) return;
    await updateDeliveryStatus(store, me, id, nextStatus);
    await state.reload();
    setToast(`Delivery marked ${nextStatus}.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Barn" subtitle="Manage salt barn inventory, brine tanks, plow fleet, and incoming salt deliveries." />

      <DataState state={state} isEmpty={(d) => d.depots.length === 0}>
        {() => (
          <>
            <StatStrip>
              <Stat label="Estate salt stock" value={`${totalStock.toFixed(0)} / ${totalCap.toFixed(0)} t`} />
              <Stat label="In-transit salt" value={`${inTransitTotal.toFixed(0)} t`} tone="brand" />
              <Stat label="Depots" value={depots.length} />
              <Stat label="Total plow trucks" value={depots.reduce((s, d) => s + d.trucks, 0)} />
            </StatStrip>

            <div className="grid gap-6 lg:grid-cols-2">
              <Section title="Update depot stock & fleet">
                <Card>
                  <form onSubmit={handleStockUpdate} className="space-y-4">
                    <Field label="Depot" htmlFor="barn-depot">
                      <Select
                        id="barn-depot"
                        value={effectiveDepotId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setEditDepotId(id);
                          const d = depots.find((x) => x.id === id);
                          if (d) {
                            setStockTonnes(String(d.stockTonnes));
                            setBrineLitres(String(d.brineLitres));
                            setTrucks(String(d.trucks));
                          }
                        }}
                      >
                        {depots.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.stockTonnes} / {d.capacityTonnes} t)
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <div className="grid grid-cols-3 gap-3">
                      <Field label="Stock (t)" htmlFor="barn-stock">
                        <Input id="barn-stock" type="number" step="1" value={stockTonnes} onChange={(e) => setStockTonnes(e.target.value)} />
                      </Field>
                      <Field label="Brine (L)" htmlFor="barn-brine">
                        <Input id="barn-brine" type="number" step="500" value={brineLitres} onChange={(e) => setBrineLitres(e.target.value)} />
                      </Field>
                      <Field label="Trucks" htmlFor="barn-trucks">
                        <Input id="barn-trucks" type="number" step="1" value={trucks} onChange={(e) => setTrucks(e.target.value)} />
                      </Field>
                    </div>
                    <InlineError error={stockErr} />
                    <div className="flex justify-end">
                      <Button type="submit" variant="primary" icon={<Truck className="h-4 w-4" />} busy={savingStock}>
                        Save depot
                      </Button>
                    </div>
                  </form>
                </Card>
              </Section>

              <Section title="Schedule salt delivery">
                <Card>
                  <form onSubmit={handleAddDelivery} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Depot" htmlFor="del-depot">
                        <Select id="del-depot" value={effectiveDelDepotId} onChange={(e) => setDelDepotId(e.target.value)}>
                          {depots.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Status" htmlFor="del-status">
                        <Select id="del-status" value={delStatus} onChange={(e) => setDelStatus(e.target.value as DeliveryStatus)}>
                          <option value="in-transit">in-transit (counted)</option>
                          <option value="ordered">ordered (dotted, uncounted)</option>
                          <option value="received">received</option>
                        </Select>
                      </Field>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Tonnes" htmlFor="del-tonnes">
                        <Input id="del-tonnes" type="number" step="1" min={1} value={delTonnes} onChange={(e) => setDelTonnes(e.target.value)} />
                      </Field>
                      <Field label="Storm hour ETA (e.g. 6)" htmlFor="del-hour">
                        <Input id="del-hour" type="number" step="1" value={delHoursAfterStart} onChange={(e) => setDelHoursAfterStart(e.target.value)} />
                      </Field>
                    </div>
                    <InlineError error={delErr} />
                    <div className="flex justify-end">
                      <Button type="submit" variant="primary" icon={<PackagePlus className="h-4 w-4" />} busy={savingDel}>
                        Add delivery
                      </Button>
                    </div>
                  </form>
                </Card>
              </Section>
            </div>

            <Section title="Deliveries">
              <TableWrap label="Salt deliveries">
                <Table density="compact">
                  <thead>
                    <tr>
                      <Th>Depot</Th>
                      <Th>Expected (UTC)</Th>
                      <Th numeric>Tonnes</Th>
                      <Th>Status</Th>
                      <Th />
                    </tr>
                  </thead>
                  <tbody>
                    {deliveries.map((del) => (
                      <Tr key={del.id}>
                        <Td className="font-medium text-fg">{depotNameMap.get(del.depotId) ?? del.depotId}</Td>
                        <Td className="font-mono text-xs">{del.expectedAt.slice(0, 16).replace('T', ' ')}</Td>
                        <Td numeric>{del.tonnes} t</Td>
                        <Td>
                          <Badge tone={del.status === 'in-transit' ? 'brand' : del.status === 'received' ? 'ok' : 'neutral'}>
                            {del.status}
                          </Badge>
                        </Td>
                        <Td numeric>
                          {del.status === 'ordered' && (
                            <Button size="sm" variant="secondary" onClick={() => handleMarkStatus(del.id, 'in-transit')}>
                              Mark in-transit
                            </Button>
                          )}
                          {del.status === 'in-transit' && (
                            <Button size="sm" variant="ghost" onClick={() => handleMarkStatus(del.id, 'received')}>
                              Mark received
                            </Button>
                          )}
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </Section>
          </>
        )}
      </DataState>

      {toast && <Toast message={toast} tone="ok" onDone={() => setToast(null)} />}
    </div>
  );
}
