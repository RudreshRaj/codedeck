// Dates as the planner stores them: local wall-clock strings, "2026-12-22" for a day, "2026-12-22T15:00" for a time
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MIN = 60_000;
const DAY = 86_400_000;

export const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const toLocal = (d) => `${ymd(d)}T${hm(d)}`;
export const parse = (s) => new Date(s.length === 10 ? `${s}T00:00` : s);
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const minutesBetween = (a, b) => Math.round((parse(b) - parse(a)) / MIN);

export const dayTitle = (day) => parse(day).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

// 45 -> "45 min", 60 -> "1 h", 90 -> "1 h 30"
export function lengthLabel(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${pad(m)}` : `${h} h`;
}

// How a due date reads in a list: today, tomorrow, a weekday within the week, else "31 Dec"
export function dueLabel(due, today) {
  const days = Math.round((parse(due) - parse(today)) / DAY);
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days > 1 && days < 7) return parse(due).toLocaleDateString('en-GB', { weekday: 'short' });
  return parse(due).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// The weeks shown for a month, Monday first, with the days of the months around it to fill them
export function monthCells(year, month) {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const total = Math.ceil((lead + new Date(year, month + 1, 0).getDate()) / 7) * 7;
  return Array.from({ length: total }, (_, i) => {
    const date = new Date(year, month, 1 - lead + i);
    return { day: ymd(date), n: date.getDate(), inMonth: date.getMonth() === month, weekend: i % 7 > 4 };
  });
}

// Events that touch a day, an event over midnight included on both days
export const eventsOn = (events, day) => events.filter((e) => e.start.slice(0, 10) <= day && e.end > `${day}T00:00`);

export const linkOf = (event) => (/^https?:\/\/\S+$/i.test(event.where ?? '') ? event.where : null);

// The place, or for a link just its site
export function placeOf(event) {
  const link = linkOf(event);
  if (!link) return event.where;
  try {
    return new URL(link).hostname.replace(/^www\./, '');
  } catch {
    return link;
  }
}
