#!/bin/bash
# Resumable full-quality render of a Clone and Run episode.
#   CHROME=/path/to/chrome clone-and-run/tools/render_episode.sh E01
# Renders video-only chunks of 3000 frames (finished chunks are skipped on re-run, so a restart
# loses at most one chunk), then concatenates them losslessly and muxes the loudness-normalised
# mix.wav once as AAC 320k. Never run two renders at the same time.
set -u
ID=${1:?episode id, e.g. E01}
cd "$(dirname "$0")/../.."
OUT=clone-and-run/out/$ID/chunks; mkdir -p "$OUT"; rm -f "$OUT/list.tmp"
CH=${CHROME:+--browser-executable=$CHROME}
N=$(python3 -c "import json,math;print(math.ceil(json.load(open('public/clonerun/$ID/timeline.json'))['duration']*30))")
echo "frames $N"
i=0
for ((s=0; s<N; s+=3000)); do
  e=$((s+2999)); [ $e -ge $N ] && e=$((N-1))
  f=$(printf "%s/c%02d.mp4" "$OUT" $i)
  if [ ! -s "$f.done" ]; then
    echo "chunk $i $s-$e start $(date +%T)"
    npx remotion render src/index.ts "CloneRun$ID" "$f" --props="{\"id\":\"$ID\"}" --frames=$s-$e \
      --codec h264 --crf 16 --jpeg-quality 95 --muted $CH --log=error || { echo "chunk $i FAILED"; exit 1; }
    echo ok > "$f.done"; rm -rf /tmp/remotion-webpack-bundle-* /tmp/remotion-v4*-assets* 2>/dev/null
  fi
  echo "file '$(basename "$f")'" >> "$OUT/list.tmp"; i=$((i+1))
done
mv "$OUT/list.tmp" "$OUT/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$OUT/list.txt" -i "public/clonerun/$ID/mix.wav" -map 0:v -map 1:a \
  -c:v copy -c:a aac -b:a 320k -ar 48000 -movflags +faststart -shortest "clone-and-run/out/$ID/CloneAndRun-$ID.mp4" \
  && echo "FINAL OK $(date +%T)"
