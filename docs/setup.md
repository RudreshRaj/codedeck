# Setup

## Laptop

```sh
npm install
npm run build                     # builds the deck the phone loads
./scripts/install-service.sh      # runs the service now and at every login
```

Open the ports to the home network only (once): 7480 is the deck over HTTPS, 7482 only hands out the certificate.

```sh
sudo ufw allow from 192.168.0.0/16 to any port 7480,7482 proto tcp comment 'CodeDeck'
sudo ufw allow from 10.0.0.0/8 to any port 7480,7482 proto tcp comment 'CodeDeck'
```

These cover the usual home network ranges, so the rules keep working when the laptop's address changes.

## Connect an Android device over adb (recommended)

No certificate and no QR code. The device reaches the deck at `localhost` through adb, which browsers treat as
secure, so installing as an app, keeping the screen on and the mic all work.

1. On the laptop, once: `sudo apt install adb scrcpy`.
2. On the device, once: Settings › About › tap **Build number** 7 times, then Settings › Developer options ›
   **USB debugging** on.
3. Connect it by USB and accept **Allow USB debugging** (tick **Always allow from this computer**).
4. `npm run connect -- wifi` switches it to Wi-Fi adb (the cable can go), links it, opens the deck and pairs it.
   Without `-- wifi` it stays on USB.
5. In Chrome on the device: menu (⋮) › **Install app**.

The laptop service re-links adb devices by itself whenever they appear (cable plugged in, device restarted), so
`npm run connect` is only needed for pairing. Turn on Developer options › **Stay awake** so the screen stays on
while charging.

`scrcpy` shows and controls the device's screen from the laptop, handy with a broken touchscreen. Wi-Fi adb is
switched off when the device restarts, and needs the router to let Wi-Fi devices reach each other; USB is the
reliable link for a device that sits on the desk.

## Connect a phone over Wi-Fi with a certificate

1. Device and laptop on the same Wi-Fi.
2. On the laptop, in this folder: `npm run pair`. A QR code appears.
3. Scan it with the device's camera and open the link in Chrome. A setup page opens.
4. First time only: tap **Download certificate**, then install it from Settings (search "certificate") › Install a
   certificate › **CA certificate** (called **Security certificate** on some tablets). Name it CodeDeck, choose
   **VPN and apps** if asked. Then close Chrome completely and reopen the page.
5. When the page says the certificate is installed, tap **Open CodeDeck**. The deck opens and pairs.
6. In Chrome's menu (⋮), choose **Install app** (or **Add to Home screen**). The deck then opens full screen from
   its own icon, and keeps the screen on while it is open.

The code works once and expires in 5 minutes; run `npm run pair` again for another device.

## Approvals on the deck

`npm run hooks -- install` adds CodeDeck's hooks to `~/.claude/settings.json` (a backup is kept as
`settings.json.codedeck.bak`; nothing else in the file changes). Sessions started or restarted after that
send their permission requests and questions to the deck as cards. The terminal still asks at the same time:
whichever answers first wins, and a card answered in the terminal disappears from the deck.

When no deck is connected, or the laptop service is not running, the hooks answer nothing and Claude Code
asks in the terminal as usual. `npm run hooks -- remove` takes them out again.

Typing into a session from the deck works for sessions in tmux (as `dev` starts them) and in kitty windows.
For kitty, remote control must be on in `~/.config/kitty/kitty.conf`, and only windows opened after that are reached:

```
allow_remote_control socket-only
listen_on unix:${XDG_RUNTIME_DIR}/kitty-{kitty_pid}
```

## Launch page buttons

The Launch page's buttons are in `~/.config/codedeck/launcher.json`, made with a starting set of installed apps
and controls the first time. The deck picks up changes to the file at once. A tap opens an app, or brings it
forward if it is already open; holding opens another window. Button kinds:

```json
{ "sections": [
  { "title": "Apps", "buttons": [{ "app": "google-chrome" }, { "app": "kitty", "label": "Terminal" }] },
  { "title": "Controls", "buttons": [{ "action": "screenshot" }, { "action": "lock" }] },
  { "title": "Links", "buttons": [{ "url": "https://github.com", "label": "GitHub" }] },
  { "title": "Scripts", "buttons": [{ "command": "npm run dev --prefix ~/code/my-app", "label": "My app", "glyph": "terminal" }] }
] }
```

`app` is the .desktop file name without `.desktop`. Actions: screenshot, screenshot-full, lock, mute, mic,
volume-down, volume-up, notifications, dnd, play-pause.

## Dictation

`npm run dictation:install` puts faster-whisper in `~/.local/share/codedeck/whisper` (needs `uv`). The deck records,
the laptop transcribes with the `small.en` model, and the text lands in the session's input box. The model loads
on first use and is let go after 15 minutes without dictation.

## Laptop shortcuts

The service takes commands for the deck at `http://127.0.0.1:7481/deck/<command>`: `next`, `prev`, `mic`,
`page:<n>` and `show:<page>`. Bind them to keys in your desktop, for example in Hyprland:

```
bind = SUPER ALT, right, exec, curl -s -m 2 -X POST http://127.0.0.1:7481/deck/next
bind = SUPER ALT, left, exec, curl -s -m 2 -X POST http://127.0.0.1:7481/deck/prev
bind = SUPER ALT, M, exec, curl -s -m 2 -X POST http://127.0.0.1:7481/deck/mic
bind = SUPER ALT, 1, exec, curl -s -m 2 -X POST http://127.0.0.1:7481/deck/page:1
```

## Command line for the planner, focus and feeds

`node apps/daemon/src/cli.js <command>` works from any terminal, so an agent can run it too:

| Command | What it does |
|---|---|
| `todo add "Call the bank" --due tomorrow` | Add a to-do; also `list`, `done`, `undo`, `edit`, `rm`, `clear-done` |
| `event add "Design sync" --start 2026-12-22T15:00 --minutes 30` | Add an event; also `list`, `edit`, `rm` |
| `focus start --minutes 20 --task "Write tests" --task "Open the PR"` | Start a focus session and show it on the deck; also `status`, `note`, `task`, `end` |
| `feed set ci --title "CI" --value Passing --status ok` | Put a small status card on the Notifications page; also `list`, `rm` |
| `show planner` | Switch the deck to a page |

## Everyday commands

| Command | What it does |
|---|---|
| `npm run connect [-- wifi]` | Link an adb device, open the deck on it and pair it |
| `npm run pair` | QR code to pair a device over Wi-Fi with a certificate |
| `npm run devices` | List paired devices |
| `npm run devices -- rename <id> <name>` | Rename a device |
| `npm run devices -- revoke <id>` | Unpair a device |
| `npm run hooks [-- install \| remove]` | Check, add or remove the Claude Code hooks for approvals |
| `npm run build` | Rebuild the deck after changing it (then reload the phone) |
| `systemctl --user restart codedeck` | Restart the service after changing it |
| `journalctl --user -u codedeck -f` | Service logs |
| `npm run dev:deck` | Deck with hot reload at `http://<laptop>:5173` for development |

## If the phone cannot connect

- Check the service: `systemctl --user status codedeck`.
- Check the firewall rule above, and that the laptop's address has not changed (`npm run pair` always prints the
  current one).
- Some routers isolate Wi-Fi devices from each other ("AP isolation" or "client isolation"); turn it off for the
  home network.
