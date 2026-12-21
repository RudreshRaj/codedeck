# CodeDeck UI mockups: design brief

CodeDeck turns an old Android tablet (and later a phone) into a desk companion for one developer's Linux laptop.
It is a full-screen web app (PWA) with swipeable pages. The laptop runs a small service that streams data and
carries out actions. The developer works mostly with Claude Code sessions in terminals (tmux, kitty) and VS Code.

This brief is for **high-fidelity mockups**, used to choose the app's visual style. Each mockup is one style,
showing every screen below.

## Device and format

- Primary target: **tablet landscape, 1280 × 800 CSS px** (Samsung Tab A, Android Chrome). Every screen is
  designed for exactly this frame.
- Deliver **one self-contained HTML file** (inline CSS and JS, inline SVG icons; Google Fonts via `<link>` is
  allowed; no other network requests, no images from the web, no frameworks from CDNs).
- The file shows the app in a centred 1280 × 800 frame. Swiping/arrow keys/page dots move between pages, like
  the real app. Add a small control strip **outside** the frame (top of the page) with: the style name, a jump
  list to every screen, and the theme switcher (see Theming).
- Make it feel alive with light, purposeful motion: clock ticking, progress moving, a "working" indicator, a
  permission card arriving. Respect `prefers-reduced-motion`.
- Touch-first: targets at least 44 px, no hover-only affordances. Text readable from 60–80 cm away.
- Use realistic **invented** demo data. Invented project names (e.g. `orbit-api`, `lumen-web`, `atlas-mobile`,
  `pocket-ledger`), invented people. Never use real company names.

## Theming: follow the laptop's theme

The laptop's desktop is recoloured from its wallpaper. The deck must follow it, so every style is built on
these **semantic CSS variables** only (no hard-coded colours outside the theme definitions, except true status
colours which may be tuned per style but must work on every palette):

| Variable | Role |
|---|---|
| `--crust` | deepest background |
| `--base` | app background |
| `--mantle` | raised background between base and surface |
| `--surface0`, `--surface1`, `--surface2` | cards, raised elements, borders/hover (low to high) |
| `--overlay0`, `--overlay1` | muted lines, disabled text |
| `--subtext0`, `--subtext1` | secondary text |
| `--text` | primary text |
| `--accent` | main accent |
| `--accent-soft` | softer accent (fills, highlights) |
| `--accent-2` | second accent |
| `--ok`, `--warn`, `--danger` | status (keep meaning; tune to the palette) |

Include at least these palettes in the theme switcher, and make sure the design looks intentional in all of them:

1. **Wallpaper (current laptop)**: crust `#171014`, mantle `#20161c`, base `#281c22`, surface0 `#3d2f37`,
   surface1 `#47343e`, surface2 `#53444c`, overlay0 `#685760`, overlay1 `#7d6c75`, subtext0 `#a8949e`,
   subtext1 `#bda7b2`, text `#e8cfdc`, accent `#f39fcf`, accent-soft `#eeb3d3`, accent-2 `#e1a263`.
2. **Mocha (default desktop theme)**: crust `#11111b`, mantle `#181825`, base `#1e1e2e`, surface0 `#313244`,
   surface1 `#45475a`, surface2 `#585b70`, overlay0 `#6c7086`, overlay1 `#7f849c`, subtext0 `#a6adc8`,
   subtext1 `#bac2de`, text `#cdd6f4`, accent `#cba6f7`, accent-soft `#b4befe`, accent-2 `#89b4fa`.
3. **One palette of your own** that shows the style at its best (e.g. a teal or amber wallpaper), plus,
   if the style suits it, a light palette.

A style may derive extra values with `color-mix()` from these variables (glows, gradients, tints), but must not
introduce colours that ignore the palette.

## Screens (all required)

Build these as pages of the app. 1–5 get the most care; all must be complete and polished.

1. **Home**: greeting, large clock and date; weather (now, high/low, next hours); now playing (art, title,
   progress, controls, laptop volume); laptop vitals (battery, CPU, memory, temperature); Claude usage window
   ("resets in 1 h 45 min"); live sessions summary (running / working / needs you).
2. **Sessions**: two-pane. Left: running and recent Claude Code sessions (title, project, where: tmux / kitty /
   VS Code, status: working, waiting for you, needs approval, ended). Right: the conversation (user messages,
   Claude's Markdown replies with code, tool calls shown as compact rows: `Bash  npm test`, `Edit  src/app.js`
   with expandable diff, running spinner), a composer with mic, send and stop, and slash-command suggestions.
3. **Approval**: a permission request arriving while the developer is away from the laptop: what tool, the exact
   command or diff, Deny / Always allow / Allow. Also Claude asking a multiple-choice question. Show how it
   appears over any page (sheet, takeover or banner: your call) and in the session view.
4. **Usage**: Claude plan limits: current five-hour window (percentage used, resets at), weekly limit,
   "at this pace you run out in 1 d 5 h" forecast; tokens today / this week; 7-day chart; today by hour; by model;
   by project; several accounts (the developer runs three Claude accounts).
5. **Launch** (Stream Deck-like): big keys with app icons that open or focus apps on the laptop (Chrome, VS Code,
   terminal, Files, WhatsApp, Discord, OBS, VLC...), an open-app indicator, controls (screenshot, lock, mute,
   mic, volume, do not disturb), macros/key combos, links, folders of keys / multiple key pages, a pressed state.
6. **System**: CPU, GPU, memory, disks, network up/down and ping as live charts; heaviest processes with an
   end-process action.
7. **Dev**: running dev servers (name, port, state, start/stop/restart, open in browser, log tail); git status
   per project (branch, changes, ahead/behind); pull requests and CI checks.
8. **Focus**: pomodoro / deep-work timer, what's next, do-not-disturb state, a session or two still visible, a
   small note.
9. **Planner**: today's agenda, next meeting countdown, month view, checklist.
10. **Music & audio**: big now playing, queue, per-app volume mixer, output device switch, mic mute.
11. **Notifications & feeds**: laptop notifications mirrored (dismiss, open on laptop), webhook values
    (deploy finished, CI failed, server down).
12. **Ambient / nightstand**: a burn-in-safe dim clock for when away or at night; wakes for approvals.
13. **Page overview & settings**: all pages as tiles to jump to or reorder; settings with the theme choice
    ("Follow laptop theme" on by default), page order, night mode, sounds, paired laptop.

Ideas welcome beyond this list (e.g. clipboard bridge, project switcher that opens a project's whole workspace
on the laptop, network/Tailscale, world clocks, market/HN feeds) if they fit the style; add them on the overview.

## Ideas from PhoneBox (a similar open-source app), for inspiration only

Its page templates: Home; Dashboard (gauges, clock, media, shortcut keys); AI quotas (limits, reset times,
"at this pace: full in 1 d 5 h"); Sessions (AI coding sessions and GitHub); System (CPU, GPU, memory, disks,
network, ping charts); Processes (end an app); Status (quota rings, battery, top CPU, volume, sessions); Ambient
(analog clock, sun and moon, air quality, quote, forecast); Markets (exchange rates, crypto, Hacker News); Feeds
(webhook values and notifications); Daily (checklist, time progress, timer, counter, stopwatch); World (world
clocks, hourly forecast, calendar); Music (big now playing); Shortcuts (Stream Deck keys); Planner (next up,
month, agenda, checklist); Automation (rules, on air, pushed values, device batteries, notifications);
Nightstand (word clock, moon, battery care, next hours); Deep work (pomodoro, next up, sessions, quota ring,
rules); Clock; Focus (pomodoro and note); Calm (breathing); DevOps (command widgets); Weekend (forecast, music,
moon, analog clock, quote). Also: page overview, an always-on night screen with burn-in drift, automatic page
switching on events ("switching to AI in 3…" with Stay / Go now), per-app audio mixer, OBS controls,
development servers with start/stop, Home Assistant controls. Do not copy its look; design our own.

## Quality bar

This is for an eventual daily-driver product, chosen by eye. It must look designed, not generated:
- A clear, committed visual idea carried through every screen: type, spacing scale, shapes, iconography, motion.
- Real typographic hierarchy; tabular numerals for numbers; no text overflow at 1280 × 800.
- Consistent iconography (one hand-drawn SVG set in the style, not emoji).
- Dense where data matters (System, Usage), calm where it does not (Home, Ambient).
- No placeholder lorem ipsum, no "Widget here" boxes, no broken layouts.
- Check your work: render screenshots of every screen with headless Chrome and fix what looks off before you
  finish. For example:
  `google-chrome --headless=new --disable-gpu --hide-scrollbars --window-size=1400,900 --screenshot=/tmp/x.png 'file:///path/to/file.html#home'`
  (support a `#screen-id` URL hash that opens that screen, so screenshots can target each one).
