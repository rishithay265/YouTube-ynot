#!/bin/bash
# Full render of the Tirumala film as silent chunks, resumable:  research/tirumala/render_film.sh [tabsPerWorker=2] [chunkFrames=900] [workers=4]
# Holds every render slot. Finished chunks (out/tirumala/chunks/cNNN.mp4 with the right frame count) are skipped.
# To redo part of the film, delete those chunk files and run again. Join and add sound with join_film.sh.
cd "$(dirname "$0")/../.." || exit 1
CONC="${1:-2}"; CH="${2:-900}"
export TIRUMALA_CHROME="${TIRUMALA_CHROME:-/tmp/claude-0/s/127804479880/scratchpad/chrome.sh}"
[ -x "$TIRUMALA_CHROME" ] || unset TIRUMALA_CHROME
mkdir -p out/tirumala/chunks
exec 6>out/.render.lock 7>out/.render.lock.1 8>out/.render.lock.2 9>out/.render.lock.3
flock 6; flock 7; flock 8; flock 9
P=out/tirumala/pubF; rm -rf "$P" && mkdir -p "$P/padmanabha"
cp -al public/tirumala "$P/tirumala" && cp -al public/padmanabha/fonts "$P/padmanabha/fonts"
export TIRUMALA_PUBLIC="$P"
TOTAL=$(python3 -c "import json;print(json.load(open('src/episodes/tirumala/timeline/meta.json'))['len'])")
export TIRUMALA_BUNDLE=$(node research/tirumala/bundle.mjs src/tirumala.entry.tsx | tail -1)
echo "bundle $TIRUMALA_BUNDLE total $TOTAL frames, chunk $CH, concurrency $CONC  $(date -u +%H:%M:%S)"
# One browser has a single graphics process, which runs on one core. So the work is split over WORKERS separate
# renders (each its own browser), every worker taking the next unclaimed chunk.
WORKERS="${3:-4}"
rm -rf out/tirumala/chunks/.claim-*
worker() {
  local n=0 f l want out have ok try
  for ((f=0; f<TOTAL; f+=CH)); do
    l=$((f+CH-1)); [ $l -ge $TOTAL ] && l=$((TOTAL-1)); want=$((l-f+1))
    out=$(printf "out/tirumala/chunks/c%03d.mp4" $n); n=$((n+1))
    if [ -f "$out" ]; then
      have=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out" 2>/dev/null | tr -dc 0-9)
      [ "$have" = "$want" ] && continue
    fi
    mkdir "out/tirumala/chunks/.claim-$n" 2>/dev/null || continue
    ok=0
    for try in 1 2; do
      node research/tirumala/render.mjs src/tirumala.entry.tsx TirumalaFilm "$out.part.mp4" $f $l $CONC 2>&1 | grep -E "^done|rror"
      have=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out.part.mp4" 2>/dev/null | tr -dc 0-9)
      if [ "$have" = "$want" ]; then mv "$out.part.mp4" "$out"; ok=1; break; fi
      echo "retry $out (try $try)"
    done
    [ $ok = 1 ] && echo "chunk $out w$1 $(date -u +%H:%M:%S)" || echo "FAILED $out"
  done
}
for w in $(seq 1 "$WORKERS"); do worker $w & sleep 5; done
wait
fail=$(grep -c "^FAILED" out/tirumala/render.log 2>/dev/null)
rm -rf out/tirumala/chunks/.claim-*
rm -rf "$TIRUMALA_BUNDLE"
echo "ALL DONE fail=$fail $(date -u +%H:%M:%S)"
