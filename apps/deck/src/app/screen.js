import { useEffect } from 'react';

// Browsers only allow full screen from a tap; the deck asks on each tap until it is full screen
export function useFullscreen() {
  useEffect(() => {
    const enter = () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
    };
    document.addEventListener('pointerup', enter);
    return () => document.removeEventListener('pointerup', enter);
  }, []);
}

// Keeps the screen on while the deck is open and `on`; the browser drops the lock whenever the page is hidden
export function useWakeLock(on) {
  useEffect(() => {
    if (!on) return;
    let lock = null;
    let stopped = false;
    const hold = async () => {
      if (document.visibilityState !== 'visible' || lock || !navigator.wakeLock) return;
      try {
        const got = await navigator.wakeLock.request('screen');
        if (stopped) return got.release();
        lock = got;
        lock.addEventListener('release', () => (lock = null));
      } catch {}
    };
    hold();
    document.addEventListener('visibilitychange', hold);
    document.addEventListener('pointerup', hold);
    return () => {
      document.removeEventListener('visibilitychange', hold);
      document.removeEventListener('pointerup', hold);
      stopped = true;
      lock?.release();
    };
  }, [on]);
}
