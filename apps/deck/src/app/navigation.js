import { useSyncExternalStore } from 'react';

// Which page the deck shows, and what it was opened for (goTo('sessions', { session: id })). Any screen can move
// it; the shell draws it.
let state = { page: new URLSearchParams(location.search).get('page') || 'home', params: {}, previous: null };
const listeners = new Set();

export function goTo(page, params = {}) {
  if (page === state.page && !Object.keys(params).length) return;
  state = { page, params, previous: page === state.page ? state.previous : state.page };
  history.replaceState(null, '', `?page=${page}${location.hash}`);
  for (const fn of listeners) fn();
}

export const goBack = () => goTo(state.previous ?? 'home');

const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));
export const useCurrentPage = () => useSyncExternalStore(subscribe, () => state.page);
export const usePageParams = () => useSyncExternalStore(subscribe, () => state.params);
