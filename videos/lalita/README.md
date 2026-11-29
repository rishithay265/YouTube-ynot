# Śrī Lalitā Sahasranāmam: master video in 6 parts

The full render (32:08, 1920×1080, 30 fps, H.264 CRF 17, AAC 320 kb/s, −14 LUFS) split without re-encoding into 6 parts
(each under the 400 MB transfer limit). Join them in order 1 → 6 before uploading, for example with LosslessCut
(File → Merge/concatenate), which keeps the exact master quality:

```bash
printf "file '%s'\n" lalita-sahasranamam_part{1..6}_of_6.mp4 > list.txt && ffmpeg -f concat -safe 0 -i list.txt -c copy lalita-sahasranamam.mp4
```

Also here: `lalita-sahasranamam.en.srt` (English subtitles, every name with its meaning) and `thumbnail.jpg`.
Upload metadata: `research/lalita/YOUTUBE.md`. Rebuild: `research/lalita/build.py` then `research/lalita/render_chunks.sh`.
