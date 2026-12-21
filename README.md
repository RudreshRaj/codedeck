<h1 align="center">CodeDeck</h1>

<p align="center">
  A desk deck for your coding agents. An Android tablet beside the keyboard that shows every Claude Code
  session on the laptop, lets you answer and steer them, and keeps the everyday screens one swipe away.
</p>

<p align="center">
  <img alt="Node 22" src="https://img.shields.io/badge/node-22-5fa04e">
  <img alt="React 19" src="https://img.shields.io/badge/react-19-58c4dc">
  <img alt="Linux" src="https://img.shields.io/badge/laptop-Linux-c084fc">
  <img alt="Android" src="https://img.shields.io/badge/deck-Android%20tablet-3ddc84">
  <img alt="MIT" src="https://img.shields.io/badge/license-MIT-f9a8d4">
</p>

<p align="center">
  <a href="docs/media/codedeck-demo.mp4"><img src="docs/media/screens/home.webp" alt="CodeDeck home page on a tablet" width="900"></a>
  <br>
  <a href="docs/media/codedeck-demo.mp4"><b>Watch the 90-second tour</b></a>
</p>

## The idea

I run several Claude Code agents at once, in tmux, in kitty and in VS Code, and kept losing track of which one
was waiting for me. I wanted something like an Elgato Stream Deck for that work: a screen that sits on the desk,
shows every session at a glance, pings when one needs an answer, and lets me approve a command, reply or dictate
without leaving what I am doing on the laptop.

[PhoneBox](https://github.com/ersinkoc/phonebox), which turns an old phone into a desk panel, was the spark.
CodeDeck takes that idea and builds it around coding agents first, with the clock, music, calendar and system
screens around them.

This is a personal project I built for my own desk, a bit at a time. It runs on a Samsung Galaxy Tab A next to a
Linux laptop today. Fork it and make it yours: the layout, the pages and the launch keys are all meant to be
changed.

## What it does

| | Page | What you get |
|---|---|---|
| <img src="docs/media/icons/home.svg" width="22"> | **Home** | Clock, weather, now playing, laptop stats, usage and the sessions that are busy |
| <img src="docs/media/icons/sessions.svg" width="22"> | **Sessions** | Every live and recent Claude Code session, its conversation streaming as it happens; type, dictate, send `/` commands or stop it |
| <img src="docs/media/icons/approval.svg" width="22"> | **Claude needs you** | Permission requests and questions as cards: allow once, always allow, or deny with a reason. The terminal can still answer; whichever is first wins |
| <img src="docs/media/icons/usage.svg" width="22"> | **Usage** | The 5-hour window and weekly limit, a forecast of when you run out, tokens by day, hour, model and project |
| <img src="docs/media/icons/launch.svg" width="22"> | **Launch** | Stream Deck style keys: apps, links, scripts and macros, plus laptop controls (screenshot, lock, volume, do not disturb) |
| <img src="docs/media/icons/system.svg" width="22"> | **System** | CPU, memory, GPU, temperature, network, disks and the busiest processes |
| <img src="docs/media/icons/dev.svg" width="22"> | **Dev** | Dev servers with their ports and logs, git state per project, pull requests and their checks |
| <img src="docs/media/icons/focus.svg" width="22"> | **Focus** | A Pomodoro-style timer with its own task list and note, and a do not disturb switch |
| <img src="docs/media/icons/planner.svg" width="22"> | **Planner** | Calendar and to-do list, kept on the laptop |
| <img src="docs/media/icons/music.svg" width="22"> | **Music** | Whatever plays on the laptop (any MPRIS player), with seek, skip and volume |
| <img src="docs/media/icons/notifications.svg" width="22"> | **Notifications** | The laptop's notifications, plus small status feeds you push from scripts |
| <img src="docs/media/icons/ambient.svg" width="22"> | **Ambient** | A dim night clock that takes over when the deck is idle |
| <img src="docs/media/icons/themes.svg" width="22"> | **Pages & settings** | Reorder or hide pages; colours follow the laptop's desktop theme or a built-in palette |

Also:

- <img src="docs/media/icons/mic.svg" width="16"> **Dictation** into any session, transcribed on the laptop with Whisper, offline.
- **Laptop shortcuts** to change the deck's page or start the mic without touching it.
- **A command line** that the agents themselves can use: add to-dos and events, start a focus session with its
  tasks, or switch the deck to a page.

## Screens

| | |
|---|---|
| ![Sessions](docs/media/screens/sessions.webp) | ![Claude needs you](docs/media/screens/approval.webp) |
| ![Usage](docs/media/screens/usage.webp) | ![Launch](docs/media/screens/launch.webp) |
| ![System](docs/media/screens/system.webp) | ![Dev](docs/media/screens/dev.webp) |
| ![Focus](docs/media/screens/focus.webp) | ![Planner](docs/media/screens/planner.webp) |
| ![Music](docs/media/screens/music.webp) | ![Notifications](docs/media/screens/notifications.webp) |
| ![Pages and settings](docs/media/screens/settings.webp) | ![Ambient](docs/media/screens/ambient.webp) |

All the data in these pictures and in the video is made up by the demo mode below.

## Try it without a tablet

```sh
git clone https://github.com/RudreshRaj/codedeck && cd codedeck
npm install
npm run demo
```

Open the link it prints in Chrome, make the window about 1280 x 800, and swipe or use the arrow keys. The demo
runs on its own ports with invented sessions, usage, music and calendar, and changes nothing on your machine.
While it runs, `curl -X POST 127.0.0.1:7581/demo/push` (or `question`, `crash`) plays an event, and
`npm run record` records the tour video and screenshots into `docs/media` (needs Chrome and ffmpeg).

## Set it up for real

What it expects today:

- **Laptop:** Linux with Node 22. Built on Hyprland with swaync; most pages work on any desktop, while the window
  list, laptop shortcuts, theme following and do not disturb use those. Claude Code sessions in **tmux** or
  **kitty** can be typed into from the deck; sessions in VS Code show live and get approvals.
- **Deck:** an Android tablet or phone with Chrome, connected over adb (USB or Wi-Fi). Plain Wi-Fi with a
  certificate works too.
- **Optional:** `playerctl` for music, `uv` for dictation, `gh` for pull requests on the Dev page.

```sh
npm install && npm run build
./scripts/install-service.sh     # runs the laptop service now and at every login
npm run connect -- wifi          # links the tablet over adb, opens the deck and pairs it
npm run hooks -- install         # sends approvals and questions to the deck
npm run dictation:install        # optional: Whisper for the mic
```

Then in Chrome on the tablet: menu, **Install app**. [The setup guide](docs/setup.md) covers each step, the
Wi-Fi route, the launch keys file and troubleshooting.

## How it works

```
 tablet (Chrome, installed as an app)            laptop
 ┌───────────────────────────────┐   WebSocket   ┌───────────────────────────────────────┐
 │ apps/deck  React + Vite       │ ◄───────────► │ apps/daemon  Node                     │
 │ pages subscribe to topics     │  over adb or  │ providers: sessions, approvals,       │
 │ and send actions              │  HTTPS        │ usage, media, system, dev, planner…   │
 └───────────────────────────────┘               │ Claude Code hooks, tmux, kitty, MPRIS │
                                                 └───────────────────────────────────────┘
```

The deck never runs agents itself. It works with the real Claude Code sessions on the laptop: their transcripts
for the conversation, hooks for approvals and questions, and tmux or kitty to type into them. Each page subscribes
to topics, and each topic is a small provider in `apps/daemon/src/providers`, which is the place to start when
adding a page.

| Path | What |
|---|---|
| `apps/daemon` | Laptop service: pairing, WebSocket hub, providers, CLI, demo mode |
| `apps/deck` | The deck (React 19, Vite, plain CSS). The look lives in `src/skins/glass` |
| `packages/protocol` | The message contract shared by both |
| `design/mockups` | The ten design explorations the Glass look was chosen from |
| `docs` | Product notes, decisions, setup and roadmap |

## Where it is going

- More agents next to Claude Code: Codex, Antigravity and others.
- Phone layouts, so a phone can be the deck or a pocket approval pad.
- An easier first setup for other desks, with fewer assumptions about Hyprland and tmux.

## Make your own

Fork it and change anything. Good first changes: your own launch keys in `~/.config/codedeck/launcher.json`, a
new palette, or a new page made of a provider and a screen. Issues and pull requests with ideas are welcome.

## Licence

[MIT](LICENSE)
