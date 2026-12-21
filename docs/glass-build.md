# Building the Glass skin

The deck's first full look is **Glass**, built from `design/mockups/glass-a.html`. Every feature shown in
the mockup is real: it reads live data from the laptop or acts on it. Other looks (skins) come later and can
be switched in settings, so the code keeps **data and behaviour** apart from **how a skin draws it**.

## Layout of the code

```
apps/daemon/src/
  providers/<topic>.js     one data source per topic: open(topic, out) -> { action?, close }
  store.js                 JSON files in ~/.config/codedeck, written atomically, watched for outside changes
  desktop/                 helpers for the Linux desktop (Hyprland, apps, audio...)
  claude/                  everything that knows Claude Code's files and hooks
  cli.js                   `codedeck ...` commands (pairing, devices, hooks, todo, event...)

apps/deck/src/
  app/                     skin-independent: connection, hooks, pages, settings, palette, events
  skins/index.js           the list of skins
  skins/glass/
    index.js               { id, name, Shell, screens: { [pageId]: Component } }
    Shell.jsx              aurora, status bar, page track, dots, banners and sheets
    ui/                    the skin's primitives: Card, Button, Pill, Bar, Ring, Slider, Toggle, Seg, Tile, Icon
    styles/                base.css (tokens, reset), primitives.css
    screens/<page>/        <Page>.jsx and <page>.css, one folder per page
```

A page is defined once in `app/pages.js` (id, title, icon). A skin provides a component for each page id.
Screens get their data with `useTopic('<topic>')` and act with `useAction('<topic>')`; they never talk to
the socket directly.

## Conventions

- Plain JavaScript (ES modules), React 19 function components, no TypeScript, no UI libraries.
- Styling is plain CSS per screen, ported from the mockup. Class names may be kept from the mockup.
  Colours only through the palette variables in `skins/glass/styles/base.css` (see the brief's theme contract).
- Small, readable files. A component over ~200 lines is split. Comments only for the non-obvious *why*.
- No mock data in the app. A value the laptop cannot provide is left out of the screen (or shown as an
  honest empty state), not invented.
- Providers validate everything that comes from the deck (actions) and never run a command the deck sends:
  the deck names an item, the laptop decides what that means.
- Laptop data lives in `~/.config/codedeck/` as JSON (via `store.js`): settings, planner, focus, launcher,
  dev servers, feeds. Nothing leaves the laptop except what a feature needs (weather lookup).
- Run the commands a feature needs inside Hyprland with `desktop/hypr.js`, so windows open on the screen.

## Topics and owners

| Page | Topics | Notes |
|---|---|---|
| Home | weather, media, system, usage, sessions, planner, focus | summary of the others |
| Sessions | sessions, session:<id> | typing, approvals, slash commands, open on laptop |
| Approval | approvals | every pending request across sessions, deny with a reason, free-text answers |
| Usage | usage, limits | limits from Claude Code's status line data, tokens from transcripts |
| Launch | launcher, windows, system | keys, folders, macros, key editor, windows list, laptop controls |
| System | system, processes | cores, GPU clock, memory, disks, network, ping, processes, end process |
| Dev | dev | dev servers (start/stop/restart, logs), git per project, pull requests and checks |
| Focus | focus, planner | timer, up next, do not disturb, session task list and note |
| Planner | planner | events and the to-do list, stored on the laptop, editable from deck and CLI |
| Music | media, audio | big now playing, seek, shuffle/repeat, outputs, per-app volume, mic |
| Notifications | notifications, feeds | laptop notifications mirrored; webhook values; rules |
| Ambient | weather, system | dim clock with burn-in drift, wakes on approvals |
| Overview | settings | page order and visibility, palettes, follow laptop theme, night mode, rules |

## Testing

Each part is checked against the live laptop: the provider with a small script, the screen in headless Chrome
at 1280 x 800, and finally on the tablet. A separate copy of the service can run for development:

```
CODEDECK_DIR=/tmp/cd-dev CODEDECK_PORT=7580 CODEDECK_LOCAL_PORT=7581 CODEDECK_SETUP_PORT=7582 \
CODEDECK_ADB_PORT=7583 CODEDECK_NO_ADB=1 node apps/daemon/src/index.js
```

Then the deck with hot reload against that copy, paired once, and screenshots of a page:

```
CODEDECK_ADB_PORT=7583 npx vite --port 5181 --strictPort        # in apps/deck
curl -s -X POST 127.0.0.1:7581/pair                              # -> {"code": "..."}
node scripts/shot.mjs "http://127.0.0.1:5181/?page=system#pair=<code>" /tmp/x.png 1280 800 4000 9341
node scripts/shot.mjs "http://127.0.0.1:5181/?page=system" /tmp/x.png 1280 800 4000 9341   # later: stays paired
```
