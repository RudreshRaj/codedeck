const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto', style: 'short' });
const day = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });

export function ago(ms, now = Date.now()) {
  const s = Math.round((ms - now) / 1000);
  if (s > -45) return 'now';
  if (s > -3600) return rtf.format(Math.round(s / 60), 'minute');
  if (s > -86400) return rtf.format(Math.round(s / 3600), 'hour');
  if (s > -6 * 86400) return rtf.format(Math.round(s / 86400), 'day');
  return day.format(ms);
}
