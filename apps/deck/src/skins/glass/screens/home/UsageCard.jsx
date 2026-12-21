import { useNow, useTopic } from '../../../../app/hooks.js';
import { goTo } from '../../../../app/navigation.js';
import { until } from '../../../../app/time.js';
import { Bar, Card, CardHead, Ring } from '../../ui/index.js';

const clock = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });

// The plan's limits, as Claude Code last reported them
export function UsageCard() {
  const limits = useTopic('limits');
  const now = useNow('minute');
  const five = limits?.fiveHour;
  const week = limits?.sevenDay;

  return (
    <Card className="um rise d5" onClick={() => goTo('usage')}>
      <CardHead icon="gauge" label="Claude usage" />
      {!limits?.known ? (
        <p className="sub um-wait">Shows once a Claude session has replied.</p>
      ) : (
        <>
          <div className="um-top">
            <Ring value={(five?.used ?? 0) / 100} size={104}>
              <span className="c num">{Math.round(five?.used ?? 0)}%</span>
            </Ring>
            <div className="um-x">
              5-hour window
              {five?.resetsAt ? (
                <>
                  <b className="num">Resets in {until(five.resetsAt, now)}</b>at {clock.format(five.resetsAt)}
                </>
              ) : (
                <b>Not started</b>
              )}
            </div>
          </div>
          {week && (
            <div className="um-w">
              <div className="kv">
                <span className="sub">Weekly</span>
                <b className="num">{Math.round(week.used)}%</b>
              </div>
              <Bar value={week.used / 100} tone="a2" />
            </div>
          )}
        </>
      )}
    </Card>
  );
}
