import { Fragment, useEffect, useRef } from 'react';
import { Button, Card, CardHead } from '../../ui/index.js';
import { dayTitle, eventsOn, hm, lengthLabel, linkOf, minutesBetween, parse, placeOf } from '../../../../app/dates.js';

function Event({ event, day, now, next, onEdit }) {
  const past = parse(event.end) <= now;
  const tone = next ? 'a' : linkOf(event) ? 'a2' : '';
  const startsEarlier = event.start.slice(0, 10) < day;
  const detail = [lengthLabel(minutesBetween(event.start, event.end)), placeOf(event)].filter(Boolean).join(' · ');
  return (
    <button className={`ev ${past ? 'past' : ''} ${tone}`} onClick={() => onEdit(event)}>
      <span className="tm num">{startsEarlier ? '…' : hm(parse(event.start))}</span>
      <span className="b">
        <span className="ell">{event.title}</span>
        <small className="ell">{detail}</small>
      </span>
    </button>
  );
}

// One day's events in order; on today, a line marks the time now
export function Agenda({ events, day, today, now, onEdit, onAdd, onToday }) {
  const list = eventsOn(events, day);
  const isToday = day === today;
  const nextId = isToday ? list.find((e) => parse(e.end) > now)?.id : null;
  const nowAt = isToday ? list.findIndex((e) => parse(e.start) > now) : -1;
  const scroller = useRef(null);
  const nowRef = useRef(null);
  // A long day opens scrolled to the time now; scrollIntoView would also move the page track
  useEffect(() => {
    if (nowRef.current) scroller.current.scrollTop = nowRef.current.offsetTop - 120;
  }, [day, list.length > 0]);
  const nowLine = (
    <div className="nowline" ref={nowRef}>
      <i />
      <span className="num">{hm(now)}</span>
    </div>
  );

  return (
    <Card className="agenda rise d2">
      <CardHead icon="cal" label={isToday ? 'Today' : dayTitle(day)}>
        <span className="num">
          {list.length} {list.length === 1 ? 'event' : 'events'}
        </span>
        {!isToday && (
          <Button small onClick={onToday}>
            Today
          </Button>
        )}
        <Button small icon="plus" aria-label="Add event" onClick={onAdd} />
      </CardHead>
      <div className="ag scroll" ref={scroller}>
        {list.map((e, i) => (
          <Fragment key={e.id}>
            {i === nowAt && nowLine}
            <Event event={e} day={day} now={now} next={e.id === nextId} onEdit={onEdit} />
          </Fragment>
        ))}
        {isToday && nowAt === -1 && nowLine}
        {!list.length && <p className="ag-empty sub">{isToday ? 'Nothing else on today.' : 'Nothing on this day.'}</p>}
      </div>
    </Card>
  );
}
