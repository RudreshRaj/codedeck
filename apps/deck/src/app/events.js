import { useEffect, useRef, useState } from 'react';
import { useNow, useTopic } from './hooks.js';
import { goTo, useCurrentPage } from './navigation.js';
import { useSettings } from './settings.js';
import { chime } from './sound.js';

const COUNTDOWN = 5;

// Things worth leaving the current page for. Each source turns laptop data into events
// { id, page, icon, title, detail }; the settings' rules say which ones may switch the page.
function useApprovalEvents() {
  const requests = useTopic('approvals')?.requests ?? [];
  return requests.map((r) => ({
    id: `approval:${r.id}`,
    rule: 'approval',
    page: 'approval',
    icon: 'shield',
    title: r.questions ? `${r.project ?? 'Claude'} has a question` : `${r.project ?? 'Claude'} wants to ${r.tool === 'Bash' ? 'run a command' : `use ${r.tool}`}`,
    detail: r.questions ? r.questions[0].question : r.summary,
  }));
}

const MEETING_LEAD = 2 * 60 * 1000;

// A meeting about to start, from two minutes before until it starts
function useMeetingEvents() {
  const events = useTopic('planner')?.events ?? [];
  const now = useNow('minute').getTime();
  return events
    .filter((e) => {
      const start = new Date(e.start).getTime();
      return start - now <= MEETING_LEAD && start > now - 60_000;
    })
    .map((e) => ({ id: `meeting:${e.id}:${e.start}`, rule: 'meeting', page: 'planner', icon: 'cal', title: `${e.title} is starting`, detail: e.start.slice(11) }));
}

function useServerEvents() {
  const crashed = useTopic('dev:crashed')?.crashed ?? [];
  return crashed.map((c) => ({ id: `crash:${c.key}:${c.since}`, rule: 'serverDown', page: 'dev', icon: 'server', title: `${c.name} stopped`, detail: `Exited with code ${c.code}` }));
}

// A feed that turned bad: a failed deploy or CI run, reported with `codedeck feed set ... --status bad`
function useFeedEvents() {
  const items = useTopic('feeds')?.items ?? [];
  return items
    .filter((f) => f.status === 'bad')
    .map((f) => ({ id: `feed:${f.key}:${f.at}`, rule: 'deploy', page: 'feeds', icon: 'alert', title: `${f.title}: ${f.value}`, detail: f.detail ?? 'Needs a look' }));
}

// The newest event not seen before, counted down and then followed, unless the user stays.
// Events already on screen (their page is open) are only marked seen.
export function useAutoSwitch() {
  const settings = useSettings();
  const page = useCurrentPage();
  const events = [...useApprovalEvents(), ...useMeetingEvents(), ...useServerEvents(), ...useFeedEvents()];
  const seen = useRef(null);
  const [banner, setBanner] = useState(null);
  const [left, setLeft] = useState(COUNTDOWN);

  useEffect(() => {
    // The first list after opening the deck is already known: nothing arrives
    if (!seen.current) {
      seen.current = new Set(events.map((e) => e.id));
      return;
    }
    const fresh = events.filter((e) => !seen.current.has(e.id));
    for (const e of fresh) seen.current.add(e.id);
    const allowed = fresh.filter((e) => settings?.rules?.[e.rule] !== false);
    if (!allowed.length) return;
    if (settings?.sounds !== false) chime();
    const next = allowed[allowed.length - 1];
    if (next.page === page) return;
    if (settings?.switchOnEvents === false) return setBanner({ ...next, manual: true });
    setBanner(next);
    setLeft(COUNTDOWN);
  }, [events.map((e) => e.id).join()]);

  useEffect(() => {
    if (!banner) return;
    if (banner.page === page || !events.some((e) => e.id === banner.id)) return setBanner(null);
    if (banner.manual) return;
    if (left <= 0) {
      goTo(banner.page);
      return setBanner(null);
    }
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [banner, left, page, events.length]);

  return {
    banner: banner && { ...banner, left },
    stay: () => setBanner(null),
    go: () => {
      goTo(banner.page);
      setBanner(null);
    },
  };
}
