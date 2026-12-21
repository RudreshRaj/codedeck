import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

// Weather from Open-Meteo (no account or key). The place is set once from the deck, using the device's location.
const settingsFile = path.join(config.dir, 'settings.json');
const REFRESH_MS = 15 * 60 * 1000;

function settings() {
  try {
    return JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
  } catch {
    return {};
  }
}

function saveSettings(next) {
  fs.mkdirSync(config.dir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(settingsFile, JSON.stringify({ ...settings(), ...next }, null, 2), { mode: 0o600 });
}

const round = (n) => Math.round(n * 100) / 100;

async function placeName(lat, lon) {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const d = await res.json();
    return d.city || d.locality || d.principalSubdivision || null;
  } catch {
    return null;
  }
}

async function forecast({ lat, lon }) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m',
    hourly: 'temperature_2m,weather_code,precipitation_probability,is_day',
    daily: 'temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: 2,
    timeformat: 'unixtime',
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  const d = await res.json();
  const now = Date.now() / 1000;
  const start = d.hourly.time.findIndex((t) => t > now - 3600);
  const hours = d.hourly.time.slice(start, start + 8).map((t, i) => ({
    time: t * 1000,
    temp: d.hourly.temperature_2m[start + i],
    code: d.hourly.weather_code[start + i],
    rain: d.hourly.precipitation_probability[start + i],
    day: d.hourly.is_day[start + i] === 1,
  }));
  return {
    current: {
      temp: d.current.temperature_2m,
      feels: d.current.apparent_temperature,
      humidity: d.current.relative_humidity_2m,
      wind: d.current.wind_speed_10m,
      code: d.current.weather_code,
      day: d.current.is_day === 1,
    },
    today: {
      high: d.daily.temperature_2m_max[0],
      low: d.daily.temperature_2m_min[0],
      rain: d.daily.precipitation_probability_max[0],
      sunrise: d.daily.sunrise[0] * 1000,
      sunset: d.daily.sunset[0] * 1000,
    },
    hours,
    updatedAt: Date.now(),
  };
}

export default {
  match: (topic) => topic === 'weather',
  open(topic, out) {
    let timer = null;
    let stopped = false;

    const refresh = async () => {
      clearTimeout(timer);
      const place = settings().location;
      if (!place) return out.set({ needsLocation: true });
      try {
        out.set({ place: place.name, ...(await forecast(place)) });
      } catch (err) {
        out.patch({ error: err.message });
      }
      if (!stopped) timer = setTimeout(refresh, REFRESH_MS);
    };
    refresh();

    return {
      async action(msg) {
        if (msg.action !== 'setLocation') throw new Error(`Unknown action ${msg.action}`);
        const lat = Number(msg.lat);
        const lon = Number(msg.lon);
        if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) throw new Error('That location does not look right');
        // Two decimals is about a kilometre: enough for weather, and no more precise than needed
        saveSettings({ location: { lat: round(lat), lon: round(lon), name: await placeName(round(lat), round(lon)) } });
        await refresh();
      },
      close() {
        stopped = true;
        clearTimeout(timer);
      },
    };
  },
};
