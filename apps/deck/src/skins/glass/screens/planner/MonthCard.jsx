import { Button, Card } from '../../ui/index.js';
import { MONTHS, WEEKDAYS, eventsOn, monthCells } from '../../../../app/dates.js';

// A month to look through. Dots mark events (up to three) and to-dos due that day; tapping a day shows its agenda.
export function MonthCard({ cursor, onMove, onToday, events, todos, day, today, onPick }) {
  const due = new Set(todos.filter((t) => !t.done && t.due).map((t) => t.due));
  return (
    <Card className="month rise d1">
      <div className="mh">
        <h3>
          <b>{MONTHS[cursor.m]}</b> {cursor.y}
        </h3>
        <div className="btns">
          <Button small icon="chevl" aria-label="Previous month" onClick={() => onMove(-1)} />
          <Button small onClick={onToday}>
            Today
          </Button>
          <Button small icon="chev" aria-label="Next month" onClick={() => onMove(1)} />
        </div>
      </div>
      <div className="mg">
        {WEEKDAYS.map((w) => (
          <div key={w} className="dw">
            {w}
          </div>
        ))}
        {monthCells(cursor.y, cursor.m).map((c) => {
          const count = Math.min(eventsOn(events, c.day).length, 3);
          const cls = [c.inMonth ? '' : 'o', c.day === today ? 't' : '', c.day === day && c.day !== today ? 'sel' : '', c.weekend ? 'w' : ''];
          return (
            <button key={c.day} className={`d num ${cls.join(' ')}`} onClick={() => onPick(c.day)}>
              {c.n}
              <span className="e">
                {Array.from({ length: count }, (_, i) => (
                  <i key={i} />
                ))}
                {due.has(c.day) && <i className="b" />}
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
