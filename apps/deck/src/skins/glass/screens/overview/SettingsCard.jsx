import { useState } from 'react';
import { connection } from '../../../../app/connection.js';
import { useTopic } from '../../../../app/hooks.js';
import { useLatency } from '../../../../app/device.js';
import { PALETTES, PALETTE_NAMES } from '../../../../app/palettes.js';
import { setBrightness, setSetting, useSettings } from '../../../../app/settings.js';
import { Button, Card, CardHead, Slider, Tile, Toggle } from '../../ui/index.js';

export function SettingsCard() {
  const s = useSettings();
  if (!s) return <Card className="set rise d1" />;
  const toggle = (key, value) => setSetting(key, value);

  return (
    <Card className="set rise d1">
      <CardHead icon="sliders" label="Settings" />
      <Row title="Follow laptop theme" hint="Colours come from the laptop's desktop theme" border={false}>
        <Toggle on={s.palette === 'laptop'} onChange={(on) => toggle('palette', on ? 'laptop' : 'mocha')} label="Follow laptop theme" />
      </Row>
      <Palettes current={s.palette} />
      <Row title="Night mode" hint={<NightHours night={s.night} />}>
        <Toggle on={s.night.on} onChange={(on) => toggle('night.on', on)} label="Night mode" />
      </Row>
      <Row title="Switch pages on events" hint="Go to Approval when Claude asks">
        <Toggle on={s.switchOnEvents} onChange={(on) => toggle('switchOnEvents', on)} label="Switch pages on events" />
      </Row>
      <Row title="Sounds" hint="A soft chime when something arrives">
        <Toggle on={s.sounds} onChange={(on) => toggle('sounds', on)} label="Sounds" />
      </Row>
      <Row title="Keep screen on" hint="The night clock takes over when idle">
        <Toggle on={s.keepAwake} onChange={(on) => toggle('keepAwake', on)} label="Keep the screen on while the deck is open" />
      </Row>
      <Brightness level={s.brightness} />
      <Paired />
    </Card>
  );
}

function Row({ title, hint, border = true, children }) {
  return (
    <div className={`sr ${border ? '' : 'nb'}`}>
      <div className="t">
        {title}
        {hint && <small>{hint}</small>}
      </div>
      {children}
    </div>
  );
}

function Palettes({ current }) {
  const laptop = useTopic('theme')?.colors;
  const swatches = { laptop: laptop && [laptop.base, laptop.accent, laptop['accent-2']], ...Object.fromEntries(Object.entries(PALETTES).map(([k, p]) => [k, [p.base, p.accent, p['accent-2']]])) };
  return (
    <div className="pal">
      {Object.keys(PALETTE_NAMES).map((name) => (
        <button key={name} className={current === name ? 'on' : ''} onClick={() => setSetting('palette', name)}>
          <span className="sws">
            {(swatches[name] ?? []).map((c, i) => (
              <i key={i} style={{ background: c }} />
            ))}
          </span>
          {PALETTE_NAMES[name]}
        </button>
      ))}
    </div>
  );
}

// The hours of the night clock, changed with the tablet's own time picker
function NightHours({ night }) {
  const field = (key) => <input type="time" className="time-in num" value={night[key]} onChange={(e) => e.target.value && setSetting(`night.${key}`, e.target.value)} />;
  return (
    <span className="night-h">
      Clock from {field('from')} to {field('to')}
    </span>
  );
}

function Brightness({ level }) {
  const [note, setNote] = useState(null);
  return (
    <Row title="Brightness" hint={note ?? 'Sets the tablet screen over adb'}>
      <div className="br-sl">
        <Slider
          value={level ?? 50}
          showValue={false}
          label="Brightness"
          onCommit={async (v) => {
            const res = await setBrightness(v);
            setNote(res.ok ? null : res.error);
          }}
        />
      </div>
    </Row>
  );
}

function Paired() {
  const info = useTopic('info');
  const latency = useLatency();
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="sr">
      <Tile icon="laptop" tone="ok" />
      <div className="t">
        {info?.name ?? 'Laptop'}
        <small className="num">
          Paired{info?.host ? ` · ${info.host}` : ''}
          {latency != null ? ` · ${latency} ms` : ''}
        </small>
      </div>
      {confirm ? (
        <>
          <Button small onClick={() => setConfirm(false)}>
            Keep
          </Button>
          <Button small variant="bad" onClick={() => connection.unpair()}>
            Unpair
          </Button>
        </>
      ) : (
        <Button small onClick={() => setConfirm(true)}>
          Unpair
        </Button>
      )}
    </div>
  );
}
