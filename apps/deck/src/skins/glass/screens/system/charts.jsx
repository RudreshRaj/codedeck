// Small SVG charts for live series. Points sit on fixed slots from the right, so a new series fills in from the
// right edge instead of stretching across the card.

function points(values, slots, w, h, max, pad) {
  const step = w / (slots - 1);
  const offset = slots - values.length;
  return values.map((v, i) => [(offset + i) * step, h - pad - (Math.min(v ?? 0, max) / max) * (h - pad * 2)]);
}

function smoothPath(pts) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    d += `C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  return d;
}

// The fills under the lines, defined once on the page
export function ChartFills() {
  const fill = (id, color, opacity) => (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style={{ stopColor: `var(${color})`, stopOpacity: opacity }} />
      <stop offset="1" style={{ stopColor: `var(${color})`, stopOpacity: 0 }} />
    </linearGradient>
  );
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {fill('sys-fill-a', '--accent', 0.42)}
        {fill('sys-fill-b', '--accent-2', 0.36)}
      </defs>
    </svg>
  );
}

// series: [{ values, tone: 'a' | 'b' }]; grid: y values for dashed guide lines
export function AreaChart({ series, width, height, max, slots = 60, pad = 4, grid = [], className = '', style }) {
  return (
    <svg className={`chart ${className}`} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={style}>
      {grid.map((y) => (
        <line key={y} x1="0" x2={width} y1={height - (y / max) * height} y2={height - (y / max) * height} stroke="var(--line)" strokeDasharray="2 6" />
      ))}
      {series.map(({ values, tone }, i) => {
        if (values.length < 2) return null;
        const pts = points(values, slots, width, height, max, pad);
        const line = smoothPath(pts);
        const color = tone === 'b' ? 'var(--accent-2)' : 'var(--accent)';
        return (
          <g key={i}>
            <path d={`${line} L${pts[pts.length - 1][0]},${height} L${pts[0][0]},${height}Z`} fill={`url(#sys-fill-${tone})`} />
            <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </g>
        );
      })}
    </svg>
  );
}

// One bar per value, the newest highlighted; a missing value (no answer) is drawn as a short danger mark
export function BarChart({ values, width, height, max, slots = 30, style }) {
  const bw = width / slots;
  const offset = slots - values.length;
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={style}>
      {values.map((v, i) => {
        const x = (offset + i) * bw + 1;
        if (v == null) return <rect key={i} x={x} y={height - 3} width={bw - 2.5} height={3} rx="1.5" fill="var(--danger)" />;
        const h = Math.max(2, (Math.min(v, max) / max) * height);
        const last = i === values.length - 1;
        return <rect key={i} x={x} y={height - h} width={bw - 2.5} height={h} rx="2" fill={last ? 'var(--accent-2)' : 'color-mix(in oklab,var(--accent) 50%,transparent)'} />;
      })}
    </svg>
  );
}
