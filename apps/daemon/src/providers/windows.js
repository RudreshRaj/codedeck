import { appForClass, iconData } from '../desktop/apps.js';
import { focusAddress, watchWindows } from '../desktop/hypr.js';

// Open windows on the laptop, most recently used first, to list and focus them (Launch page). Titles change
// often, so the app icons travel apart in `images` and only when they change.
function view({ clients, active }) {
  const images = {};
  const windows = clients
    .filter((c) => c.class || c.title)
    .sort((a, b) => a.focusHistoryID - b.focusHistoryID)
    .map((c) => {
      const app = appForClass(c.class);
      const image = app && iconData(app.icon);
      if (image) images[app.id] = image;
      return {
        address: c.address,
        title: c.title || app?.name || c.class,
        app: app?.name ?? c.class,
        image: image ? app.id : null,
        workspace: c.workspace?.name ?? null,
        focused: c.address === active,
      };
    });
  return { windows, images };
}

export default {
  match: (topic) => topic === 'windows',
  open(topic, out) {
    let windows = [];
    let sentImages = '';
    const stop = watchWindows((state) => {
      const next = view(state);
      windows = next.windows;
      const images = JSON.stringify(next.images);
      if (images !== sentImages) out.set({ ready: true, ...next });
      else out.patch({ windows });
      sentImages = images;
    });
    return {
      async action(msg) {
        if (msg.action !== 'focus') throw new Error(`Unknown action ${msg.action}`);
        const target = windows.find((w) => w.address === msg.address);
        if (!target) throw new Error('That window is closed');
        await focusAddress(target.address);
      },
      close: stop,
    };
  },
};
