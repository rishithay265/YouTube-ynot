
## Paintings (owner: art)

**`05_inscription` was removed**: its carved rows looked like real letters. Wherever SEGMENTS.md names it (p32, p34, p96) use the 3D `JayaVijayaDoor` (`worn` for the rubbed lower rows), or `06_gajapati` for p96.

Fourteen JPEGs in `public/puri/art/<id>.jpg`, all 2560 x 1428. Use `staticFile("puri/art/01_temple_dawn.jpg")`.
The shape is 1.793:1, slightly wider than 16:9, so use `objectFit: "cover"` (a width-only fit leaves about 9 px uncovered at 1080p).
Sharp up to about 1.33x zoom at 1920 wide; much beyond that it goes soft.
Focal points are `[fx, fy]` fractions of the picture, 0,0 = top left. Example: `transformOrigin: "65% 9%"` with scale 1.0 to 1.15.
No deity, no party symbol, no weapon in any of them. "Avoid" = do not push the camera in there.

| id | shows | calm space for text | focal points | avoid / note |
|---|---|---|---|---|
| 01_temple_dawn | Puri temple from outside the wall at dawn, wheel and flags, pilgrims from behind | left (sky, x 0-0.52, y 0.05-0.75), dark text | [0.65, 0.09] wheel; [0.70, 0.55] spire and hall | small plain stone knobs under the roof crown (0.65, 0.25): no close-up |
| 02_towel_team | five barefoot men in cotton cloths from behind, lamp-lit corridor, old door, search light | left (stone wall, x 0-0.50), cream text | [0.66, 0.53] search light; [0.73, 0.28] door | generic corridor, not a record of the real place; scribble-like wood marks on the door |
| 03_snake_team | five snake rescuers waiting in the shade by a stone wall, hooks and empty cloth bags | right (wall, x 0.52-1), best on a panel: textured, with a door at 0.75 | [0.37, 0.50] the two standing men; [0.17, 0.79] cloth bags | seated men (0.18-0.25, 0.52): parts of cheeks show |
| 04_record_room | record room, cloth-tied files, brown envelope with red wax seal in window light | none really; use a solid panel on the left (x 0-0.42) | [0.79, 0.73] seal; [0.89, 0.30] window | busy picture |
| 06_gajapati | king from behind watching a carver cut a black slab; tray with crown, ear ornaments, necklace, bangles | right (pale courtyard, x 0.65-1) with a soft panel | [0.56, 0.71] tray; [0.33, 0.56] chisel | king's and carver's heads: part-profiles show. Imagined scene, not a portrait |
| 07_elephants | sixteen elephants with chests on a road to a distant spire at dusk | top left and centre (sky, x 0-0.80, y 0.05-0.40), dark text | [0.90, 0.33] spire; [0.20, 0.68] front elephants | LEGEND: needs the belief tag. Retouched road at (0.62-0.70, 0.50) |
| 08_palm_leaf | palm-leaf bundles, carved wooden covers, iron stylus, oil lamp on a desk | right (x 0.60-1), dark text | [0.38, 0.47] stylus; [0.47, 0.22] lamp | the writing is invented marks |
| 09_rath | three chariots on the wide road, huge crowd, spire in the distance | top right (x 0.55-1, y 0.05-0.28), dark text | [0.50, 0.55] chariots; [0.315, 0.16] spire | chariot openings are plain dark and empty: keep the chariots wide, no push-in |
| 10_court | colonial brick court with arches and a clock tower, banyan, morning light | left (sky, x 0-0.38, y 0.05-0.70), dark text | [0.49, 0.32] clock tower; [0.42, 0.70] porch | generic building: do not caption it as a photo of the Orissa High Court. Parapet pattern looks like letters up close |
| 11_radar_team | two scientists from behind with a yellow wheeled radar, laptop with grey bands | left (x 0-0.48), dark text or panel | [0.66, 0.69] radar; [0.92, 0.62] laptop | generic hall; laptop bands are not real survey data |
| 12_repair | masons fitting a new stone block, bamboo scaffold, new steel beams, work lamp | right (dark wall, x 0.52-1, y 0.25-0.85), cream text | [0.29, 0.39] new block; [0.53, 0.81] lamp | darkest of the set; left mason's cheek and nose tip show. Imagined interior: use the reconstruction label |
| 13_count_table | table from above: hands, loupe, balance, ornaments on yellow, white and red cloths, blank slips, ledger | left (wood, x 0-0.42), cream text | [0.71, 0.28] loupe; [0.70, 0.67] balance | ornaments are generic, not the real items |
| 14_jeweller | old jeweller's hands lifting a necklace into a ray of sunlight | left (stone wall, x 0-0.52, y 0.20-0.95), cream text | [0.73, 0.50] necklace; [0.36, 0.08] window | necklace is generic |
| 15_town_sea | aerial view of the temple town, straight road, beach and the Bay of Bengal | top (sky, full width, y 0.05-0.24), dark text | [0.365, 0.40] spire; [0.72, 0.42] beach | layout is not a true map of Puri |

To rebuild the film copies (no image calls): `python3 research/puri/art/make_jpgs.py [id ...]`.
It applies local touch-ups or crops to 01, 02, 03, 04, 05, 07, 09 and 11; the PNGs in `research/puri/art/` are the untouched originals,
so do NOT use the PNGs in the film.


## START HERE: how to write a segment (owner: kit)

You own two files: `src/episodes/puri/seg/sNN.tsx` (your scenes) and `research/puri/beats/sNN.json` (when each scene plays and what
it reacts to). A program turns the beats into times; the player shows your scene of the current beat with the film chrome on top.
You never write a time in seconds that depends on the narration: you name a spoken phrase and react to it.

### The loop
```bash
cd /home/user/youtube-ynot
# 1. edit research/puri/beats/s03.json and src/episodes/puri/seg/s03.tsx
# 2. rebuild YOUR timeline only (prints every beat with its start, its length, and each cue's seconds after the beat's start)
python3 research/puri/build.py --seg 03
# 3. type-check
npx tsc --noEmit 2>&1 | grep -E "puri/(seg/s03|entries/s03)"
# 4. look. Seconds are FILM seconds (step 2 prints them). Last number = scale (0.5 for layout, 1 for texture and type)
research/puri/stills.sh src/episodes/puri/entries/s03.entry.tsx PuriSeg /tmp/claude-0/s/127804479880/scratchpad/puri_build/s03 412.5,418,421.3 0.5
```
Stills are named `PuriSeg_t04125.jpeg` (tenths of a second: 412.5). Two seconds that round to the same tenth overwrite each other.
Many stills in one call are cheap, a new call bundles again, so ask for ten at once. The script waits for the shared render lock.
Every time you change the JSON you must run step 2 again, otherwise you are looking at the old timing.
Never run `build.py` without `--seg` and never with `--mix` or `--captions` (the director does that).

### Segment file skeleton (`src/episodes/puri/seg/s03.tsx`)
```tsx
import React from 'react';
import type { Scene, SceneMeta } from '../shell';
import { Art, DocCard, Ground, Lower, YearRibbon, Box, Tag } from '../kit';

const order: Scene = ({ t, d, T, on }) => (            // a scene fills the whole frame, background included
  <>
    <Ground t={T} tone="desk" />
    <YearRibbon at={2018} from={1985} appear={t / 0.6} p={on('year', 1.4)} y={136} />
    <DocCard p={on('court', 0.6)} title="ఒడిశా హైకోర్టు ఆదేశం" kicker="2018 మార్చి 22" y={330}
      lines={['కట్టడం ఎలా ఉందో చూసి చెప్పండి']} lp={[on('look')]} hl={0} hlP={on('look', 0.8, 0.5)} />
  </>
);

const towels: Scene = ({ t, d, on }) => (
  <>
    <Art id="02_towel_team" from={[0.5, 0.5, 1]} to={[0.6, 0.45, 1.2]} u={t / d} scrim="L" />
    <Lower p={on('towel', 0.6)} title="నూలు తువ్వాలు మాత్రమే" tag="rec" />
  </>
);

export const SCENES: Record<string, Scene> = { order, towels };          // these two exports are required, with these names
export const META: Record<string, SceneMeta> = {
  order: { src: 'ఆధారం: PTI, 2018 ఏప్రిల్ 4' },
  towels: { recon: true, src: 'ఆధారం: PTI, 2018 ఏప్రిల్ 4' },
};
```
Rules: a scene is a pure function of its props. No `useCurrentFrame` (use `t` / `T`; the player also draws your last frame under the next
scene's fade), no `useFrame`, no `Math.random` (use `seeded(n)` from the kit), no timers. `useMemo` is fine.
Do not import another segment. The scaffold's `todo` scene comes from `import { Todo } from '../shell'`; remove it when nothing uses it.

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
- `since(sp, 'cue')` (from `../shell`) gives seconds since a cue, negative before it, for physical motion after a moment.
- Something that should arrive with the scene and not with a word: `p={t / 0.6}` (all components clamp `p`), or `clamp((t - 1) / 0.6)`.

### The beats file (`research/puri/beats/s03.json`)
```json
[
 { "p": 18, "scene": "order", "cues": { "year": "రెండు వేల పద్దెనిమిది", "sfx_paper": "ఒడిశా హైకోర్టు", "court": "ఒడిశా హైకోర్టు", "look": "ఎలా ఉందో చూసి" }, "mood": "calm" },
 { "p": 19, "scene": "towels", "cues": { "towel": "నూలు తువ్వాలు" } },
 { "p": 19, "scene": "sixteen", "start": "మిగిలిన పదహారు మంది", "cues": { "time": "మధ్యాహ్నం రెండు గంటల" }, "mood": "tense" }
]
```
| key | meaning |
|---|---|
| `p` | paragraph the beat starts in (0-based). Your first beat must be on your first paragraph, without `start` |
| `scene` | a key of `SCENES`. Two beats may use the same scene |
| `start` | optional phrase inside paragraph `p` where the beat starts; needed for the second beat on one paragraph. Without it: the paragraph's first word |
| `cues` | name to phrase, in SPOKEN ORDER. Each is searched from the cue before it up to the next beat, so a cue may lie in a later paragraph that the beat covers. Two cues may name the same phrase |
| `mood` | optional: `calm` (default), `tense` (low drone, slow pulse), `warm` (bright pad), `reveal`. Moods glide over about 3 s: set them per passage, not per line |
| `note` | optional, ignored: a remark for yourself |

- A beat lasts until the next beat starts; the last one until the next segment starts. A paragraph without a beat of its own is simply covered by the beat before it.
- A phrase is matched on WHOLE words exactly as the narration spells them (`research/puri/NARRATION.txt`); punctuation does not matter. The numbers are spelled out there: write `పదిహేడు మంది`, not `17 మంది`. Two or three words are best.
- `"a|b"` tries a, then b. `"నూలు తువ్వాలు @+0.4"` moves the cue 0.4 s later (`@-0.3` earlier).
- A beat starts 0.22 s before its first word, a cue 0.08 s before its phrase.
- A cue whose name starts with one of these ALSO plays a sound: `sfx_stamp`, `sfx_paper`, `sfx_tick`, `sfx_swoosh`, `sfx_draw` (pencil), `sfx_bell`. Add an ending to use one twice: `sfx_stamp_2`. It is a normal cue too (`on('sfx_stamp')`). Use few: two or three a minute. Each chapter already has its bell.
- A beat MUST start (no `start`) on the chapter paragraphs: 0, 9, 13, 18, 20, 24, 31, 41, 49, 57, 65, 69, 79, 91.
- If build.py prints ERROR it says which beat and which words it searched, and leaves your old timeline in place.

### META: labels the player draws for you
| key | effect |
|---|---|
| `src: '…'` | the source strip, bottom-left. One line, up to about 110 characters (longer is cut with an ellipsis). Take the name from FACTS.md. Consecutive scenes with the same text keep it still |
| `recon: true` | "నమూనా చిత్రం · నిజమైన ఫోటో కాదు" top-right. REQUIRED for every view of the inside of the treasury, 3D or painted |
| `label: '…'` | another text in the same place, for example `'ఊహాచిత్రం'`; `recon` wins |
| `chrome: false` | hides the chapter label for this scene (rare) |
| `nofade: true` | hard cut from the scene before instead of the 0.35 s cross-fade: use it when the scene carries on the same picture |
META is per scene, not per moment. If the source changes in mid-scene, make two scenes.

### Safe area
Text and cards stay inside **x 56..1864, y 110..960** (`SAFE = { l, r, t, b, w: 1808, h: 850 }`). Above it: chapter label (left; it is large for the first 3 s
of a chapter and reaches y 110, x 500) and reconstruction label (right). Below it: source strip (y 1005..1054) and progress line. Backgrounds fill all of
1920 x 1080. Put `<SafeGuide />` last in a scene to see the box; remove it before you finish.

### Good to know
- Your entry and the full film show the identical frame at the same second. The one exception is the first 0.35 s of your segment: the full film fades from the previous segment's last scene.
- A red slate "scene … is not in SCENES" = a name in the JSON that your module does not export.
- 3D scenes: see the Stage3D, sets and props sections of this file. 2D components go on top of the stage as normal elements in the same scene.

## Fact warning: p82, "147 against 118"
FACTS.md has no line for 147 or 118; both rest on one news site: [OdishaBytes, 12 Apr 2026](https://odishabytes.com/puri-jagannath-temples-outer-ratna-bhandar-count-shows-increase-in-jewels-inner-vault-audit-starts-tomorrow/amp) (read: "found 147 ornaments in the Bahara Bhandar, up from 118 recorded during the previous inventory"; it gives no reason and does not say who supplied the figures).
On screen: no big counter or `Stat` for 147, and never the `rec` tag. Show it only as that site's report, with the site's name and date in the source strip while it is visible, and with the narrator's line that the report does not explain the difference.

## 2D kit (owner: kit) `import { … } from '../kit'`

Every component is a pure function of its props. `p` is always progress 0..1 (0 = not there, and most render nothing at 0); pass `on('cue', seconds)`.
All sizes are pixels in a 1920 x 1080 frame; `s` is a font size; `x, y` is the top-left corner unless it says otherwise.
See everything moving: `research/puri/stills.sh src/puri.entry.tsx PuriKitDemo <outDir> 5.5,11.5,17.5,23.5,29.5,35.5,41.5,47.5 0.5` (one page per 6 s; code at the end of kit.tsx).

### Constants and helpers
`W 1920`, `H 1080`, `FPS 30` · `FONT.head` (Ramabhadra: headings, big numbers), `FONT.body` (Noto Serif Telugu 500/700/900), `FONT.ui` (Anek Telugu 500/700/800), `FONT.en` ·
`C` colours: `paper paper2 ink inkSoft line red redDeep gold goldHi teak cream marker` and the tag colours `rec bel unk` · `DARK` (dark pill ground) · `SAFE` · `light` (style with the text shadow for text on a picture) · `shadow` (the same as a string) ·
`RECON_LABEL` (= `ReconLabel`) · `clamp(v, a = 0, b = 1)`, `lerp(a, b, t)`, `smooth(x)`, `easeOut(x)`, `backOut(x)` (small overshoot) · `seeded(n)` returns a function giving repeatable 0..1 numbers · `inr(12838)` gives `"12,838"`, Indian grouping.

### Backgrounds
**Art**: a painting filling the frame with a camera move. The ids and calm areas are in the Paintings section.
`id` · `from`, `to`: `[fx, fy, zoom]`, fx and fy 0..1 = the point of the painting placed at the frame's centre, zoom 1 = whole picture (keep at or under about 1.35; it softens above) · `u` 0..1 along the move · `ease` slow start and end ·
`dim` 0..1 darkens all (0.4 to 0.6 under cards) · `scrim` `'L' | 'R' | 'T' | 'B'` dark gradient on the side where your text goes · `scrimK` 0..1 (0.8) · `vig` 0..1 vignette (0.3) · `o` 0..1 opacity.
At zoom 1 nothing can pan (the picture never leaves the edges): start at 1.05 or more to see sideways movement. A missing file shows a dark ground with its name, never a crash. `hasArt(id)` tells you.
`<Art id="10_court" from={[0.5, 0.45, 1.05]} to={[0.45, 0.4, 1.2]} u={t / d} scrim="L" />`

**Ground**: dark ground for motion graphics, with drifting light and dust. `t` seconds (pass `T`) · `tone` `'teak' | 'desk' | 'stone' | 'night'` · `dust` number of motes (36) · `lx`, `ly` 0..1 where the light is (0.3, 0.3). `<Ground t={T} tone="desk" />`

### Film devices
**QBoard**: the four-question board. `rows`: exactly four, order పాములు, సొరంగం, నగలు, తాళం చెవులు. Each row is
`{ s, text?, note?, from?, fromText?, p? }`: `s` the state now, `from` the state before (default `'open'` in the full board), `p` 0..1 the change (a flip with a glow; default 1 = done), `text` status words (default below; at most about 22 letters), `note` small second line (at most about 45 letters).
States: `open` ("?") · `bel` భక్తుల నమ్మకం · `off` అధికారుల ప్రకటన ఉంది · `count` లెక్క ఇంకా సాగుతోంది · `none` బహిరంగ జవాబు లేదు.
Board props: `p` the board arrives · `rp` `[0..1 x 4]` each row arrives · `focus` index 0..3 lit, others dimmed · `t` seconds (pass `T`) moves the dots of `count` · `x, y, w` (default centred, w 1500, height 720 with title or 600 without; do not go under w 1300) · `title` (default నాలుగు ప్రశ్నలు, `null` for none).
`compact`: four chips about 805 x 78; `x, y` is then the corner named by `anchor` `'tl' | 'tr' | 'bl' | 'br'` (default the bottom-right corner of the safe area, `br`). In compact form text and note are not shown, and a row that changes needs an explicit `from`.
```tsx
<QBoard t={T} p={t / 0.6} rp={[on('q1'), on('q2'), on('q3'), on('q4')]} rows={[{ s: 'off', p: on('two', 0.9) }, { s: 'off', p: on('two', 0.9, 0.3) }, { s: 'count', p: on('third', 0.9) }, { s: 'none', p: on('noAnswer', 0.9) }]} />
<QBoard compact p={on('board')} focus={0} rows={[{ s: 'bel', from: 'open', p: on('board', 1, 0.6) }, { s: 'open' }, { s: 'open' }, { s: 'open' }]} />
```
**YearRibbon**: 1466 · 1926 · 1960 · 1978 · 1985 · 2018 · 2024 · 2025 · 2026 (only these; TypeScript refuses others). `at` the year now · `from` where the marker comes from · `p` 0..1 the slide (give it 1.2 to 1.6 s) · `appear` 0..1 · `x, y, w` (160, 836, 1600; height 112; use `y={136}` for the top) · `note` pill under the lit year, 50 px more below the ribbon (with `note`, keep y at or under 795).
`<YearRibbon at={2024} from={2018} appear={t / 0.6} p={on('y2024', 1.4)} y={136} />`

**Quote**: quoted words. `p` · `text` without quotation marks, word for word as narrated · `hl` part of `text` to mark (must match exactly) · `mark` 0..1 the sweep · `who` the office, never a name · `date` · `tag` `'rec' | 'bel' | 'unk'` · `x, y, w` (310, 300, 1300; height follows the text: two lines at s 52 are about 320) · `s` (52) · `rot` degrees (0) · `from` `'R' | 'L' | 'B'`.
`<Quote p={on('q', 0.7)} text="లోపలి గదిలో మాకు ఏ రహస్య సొరంగమూ కనిపించలేదు." hl="ఏ రహస్య సొరంగమూ" mark={on('none', 0.9)} who="కమిటీ అధ్యక్షుడు" date="2024 జూలై 18" tag="rec" />`

**DocCard**: a paper sheet. `p` · `kicker`, `title`, `foot` · `lines` array · `lp` one progress per line, or `n` how many are shown (2.5 = two and a half) · `hl` index of the marked line, `hlP` 0..1 its sweep · `x, y, w` (360, 150, 1200), `h` (follows the text: about 230 + 70 per one-line row at s 42) · `s` (42) · `rot` (-0.8) · `from` · `children` placed on the sheet (a Stamp in an absolute div). Room is kept for hidden lines, so nothing jumps.
`<DocCard p={on('doc', 0.7)} title="ఎప్పుడూ వాడని నగలు" lines={['రెండు తాళాలు', 'పైన కమిటీ ముద్ర']} lp={[on('two'), on('seal')]} hl={0} hlP={on('two', 0.8, 0.5)}><div style={{ position: 'absolute', right: 60, bottom: 40 }}><Stamp p={on('sfx_stamp', 0.3)}>1960</Stamp></div></DocCard>`

**Counter**: digits that count up. `to` · `from` (0) · `p` 0..1 (give it 1 to 1.6 s) · `s` (180) · `c` · `unit` after, `pre` before. Inline: place it in a `Box`. At `p = 0` it shows `from` ("0"), so guard it: `{on('n') > 0 && <Box x={120} y={400}><Counter to={324} p={on('n', 1.2)} unit="పేజీలు" /></Box>}`

**Stat**: one big number with a caption. `p` · `n` text (`'3'`) or a number · `count` + `cp` 0..1 count up (n must be a number) · `unit` · `cap` line under it · `kicker` line above · `x, y, w` (120, 380, 800) · `s` (200; the block is about 2.1 x s tall) · `tone` `'light'` on dark, `'ink'` on paper · `c` · `align`.
`<Stat p={on('gold')} n={12838} count cp={on('gold', 1.5)} unit="భరీలు" kicker="1978 లెక్క · బంగారం" cap="454 బంగారు వస్తువులు" />` (12,838 భరీలు at s 200 is about 840 wide)

**DateStamp**: date and time of a cold open. `p` the date writes on (1 to 1.2 s) · `date` year first · `day` · `time` · `pt` 0..1 the time line (default follows p) · `x, y` (120, 560) · `s` (150; about 7.1 x s wide with the weekday, 2.1 x s tall) · `o` fade out.
`<DateStamp p={on('date', 1.1)} date="2024 జూలై 14" day="ఆదివారం" time="మధ్యాహ్నం 1:28" pt={on('time')} />`

**Lower**: lower third. `p` · `title` · `sub` · `tag` · `x, y` = its BOTTOM-left corner (90, 930) · `s` (46). One line each, no wrapping; about 135 tall with `sub`. `<Lower p={Math.min(on('a', 0.6), 1 - on('b'))} title="పాములు పట్టే బృందం" sub="బయట సిద్ధంగా ఉంది" />`

**Compare**: a paper card with two columns. `p` · `lh, rh` headings · `lc, rc` their colours (green, red) · `l, r` content · `pl, pr` 0..1 each column · `mid` sign in the middle (`'≠'`) · `x, y, w, h` (160, 170, 1600, 700: set `h` to your content or the card looks empty).
`<Compare p={t / 0.7} h={480} lh="నిబంధన" rh="తలుపుకు ఉన్నవి" mid="≠" pl={on('rule')} pr={on('door')} l={<Hd s={150} c={C.rec}>2 తాళాలు</Hd>} r={<Hd s={150} c={C.red}>3 తాళాలు</Hd>} />`

**Legend**: the three claim tags. `p` 0..1 for all, or `[rec, bel, unk]` · `x, y` (120, 300) · `s` (44) · `dir` `'col' | 'row'` · `notes` show the meaning (yes in a column) · `hi` one tag lit · `tone`. The notes need a calm, dark ground. `<Legend p={[on('rec'), on('bel'), on('unk')]} />`

**Tag**: the claim tag itself. `k`: `rec` పత్రాల్లో ఉంది · `bel` నమ్మకం · `unk` ఎవరికీ తెలియదు · `s` (34) · `p` · `label` other words, same colour (`<Tag k="unk" label="మాకు తెలియదు" />` when the narrator says only "we do not know"; `Lower` and `Quote` take the same as `tagLabel`, a `QBoard` row as `text`). Every claim on screen wears one. `<Tag k="bel" p={on('belief')} s={40} />`

### Small parts
| component | props |
|---|---|
| `Box` | absolute placement: `x y r b w h style` (r, b = distance from the right and bottom edges) |
| `Paper` | cream card: `x y w h p rot pad (44) from style` |
| `Panel` | Paper docked at a side: `p side 'L'|'R'|'C' y (130) w (840) h pad (46)` |
| `Chip` | dark pill for text on pictures: `p s (36) bg c hold` (hold = keep its space before it appears) |
| `Hd` `Bd` `Ui` `Sub` `En` `Kicker` | text: heading, body serif, interface sans, small soft, Latin italic, small red label. `s c style`, and `w` (weight) on Bd and Ui. Hd is cream by default, Bd and Ui are ink: set `c` |
| `Rv` | fade and slide in: `p dy (26) dx (0) hold` |
| `Row` | bullet line on paper: `p s (44) c mark` |
| `Chk` | tick or cross line: `p ok s (42) c` |
| `TRow` | year at the left, text at the right: `p y (text) s (40) yw (250) c` |
| `Rule` | line that draws itself: `p m (22) c` |
| `Mark` | marker sweep around words inside a text: `p c` |
| `Stamp` | rubber stamp: `p s (60) c rot (-7)`; short duration (0.3 s) looks right. `low`: room under the words, for letters with a consonant below the line (ద్దాం, చ్చి, ల్లో); the centre stays in place. A `padding` or `margin` in `style` overrides it |
| `Icon` | line icons: `k` lock doc book news q x ok key lamp, `s c` |
| `QIcon` | the four question icons: `k` snake tunnel jewel key, `s c w` |
| `SafeGuide` | draws the safe area (remove when done) |

### Digits and punctuation in headings
`FONT.head` is two faces under one family name, "Ramabhadra". Telugu letters and the space are Ramabhadra. Digits, Latin letters and
punctuation (`! " % ( ) + , - . / : ?` and `· × – — ‘ ’ “ ” • …`) are Noto Serif Telugu at weight 800, from `public/puri/fonts/PuriDigits-800.woff2`.
`kit.tsx` loads it, so every heading, `Counter`, `Stat`, `DateStamp`, `Stamp` and hand-written `fontFamily: FONT.head` or `"Ramabhadra"` (SVG text too) has it: do nothing.
Reason: Ramabhadra's own Latin glyphs are an Arial-like bold, and its ellipsis is three low dashes. Do not work around either any more.
- All digits are equally wide, 0.559 x the font size (0.555 before), so numbers keep their width to within 1%. `?` is 7% narrower than before, brackets 23% wider, `/` 37% wider. Line height and Telugu glyphs are unchanged.
- `₹` comes from `public/puri/fonts/PuriSigns-800.woff2` (Noto Serif 800, the same design). `≠`, arrows and other symbols are in neither file and fall back to a system font: use an `Icon` or a drawn line.
- `FONT.ui` numbers (chapter label, times in `DateStamp`, kickers) stay Anek Telugu 800, `FONT.body` numbers stay Noto Serif Telugu.
- The face applies to the whole page: in `src/Root.tsx` (Remotion Studio) the Padmanabha film shows the new digits too. Its own entry, `src/padmanabha.entry.tsx`, does not load this kit and is unchanged.
- The file is a subset of `public/padmanabha/fonts/NotoSerifTelugu-normal-900-latin.woff2` fixed at wght 800 (Noto, SIL Open Font License 1.1). The `₹` is a subset of Noto Serif from the Google Fonts repository (same licence), fetched once. A render needs no network.

### Known limits
- Titles of Lower, QBoard and DateStamp never wrap: long text runs out. Look at a still with the longest text.
- Ramabhadra (`FONT.head`) hangs low below the line: leave at least 0.2 x its size before the next line you place by hand.
- Two-line `Mark` sweeps both lines at once.
- `Paper` with `h` does not clip: text longer than the card runs over its edge.

## Build, player and mix (owner: kit; for the director)
- `python3 research/puri/build.py` all timelines · `--captions` also `research/puri/captions_te.srt` · `--mix` also `public/puri/mix.wav` (about 5 minutes, 297 MB; run it at the end: every stills call copies the whole public folder, so an early mix slows all writers. A trial mix of the scaffold film is in out/puri/mix-scaffold.wav).
- `shell.tsx`: `Player` (`parts: { tl, seg }[]`), `PuriSeg`, `FILM` (meta.json), `PURI_LEN`, `XFADE` 0.35, `CHAPTER_BIG` 3, `Todo`, `since`, `propsAt`. `film.tsx`: `PuriFilm`. Entries: `src/puri.entry.tsx` (PuriFilm, PuriKitDemo), `entries/sNN.entry.tsx` (PuriSeg). Also registered in `src/Root.tsx`.
- The film plays `public/puri/mix.wav` when it exists and is silent otherwise.


# 3D base (`src/episodes/puri/three/base.tsx`) - owner: base

Units: metres, seconds, degrees in props (except mesh `rotation` and `Copy.r`, which are radians as in three). +Y is up; a camera at +Z looks toward -Z.
Everything is a pure function of props: pass `t` in seconds (`frame / 30`). Never use useFrame, timers or Math.random.
Import from `'../three/base'` (scenes in seg/) or `'./base'` (inside three/).

Small maths used in every example here, exported from `three/base` (import them, do not copy them):
```tsx
import { Stage3D, ss, clamp01, mix, Panel as Panel3, type Cam as Cam3 } from '../three/base';
```
- `ss(from, to, t)` 0 before `from`, 1 after `to`, eased between. `clamp01(x)`. `mix(a, b, k)` = a at k 0, b at k 1.
- **Name clash:** `../kit` also exports `Panel` (a 2D paper card) and `Cam` (a camera on a painting, `[fx, fy, zoom]`). A file that uses both must alias the 3D ones as above; in the examples below read `Panel` as `Panel3` and `Cam` as `Cam3`.

Smallest complete shot:
```tsx
const cam = handheld(camPath([
  { t: 0, pos: [-0.8, 1.5, 3], look: [0, 1, 0], fov: 40 },
  { t: 7, pos: [0.4, 1.3, 2.2], look: [0, 0.9, 0] },
], t), t, 0.6);
<Stage3D cam={cam} shadows exposure={1.2} fog={['#050302', 4, 12]}>
  <LampLight pos={[0.6, 1.4, 1]} t={t} castShadow />
  <Panel size={[6, 3]} mat="stone" position={[0, 1.5, -1]} receiveShadow />
  <Floor size={[6, 6]} mat="stoneFloor" position={[0, 0, 0]} receiveShadow />
  <Block size={[0.9, 0.5, 0.5]} mat="teak" r={0.006} position={[0, 0.25, 0]} castShadow receiveShadow />
  <Dust t={t} light={[0.6, 1.4, 1]} />
</Stage3D>
```

## Stage3D
Fills the frame (AbsoluteFill). ACES filmic tone mapping, sRGB. Two can be mounted at once (tested cross-fade: wrap one in an AbsoluteFill with opacity).
| prop | meaning | default |
|---|---|---|
| `cam` | `{pos, look, fov?, roll?, near?, far?}`; fov is vertical degrees (40), roll degrees, near 0.05, far 150 m | required |
| `q` | render scale 0.3..1; canvas is 1920q x 1080q stretched to the frame | 0.75 |
| `shadows` | shadow maps on/off. ALSO needs `castShadow` on one light, `castShadow`/`receiveShadow` on objects. Do not toggle it during a shot | false |
| `exposure` | brightness before tone mapping, about 0.5..2 | 1 |
| `bg` | background colour; `'none'` = transparent canvas over whatever is behind | '#050302' |
| `fog` | `[colour, near m, far m]`; use the bg colour | none |
| `env` | what metals and polished stone reflect: `'lamp'` (dark room, one warm flame), `'day'`, `'none'` (metals go black) | 'lamp' |
| `envIntensity` | strength of reflections AND of the soft fill in shadows; 0.3 = very dark room, 1 = readable | 1 |
| `envRot` | degrees; turns the reflected surroundings, moves highlights on metal | 0 |
| `vignette`, `grain` | 0..1, the FilmLook overlay (0 = off) | 0.45, 0.04 |
| `style`, `children` | style of the outer AbsoluteFill; the 3D content | |

## Camera helpers (pure)
- `camPath(keys, t): Cam` - `CamKey = {t, pos, look, fov?, roll?}`, keys in rising t. Smooth speed through keys, never overshoots, starts and ends at rest, holds before the first and after the last key. A missing fov/roll repeats the previous key's. An axis that reverses direction at a key comes to rest there on that axis. To be already moving at the cut, put the first key 1-2 s before the shot starts and the last key after it ends.
- `orbit(centre, radius, height, angleDeg, fov?): Cam` - angle 0 = camera on the +Z side, positive goes toward +X; height is above centre; looks at centre.
- `drift(t, amount = 1, seed = 0): [x,y,z]` - slow handheld wander, at most about 1.5 cm x amount.
- `handheld(cam, t, amount = 1, seed = 0): Cam` - applies drift to a camera. Use 0.3-0.6 for close-ups of small objects.
- `flicker(t, amount = 0.08, seed = 0)` - lamp brightness multiplier around 1. `rng(seed)()` - seeded 0..1 random.

## Materials
Names (`MatName`, list in `MAT_NAMES`) and metres covered by one texture repeat (`TILE[name]` = [U, V]):
| name | what | tile m |
|---|---|---|
| `stone` | khondalite wall laid in courses, dark joints, stains, chips; 8 courses per tile (about 0.24-0.36 m each) | 2.4 x 2.4 |
| `stoneFloor` | the same stone as large slabs, dusty joints, foot polish | 3 x 3 |
| `stoneBlock` | one unbroken weathered face, no joints: pillars, lintels, steps, mouldings | 1.8 x 1.8 |
| `granite` | new grey granite | 0.5 |
| `plaster` | old lime plaster, hairline cracks, flaked patches | 2.6 |
| `chlorite` | polished black chlorite (reads very dark green-black) | 0.6 |
| `teak` | old teak, grain along U | 1.2 along x 0.4 across |
| `paper`, `lac` | aged paper; red sealing lac | 0.3; 0.12 |
| `iron`, `rust`, `steel` | forged dark iron with rust specks; heavily rusted iron; brushed stainless (brushing along U) | 0.3 |
| `silver`, `brass`, `gold` | tarnished silver; aged brass; worn gold | 0.25; 0.25; 0.2 |
| `velvetYellow`, `velvetWhite`, `velvetRed` | cloth | 0.3 |

Three ways to get one: `mat="teak"` on the helpers below (best: texture size is then correct by itself), `M.teak` (or `const m = useMat(); m.teak`), or
`mat(name, {repeat?, tint?, rough?, bump?, env?})`:
- `repeat: [u, v]` repeats across UV 0..1, for your OWN geometry (lathe, extrude, torus). For ExtrudeGeometry/ShapeGeometry, whose UVs are already in metres, use `repeat: [1/TILE.x[0], 1/TILE.x[1]]`.
- `tint` multiplies colour (hex; only darkens or shifts), `rough` multiplies roughness (0.6 shinier), `bump` multiplies relief (0 = flat), `env` multiplies reflections.
Example: `<mesh geometry={ringGeo} material={mat('brass', { repeat: [6, 1], rough: 0.7 })} />`
Materials are cached and SHARED: never mutate or dispose them; do not animate `tint` and friends (each new value makes a new material and shader). Do not `.clone()` them either: three drops the shader patch on clones, which removes the large-wall variation.

## Geometry helpers
Components accept all normal mesh props (`position`, `rotation`, `castShadow`, `receiveShadow`, `scale`...). Anchor = CENTRE of the shape. `mat` = a name or any THREE.Material (then pass `tile={[u, v]}` in metres to size its texture).
- `<Block size={[x,y,z]} mat r={0} grain="x"|"y"|"z" seed seg />` - box; `r` = rounded edge radius in metres (a little, 0.003-0.01, catches light and makes it real), `grain` = the axis the wood grain follows (set `"y"` for posts), `seed` shifts the texture so equal boxes differ.
- `<Panel size={[w,h]} mat seed />` - flat wall facing +Z, one-sided. Its texture starts at the lower-left corner.
- `<Floor size={[x,z]} mat seed down />` - flat, facing up; `down` = ceiling facing down. Give the height through `position`.
- `<Cyl radius={r | [top, bottom]} height mat seg={24} open />` - along Y. `<Ball radius mat seg={32} />`.
- Raw cached geometries: `boxGeo(w,h,d,name?,{r,grain,seed,seg,tile})`, `panelGeo(w,h,name?,{seed,tile})`, `cylGeo(rTop,rBottom,h,name?,{seg,open,tile})`, `ballGeo(r,name?,{seg,tile})`. Cached per size: do NOT animate the size arguments; animate `scale`.
- `<Copies geometry material items={[{p:[x,y,z], r?:[rad,rad,rad], s?: number|[x,y,z]}]} castShadow receiveShadow />` - many copies in one draw call. Example: `<Copies geometry={boxGeo(0.5,3,0.5,'stoneBlock',{r:0.03})} material="stoneBlock" items={pillars} castShadow receiveShadow />`. All copies carry the same texture.

## Lights (at most ONE with castShadow per shot)
- `<LampLight pos t intensity={1} color flicker={0.08} castShadow shadowSize={1024} distance={14} flame halo={0.5} seed />` - warm oil lamp. `pos` = the flame. Intensity 1 exposes stone well 1.5-2.5 m away; things nearer than 0.4 m burn out. `flame`: true, false, or a size multiplier (1 = about 6 cm; use 1.5-2 when seen from 5 m or more). `halo` 0..1.
- `<DayLight azimuth={40} elevation={48} intensity={1} sky={1} color castShadow shadowSize={1024} target={[0,0,0]} area={6} />` - sun plus sky. azimuth 0 = sun from +Z, 90 = from +X. Shadows exist only within `area` metres of `target`: keep area small for crisp shadows. Pair with `env="day"`, a sky-coloured `bg`, `exposure` about 0.8.
- `<SearchLight pos target angle={12} intensity={1} color penumbra={0.5} cone={0.3} length castShadow shadowSize={1024} />` - spot with visible beam. `angle` = half-angle in degrees; `cone` = beam strength 0..1 (0 = none); `length` = beam length in metres (default: to the target). Intensity 1 lights stone well about 6 m away. The beam is not cut by objects it passes; it shows best across a dark background, seen from the side.
- `<Glow pos size={0.4} color opacity={0.5} depthTest />` - soft additive halo or glint facing the camera.

## Atmosphere
- `<Dust t centre={[0,1.2,0]} size={[4,2.4,4]} count={240} light={[x,y,z]} reach={1.6} mote={0.012} color opacity={0.9} speed={1} seed />` - inside Stage3D. `light` = lamp position: motes glow near it (falls off over `reach` metres). Subtle by design; for a strong shaft of dust use count 500, mote 0.018. Motes closer than 0.5 m to the camera look big: keep the box away from it.
- `<ContactShadow pos size={m | [x,z]} opacity={0.6} rot={deg} box />` - soft dark patch on a horizontal surface; `pos` = the floor point under the object; make size about 1.5x the footprint; `box` for square things. Use it under everything in shots without shadows, and to darken corners.
- `<FilmLook vignette={0.5} grain={0.04} frame? />` - DOM layer, usable over paintings and 2D too. Stage3D already includes it: do not add it twice.

## Gallery
`three/gallery.tsx` merges GALLERY_BASE, GALLERY_SETS, GALLERY_PROPS (`Record<string, React.FC<{t: number}>>`); `src/puri-gallery.entry.tsx` registers each as `G-<name>` (1920x1080, 30 fps, 240 frames).
`research/puri/stills.sh src/puri-gallery.entry.tsx G-materials <outDir> 1,4 0.5`. Base items: `materials`, `materials-day`, `materials-noshadow`, `materials-day-noshadow`, `searchlight`, `crossfade`. Look at `materials` to pick a material.

## Cost (q 0.75, output 1920x1080, one browser tab, while another program used about 1.6 of the 4 cores)
- Consecutive frames: `materials` (about 45 meshes) 1.3 s with lamp shadows, 1.0 s without; `materials-day` 1.1 s / 0.9 s; `searchlight` 1.1 s; two stages at once 1.8 s. A small shot (3 meshes, lamp shadow) 0.8 s; the same at `q={0.5}` 0.5 s.
- A single still: 8-15 s, nearly all of it start-up, because every new browser tab paints the textures it uses once (longest for stone, stoneFloor, stoneBlock, plaster). Only materials you use are painted.
- The cost is per pixel, not per mesh: lower `q` first (0.6 is fine under text, blur or fast moves), then drop shadows. Keep cross-fades between two 3D shots short, or fade to a painting instead.

## Known limits
- Stone is about 2.3 mm per pixel: it goes soft when a wall fills the frame from nearer than about 0.7 m. Put an object there or use `stoneBlock`.
- Repeats of `stone` are hidden by large light/dark variation, but the same chip still returns every 2.4 m if you look for it on a wall wider than about 10 m.
- Gold and brass balls look similar in lamp light; flat and faceted gold reads much brighter. Move the camera or `envRot` so the highlight travels over them.
- Velvet looks flat when the lamp is right behind the camera: light it from the side. Reflections do not show other objects in the scene.
- Additive things (flame, halo, beam) are drawn over a transparent canvas poorly: avoid them with `bg="none"`.

# 3D sets (owner: sets) `import { … } from '../three/sets'`
The examples also need `import { Stage3D, ss, clamp01, mix } from '../three/base'`.

Four places: the temple, the treasury, the inscribed door, the wall section. Each goes inside a `Stage3D` and is a pure function of its props. Each set brings its own lights, with **one** shadow light, so do not add another light with `castShadow`. Spread the matching `*_STAGE` settings, or the exposure will be wrong. `V3` = `[x, y, z]`; a `Cam` = `{ pos, look, fov }` and goes straight into `cam=`.
Film rules that apply here: the treasury inside is OUR reconstruction (show the label; never state its size). The golden gate after the repair is preservative PAINT, not gold. The wall section shows how a survey works, not a finding. The door's script is invented marks: never present it as a quotation.
Gallery items (`G-<name>`): temple-orbit, temple-ratna, temple-cut, temple-flag, treasury-walk, treasury-gate, treasury-inner, treasury-repair, treasury-top, treasury-side, door, wall-section, wall-chamber.

## TempleComplex (stage units: 1 unit = 5 real metres; north = +Z, east = -X)
| prop | range, default | meaning |
|---|---|---|
| `t` | seconds | flag movement |
| `highlight` | `'ratna'` or `null` (null) | warms the Ratna Bhandar and dims the rest: halls, ground, sky dome and, with them, the stage's fog and background, so no bright band shows at the horizon |
| `highlightAmt` | 0..1 (1) | strength of the highlight; animate it to fade in |
| `cut` | 0..1 (0) | the annex roof lifts away and shows the two rooms |
| `lights` | bool (true) | false = bring your own light |
| `sunAzimuth`, `sunElevation` | degrees (-52, 40) | sun direction (0 = from the north, -90 = from the east) and height |
| `sky` | bool (true) | sky dome |

Do not dim `fog` or `bg` yourself for the highlight: the set does it at every `highlightAmt`. A fog that is already as dark as the dimmed haze or darker (a night scene, or an older scene that dims it by hand) is left alone, so nothing is dimmed twice. Without `highlight` nothing changes.

`TEMPLE` anchors (units): `centre` 0,2.8,0; `annex` 2.32,1.18,3.43; `annexRoof` 2.32,2.48,3.43; `annexGate` 2.32,0.72,3.43; `annexOuterRoom` 2.32,0.68,3.04; `annexInnerRoom` 2.32,0.68,4.02; `spire` 7,6,0; `chakra` 7,12.48,0; `spireTop` 7,13,0; `jagamohana` 2.32,4,0; `nataMandapa` -2.32,2,0; `bhogaMandapa` -6.72,2.4,0; `scale` 0.2.
```tsx
<Stage3D shadows {...TEMPLE_STAGE} cam={camPath([{ t: 0, pos: [-6, 7, 24], look: TEMPLE.centre, fov: 38 }, { t: 6, pos: [5, 4, 11], look: TEMPLE.annex, fov: 38 }], t)}>
  <TempleComplex t={t} highlight="ratna" highlightAmt={ss(3, 5, t)} />
</Stage3D>
```
Limits: put the camera on the north side (z > 0), where the annex is; the far side is plain. No carved figures. Mass and order of the halls are right, sizes are approximate. The annex interior is a simple shell: for the rooms cut to `Treasury`. A 1 m object is 0.2 units, so do not place props from `props.tsx` here without `scale={0.2}`.

## Treasury (metres; floor y = 0; the way in comes from +Z)
Passage z 5.45..10.6, outer door z 5.24, outer room z 0.45..4.45, grille gate z 0.33, inner room z -4.45..-0.45. Rooms x -2.5..2.5, ceiling y 4.

| prop | range, default | meaning |
|---|---|---|
| `t` | seconds | lamp flicker, dust |
| `gate` | 0..1 (0) | grille gate, 1 = open 90 degrees into the inner room |
| `outerDoor` | 0..1 (0) | both leaves, 1 = open inward |
| `lamp` | 0..1 (1) | inner room's earthen lamp; 0 = dark, no flame |
| `outerLamp` | 0..1 (0.7 x lamp) | wall lamp in the outer room |
| `corridorLamp` | 0..1 (0.8) | lamp in the passage |
| `shadowFrom` | `'inner' 'outer' 'corridor' 'none'` ('inner') | the ONE lamp that casts shadows: choose the room the camera is in |
| `stones` | 0..1 (0) | fallen stones and a wall crack; animate 0 to 1 over 2-3 s and they drop from the roof |
| `repair` | 0..1 (0) | 0 old, 1 repaired. Rough order: fallen stones go (0.02-0.14), 15 steel beams replace the rusted ones, inner 9 then outer 6 (0.04-0.86), fresh stones slide in (0.06-0.92), granite floor (0.18-0.94), gate painted (0.55-0.9). Give it 5 s or more |
| `cutaway` | `'none' 'top' 'side'` ('none') | `'top'` cuts the walls at 2.43 m, `'side'` removes the +X wall |
| `light` | `'lamp' 'studio'` | studio is the default for cutaways |
| `beams`, `corridor`, `diya` | bool | beams (off for 'top'), passage (off for cutaways), built-in earthen lamp (on) |
| `dust` | 0..1 (1) | dust near the lamp |

Stage settings: `TREASURY_STAGE` for the rooms, `TREASURY_CUT_STAGE` for the cutaways.

`TREASURY` anchors:
- `gateLocks[3]` x 0.47, y 1.52 / 1.12 / 0.72, z 0.392; `doorLocks[3]` x 0, y 1.5 / 1.12 / 0.74, z 5.338. Put `<Padlock position={p} />` there unchanged; it hangs in the staple and faces +Z. **Locks do not follow the gate or door**: take them off before you open it. Drop to the floor for `Padlock drop`: lock y minus `lockLength()`.
- `gateCentre` -0.03,1.02,0.33; `doorCentre` 0,1.02,5.24; `innerCentre` 0,0,-2.45; `outerCentre` 0,0,2.45; `lampSpot` 0.5,0,-2.35 (flame 0.075 above); `outerLampAt` -2.12,1.62,2.55; `corridorLampAt` 0.96,1.72,7.35.
- Slots `{ pos, rot (DEGREES), max [w,h,d] }`: `containers[7]` (also `kind`: 3 woodCupboard, 1 steelCupboard, 2 woodChest, 1 ironChest), `newInner[6]`, `newOuter[6]`, `oldChests[3]`. Use one inner-room group at a time: they share the same walls. Every `containers` slot has room for the box to open fully (`open={1}`); keep the positions as they are.
- `cams`: `corridor, outerToGate, throughGate, innerBack, innerWide, top, side`.
```tsx
const K = { woodCupboard: WoodCupboard, steelCupboard: SteelCupboard, woodChest: WoodChest, ironChest: IronChest };
<Stage3D shadows {...TREASURY_STAGE} cam={TREASURY.cams.innerWide}>
  <Treasury t={t} lamp={1} gate={0} corridor={false} />
  {TREASURY.containers.map((s, i) => { const C = K[s.kind]; return <C key={i} position={s.pos} rotation={[0, (s.rot * Math.PI) / 180, 0]} seed={i + 1} />; })}
</Stage3D>
```
Limits:
- `TriChest` is 1.30 m wide and the `oldChests` spots are 1.05 m apart: use `scale={0.73}` or they overlap. In the 'top' view the near wall hides most of them.
- With `repair` > 0 the granite lies 6 mm above y 0: raise objects by 0.006 for a close-up of their feet.
- Set `corridor={false}` whenever the passage is out of view: it saves time.
- The wall beside the passage lamp is very bright, near white; keep it at the frame edge or use `corridorLamp` 0.5.
- Rust on the old beams is strong red-brown under studio light.

## JayaVijayaDoor (metres; faces +Z; opening 1.9 x 3.0)
| prop | range, default | meaning |
|---|---|---|
| `t` | seconds | lamp flicker |
| `worn` | 0..1 (0) | the lowest rows are rubbed smooth |
| `glowRow` | 0..51 or -1 (-1) | row that lights up: 0..25 left jamb from the top, 26..51 right jamb |
| `glow` | 0..1 (1) | strength of that row |
| `light` | 0..1 (1) | built-in light; 0 = bring your own |

`JV_DOOR`: `row(i)` = centre of a row on the stone, `rowHeight` 0.1, `rowsPerJamb` 26, `leftJamb` -1.5,1.72,0.1, `rightJamb` 1.5,1.72,0.1, `centre` 0,1.7,0, `opening`.
```tsx
<Stage3D shadows {...JV_DOOR_STAGE} cam={{ pos: [-1.0, 1.8, 2.4], look: JV_DOOR.row(8), fov: 34 }}><JayaVijayaDoor t={t} glowRow={8} glow={ss(1, 2, t)} worn={0.8} /></Stage3D>
```
Limits: the wooden leaves do not open. No door guardians are modelled: only rosettes. Whole-integer rows only. The marks have an Odia feel, so show them moving or in part, with no claim that they can be read.

## WallSection (metres; the cut face is z = 0 and looks toward +Z; floor y = 0)
| prop | range, default | meaning |
|---|---|---|
| `t` | seconds | not used yet |
| `hidden` | `'none' 'void' 'chamber'` ('none') | empty pocket under the floor, or small chamber in the wall |
| `pocketGlow` | 0..1 (0) | light inside it, to point at it |
| `light` | 0..1 (1) | built-in light |

`WALL_SECTION`: `surface` from -1.5,0,-0.6 to 4,0,-0.6 (roll the radar cart along it), `floorY` 0, `slabBottomY` -0.2, `stoneBottomY` -0.8, `groundBottomY` -2.7, `wallX` [-3.1, -1.7], `wallH` 3.05, `voidCentre` 1.3,-1.14,0, `voidTop` 1.3,-0.8,0, `voidSize` 1.7 x 0.66, `chamberCentre` -2.4,1.485,0, `chamberSize` 0.64 x 0.99.
```tsx
<Stage3D shadows {...WALL_SECTION_STAGE} cam={{ pos: [0.6, 1.7, 8.5], look: [0.2, -0.1, 0], fov: 38 }}><WallSection t={t} hidden="void" pocketGlow={ss(3, 4, t)} /></Stage3D>
```
Limits: switching `hidden` is a hard change, so set it before the shot and fade `pocketGlow`. Draw radar waves yourself at z slightly above 0.

## Cost of the sets (single stills at scale 1, `stills.sh`, start-up included)
Heaviest seen: Treasury with 3 padlocks at the outer door 13.1 s; treasury-walk 12.1-13.3 s; rooms with containers about 12.5 s; cutaways 8-11 s; temple 7-9.5 s; wall chamber 5 s. Most of that is start-up. Time per consecutive video frame was NOT measured.

# 3D props (owner: props) `import { … } from '../three/props'`
The examples also need `import { Stage3D, ss, clamp01, mix } from '../three/base'`.
Metres. Everything is a pure function of its props: animate the 0..1 props yourself (`ss(from, to, t)`). Unless a table says otherwise, every component also takes `position`, `rotation` (RADIANS) and `scale`, stands on its **origin = bottom centre**, and faces **+Z**. `seed` (integer) changes the look, not the size. All props cast and receive shadows. No prop carries readable text, a deity or an emblem. Bring your own light (only `Diya light` and `SearchLamp` contain one).
See them move: `G-locks G-keys G-containers G-containers-close G-lamps G-coins G-balance G-papers G-velvet G-radar G-radar-screen G-repair-parts` (8 s each, in `src/puri-gallery.entry.tsx`; code at the end of props.tsx is good to copy from).

## Locks and keys
### `Padlock` - origin = where the shackle rests on its bar or staple (inside top of the U); body hangs below
| prop | range (default) | meaning |
|---|---|---|
| `metal` | `'iron' 'brass'` (iron) | the keyhole plate takes the other metal |
| `style` | `'antique' 'modern'` (antique) | antique body 11.2 x 13.8 x 4.6 cm; modern 7.4 x 6.6 x 3.1 cm |
| `open` | 0..1 (0) | shackle rises, then the parts swing apart |
| `cut` | 0..1 (0) | legs cut at 0.04 and 0.14, body falls, bounces, tips onto its back. The cut shackle stays on the bar |
| `drop` | m (0.6) | from the LOWEST point of the hanging lock to the floor: `barY - floorY - lockLength(style)` |
| `cutDur` | s (2.2) | seconds that `cut` 0..1 stands for |
| `sparks` `seal` | bool (true, false) | sparks at the cuts; red lac seal on thread over the keyhole |
| `sway` | degrees (0) | sideways swing about the bar |
| `hold` | `'shackle' 'body'` | what stays still while it opens. `'body'`: origin = body centre (lock lying on a table) |

Helpers: `keyholeAt(style)` = keyhole relative to the lock's position; `lockLength(style)` = bar to lowest point; `LOCK[style]` = sizes.
```tsx
<Padlock position={[0, 1.2, 0.4]} metal="brass" drop={1.2 - lockLength()} cut={clamp01((t - 2) / 2.2)} />
```
### `Key` - axis along Z, handle toward +Z; origin = the keyhole
`size` large 13.6 cm | small 4.9 cm (`KEY_LEN`), `metal` iron|brass|steel, `insert` 0..1 (0 = tip `gap` metres in front, default 0.03), `turn` 0..1 of `turnDeg` (90), `jiggle` 0..1 (needs `t` seconds), `sag` degrees (0; 6..12 for a small key loose in a big hole), `at` `'hole'|'centre'` (centre = key lying down).
```tsx
const k = keyholeAt(); // lock at [0, 1.2, 0.4]
<Key size="small" position={[k[0], 1.2 + k[1], 0.4 + k[2]]} insert={ss(1, 2, t)} jiggle={ss(2, 2.2, t)} sag={9} t={t} />
```
From straight in front a key is seen end-on: look from the side (30 to 50 degrees).
### `KeyPair` - two keys, iron ring, paper tag. Origin = top of the ring
`sway` degrees, `spread` degrees between keys (26), `metal`, `size` (steel, small), `tag` (true). `<KeyPair position={[0, 1.4, 0]} sway={5 * Math.sin(t * 3)} />`
### `LacSeal` `r` metres (0.0175): in the XY plane, facing +Z. `Slip`: paper tag 4 x 6 cm in the XY plane, origin = its hole, `thread` (true); lay it flat with `rotation={[-Math.PI / 2, 0, 0.3]}` at y 0.004.
### `CutSparks` `pos`, `p` 0..1 (nothing at 0 and 1), `dir` vector, `count` (90), `dur` s (0.9), `size` (1 = about 40 cm). No position prop: use `pos`. `<CutSparks pos={[0, 1, 0]} p={clamp01((t - 1) / 0.9)} />`

## Containers
`WoodCupboard` `SteelCupboard` `WoodChest` `IronChest` `TriChest` `NewTeakChest`, all with:
| prop | range (default) | meaning |
|---|---|---|
| `open` | 0..1 (0) | doors or lid; give it 2 s or more |
| `locked` | bool (false) | small padlock(s) on the hasp. Remove (false) before `open` > 0 |
| `full` | bool (true; false for NewTeakChest) | tied cloth bundles inside. TriChest is always empty |
| `locks` | 0 1 2 | IronChest only: how many of its two locks are on (overrides `locked`) |

Outside sizes `BOX.*` [w, h, d]: woodCupboard 1.08 x 1.86 x 0.50, steelCupboard 0.92 x 1.96 x 0.48, woodChest 1.05 x 0.60 x 0.56, ironChest 0.96 x 0.64 x 0.60, triChest 1.30 x 0.76 x 0.84, newTeakChest 1.372 x 0.762 x 0.762.
**Free space behind for an open lid** (or it goes through the wall): WoodChest 0.25, IronChest 0.15, NewTeakChest 0.30, TriChest none. Cupboard doors need about 0.55 in front.
Turn TriChest 35 to 60 degrees so its triangular end shows. `ClothBundle` (`size`, `tint`) is the bundle on its own.
```tsx
<IronChest position={[0.5, 0, -0.4]} locks={t < 2 ? 1 : 0} open={ss(2.3, 4.5, t)} />
```

## Lamps and pipe
- `Diya` earthen lamp, 10 cm, spout toward +Z. `t` s (needed), `lit` 0..1 (1), `light` (0 = flame only; 0.07 for a close table shot, about 0.3 to 1 for a room), `castShadow`. Flame centre `DIYA_FLAME` = [0, 0.055, 0.058]. `<Diya t={t} lit={ss(0.5, 1.5, t)} light={0.07} castShadow />`
- `Flame` alone: `t`, `position`, `size` = height in m (0.034), `on` 0..1.
- `SearchLamp` `pos` = its glass, `target` = point it shines at (both needed; no position prop), `on` 0..1, `angle` half angle in degrees (9), `intensity` (1 = stone 6 m away; use about 0.02 at 1 m), `cone` 0..1 visible beam (0.3), `length` m, `castShadow`, `color`. `<SearchLamp pos={[0, 1.4, 2]} target={[0, 1, -3]} on={ss(1, 1.4, t)} />`
- `IronPipe` along Z, origin = its front tip; the rest goes back toward +Z. `length` (3), `radius` (0.011), `push` 0..1 slides it `travel` m along -Z (0.8 x length), `marks` chalk every 0.5 m (true). `<IronPipe position={[0, 1, 0.3]} push={ss(1, 4, t)} />`

## Coins, bars, balance
- `Coin` 24 mm (`COIN.r` 0.012, `COIN.h` 0.0021), faces +Z, origin = centre. `turn` 0..1 = one full turn, `lean` radians. For a hero shot scale it 3 or more, or put the camera 10 cm away.
- `CoinPile` `count` shown now (may be animated, down to 0), `max` = full heap (400, keep it constant), `spread` radius in m (0.1). One instanced mesh. `<CoinPile max={400} count={mix(400, 1, ss(1, 5, t))} />`
- `Balance` 0.52 wide, 0.47 high. `tilt` -1 left pan down .. 0 level .. 1 right pan down, `left` / `right` = things in the pans (origin = pan surface, flat radius 5 cm), `swing` degrees.
- `GoldBar` 10 x 2 x 4.2 cm (`BAR`), `metal` gold|silver. `GoldStack` / `SilverStack` `n` bars (fractions let the last bar settle), `per` bars in a row (3). `Weight` `size` (1 = 3 x 4 cm). `WeightSet` five weights in a block, 23 cm.
```tsx
<Balance tilt={mix(-1, 0, ss(1, 2.5, t))} left={<Weight />} right={<GoldStack n={4} per={2} scale={0.62} />} />
```

## Papers
- `PaperStack` 21 x 32 cm (`PAGE`), `pages` (324 = 5 cm thick with card covers and red tape; under 60 = a bare sheaf with the top page showing), `tied`, `cover` colour. Height: `stackHeight(pages)`.
- `SealedEnvelope` 27 x 13 cm, brown, lying flap side up. `seal` `thread` (true), `bulge` m (0.008).
- `Register` 25 x 36 x 5.6 cm, `open` 0..1 turns the front half over to the left (then it covers x -0.37 to +0.12), `color` of the cover.
All writing is pen squiggles. `<PaperStack pages={324} rotation={[0, 0.2, 0]} />`

## Ornaments and velvet
- `VelvetTray` 42 x 30 cm, `color` yellow|white|red; lay children at y = `TRAY_Y` (0.018).
- `Necklace` (`metal` gold|silver, `width` 0.17, `length` 0.22, `strands` 1..4 (2), `pendant`, `gem` colour, `bead` radius) lies flat, pendant toward +Z, origin = centre. `Bangle` 6.6 cm. `Armlet` 9 cm (`gem`). `EarOrnament` 5 cm, `hang` (true: origin = top).
- `VelvetWrap` tied velvet pouch, `color`, `size` (0.7; 1 = 20 cm wide, 18 high).
```tsx
<VelvetTray color="yellow"><Necklace position={[-0.08, TRAY_Y, 0]} strands={3} /><Bangle position={[0.1, TRAY_Y, 0]} /></VelvetTray>
```

## Radar
- `GprCart` 0.62 long, handle at 1 m. Rolls toward +X; origin = floor under the antenna box. `travel` m rolled (moves it AND turns the wheels), `scan` 0..1 how much of the screen picture is drawn. The screen faces back and up: film it from -X, 1.3 m high. The screen has no numbers.
- `RadarWaves` `p` 0..1 (leaves at 0, reaches `depth` at 0.5, echo is home at 1; loop with `(t / 2.4) % 1`), `origin`, `dir` ([0,-1,0]), `side` ([1,0,0]; arcs lie in the plane of dir and side), `depth` m (1), `echo` 0..1 (1; 0 = nothing comes back), `spread` half angle in degrees (46), `crests` (3), `width` m (0.02 x depth), `color` (amber, going out), `echoColor` (blue, coming back), `opacity`. No position prop: use `origin`. It adds light, so it only reads on a DARK cut face; keep it 1 cm in front of the face. For a sideways scan of a wall: `dir={[0, 0, -1]} side={[1, 0, 0]}`.
```tsx
<GprCart travel={x} scan={t / 7} position={[0, 0, -0.3]} /><RadarWaves p={(t / 2.4) % 1} origin={[x, -0.01, 0.01]} depth={0.7} />
```

## Repair parts and tusk
- `StoneBlock` `size` [x,y,z] ([0.6, 0.3, 0.36]), `damaged` 0..1 (chips and cracks, changes in steps of 0.05: use it as a fixed state or behind a cut, not as a slow animation).
- `SteelBeam` / `RustBeam` along X, origin = CENTRE. `length` (2), `height` of the section (0.2).
- `GraniteSlab` `size` [x, thickness, z] ([0.9, 0.06, 0.6]).
- `Tusk` about 60 cm, lying on its side, root at -X, tip at +X.
`<StoneBlock damaged={0.9} seed={2} /><SteelBeam length={1.9} position={[1, 0.1, 0]} />`

## Cost of the props (single stills at scale 1 through `stills.sh`, start-up included)
Heaviest: `containers` (all six, open, one shadow lamp, dust) 10.0 to 11.7 s per still. Locks about 10 s, the others 6 to 10 s. Most is start-up. Time per consecutive video frame was NOT measured.

## Known limits of the props
- `scale` on a prop with textures scales the grain too. Metals need something to reflect: keep the Stage3D `env` on; plain close-ups of gold improve with a slow `envRot`.
- Lamp light close to brass, paper or the NewTeakChest lining goes near white: move the lamp back or lower `intensity`.
- The iron of WoodChest, IronChest and TriChest is dark and speckled; give them a light from the front or side.
- Wood on the base `Block` is a little coarser than on these props.
- Cut locks always fall straight down and tip backwards, sliding about 10 cm toward +Z: leave that floor free. The floor must be flat.
- The bundles are the same four shapes repeated. Only TriChest, NewTeakChest (by default) and the opened boxes with `full={false}` are really empty.
