#!/bin/bash
# Check frames for the Puri film:  research/puri/stills.sh <entry.tsx> <compositionId> <outDir> <t1,t2,...> [scale=0.5]
# Up to PURI_SLOTS runs at once (default 3). Each slot has its own lock (out/.render.lock.N) and its own slim
# public folder (out/puri/pubN: hard links of this film's files and the fonts). A full film render must hold every slot.
cd "$(dirname "$0")/../.." || exit 1
mkdir -p out/puri
export PURI_CHROME="${PURI_CHROME:-/tmp/claude-0/s/127804479880/scratchpad/chrome.sh}"
[ -x "$PURI_CHROME" ] || unset PURI_CHROME
SLOTS="${PURI_SLOTS:-3}"
got=""
while [ -z "$got" ]; do
  for i in $(seq 1 "$SLOTS"); do
    exec 9>"out/.render.lock.$i"
    if flock -n 9; then got=$i; break; fi
  done
  [ -z "$got" ] && sleep 1
done
P="out/puri/pub$got"
rm -rf "$P" && mkdir -p "$P/padmanabha"
cp -al public/puri "$P/puri" && cp -al public/padmanabha/fonts "$P/padmanabha/fonts"
PURI_PUBLIC="$P" node research/puri/stills.mjs "$@"
