import { act } from '../../../../app/hooks.js';
import { Button, Card, CardHead, Icon, Slider, Tile } from '../../ui/index.js';

function state(app) {
  if (app.muted) return 'muted';
  const what = app.playing ? 'playing' : 'paused';
  return app.streams > 1 ? `${app.streams} streams · ${what}` : what;
}

// Volume for each app with a sound stream open right now
export function Apps({ apps }) {
  return (
    <Card className="mix rise d2">
      <CardHead icon="sliders" label="Apps">
        {apps.length > 0 && <span className="num">{apps.length} with sound</span>}
      </CardHead>
      <div className="scroll mix-list">
        {apps.map((app) => (
          <div key={app.key} className="mxr">
            {app.icon ? <img className="mxr-ico" src={app.icon} alt="" /> : <Tile icon="music" tone="ok" />}
            <div className="n ell">
              <span className="ell">{app.name}</span>
              <small>{state(app)}</small>
            </div>
            <div className={app.muted ? 'faded' : ''}>
              <Slider value={Math.min(100, app.level)} showValue={false} label={`${app.name} volume`} onChange={(level) => act('audio', 'app-volume', { key: app.key, level })} />
            </div>
            <Button
              icon={app.muted ? 'volx' : 'vol'}
              className={app.muted ? 'muted' : ''}
              aria-label={app.muted ? `Unmute ${app.name}` : `Mute ${app.name}`}
              onClick={() => act('audio', 'app-mute', { key: app.key })}
            />
          </div>
        ))}
        {!apps.length && (
          <div className="mempty">
            <Icon name="volx" size="m" />
            <span>No app is playing sound</span>
          </div>
        )}
      </div>
    </Card>
  );
}
