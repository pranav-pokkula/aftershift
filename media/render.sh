#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
hf=${HYPERFRAMES_BIN:-hyperframes}
export HYPERFRAMES_NO_TELEMETRY=1
out=.private/film
mkdir -p "$out"
python3 media/compose.py
"$hf" lint media/composition > "$out/lint.log"
"$hf" check media/composition > "$out/check.log" 2>&1
"$hf" snapshot media/composition --at 4,31,74,98,140,170 --no-end --describe false -o "$out/snapshots" > "$out/snapshot.log" 2>&1
"$hf" render media/composition --fps 30 --workers 3 --quality standard -o "$out/picture.mp4" > "$out/render.log" 2>&1
bash media/finish.sh
