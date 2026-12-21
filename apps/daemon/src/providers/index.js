import info from './info.js';
import settings from './settings.js';
import theme from './theme.js';
import sessions from './sessions.js';
import session from './session.js';
import approvals from './approvals.js';
import usage from './usage.js';
import limits from './limits.js';
import media from './media.js';
import audio from './audio.js';
import weather from './weather.js';
import system from './system.js';
import processes from './processes.js';
import launcher from './launcher.js';
import windows from './windows.js';
import dev from './dev.js';
import planner from './planner.js';
import focus from './focus.js';
import notifications from './notifications.js';
import feeds from './feeds.js';
import remote from './remote.js';
import dictation from './dictation.js';

// Every data source the deck can subscribe to, by topic
export const providers = [
  info,
  settings,
  theme,
  sessions,
  session,
  approvals,
  usage,
  limits,
  media,
  audio,
  weather,
  system,
  processes,
  launcher,
  windows,
  dev,
  planner,
  focus,
  notifications,
  feeds,
  remote,
  dictation,
];
