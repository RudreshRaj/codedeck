import { whenShort } from '../../../../app/time.js';

const DAY_NAMES = new Intl.DateTimeFormat(undefined, { weekday: 'short' });

// Weekly limit used so far this week, and the line it is on until it runs out
export function ForecastChart({ points, runOutAt, perHour, start, end, now }) {
  const W = 450;
  const H = 96;
  const x = (t) => ((t - start) / (end - start)) * W;
  const y = (v) => H - 6 - (Math.min(100, v) / 100) * (H - 22);
  const line = points.map(([t, v], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const [lastT, lastV] = points.at(-1);
  const endT = runOutAt ?? end;
  const endV = runOutAt ? 100 : Math.min(100, lastV + (perHour > 0 ? (perHour * (end - lastT)) / 3600000 : 0));

  return (
    <svg className="chart uf-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="fB" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--accent-2)', stopOpacity: 0.35 }} />
          <stop offset="1" style={{ stopColor: 'var(--accent-2)', stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <line x1="0" x2={W} y1={y(100)} y2={y(100)} stroke="var(--danger)" strokeDasharray="3 5" strokeWidth="1.2" opacity=".7" />
      <text x={W} y={y(100) - 6} textAnchor="end">
        weekly limit
      </text>
      <path d={`${line} L${x(lastT)},${H} L${x(points[0][0])},${H}Z`} fill="url(#fB)" />
      <path d={line} fill="none" stroke="var(--accent-2)" strokeWidth="2.2" strokeLinecap="round" />
      {perHour > 0 && <path d={`M${x(lastT)},${y(lastV)} L${x(endT)},${y(endV)}`} fill="none" stroke="var(--accent-2)" strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" />}
      <circle cx={x(lastT)} cy={y(lastV)} r="4.5" fill="var(--accent-2)" />
      <circle cx={x(lastT)} cy={y(lastV)} r="10" fill="var(--accent-2)" opacity=".18" />
      {runOutAt && (
        <>
          <circle cx={x(runOutAt)} cy={y(100)} r="4" fill="none" stroke="var(--danger)" strokeWidth="1.6" />
          <text x={x(runOutAt)} y={y(100) + 18} textAnchor="middle" style={{ fill: 'var(--danger)' }}>
            {whenShort(runOutAt, now)}
          </text>
        </>
      )}
    </svg>
  );
}

export function DayBars({ days }) {
  const W = 480;
  const H = 140;
  const bw = 40;
  const gap = (W - bw * 7) / 6;
  const max = Math.max(...days.map((d) => d.tokens), 1);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`}>
      {days.map((d, i) => {
        const h = Math.max(d.tokens ? 4 : 0, (d.tokens / max) * (H - 40));
        const X = i * (bw + gap);
        const Y = H - 20 - h;
        const last = i === days.length - 1;
        return (
          <g key={d.date}>
            <rect x={X} y={20} width={bw} height={H - 40} rx="12" fill="var(--wash)" />
            {h > 0 && <rect x={X} y={Y} width={bw} height={h} rx={Math.min(12, h / 2)} fill={last ? 'url(#gB)' : 'color-mix(in oklab,var(--accent) 45%,transparent)'} />}
            <text x={X + bw / 2} y={Y - 6} textAnchor="middle" style={{ fill: last ? 'var(--text)' : 'var(--subtext0)', fontWeight: 600 }}>
              {(d.tokens / 1e6).toFixed(1)}
            </text>
            <text x={X + bw / 2} y={H - 3} textAnchor="middle" style={last ? { fill: 'var(--accent)', fontWeight: 650 } : undefined}>
              {last ? 'Today' : DAY_NAMES.format(d.date)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function HourBars({ hours }) {
  const W = 380;
  const H = 140;
  const bw = 11;
  const gap = (W - bw * 24) / 23;
  const now = new Date().getHours();
  const max = Math.max(...hours.map((h) => h.tokens), 1);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`}>
      {hours.map((h, i) => {
        const height = Math.max(4, (h.tokens / max) * (H - 34));
        const X = i * (bw + gap);
        const fill = i === now ? 'var(--accent-2)' : i > now ? 'var(--wash-2)' : 'url(#gA)';
        return (
          <g key={i}>
            <rect x={X} y={H - 20 - height} width={bw} height={height} rx="4" fill={fill} />
            {i % 6 === 0 && Math.abs(i - now) > 1 && (
              <text x={X + bw / 2} y={H - 3} textAnchor="middle">
                {String(i).padStart(2, '0')}
              </text>
            )}
          </g>
        );
      })}
      <text x={now * (bw + gap) + bw / 2} y={H - 3} textAnchor="middle" style={{ fill: 'var(--accent-2)', fontWeight: 650 }}>
        now
      </text>
    </svg>
  );
}
