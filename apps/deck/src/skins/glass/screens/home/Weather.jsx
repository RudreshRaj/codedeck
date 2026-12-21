import { useState } from 'react';
import { act, useTopic } from '../../../../app/hooks.js';
import { describe, sky } from '../../../../app/weather.js';
import { Button, Card, Icon } from '../../ui/index.js';

const hourFmt = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
const deg = (n) => `${Math.round(n)}°`;
const ICONS = { clear: ['sun', 'moon'], partly: ['csun', 'cmoon'], cloud: ['cloud', 'cloud'], rain: ['rain', 'rain'] };
const iconFor = (code, day) => ICONS[sky(code)][day ? 0 : 1];

export function Weather() {
  const data = useTopic('weather');
  if (data?.needsLocation) return <AskLocation />;
  if (!data?.current) {
    return (
      <Card className="wx rise d1">
        <div className="wx-now">
          <div className="lbl">
            <Icon name="globe" />
            Weather
          </div>
          <div className="sub">{data?.error ?? 'Loading…'}</div>
        </div>
      </Card>
    );
  }

  const { current, today, hours, place } = data;
  return (
    <Card className="wx rise d1">
      <div className="wx-now">
        <div className="lbl">
          <Icon name="globe" />
          {place} · now
        </div>
        <div className="wx-t">
          <Icon name={iconFor(current.code, current.day)} />
          <span className="deg light num">{deg(current.temp)}</span>
        </div>
        <div className="wx-c">
          {describe(current.code)}
          <small>
            <span className="num">
              H {deg(today.high)} · L {deg(today.low)}
            </span>
            {'  ·  '}Humidity {current.humidity}%
          </small>
        </div>
      </div>
      <div className="wx-h">
        {hours.slice(0, 6).map((h, i) => (
          <div key={h.time} className={`hr-s ${i === 0 ? 'now' : ''}`}>
            <span className="num">{i === 0 ? 'Now' : hourFmt.format(h.time)}</span>
            <Icon name={iconFor(h.code, h.day)} />
            <b className="num">{deg(h.temp)}</b>
            <span className="pp num">{h.rain >= 10 ? `${h.rain}%` : ''}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function AskLocation() {
  const [note, setNote] = useState(null);
  const locate = () => {
    setNote('Finding where you are…');
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const res = await act('weather', 'setLocation', { lat: coords.latitude, lon: coords.longitude });
        setNote(res.ok ? null : res.error);
      },
      () => setNote('Location is off or not allowed. Turn on location for Chrome and try again.'),
      { timeout: 20_000, maximumAge: 3600_000 },
    );
  };
  return (
    <Card className="wx rise d1">
      <div className="wx-now">
        <div className="lbl">
          <Icon name="globe" />
          Weather
        </div>
        <p className="sub">{note ?? 'Show the weather where this tablet is.'}</p>
        <Button variant="acc" small onClick={locate}>
          Use this location
        </Button>
      </div>
    </Card>
  );
}
