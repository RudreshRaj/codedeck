#!/usr/bin/env bash
# Runs the CodeDeck laptop service at login and restarts it if it stops. Run again after moving the folder.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
unit=~/.config/systemd/user/codedeck.service
mkdir -p "$(dirname "$unit")"
cat > "$unit" <<UNIT
[Unit]
Description=CodeDeck laptop service
After=network-online.target

[Service]
WorkingDirectory=$root
ExecStart=$(command -v node) $root/apps/daemon/src/index.js
Restart=on-failure
RestartSec=3

[Install]
WantedBy=default.target
UNIT
systemctl --user daemon-reload
systemctl --user enable --now codedeck.service
systemctl --user restart codedeck.service
echo "CodeDeck service running. Logs: journalctl --user -u codedeck -f"
