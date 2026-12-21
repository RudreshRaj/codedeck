import { goTo } from '../../../../app/navigation.js';
import { Bar, Button, Card, CardHead, Icon, Spinner } from '../../ui/index.js';

// Claude sessions that are working or waiting for an answer, and the 5-hour usage window
export function SessionsCard({ sessions, limits }) {
  const active = (sessions ?? []).filter((s) => s.status === 'approval' || s.status === 'busy').sort((a, b) => (b.status === 'approval') - (a.status === 'approval'));
  const five = limits?.known ? limits.fiveHour : null;
  return (
    <Card className="fsess rise d2">
      <CardHead icon="term" label="Sessions">
        quiet unless needed
      </CardHead>
      {active.slice(0, 3).map((s) => (
        <div key={s.id} className="ss-r">
          <div className={`orb ${s.status === 'approval' ? 'ap' : 'wk'}`}>{s.status === 'approval' ? <Icon name="shield" /> : <Spinner />}</div>
          <div className="t ell">
            {s.title}
            <small>
              {s.project} · {s.status === 'approval' ? 'needs you' : 'working'}
            </small>
          </div>
          {s.status === 'approval' && (
            <Button small onClick={() => goTo('approval')}>
              Review
            </Button>
          )}
        </div>
      ))}
      {!active.length && <div className="sub fsess-none">No session is working right now.</div>}
      <div className="hr" />
      <div className="kv fsess-kv">
        <span className="sub">5-hour window</span>
        <b className="num">{five ? `${Math.round(five.used)}%` : '–'}</b>
      </div>
      {five ? <Bar value={five.used / 100} tone={five.used > 85 ? 'warn' : ''} /> : <div className="sub fsess-none">Shows once a session reports it.</div>}
    </Card>
  );
}
