import { useRef, useState } from 'react';
import { Icon } from './Icon.jsx';

// A 0–100 slider. onChange fires while dragging (throttled), onCommit once on release. Shows the dragged value
// until the laptop reports the new one.
export function Slider({ value, onChange, onCommit, icon, showValue = true, label }) {
  const [drag, setDrag] = useState(null);
  const track = useRef(null);
  const last = useRef(0);
  const shown = drag ?? value ?? 0;

  const at = (e) => {
    const r = track.current.getBoundingClientRect();
    return Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 100);
  };
  const move = (e) => {
    const v = at(e);
    setDrag(v);
    if (onChange && Date.now() - last.current > 120) {
      last.current = Date.now();
      onChange(v);
    }
  };

  return (
    <div
      className="sl"
      aria-label={label}
      role="slider"
      aria-valuenow={shown}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => drag !== null && move(e)}
      onPointerUp={(e) => {
        const v = at(e);
        onChange?.(v);
        onCommit?.(v);
        setTimeout(() => setDrag(null), 800);
      }}
    >
      {icon && <Icon name={icon} />}
      <div className="tr" ref={track}>
        <div className="fl" style={{ width: `${shown}%` }} />
        <div className="kn" style={{ left: `${shown}%` }} />
      </div>
      {showValue && <span className="v num">{shown}</span>}
    </div>
  );
}
