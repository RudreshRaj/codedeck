import { Bar, Card, CardHead } from '../../ui/index.js';
import { AreaChart } from './charts.jsx';
import { gb } from './format.js';

// Intel integrated graphics: busy is the share of time out of its idle power state; it has no memory or
// temperature sensor of its own, so the card shows its clock instead
export function GpuCard({ gpu, history }) {
  return (
    <Card className="gpu rise d2">
      <CardHead icon="gpu" label="GPU">
        <span className="ell">{gpu?.name ?? 'Not available'}</span>
      </CardHead>
      <div className="hv num">
        {gpu?.busy ?? '–'}
        <small>% busy</small>
      </div>
      <AreaChart series={[{ values: history ?? [], tone: 'b' }]} width={220} height={44} max={100} pad={2} style={{ height: 44, margin: '10px 0', flex: 'none' }} />
      <div className="kv" style={{ fontSize: 13, marginBottom: 7 }}>
        <span className="sub">Clock</span>
        <b className="num">{gpu ? `${gpu.clock} / ${gpu.maxClock} MHz` : '–'}</b>
      </div>
      <Bar value={gpu ? gpu.clock / gpu.maxClock : 0} tone="a2" />
    </Card>
  );
}

export function MemoryCard({ memory: m }) {
  if (!m) return <Card className="mem rise d3" />;
  const apps = m.used / m.total;
  const cache = m.cache / m.total;
  return (
    <Card className="mem rise d3">
      <CardHead icon="mem" label="Memory">
        {Math.round(apps * 100)}%
      </CardHead>
      <div className="hv num">
        {gb(m.used)}
        <small>/ {Math.round(m.total)} GB</small>
      </div>
      <div className="stack" style={{ height: 14, margin: '16px 0 12px' }}>
        <i style={{ width: `${apps * 100}%`, background: 'var(--accent)' }} />
        <i style={{ width: `${cache * 100}%`, background: 'var(--accent-2)' }} />
        <i style={{ flex: 1, background: 'var(--wash-2)' }} />
      </div>
      <Legend color="var(--accent)" label="Apps" value={`${gb(m.used)} GB`} />
      <Legend color="var(--accent-2)" label="Cache" value={`${gb(m.cache)} GB`} />
      <Legend color="var(--wash-2)" label="Swap" value={m.swapTotal ? `${gb(m.swapUsed)} / ${Math.round(m.swapTotal)} GB` : 'off'} />
    </Card>
  );
}

function Legend({ color, label, value }) {
  return (
    <div className="lg" style={{ padding: '3px 0', fontSize: 13 }}>
      <span className="d" style={{ background: color }} />
      {label}
      <span className="p num">{value}</span>
    </div>
  );
}

const size = (value) => (value >= 1000 ? `${(value / 1000).toFixed(1)} TB` : `${Math.round(value)} GB`);

export function DiskCard({ disks = [], io }) {
  const fullest = [...disks].sort((a, b) => b.used / b.total - a.used / a.total)[0];
  return (
    <Card className="dsk rise d4">
      <CardHead icon="disk" label="Disks">
        {io && <span className="num">R {gb(io.read)} · W {gb(io.write)} MB/s</span>}
      </CardHead>
      {disks.map((d) => {
        const share = d.used / d.total;
        return (
          <div key={d.mount}>
            <div className="kv" style={{ fontSize: 13.5 }}>
              <span>
                <b>{d.mount}</b> <span className="sub">{d.kind}</span>
              </span>
              <span className="num sub">
                {size(d.used)} / {size(d.total)}
              </span>
            </div>
            <Bar value={share} tone={share > 0.9 ? 'bad' : share > 0.8 ? 'warn' : ''} className="dbar" />
          </div>
        );
      })}
      {fullest && (
        <div className="dim" style={{ fontSize: 12.5, marginTop: 'auto' }}>
          {gb(fullest.total - fullest.used)} GB free on {fullest.mount}
        </div>
      )}
    </Card>
  );
}
