import { useNow } from '../../../../app/hooks.js';

// The laptop reports the position now and then; between reports it is counted forward here while playing
export function useTrackPosition(track, playing) {
  const now = useNow('second');
  if (!track) return 0;
  const moved = playing ? now.getTime() - track.at : 0;
  return Math.max(0, Math.min(track.length ?? Infinity, track.position + moved));
}

export function clock(ms) {
  const s = Math.floor((ms ?? 0) / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
