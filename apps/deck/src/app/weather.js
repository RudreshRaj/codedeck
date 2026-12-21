// WMO weather codes, as Open-Meteo reports them
export function describe(code) {
  if (code === 0) return 'Clear';
  if (code <= 2) return 'Partly cloudy';
  if (code === 3) return 'Cloudy';
  if (code <= 48) return 'Fog';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Showers';
  if (code <= 86) return 'Snow showers';
  return 'Thunderstorm';
}

// clear | partly | cloud | rain, the shapes a skin draws weather with
export function sky(code) {
  if (code === 0) return 'clear';
  if (code <= 2) return 'partly';
  if (code <= 48 || (code >= 71 && code <= 77) || code === 85 || code === 86) return 'cloud';
  return 'rain';
}
