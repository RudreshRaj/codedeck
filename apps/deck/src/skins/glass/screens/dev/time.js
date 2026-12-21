// "2 h 12 min", "4 min", "now": how long ago a moment was
export function since(at, now = Date.now()) {
  const min = Math.max(0, Math.floor((now - at) / 60_000));
  if (min < 1) return 'now';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ${min % 60} min`;
  return `${Math.floor(h / 24)} d ${h % 24} h`;
}

export const ago = (at, now) => {
  const s = since(at, now);
  return s === 'now' ? 'just now' : `${s} ago`;
};
