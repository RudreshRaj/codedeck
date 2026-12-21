import { useState } from 'react';
import { useNow, useTopic } from '../../../../app/hooks.js';
import { NextEvent } from './NextEvent.jsx';
import { Agenda } from './Agenda.jsx';
import { MonthCard } from './MonthCard.jsx';
import { TimeProgress } from './TimeProgress.jsx';
import { Checklist } from './Checklist.jsx';
import { EventSheet } from './EventSheet.jsx';
import { TodoSheet } from './TodoSheet.jsx';
import { parse, ymd } from '../../../../app/dates.js';
import './planner.css';

const EMPTY = { events: [], todos: [] };

// Events and the to-do list, both kept on the laptop (planner topic)
export function Planner() {
  const { events, todos } = useTopic('planner') ?? EMPTY;
  const now = useNow();
  const today = ymd(now);
  const [picked, setPicked] = useState(null);
  const day = picked ?? today;
  const [cursor, setCursor] = useState(() => ({ y: now.getFullYear(), m: now.getMonth() }));
  // { kind: 'event' | 'todo', item: the one being edited, or null for a new one }
  const [sheet, setSheet] = useState(null);

  const pick = (d) => {
    setPicked(d === today ? null : d);
    setCursor({ y: parse(d).getFullYear(), m: parse(d).getMonth() });
  };
  const moveMonth = (n) => setCursor(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: (m + n + 12) % 12 }));
  const editEvent = (item) => setSheet({ kind: 'event', item });
  const editTodo = (item) => setSheet({ kind: 'todo', item });
  const close = () => setSheet(null);

  return (
    <div className="in plan">
      <div className="fcol">
        <NextEvent events={events} onEdit={editEvent} onAdd={() => editEvent(null)} />
        <Agenda events={events} day={day} today={today} now={now} onEdit={editEvent} onAdd={() => editEvent(null)} onToday={() => pick(today)} />
      </div>
      <div className="fcol">
        <MonthCard cursor={cursor} onMove={moveMonth} onToday={() => pick(today)} events={events} todos={todos} day={day} today={today} onPick={pick} />
        <TimeProgress now={now} />
      </div>
      <Checklist todos={todos} today={today} onEdit={editTodo} onAdd={() => editTodo(null)} />
      {sheet?.kind === 'event' && <EventSheet event={sheet.item} day={day} today={today} now={now} onClose={close} />}
      {sheet?.kind === 'todo' && <TodoSheet todo={sheet.item} today={today} onClose={close} />}
    </div>
  );
}
