# Puri Ratna Bhandar film: build brief (read all of it)

A 25 min 45 s Telugu documentary film for the YouTube channel TheGodmanFiles, built in code with Remotion.
Repo: /home/user/youtube-ynot (branch godmanfiles-puri-ratna-bhandar). Do NOT run git. Do NOT touch any other episode's files
(src/episodes/<other>, research/<other>); read them freely. The earlier film in the same series is the model for tone and
structure: src/episodes/padmanabha/film.tsx + kit.tsx, research/padmanabha/build.py.

Inputs
- Narration (final, recorded): research/puri/NARRATION.txt (the story is below the dashed line; 100 paragraphs, index 0..99).
- Word timings: research/puri/align_words.json  {paras[], words[{p, w, s, e, c}], dur}  (s/e = seconds in the joined narration).
- Narration audio: out/puri/puri-narration-joined.wav (24 kHz mono, 1537.69 s).
- Facts with sources: research/puri/FACTS.md (Part 1 = safe lines with ids like A3, H28; Part 5 = things that must NOT be said or shown).
  Anything you put on screen must be supported by the narration or FACTS.md. If you need a source name for the source strip, take it from FACTS.md.

## Film rules (non-negotiable)
1. Lord Jagannath, Lord Balabhadra and Devi Subhadra are never drawn, modelled or generated. No deity images at all, no idols.
   Show the temple, its doors, flags, the Nila Chakra wheel on the spire, chariots from far away. Names always with titles:
   జగన్నాథ స్వామి, బలభద్ర స్వామి, సుభద్రా దేవి.
2. Every view of the INSIDE of the treasury is our own reconstruction: nobody has published photos or measurements.
   Such shots always carry the label "నమూనా చిత్రం · నిజమైన ఫోటో కాదు" (the shell shows it when the scene sets recon).
3. No living person's face or name. People are named by office only (కలెక్టర్, న్యాయ శాఖ మంత్రి, కమిటీ అధ్యక్షుడు, ముఖ్య పాలనాధికారి).
   Never suggest any person lost, hid, copied or stole the keys. No party names, flags or symbols.
4. Beliefs (snakes, Nagabandham, tunnel) are shown as devotees' beliefs with the belief tag: never mocked, never shown as fact.
   No snake attacking, no horror imagery. A snake may appear only as a calm painted or carved motif.
5. Every claim wears one of three tags: పత్రాల్లో ఉంది (in the record) / నమ్మకం (belief) / ఎవరికీ తెలియదు (not known).
   Quoted words show who said them (office), the date, and the source in the source strip.
6. On-screen text is Telugu (numbers as digits: 2024, 12,838). Short lines, large type. Text on screen must agree with what the narrator
   is saying at that moment, word for word where it is a quote. Never the word "hymn". No upload days or schedules on screen.
7. Do not put on screen: megahertz or depth for the radar, any rupee value of the treasure, "128 kg" as a fact (it is shown as the wrong figure),
   "eleven people" at the opening (say "10 మందికి పైగా"), "sixteen names" for the raids.

## The look
- Calm, warm, documentary. Palette and type come from the kit (cream paper, teak, vermilion, lamp gold; fonts Ramabhadra / Noto Serif Telugu / Anek Telugu).
- Three kinds of picture, mixed so the eye gets something new every 4 to 8 seconds and the frame never sits still:
  (a) 3D reconstruction shots: lamp-lit stone treasury, locks, keys, cupboards, radar, repair. Slow, weighty camera moves (dolly, orbit, crane),
      objects that move with physical ease (keys turn, shackles drop, a gate swings, dust in the light).
  (b) Painted stills (public/puri/art/NN_name.jpg) with slow camera moves and parallax text on top.
  (c) Motion graphics: paper documents, quote cards, counters, the year ribbon, the four-question board, maps, diagrams.
- Recurring devices: the FOUR-QUESTION BOARD (పాములు · సొరంగం · నగలు · తాళం చెవులు) appears in the hook, is updated when each question is
  answered in the middle of the film, and resolves in the recap. The YEAR RIBBON (1466 · 1926 · 1960 · 1978 · 1985 · 2018 · 2024 · 2025 · 2026)
  shows where we are in time whenever the story jumps years.
- Nothing may overflow or overlap: keep all text inside x 56..1864, y 110..960 (chapter label is top-left, source strip bottom-left, the
  reconstruction label top-right, progress line at the very bottom).

## Tech
- Remotion 4.0.530, React 19, TypeScript strict. 1920x1080, 30 fps. three 0.171 + @react-three/fiber 9 + @remotion/three are installed.
- Everything is a pure function of the frame (no useFrame, no timers, no Math.random without a seed, no network, no async loading inside 3D:
  textures are generated in code with CanvasTexture inside useMemo).
- 3D renders on software graphics here: about 0.5 s per frame with one shadow-casting light, so 3D is rationed. At most ONE shadow-casting light
  per shot, shadow map 1024, modest geometry (no more than ~150 meshes in view), no post-processing passes, no transmission/refraction materials.
  The whole film may spend about 8 minutes in 3D; each segment's allowance is in the segment list.
- Renders and stills must hold the shared lock: use the provided scripts (research/puri/stills.sh), never call remotion directly without the lock:
    (flock 9; <command>) 9>/home/user/youtube-ynot/out/.render.lock
  Browser: --browser-executable=/tmp/claude-0/s/127804479880/scratchpad/chrome.sh  and  --gl=swangle  (the scripts already pass both).
- Working reference for 3D in this project: src/episodes/puri/spike.tsx (a rough test only; the real look must be far better).

## Files (who owns what)
- src/episodes/puri/kit.tsx          2D kit (owner: foundation "kit" agent)
- src/episodes/puri/shell.tsx        beat player, chrome, types (owner: "kit" agent)
- src/episodes/puri/three/base.tsx   Stage3D, materials, procedural textures, camera helpers (owner: "base" agent)
- src/episodes/puri/three/sets.tsx   temple complex, treasury interior, Jaya Vijaya door (owner: "sets" agent)
- src/episodes/puri/three/props.tsx  locks, keys, containers, lamp, radar, scale, coins, documents (owner: "props" agent)
- src/episodes/puri/seg/sNN.tsx      scenes of segment NN (owner: that segment's agent)
- research/puri/beats/sNN.json       beats and cue phrases of segment NN (owner: that segment's agent)
- src/episodes/puri/timeline/*.json  generated by research/puri/build.py (never edit by hand)
- public/puri/art/*.jpg              paintings (owner: "art" agent)
- /tmp/claude-0/s/127804479880/scratchpad/puri_build/KIT.md   API reference that the foundation agents write and segment agents read
- Scratch files, stills, logs: /tmp/claude-0/s/127804479880/scratchpad/puri_build/<your name>/  (never in the repo)

## Segments (paragraph ranges, 0-based, and the 3D allowance)
S01 p0-8    Hook: 14 July 2024, three locks, two keys, four questions, how we work.            3D <= 60 s
S02 p9-17   What the treasury is; the 1960 rules on keys; 14 July 1985.                       3D <= 50 s
S03 p18-30  2018: court order, inspection, where the snake story came from, the missing keys. 3D <= 40 s
S04 p31-40  Where the treasure came from: the 1466 inscription, Telugu links, raids.          3D <= 15 s
S05 p41-48  2024: the day the inner room was opened; keys that did not fit.                   3D <= 75 s
S06 p49-56  Were there snakes? The second opening; "no tunnel"; confidentiality.              3D <= 30 s
S07 p57-68  Radar survey, how radar works, the town survey, water, the repair, the return.    3D <= 90 s
S08 p69-78  The old counts: 1926, the 1960s, the 1978 list, bharis, the Tirupati jeweller.    3D <= 35 s
S09 p79-90  The 2026 count: method, results so far, three unopened chests.                    3D <= 40 s
S10 p91-99  The four answers, the close, "జై జగన్నాథ్".                                        3D <= 30 s
Chapters (a beat must start on each of these paragraphs): 0, 9, 13, 18, 20, 24, 31, 41, 49, 57, 65, 69, 79, 91.
