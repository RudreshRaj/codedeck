import { useMemo, useRef, useState } from 'react';

const BARS = 100;
const W = 700;
const H = 64;

// A decorative bar shape, the same for a given track. It is not the audio: players do not share their samples.
function shape(seedText) {
  let seed = [...seedText].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) || 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bw = W / BARS;
  return Array.from({ length: BARS }, (_, i) => {
    const envelope = 0.35 + 0.65 * Math.sin((Math.PI * i) / BARS) ** 0.6;
    const h = Math.max(4, (0.25 + rand() * 0.75) * envelope * (H - 4));
    return <rect key={i} x={(i * bw + 1).toFixed(1)} y={((H - h) / 2).toFixed(1)} width={(bw - 3).toFixed(1)} height={h.toFixed(1)} rx="2" />;
  });
}

// The progress through the track; tap or drag to seek when the player allows it
export function SeekWave({ seed, position, length, onSeek }) {
  const box = useRef(null);
  const [drag, setDrag] = useState(null);
  const bars = useMemo(() => shape(seed), [seed]);
  const canSeek = Boolean(length && onSeek);
  const shown = drag ?? (length ? position / length : 0);

  const at = (e) => {
    const r = box.current.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  };

  return (
    <svg
      ref={box}
      className={`chart wave ${canSeek ? 'seekable' : ''}`}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      data-noswipe
      role="slider"
      aria-label="Position in track"
      aria-valuenow={Math.round(shown * 100)}
      onPointerDown={(e) => {
        if (!canSeek) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag(at(e));
      }}
      onPointerMove={(e) => drag !== null && setDrag(at(e))}
      onPointerUp={(e) => {
        if (drag === null) return;
        onSeek(at(e) * length);
        setTimeout(() => setDrag(null), 600);
      }}
    >
      <defs>
        <clipPath id="wave-done">
          <rect x="0" y="0" width={(shown * W).toFixed(1)} height={H} />
        </clipPath>
      </defs>
      <g className="wave-rest">{bars}</g>
      <g className="wave-done" clipPath="url(#wave-done)">
        {bars}
      </g>
    </svg>
  );
}
