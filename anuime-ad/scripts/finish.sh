#!/bin/sh
# Loudness-normalises the Remotion render to -14 LUFS (TP -1) and writes the deliverables:
#   out/anuime-ad-master.mov  ProRes 422 HQ + 24-bit PCM
#   out/anuime-ad.mp4         H.264 High, CRF 16, AAC 320k, faststart
#   out/anuime-ad-poster.png  end card frame
set -e
cd "$(dirname "$0")/.."
IN=out/raw-prores.mov
M=$(ffmpeg -hide_banner -i "$IN" -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
v() { echo "$M" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
AF="loudnorm=I=-14:TP=-1:LRA=11:measured_I=$(v input_i):measured_TP=$(v input_tp):measured_LRA=$(v input_lra):measured_thresh=$(v input_thresh):offset=$(v target_offset):linear=true,aresample=48000"
ffmpeg -y -v error -i "$IN" -map 0:v -map 0:a -c:v copy -af "$AF" -c:a pcm_s24le -max_muxing_queue_size 99999 out/anuime-ad-master.mov
ffmpeg -y -v error -i "$IN" -i out/anuime-ad-master.mov -map 0:v -map 1:a -c:v libx264 -profile:v high -preset slow -crf 16 -pix_fmt yuv420p \
  -c:a aac -b:a 320k -movflags +faststart -max_muxing_queue_size 99999 out/anuime-ad.mp4
ffmpeg -y -v error -ss 29.2 -i "$IN" -frames:v 1 out/anuime-ad-poster.png
node scripts/srt.mjs
for f in out/anuime-ad-master.mov out/anuime-ad.mp4; do
  echo "$f frames=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 $f) $(ffmpeg -hide_banner -i $f -af ebur128=peak=true -f null - 2>&1 | grep -E '^\s+(I|Peak):' | tr -s ' ' | tr '\n' ' ')"
done
