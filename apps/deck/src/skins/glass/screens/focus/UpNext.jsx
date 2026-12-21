import { Card, CardHead } from '../../ui/index.js';
import { addDays, lengthLabel, minutesBetween, parse, ymd } from '../../../../app/dates.js';
import { kindLabel, nextBlock, timeLeft } from './timer.js';

const hm = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

// The next few things in time order: the next focus block, today's remaining events and tomorrow's first,
// and the start of night mode
function upcoming({ session, receivedAt, events, night, now }) {
  const items = [];
  const block = session?.block;
  if (block?.running) {
    const next = nextBlock(session);
    items.push({
      at: new Date(now.getTime() + timeLeft(block, receivedAt)),
      title: next ? kindLabel(next.kind) : 'Session done',
      sub: next ? (next.kind === 'deep' ? `${lengthLabel(next.minutes)} · block ${next.round}` : lengthLabel(next.minutes)) : session.goal || 'All blocks done',
    });
  }
  const today = ymd(now);
  const tomorrow = ymd(addDays(now, 1));
  const later = events.filter((e) => parse(e.start) > now);
  for (const e of later.filter((e) => e.start.slice(0, 10) === today)) {
    items.push({ at: parse(e.start), title: e.title, sub: lengthLabel(minutesBetween(e.start, e.end)) });
  }
  const first = later.find((e) => e.start.slice(0, 10) === tomorrow);
  if (first) items.push({ at: parse(first.start), title: first.title, sub: `Tomorrow · ${lengthLabel(minutesBetween(first.start, first.end))}`, tomorrow: true });
  if (night?.on) {
    const start = parse(`${today}T${night.from}`);
    if (start > now) items.push({ at: start, title: 'Wind down', sub: 'Night mode starts' });
  }
  return items.sort((a, b) => a.at - b.at).slice(0, 5);
}

export function UpNext(props) {
  const items = upcoming(props);
  return (
    <Card className="upnext rise">
      <CardHead icon="cal" label="Up next" />
      {items.map((x, i) => (
        <div key={i} className="nx">
          <span className="tm num">{hm(x.at)}</span>
          <div className="ell">
            {x.title}
            <small>{x.sub}</small>
          </div>
        </div>
      ))}
      {!items.length && <p className="sub nx-empty">Nothing else today.</p>}
    </Card>
  );
}
