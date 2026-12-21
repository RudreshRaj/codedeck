// A progress ring. value from 0 to 1; gradient 'a' (accent) or 'b' (accent to accent-2). Children sit in the middle.
export function Ring({ value, size = 104, stroke = 9, gradient = 'a', className = '', children }) {
  const box = 120;
  const r = box / 2 - stroke;
  const pct = Math.max(0, Math.min(1, value || 0)) * 100;
  return (
    <div className={`ringbox ${className}`} style={{ width: size, height: size }}>
      <svg className="ring" viewBox={`0 0 ${box} ${box}`} width={size} height={size}>
        <circle className="t" cx={box / 2} cy={box / 2} r={r} strokeWidth={stroke} />
        {pct > 0 && <circle className={`v ${gradient === 'b' ? 'b' : ''}`} cx={box / 2} cy={box / 2} r={r} strokeWidth={stroke} pathLength="100" strokeDasharray={`${pct} 100`} />}
      </svg>
      {children && <div className="ringc">{children}</div>}
    </div>
  );
}

// The gradients rings and charts use, defined once per page
export function Gradients() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <linearGradient id="gA" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--accent-soft)' }} />
          <stop offset="1" style={{ stopColor: 'var(--accent)' }} />
        </linearGradient>
        <linearGradient id="gB" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--accent)' }} />
          <stop offset="1" style={{ stopColor: 'var(--accent-2)' }} />
        </linearGradient>
      </defs>
    </svg>
  );
}
