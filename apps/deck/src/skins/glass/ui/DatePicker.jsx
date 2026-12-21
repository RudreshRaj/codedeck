import { useState } from 'react';
import { Button } from './index.js';
import { MONTHS, WEEKDAYS, monthCells, parse } from '../../../app/dates.js';

// A small month to pick a day by touch. value and onChange use "2026-12-22"; value may be null (no day).
export function DatePicker({ value, today, onChange }) {
  const start = parse(value ?? today);
  const [cursor, setCursor] = useState({ y: start.getFullYear(), m: start.getMonth() });
  const move = (n) => setCursor(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: (m + n + 12) % 12 }));

  return (
    <div className="dpick">
      <div className="dpick-head">
        <Button type="button" small icon="chevl" aria-label="Previous month" onClick={() => move(-1)} />
        <b>
          {MONTHS[cursor.m]} {cursor.y}
        </b>
        <Button type="button" small icon="chev" aria-label="Next month" onClick={() => move(1)} />
      </div>
      <div className="dpick-grid">
        {WEEKDAYS.map((w) => (
          <span key={w} className="dw">
            {w}
          </span>
        ))}
        {monthCells(cursor.y, cursor.m).map((c) => (
          <button
            type="button"
            key={c.day}
            className={`num ${c.inMonth ? '' : 'o'} ${c.day === today ? 't' : ''} ${c.day === value ? 'on' : ''}`}
            onClick={() => onChange(c.day)}
          >
            {c.n}
          </button>
        ))}
      </div>
    </div>
  );
}
