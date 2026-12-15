#!/usr/bin/env bash
set -euo pipefail

dir=${1:-dist}
port=${2:-8788}
base="http://localhost:$port"
log=$(mktemp)

if curl -s -o /dev/null --max-time 2 "$base/" || [[ $? -ne 7 ]]; then
  echo "✗ port $port is already in use; stop that server or pass another port" >&2
  exit 1
fi

npx -y wrangler@4.164.0 pages dev "$dir" --port "$port" >"$log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true; rm -f "$log" "$log.headers" "$log.sw"' EXIT

ready=0
for _ in $(seq 1 90); do
  if ! kill -0 "$server" 2>/dev/null; then
    echo '✗ wrangler pages dev exited:' >&2
    cat "$log" >&2
    exit 1
  fi
  if curl -sf -o /dev/null "$base/"; then
    ready=1
    break
  fi
  sleep 1
done
if [[ $ready != 1 ]]; then
  echo "✗ wrangler pages dev did not answer on $base" >&2
  cat "$log" >&2
  exit 1
fi

fail=0
for route in / '/?panel=mood' '/?panel=care&scenario=thirsty' /settings /settings/check-ins /settings/notifications /settings/devices /sign-in /no/such/page; do
  body=$(curl -s -w '\n%{http_code}' "$base$route")
  code=${body##*$'\n'}
  if [[ $code != 200 || $body != *'<div id="root">'* ]]; then
    echo "✗ $route -> $code, not the app shell"
    fail=1
  else
    echo "✓ $route -> index.html"
  fi
done

sw_body=$(curl -s -D "$log.sw" -w '\n%{http_code}' "$base/sw.js")
sw_code=${sw_body##*$'\n'}
if [[ $sw_code != 200 || $sw_body == *'<div id="root">'* || $sw_body != *notificationclick* ]]; then
  echo "✗ /sw.js -> $sw_code, not the service worker"
  fail=1
elif ! grep -qiE '^content-type:.*javascript' "$log.sw"; then
  echo "✗ /sw.js is not served as JavaScript"
  fail=1
else
  echo "✓ /sw.js -> the service worker"
fi

stale="$base/_expo/static/js/web/removed-by-a-later-deploy.js"
stale_body=$(curl -s -D "$log.headers" -w '\n%{http_code}' "$stale")
stale_code=${stale_body##*$'\n'}
if [[ $stale_code != 200 || $stale_body != *'<div id="root">'* ]]; then
  echo "✗ a missing bundle -> $stale_code, not the app shell"
  fail=1
elif grep -qiE '^cache-control:.*(immutable|max-age=[1-9])' "$log.headers"; then
  echo "✗ the SPA fallback for a missing bundle is cached long-term"
  fail=1
else
  echo "✓ a missing bundle -> index.html, revalidated"
fi

if grep -q 'invalid redirect rule' "$log"; then
  echo '✗ wrangler rejected a _redirects rule:'
  cat "$log"
  fail=1
fi

exit $fail
