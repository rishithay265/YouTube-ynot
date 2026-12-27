#!/bin/bash
# Join the rendered chunks and add the final mix:  research/puri/join_film.sh
# Reads out/puri/chunks/cNNN.mp4 (from render_film.sh) and out/puri/mix-final.wav.
# Writes out/puri/puri-film-master.mp4: the video stream is copied as rendered, sound is AAC 320k.
cd "$(dirname "$0")/../.." || exit 1
CH="${1:-900}"
TOTAL=$(python3 -c "import json;print(json.load(open('src/episodes/puri/timeline/meta.json'))['len'])")
MIX=out/puri/mix-final.wav
OUT=out/puri/puri-film-master.mp4
LIST=out/puri/chunks/list.txt
: > "$LIST"; n=0; bad=0
for ((f=0; f<TOTAL; f+=CH)); do
  l=$((f+CH-1)); [ $l -ge $TOTAL ] && l=$((TOTAL-1)); want=$((l-f+1))
  c=$(printf 'out/puri/chunks/c%03d.mp4' $n)
  have=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$c" 2>/dev/null | tr -dc 0-9)
  if [ "$have" != "$want" ]; then echo "MISSING or short: $c (have '${have}', want $want)"; bad=1; fi
  echo "file '$(basename "$c")'" >> "$LIST"
  n=$((n+1))
done
[ $bad = 1 ] && { echo "not joining"; exit 1; }
[ -f "$MIX" ] || { echo "no $MIX (run build.py --mix and move public/puri/mix.wav there)"; exit 1; }
ffmpeg -v error -y -f concat -safe 0 -i "$LIST" -i "$MIX" -map 0:v:0 -map 1:a:0 \
  -c:v copy -c:a aac -b:a 320k -ar 48000 -movflags +faststart -shortest "$OUT" || exit 1
ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_name,nb_frames,r_frame_rate,width,height -of default=nw=1 "$OUT"
