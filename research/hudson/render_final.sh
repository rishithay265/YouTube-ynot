#!/usr/bin/env bash
# Final render of the Hudson film: 1920x1080, 30 fps, H.264 CRF 16, in 600-frame chunks (each under the shared render
# lock, resumable: finished chunks are skipped), then concat, mux the mix as AAC 320k with +faststart.
#   research/hudson/render_final.sh <scratchpad dir> [FROM_FRAME] [TO_FRAME]   (a sub-range renders chunks only)
set -euo pipefail
SP="$1"
cd "$(dirname "$0")/../.."
LEN=$(node -e "const t=require('./src/episodes/hudson/timing.json');console.log(Math.round(t.duration*30))")
FROM="${2:-0}"; TO="${3:-$((LEN - 1))}"
LOCK="$SP/render.lock"; BUN="$SP/hbundle"; CH="out/hudson/chunks"
export CHROME="$SP/chrome.sh" PUBDIR="$SP/hpub" SCALE=1 CRF="${CRF:-16}" CONC="${CONC:-3}"
mkdir -p "$CH"
[ -f "$BUN/index.html" ] || flock "$LOCK" node research/hudson/render.mjs bundle "$BUN"
for ((a = FROM; a <= TO; a += 600)); do
  b=$((a + 599)); [ $b -gt $((LEN - 1)) ] && b=$((LEN - 1))
  f="$CH/c$(printf %05d $a).mp4"
  [ -f "$f" ] && continue
  flock "$LOCK" node research/hudson/render.mjs chunk "$BUN" $a $b "$f"
done
[ "$FROM" = 0 ] && [ "$TO" = $((LEN - 1)) ] || { echo "chunks $FROM-$TO done"; exit 0; }
ls "$CH"/c*.mp4 | sed "s|^|file '$PWD/|; s|$|'|" > "$CH/list.txt"
OUT=out/hudson/miracle-on-the-hudson.mp4
ffmpeg -v error -y -f concat -safe 0 -i "$CH/list.txt" -i public/hudson/mix.wav \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$OUT"
echo "done: $OUT"
