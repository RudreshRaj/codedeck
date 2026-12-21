import { act, useTopic } from '../../../../app/hooks.js';
import { clockTime, usePosition } from '../../../../app/media.js';
import { goTo } from '../../../../app/navigation.js';
import { Bar, Button, Card, Eq, Icon, Slider } from '../../ui/index.js';

export function NowPlaying() {
  const media = useTopic('media');
  const track = media?.track;
  const playing = Boolean(media?.playing);
  const position = usePosition(track, playing);
  const control = (action) => act('media', action);

  return (
    <Card className={`np rise d2 ${track ? '' : 'idle'}`}>
      <button className="art" onClick={() => goTo('music')} aria-label="Open Music">
        {track?.art ? <img src={track.art} alt="" /> : <Icon name="music" size="l" />}
      </button>
      <div className="np-i">
        <div className="lbl">
          {playing && <Eq />}
          {track ? `Now playing on ${track.player}` : 'Music'}
        </div>
        <div className="np-t ell">{track?.title ?? 'Nothing playing'}</div>
        <div className="np-a ell">{track ? [track.artist, track.album].filter(Boolean).join(' · ') : 'Play something on the laptop'}</div>
        {track?.length ? (
          <div className="prog num">
            <span>{clockTime(position)}</span>
            <Bar value={position / track.length} />
            <span>{clockTime(track.length)}</span>
          </div>
        ) : (
          <div className="prog" />
        )}
        <div className="np-c">
          <Button variant="ghost" icon="prev" disabled={!track} onClick={() => control('previous')} aria-label="Previous" />
          <button className="play" disabled={!track} onClick={() => control('toggle')} aria-label={playing ? 'Pause' : 'Play'}>
            <Icon name={playing ? 'pause' : 'play'} />
          </button>
          <Button variant="ghost" icon="next" disabled={!track} onClick={() => control('next')} aria-label="Next" />
          <Volume />
        </div>
      </div>
    </Card>
  );
}

// The laptop's speaker volume; tapping the icon mutes
function Volume() {
  const v = useTopic('system')?.volume;
  if (!v) return null;
  return (
    <div className="vol">
      <button onClick={() => act('system', 'mute')} aria-label={v.muted ? 'Unmute' : 'Mute'}>
        <Icon name={v.muted ? 'volx' : 'vol'} />
      </button>
      <Slider value={v.muted ? 0 : v.level} label="Volume" onChange={(level) => act('system', 'volume', { level })} />
    </div>
  );
}
