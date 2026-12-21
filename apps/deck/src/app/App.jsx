import { useEffect } from 'react';
import { connection } from './connection.js';
import { useConnection } from './hooks.js';
import { usePalette } from './palette.js';
import { useNightClock } from './night.js';
import { useSettings } from './settings.js';
import { useFullscreen, useWakeLock } from './screen.js';
import { useLaptopShortcuts } from './remote.js';
import { PairScreen } from './PairScreen.jsx';
import { defaultSkin, skins } from '../skins/index.js';

export function App() {
  useEffect(() => connection.start(), []);
  useFullscreen();
  const { status, error } = useConnection();
  return status === 'unpaired' ? <PairScreen error={error} /> : <Deck />;
}

function Deck() {
  usePalette();
  useNightClock();
  useLaptopShortcuts();
  const settings = useSettings();
  useWakeLock(settings?.keepAwake !== false);
  const skin = skins[settings?.skin] ?? defaultSkin;
  return <skin.Shell screens={skin.screens} />;
}
