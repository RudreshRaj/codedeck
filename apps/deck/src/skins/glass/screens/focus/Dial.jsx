import { useNow } from '../../../../app/hooks.js';
import { Icon } from '../../ui/index.js';
import { clock, kindLabel, timeLeft } from './timer.js';

const TICKS = Array.from({ length: 60 }, (_, i) => {
  const a = (i / 60) * Math.PI * 2;
  const r2 = i % 5 ? 186 : 182;
  return { x1: 200 + Math.sin(a) * 192, y1: 200 - Math.cos(a) * 192, x2: 200 + Math.sin(a) * r2, y2: 200 - Math.cos(a) * r2 };
});

const hm = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

// One mark per deep work block: done, the current one filling up, and those to come
function Blocks({ session, progress }) {
  const { round, block, plan } = session;
  return (
    <div className="blocks">
      {Array.from({ length: plan.blocks }, (_, i) => {
        const n = i + 1;
        if (n < round || (n === round && block?.kind !== 'deep')) return <i key={n} className="d" />;
        if (n === round) return <i key={n} style={{ background: `linear-gradient(90deg,var(--accent) ${progress * 100}%,var(--wash-2) 0)` }} />;
        return <i key={n} />;
      })}
    </div>
  );
}

// What the middle of the dial says, and how far the ring is drawn
function faceOf(session, receivedAt, now) {
  if (!session) {
    return { mode: 'Focus', icon: 'target', time: '–:–', sub: 'Press play to start a session', progress: 0 };
  }
  const { block, goal, plan } = session;
  if (!block) {
    return { mode: 'Session done', icon: 'check', time: `${plan.blocks}/${plan.blocks}`, sub: `${goal || 'Focus'} · press play for a new one`, progress: 1 };
  }
  const left = timeLeft(block, receivedAt, now);
  const total = block.minutes * 60_000;
  const state = !block.running && left === total ? 'ready · press play' : !block.running ? 'paused' : `ends ${hm(new Date(now + left))}`;
  return {
    mode: block.kind === 'deep' ? `${kindLabel('deep')} · ${session.round} of ${plan.blocks}` : kindLabel('break'),
    icon: block.kind === 'deep' ? 'target' : 'coffee',
    time: clock(left),
    sub: `${goal || 'Focus'} · ${state}`,
    progress: 1 - left / total,
  };
}

export function Dial({ session, receivedAt }) {
  const now = useNow('second').getTime();
  const face = faceOf(session, receivedAt, now);
  const blockProgress = session?.block?.kind === 'deep' ? face.progress : 0;
  return (
    <div className="dial">
      <svg viewBox="0 0 400 400">
        <g className="ticks">
          {TICKS.map((t, i) => (
            <line key={i} {...t} />
          ))}
        </g>
        <circle cx="200" cy="200" r="176" fill="none" stroke="var(--wash-2)" strokeWidth="10" />
        <circle
          className="arc"
          cx="200"
          cy="200"
          r="176"
          fill="none"
          stroke="url(#gB)"
          strokeWidth="10"
          strokeLinecap="round"
          pathLength="1000"
          strokeDasharray={`${(face.progress * 1000).toFixed(1)} 1000`}
          opacity={face.progress > 0 ? 1 : 0}
          transform="rotate(-90 200 200)"
        />
      </svg>
      <div className="in">
        <div className={`mode ${session?.block?.kind === 'break' ? 'brk' : ''}`}>
          <Icon name={face.icon} size="s" />
          {face.mode}
        </div>
        <div className="tm num">{face.time}</div>
        <div className="sb ell">{face.sub}</div>
        {session && <Blocks session={session} progress={blockProgress} />}
      </div>
    </div>
  );
}
