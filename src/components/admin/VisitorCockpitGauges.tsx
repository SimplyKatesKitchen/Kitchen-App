import React from 'react';
import type { GaugeTone } from './AdminTelemetryKit';

const DIAL_PALETTE: Record<
  GaugeTone,
  {
    arc: string;
    glow: string;
    needle: string;
    valueText: string;
    ledOn: string;
    barGrad: string;
  }
> = {
  berry: {
    arc: '#F26B9A',
    glow: 'rgba(242, 107, 154, 0.35)',
    needle: '#FAD0DE',
    valueText: 'text-[#F6B3C7]',
    ledOn: 'bg-[#F26B9A]',
    barGrad: 'from-[#C91852] to-[#F692B3]',
  },
  sage: {
    arc: '#B3D67B',
    glow: 'rgba(179, 214, 123, 0.32)',
    needle: '#E0F2C2',
    valueText: 'text-[#C5DF9B]',
    ledOn: 'bg-[#B3D67B]',
    barGrad: 'from-[#4E632B] to-[#B3D67B]',
  },
  rose: {
    arc: '#F79BBA',
    glow: 'rgba(247, 155, 186, 0.32)',
    needle: '#FCE4EC',
    valueText: 'text-[#FAD0DE]',
    ledOn: 'bg-[#F79BBA]',
    barGrad: 'from-[#A51141] to-[#FAD0DE]',
  },
  charcoal: {
    arc: '#EBC8D3',
    glow: 'rgba(235, 200, 211, 0.25)',
    needle: '#FAF5F3',
    valueText: 'text-[#FAF5F3]',
    ledOn: 'bg-[#EBC8D3]',
    barGrad: 'from-[#8C7A80] to-[#EBC8D3]',
  },
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

interface CockpitArcDialProps {
  label: string;
  valueText: string;
  ratio: number; // 0..1
  sublabel?: string;
  unit?: string;
  tone?: GaugeTone;
  minLabel?: string;
  maxLabel?: string;
}

/**
 * 240-degree aviation-style precision cockpit dial gauge with graduated ticks,
 * needle pointer, and crisp monospace LCD readout.
 */
export const CockpitArcDial: React.FC<CockpitArcDialProps> = ({
  label,
  valueText,
  ratio,
  sublabel,
  unit,
  tone = 'berry',
  minLabel = '0',
  maxLabel = '100',
}) => {
  const clamped = Number.isFinite(ratio) ? Math.max(0, Math.min(1, ratio)) : 0;
  const startAngle = -120;
  const endAngle = 120;
  const sweep = endAngle - startAngle;
  const activeAngle = startAngle + clamped * sweep;
  const palette = DIAL_PALETTE[tone];

  const cx = 80;
  const cy = 78;
  const trackR = 54;
  const tickOuterR = 66;
  const tickMajorInnerR = 60;
  const tickMinorInnerR = 62.5;
  const needleTip = polarToCartesian(cx, cy, 44, activeAngle);

  const ticks = Array.from({ length: 25 }, (_, i) => {
    const angle = startAngle + (i / 24) * sweep;
    const isMajor = i % 4 === 0;
    const outer = polarToCartesian(cx, cy, tickOuterR, angle);
    const inner = polarToCartesian(
      cx,
      cy,
      isMajor ? tickMajorInnerR : tickMinorInnerR,
      angle
    );
    const lit = angle <= activeAngle + 0.5 && clamped > 0;
    return { i, outer, inner, isMajor, lit };
  });

  return (
    <div className="cockpit-instrument rounded-2xl p-4 flex flex-col items-center text-center min-w-0">
      <div className="relative w-full max-w-[168px] aspect-[160/126]">
        <svg
          viewBox="0 0 160 126"
          className="w-full h-full overflow-visible"
          role="img"
          aria-label={`${label}: ${valueText}`}
        >
          {/* Graduated bezel ticks */}
          {ticks.map((t) => (
            <line
              key={t.i}
              x1={t.inner.x}
              y1={t.inner.y}
              x2={t.outer.x}
              y2={t.outer.y}
              stroke={
                t.lit
                  ? palette.arc
                  : t.isMajor
                  ? 'rgba(235, 200, 211, 0.34)'
                  : 'rgba(235, 200, 211, 0.14)'
              }
              strokeWidth={t.isMajor ? 1.8 : 1}
              strokeLinecap="round"
            />
          ))}

          {/* Base 240-degree track */}
          <path
            d={describeArc(cx, cy, trackR, startAngle, endAngle)}
            fill="none"
            stroke="rgba(255, 255, 255, 0.10)"
            strokeWidth="8"
            strokeLinecap="round"
          />

          {/* Active illuminated arc */}
          {clamped > 0.005 && (
            <path
              d={describeArc(
                cx,
                cy,
                trackR,
                startAngle,
                Math.max(startAngle + 1, activeAngle)
              )}
              fill="none"
              stroke={palette.arc}
              strokeWidth="8"
              strokeLinecap="round"
              style={{
                filter: `drop-shadow(0 0 6px ${palette.glow})`,
              }}
            />
          )}

          {/* Precision needle */}
          <line
            x1={cx}
            y1={cy}
            x2={needleTip.x}
            y2={needleTip.y}
            stroke={palette.needle}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle
            cx={cx}
            cy={cy}
            r="5"
            fill="#1B1718"
            stroke={palette.arc}
            strokeWidth="2"
          />

          {/* Min / Max scale legends */}
          <text
            x="24"
            y="114"
            textAnchor="middle"
            fill="rgba(214, 197, 203, 0.55)"
            fontSize="8.5"
            fontFamily="ui-monospace, monospace"
          >
            {minLabel}
          </text>
          <text
            x="136"
            y="114"
            textAnchor="middle"
            fill="rgba(214, 197, 203, 0.55)"
            fontSize="8.5"
            fontFamily="ui-monospace, monospace"
          >
            {maxLabel}
          </text>
        </svg>

        {/* Center digital LCD readout tucked below hub */}
        <div className="absolute inset-x-0 bottom-1 flex flex-col items-center pointer-events-none">
          <span
            className={`admin-digital-digits text-xl sm:text-2xl font-bold leading-none ${palette.valueText}`}
          >
            {valueText}
          </span>
          {unit && (
            <span className="text-[10px] text-[#AEA0A5] mt-0.5">{unit}</span>
          )}
        </div>
      </div>

      <p className="mt-2 text-xs font-semibold text-[#FAF5F3] leading-snug">
        {label}
      </p>
      {sublabel && (
        <p className="mt-0.5 text-[11px] text-[#B8A8AE] leading-snug">
          {sublabel}
        </p>
      )}
    </div>
  );
};

interface CockpitLedBarProps {
  label: string;
  value: number;
  max: number;
  displayValue: string;
  detail?: string;
  tone?: GaugeTone;
  segments?: number;
}

/**
 * 18-segment avionics LED meter bar for capacity, share, and progress tracking.
 */
export const CockpitLedBar: React.FC<CockpitLedBarProps> = ({
  label,
  value,
  max,
  displayValue,
  detail,
  tone = 'berry',
  segments = 18,
}) => {
  const safeMax = max > 0 ? max : 1;
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const litCount = value > 0 ? Math.max(1, Math.round(ratio * segments)) : 0;
  const palette = DIAL_PALETTE[tone];

  return (
    <div className="cockpit-instrument rounded-2xl px-3.5 py-3 space-y-2 min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#F5ECEF] truncate">
            {label}
          </p>
          {detail && (
            <p className="text-[11px] text-[#A8989E] truncate">{detail}</p>
          )}
        </div>
        <span
          className={`admin-digital-digits text-sm font-bold shrink-0 ${palette.valueText}`}
        >
          {displayValue}
        </span>
      </div>
      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
        aria-hidden="true"
      >
        {Array.from({ length: segments }).map((_, idx) => (
          <div
            key={idx}
            className={`h-2.5 rounded-[2px] transition-colors ${
              idx < litCount ? palette.ledOn : 'bg-white/[0.08]'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

interface CockpitReadoutCellProps {
  label: string;
  value: string | number;
  detail?: string;
  tone?: GaugeTone;
}

/**
 * Recessed digital LCD readout cell for individual numeric metrics.
 */
export const CockpitReadoutCell: React.FC<CockpitReadoutCellProps> = ({
  label,
  value,
  detail,
  tone = 'berry',
}) => {
  const palette = DIAL_PALETTE[tone];
  return (
    <div className="cockpit-instrument rounded-2xl px-3.5 py-3 min-w-0">
      <p className="text-[11px] font-medium text-[#C9B8BE] truncate">{label}</p>
      <p
        className={`mt-1.5 admin-digital-digits text-xl sm:text-2xl font-bold leading-none break-words ${palette.valueText}`}
      >
        {value}
      </p>
      {detail && (
        <p className="mt-1.5 text-[11px] text-[#9E8F94] truncate">{detail}</p>
      )}
    </div>
  );
};

interface CockpitHistogramProps {
  title: string;
  subtitle?: string;
  entries: Array<{ label: string; count: number }>;
  tone?: GaugeTone;
  emptyText?: string;
}

/**
 * Avionics vertical telemetry bar monitor (ideal for daily traffic velocity).
 */
export const CockpitHistogram: React.FC<CockpitHistogramProps> = ({
  title,
  subtitle,
  entries,
  tone = 'berry',
  emptyText = 'No daily sessions logged in this window yet.',
}) => {
  const maxVal = Math.max(...entries.map((e) => e.count), 1);
  const total = entries.reduce((sum, e) => sum + e.count, 0);
  const palette = DIAL_PALETTE[tone];

  return (
    <div className="cockpit-instrument rounded-2xl p-4 sm:p-5 space-y-3 min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-[#FAF5F3] truncate">
            {title}
          </h4>
          {subtitle && (
            <p className="text-[11px] text-[#A8989E] mt-0.5">{subtitle}</p>
          )}
        </div>
        <span
          className={`admin-digital-digits text-xs font-bold shrink-0 ${palette.valueText}`}
        >
          {total} total
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl bg-black/25 border border-white/[0.06] py-8 px-4 text-center text-xs text-[#9E8F94]">
          {emptyText}
        </div>
      ) : (
        <div className="relative rounded-xl bg-black/30 border border-white/[0.07] px-3 pt-6 pb-3">
          {/* Reference gridlines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-6 bottom-9 flex flex-col justify-between"
          >
            <div className="border-t border-dashed border-white/[0.08]" />
            <div className="border-t border-dashed border-white/[0.06]" />
            <div className="border-t border-white/[0.10]" />
          </div>

          <div className="relative grid grid-flow-col auto-cols-fr items-end gap-1.5 sm:gap-2 h-36">
            {entries.map((entry) => {
              const heightPct =
                entry.count > 0
                  ? Math.max(12, Math.round((entry.count / maxVal) * 100))
                  : 4;
              return (
                <div
                  key={entry.label}
                  className="h-full flex flex-col items-center justify-end gap-1 min-w-0"
                >
                  <span
                    className={`admin-digital-digits text-[10px] font-bold ${palette.valueText}`}
                  >
                    {entry.count}
                  </span>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full max-w-[34px] rounded-t-md bg-gradient-to-t ${palette.barGrad} transition-all duration-300`}
                      title={`${entry.label}: ${entry.count}`}
                    />
                  </div>
                  <span className="admin-digital-digits text-[10px] text-[#B8A8AE] truncate max-w-full">
                    {entry.label.length >= 10
                      ? entry.label.slice(5)
                      : entry.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

interface CockpitBreakdownBayProps {
  title: string;
  labels: string[];
  tone?: GaugeTone;
  emptyText?: string;
}

/**
 * High-contrast dark cockpit telemetry breakdown bay with share percentages
 * and illuminated horizontal gauge bars.
 */
export const CockpitBreakdownBay: React.FC<CockpitBreakdownBayProps> = ({
  title,
  labels,
  tone = 'berry',
  emptyText = 'No activity recorded in this window yet.',
}) => {
  const map = new Map<string, number>();
  for (const label of labels) {
    const key = (label || 'Unknown').trim() || 'Unknown';
    map.set(key, (map.get(key) || 0) + 1);
  }
  const sorted = [...map].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const topVal = sorted[0]?.[1] || 1;
  const palette = DIAL_PALETTE[tone];

  return (
    <div className="cockpit-instrument rounded-2xl p-4 space-y-3 min-w-0">
      <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-white/[0.08]">
        <h4 className="text-sm font-semibold text-[#FAF5F3] truncate">
          {title}
        </h4>
        <span
          className={`admin-digital-digits text-xs font-bold shrink-0 ${palette.valueText}`}
        >
          {labels.length}
        </span>
      </div>

      {sorted.length === 0 ? (
        <p className="text-xs text-[#9E8F94] py-2">{emptyText}</p>
      ) : (
        <div className="space-y-2.5">
          {sorted.map(([key, count]) => {
            const sharePct = Math.round((100 * count) / labels.length);
            const barPct = Math.max(6, Math.round((100 * count) / topVal));
            return (
              <div key={key} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span
                    className="truncate text-[#EFE4E8] font-medium"
                    title={key}
                  >
                    {key}
                  </span>
                  <span className="admin-digital-digits shrink-0 flex items-center gap-2">
                    <span className="text-[#9E8F94] text-[10px]">
                      {sharePct}%
                    </span>
                    <b className={palette.valueText}>{count}</b>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${palette.barGrad} transition-all duration-300`}
                    style={{ width: `${barPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface CockpitSectionProps {
  id: string;
  sectionNumber: string;
  title: string;
  subtitle: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Dedicated flight-deck instrument bay container with clean editorial numbering,
 * hairline divider, and dark precision chassis.
 */
export const CockpitSection: React.FC<CockpitSectionProps> = ({
  id,
  sectionNumber,
  title,
  subtitle,
  rightSlot,
  children,
}) => (
  <section
    id={id}
    className="cockpit-deck rounded-3xl p-5 sm:p-6 text-white space-y-5 scroll-mt-24 min-w-0"
  >
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#EBC8D3]/15">
      <div className="min-w-0">
        <p className="text-xs font-medium text-[#C5DF9B]">
          {sectionNumber}. {title}
        </p>
        <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white mt-0.5">
          {title}
        </h3>
        <p className="text-xs text-[#C9B8BE] mt-1 leading-relaxed max-w-2xl">
          {subtitle}
        </p>
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
    {children}
  </section>
);
