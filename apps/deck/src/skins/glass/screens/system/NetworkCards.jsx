import { useTopic } from '../../../../app/hooks.js';
import { Card, CardHead } from '../../ui/index.js';
import { AreaChart, BarChart } from './charts.jsx';
import { bitrate } from './format.js';

function Rate({ label, color, mbps }) {
  const [value, unit] = bitrate(mbps ?? 0);
  return (
    <span>
      <i style={{ background: color }} />
      {label}{' '}
      <b className="num" style={{ color: 'var(--text)' }}>
        {value}
      </b>{' '}
      {unit}
    </span>
  );
}

export function NetworkCard({ sys }) {
  const down = sys?.history.down ?? [];
  const up = sys?.history.up ?? [];
  const max = Math.max(1, ...down, ...up) * 1.15;
  return (
    <Card className="net rise d1">
      <CardHead icon="wifi" label="Network">
        <span className="lgd">
          <Rate label="Down" color="var(--accent)" mbps={sys?.net.down} />
          <Rate label="Up" color="var(--accent-2)" mbps={sys?.net.up} />
        </span>
      </CardHead>
      <AreaChart series={[{ values: down, tone: 'a' }, { values: up, tone: 'b' }]} width={490} height={100} max={max} style={{ flex: 1, minHeight: 0 }} />
    </Card>
  );
}

// Pinging runs only while the page is in view: the card subscribes only then
export function PingCard({ active }) {
  return (
    <Card className="ping rise d2">
      {active ? <LivePing /> : <PingBody ping={null} />}
    </Card>
  );
}

function LivePing() {
  return <PingBody ping={useTopic('system:ping')} />;
}

function PingBody({ ping }) {
  const values = ping?.history ?? [];
  const max = Math.max(40, ...values.filter((v) => v != null)) * 1.1;
  const lost = ping && ping.ms == null;
  return (
    <>
      <CardHead icon="signal" label="Ping">
        {ping?.host ?? '1.1.1.1'}
      </CardHead>
      <div className="hv num" style={lost ? { color: 'var(--danger)' } : undefined}>
        {lost ? 'No reply' : ping ? Math.round(ping.ms) : '–'}
        {!lost && <small>ms</small>}
      </div>
      <BarChart values={values} width={220} height={60} max={max} style={{ flex: 1, minHeight: 0, marginTop: 10 }} />
    </>
  );
}
