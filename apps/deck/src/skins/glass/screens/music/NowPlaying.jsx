import { act } from '../../../../app/hooks.js';
import { Button, Card, Eq, Icon, Pill, Slider } from '../../ui/index.js';
import { SeekWave } from './SeekWave.jsx';
import { clock, useTrackPosition } from './useTrackPosition.js';

const PLAYERS = { chromium: 'Chromium', chrome: 'Chrome', spotify: 'Spotify', vlc: 'VLC', firefox: 'Firefox', mpv: 'mpv' };
const playerName = (p) => PLAYERS[p] ?? p.charAt(0).toUpperCase() + p.slice(1);
const OUTPUT_ICONS = { headphones: 'headph', speaker: 'speaker', display: 'monitor' };
const LOOP_LABELS = { None: 'Repeat off', Playlist: 'Repeat all', Track: 'Repeat one' };

const media = (action, args) => act('media', action, args);

function Art({ src }) {
  return (
    <div className="art mart">
      {src ? (
        <img src={src} alt="" />
      ) : (
        <svg viewBox="0 0 320 320">
          {[40, 80, 120, 160, 200, 240, 280].map((r) => (
            <circle key={r} cx="236" cy="78" r={r} />
          ))}
        </svg>
      )}
    </div>
  );
}

export function NowPlaying({ media: m, output }) {
  const track = m?.track;
  const playing = Boolean(m?.playing);
  const position = useTrackPosition(track, playing);

  return (
    <Card className="mbig rise">
      <div className="mtop">
        <Art src={track?.art} />
        <div className="mi">
          <div className="lbl">
            {playing && <Eq />}
            {track ? `${playing ? 'Playing' : 'Paused'} on laptop · ${playerName(track.player)}` : 'Laptop'}
          </div>
          <h2 className="clamp">{track?.title ?? 'Nothing playing'}</h2>
          {track ? (
            <>
              {track.artist && <div className="ar ell">{track.artist}</div>}
              {track.album && <div className="al ell">{track.album}</div>}
            </>
          ) : (
            <div className="ar">Play something on the laptop and it shows up here.</div>
          )}
          {output && (
            <div className="tags">
              <Pill tone="acc" icon={OUTPUT_ICONS[output.form]}>
                {output.name}
              </Pill>
              {output.muted && (
                <Pill tone="bad" icon="volx">
                  Output muted
                </Pill>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mprog">
        <SeekWave seed={track?.title ?? ''} position={position} length={track?.length} onSeek={track && ((ms) => media('seek', { position: Math.round(ms) }))} />
        <div className="t num">
          <span>{track ? clock(position) : '–:––'}</span>
          <span>{track?.length ? clock(track.length) : '–:––'}</span>
        </div>
      </div>

      <div className="mctl">
        {track?.shuffle !== null && track?.shuffle !== undefined && (
          <Button variant="ghost" icon="shuffle" className={track.shuffle ? 'lit' : ''} aria-label={track.shuffle ? 'Shuffle on' : 'Shuffle off'} onClick={() => media('shuffle')} />
        )}
        <Button variant="ghost" className="icon" aria-label="Previous" disabled={!track} onClick={() => media('previous')}>
          <Icon name="prev" size="m" />
        </Button>
        <button className="play" aria-label={playing ? 'Pause' : 'Play'} disabled={!track} onClick={() => media('toggle')}>
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <Button variant="ghost" className="icon" aria-label="Next" disabled={!track} onClick={() => media('next')}>
          <Icon name="next" size="m" />
        </Button>
        {track?.loop && (
          <Button variant="ghost" className={`icon loop ${track.loop !== 'None' ? 'lit' : ''}`} aria-label={LOOP_LABELS[track.loop]} onClick={() => media('loop')}>
            <Icon name="repeat" />
            {track.loop === 'Track' && <b>1</b>}
          </Button>
        )}
        {output && (
          <div className="vol">
            <button className="vol-mute" aria-label={output.muted ? 'Unmute output' : 'Mute output'} onClick={() => act('audio', 'mute')}>
              <Icon name={output.muted ? 'volx' : 'vol'} />
            </button>
            <Slider value={output.level} label="Output volume" onChange={(level) => act('audio', 'volume', { level })} />
          </div>
        )}
      </div>
    </Card>
  );
}
