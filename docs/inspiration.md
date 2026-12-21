# Inspiration

Two existing projects shape CodeDeck. Neither is changed by it.

## Ultron (my own)

Private repository `RudreshRaj/ultron`. "Claude Code on my laptop, in my pocket." An Android app (Expo, React
Native) and a daemon on the laptop (Node, Fastify, WebSocket) that runs the real `claude` CLI per session. Used
over the home network or Tailscale, mainly while travelling. **It stays as it is.**

**What it has**

- QR pairing, automatic reconnect
- Every session across projects and three accounts, including ones started on the PC
- Live streaming replies, tool calls as rows, edits as diffs
- Permission cards with Deny, Always and Allow, with the full diff first
- Account, model and permission mode per message
- Voice dictation, image attachments, `/` commands
- Project file browser and viewer, tappable file paths in chat
- Subagent activity, Claude's questions as options
- Resume a session on the PC with `claude --resume <id>`, and the other way round

**What it cannot do:** see or control a session that is live in a terminal at the same time (handoff only). It
is a phone app in portrait, built for Windows on the laptop side.

**What CodeDeck takes:** the session and chat experience as the bar to meet: streaming, tool rows, diffs,
permission cards, questions, voice, accounts. The approach of running real Claude Code, never a copy.

## PhoneBox (open source)

`github.com/ersinkoc/phonebox`, MIT license, about 18,800 stars (December 2026). Turns an old Android phone into
a desk panel for Windows, Linux and macOS: 167 widgets, 36 templates, a browser-based layout editor, USB or Wi-Fi,
no account or cloud. Laptop agent in .NET; phone app in Kotlin with a WebView and plain JavaScript widgets.

**What it has**

- Live view of Claude Code sessions run in my own terminal, through hooks
- Allow and Deny for those sessions' prompts from the phone; the terminal still works if I don't answer
- "Only when I am away" (after a minute without keyboard or mouse)
- Reply when Claude Code finishes a turn (`Stop` hook)
- Usage limits with reset times and burn-rate forecasts
- Activity state per session (reading, editing, testing), with sounds for finished and needs approval
- Many screens: PC stats, GitHub PRs and CI, now playing, clock, weather, calendar, notes, timers, dev-server
  buttons, website status, Home Assistant, webhooks
- Tablet and landscape layouts, always-on panel mode, OLED burn-in protection, volume keys to switch pages

**What it cannot do:** start sessions, hold a full chat, show diffs, switch account or model.

**What CodeDeck takes:** the desk-panel idea, hooks for terminal sessions, "only when away", usage forecasts,
sounds, page switching, burn-in protection, and its screens as a catalogue of ideas for later.

## Side by side

| | Ultron | PhoneBox | CodeDeck |
|---|---|---|---|
| Purpose | Remote control while away | Desk panel with widgets | Desk panel with full session control |
| Sees terminal sessions live | No | Yes | Yes |
| Chats in running sessions | Its own sessions only | Reply at turn end only | Yes (tmux sessions) |
| Diffs, tool rows, questions | Yes | Summary only | Yes |
| Voice input | Yes | No | Yes |
| Usage forecast | Partial | Yes | Yes |
| Everyday screens | No | Yes | Yes |
| Phone and tablet layouts | Phone | Both | Both |
