#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
PORT="${SCP_PORT:-8697}"
python3 -m http.server "$PORT" --bind 127.0.0.1 >/tmp/scpcb-r4-qa-http.log 2>&1 &
PID=$!
trap 'kill "$PID" 2>/dev/null || true' EXIT INT TERM
sleep .6
SCP_URL="http://127.0.0.1:$PORT" python3 -u tests/browser_test.py
