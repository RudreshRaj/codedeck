import { act } from '../../../../app/hooks.js';
import { ago } from '../../../../app/time.js';
import { Card, CardHead, Icon } from '../../ui/index.js';

const ICONS = { ok: 'check', warn: 'alert', bad: 'x' };

function Feed({ f, now }) {
  const rising = f.change?.startsWith('+');
  return (
    <div className={`wh ${f.status ?? ''}`}>
      <span className="k">
        <Icon name={ICONS[f.status] ?? 'trend'} />
        <span className="ell">{f.title}</span>
        <button className="wh-x" aria-label={`Remove ${f.title}`} onClick={() => act('feeds', 'remove', { key: f.key })}>
          <Icon name="x" />
        </button>
      </span>
      {f.change ? (
        <span className="v num big">
          {f.value} <small className={rising ? 'gain' : 'loss'}>{f.change}</small>
        </span>
      ) : (
        <span className="v">{f.value}</span>
      )}
      <span className="s ell num">{[f.detail, ago(f.at, now)].filter(Boolean).join(' · ')}</span>
    </div>
  );
}

// Values scripts push to the laptop (`node apps/daemon/src/cli.js feed set ...` or POST /feed on the local port)
export function Webhooks({ items, now }) {
  return (
    <Card className="whc rise d1">
      <CardHead icon="net" label="Webhooks">
        {items.length > 0 && `${items.length} source${items.length === 1 ? '' : 's'}`}
      </CardHead>
      {items.length ? (
        <div className="whs scroll">
          {items.map((f) => (
            <Feed key={f.key} f={f} now={now} />
          ))}
        </div>
      ) : (
        <div className="wh-none">
          <span>Deploys, CI runs, uptime checks or any number a script pushes to the laptop show up here.</span>
          <code>node apps/daemon/src/cli.js feed set deploy --value "Live" --status ok</code>
        </div>
      )}
    </Card>
  );
}
