#!/bin/bash
# Check frames for the Tirumala film:  research/tirumala/stills.sh <entry.tsx> <compositionId> <outDir> <t1,t2,...> [scale=0.5]
# Up to TIRUMALA_SLOTS runs at once (default 3). Each slot has its own lock (out/.render.lock.N) and its own slim
# public folder (out/tirumala/pubN: hard links of this film's files and the fonts). A full film render must hold every slot.
cd "$(dirname "$0")/../.." || exit 1
mkdir -p out/tirumala
export TIRUMALA_CHROME="${TIRUMALA_CHROME:-/tmp/claude-0/s/127804479880/scratchpad/chrome.sh}"
[ -x "$TIRUMALA_CHROME" ] || unset TIRUMALA_CHROME
SLOTS="${TIRUMALA_SLOTS:-3}"
got=""
while [ -z "$got" ]; do
  for i in $(seq 1 "$SLOTS"); do
    exec 9>"out/.render.lock.$i"
    if flock -n 9; then got=$i; break; fi
  done
  [ -z "$got" ] && sleep 1
done
P="out/tirumala/pub$got"
rm -rf "$P" && mkdir -p "$P/padmanabha"
cp -al public/tirumala "$P/tirumala" && cp -al public/padmanabha/fonts "$P/padmanabha/fonts"
TIRUMALA_PUBLIC="$P" node research/tirumala/stills.mjs "$@"
