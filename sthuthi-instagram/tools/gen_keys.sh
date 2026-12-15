#!/bin/bash
# usage: gen_keys.sh jobs.tsv  (runs 4 at a time)
cd "$(dirname "$0")/.."
G=/root/.claude/plugins/synced/8923a73a-c3ae-44e3-99be-68bf87e392a0_76ea1061-c3f0-4152-b062-9dd719130593/neon-image-gen/skills/generate-image/scripts/generate_image.py
while IFS=$'\t' read -r k refs; do
  [ -f gen/img/$k.png ] && continue
  echo "python3 $G --prompt-file gen/prompts/$k.txt $refs --aspect 9:16 --size 2K -o gen/img/$k.png > gen/img/$k.log 2>&1"
done < "$1" | xargs -P 4 -I{} bash -c "{}"
echo DONE
