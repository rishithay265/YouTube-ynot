# Build prompt: Miracle on the Hudson (full film)

Paste everything inside the box into a new Claude Code session on this repo (branch `sthuthi-instagram`).
First put Christian's narration MP3 at `research/hudson/vo/final/narration.mp3`.

```
Build the full long-form aviation documentary "Miracle on the Hudson" (US Airways Flight 1549, 15 January 2009) in this repo, from the existing checkpoint to a finished 1080p upload.

WHAT ALREADY EXISTS (read these first, do not start over)
- research/hudson/NARRATION.txt: the final narration text. Everything below the dashed line is what the narrator says.
- research/hudson/vo/final/narration.mp3: the real narration, voiced by ElevenLabs "Christian" from NARRATION.txt. This is the master clock of the film.
- research/hudson/SCRIPT.md: chapters 0–7 with picture notes in [brackets] and on-screen cockpit/radio cards in "> HH:MM:SS WHO "text"" lines, quoted from the NTSB transcript. Its narration paragraphs are the older wording.
- research/hudson/SOURCES.md and CREDITS.md: every fact with its NTSB/AAR-10/03 page, and the credits.
- src/episodes/hudson/: film.tsx (shot list on the narration clock from timing.json), data.ts (flight profile on NTSB times), coast.ts (real Census shorelines), scenes/Map.tsx, Instruments.tsx, Cards.tsx, three/Airliner.tsx, World.tsx, Shot3D.tsx. Composition id HudsonFilm is in src/Root.tsx.
- research/hudson/build_vo.py (scratch voice + timing.json), build_mix.py (music, sound design, Freesound effects, -14 LUFS), render_rough.sh (chunked render under a lock), stills.mjs.
- out/hudson/hudson-rough.mp4: the 2-minute rough cut (chapters 0–1, scratch voice).
- research/hudson/media/clips.md: the AI clip log and spend.

STEPS
1. Sync the script. Copy each narration paragraph from NARRATION.txt into the matching chapter of SCRIPT.md, replacing the old wording. Keep every [picture note] and every "> " cockpit card where it belongs in the story.
2. Time the real voice. Transcribe narration.mp3 with faster-whisper (word timestamps, English) and align it to the NARRATION.txt sentences. Write src/episodes/hudson/timing.json in exactly the schema film.tsx already reads (chapters, items, duration), using the real start and end of every sentence. Cockpit cards get short silent holds where the script places them; insert real silence into the voice track for those holds instead of overlapping them with speech. Save the aligned voice as public/hudson/vo.wav. Report any sentence that failed to align.
3. Cut the whole film. Replace every "picture to come" slate in chapters 2–7 with real shots, following the [picture notes]: the geese crossing the nose, the engine N1 needles falling 82→35 and →15, the cockpit card typing each quoted line in time, the APU and "my aircraft" beat, the shrinking glide ring with LGA/TEB/EWR, the two dashed arcs that fall short, the simulator result card, the low pass over the George Washington Bridge and the turn down the river, the radio-altimeter countdown, touchdown at 15:30:43, the floating jet drifting south, people on the wings, the ferry map with times (first ferry ~15:34, six more by 15:40), the six-reasons chapter as short lines that tick on, and an end card with the NTSB source. Hold no single static image for more than 6 seconds.
4. Make it look real. The style must be photoreal and cinematic, not a game or an explainer:
   - Airliner: rebuild the nose as a proper A320 profile (pointed, sloping windscreen, radome line), correct engine size and wing sweep, subtle panel lines, specular paint, wing flex. After the strike, thin smoke and a flicker from both engines, and a bit of debris.
   - Geese: correct scale (wingspan about 1.5 m against a 34 m wingspan airliner), flapping cycle, loose V, motion blur.
   - Light: low winter sun, overcast haze, cold desaturated grade, filmic tone mapping, depth of field, light camera shake on the chase shots, lens dirt or grain kept very subtle.
   - City: real street-grid scale without visible tiling up close, a Manhattan skyline silhouette with depth layers instead of hazy boxes.
   - Water: a proper Hudson surface (grey-brown, wind ripples, reflections), a real water sheet and spray at touchdown, a wake while drifting.
   - Every reconstruction shot keeps the small "Reconstruction · based on NTSB/AAR-10/03" tag.
5. AI clips, only where code can't get close. Use OpenRouter video generation (Veo 3.1 Fast or better; image-to-video from a rendered still when possible). Budget: at most 5 new clips, at most $5 in total; about $9 is left. Good uses: people standing on the wings seen from a distance, a ferry pulling alongside, a wide aerial of the floating jet at dusk. Check every clip frame by frame before using it: no readable fake text or logos, no real-crew lookalikes, no landing gear in the water, no snow, January light only. Log each clip and its cost in clips.md. Stop and report on any 400/401/403/429; retry once at most on a timeout or 5xx.
6. Sound. Rebuild the mix with build_mix.py on the real voice: low cinematic score (no cheesy drone), engine sound on the climb, the thumps and the sudden spool-down at the strike, near-silence through the glide with wind and cockpit warnings ("too low, terrain, pull up") kept under the voice, the impact, then river water and boat engines. Voice always on top. Loudness -14 LUFS integrated, true peak no higher than -2 dBTP after AAC encoding.
7. Check before the full render. Render stills of at least 12 key moments (one per chapter plus the strike, the bridge, touchdown and the end card) and look at every one. Fix anything that looks fake, wrong in scale, or unreadable. Then render a 60-second test around the strike and check it plays smoothly.
8. Full render at 1920x1080, 30 fps, H.264 CRF 17 (or better), AAC 320k, +faststart, to out/hudson/miracle-on-the-hudson.mp4. Use the chunked render script and the shared render lock; never start a render while another one is running. Verify duration, resolution, audio, loudness and true peak with ffprobe/ffmpeg, and extract 5 frames to look at.
9. Upload package in research/hudson/YOUTUBE.md: title, description with chapters (timestamps from the real timing.json), sources and the CC BY credit lines from CREDITS.md, tags as one comma-separated line, settings (altered or synthetic content: Yes), and a pinned comment. Also write an English SRT from the aligned timing to out/hudson/miracle-on-the-hudson.en.srt.
10. Thumbnail prompt. Write a thumbnail image prompt (16:9) for the floating airliner on the Hudson with people on the wings, the Manhattan skyline behind, cold winter light, plus 2–4 words of large text, into research/hudson/art/prompt_thumbnail.txt. Do not generate it unless asked.

RULES
- Facts only from the NTSB report (AAR-10/03), as listed in SOURCES.md. Cockpit and radio lines on screen are quoted word for word from the NTSB transcript. Never invent a quote, number or time.
- Never show the real captain, first officer, crew or passengers, and nothing that looks like them: pilots only from behind or as hands, passengers as small distant figures.
- No airline logos or livery beyond a generic white jet with a dark tail. No channel name on any asset unless I give it.
- Never print an upload day or schedule on anything.
- Keep the narration exactly as recorded. Do not re-voice, speed up or trim it.
- Keys live in .env only and are never printed. Generated media stays gitignored (public/hudson/, research/hudson/media/, research/hudson/vo/, out/). Commit code and docs only, without any AI model names in commit messages.
- Do not modify any other episode, and never run anything in research/facestealer/v1.
- Watch the disk: delete each /tmp/remotion-webpack-bundle-* folder after a render or still pass.
- Stop and show me the 12 stills and the 60-second test (step 7) before the full render. Report honestly what still looks fake.
```
