import { useEffect, useState } from 'react';

// Where the track is now, moving on between the laptop's reports while it plays (milliseconds)
export function usePosition(track, playing) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [playing]);
  if (!track) return 0;
  const pos = track.position + (playing ? now - track.at : 0);
  return track.length ? Math.min(pos, track.length) : pos;
}

export function clockTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
