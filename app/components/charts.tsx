'use client';
import { useId, useState } from 'react';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { DAY, fmt, type Stats, type Point } from '@/lib/scoring';
import { useApp } from './context';
type XY = [number, number];
function lineParts(values: Point[], low: number, high: number, width: number, height: number) {
  const segments: XY[][] = [];
  values.forEach((v, i) => {
    if (v === null) return;
    if (!i || values[i - 1] === null) segments.push([]);
    segments.at(-1)!.push([(width * i) / (values.length - 1), (height * (high - v)) / (high - low)]);
  });
  return segments.map((points) => {
    let d = 'M' + points[0].join(' ');
    points.slice(1).forEach(([x, y], i) => {
      const [px, py] = points[i];
      const mid = (x + px) / 2;
      d += ' C' + [mid, py, mid, y, x, y].join(' ');
    });
    return { d, points };
  });
}
export function Delta({ delta }: { delta: Point }) {
  const Icon = !delta ? Minus : delta > 0 ? ArrowUp : ArrowDown;
  return (
    <b className={'delta ' + (!delta ? 'neutral' : delta > 0 ? 'up' : 'down')}>
      {delta === null ? (
        '—'
      ) : (
        <>
          <Icon size={14} strokeWidth={2.5} />
          {fmt(Math.abs(delta))}
        </>
      )}
    </b>
  );
}
export function Spark({ row }: { row: Stats }) {
  const { t } = useApp();
  const id = 'spark' + useId().replace(/[^a-z0-9]/gi, '');
  const values = row.trend.filter((v) => v !== null);
  const low = Math.min(...values),
    high = Math.max(...values);
  const parts = lineParts(row.trend, low - 0.02, high + 0.02, 96, 25);
  const label = t('近 30 天末周均分减去首周均分', 'Change from first to last week of the last 30 days');
  return (
    <span className={'spark ' + (!row.delta ? 'neutral' : row.delta > 0 ? 'up' : 'down')} title={label}>
      <svg viewBox="-2 -2 100 32" width="94" height="32" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".16" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {parts.map(({ d, points }, i) => (
          <g key={i}>
            <path
              d={d + ' L' + points.at(-1)![0] + ' 30 L' + points[0][0] + ' 30Z'}
              fill={'url(#' + id + ')'}
            />
            <path
              d={d}
              stroke="currentColor"
              fill="none"
              strokeWidth="1.95"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {points.length === 1 && <circle cx={points[0][0]} cy={points[0][1]} r="2" fill="currentColor" />}
          </g>
        ))}
      </svg>
      <Delta delta={row.delta} />
    </span>
  );
}
const colors = ['#193edd', '#e07945', '#13a177', '#9966df'];
export function HistoryChart({ rows }: { rows: Stats[] }) {
  const { today, t } = useApp();
  const [cursor, setCursor] = useState<number | null>(null);
  const values = rows.flatMap((r) => r.trend).filter((v) => v !== null);
  const low = Math.max(2, Math.floor(Math.min(...values) * 2 - 1) / 2),
    high = Math.min(10, Math.ceil(Math.max(...values) * 2 + 1) / 2);
  const date = (i: number) => {
    const d = new Date((today - 29 + i) * DAY);
    return d.getUTCMonth() + 1 + '/' + d.getUTCDate();
  };
  if (!values.length)
    return <div className="empty">{t('近 30 天还没有评分', 'No ratings in the last 30 days')}</div>;
  return (
    <div className="chart">
      <div className="legend">
        {rows.map(({ model, trend }, i) => (
          <span key={model.id}>
            <i style={{ background: colors[i] }} />
            {model.name} {cursor !== null && <b>{fmt(trend[cursor])}</b>}
          </span>
        ))}
        {cursor !== null && <b>{date(cursor)}</b>}
      </div>
      <div
        className="plot"
        tabIndex={0}
        role="group"
        aria-label={t('用左右方向键查看每日均分', 'Use arrow keys to inspect daily scores')}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            setCursor(Math.min(29, Math.max(0, (cursor ?? 29) + (e.key === 'ArrowRight' ? 1 : -1))));
          }
        }}
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          setCursor(Math.min(29, Math.max(0, Math.round(((e.clientX - b.left) * 29) / b.width))));
        }}
        onPointerLeave={() => setCursor(null)}
        onBlur={() => setCursor(null)}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="grid-line" style={{ top: 25 * i + '%' }}>
            <span>{fmt(high - ((high - low) * i) / 4)}</span>
          </div>
        ))}
        <svg viewBox="0 0 800 188" preserveAspectRatio="none">
          {rows.map(({ trend }, i) =>
            lineParts(trend, low, high, 800, 188).map(({ d, points }, j) => (
              <g key={i + '-' + j}>
                <path
                  d={d}
                  stroke={colors[i]}
                  fill="none"
                  strokeWidth="2.4"
                  vectorEffect="non-scaling-stroke"
                  strokeLinecap="round"
                />
                {points.length === 1 && <circle cx={points[0][0]} cy={points[0][1]} r="4" fill={colors[i]} />}
              </g>
            )),
          )}
        </svg>
        {cursor !== null && (
          <div className="cross" style={{ left: (cursor / 29) * 100 + '%' }}>
            {rows.map(
              ({ trend }, i) =>
                trend[cursor] !== null && (
                  <i
                    key={i}
                    style={{
                      background: colors[i],
                      top: (100 * (high - trend[cursor])) / (high - low) + '%',
                    }}
                  />
                ),
            )}
          </div>
        )}
        {[0, 6, 12, 17, 23, 29].map((i) => (
          <span className="x-label" key={i} style={{ left: (i / 29) * 100 + '%' }}>
            {date(i)}
          </span>
        ))}
      </div>
    </div>
  );
}
