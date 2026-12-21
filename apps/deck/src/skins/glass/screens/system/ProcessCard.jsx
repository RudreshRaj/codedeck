import { useState } from 'react';
import { act, useTopic } from '../../../../app/hooks.js';
import { Button, Card, CardHead, Seg } from '../../ui/index.js';
import { bytes, duration } from './format.js';

const ROWS = 9;
const SORTS = [
  { id: 'cpu', label: 'CPU' },
  { id: 'mem', label: 'Memory' },
];
const TONES = ['acc', 'a2', 'ok', 'warn', ''];
const tone = (name) => TONES[[...name].reduce((h, c) => h + c.charCodeAt(0), 0) % TONES.length];

export function ProcessCard({ active, sys }) {
  const [sort, setSort] = useState('cpu');
  return (
    <Card className="procs rise d1">
      <CardHead icon="trend" label="Heaviest processes">
        <Seg options={SORTS} value={sort} onChange={setSort} />
      </CardHead>
      <div className="ph">
        <span />
        <span>Name</span>
        <span>CPU</span>
        <span>Mem</span>
        <span />
      </div>
      {/* Reading every process is the costliest sample: only while the page is in view */}
      {active ? <LiveProcesses sort={sort} /> : <div className="rows" />}
      <div className="procs-foot">
        <div className="kv">
          <span className="sub">Load average</span>
          <b className="num">{sys ? sys.load.map((l) => l.toFixed(2)).join(' · ') : '–'}</b>
        </div>
        <div className="kv">
          <span className="sub">Up</span>
          <b className="num">{sys ? duration(sys.uptime) : '–'}</b>
        </div>
      </div>
    </Card>
  );
}

function LiveProcesses({ sort }) {
  const data = useTopic('processes');
  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState(null);
  const items = [...(data?.items ?? [])].sort((a, b) => b[sort] - a[sort]).slice(0, ROWS);

  const press = async (p) => {
    if (confirm !== p.pid) return setConfirm(p.pid);
    setConfirm(null);
    const res = await act('processes', p.ending ? 'kill' : 'end', { pid: p.pid, start: p.start });
    setError(res.ok ? null : res.error);
  };

  return (
    <>
      <div className="rows scroll proc-rows">
        {items.map((p) => (
          <ProcessRow key={p.pid} p={p} confirming={confirm === p.pid} onPress={() => press(p)} />
        ))}
      </div>
      {error && <div className="proc-error">{error}</div>}
    </>
  );
}

function ProcessRow({ p, confirming, onPress }) {
  const label = confirming ? 'Sure?' : p.ending ? 'Force' : 'End';
  return (
    <div className={`pr ${confirming ? 'confirm' : ''}`}>
      <span className={`tile ${p.mine ? tone(p.name) : ''}`}>{p.name[0].toUpperCase()}</span>
      <div className="n ell">
        {p.name}
        <small className="ell">{p.mine ? p.detail || ' ' : `${p.user} · ${p.detail || 'system'}`}</small>
      </div>
      <div className="c num">
        {p.cpu.toFixed(1)}%
        <i style={{ width: Math.min(56, p.cpu * 3) }} />
      </div>
      <div className="mm num">{bytes(p.mem)}</div>
      {p.mine ? <Button onClick={onPress}>{label}</Button> : <span />}
    </div>
  );
}
