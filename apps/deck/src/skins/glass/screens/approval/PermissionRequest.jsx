import { useState } from 'react';
import { Button, Composer, Icon } from '../../ui/index.js';
import { RequestTop } from './RequestTop.jsx';

const ASKS = {
  Bash: 'Claude wants to run a command',
  Edit: 'Claude wants to edit a file',
  MultiEdit: 'Claude wants to edit a file',
  Write: 'Claude wants to write a file',
  Read: 'Claude wants to read a file',
  WebFetch: 'Claude wants to open a web page',
  WebSearch: 'Claude wants to search the web',
};

const askFor = (r) => ASKS[r.tool] ?? (r.tool.startsWith('mcp__') ? `Claude wants to use ${r.tool.split('__')[1]}` : `Claude wants to use ${r.tool}`);

export function PermissionRequest({ request: r, decide }) {
  const [busy, setBusy] = useState(false);
  const [denying, setDenying] = useState(false);
  const command = r.detail?.command;

  const send = async (decision) => {
    setBusy(true);
    const res = await decide(decision);
    if (!res.ok) setBusy(false);
    return res;
  };

  return (
    <div className="rq">
      <RequestTop request={r} label={r.tool.replace(/^mcp__/, '').split('__')[0]} tone="a2" />
      <h3>{askFor(r)}</h3>
      <div className="bigcmd">
        {command ? (
          <>
            <span className="p">$</span>
            {command}
          </>
        ) : (
          r.summary
        )}
      </div>
      {r.detail?.new != null && <Change before={r.detail.old} after={r.detail.new} />}
      {r.facts?.length > 0 && (
        <dl className="facts">
          {r.facts.map(([k, v]) => (
            <Fact key={k} name={k} value={v} />
          ))}
        </dl>
      )}
      {denying ? (
        <div className="acts-deny">
          <Composer placeholder="Tell Claude why, or what to do instead" sendLabel="Deny" onSend={(why) => send({ deny: why })} />
          <button className="link-btn" onClick={() => setDenying(false)}>
            Back
          </button>
        </div>
      ) : (
        <div className="acts">
          <Button variant="bad" disabled={busy} onClick={() => setDenying(true)}>
            Deny<small>tell Claude why</small>
          </Button>
          <Button disabled={busy || !r.canAlways} onClick={() => send('always')}>
            Always allow<small>{r.canAlways ? r.alwaysLabel ?? 'like this' : 'not offered'}</small>
          </Button>
          <Button variant="acc" disabled={busy} onClick={() => send('allow')}>
            <span className="row">
              <Icon name="check" size="s" />
              Allow
            </span>
            <small>this time</small>
          </Button>
        </div>
      )}
    </div>
  );
}

function Fact({ name, value }) {
  if (name === 'Commits') {
    return (
      <>
        <dt>{name}</dt>
        <dd className="mono commits">
          {value.split('\n').map((line) => (
            <div key={line}>
              <span className="h">{line.slice(0, line.indexOf(' '))}</span>
              {line.slice(line.indexOf(' '))}
            </div>
          ))}
        </dd>
      </>
    );
  }
  return (
    <>
      <dt>{name}</dt>
      <dd className={name === 'Folder' ? 'mono' : ''}>{value}</dd>
    </>
  );
}

function Change({ before, after }) {
  return (
    <pre className="ap-diff mono">
      {before &&
        before.split('\n').map((l, i) => (
          <div key={`o${i}`} className="del">
            - {l}
          </div>
        ))}
      {after.split('\n').map((l, i) => (
        <div key={`n${i}`} className="add">
          + {l}
        </div>
      ))}
    </pre>
  );
}
