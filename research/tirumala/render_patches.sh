#!/bin/bash
# Render only the listed stretches of the Tirumala film again:  research/tirumala/render_patches.sh [tabsPerWorker=2] [workers=4]
# Reads out/tirumala/patches/list.txt (one "firstFrame lastFrame" per line) and writes out/tirumala/patches/pFFFFF_LLLLL.mp4 (silent, crf 10).
# Holds every render slot. Finished patches with the right frame count are skipped. Splice them in with splice_patches.py.
cd "$(dirname "$0")/../.." || exit 1
CONC="${1:-2}"; WORKERS="${2:-4}"
export TIRUMALA_CHROME="${TIRUMALA_CHROME:-/tmp/claude-0/s/127804479880/scratchpad/chrome.sh}"
[ -x "$TIRUMALA_CHROME" ] || unset TIRUMALA_CHROME
D=out/tirumala/patches
exec 6>out/.render.lock 7>out/.render.lock.1 8>out/.render.lock.2 9>out/.render.lock.3
flock 6; flock 7; flock 8; flock 9
P=out/tirumala/pubF; rm -rf "$P" && mkdir -p "$P/padmanabha"
cp -al public/tirumala "$P/tirumala" && cp -al public/padmanabha/fonts "$P/padmanabha/fonts"
export TIRUMALA_PUBLIC="$P" TIRUMALA_CRF=10
export TIRUMALA_BUNDLE=$(node research/tirumala/bundle.mjs src/tirumala.entry.tsx | tail -1)
echo "bundle $TIRUMALA_BUNDLE  $(wc -l < $D/list.txt) patches  $(date -u +%H:%M:%S)"
rm -rf $D/.claim-*
worker() {
  local f l want out have ok try
  while read -r f l; do
    want=$((l-f+1)); out=$(printf "$D/p%05d_%05d.mp4" $f $l)
    if [ -f "$out" ]; then
      have=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out" 2>/dev/null | tr -dc 0-9)
      [ "$have" = "$want" ] && continue
    fi
    mkdir "$D/.claim-$f" 2>/dev/null || continue
    ok=0
    for try in 1 2; do
      node research/tirumala/render.mjs src/tirumala.entry.tsx TirumalaFilm "$out.part.mp4" $f $l $CONC 2>&1 < /dev/null | grep -E "^done|rror"
      have=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out.part.mp4" 2>/dev/null | tr -dc 0-9)
      if [ "$have" = "$want" ]; then mv "$out.part.mp4" "$out"; ok=1; break; fi
      echo "retry $out (try $try)"
    done
    [ $ok = 1 ] && echo "patch $out w$1 $(date -u +%H:%M:%S)" || echo "FAILED $out"
  done < $D/list.txt
}
for w in $(seq 1 "$WORKERS"); do worker $w & sleep 5; done
wait
fail=$(grep -c "^FAILED" $D/render.log 2>/dev/null)
rm -rf $D/.claim-* "$TIRUMALA_BUNDLE"
echo "ALL DONE fail=$fail $(date -u +%H:%M:%S)"
