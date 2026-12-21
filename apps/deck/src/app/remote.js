import { useEffect, useRef } from 'react';
import { connection } from './connection.js';
import { goTo, useCurrentPage } from './navigation.js';
import { usePages } from './pages.js';

// Keyboard shortcuts (Super+Alt+...) and the planner commands reach the deck as commands: change page, or toggle
// the mic of the message box in view
export function useLaptopShortcuts() {
  const pages = usePages();
  const current = useCurrentPage();
  const latest = useRef({ pages, current });
  latest.current = { pages, current };

  useEffect(() => {
    let lastN = 0;
    return connection.subscribe('remote', () => {
      const { n, command } = connection.read('remote') ?? {};
      if (!n || n <= lastN) return;
      lastN = n;
      const { pages, current } = latest.current;
      const index = Math.max(0, pages.findIndex((p) => p.id === current));
      if (command === 'next') goTo(pages[Math.min(pages.length - 1, index + 1)].id);
      if (command === 'prev') goTo(pages[Math.max(0, index - 1)].id);
      if (command.startsWith('page:')) {
        const page = pages[Number(command.slice(5)) - 1];
        if (page) goTo(page.id);
      }
      if (command.startsWith('show:') && pages.some((p) => p.id === command.slice(5))) goTo(command.slice(5));
      if (command === 'mic') dispatchEvent(new Event('codedeck:mic'));
    });
  }, []);
}

// Runs fn on the mic shortcut while the element is on screen (not on a page slid out of view)
export function useMicShortcut(ref, fn) {
  const latest = useRef(fn);
  latest.current = fn;
  useEffect(() => {
    const run = () => {
      const box = ref.current?.getBoundingClientRect();
      if (box?.width && box.left >= 0 && box.right <= innerWidth) latest.current();
    };
    addEventListener('codedeck:mic', run);
    return () => removeEventListener('codedeck:mic', run);
  }, [ref]);
}
