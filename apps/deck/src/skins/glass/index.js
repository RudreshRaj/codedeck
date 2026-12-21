import { Shell } from './Shell.jsx';
import { Home } from './screens/home/Home.jsx';
import { Sessions } from './screens/sessions/Sessions.jsx';
import { Approval } from './screens/approval/Approval.jsx';
import { Usage } from './screens/usage/Usage.jsx';
import { Launch } from './screens/launch/Launch.jsx';
import { System } from './screens/system/System.jsx';
import { Dev } from './screens/dev/Dev.jsx';
import { Focus } from './screens/focus/Focus.jsx';
import { Planner } from './screens/planner/Planner.jsx';
import { Music } from './screens/music/Music.jsx';
import { Feeds } from './screens/feeds/Feeds.jsx';
import { Ambient } from './screens/ambient/Ambient.jsx';
import { Overview } from './screens/overview/Overview.jsx';

// The Glass skin: frosted panels over a slow aurora. One screen per page id from app/pages.js.
export default {
  id: 'glass',
  name: 'Glass',
  Shell,
  screens: {
    home: Home,
    sessions: Sessions,
    approval: Approval,
    usage: Usage,
    launch: Launch,
    system: System,
    dev: Dev,
    focus: Focus,
    planner: Planner,
    music: Music,
    feeds: Feeds,
    ambient: Ambient,
    overview: Overview,
  },
};
