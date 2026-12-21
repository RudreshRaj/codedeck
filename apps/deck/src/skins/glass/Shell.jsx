import { useEffect, useRef, useState } from 'react';
import { goTo, useCurrentPage } from '../../app/navigation.js';
import { usePages } from '../../app/pages.js';
import { Gradients } from './ui/index.js';
import { StatusBar } from './shell/StatusBar.jsx';
import { Overlays } from './shell/Overlays.jsx';
import './styles/base.css';
import './styles/primitives.css';
import './styles/shell.css';

// The frame every page sits in. Pages slide sideways under a finger; only the page in view and its neighbours
// are mounted, so the old tablet does not draw thirteen pages at once.
export function Shell({ screens }) {
  const pages = usePages();
  const currentId = useCurrentPage();
  const index = Math.max(0, pages.findIndex((p) => p.id === currentId));
  const page = pages[index];
  const swipe = useSwipe(index, pages, (i) => goTo(pages[i].id));

  return (
    <div className={`frame ${page.id === 'ambient' ? 'amb' : ''}`}>
      <Gradients />
      <div className="aurora">
        <div className="blob b1" />
        <div className="blob b2" />
        <div className="blob b3" />
        <div className="blob b4" />
      </div>
      <StatusBar page={page} />
      <div className="viewport" {...swipe.handlers}>
        <div className={`track ${swipe.dragging ? 'drag' : ''}`} style={{ transform: `translateX(calc(${-index * 100}% + ${swipe.dx}px))` }}>
          {pages.map((p, i) => {
            const Screen = screens[p.id];
            const near = Math.abs(i - index) <= 1;
            return (
              <section key={p.id} className={`page ${i === index ? 'active' : ''}`} data-id={p.id}>
                {near && Screen && <Screen active={i === index} />}
              </section>
            );
          })}
        </div>
      </div>
      <nav className="dots">
        {pages.map((p, i) => (
          <button key={p.id} aria-label={p.title} className={i === index ? 'on' : ''} onClick={() => goTo(p.id)} />
        ))}
      </nav>
      <Overlays />
    </div>
  );
}

// Horizontal swipes move between pages; vertical ones are left to the page (lists scroll). Controls that take a
// drag themselves (sliders, reorderable lists) opt out with data-noswipe.
function useSwipe(index, pages, go) {
  const start = useRef(null);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const key = (e) => {
      if (e.target.closest?.('input,textarea')) return;
      if (e.key === 'ArrowRight') go(Math.min(pages.length - 1, index + 1));
      if (e.key === 'ArrowLeft') go(Math.max(0, index - 1));
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  const handlers = {
    onPointerDown(e) {
      if (e.target.closest('[data-noswipe],.sl,input,textarea,select')) return;
      start.current = { x: e.clientX, y: e.clientY, lock: null };
    },
    onPointerMove(e) {
      const s = start.current;
      if (!s) return;
      const mx = e.clientX - s.x;
      const my = e.clientY - s.y;
      if (!s.lock && (Math.abs(mx) > 12 || Math.abs(my) > 12)) s.lock = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
      if (s.lock === 'x') {
        setDragging(true);
        const atEdge = (index === 0 && mx > 0) || (index === pages.length - 1 && mx < 0);
        setDx(mx * (atEdge ? 0.3 : 0.9));
      }
    },
    onPointerUp(e) {
      const s = start.current;
      start.current = null;
      if (s?.lock === 'x') {
        // A mouse sends a click when the drag ends; it must not also press what is under it
        const swallow = (c) => (c.stopPropagation(), c.preventDefault());
        addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(() => removeEventListener('click', swallow, { capture: true }), 300);
        const mx = e.clientX - s.x;
        if (Math.abs(mx) > 90) go(Math.max(0, Math.min(pages.length - 1, index + (mx < 0 ? 1 : -1))));
      }
      setDragging(false);
      setDx(0);
    },
    onPointerCancel() {
      start.current = null;
      setDragging(false);
      setDx(0);
    },
  };
  return { handlers, dx, dragging };
}
