import { useThemeColors } from '@x10/shared/ui';

import { formatLevelLabel, type DepotWorkbenchItem, type SaltLensId } from './types';

interface Props {
  items: DepotWorkbenchItem[];
  lens: SaltLensId;
  stormHour: number;
  focusedDepotId: string | null;
  onSelectDepot: (depotId: string | null) => void;
}

function metricReadout(item: DepotWorkbenchItem, lens: SaltLensId, stormHour: number): string {
  const ev = item.eval;
  const pt = ev.timeline[Math.min(stormHour, ev.timeline.length - 1)];
  switch (lens) {
    case 'days-of-cover':
      return `${Math.max(0, pt.stockTonnes).toFixed(0)}t · ${ev.daysOfCover.toFixed(1)}d`;
    case 'runout-hour':
      return ev.runoutHour !== null ? `Out @ H${ev.runoutHour}` : 'Clears storm';
    case 'truck-readiness':
      return `${ev.depot.trucks}/${ev.trucksNeeded} trucks`;
    case 'brine':
      return `${(ev.depot.brineLitres / 1000).toFixed(1)}k L brine`;
    case 'priority-coverage':
      return `${ev.priority1LaneKm}/${ev.totalLaneKm} km P1`;
  }
}

/**
 * Centrepiece: a row of six tall frosted-glass hourglasses with brass caps on a cold-barn workbench.
 * Neck width encodes active burn t/h; upper chamber = stock/capacity; lower chamber = salt spread.
 */
export function HourglassWorkbenchSvg({ items, lens, stormHour, focusedDepotId, onSelectDepot }: Props) {
  const colors = useThemeColors();
  const dark = colors.dark;

  const W = 1040;
  const H = 560;
  const benchY = 446;
  const slotW = (W - 72) / Math.max(1, items.length);
  const startX = 36;

  const wallTop = dark ? '#0F1722' : '#E9EFF2';
  const wallBot = dark ? '#162230' : '#DCE5EA';
  const benchTop = dark ? '#2A231D' : '#C9B79C';
  const benchFront = dark ? '#1C1713' : '#A99272';
  const glassStroke = dark ? 'rgba(203, 224, 232, 0.45)' : 'rgba(51, 78, 92, 0.42)';
  const glassFill = dark ? 'rgba(186, 220, 230, 0.08)' : 'rgba(255, 255, 255, 0.48)';
  const saltUpper = dark ? '#DCECE8' : '#F8FAFB';
  const saltLower = dark ? '#B8D4CC' : '#E2ECE9';
  const etchInk = dark ? 'rgba(203, 224, 232, 0.55)' : 'rgba(30, 50, 62, 0.55)';
  const brassText = dark ? '#FFFBEB' : '#1F1607';

  return (
    <div className="flex h-full w-full items-center justify-center select-none" data-testid="stage-svg">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-full w-full max-w-[1200px]"
        role="img"
        aria-label="Row of frosted glass hourglasses on a cold barn workbench showing salt stock, burn rate, and runout hours"
      >
        <defs>
          <linearGradient id="barnWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={wallTop} />
            <stop offset="100%" stopColor={wallBot} />
          </linearGradient>
          <linearGradient id="brassCap" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={dark ? '#6E5629' : '#B58D45'} />
            <stop offset="50%" stopColor={dark ? '#D2B46E' : '#E8D298'} />
            <stop offset="100%" stopColor={dark ? '#6E5629' : '#B58D45'} />
          </linearGradient>
          <linearGradient id="glassShine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
            <stop offset="28%" stopColor="rgba(255,255,255,0.03)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.12)" />
          </linearGradient>
        </defs>

        {/* Cold barn backdrop & frosted window panes */}
        <rect x={0} y={0} width={W} height={H} fill="url(#barnWall)" />
        {[120, 420, 720].map((wx) => (
          <g key={wx} opacity={dark ? 0.16 : 0.45}>
            <rect x={wx} y={40} width={180} height={140} rx={6} fill={dark ? '#2B4257' : '#FFFFFF'} stroke={glassStroke} />
            <line x1={wx + 90} y1={40} x2={wx + 90} y2={180} stroke={glassStroke} />
            <line x1={wx} y1={110} x2={wx + 180} y2={110} stroke={glassStroke} />
          </g>
        ))}

        {/* Timber workbench surface */}
        <polygon points={`18,${benchY} ${W - 18},${benchY} ${W},${benchY + 34} 0,${benchY + 34}`} fill={benchTop} />
        <rect x={0} y={benchY + 34} width={W} height={H - (benchY + 34)} fill={benchFront} />
        <line x1={18} y1={benchY} x2={W - 18} y2={benchY} stroke={dark ? 'rgba(255,255,255,0.12)' : 'rgba(60,40,20,0.2)'} />

        {/* Six hourglasses */}
        {items.map((item, idx) => {
          const ev = item.eval;
          const cx = startX + slotW * idx + slotW / 2;
          const isFocused = ev.depot.id === focusedDepotId;

          const topCapY = 148;
          const botCapY = benchY - 12;
          const midY = (topCapY + botCapY) / 2;
          const bulbHalfW = 48;
          const neckHalfW = ev.neckWidthPx / 2;
          const chamberH = midY - topCapY - 12;

          const pt = ev.timeline[Math.min(stormHour, ev.timeline.length - 1)];
          const upperRatio = Math.max(0, Math.min(1, pt.stockTonnes / Math.max(1, ev.depot.capacityTonnes)));
          const lowerRatio = Math.max(0, Math.min(1, pt.cumulativeBurn / Math.max(1, ev.depot.capacityTonnes)));

          const upperSaltH = upperRatio * (chamberH - 8);
          const upperSaltTopY = midY - 6 - upperSaltH;
          const lowerSaltH = lowerRatio * (chamberH - 8);
          const lowerSaltTopY = botCapY - 8 - lowerSaltH;

          const isPouring = stormHour > 0 && stormHour <= ev.stormDurationHours && pt.stockTonnes > 0 && ev.activeBurnTonnesPerHour > 0;
          const statusColor =
            ev.modelLevel === 'mutual-aid'
              ? colors.bad
              : ev.modelLevel === 'call-in'
                ? colors.warn
                : colors.accent[9];

          // Hourglass outline path
          const glassPath = [
            `M ${cx - bulbHalfW} ${topCapY + 10}`,
            `C ${cx - bulbHalfW} ${midY - 38}, ${cx - neckHalfW} ${midY - 18}, ${cx - neckHalfW} ${midY}`,
            `C ${cx - neckHalfW} ${midY + 18}, ${cx - bulbHalfW} ${midY + 38}, ${cx - bulbHalfW} ${botCapY - 10}`,
            `L ${cx + bulbHalfW} ${botCapY - 10}`,
            `C ${cx + bulbHalfW} ${midY + 38}, ${cx + neckHalfW} ${midY + 18}, ${cx + neckHalfW} ${midY}`,
            `C ${cx + neckHalfW} ${midY - 18}, ${cx + bulbHalfW} ${midY - 38}, ${cx + bulbHalfW} ${topCapY + 10}`,
            'Z',
          ].join(' ');

          const clipId = `hg-clip-${ev.depot.id}`;
          const startMs = new Date(ev.storm.startsAt).getTime();

          const inTransitSacks = item.deliveries.filter((d) => d.status === 'in-transit');
          const orderedSacks = item.deliveries.filter((d) => d.status === 'ordered');

          // Runout etched line Y position in upper chamber
          const runoutY =
            ev.runoutHour !== null
              ? topCapY + 14 + (1 - Math.min(1, ev.runoutHour / Math.max(1, ev.timelineHours))) * (chamberH - 12)
              : null;

          return (
            <g
              key={ev.depot.id}
              role="button"
              tabIndex={0}
              aria-label={`${ev.depot.name}, burn ${ev.activeBurnTonnesPerHour.toFixed(2)} tonnes per hour, ${formatLevelLabel(ev.modelLevel)}`}
              data-depot-id={ev.depot.id}
              data-neck-width={ev.neckWidthPx}
              data-burn-tph={ev.activeBurnTonnesPerHour.toFixed(2)}
              className="cursor-pointer outline-none"
              onClick={() => onSelectDepot(ev.depot.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectDepot(ev.depot.id);
                }
              }}
            >
              <defs>
                <clipPath id={clipId}>
                  <path d={glassPath} />
                </clipPath>
              </defs>

              {/* Focus halo */}
              {isFocused && (
                <rect
                  x={cx - bulbHalfW - 14}
                  y={topCapY - 10}
                  width={(bulbHalfW + 14) * 2}
                  height={botCapY - topCapY + 26}
                  rx={14}
                  fill="none"
                  stroke={colors.accent[9]}
                  strokeWidth={2.5}
                />
              )}

              {/* Hovering in-transit salt sacks above top brass cap */}
              {inTransitSacks.map((del, sIdx) => {
                const delHour = Math.max(0, Math.round((new Date(del.expectedAt).getTime() - startMs) / 3_600_000));
                const arrived = stormHour >= delHour;
                const sx = cx - 22 + sIdx * 24;
                const sy = arrived ? topCapY - 12 : topCapY - 38;
                return (
                  <g key={del.id} opacity={arrived ? 0.45 : 0.95}>
                    <rect x={sx - 18} y={sy - 14} width={36} height={22} rx={6} fill={colors.accent[9]} />
                    <text x={sx} y={sy + 1} textAnchor="middle" fill="#FFFFFF" fontSize={9.5} fontWeight={700} fontFamily="ui-monospace, monospace">
                      +{del.tonnes}t
                    </text>
                    <text x={sx} y={sy - 18} textAnchor="middle" fill={etchInk} fontSize={9} fontFamily="ui-monospace, monospace">
                      H{delHour}
                    </text>
                  </g>
                );
              })}

              {/* Dotted ordered sacks (not counted in stock) */}
              {orderedSacks.map((del, sIdx) => {
                const delHour = Math.max(0, Math.round((new Date(del.expectedAt).getTime() - startMs) / 3_600_000));
                const sx = cx + 26 + sIdx * 20;
                const sy = topCapY - 38;
                return (
                  <g key={del.id}>
                    <rect
                      x={sx - 18}
                      y={sy - 14}
                      width={36}
                      height={22}
                      rx={6}
                      fill="none"
                      stroke={etchInk}
                      strokeWidth={1.2}
                      strokeDasharray="3 2"
                    />
                    <text x={sx} y={sy + 1} textAnchor="middle" fill={etchInk} fontSize={9} fontFamily="ui-monospace, monospace">
                      {del.tonnes}t?
                    </text>
                    <text x={sx} y={sy - 18} textAnchor="middle" fill={etchInk} fontSize={8.5} fontFamily="ui-monospace, monospace">
                      ord H{delHour}
                    </text>
                  </g>
                );
              })}

              {/* Side brass tie rods */}
              <line x1={cx - bulbHalfW - 4} y1={topCapY + 8} x2={cx - bulbHalfW - 4} y2={botCapY - 8} stroke="url(#brassCap)" strokeWidth={2.5} />
              <line x1={cx + bulbHalfW + 4} y1={topCapY + 8} x2={cx + bulbHalfW + 4} y2={botCapY - 8} stroke="url(#brassCap)" strokeWidth={2.5} />

              {/* Frosted glass body */}
              <path d={glassPath} fill={glassFill} stroke={glassStroke} strokeWidth={1.6} />

              {/* Clipped salt contents */}
              <g clipPath={`url(#${clipId})`}>
                {/* Upper chamber salt */}
                {upperSaltH > 0 && (
                  <rect
                    x={cx - bulbHalfW}
                    y={upperSaltTopY}
                    width={bulbHalfW * 2}
                    height={midY - upperSaltTopY}
                    fill={saltUpper}
                  />
                )}
                {/* Lower chamber spread salt mound */}
                {lowerSaltH > 0 && (
                  <path
                    d={`M ${cx - bulbHalfW} ${botCapY} L ${cx - bulbHalfW} ${lowerSaltTopY + 10} Q ${cx} ${lowerSaltTopY - 8} ${cx + bulbHalfW} ${lowerSaltTopY + 10} L ${cx + bulbHalfW} ${botCapY} Z`}
                    fill={saltLower}
                  />
                )}
                {/* Falling salt stream through the neck */}
                {isPouring && (
                  <rect
                    x={cx - Math.max(1.5, neckHalfW * 0.22)}
                    y={midY - 2}
                    width={Math.max(3, neckHalfW * 0.44)}
                    height={botCapY - midY - 6}
                    fill={saltUpper}
                    opacity={0.75}
                  />
                )}
              </g>

              {/* Frosted glass specular highlight */}
              <path d={glassPath} fill="url(#glassShine)" pointerEvents="none" />

              {/* Etched storm hour ticks on glass */}
              {[0.25, 0.5, 0.75].map((frac, tIdx) => {
                const ty = topCapY + 18 + frac * (chamberH - 20);
                return (
                  <line
                    key={tIdx}
                    x1={cx - bulbHalfW + 8}
                    y1={ty}
                    x2={cx - bulbHalfW + 17}
                    y2={ty}
                    stroke={etchInk}
                    strokeWidth={1}
                  />
                );
              })}

              {/* Runout etched marker */}
              {runoutY !== null && (
                <g>
                  <line
                    x1={cx - bulbHalfW + 4}
                    y1={runoutY}
                    x2={cx + bulbHalfW - 4}
                    y2={runoutY}
                    stroke={colors.bad}
                    strokeWidth={1.6}
                    strokeDasharray="4 2"
                  />
                  <rect x={cx + bulbHalfW - 30} y={runoutY - 9} width={28} height={15} rx={3} fill={colors.bad} />
                  <text x={cx + bulbHalfW - 16} y={runoutY + 2} textAnchor="middle" fill="#FFFFFF" fontSize={9} fontWeight={700} fontFamily="ui-monospace, monospace">
                    H{ev.runoutHour}
                  </text>
                </g>
              )}

              {/* Brine lens side gauge */}
              {lens === 'brine' && (
                <g>
                  <rect x={cx + bulbHalfW + 9} y={midY - 40} width={7} height={80} rx={3} fill={dark ? '#1E293B' : '#CBD5E1'} />
                  <rect
                    x={cx + bulbHalfW + 9}
                    y={midY + 40 - Math.min(80, (ev.depot.brineLitres / 25000) * 80)}
                    width={7}
                    height={Math.min(80, (ev.depot.brineLitres / 25000) * 80)}
                    rx={3}
                    fill={colors.accent[9]}
                  />
                </g>
              )}

              {/* Top & bottom turned brass caps */}
              <rect x={cx - bulbHalfW - 8} y={topCapY} width={(bulbHalfW + 8) * 2} height={12} rx={3} fill="url(#brassCap)" />
              <rect x={cx - bulbHalfW - 8} y={botCapY - 12} width={(bulbHalfW + 8) * 2} height={14} rx={3} fill="url(#brassCap)" />

              {/* Neck burn rate tag */}
              <text
                x={cx}
                y={midY + 3.5}
                textAnchor="middle"
                fill={dark ? '#F1F5F9' : '#0F172A'}
                fontSize={9.5}
                fontWeight={700}
                fontFamily="ui-monospace, monospace"
              >
                {ev.activeBurnTonnesPerHour.toFixed(1)}t/h
              </text>

              {/* Engraved brass nameplate on workbench front */}
              <rect x={cx - 66} y={benchY + 12} width={132} height={26} rx={4} fill="url(#brassCap)" />
              <text
                x={cx}
                y={benchY + 28.5}
                textAnchor="middle"
                fill={brassText}
                fontSize={11}
                fontWeight={600}
                fontFamily="system-ui, -apple-system, sans-serif"
              >
                {ev.depot.name.length > 18 ? `${ev.depot.name.slice(0, 16)}…` : ev.depot.name}
              </text>

              {/* Status dot + active lens readout on workbench face */}
              <circle cx={cx - 46} cy={benchY + 54} r={3.8} fill={statusColor} />
              <text
                x={cx - 38}
                y={benchY + 57.5}
                textAnchor="start"
                fill={dark ? '#E2E8F0' : '#1E293B'}
                fontSize={10.5}
                fontWeight={600}
                fontFamily="ui-monospace, monospace"
              >
                {metricReadout(item, lens, stormHour)}
              </text>
              <text
                x={cx}
                y={benchY + 74}
                textAnchor="middle"
                fill={dark ? 'rgba(226,232,240,0.68)' : 'rgba(30,41,59,0.72)'}
                fontSize={9.5}
                fontFamily="ui-monospace, monospace"
              >
                {formatLevelLabel(ev.modelLevel).toUpperCase()}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
