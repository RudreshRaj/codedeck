import { useState } from 'react';
import { useNow, useTopic } from '../../../../app/hooks.js';
import { STATUS, WHERE, dayGroup, stateOf } from '../../../../app/sessions.js';
import { ago } from '../../../../app/time.js';
import { Card, Icon, Seg, Spinner } from '../../ui/index.js';

const clock = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });

export function SessionList({ sessions, current, onPick }) {
  const requests = useTopic('approvals')?.requests ?? [];
  const now = useNow('minute');
  const live = sessions.filter((s) => s.live);
  const [chosen, setTab] = useState(null);
  const tab = chosen ?? (live.length ? 'live' : 'recent');
  const shown = tab === 'live' ? live : sessions.filter((s) => !s.live);

  let group = null;
  return (
    <Card className="slist rise">
      <div className="slh">
        <h3>Sessions</h3>
        <Seg
          value={tab}
          onChange={setTab}
          options={[
            { id: 'live', label: `Live ${live.length}` },
            { id: 'recent', label: 'Recent' },
          ]}
        />
      </div>
      <div className="scroll">
        {shown.length === 0 && <div className="sub s-empty">{tab === 'live' ? 'No sessions running' : 'Nothing in the last week'}</div>}
        {shown.map((s) => {
          const heading = tab === 'recent' ? dayGroup(s.updatedAt, now) : null;
          const showHeading = heading && heading !== group;
          group = heading;
          return (
            <div key={s.id}>
              {showHeading && <div className="sgrp">{heading}</div>}
              <Row session={s} state={stateOf(s, requests)} selected={s.id === current} now={now} onPick={() => onPick(s.id)} />
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Row({ session: s, state, selected, now, onPick }) {
  const look = STATUS[state];
  return (
    <button className={`se ${selected ? 'sel' : ''}`} onClick={onPick}>
      <div className={`orb ${look.tone}`}>{look.icon ? <Icon name={look.icon} /> : <Spinner />}</div>
      <div className="ell">
        <div className="t ell">{s.title}</div>
        <div className="m">
          <span className="ell">{s.project}</span>
          <span className="where">{WHERE[s.where] ?? s.where}</span>
        </div>
      </div>
      <div className="r">
        <span className={`st ${look.tone}`}>{look.label}</span>
        <span className="num">{s.live ? ago(s.updatedAt, now) : clock.format(s.updatedAt)}</span>
      </div>
    </button>
  );
}
