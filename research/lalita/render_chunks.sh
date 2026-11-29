#!/usr/bin/env bash
# Render LalitaFilm in resumable chunks (video only), then join them and add the mix.
#   bash research/lalita/render_chunks.sh <chrome-executable>
# Re-running skips finished chunks, so an interrupted render continues where it stopped.
set -e
cd "$(dirname "$0")/../.."
BROWSER="$1"
LEN=$(python3 -c "import json;print(json.load(open('src/episodes/lalita/timeline.json'))['len'])")
STEP=4000
D=out/lalita/chunks; mkdir -p "$D"
for ((a=0; a<LEN; a+=STEP)); do
  b=$((a+STEP-1)); [ $b -ge $LEN ] && b=$((LEN-1))
  f=$(printf "%s/c%05d.mp4" "$D" $a)
  [ -s "$f" ] && continue
  echo "chunk $a-$b"
  npx remotion render src/index.ts LalitaFilm "$f.part.mp4" --frames=$a-$b --muted --codec=h264 --crf=17 \
      --concurrency=4 --browser-executable="$BROWSER" --log=error
  mv "$f.part.mp4" "$f"
done
ls "$D"/c*.mp4 | sed "s|^|file '$PWD/|; s|$|'|" > "$D/list.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$D/list.txt" -i public/lalita/mix.wav -map 0:v -map 1:a -c:v copy \
    -c:a aac -b:a 320k -movflags +faststart -shortest out/lalita/lalita-sahasranamam.mp4
echo DONE
