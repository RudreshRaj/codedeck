import { useEffect } from 'react';
import { goTo, useCurrentPage } from './navigation.js';
import { useSettings } from './settings.js';

const IDLE = 2 * 60 * 1000;

const minutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export function inWindow(night, date = new Date()) {
  if (!night?.on) return false;
  const now = date.getHours() * 60 + date.getMinutes();
  const from = minutes(night.from);
  const to = minutes(night.to);
  return from <= to ? now >= from && now < to : now >= from || now < to;
}

// During the night hours the deck goes to the Ambient clock after two idle minutes; a tap anywhere wakes it
// back to the page it was on.
let before = null;

export function useNightClock() {
  const settings = useSettings();
  const page = useCurrentPage();

  useEffect(() => {
    if (page === 'ambient') return;
    let timer;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!inWindow(settings?.night)) return arm();
        before = page;
        goTo('ambient');
      }, IDLE);
    };
    arm();
    addEventListener('pointerdown', arm);
    return () => {
      clearTimeout(timer);
      removeEventListener('pointerdown', arm);
    };
  }, [page, settings?.night]);
}

export const wakeFromNight = () => goTo(before ?? 'home');
