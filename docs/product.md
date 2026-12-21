# Product

## Why

I work with several Claude Code sessions at once on my laptop, across projects and accounts. They run in tmux
terminals, in the VS Code extension and in the background. Keeping track of them means switching windows to see
which one is thinking, which one is waiting for approval and which one has finished.

I also have an old phone and an old tablet doing nothing. Placed next to the laptop, either one can become a
dedicated panel: always on, always showing the state of my sessions, and letting me work in any of them without
leaving what is on the laptop screen.

## Who

Just me. One laptop (Ubuntu, Hyprland), one old phone, one old tablet. No accounts, no cloud, no store release.

## Devices

| Device | When | Role |
|---|---|---|
| Old Android phone | First | Full deck in portrait: every screen, compact layouts |
| Old Android tablet | Later | Full deck in landscape: several panels side by side |
| Both at once | Later | Tablet as the main deck, phone as an approval and status pad |

Every screen is designed for both sizes from the start, even while only the phone is in use.

## Principles

- **The laptop is the source of truth.** Sessions, code, credentials and history stay on the laptop. The device
  holds only a pairing key and a cache.
- **Real Claude Code, not a copy.** The deck controls the actual sessions I run, with my skills, MCP servers,
  hooks and CLAUDE.md, never a second implementation.
- **Full control where possible, honest limits elsewhere.** Any session the deck can control, it controls fully.
  Where Claude Code allows less (see [session control](session-control.md)), the screen says what is possible
  instead of failing silently.
- **Elegant.** Calm, polished, beautiful UI with smooth motion. A thing I enjoy looking at all day.
- **Light.** The laptop side must use very little RAM and CPU (see [requirements](requirements.md)).
- **Screens are plug-ins.** The app is a frame that hosts screens. Adding a screen never means changing the
  others.

## Screens (v1)

The deck is a set of pages; swipe between them, or jump with the page dots.

### 1. Home

Everyday information at a glance.

| Item | Detail |
|---|---|
| Time and date | Large clock, 12-hour, with the date |
| Weather | Current conditions and a short forecast for my location |
| Now playing | Track, artist, artwork and progress from the laptop's media player, with play/pause, next, previous |
| Session summary | One line: how many sessions are running, and whether any is waiting for me (tap to open) |

### 2. Usage

My Claude limits, so I know when an account is close to its limit.

| Item | Detail |
|---|---|
| Per account | Current session and weekly limits as rings or bars, with reset times |
| Burn rate | "At this pace: full in 1 d 5 h" style forecast |
| Which to use | A hint when one account is near its limit and another has room |

### 3. Sessions (the main screen)

Every Claude Code session on the laptop, managed and worked in from the deck.

**Session list**

| Item | Detail |
|---|---|
| All sessions | Terminal (tmux), VS Code extension and background sessions, grouped by project |
| Live state | Thinking, running a tool, editing, waiting for approval, waiting for input, finished, idle |
| Where it runs | A badge: terminal, VS Code, background, or started from the deck |
| Attention first | Sessions waiting for me sort to the top, with a sound and a highlight |
| Account and model | Which account and model each session uses |

**Inside a session**

| Item | Detail |
|---|---|
| Live conversation | Replies stream as they are written; tool calls as compact rows; edits as diffs |
| Input box | Type a message and send it into the running session |
| Mic | Dictate a message with the device's speech recognition |
| Approvals | Permission cards with Allow, Always allow and Deny, and the full command or diff first |
| Questions | Claude's multiple-choice questions as tappable options |
| Interrupt | Stop the current turn |
| Slash commands | `/` suggests the session's commands and skills |
| Subagents | Running agents and their activity under the session |

**Starting and resuming**

| Item | Detail |
|---|---|
| New session | Pick project, account, model and permission mode, then send the first prompt |
| Resume | Open any past session and continue it |

## Later features

### More screens

Ideas from PhoneBox and my own wishes, added one screen or widget at a time:

- PC stats: CPU, RAM, disks, network, top processes
- GitHub: PRs waiting for my review, my PRs with CI status
- Dev servers: start and stop `npm run dev` and similar per project, with logs
- Website status: whether my sites and APIs are up
- Control buttons: open apps or URLs, run scripts, mute the mic, per-app volume
- Calendar, notes, checklist, pomodoro timer
- Notifications from my own scripts through a webhook
- Git view per project: status, diff, recent commits

### Phone and tablet together

The tablet shows the full deck. The phone becomes a small companion: big Allow/Deny buttons, the state of the
current session, and a sound for each event.

## Not in scope

- Working away from home. That is Ultron's job.
- Any cloud service, account or telemetry.
- iOS.
- Re-implementing Claude Code features in the app.
