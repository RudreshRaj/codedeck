# Decisions

## Tech stack (December 2026)

| Part | Choice | Why |
|---|---|---|
| Device app | Web app: React + Vite, plain CSS with design tokens | The best route to an elegant, custom UI; one responsive codebase for phone and tablet |
| Android shell (later) | Capacitor | Full screen, screen always on, autostart, the phone's own speech recognizer for the mic, sounds. Until then the deck runs in the phone's browser |
| Laptop service | Node.js (JavaScript), `ws` for WebSockets, Node's own `http`, no framework | Same language as the app, so both share one protocol file |
| Protocol | `packages/protocol`, JSON messages over one WebSocket | The phone and laptop cannot drift apart |
| Autostart | systemd user service (`scripts/install-service.sh`) | Starts at login, restarts on failure, no root |
| Motion | CSS transitions and keyframes | Light on old phones. Add a motion library only if a screen needs gestures that CSS cannot do |

Rejected: native Kotlin (UI quality), React Native/Expo (heavier, newer Android needed, harder for phone plus
tablet), Flutter (new language), Go or Rust for the service (lighter, but the protocol could not be shared).

**Measured:** the service uses about 26 MB of its own memory and about 42 MB counting its share of Node itself
(`top` shows about 80 MB, most of which is Node's code shared with the system). The deck's JavaScript is 72 kB
gzipped.

## Architecture

- **Providers** on the laptop (`apps/daemon/src/providers`) each own a set of topics. A provider starts when the
  first screen subscribes to one of its topics and stops when the last one leaves, so nothing runs that is not on
  screen.
- **Screens** on the deck (`apps/deck/src/screens`) are `{ id, title, Component }` modules listed in one file.
  A screen reads live data with `useTopic('name')` and never knows which provider sends it.
- Adding a page means adding a screen and, if it needs new data, a provider. Nothing else changes.

## Security on the home Wi-Fi

Being on the same Wi-Fi is not enough on its own: anyone on that network (guests, smart devices) could reach the
laptop. So:

- **Pairing:** `npm run pair` makes a one-time code, valid 5 minutes, shown as a QR code. The phone trades it for
  its own random key. Codes and keys are long random values; pairing attempts are limited to 5 a minute per
  address.
- **Every connection** must present its key before it gets any data. The laptop stores only a hash of each key
  (`~/.config/codedeck/devices.json`, readable only by me). `npm run devices` lists phones; revoke one at any time.
- **Pairing and device management** listen on `127.0.0.1` only, so only this laptop can create codes.
- **The firewall** opens the deck's port to the home network only, not to everything.
- **HTTPS.** The laptop runs its own small certificate authority (`~/.config/codedeck/tls`), installed once on each
  device. Its private key never leaves the laptop and only my user can read it. (Name constraints limiting it to
  home addresses were tried; Android rejects a CA that carries them.) The laptop's certificate renews itself and
  follows the laptop's address. HTTPS is also what lets the deck install as a full-screen app, keep the screen on and use
  the mic.
- **Plain HTTP** is served on one port only, to hand out the CA certificate and the setup page.
- Never reachable from the internet: there is no port forwarding and no relay.

## Reading sessions

- **Running sessions** come from Claude Code's own registry, `~/.claude/sessions/<pid>.json`: session id, folder,
  status (`busy`, `idle`), tmux pane and name. No hooks are needed to know what is running and whether it is
  working.
- **Conversations** come from the transcripts. Some are over 100 MB, so the list reads only the first 64 kB and
  last 256 kB of each file, and a session view reads the last 2 MB, then follows new lines as they are written.
- Everything that knows the transcript format is in `apps/daemon/src/claude/transcript.js`.
- The registry also names a messaging socket per session (`/run/user/<uid>/cc-socks/<pid>.sock`). That may become
  the cleanest way to send input to sessions outside tmux; it is not used yet.

## Controlling sessions

- **Typing** goes through tmux: the message is pasted into the session's pane (`paste-buffer -p`, so several
  lines, quotes and `$` arrive as written), then Enter. The tmux server is read from the Claude process's own
  `TMUX` variable, so a session on any tmux socket is reached. Only a fixed list of keys can be sent; Stop is
  Escape.
- **Kitty** windows are reached through kitty's remote control (`kitty @ send-text --bracketed-paste`, then
  `send-key enter`), on the socket `$XDG_RUNTIME_DIR/kitty-<pid>` found from the Claude process's `KITTY_PID`
  and `KITTY_WINDOW_ID`. `socket-only` means no password is asked, so the socket's folder must be private:
  the runtime folder is mode 0700.
- **Approvals** use the `PermissionRequest` hook. The hook script posts to the loopback service and waits up to
  about five minutes; the terminal dialog shows at the same time and whichever answers first wins. If no deck
  is connected, the service answers at once with nothing, so Claude Code behaves as if there were no hook.
- **Always allow** sends back the first of Claude Code's own `permission_suggestions`, the same rule its
  terminal option 2 would add.
- **Questions** (AskUserQuestion) also come through `PermissionRequest`; the answer goes back as `updatedInput`
  with an `answers` map (question to chosen label, several labels joined with ", ").
- **Stale cards**: `PostToolUse`, `UserPromptSubmit` and `Stop` hooks (async) clear a session's cards, so a
  request answered in the terminal leaves the deck. The hook's request also ends when Claude Code stops
  waiting for it.
- Tested end to end with a throwaway session in a private tmux server: allow, deny, always-allow offered,
  answered in the terminal, a question with options, and a brand-new session's view.

## Home and Usage

- **Now playing** follows any MPRIS player through `playerctl metadata --follow`; Chrome's artwork is a temporary
  file, sent inline as a data URL (up to 600 kB). Play/pause, next and previous are `playerctl` commands.
- **Weather** comes from Open-Meteo (no key), refreshed every 15 minutes. The place is set once from the deck
  with the device's location, rounded to two decimals (about a kilometre) and kept in
  `~/.config/codedeck/settings.json`; the place name comes from BigDataCloud's free reverse geocoding.
- **Usage** is read from local transcripts: every assistant reply records its tokens (`message.usage`, summed
  over `iterations`), counted once per message id, for the last 8 days including subagents. The first read
  takes about 2 s; after that only new bytes are read. Five-hour windows start at the hour of the first message
  after the previous window ended. The percentage shown compares the current window with the busiest one this
  week: Claude's own limit is not read, because that needs the account's login token.

## Launch page and laptop vitals

- Buttons are defined only on the laptop (`launcher.json`); the deck sends a button's key, never a command.
- Commands run inside Hyprland (`hyprctl dispatch 'hl.dsp.exec_cmd("…")'`, the Lua form this config needs), so
  windows open on the screen in use with the session's environment. The newest Hyprland instance is looked up
  each time, so the service survives a new login.
- App icons come from the desktop icon theme chain (Glass, then Papirus-Dark, Papirus, hicolor), following
  linked folders and preferring large sizes, sent inline as data URLs.
- Vitals (battery, processor, memory, temperature, volume) are read from /sys, /proc and `wpctl` every 3 s.
