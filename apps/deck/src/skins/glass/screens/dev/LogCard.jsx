import { useTopic } from '../../../../app/hooks.js';
import { Card, CardHead, Eq } from '../../ui/index.js';

function tone(line) {
  if (/\b(error|failed|exception|fatal|ERR!)\b|✗|✖/i.test(line)) return 'e';
  if (/\bwarn(ing)?\b|⚠/i.test(line)) return 'w';
  if (/\b(ready|compiled|listening|started|serving|success)\b|✓|✔/i.test(line)) return 'g';
  return '';
}

export function LogCard({ server, active }) {
  return (
    <Card className="log rise d2">
      <CardHead icon="term" label={server ? `${server.name} · log` : 'Log'}>
        {server?.state === 'running' ? (
          <>
            <Eq />
            live
          </>
        ) : (
          server?.state
        )}
      </CardHead>
      {/* Tailing polls tmux: only for the server picked, and only while the page is in view */}
      {server && active ? <LiveLog key={server.key} serverKey={server.key} /> : <div className="logb" />}
    </Card>
  );
}

function LiveLog({ serverKey }) {
  const log = useTopic(`dev:log:${serverKey}`);
  if (log && !log.available) {
    return <div className="logb logb-empty dim">This server was started outside CodeDeck and outside tmux, so its output cannot be read.</div>;
  }
  return (
    <div className="logb">
      {(log?.lines ?? []).map((line, i) => (
        <div key={i} className={tone(line)}>
          {line || ' '}
        </div>
      ))}
    </div>
  );
}
