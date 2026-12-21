import { useState } from 'react';
import { act } from '../../../../app/hooks.js';
import { Field, Sheet } from '../../ui/Sheet.jsx';
import { DatePicker } from '../../ui/DatePicker.jsx';
import { Chips, Stepper } from '../../ui/Stepper.jsx';
import { hm, lengthLabel, minutesBetween, pad, parse, toLocal } from '../../../../app/dates.js';

const LENGTHS = [15, 30, 45, 60, 90, 120].map((value) => ({ value, label: lengthLabel(value) }));
const DAY_MIN = 24 * 60;

// The next half hour from now, as minutes into the day
function nextSlot(now) {
  return Math.min(Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 30) * 30, DAY_MIN - 30);
}

// Adds or edits an event. event is null for a new one, which starts on `day`.
export function EventSheet({ event, day, today, now, onClose }) {
  const start = event ? parse(event.start) : null;
  const [title, setTitle] = useState(event?.title ?? '');
  const [date, setDate] = useState(event ? event.start.slice(0, 10) : day);
  const [minute, setMinute] = useState(start ? start.getHours() * 60 + start.getMinutes() : day === today ? nextSlot(now) : 9 * 60);
  const [length, setLength] = useState(event ? minutesBetween(event.start, event.end) : 30);
  const [where, setWhere] = useState(event?.where ?? '');
  const [notes, setNotes] = useState(event?.notes ?? '');

  const startAt = new Date(parse(date).getTime() + minute * 60_000);
  const endAt = new Date(startAt.getTime() + length * 60_000);
  const stepHour = (n) => setMinute((m) => (m + n * 60 + DAY_MIN) % DAY_MIN);
  const stepMinute = (n) => setMinute((m) => (m + n * 5 + DAY_MIN) % DAY_MIN);
  const stepLength = (n) => setLength((l) => Math.max(5, Math.min(l + n * 15, 12 * 60)));

  const save = () => act('planner', 'event.save', { event: { id: event?.id, title, start: toLocal(startAt), end: toLocal(endAt), where, notes } });
  const remove = event && (() => act('planner', 'event.delete', { id: event.id }));

  return (
    <Sheet wide title={event ? 'Edit event' : 'New event'} onClose={onClose} onSave={save} onDelete={remove}>
      <div className="fsheet-col">
        <Field label="Title">
          <input autoFocus={!event} value={title} maxLength={120} placeholder="Design sync" onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Place or link">
          <input value={where} maxLength={500} placeholder="Room 4, or https://meet.google.com/…" onChange={(e) => setWhere(e.target.value)} />
        </Field>
        <Field label="Notes">
          <textarea value={notes} rows={3} maxLength={2000} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <div className="ffield">
          <span>Starts</span>
          <div className="timerow">
            <Stepper label="hours" onStep={stepHour}>
              {pad(Math.floor(minute / 60))}
            </Stepper>
            <span className="colon">:</span>
            <Stepper label="minutes" onStep={stepMinute}>
              {pad(minute % 60)}
            </Stepper>
          </div>
        </div>
      </div>
      <div className="fsheet-col">
        <DatePicker value={date} today={today} onChange={setDate} />
        <div className="ffield">
          <span>
            Length <span className="hint">· ends {hm(endAt)}</span>
          </span>
          <div className="timerow">
            <Stepper label="length" onStep={stepLength}>
              <small className="len">{lengthLabel(length)}</small>
            </Stepper>
          </div>
          <Chips options={LENGTHS} value={length} onChange={setLength} />
        </div>
      </div>
    </Sheet>
  );
}
