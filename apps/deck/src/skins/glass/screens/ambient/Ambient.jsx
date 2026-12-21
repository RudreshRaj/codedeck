import { useDeviceBattery } from '../../../../app/device.js';
import { useNow, useTopic } from '../../../../app/hooks.js';
import { moonPhase } from '../../../../app/moon.js';
import { goTo } from '../../../../app/navigation.js';
import { wakeFromNight } from '../../../../app/night.js';
import { Icon } from '../../ui/index.js';
import './ambient.css';

const time = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
const date = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

// A dim clock for the night. It drifts slowly so no pixel stays lit in one place; a tap goes back.
export function Ambient() {
  const now = useNow('minute');
  const weather = useTopic('weather');
  const battery = useDeviceBattery();
  const waiting = useTopic('approvals')?.requests?.length ?? 0;

  return (
    <div className="in amb-in" onClick={wakeFromNight}>
      <div className="drift">
        <div className="aclock">{time.format(now)}</div>
        <div className="adate">{date.format(now)}</div>
        <div className="arow">
          <span>
            <Icon name="moon" size="s" />
            {moonPhase(now)}
          </span>
          {weather?.current && (
            <span className="num">
              <Icon name={weather.current.day ? 'sun' : 'cmoon'} size="s" />
              {Math.round(weather.current.temp)}° · low {Math.round(weather.today.low)}°
            </span>
          )}
          {battery && (
            <span className="num">
              <Icon name="bolt" size="s" />
              Tablet {battery.level}%
            </span>
          )}
        </div>
      </div>
      {waiting > 0 && (
        <button
          className="wake"
          onClick={(e) => {
            e.stopPropagation();
            goTo('approval');
          }}
        >
          <span className="pdot" />
          {waiting} waiting for you<small>· tap to see</small>
        </button>
      )}
    </div>
  );
}
