#!/bin/bash
# Join the rendered chunks and add the final mix:  research/tirumala/join_film.sh [hevc]
# Reads out/tirumala/chunks/cNNN.mp4 (from render_film.sh) and out/tirumala/mix-final.wav.
# Writes out/tirumala/tirumala-film-master.mp4: the video stream is copied as rendered, sound is AAC 320k.
# With "hevc": reads out/tirumala/hevc/cNNN.mp4 (from hevc_chunks.sh) and writes out/tirumala/tirumala-film-upload.mp4 (sound AAC 192k).
cd "$(dirname "$0")/../.." || exit 1
CH=900; DIR=out/tirumala/chunks; OUT=out/tirumala/tirumala-film-master.mp4; ABR=320k; TAG=""
[ "$1" = "hevc" ] && { DIR=out/tirumala/hevc; OUT=out/tirumala/tirumala-film-upload.mp4; ABR=192k; TAG="-tag:v hvc1"; }
TOTAL=$(python3 -c "import json;print(json.load(open('src/episodes/tirumala/timeline/meta.json'))['len'])")
MIX=out/tirumala/mix-final.wav
LIST=$DIR/list.txt
: > "$LIST"; n=0; bad=0
for ((f=0; f<TOTAL; f+=CH)); do
  l=$((f+CH-1)); [ $l -ge $TOTAL ] && l=$((TOTAL-1)); want=$((l-f+1))
  c=$(printf "$DIR/c%03d.mp4" $n)
  have=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$c" 2>/dev/null | tr -dc 0-9)
  if [ "$have" != "$want" ]; then echo "MISSING or short: $c (have '${have}', want $want)"; bad=1; fi
  echo "file '$(basename "$c")'" >> "$LIST"
  n=$((n+1))
done
[ $bad = 1 ] && { echo "not joining"; exit 1; }
[ -f "$MIX" ] || { echo "no $MIX (run build.py --mix and move public/tirumala/mix.wav there)"; exit 1; }
ffmpeg -v error -y -f concat -safe 0 -i "$LIST" -i "$MIX" -map 0:v:0 -map 1:a:0 \
  -c:v copy $TAG -c:a aac -b:a $ABR -ar 48000 -movflags +faststart "$OUT" || exit 1
ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_name,nb_frames,r_frame_rate,width,height -of default=nw=1 "$OUT"
