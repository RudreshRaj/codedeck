import { Icon } from './Icon.jsx';

// tone: 'ok' | 'warn' | 'bad' | 'acc' | 'a2'
export function Pill({ tone = '', icon, children, className = '', ...rest }) {
  return (
    <span className={`pill ${tone} ${className}`} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </span>
  );
}

// value from 0 to 1
export function Bar({ value, tone = '', className = '' }) {
  const width = `${Math.max(0, Math.min(1, value || 0)) * 100}%`;
  return (
    <div className={`bar ${tone} ${className}`}>
      <i style={{ width }} />
    </div>
  );
}

export function Tile({ icon, tone = '', className = '' }) {
  return (
    <span className={`tile ${tone} ${className}`}>
      <Icon name={icon} />
    </span>
  );
}

export const Spinner = () => <span className="spin" />;
export const PulseDot = () => <span className="pdot" />;
export const Eq = () => (
  <span className="eq">
    <i />
    <i />
    <i />
  </span>
);

export function Toggle({ on, onChange, label }) {
  return <button className={`tg ${on ? 'on' : ''}`} role="switch" aria-checked={Boolean(on)} aria-label={label} onClick={() => onChange(!on)} />;
}

// options: [{ id, label, icon? }]
export function Seg({ options, value, onChange }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={o.id} className={o.id === value ? 'on' : ''} onClick={() => onChange(o.id)}>
          {o.icon && <Icon name={o.icon} size="s" />}
          {o.label}
        </button>
      ))}
    </div>
  );
}
