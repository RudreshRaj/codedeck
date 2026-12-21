import { useState } from 'react';
import { act } from '../../../../app/hooks.js';
import { Button } from '../../ui/index.js';
import { ago, since } from './time.js';

const DOT = { running: 'on', crashed: 'bad' };

function status(s, now) {
  if (s.state === 'running') return s.since ? `${s.command} · ${since(s.since, now)}` : s.command;
  if (s.state === 'crashed') return `crashed${s.since ? ` ${ago(s.since, now)}` : ''} · exit ${s.code}`;
  if (s.state === 'exited') return `exited${s.since ? ` ${ago(s.since, now)}` : ''}`;
  return `${s.command} · stopped`;
}

export function ServerRow({ s, selected, onSelect, onError, now }) {
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  // Ending a server CodeDeck did not start, or forgetting a saved one, takes a second tap
  const run = async (action, needsConfirm) => {
    if (needsConfirm && confirm !== action) return setConfirm(action);
    setConfirm(null);
    setBusy(true);
    const res = await act('dev', action, s.kind === 'found' ? { key: s.key } : { id: s.key });
    setBusy(false);
    onError(res.ok ? null : res.error);
  };
  const open = (e) => {
    e.stopPropagation();
    act('dev', 'open', { key: s.key }).then((res) => onError(res.ok ? null : res.error));
  };
  const tap = (action, needsConfirm) => (e) => {
    e.stopPropagation();
    run(action, needsConfirm);
  };

  const running = s.state === 'running';
  return (
    <div className={`srv ${selected ? 'sel' : ''}`} onClick={onSelect}>
      <span className={`sd ${DOT[s.state] ?? 'off'}`} />
      <div className="n ell">
        {s.name}
        <small className="ell" style={s.state === 'crashed' ? { color: 'var(--danger)' } : undefined}>
          {status(s, now)}
        </small>
      </div>
      <span className={`port ${running ? '' : 'off'}`}>{s.port ? `:${s.port}` : '—'}</span>
      <div className="b">
        {running && s.port && <Button small icon="ext" aria-label="Open in the browser" onClick={open} />}
        {s.kind === 'saved' && running && <Button small icon="refresh" aria-label="Restart" disabled={busy} onClick={tap('restart')} />}
        {running && s.kind === 'saved' && <Button small icon="stop" variant="bad" aria-label="Stop" disabled={busy} onClick={tap('stop')} />}
        {running && s.kind === 'found' && (
          <Button small icon={confirm ? undefined : 'stop'} variant="bad" aria-label="Stop" onClick={tap('end', true)}>
            {confirm ? 'Stop?' : undefined}
          </Button>
        )}
        {!running && (
          <Button small icon={s.state === 'stopped' ? 'play' : 'refresh'} disabled={busy} onClick={tap(s.state === 'stopped' ? 'start' : 'restart')}>
            {s.state === 'stopped' ? 'Start' : 'Restart'}
          </Button>
        )}
        {!running && (
          <Button small icon={confirm ? undefined : 'x'} variant="bad" aria-label="Remove" onClick={tap('remove', true)}>
            {confirm ? 'Remove?' : undefined}
          </Button>
        )}
      </div>
    </div>
  );
}
