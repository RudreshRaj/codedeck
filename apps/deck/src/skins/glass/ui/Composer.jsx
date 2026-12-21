import { useEffect, useRef, useState } from 'react';
import { useDictation } from '../../../app/dictation.js';
import { useMicShortcut } from '../../../app/remote.js';
import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';
import { Spinner } from './bits.jsx';

// A message box with dictation. onSend(text) resolves with { ok, error }; the text clears once it is sent.
// With `allowEmpty` it sends with nothing typed (the caller has another answer ready).
// When `onStop` is given and there is nothing typed, the send button becomes a stop button.
export function Composer({ placeholder = 'Message', sendLabel, disabled, allowEmpty, onSend, onStop, value, onChange }) {
  const [own, setOwn] = useState('');
  const text = value ?? own;
  const setText = onChange ?? setOwn;
  const [busy, setBusy] = useState(false);
  const field = useRef(null);
  const [error, setError] = useState(null);
  const dictation = useDictation(setText, setError);
  useMicShortcut(field, () => dictation.can && !disabled && dictation.toggle(text));

  useEffect(() => {
    const el = field.current;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight + 2, 150)}px`;
  }, [text]);

  const run = async (fn) => {
    setError(null);
    setBusy(true);
    const res = await fn();
    setBusy(false);
    if (!res.ok) setError(res.error);
    return res.ok;
  };
  const send = async () => {
    const said = dictation.state === 'recording' ? await dictation.stop() : null;
    const message = (said ?? text).trim();
    if ((!message && !allowEmpty) || busy || disabled || dictation.state === 'working') return;
    if (await run(() => onSend(message))) setText('');
  };
  const stopping = onStop && !text.trim();

  return (
    <div>
      {error && <div className="comp-error">{error}</div>}
      <div className="comp">
        <textarea
          ref={field}
          className="field"
          rows={1}
          value={text}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        {dictation.can && (
          <button
            className={`mic ${dictation.state === 'recording' ? 'live' : ''} ${dictation.state === 'working' ? 'working' : ''}`}
            disabled={disabled || dictation.state === 'working'}
            onClick={() => {
              setError(null);
              dictation.toggle(text);
            }}
            aria-label={dictation.state === 'recording' ? 'Stop dictating' : 'Dictate'}
          >
            {dictation.state === 'working' ? <Spinner /> : <Icon name="mic" />}
          </button>
        )}
        {stopping ? (
          <Button variant="bad" icon="stop" onClick={() => run(onStop)} aria-label="Stop" />
        ) : (
          <Button variant="acc" icon={sendLabel ? undefined : 'send'} disabled={(!text.trim() && !allowEmpty) || busy || disabled} onClick={send} aria-label="Send">
            {sendLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
