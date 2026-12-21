import { useEffect } from 'react';
import { useTopic } from './hooks.js';
import { LAPTOP_EXTRAS, PALETTES } from './palettes.js';
import { useSettings } from './settings.js';

const KEY = 'codedeck.palette';

function apply(vars) {
  const root = document.documentElement.style;
  for (const [name, value] of Object.entries(vars)) root.setProperty(`--${name}`, value);
  if (vars.crust) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', vars.crust);
}

// The last palette seen is applied before the first frame, so the deck never flashes another one
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved) apply(saved);
} catch {}

export function paletteVars(name, laptopColors) {
  if (name !== 'laptop' && PALETTES[name]) return PALETTES[name];
  return laptopColors ? { ...laptopColors, ...LAPTOP_EXTRAS } : null;
}

// Keeps the page's colours on the chosen palette; "laptop" follows the desktop theme as it changes
export function usePalette() {
  const settings = useSettings();
  const theme = useTopic('theme');
  const name = settings?.palette ?? 'laptop';
  useEffect(() => {
    const vars = paletteVars(name, theme?.colors);
    if (!vars) return;
    apply(vars);
    localStorage.setItem(KEY, JSON.stringify(vars));
  }, [name, theme]);
}
