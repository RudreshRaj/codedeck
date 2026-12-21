import { useNow, useTopic } from '../../../../app/hooks.js';

const time = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
const date = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

function greeting(hour) {
  if (hour < 5) return 'Good night';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function Hero({ children }) {
  const now = useNow('second');
  const name = useTopic('info')?.user;
  return (
    <div className="hero rise">
      <div className="greet">
        {greeting(now.getHours())}
        {name ? `, ${name}` : ''}
      </div>
      <div className="clock">
        <span>{time.format(now)}</span>
        <span className="s">{String(now.getSeconds()).padStart(2, '0')}</span>
      </div>
      <div className="date">{date.format(now)}</div>
      <div className="hero-meta">{children}</div>
    </div>
  );
}
