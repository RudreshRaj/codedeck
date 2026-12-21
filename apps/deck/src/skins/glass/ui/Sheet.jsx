import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from './index.js';
import './sheet.css';

// A form over the page, near the top so the on-screen keyboard leaves it visible. Drawn into the frame, outside
// the sliding page track, so it does not move with a swipe. onSave returns the laptop's { ok, error }.
export function Sheet({ title, wide, onClose, onSave, onDelete, saveLabel = 'Save', children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(fn) {
    setBusy(true);
    const res = await fn();
    setBusy(false);
    if (res?.ok === false) return setError(res.error);
    onClose();
  }

  return createPortal(
    <div className="fsheet-back" data-noswipe onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className={`fsheet ${wide ? 'wide' : ''}`}
        onSubmit={(e) => {
          e.preventDefault();
          run(onSave);
        }}
      >
        <div className="fsheet-head">
          <h3>{title}</h3>
          <Button type="button" small variant="ghost" icon="x" aria-label="Close" onClick={onClose} />
        </div>
        <div className="fsheet-body">{children}</div>
        <div className="fsheet-foot">
          {onDelete && (
            <Button type="button" variant="bad" icon="x" disabled={busy} onClick={() => run(onDelete)}>
              Delete
            </Button>
          )}
          <span className="fsheet-err">{error}</span>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="acc" icon="check" disabled={busy}>
            {saveLabel}
          </Button>
        </div>
      </form>
    </div>,
    document.querySelector('.frame') ?? document.body,
  );
}

export function Field({ label, children }) {
  return (
    <label className="ffield">
      <span>{label}</span>
      {children}
    </label>
  );
}
