import { tokens } from '../../../../app/numbers.js';
import { Bar, Card, CardHead } from '../../ui/index.js';
import { DayBars, HourBars } from './charts.jsx';

const MODEL_COLORS = ['var(--accent)', 'var(--accent-2)', 'var(--subtext0)', 'var(--overlay0)'];

export function TokensCard({ usage }) {
  const today = usage?.today.tokens ?? 0;
  const yesterday = usage?.days.at(-2)?.tokens ?? 0;
  const change = yesterday ? Math.round(((today - yesterday) / yesterday) * 100) : null;
  const week = usage?.week;
  return (
    <Card className="ut rise d1">
      <CardHead icon="hash" label="Tokens" />
      <div className="row">
        <span>Today{change != null && ' · against yesterday'}</span>
        <b className="num">
          {tokens(today)}
          {change != null && <small className={change < 0 ? 'down' : ''}>{`${change > 0 ? '+' : ''}${change}%`}</small>}
        </b>
      </div>
      <div className="kv tk">
        <span className="sub">This week</span>
        <b className="num">{tokens(week?.tokens ?? 0)}</b>
      </div>
      <div className="kv tk">
        <span className="sub">Read from cache</span>
        <b className="num">{week?.tokens ? Math.round((week.cacheRead / week.tokens) * 100) : 0}%</b>
      </div>
    </Card>
  );
}

export function DaysCard({ usage }) {
  return (
    <Card className="u7 rise d2">
      <CardHead icon="signal" label="Last 7 days">
        tokens, millions
      </CardHead>
      {usage && <DayBars days={usage.days} />}
    </Card>
  );
}

export function HoursCard({ usage }) {
  const peak = usage?.hours.reduce((m, h) => (h.tokens > m.tokens ? h : m), { tokens: 0 });
  return (
    <Card className="uh rise d3">
      <CardHead icon="clock" label="Today by hour">
        {peak?.tokens > 0 && `peak ${String(peak.hour).padStart(2, '0')}:00`}
      </CardHead>
      {usage && <HourBars hours={usage.hours} />}
    </Card>
  );
}

export function ModelsCard({ usage }) {
  const models = usage?.models ?? [];
  const total = models.reduce((s, m) => s + m.tokens, 0) || 1;
  const top = models.slice(0, 3);
  const rest = models.slice(3).reduce((s, m) => s + m.tokens, 0);
  const rows = rest ? [...top, { name: 'Other', tokens: rest }] : top;
  return (
    <Card className="um2 rise d2">
      <CardHead icon="spark" label="By model">
        this week
      </CardHead>
      <div className="stack">
        {rows.map((m, i) => (
          <i key={m.name} style={{ width: `${(m.tokens / total) * 100}%`, background: MODEL_COLORS[i] }} />
        ))}
      </div>
      {rows.map((m, i) => (
        <div key={m.name} className="lg">
          <span className="d" style={{ background: MODEL_COLORS[i] }} />
          {m.name}
          <span className="p num">{Math.round((m.tokens / total) * 100)}%</span>
          <span className="q num">{tokens(m.tokens)}</span>
        </div>
      ))}
    </Card>
  );
}

export function ProjectsCard({ usage }) {
  const projects = usage?.projects.slice(0, 5) ?? [];
  const top = projects[0]?.tokens || 1;
  return (
    <Card className="uproj rise d3">
      <CardHead icon="folder" label="By project">
        this week
      </CardHead>
      {projects.map((p) => (
        <div key={p.name} className="prj">
          <span className="ell">{p.name}</span>
          <Bar value={p.tokens / top} />
          <span className="q num">{tokens(p.tokens)}</span>
        </div>
      ))}
    </Card>
  );
}

// Tokens spent in the window in use, against the busiest window of the week
export function ActiveWindowCard({ usage }) {
  const w = usage?.window;
  return (
    <Card className="ua rise d4">
      <CardHead icon="gauge" label="This window's work">
        tokens
      </CardHead>
      {!w ? (
        <p className="sub u-wait">No messages in the last five hours.</p>
      ) : (
        <>
          <div className="bignum num">{tokens(w.tokens)}</div>
          <div className="kv aw">
            <span className="sub">Of your busiest window this week</span>
            <b className="num">{Math.round(w.ofBusiest * 100)}%</b>
          </div>
          <Bar value={w.ofBusiest} tone="a2" />
          <div className="kv aw">
            <span className="sub">Pace</span>
            <b className="num">{tokens(w.perMinute)} a minute</b>
          </div>
        </>
      )}
    </Card>
  );
}
