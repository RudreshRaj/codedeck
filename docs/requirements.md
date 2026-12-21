# Requirements

The rules every technical decision is checked against.

## Lightweight

The laptop already runs Hyprland, VS Code, Chrome and several Claude Code sessions.

| Part | Budget |
|---|---|
| Laptop service, idle | Under 50 MB RAM (proportional share, as in `smaps`), near 0% CPU |
| Laptop service, streaming a busy session | Under 100 MB RAM |
| Hooks | Start and exit in a few milliseconds; never block Claude Code for more than a short timeout |
| Device app | Smooth on an old phone and tablet with little RAM |

- No polling loops where a file watch or an event will do.
- Read transcripts incrementally (from the last read position), never whole files on each change.
- Send the device only what the visible screen needs.

## Elegant UI

- Calm, polished, consistent: one design system (colour, type, spacing, radius, motion tokens) used everywhere.
- Smooth 60 fps motion for page swipes, list changes and streaming text.
- Dark by default. Themes later, possibly following the laptop's wallpaper theme.
- Stays good-looking on an old, low-resolution screen.
- Always-on friendly: a dim or night mode, and protection against screen burn-in.

## Responsive

- One app for phone and tablet. Layouts adapt to size and orientation: one column on a phone in portrait,
  several panels side by side on a tablet in landscape.
- Phone first, but no screen may be designed in a way that cannot grow to a tablet.

## Extensible screens

- The app is a shell that hosts **screens**. Each screen is a self-contained module: its layout for phone and
  tablet, the data it subscribes to, and its actions.
- The laptop service is a set of **providers** (sessions, usage, media, weather, system stats…). A screen asks
  for data by name; it never knows how a provider gets it.
- Adding a screen or provider never requires changing another one.
- Which pages appear and in what order is configuration, not code.

## Connection and security

- Device and laptop on the same Wi-Fi; USB as an option later.
- Pair once by QR code; each device gets its own revocable key.
- The laptop service listens only on the home network or localhost, never the internet.
- Sending input to a session is powerful: only paired devices can do it.

## Reliability

- The deck reconnects by itself when the laptop wakes or the network returns.
- If the deck is closed or away, Claude Code behaves exactly as without it.
- Updating Claude Code must not silently break the deck: the transcript reader and hook formats are isolated and
  tested.

## Coexistence

- Runs alongside Ultron without conflict: its own port, its own hook entries, its own config folder.
