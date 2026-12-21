import { act } from '../../../../app/hooks.js';
import { Button, Card, CardHead, Icon, Slider, Tile } from '../../ui/index.js';

const ICONS = { headphones: 'headph', speaker: 'speaker', display: 'monitor' };
const audio = (action, args) => act('audio', action, args);

// Where the sound goes (tap to make it the default) and the microphone
export function Outputs({ outputs, mic }) {
  return (
    <Card className="mouts rise d1">
      <CardHead icon="speaker" label="Output">
        {mic?.muted && (
          <Button small variant="bad" icon="micoff" onClick={() => audio('mic-mute')}>
            Mic muted
          </Button>
        )}
      </CardHead>
      <div className="outs" style={{ gridTemplateColumns: `repeat(${Math.min(3, Math.max(1, outputs.length))}, 1fr)` }}>
        {outputs.map((o) => (
          <button key={o.id} className={`out ${o.default ? 'on' : ''}`} aria-pressed={o.default} onClick={() => !o.default && audio('output', { id: o.id })}>
            <Icon name={ICONS[o.form]} />
            <div className="ell">
              <span className="ell">{o.name}</span>
              <small>{o.via}</small>
            </div>
          </button>
        ))}
      </div>
      {!outputs.length && <p className="dim mempty">No sound output found.</p>}
      {mic && (
        <div className="mxr">
          <Tile icon={mic.muted ? 'micoff' : 'mic'} tone={mic.muted ? 'bad' : 'a2'} />
          <div className="n ell">
            Microphone<small className="ell">{mic.name}</small>
          </div>
          <div className={mic.muted ? 'faded' : ''}>
            <Slider value={mic.level} showValue={false} label="Microphone level" onChange={(level) => audio('mic-volume', { level })} />
          </div>
          <Button icon={mic.muted ? 'micoff' : 'mic'} className={mic.muted ? 'muted' : ''} aria-label={mic.muted ? 'Unmute microphone' : 'Mute microphone'} onClick={() => audio('mic-mute')} />
        </div>
      )}
    </Card>
  );
}
