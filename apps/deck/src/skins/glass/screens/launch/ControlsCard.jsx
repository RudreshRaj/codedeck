import { act, useTopic } from '../../../../app/hooks.js';
import { Card, CardHead, Icon, Slider } from '../../ui/index.js';

// Each button's look for its state: on = accent, bad = red (sound or mic cut off)
const BUTTONS = [
  { id: 'screenshot', icon: 'shot', label: () => 'Screenshot' },
  { id: 'lock', icon: 'lock', label: () => 'Lock' },
  { id: 'mute', icon: 'volx', label: (on) => (on ? 'Muted' : 'Mute'), tone: 'bad' },
  { id: 'mic', icon: 'micoff', label: (on) => (on ? 'Mic off' : 'Mic on'), tone: 'bad', iconOff: 'mic' },
  { id: 'dnd', icon: 'dnd', label: () => 'Do not disturb', tone: 'on' },
  { id: 'night', icon: 'sun', label: () => 'Night light', tone: 'on' },
];

export function ControlsCard({ controls, output, onError }) {
  const volume = useTopic('system')?.volume;
  const press = async (id) => {
    const res = await act('launcher', 'control', { control: id });
    if (!res.ok) onError(res.error);
  };

  return (
    <Card className="rise d2">
      <CardHead icon="laptop" label="Laptop controls" />
      <div className="ctl">
        {BUTTONS.map((b) => {
          const on = controls?.[b.id] === true;
          return (
            <button key={b.id} className={`ct ${on ? b.tone : ''}`} aria-pressed={b.tone ? on : undefined} onClick={() => press(b.id)}>
              <Icon name={!on && b.iconOff ? b.iconOff : b.icon} />
              {b.label(on)}
            </button>
          );
        })}
      </div>
      {volume && (
        <>
          <div className="hr" />
          <div className="kv lk-vol">
            <span className="sub">Volume</span>
            <span className="sub ellip">{output ?? ''}</span>
          </div>
          <Slider
            icon={volume.muted ? 'volx' : 'vol'}
            label="Laptop volume"
            value={volume.level}
            onCommit={(level) => act('system', 'volume', { level })}
          />
        </>
      )}
    </Card>
  );
}
