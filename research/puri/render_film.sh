#!/bin/bash
# Full render of the Puri film as silent chunks, resumable:  research/puri/render_film.sh [tabsPerWorker=2] [chunkFrames=900] [workers=4]
# Holds every render slot. Finished chunks (out/puri/chunks/cNNN.mp4 with the right frame count) are skipped.
# To redo part of the film, delete those chunk files and run again. Join and add sound with join_film.sh.
cd "$(dirname "$0")/../.." || exit 1
CONC="${1:-2}"; CH="${2:-900}"
export PURI_CHROME="${PURI_CHROME:-/tmp/claude-0/s/127804479880/scratchpad/chrome.sh}"
[ -x "$PURI_CHROME" ] || unset PURI_CHROME
mkdir -p out/puri/chunks
exec 6>out/.render.lock 7>out/.render.lock.1 8>out/.render.lock.2 9>out/.render.lock.3
flock 6; flock 7; flock 8; flock 9
P=out/puri/pubF; rm -rf "$P" && mkdir -p "$P/padmanabha"
cp -al public/puri "$P/puri" && cp -al public/padmanabha/fonts "$P/padmanabha/fonts"
export PURI_PUBLIC="$P"
TOTAL=$(python3 -c "import json;print(json.load(open('src/episodes/puri/timeline/meta.json'))['len'])")
export PURI_BUNDLE=$(node research/puri/bundle.mjs src/puri.entry.tsx | tail -1)
echo "bundle $PURI_BUNDLE total $TOTAL frames, chunk $CH, concurrency $CONC  $(date -u +%H:%M:%S)"
# One browser has a single graphics process, which runs on one core. So the work is split over WORKERS separate
# renders (each its own browser), every worker taking the next unclaimed chunk.
WORKERS="${3:-4}"
rm -rf out/puri/chunks/.claim-*
worker() {
  local n=0 f l want out have ok try
  for ((f=0; f<TOTAL; f+=CH)); do
    l=$((f+CH-1)); [ $l -ge $TOTAL ] && l=$((TOTAL-1)); want=$((l-f+1))
    out=$(printf "out/puri/chunks/c%03d.mp4" $n); n=$((n+1))
    if [ -f "$out" ]; then
      have=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out" 2>/dev/null | tr -dc 0-9)
      [ "$have" = "$want" ] && continue
    fi
    mkdir "out/puri/chunks/.claim-$n" 2>/dev/null || continue
    ok=0
    for try in 1 2; do
      node research/puri/render.mjs src/puri.entry.tsx PuriFilm "$out.part.mp4" $f $l $CONC 2>&1 | grep -E "^done|rror"
      have=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out.part.mp4" 2>/dev/null | tr -dc 0-9)
      if [ "$have" = "$want" ]; then mv "$out.part.mp4" "$out"; ok=1; break; fi
      echo "retry $out (try $try)"
    done
    [ $ok = 1 ] && echo "chunk $out w$1 $(date -u +%H:%M:%S)" || echo "FAILED $out"
  done
}
for w in $(seq 1 "$WORKERS"); do worker $w & sleep 5; done
wait
fail=$(grep -c "^FAILED" out/puri/render.log 2>/dev/null)
rm -rf out/puri/chunks/.claim-*
rm -rf "$PURI_BUNDLE"
echo "ALL DONE fail=$fail $(date -u +%H:%M:%S)"
