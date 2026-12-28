#!/bin/bash
# Make the upload copy of the Tirumala film piece by piece:  research/tirumala/hevc_chunks.sh [crf=25] [jobs=2] [--wait]
# Each 30-second chunk becomes out/tirumala/hevc/cNNN.mp4 (HEVC, limited range, BT.709). A chunk that has a spliced
# version in out/tirumala/chunks_new/ is read from there (chunks listed in out/tirumala/patches/list.txt wait for it).
# Finished pieces are skipped; delete one to redo it. Join with: research/tirumala/join_film.sh hevc
cd "$(dirname "$0")/../.." || exit 1
CRF="${1:-25}"; JOBS="${2:-2}"; WAIT="$3"
TOTAL=$(python3 -c "import json;print(json.load(open('src/episodes/tirumala/timeline/meta.json'))['len'])")
PATCHED=" $(python3 -c "
print(' '.join(str(c) for c in sorted({c for l in open('out/tirumala/patches/list.txt') if l.strip() for c in range(int(l.split()[0])//900, int(l.split()[1])//900+1)})))" 2>/dev/null) "
one() {
  local n=$1 src out want have
  out=$(printf out/tirumala/hevc/c%03d.mp4 $n)
  want=$(( TOTAL - n*900 )); [ $want -gt 900 ] && want=900
  have=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out" 2>/dev/null | tr -dc 0-9)
  [ "$have" = "$want" ] && return 0
  src=$(printf out/tirumala/chunks/c%03d.mp4 $n)
  case "$PATCHED" in *" $n "*) [ -d out/tirumala/chunks_v1 ] || src=$(printf out/tirumala/chunks_new/c%03d.mp4 $n);; esac
  [ -f "$src" ] || return 1
  ffmpeg -v error -y -i "$src" -an -vf "scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p" \
    -c:v libx265 -preset medium -crf "$CRF" -tag:v hvc1 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
    -x265-params "log-level=error:pools=2:keyint=60:min-keyint=30:colorprim=bt709:transfer=bt709:colormatrix=bt709:range=limited" "$out.part.mp4" < /dev/null \
    && mv "$out.part.mp4" "$out" && echo "hevc c$n $(stat -c %s "$out") $(date -u +%H:%M:%S)"
}
export -f one; export TOTAL PATCHED CRF
N=$(( (TOTAL + 899) / 900 ))
while :; do
  seq 0 $((N-1)) | xargs -P "$JOBS" -I{} bash -c 'one {}' 
  done=$(ls out/tirumala/hevc/c*.mp4 2>/dev/null | grep -vc part)
  [ "$done" -ge "$N" ] && break
  [ "$WAIT" = "--wait" ] || break
  sleep 30
done
echo "hevc pieces: $(ls out/tirumala/hevc/c*.mp4 | grep -vc part) of $N  $(date -u +%H:%M:%S)"
