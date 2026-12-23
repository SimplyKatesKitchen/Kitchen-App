#!/usr/bin/env bash
set -euo pipefail
dir="${HOME}/.cache/firebase/emulators"
mkdir -p "$dir"
jar="$dir/cloud-firestore-emulator-v1.19.8.jar"
if ! test -s "$jar"; then
  curl --fail --location --retry 3 --max-time 120 "https://storage.googleapis.com/firebase-preview-drop/emulator/$(basename "$jar")" -o "$jar"
fi
echo "9d43599ed6151199e8d604dc87fac51218e49e5f3a48519b1ae560bbe5e3382d  $jar" | sha256sum -c -
if curl -s --max-time 1 http://127.0.0.1:8282 >/dev/null; then echo "Port 8282 already occupied";exit 1;fi
log=$(mktemp)
java -jar "$jar" --host 127.0.0.1 --port 8282 --project_id demo-kate --rules firestore.rules >"$log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -f "$log"' EXIT
for n in {1..45};do
  kill -0 "$pid" || { cat "$log";exit 1; }
  if curl -fs http://127.0.0.1:8282 >/dev/null; then break;fi
  sleep 1
done
curl -fs http://127.0.0.1:8282 >/dev/null
node checks/batch.mjs
node --import tsx checks/recovery.mts
