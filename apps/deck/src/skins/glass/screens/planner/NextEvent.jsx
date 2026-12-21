import { act, useNow } from '../../../../app/hooks.js';
import { Button, Card, Icon } from '../../ui/index.js';
import { dayTitle, hm, linkOf, parse, ymd } from '../../../../app/dates.js';

// "32 min", "2 h 05", "4:32" in the last ten minutes, "3 days"
function Countdown({ ms }) {
  const min = Math.ceil(ms / 60_000);
  if (ms < 10 * 60_000) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
  if (min < 60) return [min, <small key="u">min</small>];
  if (min < 24 * 60) return [Math.floor(min / 60), <small key="h">h</small>, ' ', String(min % 60).padStart(2, '0'), <small key="m">min</small>];
  const days = Math.round(min / (24 * 60));
  return [days, <small key="d">{days === 1 ? 'day' : 'days'}</small>];
}

// The event in progress or the next one, counting down, with its link opened on the laptop
export function NextEvent({ events, onEdit, onAdd }) {
  const now = useNow('second');
  const event = events.find((e) => parse(e.end) > now);
  if (!event) {
    return (
      <Card className="nm rise">
        <div className="lbl acc">
          <Icon name="clock" />
          Next event
        </div>
        <h3 className="nm-empty">Nothing scheduled</h3>
        <div className="sub">Add one here, or ask Claude to.</div>
        <Button small variant="acc" icon="plus" className="nm-btn" onClick={onAdd}>
          Add event
        </Button>
      </Card>
    );
  }
  const start = parse(event.start);
  const end = parse(event.end);
  const ongoing = start <= now;
  const link = linkOf(event);
  const place = link ? 'video call' : event.where;
  const day = event.start.slice(0, 10) === ymd(now) ? '' : `${dayTitle(event.start.slice(0, 10))} · `;

  return (
    <Card className="nm rise" onClick={() => onEdit(event)}>
      <div className="lbl acc">
        <Icon name="clock" />
        {ongoing ? 'Now · ends in' : 'Next event'}
      </div>
      <div className="cd num">
        <Countdown ms={(ongoing ? end : start) - now} />
      </div>
      <h3 className="ell">{event.title}</h3>
      <div className="sub nm-when">
        <span className="num">
          {day}
          {hm(start)} – {hm(end)}
        </span>
        {place && ` · ${place}`}
      </div>
      {link && (
        <Button
          small
          variant="acc"
          icon="ext"
          className="nm-btn"
          onClick={(e) => {
            e.stopPropagation();
            act('planner', 'event.open', { id: event.id });
          }}
        >
          Join on laptop
        </Button>
      )}
    </Card>
  );
}
