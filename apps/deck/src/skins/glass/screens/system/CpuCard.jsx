import { Card, Icon, Pill } from '../../ui/index.js';
import { AreaChart } from './charts.jsx';

export function CpuCard({ sys }) {
  const cores = sys?.cores ?? [];
  return (
    <Card className="cpu rise">
      <div className="ch">
        <span className="lbl">
          <Icon name="cpu" />
          CPU
        </span>
        <span className="hv num cpu-hv">
          {sys?.cpu ?? '–'}
          <small>%</small>
        </span>
        <span className="meta">
          {sys?.threads && <Pill className="num">{sys.threads} threads</Pill>}
          {sys?.ghz && <Pill className="num">{sys.ghz.toFixed(1)} GHz avg</Pill>}
          {sys?.temp != null && <Pill tone="a2" className="num">{sys.temp} °C</Pill>}
        </span>
      </div>
      <AreaChart series={[{ values: sys?.history.cpu ?? [], tone: 'a' }]} width={760} height={100} max={100} grid={[25, 50, 75]} style={{ flex: 1, minHeight: 0 }} />
      <div className="cores" style={{ gridTemplateColumns: `repeat(${cores.length || 16},1fr)` }}>
        {cores.map((c, i) => (
          <i key={i} title={`Core ${i}: ${c}%`}>
            <b style={{ height: `${Math.max(4, c)}%` }} />
          </i>
        ))}
      </div>
    </Card>
  );
}
