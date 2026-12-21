import { useNow, useTopic } from '../../../../app/hooks.js';
import { goTo } from '../../../../app/navigation.js';
import { until } from '../../../../app/time.js';
import { Icon } from '../../ui/index.js';
import { kindLabel } from '../focus/timer.js';

// The next event today and the focus block in progress, each opening its page
export function HeroChips() {
  const now = useNow('minute');
  const events = useTopic('planner')?.events ?? [];
  const block = useTopic('focus')?.session?.block;
  const today = now.toDateString();
  const next = events
    .map((e) => ({ ...e, at: new Date(e.start) }))
    .filter((e) => e.at > now && e.at.toDateString() === today)
    .sort((a, b) => a.at - b.at)[0];

  return (
    <>
      {next && (
        <button className="chip" onClick={() => goTo('planner')}>
          <Icon name="cal" />
          {next.title} in {until(next.at.getTime(), now)}
        </button>
      )}
      {block && (
        <button className="chip" onClick={() => goTo('focus')}>
          <Icon name="target" />
          {kindLabel(block.kind)}
          {block.running ? '' : ', paused'}
        </button>
      )}
    </>
  );
}
