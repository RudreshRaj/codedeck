import { useRef } from 'react';

const HOLD_MS = 450;
const SLOP_PX = 10;

// Tap or hold on the same element. A finger that moves (a page swipe) is neither.
export function useHold(onTap, onHold) {
  const s = useRef(null);
  const cancel = () => {
    clearTimeout(s.current?.timer);
    s.current = null;
  };
  return {
    onPointerDown(e) {
      cancel();
      const start = { x: e.clientX, y: e.clientY, held: false };
      start.timer = setTimeout(() => {
        start.held = true;
        onHold?.();
      }, HOLD_MS);
      s.current = start;
    },
    onPointerMove(e) {
      const start = s.current;
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > SLOP_PX) cancel();
    },
    onPointerUp() {
      const start = s.current;
      cancel();
      if (start && !start.held) onTap?.();
    },
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onContextMenu: (e) => e.preventDefault(),
  };
}
