// Numbers as the System page shows them

export function gb(value, digits = 1) {
  return value >= 100 ? Math.round(value).toString() : value.toFixed(digits);
}

export function bytes(n) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)} GB`;
  if (n >= 1e6) return `${Math.round(n / 1e6)} MB`;
  return `${Math.round(n / 1e3)} KB`;
}

// Megabits per second, switching to kilobits below one
export function bitrate(mbps) {
  if (mbps >= 100) return [Math.round(mbps), 'Mb/s'];
  if (mbps >= 1) return [mbps.toFixed(1), 'Mb/s'];
  return [Math.round(mbps * 1000), 'kb/s'];
}

export function duration(seconds) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d) return `${d} d ${h} h`;
  if (h) return `${h} h ${m} min`;
  return `${m} min`;
}
