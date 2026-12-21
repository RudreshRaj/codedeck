import { useNow } from '../../../../app/hooks.js';
import { span, whenShort } from '../../../../app/time.js';
import { Bar, Card, CardHead, Ring } from '../../ui/index.js';
import { ForecastChart } from './charts.jsx';

const FIVE_HOURS = 5 * 3600 * 1000;
const NOT_YET = 'Shows once a Claude session has replied';

export function WindowCard({ limits }) {
  const now = useNow('minute');
  const w = limits?.fiveHour;
  return (
    <Card className="u5 rise">
      <CardHead icon="clock" label="Current 5-hour window" />
      {!limits?.known ? (
        <p className="sub u-wait">{NOT_YET}</p>
      ) : (
        <div className="b">
          <Ring value={(w?.used ?? 0) / 100} size={148} stroke={12} gradient="b">
            <div className="c">
              <b className="num">{Math.round(w?.used ?? 0)}%</b>
              <span>used</span>
            </div>
          </Ring>
          <div className="kvs">
            {w?.resetsAt ? (
              <>
                <div>
                  Resets in<b className="num">{span(w.resetsAt - now)}</b>
                </div>
                <div>
                  Resets at<b className="num">{whenShort(w.resetsAt, now)}</b>
                </div>
                <div>
                  Window started<b className="num">{whenShort(w.resetsAt - FIVE_HOURS, now)}</b>
                </div>
              </>
            ) : (
              <div>
                Window<b>Starts with your next message</b>
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

export function WeeklyCard({ limits }) {
  const now = useNow('minute');
  const w = limits?.sevenDay;
  return (
    <Card className="uw rise d1">
      <CardHead icon="cal" label="Weekly limit" />
      {!w ? (
        <p className="sub u-wait">{NOT_YET}</p>
      ) : (
        <>
          <div className="bignum num">
            {Math.round(w.used)}
            <small>%</small>
          </div>
          <Bar value={w.used / 100} tone="a2" className="uw-bar" />
          {w.resetsAt && (
            <div className="kv">
              <span className="sub">Resets {whenShort(w.resetsAt, now)}</span>
              <b className="num">{span(w.resetsAt - now)}</b>
            </div>
          )}
          {limits.spend && (
            <>
              <div className="kv uw-spend">
                <span className="sub">Extra usage</span>
                <b className="num">{Math.round(limits.spend.used)}%</b>
              </div>
              <Bar value={limits.spend.used / 100} />
            </>
          )}
        </>
      )}
    </Card>
  );
}

export function ForecastCard({ limits }) {
  const now = useNow('minute');
  const f = limits?.forecast?.week;
  const five = limits?.forecast?.fiveHour;
  const week = limits?.sevenDay;

  let line;
  if (!week) line = <>Needs a reply from a Claude session first.</>;
  else if (!f?.perHour) line = <>Not enough readings yet. The forecast fills in as you work.</>;
  else if (f.runOutAt)
    line = (
      <>
        At this pace you run out in <em className="num">{span(f.runOutAt - now)}</em>, {span(week.resetsAt - f.runOutAt)} before the weekly reset.
      </>
    );
  else line = <>At this pace the weekly limit lasts until it resets {whenShort(week.resetsAt, now)}.</>;

  return (
    <Card className="uf rise d2">
      <CardHead icon="trend" label="Forecast">
        {f?.basis && `based on ${f.basis}`}
      </CardHead>
      <h3>
        {line}
        {five?.runOutAt && <span className="uf-five"> The 5-hour window runs out at {whenShort(five.runOutAt, now)}.</span>}
      </h3>
      {f?.points?.length > 1 && <ForecastChart points={f.points} runOutAt={f.runOutAt} perHour={f.perHour} start={week.resetsAt - 7 * 86400000} end={week.resetsAt} now={now.getTime()} />}
    </Card>
  );
}
