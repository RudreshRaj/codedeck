import { Button } from '../../ui/index.js';

// A panel over the Launch page for building and editing keys. Tapping outside closes it.
export function Sheet({ title, onClose, footer, error, children }) {
  return (
    <div className="lk-over" data-noswipe onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="lk-sheet">
        <div className="lk-sh-h">
          <h2>{title}</h2>
          <Button small variant="ghost" icon="x" aria-label="Close" onClick={onClose} />
        </div>
        <div className="lk-sh-b scroll">{children}</div>
        {error && <div className="lk-err">{error}</div>}
        {footer && <div className="lk-sh-f">{footer}</div>}
      </div>
    </div>
  );
}

// A labelled row inside a sheet
export function Row({ label, children }) {
  return (
    <div className="lk-row">
      <span className="lk-rl">{label}</span>
      <div className="lk-rc">{children}</div>
    </div>
  );
}

export function TextInput({ value, onChange, ...rest }) {
  return <input className="field lk-in" value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

// Chips to pick one of a few options: [{ id, label, icon? }]
export function Choice({ options, value, onChange }) {
  return (
    <div className="lk-chips">
      {options.map((o) => (
        <Button key={o.id} small icon={o.icon} className={o.id === value ? 'lk-on' : ''} onClick={() => onChange(o.id)}>
          {o.label}
        </Button>
      ))}
    </div>
  );
}
