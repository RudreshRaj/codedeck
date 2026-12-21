import { Button } from './index.js';

// A value with big − and + buttons either side, for setting numbers by touch
export function Stepper({ label, children, onStep }) {
  return (
    <div className="stepper">
      <Button type="button" className="step" aria-label={`Less ${label}`} onClick={() => onStep(-1)}>
        −
      </Button>
      <span className="num">{children}</span>
      <Button type="button" className="step" aria-label={`More ${label}`} onClick={() => onStep(1)}>
        +
      </Button>
    </div>
  );
}

// Quick picks in a row; the one equal to value is lit
export function Chips({ options, value, onChange }) {
  return (
    <div className="qchips">
      {options.map((o) => (
        <button type="button" key={String(o.value)} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
