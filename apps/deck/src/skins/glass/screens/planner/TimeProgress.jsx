import { Bar, Card } from '../../ui/index.js';

// How far through the day, the week (from Monday) and the year
function progress(now) {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const week = new Date(day.getFullYear(), day.getMonth(), day.getDate() - ((day.getDay() + 6) % 7));
  const year = new Date(now.getFullYear(), 0, 1);
  const part = (from, to) => (now - from) / (to - from);
  return [
    { label: 'Day', value: part(day, new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)), tone: '' },
    { label: 'Week', value: part(week, new Date(week.getFullYear(), week.getMonth(), week.getDate() + 7)), tone: 'a2' },
    { label: 'Year', value: part(year, new Date(now.getFullYear() + 1, 0, 1)), tone: 'ok' },
  ];
}

export function TimeProgress({ now }) {
  return (
    <Card className="tp rise d3">
      {progress(now).map((p) => (
        <div key={p.label} className="tp-row">
          <div className="kv">
            <span>{p.label}</span>
            <b className="num">{Math.floor(p.value * 100)}%</b>
          </div>
          <Bar value={p.value} tone={p.tone} />
        </div>
      ))}
    </Card>
  );
}
