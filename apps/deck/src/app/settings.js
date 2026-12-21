import { connection } from './connection.js';
import { useTopic } from './hooks.js';

// The deck's settings live on the laptop (settings topic); changes go back through these helpers
export const useSettings = () => useTopic('settings');

export const setSetting = (key, value) => connection.action('settings', 'set', { key, value });
export const setPageLayout = (pages) => connection.action('settings', 'pages', { pages });
export const setBrightness = (level) => connection.action('settings', 'brightness', { level });
