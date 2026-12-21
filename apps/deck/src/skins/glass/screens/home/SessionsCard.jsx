import { useTopic } from '../../../../app/hooks.js';
import { goTo } from '../../../../app/navigation.js';
import { Button, Card, CardHead, Icon, PulseDot, Spinner } from '../../ui/index.js';

const SHOWN = 2;

// Live sessions at a glance; the ones that need the user first, then the busiest
export function SessionsCard() {
  const sessions = useTopic('sessions')?.sessions ?? [];
  const requests = useTopic('approvals')?.requests ?? [];
  const live = sessions.filter((s) => s.live);
  const working = live.filter((s) => s.status === 'busy');
  const waiting = live.filter((s) => s.status === 'approval');
  const rows = [...waiting, ...working, ...live.filter((s) => s.status === 'idle')].slice(0, SHOWN);

  return (
    <Card className="ss rise d3">
      <CardHead icon="term" label="Claude sessions">
        <button className="meta-btn" onClick={() => goTo('sessions')}>
          Open
          <Icon name="chev" size="s" />
        </button>
      </CardHead>
      <div className="ss-st">
        <div className="stat">
          <b className="num">{live.length}</b>
          <span>Running</span>
        </div>
        <div className="stat">
          <b className="num">{working.length}</b>
          <span>
            {working.length > 0 && <Spinner />}
            Working
          </span>
        </div>
        <div className={`stat ${waiting.length ? 'hot' : ''}`}>
          <b className="num">{waiting.length}</b>
          <span>
            {waiting.length > 0 && <PulseDot />}
            Needs you
          </span>
        </div>
      </div>
      <div className="ss-l">
        {rows.length === 0 && <div className="sub ss-empty">No sessions running</div>}
        {rows.map((s) => (
          <Row key={s.id} session={s} request={requests.find((r) => r.sessionId === s.id)} />
        ))}
      </div>
    </Card>
  );
}

function Row({ session: s, request }) {
  const [icon, tone, what] = request
    ? request.questions
      ? ['chat', 'wt', 'asked you a question']
      : ['shield', 'ap', `wants to ${request.tool === 'Bash' ? `run ${request.summary}` : `use ${request.tool}`}`]
    : s.status === 'busy'
      ? ['term', 'wk', 'working']
      : ['chat', '', 'waiting for you'];
  return (
    <div className="ss-r">
      <div className={`orb ${tone}`}>
        <Icon name={icon} />
      </div>
      <div className="t ell">
        {s.title}
        <small className="ell">
          {s.project} · {what}
        </small>
      </div>
      {request ? (
        <Button small variant={request.questions ? undefined : 'acc'} onClick={() => goTo('approval')}>
          {request.questions ? 'Answer' : 'Review'}
        </Button>
      ) : (
        <Button small onClick={() => goTo('sessions', { session: s.id })}>
          View
        </Button>
      )}
    </div>
  );
}
