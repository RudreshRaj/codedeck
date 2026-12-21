import { useSettings } from './settings.js';

// Every page the deck has, in its default order. A skin draws each one; settings can reorder or hide them.
export const PAGES = [
  { id: 'home', title: 'Home', icon: 'home' },
  { id: 'sessions', title: 'Sessions', icon: 'term' },
  { id: 'approval', title: 'Claude needs you', icon: 'shield' },
  { id: 'usage', title: 'Usage', icon: 'gauge' },
  { id: 'launch', title: 'Launch', icon: 'keys' },
  { id: 'system', title: 'System', icon: 'cpu' },
  { id: 'dev', title: 'Dev', icon: 'code' },
  { id: 'focus', title: 'Focus', icon: 'target' },
  { id: 'planner', title: 'Planner', icon: 'cal' },
  { id: 'music', title: 'Music', icon: 'music' },
  { id: 'feeds', title: 'Notifications', icon: 'bell' },
  { id: 'ambient', title: 'Ambient', icon: 'moon' },
  { id: 'overview', title: 'Pages & settings', icon: 'layers' },
];

// Pages in the order the settings give, hidden ones left out; pages the settings do not mention keep their place
export function arrange(layout = []) {
  const byId = new Map(PAGES.map((p) => [p.id, p]));
  const listed = layout.filter((p) => byId.has(p.id));
  const order = [...listed.map((p) => p.id), ...PAGES.map((p) => p.id).filter((id) => !listed.some((p) => p.id === id))];
  const hidden = new Set(listed.filter((p) => p.hidden).map((p) => p.id));
  // Overview holds the settings, so it can never be hidden
  return order.filter((id) => !hidden.has(id) || id === 'overview').map((id) => byId.get(id));
}

export function usePages() {
  return arrange(useSettings()?.pages);
}
