# Tirumala film: API reference for scene writers

Each foundation agent appends its own section below (append only). The 3D base (Stage3D, useMat, camPath, orbit, drift, LampLight,
DayLight, SearchLight, Dust, Vignette, helpers) is the Puri film's base, unchanged: read the section "3D base" of
research/puri/build-notes/KIT.md and import everything from '../three/base' (segments) or './base' (three/*.tsx).


---

## Build, captions and mix (owner: tools; research/tirumala/build.py)

### Commands (run from anywhere; no render slot needed)
- `python3 research/tirumala/build.py --seg 03`  one segment's timeline. This is the ONLY form a scene writer runs (several writers may run at once).
  It prints every beat with its start (film seconds), length, paragraph, scene name and cue times (seconds from the beat's start).
- `python3 research/tirumala/build.py`  all ten timelines and the chapter list (director).
- `... --captions`  also `research/tirumala/captions_te.srt` and a report of every number phrase (director).
- `... --mix`  also `public/tirumala/mix.wav` (director; about 4 minutes, 289 MB, 48 kHz stereo). Run it at the end: every stills call copies the public
  folder, so an early mix slows all writers. A trial mix of the scaffold film is parked in `out/tirumala/mix-scaffold.wav`.

### A beats file: research/tirumala/beats/sNN.json
```json
[
 { "p": 0, "scene": "loanPaper", "cues": { "amount": "మొత్తం", "sfx_coin": "బంగారు నాణేలు", "tree": "మూడో సాక్షి @+0.3" }, "mood": "reveal" },
 { "p": 0, "scene": "treeWitness", "start": "ఒక రావి చెట్టు", "mood": "calm" }
]
```
- `p` paragraph, 0-based, inside your segment. `scene` key in your SCENES. `start` phrase inside `p` where the beat begins (leave it out to begin on the paragraph's first word).
- `cues` name -> phrase, in SPOKEN order; whole words as in the narration (punctuation is ignored). `"a|b"` tries a, then b. `"phrase @+0.4"` / `"@-0.2"` shifts by seconds.
  Phrases are the narration's WORDS, never digits: write "పద్నాలుగు లక్షల", not "14,00,000".
- `mood` calm (default) | tense | warm | reveal. `note` is free text for people. Any other key is an error.
- A beat starts 0.22 s before its first word, a cue fires 0.08 s before its phrase. A beat runs until the next one starts.
- Your first beat must be your segment's first paragraph without `start`. A beat without `start` must also begin on every chapter paragraph:
  0, 6, 9, 14, 18, 21, 28, 31, 36, 38, 41, 46, 52, 57, 59, 63, 69. Otherwise the run stops with: `chapter "…" starts on paragraph N: a beat must start there`.

### Cue names that also make a sound
A cue whose name BEGINS with one of these plays the sound at that moment. It stays a normal cue too (`on('sfx_stamp')`). Add an ending to use one twice: `sfx_coin_2`.

| prefix | sound | use it for |
|---|---|---|
| `sfx_stamp` | a stamp | a tag or seal landing |
| `sfx_paper` | paper landing | a document or card arriving |
| `sfx_tick` | counter tick | one number or row settling |
| `sfx_swoosh` | soft swoosh | a large move between two places |
| `sfx_draw` | pencil stroke | a line, ring or map being drawn |
| `sfx_bell` | small high bell, 5 s | a quiet moment of worship |
| `sfx_coin` | five gold coins settling, about 1.2 s, soft | coins arriving or a pile settling (one cue per pour, not per coin) |
| `sfx_gong` | ONE soft low temple gong, 9 s tail | the 1881 gongs, the morning reading; at most once or twice a segment |

An unknown `sfx_…` name gives a warning and stays silent. Coin and gong are made in code; the others come from library/sfx.

### Moods (the bed is a tanpura-like drone in B flat, one tone below the Puri film)
- `calm` drone and a light pad. `warm` the same with a major-chord glow: devotion, the wedding, the morning reading. `reveal` the glow over a fuller low pad: an answer arriving.
- `tense` less drone, more low pad, and a soft slow low pulse; the only mood with a pulse. Use it rarely: this is the Lord's leela, not a crime story, and never under the loan's story or the budget.
- Changes glide over about 3 seconds, so a mood on a beat shorter than about 5 s is hardly heard.
- The mix adds by itself: a bell at every chapter start except the first, a bell after the last word, two or three soft notes in some pauses between paragraphs.
- Levels: film -14 LUFS, true peak under -1.5 dB. Under speech the bed lies about 19 to 24 LU below the voice; `--mix` prints this for a place of each mood in use.

### Scene writers must
- keep to two or three `sfx_` cues a minute, on something that visibly lands, and leave a second between two of them;
- rebuild with `--seg NN` after every change to their beats file, and fix every ERROR and warning.

### Scene writers must not
- run `--captions` or `--mix`, or edit build.py, captions_te.srt or anything in src/episodes/tirumala/timeline/;
- put an `sfx_` cue on a chapter's first word (the chapter bell is there), or on the quoted words of a Purana or book;
- put `<Audio>` in a scene: the film plays the one mix file, so scene audio would sound twice. Stills are silent.

### Captions: number style (use the same figures on screen)
Years, dates, weights, percentages and counts of ten and more are digits with Indian grouping (14,00,000 · 1,14,00,000 · 4,32,000 · 1491, జూన్ 27 · 3.4 గ్రాములు · 4:00 నుంచి 4:15 వరకు).
Money in captions keeps కోట్లు and లక్షలు as spoken (5,456 కోట్ల 26 లక్షల రూపాయలు); on screen ₹5,456.26 కోట్లు is right. Small counts stay words (మూడు చోట్ల, ఆరు పుస్తకాలు).
"వెయ్యి" stays a word where it is the paper's or a book's term; it is 1,000 only in our own arithmetic (paragraph 19).
A new recording or changed words: update DIGITS in build.py, run `--captions`, and read the report. It lists phrases that no longer match and numbers left in words.

Known limits: phrases match whole words exactly (a near miss prints "did you mean"). The mix needs about 3 GB of memory and does not run for one segment only.

---

## START HERE: how to write a segment (owner: kit)

You own two files: `src/episodes/tirumala/seg/sNN.tsx` (your scenes) and `research/tirumala/beats/sNN.json` (when each scene plays and what
it reacts to). A program turns the beats into times; the player shows your scene of the current beat with the film chrome on top.
You never write a time in seconds that depends on the narration: you name a spoken phrase and react to it.
What to show is in `research/tirumala/build-notes/SEGMENTS.md` (the shot plan: read part 1, then your segment). The rules of the film are in
`research/tirumala/build-notes/BRIEF.md`, the facts in `research/tirumala/FACTS.md`. This section says how to build it.

| seg | paragraphs | seg | paragraphs |
|---|---|---|---|
| 01 | 0 to 5 | 06 | 41 to 45 |
| 02 | 6 to 17 | 07 | 46 to 51 |
| 03 | 18 to 27 | 08 | 52 to 58 |
| 04 | 28 to 35 | 09 | 59 to 68 |
| 05 | 36 to 40 | 10 | 69 to 77 |

### The loop
```bash
cd /home/user/youtube-ynot
# 1. edit research/tirumala/beats/s04.json and src/episodes/tirumala/seg/s04.tsx
# 2. rebuild YOUR timeline only (prints every beat with its film second, its length, and each cue's seconds after the beat's start)
python3 research/tirumala/build.py --seg 04
# 3. type-check your own files
npx tsc --noEmit 2>&1 | grep -E "tirumala/(seg/s04|entries/s04)"
# 4. look. Seconds are FILM seconds (step 2 prints them). Last number = scale (0.5 for layout, 1 for texture and type)
research/tirumala/stills.sh src/episodes/tirumala/entries/s04.entry.tsx TirumalaSeg /tmp/claude-0/s/127804479880/scratchpad/tirumala_build/s04 594.5,600,624.3 0.5
```
Then open the pictures with Read. Stills are named `TirumalaSeg_t05945.jpeg` (tenths of a second: 594.5). Two seconds that round to the same tenth
overwrite each other. Many stills in one call are cheap and a new call bundles again, so ask for about ten at once. The script waits for one of three shared slots.
Every time you change the JSON run step 2 again, otherwise you are looking at the old timing.
Never render any other way. Never run `build.py` without `--seg`, and never with `--mix` or `--captions` (the director does that).
For each shot look at three moments at least: just after it begins, in the middle of its main movement, and its last half second.

### Segment file skeleton (`src/episodes/tirumala/seg/s04.tsx`)
```tsx
import React from 'react';
import type { Scene, SceneMeta } from '../shell';
import { Art, Box, Chip, Ground, RiverMap, Tag, YearRibbon } from '../kit';

const report: Scene = ({ t, d, on }) => (              // a scene fills the whole frame, background included
  <>
    <Art id="12_collector_desk" from={[0.5, 0.5, 1.05]} to={[0.55, 0.45, 1.25]} u={t / d} scrim="B" />
    <Box x={90} b={150}><Chip p={on('heard', 0.5)} s={46}>ఈ కథను ఇతరుల దగ్గర విన్నారు</Chip></Box>
    <Box x={90} b={250}><Tag k="rec" p={on('heard', 0.4, 0.5)} s={40} /></Box>
  </>
);

const rivers: Scene = ({ t, T, on }) => (
  <>
    <Ground t={T} tone="desk" />
    <RiverMap p={t / 0.8} palar={on('rivers', 1.4)} suvarna={on('rivers', 1.4, 0.5)} land={on('ruler', 1.2)} landLabel="ఈ దేశాన్ని ఎవరు ఏలితే వారికి" />
  </>
);

const manual: Scene = ({ t, T, on }) => (
  <>
    <Ground t={T} tone="teak" />
    <YearRibbon at={1881} from={1803} appear={t / 0.6} p={on('manual', 1.4)} y={136} />
  </>
);

export const SCENES: Record<string, Scene> = { report, rivers, manual };          // these two exports are required, with these names
export const META: Record<string, SceneMeta> = {
  report: { recon: true, src: 'కలెక్టర్ నివేదిక, 1803 జనవరి 31 · ది తిరుమల టెంపుల్ (దేవస్థానం, 1981), పేజీ 497' },
  rivers: { src: 'కలెక్టర్ నివేదిక, 1803 జనవరి 31 · ది తిరుమల టెంపుల్ (దేవస్థానం, 1981), పేజీ 497' },
  manual: { src: 'ఉత్తర ఆర్కాటు జిల్లా మాన్యువల్, 1881, పేజీ 151' },
};
```
Rules: a scene is a pure function of its props. No `useCurrentFrame` (use `t` / `T`; the player also draws your last frame under the next
scene's fade), no `useFrame`, no `Math.random` (use `seeded(n)` from the kit), no timers, no `<Audio>`. `useMemo` is fine.
Do not import another segment. Do not edit kit.tsx, shell.tsx, film.tsx, `entries/` or `timeline/`: small extra parts go in your own segment file.
The scaffold's `todo` scene comes from `import { Todo } from '../shell'`; remove it when nothing uses it.

### What a scene receives (`SP`)
| prop | meaning |
|---|---|
| `t` | seconds since this beat began |
| `d` | length of the beat in seconds (`t / d` runs 0 to 1: use it for camera moves) |
| `T` | film time in seconds (use it for drifting backgrounds, so that they do not jump between beats) |
| `on(cue, dur = 0.45, delay = 0)` | 0 until the cue is spoken, then rises in a straight line to 1 over `dur` seconds, and stays 1. `delay` waits that many seconds more. Easing is done inside the components |
| `bt` | the beat itself: `bt.p`, `bt.s`, `bt.e`, `bt.last` (end of the last word), `bt.cues` (name to film seconds) |

- `on` with a name that is not in the JSON returns 0 for ever: if something never appears, check the spelling.
- To make something leave: `p={Math.min(on('a'), 1 - on('b'))}`.
- `since(sp, 'cue')` gives seconds since a cue, negative before it (minus infinity if the beat has no such cue), for motion after a moment.
  Import it with `import { since } from '../shell'` and take the props whole: `const fall: Scene = (sp) => { const s = since(sp, 'leaf'); … }`.
- Something that should arrive with the scene and not with a word: `p={t / 0.6}` (all kit components clamp `p`), or `clamp((t - 1) / 0.6)`.
- A cue belongs to ONE beat. A new beat starts with all its own cues at 0, so a thing that must still be there in the next beat gets `p={1}` there.

### The beats file (`research/tirumala/beats/s04.json`)
This is a cut from the middle of a segment (a real file starts on the segment's first paragraph):
```json
[
 { "p": 32, "scene": "report", "start": "ఈస్ట్ ఇండియా కంపెనీ", "cues": { "heard": "ఇతరుల దగ్గర" }, "mood": "calm" },
 { "p": 33, "scene": "rivers", "cues": { "sfx_draw": "పాలారు", "rivers": "పాలారు", "ruler": "ఎవరు ఏలితే" }, "mood": "reveal" },
 { "p": 33, "scene": "manual", "start": "పద్దెనిమిది వందల ఎనభై", "cues": { "manual": "జిల్లా మాన్యువల్", "sum": "కోటి పద్నాలుగు" }, "mood": "calm" }
]
```
| key | meaning |
|---|---|
| `p` | paragraph the beat starts in (0-based). Your first beat must be on your first paragraph, without `start` |
| `scene` | a key of `SCENES`. Two beats may use the same scene |
| `start` | optional phrase inside paragraph `p` where the beat starts; needed for the second beat on one paragraph. Without it: the paragraph's first word |
| `cues` | name to phrase, in SPOKEN ORDER. Each is searched from the cue before it up to the next beat, so a cue may lie in a later paragraph that the beat covers. Two cues may name the same phrase |
| `mood` | optional: `calm` (default), `tense`, `warm`, `reveal`. The plan asks for no `tense` in this film. Moods glide over about 3 s: set them per passage, not per line |
| `note` | optional, ignored: a remark for yourself. Any other key is an error |

- A beat lasts until the next beat starts; the last one until the next segment starts. A paragraph without a beat of its own is covered by the beat before it.
- A phrase is matched on WHOLE words exactly as `research/tirumala/NARRATION.txt` spells them; punctuation does not matter. The numbers are spelled out there: write `పద్నాలుగు లక్షల`, not `14,00,000`. Two or three words are best. The «…» phrases in SEGMENTS.md can be pasted.
- `"a|b"` tries a, then b. `"ఎవరు ఏలితే @+0.4"` moves the cue 0.4 s later (`@-0.3` earlier).
- A beat starts 0.22 s before its first word, a cue 0.08 s before its phrase.
- A cue whose name starts with a sound name also plays it: `sfx_stamp`, `sfx_paper`, `sfx_tick`, `sfx_swoosh`, `sfx_draw`, `sfx_bell`, `sfx_coin`, `sfx_gong`. Add an ending to use one twice: `sfx_paper_2`. It is a normal cue too (`on('sfx_paper')`). Two or three a minute at most. The limits are in "Build, captions and mix".
- A beat MUST start (no `start`) on the chapter paragraphs: 0, 6, 9, 14, 18, 21, 28, 31, 36, 38, 41, 46, 52, 57, 59, 63, 69.
- If build.py prints ERROR it says which beat and which words it searched, and leaves your old timeline in place.

### META: labels the player draws for you
| key | effect |
|---|---|
| `src: '…'` | the source strip, bottom-left. One line, up to about 110 characters (longer is cut with an ellipsis). Copy the text from the table "Source strips" in SEGMENTS.md. Consecutive scenes with the same text keep it still |
| `story: true` | "కథ · చిత్రకారుడి ఊహ" top-right: every picture of the loan or wedding story (the tree as a witness, the wedding hall, the loan paper in 3D) |
| `recon: true` | "నమూనా చిత్రం · నిజమైన ఫోటో కాదు" top-right: every other painting or 3D view of a real place or thing (hill, tank, old vessel, counting hall, coins), even as it is today |
| `label: '…'` | another text in the same place (rare). `story` wins over `recon`, and both win over `label` |
| `chrome: false` | hides the chapter label for this scene (rare) |
| `nofade: true` | hard cut from the scene before instead of the 0.35 s cross-fade: use it when the scene carries on the same picture |
Pure graphics (board, table, bars, ribbon) have neither `story` nor `recon`. META is per scene, not per moment: if the source or the label changes in mid-scene, make two scenes.
Do not draw these labels or the source yourself.

### The four claim tags
| `k` | words | use |
|---|---|---|
| `rec` | గ్రంథంలో ఉంది | we read it in a Purana, a temple book, an inscription volume, an old report |
| `bel` | జనం చెప్పుకునే మాట | what people say; tradition |
| `unk` | మాకు దొరకలేదు | we looked and did not find it. A statement about our search, never about the world |
| `own` | మా లెక్క | our own arithmetic (145 years, 535 years, 432 times, the weights, the sums) |
In SEGMENTS.md: [TXT] = `rec`, [BEL] = `bel`, [NF] = `unk`, [CALC] = `own`, [-] = no tag. Newspaper figures, press notes, laws and websites carry no tag: their source strip does the work.

### Safe area
Text and cards stay inside **x 56..1864, y 110..960** (`SAFE = { l, r, t, b, w: 1808, h: 850 }`). Above it: chapter label (left; large for the first 3 s
of a chapter, when it reaches about x 730, y 110, so keep the top left calm on chapter paragraphs) and the story or reconstruction label (right). Below it: source strip
(y about 1005 to 1054) and progress line. Backgrounds fill all of 1920 x 1080. Put `<SafeGuide />` last in a scene to see the box; remove it before you finish.

### Good to know
- Your entry and the full film show the identical frame at the same second. The one exception is the first 0.35 s of your segment: the full film fades from the previous segment's last scene.
- A red slate "scene … is not in SCENES" = a name in the JSON that your module does not export.
- 3D scenes: see the Stage3D, sets and props sections. 2D components go on top of the stage as normal elements in the same scene.
- One idea at a time. At most one large line and one small line of text beside a picture; a board or a table stands alone on a Ground.
- Something should always be moving a little (camera, light, dust), and nothing should bounce for no reason. Quiet paragraphs (p10, p27, p49, p63 to p68, p75, p77) get one picture and a slow move.

### Never on screen
The Lord as a figure · a real person's face or name · the temple board's logo, seal or a real book cover · a rupee value, a balance or an interest total for the loan · one weight figure without the other and without `own` ·
opening and closing balance amounts and the "loans and advances" amounts (p55) · "not true", "fake", "proved". Gifts in the hundi are కానుకలు. The full list with reasons is in BRIEF.md.

## 2D kit (owner: kit) `import { … } from '../kit'`

Every component is a pure function of its props. `p` is always progress 0..1 (0 = not there, and most render nothing at 0); pass `on('cue', seconds)`.
All sizes are pixels in a 1920 x 1080 frame; `s` is a font size; `x, y` is the top-left corner unless it says otherwise. A component with "default centred" needs no x, y.
See everything moving: `research/tirumala/stills.sh src/tirumala.entry.tsx TirumalaKitDemo <outDir> 5.8,11.8,17.8,23.8 0.5`. Page n runs from second 6n to 6n + 6:
0 PlacesBoard · 1 PlacesBoard compact, YearRibbon, Lower · 2 AnswersBoard · 3, 4, 5 LoanPaper (fields, empty lines, compact) and Quote · 6 BookTable · 7 BookCard · 8, 9 BudgetBars · 10 BalanceCheck · 11 YearRibbon ·
12 KaliScale · 13 KaliDots · 14 LoanPaper narrow · 15 RiverMap · 16 CoinWeigh · 17 DayNumbers · 18 SealPair · 19 Legend, Tag · 20 DocCard, Stamp, NotHere, Chk · 21 DateStamp, Stat, Counter · 22 Compare · 23 Ground tones, Panel, TRow. The code of the pages is at the end of kit.tsx: copy from it.

### Constants and helpers
`W 1920`, `H 1080`, `FPS 30` · `FONT.head` (Ramabhadra: headings, big numbers), `FONT.body` (Noto Serif Telugu 500/700/900), `FONT.ui` (Anek Telugu 500/700/800), `FONT.en` ·
`C` colours: `paper paper2 ink inkSoft line red redDeep gold goldHi teak cream marker`, this film's `hill hillDeep hillHi` (hill green), `turm turmDeep` (turmeric), `maroon maroonDeep maroonHi`, and the tag colours `rec bel unk own` ·
`DARK` (dark pill ground) · `SAFE` · `light` (style with the text shadow for text on a picture) · `shadow` (the same as a string) · `RECON_LABEL`, `STORY_LABEL` ·
`clamp(v, a = 0, b = 1)`, `lerp(a, b, t)`, `smooth(x)`, `easeOut(x)`, `backOut(x)` (small overshoot) · `seeded(n)` returns a function giving repeatable 0..1 numbers · `inr(1400000)` gives `"14,00,000"` · `crore(1880)` gives `"₹1,880 కోట్లు"`, `crore(974.5)` gives `"₹974.50 కోట్లు"`.

### Backgrounds
**Art**: a painting (`public/tirumala/art/<id>.jpg`) filling the frame with a camera move. Ids (TypeScript completes them): `01_hills_dawn 02_temple_front 03_tree_tank 04_palm_leaf_desk 05_kubera 06_witnesses 07_wedding_hall 08_feast_rows 09_wedding_goods 10_old_hundi_hall
11_jewel_bundle 12_collector_desk 13_inscription_wall 14_gold_shower 15_canal_fields 16_counting_hall 17_morning_reading 18_golden_doors 19_keys_tray 20_town_gopuram 21_village_temple`.
`id` · `from`, `to`: `[fx, fy, zoom]`, fx and fy 0..1 = the point of the painting placed at the frame's centre, zoom 1 = whole picture (keep at or under about 1.35; it softens above) · `u` 0..1 along the move · `ease` slow start and end ·
`dim` 0..1 darkens all (0.4 to 0.6 under cards) · `scrim` `'L' | 'R' | 'T' | 'B'` dark gradient on the side where your text goes · `scrimK` 0..1 (0.8) · `vig` 0..1 vignette (0.3) · `o` 0..1 opacity.
At zoom 1 nothing can pan (the picture never leaves the edges): start at 1.05 or more to see sideways movement. A missing file shows a dark ground with its name, never a crash. `hasArt(id)` tells you.
```tsx
<Art id="02_temple_front" from={[0.5, 0.5, 1.05]} to={[0.45, 0.42, 1.2]} u={t / d} scrim="L" />
```
**Ground**: dark ground for motion graphics, with drifting light and dust. `t` seconds (pass `T`) · `tone` `'teak' | 'desk' | 'stone' | 'hill' | 'maroon' | 'night'` · `dust` number of motes (36) · `lx`, `ly` 0..1 where the light is.
```tsx
<Ground t={T} tone="hill" />
```

### Devices of this film
**PlacesBoard**: the three-places board. `rows`: exactly three, always in the order పురాణం, దేవస్థానం పుస్తకాలు, బడ్జెట్. Each row is
`{ s, label?, line?, from?, fromLabel?, fromLine?, p? }`: `s` the state now · `from` the state before · `p` 0..1 the change (a flip with a glow, give it 0.9 s; default 1 = done) · `label` words on the pill (at most about 18 letters) · `line` status line under it (two short lines, about 45 letters in all).
States and their own words: `wait` "?" · `search` వెతుకుతున్నాం (a lens wanders over the card) · `found` ఉంది · `part` కొంత ఉంది · `none` మాకు దొరకలేదు.
Board: `p` arrives · `rp` `[0..1 x 3]` each card arrives · `focus` index 0..2 lit, others dimmed · `t` seconds (pass `T`: moves the lens) · `x, y, w` (default centred, 1700 wide, 722 tall) · `title` (default మూడు చోట్లు వెతికాం, `null` for none).
In the full board a row that changes and has no `from` comes from `wait`.
`compact`: three chips, about 600 x 84. `x, y` is then the corner named by `anchor` `'tl' | 'tr' | 'bl' | 'br'` (default the bottom-right corner of the safe area, `br`). Chips show no `label` or `line`; a chip that changes needs an explicit `from`.
`say={{ i, text, p }}` puts the state words of place `i` on a card beside the chips (above them for `b…` anchors, below for `t…`; at most about 30 letters). Use the wording of SEGMENTS 1.1.
```tsx
<PlacesBoard t={T} p={t / 0.7} rp={[on('one', 0.6), on('two', 0.6), on('three', 0.6)]} rows={[{ s: 'wait' }, { s: 'wait' }, { s: 'wait', line: 'పత్రికల్లో వచ్చిన పద్దులు' }]} />
<PlacesBoard compact p={t / 0.5} focus={0} say={{ i: 0, text: 'పత్రం దొరికింది', p: on('found', 0.5, 0.4) }} rows={[{ s: 'found', from: 'wait', p: on('found', 0.9) }, { s: 'wait' }, { s: 'wait' }]} />
```
**AnswersBoard**: the four answers of S10. `rows` up to four `{ q, a, s, note?, p?, ap? }`: question · answer · `s` `'yes' | 'no' | 'name' | 'unk'` (there · not in that text · not under that name · we do not know) · `note` second line (at most about 45 letters) · `p` the question arrives · `ap` the answer opens.
Board: `p` · `focus` index · `x, y, w` (default centred, 1720; height 112 + 172 per row; `title={null}` removes the 112) · `title` (నాలుగు జవాబులు). Its place is worked out from the number of rows: to add rows over time, pass all four from the start and keep `p: 0`.
```tsx
<AnswersBoard p={1} focus={1} rows={[{ q: 'పురాణంలో ఉందా?', a: 'ఉంది', s: 'yes' }, { q: 'హుండీ, కలియుగాంతం ఆ పత్రంలో ఉన్నాయా?', a: 'లేవు', s: 'no', p: t / 0.5, ap: on('no', 0.7) }, { q: 'దేవస్థానం లెక్కల్లో ఉందా?', a: 'ప్రచురితమైన పద్దుల్లో ఆ పేరుతో లేదు', s: 'name', p: 0, ap: 0 }, { q: 'ఆ పత్రం ఎక్కడైనా భద్రంగా ఉందా?', a: 'మాకు తెలియదు', s: 'unk', p: 0, ap: 0 }]} />
```
**LoanPaper**: the loan paper with its six fields. Field keys in order: `who lender date sum term wit`. Labels and values are in `LOAN_FIELDS` and are those of SEGMENTS 1.2; do not reword them.
`p` the sheet arrives · `fp` the writing: a number 0..1 writes all six one after the other, or an object with one progress per key, **where a key you leave out stays an empty dotted line** (default 1 = all written; 0.8 to 1.5 s per field looks right) · `v` other values for some keys · `hl` key marked with turmeric ·
`extra` 0..1 the sheet grows by the three empty lines వడ్డీ రేటు, హుండీ, కలియుగం ముగిసే వరకు (`missing` = other labels) · `mp` `[0..1 x 3]` each line arrives (default with `extra`) · `np` `[0..1 x 3]` the calm mark "ఈ పత్రంలో లేదు" on each (0.35 s) · `title` · `rot`.
Sizes: full 1400 x 756, growing to 828 with `extra` (default centred) · `w` under 1100 = narrow sheet with short values (760 is right for a side column; its labels need at least 700) · `compact` 610 x 356, 504 with `extra` (default 1246, 130: top right).
Long values get smaller by themselves; check them at scale 1. The ink appears behind a point of light: no hand, no pen.
```tsx
<LoanPaper w={760} x={1060} p={t / 0.7} v={{ sum: '14,00,000 బంగారు నాణేలు' }} fp={{ who: on('who', 0.8), lender: on('lender', 0.8), sum: on('sum', 1), wit: on('wit', 1) }} />
<LoanPaper extra={t / 1} mp={[on('m1'), on('m2'), on('m3')]} np={[on('n1', 0.35), on('n2', 0.35), on('n3', 0.35)]} hl="term" />
```
**NotHere**: that calm mark alone: `p s (34) rot`, children = other words. Use it instead of a red stamp or a cross. **WriteIn**: one line that writes itself: `p s c`, children = text (one line).

**BookTable**: the six books side by side with a table under them. **Books are the columns, topics are the rows** (where SEGMENTS says "row 1981", light column 0). `books` (default `BOOKS`: 1981, 1995 Telugu prose, 2015, 2023, 2024, 2025; index 0..5) · `rows` `{ h, cells, p? }[]`, `h` = వడ్డీ, గడువు or హుండీ, one cell per book ·
a cell is a string or `{ t, k?, p? }`: `t` text (`\n` breaks; two lines of about 11 letters fit) · `k` `'yes'` green tick, `'no'` quiet grey, `'hi'` maroon, `'plain'` · `p` 0..1 it arrives. Leave a cell `''` until the narrator has spoken it.
`p` · `bp` one progress per book · `hl` lit column, `hlP` 0..1 the light arrives, `hlFrom` the column it slides from · `dim` (0.5) · `x, y, w` (default centred, 1780) · `rowH` (104). Height 337 + 104 per row: three rows is the most.
`BOOKS[2]` (2015, "ఆధునిక రచన") is the festivals or the Padmavathi book as your paragraph needs: check the source code B15P or B15U in SEGMENTS.
```tsx
<BookTable p={1} hl={3} hlP={on('b2023', 0.5)} rows={[{ h: 'వడ్డీ', cells: ['', '', '', { t: 'చక్రవడ్డీ', k: 'hi', p: on('compound') }, '', ''] }, { h: 'గడువు', cells: [{ t: 'వెయ్యేళ్లు' }, { t: 'వెయ్యేళ్ల\nలోపున' }, '', '', '', ''] }]} />
```
**BookCard**: one volume and the open page beside it with words that are read out. `p` · `op` 0..1 the page slides out (default follows p) · `b` a book (`BOOKS[3]`) · `c` cloth colour (`CLOTH[3]`, same index as the book) · `kicker` · `text` without quotation marks, word for word as narrated · `hl` part of `text` (must match exactly), `mark` 0..1 its sweep · `foot` · `tag`, `tagLabel` · `x, y, w` (centred, 270, 1560) · `s` (50). About 500 tall.
```tsx
<BookCard p={t / 0.7} op={on('says', 0.8)} b={BOOKS[3]} c={CLOTH[3]} kicker="2023 పుస్తకంలోని రూపం" text="ఇదంతా భగవంతుడి లీల." hl="భగవంతుడి లీల" mark={on('leela', 0.9)} foot="మా తెలుగులో" tag="rec" />
```
**Volume**: one plain closed book: `b` `{ year, lang, kind }` · `w` (200; height 1.32 x w) · `c`. `year`, `lang`, `kind` are any short words. Place it in a `Box`. Never a real cover.

**BudgetBars**: budget heads as bars. `items` `{ label, crore, p? }[]` (value in crore; `p` grows the bar and counts the value) · `mode` `'in'` రాబడి green, `'out'` ఖర్చు brown · `p` · `title`, `sub` · `hl` lit bar · `max` value of a full bar (give two charts the same) · `note` (default అంచనాలు · పత్రికల్లో వచ్చిన పద్దులు, `null` for none; keep it) · `x, y, w` (centred, 1640) · `lw` label column (500). Height 200 + 94 per bar: seven bars at most.
Pass all items from the start with their own `p`: the sheet's height follows the number of items.
```tsx
<BudgetBars p={t / 0.6} sub="2026-27" items={[{ label: 'హుండీ, ఇతర మూలధన రాబడులు', crore: 1880, p: on('hundi', 1.1) }, { label: 'బ్యాంకు డిపాజిట్ల మీద వడ్డీ', crore: 1205, p: on('bank', 1.1) }]} />
```
**BalanceCheck**: two columns that reach the same total. `l`, `r` `{ head, items }`, items as above plus `hide: true` = counted in the sum but its figure is not printed · `p` · `sl`, `sr` 0..1 the two sums count up · `eq` 0..1 the "=" · `note` · `tag` (default `own`, `null` for none) · `x, y, w` (centred, 1640).
The sums are added from the items, and "=" is drawn only if they are equal. **In p55 give ప్రారంభ నిల్వ and ముగింపు నిల్వ `hide: true`**: those amounts must not be shown.
```tsx
<BalanceCheck p={t / 0.7} sl={on('sum', 1.1)} sr={on('sum', 1.1, 0.5)} eq={on('same', 0.5)} l={{ head: 'రాబడి వైపు', items: [{ label: 'రాబడి పద్దులన్నీ', crore: 4962.89 }, { label: 'ప్రారంభ నిల్వ', crore: 493.37, hide: true, p: on('open') }] }} r={{ head: 'ఖర్చు వైపు', items: [{ label: 'ఖర్చు పద్దులన్నీ', crore: 5162.65 }, { label: 'ముగింపు నిల్వ', crore: 293.61, hide: true, p: on('close') }] }} />
```
**YearRibbon**: 966 · 1491 · 1514 · 1803 · 1821 · 1843 · 1881 · 1933 · 1953 · 1987 · 2014 · 2022 · 2026. `at` the year now (must be one of these) · `from` where the marker comes from · `p` 0..1 the slide (1.2 to 1.6 s) · `appear` 0..1 · `x, y, w` (100, 836, 1720; 112 tall; `y={136}` for the top) · `note` pill under the lit year, 60 px more below the ribbon (with `note` keep y at or under 785).
Even steps, not to scale. Use it only in the paragraphs SEGMENTS 1.3 lists; other years are plain dates, so do not pass `years`. To carry the ribbon into the next scene with no slide, use `at` alone.
```tsx
<YearRibbon at={1491} from={2026} appear={t / 0.6} p={on('year', 1.4)} y={136} />
```
**KaliDots**: 1 against 432 as dots, exactly 24 x 18 (the p19 shot of the plan). `p` board and first dot · `z` 0..1 the view pulls back to all 432 (3 to 5 s) · `xp` 0..1 "432 రెట్లు" with the tag · `one`, `all`, `kicker` texts (defaults are the plan's) · `x, y` (100, 125; 1720 x 800).
**KaliScale**: the same comparison as two bars on one scale. `p` the short bar · `lp` the long bar runs out of the picture · `z` the view pulls back (3 to 5 s) · `xp` "×432" with the tag · `short`, `long` labels · `x, y, w` (centred, 180, 1720; 700 tall). The default short label says only "వెయ్యి": the paper's own words give no "years". Use one of the two, not both.
```tsx
<KaliDots p={t / 0.7} z={on('lakhs', 3.5)} xp={on('times', 0.9)} />
```
**RiverMap**: the two rivers and the land between. `p` sheet and coast · `palar`, `suvarna` 0..1 each river draws itself, then its name (1.4 s) · `land` 0..1 the hatching · `landLabel` · `dot` 0..1 the dot for తిరుపతి (default 1) · `x, y, w` (centred, 120, 1300; height 0.638 x w) · `rot`. **Suvarnamukhi is the northern river, Palar the southern.** It carries "నమూనా పటం · కొలతలకు కాదు". Example: skeleton above.

**CoinWeigh**: the two possible weights. `p` board, tag and coins · `a` the left result, సుమారు 4,760 కిలోలు · `b` the right result, దాదాపు 21,000 కిలోలు · `br` the bracket "4 రెట్లకు పైగా తేడా" · `note` (`null` for none) · `x, y, w` (centred, 135, 1720; 800 tall). The figures are fixed inside. Never end the shot with `a` up and `b` at 0.
```tsx
<CoinWeigh p={t / 0.9} a={on('small', 1.3)} b={on('large', 1.5)} br={on('times', 0.8)} />
```
**PlainCoin**: `d` diameter: a gold coin with an abstract device, for `Box`.

**DayNumbers**: numbers of one day. `date` · `kicker` · `items` two to four `{ n, cap, more?, unit?, pre?, dp?, icon?, c?, p? }` (`dp` decimals, `more` small line under the number: మందికి పైగా) · `p` · `t` (pass `T`) · `x, y, w` (centred, 210, 1740; 620 tall).
```tsx
<DayNumbers t={T} p={t / 0.8} kicker="ఒక్క రోజు" date="2026 డిసెంబరు 27" items={[{ n: 92000, more: 'మందికి పైగా', cap: 'దర్శనం చేసుకున్నారు', p: on('darshan', 1.2) }, { n: 4.76, dp: 2, pre: '₹', unit: 'కోట్లు', cap: 'హుండీ కానుకలు', icon: 'coin', p: on('hundi', 1.2) }]} />
```
**SealPair**: two wax seals pressed side by side, abstract devices only. `a`, `b` 0..1 each is pressed (0.7 s; the hit is at 0.45 of it) · `ca`, `cb` captions, `na`, `nb` small lines · `x, y` = centre of the pair and top of the seals (960, 210) · `d` (390) · `gap` between the centres (760) · `tone` `'light' | 'ink'`. **SealMark** is one seal alone: `k` `'petal' | 'lattice'`, `d c p`.
```tsx
<SealPair a={on('hanuman', 0.7)} b={on('srinivasa', 0.7)} ca="హనుమంత ముద్ర" na="జీయరు గారిది" cb="శ్రీనివాస ముద్ర" nb="ప్రభుత్వం వారిది" />
```

### General cards and numbers
**Quote**: quoted words. `p` · `text` without quotation marks, word for word as narrated · `hl` part of `text` to mark (must match exactly) · `mark` 0..1 the sweep · `who` a book or an office, never a private person's name · `date` · `tag`, `tagLabel` · `x, y, w` (310, 300, 1300; two lines at s 52 are about 320 tall) · `s` (52) · `rot` (0) · `from` `'R' | 'L' | 'B'`.
```tsx
<Quote p={on('q', 0.7)} text="ఈ ధనమంతా నీదే స్వామీ." hl="నీదే స్వామీ" mark={on('yours', 0.9)} who="కుబేరుడి మాట" date="దేవస్థానం పుస్తకం, 2023" tag="rec" />
```
**DocCard**: a paper sheet. `p` · `kicker`, `title`, `foot` · `lines` array · `lp` one progress per line, or `n` how many are shown (2.5 = two and a half) · `hl` index of the marked line, `hlP` 0..1 its sweep · `x, y, w` (360, 150, 1200), `h` (follows the text: about 230 + 70 per one-line row at s 42) · `s` (42) · `rot` (-0.8) · `from` · `children` placed on the sheet (a Stamp in an absolute div). Room is kept for hidden lines, so nothing jumps.
```tsx
<DocCard p={on('doc', 0.7)} kicker="కలెక్టర్ నివేదిక · 1803" title="లెక్కలు చదివే ఆచారం" lines={['రంగమండపంలో ఒక కొప్పెర', 'సంచికి రెండు ముద్రలు']} lp={[on('vessel'), on('seals')]} hl={1} hlP={on('seals', 0.8, 0.5)} />
```
**Counter**: digits that count up. `to` (whole numbers) · `from` (0) · `p` 0..1 (1 to 1.6 s) · `s` (180) · `c` · `unit` after, `pre` before. Inline: place it in a `Box`. At `p = 0` it shows `from` ("0"), so guard it:
```tsx
{on('n') > 0 && <Box x={120} y={400}><Counter to={11400000} p={on('n', 1.4)} s={150} unit="రామ టంకాలు" /></Box>}
```
**Stat**: one big number with a caption. `p` · `n` text (`'3'`) or a number · `count` + `cp` 0..1 count up (n must be a number) · `unit` · `cap` line under it (required) · `kicker` line above · `x, y, w` (120, 380, 800) · `s` (200; the block is about 2.1 x s tall) · `tone` `'light'` on dark, `'ink'` on paper · `c` · `align`.
```tsx
<Stat p={on('coins')} n={1400000} count cp={on('coins', 1.4)} unit="నిష్కాలు" kicker="అప్పు పత్రం · మొత్తం" cap="రామ ముద్ర ఉన్నవి" w={1100} s={170} />
```
**DateStamp**: a date that writes itself on. `p` (1 to 1.2 s) · `date` year first · `day` · `time` · `pt` 0..1 the time line (default follows p) · `x, y` (120, 560) · `s` (150; about 5.2 x s wide for "1803 జనవరి 31", more with the weekday, 2.1 x s tall) · `o` fade out. Do not invent a weekday.
```tsx
<DateStamp p={on('date', 1.1)} date="1803 జనవరి 31" x={110} y={150} s={110} />
```
**Lower**: lower third. `p` · `title` · `sub` · `tag`, `tagLabel` · `x, y` = its BOTTOM-left corner (90, 930) · `s` (46). One line each, no wrapping; about 135 tall with `sub`.
```tsx
<Lower p={Math.min(on('a', 0.6), 1 - on('b'))} title="నారాయణవనం" sub="పెళ్లి జరిగిన ఊరు అని సంప్రదాయం" tag="bel" />
```
**Compare**: a paper card with two columns. `p` · `lh, rh` headings · `lc, rc` their colours (green, red) · `l, r` content · `pl, pr` 0..1 each column · `mid` sign in the middle · `x, y, w, h` (160, 170, 1600, 700: set `h` to your content or the card looks empty). Keep the colours neutral when neither side is wrong: `lc={C.hill} rc={C.maroon}`.
```tsx
<Compare p={t / 0.7} y={300} h={420} lh="మొక్కు వడ్డీ" rh="అప్పు వడ్డీ" lc={C.hill} rc={C.maroon} pl={on('vow')} pr={on('loan')} l={<Bd s={46}>మొక్కు ఆలస్యమైతే వసూలు చేసే స్వామి</Bd>} r={<Bd s={46}>తన అప్పుకు వడ్డీ కట్టే స్వామి</Bd>} />
```
**Legend**: the four claim tags (p5). `p` 0..1 for all, or `[rec, bel, unk, own]` · `x, y` (120, 300) · `s` (44) · `dir` `'col' | 'row'` (a row is about 36 x s wide) · `notes` show the meaning (yes in a column) · `hi` one tag lit · `tone` `'light' | 'ink'`.
```tsx
<Legend p={[on('rec'), on('bel'), on('unk'), on('own')]} x={150} y={300} s={52} />
```
**Tag**: one claim tag: `k` · `s` (34) · `p` · `label` other words, same colour · `style`.

### Small parts
| component | props |
|---|---|
| `Box` | absolute placement: `x y r b w h style` (r, b = distance from the right and bottom edges) |
| `Paper` | cream card: `x y w h p rot pad (44) from style` |
| `Panel` | Paper docked at a side: `p side ('L', 'R', 'C') y (130) w (840) h pad (46)` |
| `Chip` | dark pill for text on pictures: `p s (36) bg c hold` (hold = keep its space before it appears) |
| `Hd` `Bd` `Ui` `Sub` `En` `Kicker` | text: heading, body serif, interface sans, small soft, Latin italic, small red label. `s c style`, and `w` (weight) on Bd and Ui. Hd is cream by default, Bd and Ui are ink: set `c` |
| `Rv` | fade and slide in: `p dy (26) dx (0) hold` |
| `Row` | bullet line on paper: `p s (44) c mark` |
| `Chk` | tick or cross line: `p ok s (42) c` (on a dark ground pass `c={C.cream}`). No crosses on the boards or on the loan paper |
| `TRow` | year at the left, text at the right: `p y (text) s (40) yw (250) c` |
| `Rule` | line that draws itself: `p m (22) c` |
| `Mark` | marker sweep around words inside a text: `p c` |
| `Stamp` | rubber stamp: `p s (60) c rot (-7) low`; 0.3 s looks right. `low`: room under the words, for letters with a consonant below the line (ద్దాం, చ్చి, ల్లో). Rare in this film: prefer `NotHere` |
| `Icon` | line icons: `k` lock doc book news q x ok key lamp leaf chat lens calc coin tree blank people river · `s c w` |
| `PlaceArt` | the emblem of a place alone: `k ('purana', 'books', 'budget') w sway` |
| `OldSheet` | the blank old paper of LoanPaper and RiverMap: `w h seed` |
| `SafeGuide` | draws the safe area (remove when done) |

### Digits in headings
`FONT.head` is two faces under one name. Telugu letters are Ramabhadra; digits, Latin letters and common punctuation are Noto Serif Telugu 800 (`public/tirumala/fonts/TirumalaDigits-800.woff2`), and `₹` comes from `TirumalaSigns-800.woff2`. kit.tsx loads both: do nothing.
All digits are equally wide (about 0.56 x the font size). `≠`, arrows and other symbols are in neither file: use an `Icon` or a drawn line.

### Known limits
- Lower, PlacesBoard names and pills, DateStamp, NotHere, Chip and WriteIn never wrap: long text runs out. Look at a still with the longest text.
- Ramabhadra hangs low below the line: leave at least 0.25 x its size before the next line or rule you place by hand.
- A two-line `Mark` sweeps both lines at once. `Paper` with `h` does not clip: longer text runs over its edge.
- Boards and tables are nearly as wide as the frame: do not place anything beside the full PlacesBoard, AnswersBoard, BookTable, CoinWeigh or KaliDots. CoinWeigh, KaliDots and RiverMap also fill the height, so there is no room for a YearRibbon with them.
- `KaliScale`'s lower third stays empty until `xp`.
- Tag colours alone do not separate the four tags for a colour-blind viewer: the icon and the words do, so never use a tag without its words.

