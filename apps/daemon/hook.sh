#!/bin/sh
# Claude Code runs this for CodeDeck's hooks: it hands the event to the laptop service and prints its answer.
# If the service is not running, it prints nothing and Claude Code carries on as if there were no hook.
exec curl -s --max-time "${CODEDECK_HOOK_WAIT:-5}" --data-binary @- \
  -H 'Content-Type: application/json' "http://127.0.0.1:${CODEDECK_LOCAL_PORT:-7481}/hook/$1" 2>/dev/null || true
