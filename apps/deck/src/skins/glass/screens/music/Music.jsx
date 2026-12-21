import { useTopic } from '../../../../app/hooks.js';
import { Apps } from './Apps.jsx';
import { NowPlaying } from './NowPlaying.jsx';
import { Outputs } from './Outputs.jsx';
import './music.css';

// Big now playing on the left; where the sound goes and each app's volume on the right
export function Music() {
  const media = useTopic('media');
  const audio = useTopic('audio');
  const ready = audio?.ready;
  const output = ready ? audio.outputs.find((o) => o.default) : null;

  return (
    <div className="in mus">
      <NowPlaying media={media} output={output} />
      <Outputs outputs={ready ? audio.outputs : []} mic={ready ? audio.mic : null} />
      <Apps apps={ready ? audio.apps : []} />
    </div>
  );
}
