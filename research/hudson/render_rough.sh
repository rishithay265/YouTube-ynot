#!/usr/bin/env bash
# Rough cut: cold open + chapter 1 (frames 0..END) at 1440x810 (scale 0.75), in 450-frame chunks (each under the shared render lock),
# then concat and mux the mix. Resumable: finished chunks are skipped.
#   research/hudson/render_rough.sh <scratchpad dir> [END_FRAME]
set -euo pipefail
SP="$1"; END="${2:-3579}"
cd "$(dirname "$0")/../.."
LOCK="$SP/render.lock"; BUN="$SP/hbundle"; CH="out/hudson/rough_chunks"
export CHROME="$SP/chrome.sh" PUBDIR="$SP/hpub" SCALE="${SCALE:-0.75}" CONC="${CONC:-3}"
mkdir -p "$CH"
[ -f "$BUN/index.html" ] || flock "$LOCK" node research/hudson/render.mjs bundle "$BUN"
for ((a = 0; a <= END; a += 450)); do
  b=$((a + 449)); [ $b -gt $END ] && b=$END
  f="$CH/c$(printf %05d $a).mp4"
  [ -f "$f" ] && continue
  flock "$LOCK" node research/hudson/render.mjs chunk "$BUN" $a $b "$f"
done
ls "$CH"/c*.mp4 | sed "s|^|file '$PWD/|; s|$|'|" > "$CH/list.txt"
DUR=$(python3 -c "print(($END + 1) / 30)")
ffmpeg -v error -y -f concat -safe 0 -i "$CH/list.txt" -i public/hudson/mix.wav -t "$DUR" \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -af "afade=t=out:st=$(python3 -c "print($DUR - 1.2)"):d=1.2" \
  -movflags +faststart out/hudson/hudson-rough.mp4
echo "done: out/hudson/hudson-rough.mp4 ($DUR s)"
