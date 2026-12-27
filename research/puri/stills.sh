#!/bin/bash
# Check frames for the Puri film, one render at a time (shared lock).
#   research/puri/stills.sh <entry.tsx> <compositionId> <outDir> <t1,t2,...> [scale=0.5]
# Example: research/puri/stills.sh src/episodes/puri/entries/s03.entry.tsx PuriSeg /tmp/x 412.5,418 0.5
cd "$(dirname "$0")/../.." || exit 1
mkdir -p out
export PURI_CHROME="${PURI_CHROME:-/tmp/claude-0/s/127804479880/scratchpad/chrome.sh}"
[ -x "$PURI_CHROME" ] || unset PURI_CHROME
(flock 9
 # slim public folder: hard links, so it costs no disk space
 rm -rf out/puri/pub && mkdir -p out/puri/pub/padmanabha
 cp -al public/puri out/puri/pub/puri && cp -al public/padmanabha/fonts out/puri/pub/padmanabha/fonts
 PURI_PUBLIC=out/puri/pub node research/puri/stills.mjs "$@") 9>out/.render.lock
