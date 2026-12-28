import React from 'react';
import { Player, TirumalaSeg, TIRUMALA_LEN, FILM } from './shell';
import type { Part, SegTimeline } from './shell';
import * as s01 from './seg/s01';
import * as s02 from './seg/s02';
import * as s03 from './seg/s03';
import * as s04 from './seg/s04';
import * as s05 from './seg/s05';
import * as s06 from './seg/s06';
import * as s07 from './seg/s07';
import * as s08 from './seg/s08';
import * as s09 from './seg/s09';
import * as s10 from './seg/s10';
import t01 from './timeline/s01.json';
import t02 from './timeline/s02.json';
import t03 from './timeline/s03.json';
import t04 from './timeline/s04.json';
import t05 from './timeline/s05.json';
import t06 from './timeline/s06.json';
import t07 from './timeline/s07.json';
import t08 from './timeline/s08.json';
import t09 from './timeline/s09.json';
import t10 from './timeline/s10.json';

// తిరుమల: కుబేరుడి అప్పు, దేవస్థానం లెక్కలు (Telugu). 1920×1080, 30 fps, about 25 min.
// Ten segments, each its own module (src/episodes/tirumala/seg/sNN.tsx) with its own timeline (research/tirumala/build.py).
// The player, the chrome and the types are in shell.tsx; a single segment renders through entries/sNN.entry.tsx.

const tl = (x: unknown) => x as SegTimeline;
const PARTS: Part[] = [
  { tl: tl(t01), seg: s01 }, { tl: tl(t02), seg: s02 }, { tl: tl(t03), seg: s03 }, { tl: tl(t04), seg: s04 }, { tl: tl(t05), seg: s05 },
  { tl: tl(t06), seg: s06 }, { tl: tl(t07), seg: s07 }, { tl: tl(t08), seg: s08 }, { tl: tl(t09), seg: s09 }, { tl: tl(t10), seg: s10 },
];

/** The whole film (audio from public/tirumala/mix.wav when that file exists). */
export const TirumalaFilm: React.FC = () => <Player parts={PARTS} />;
export { TirumalaSeg, TIRUMALA_LEN, FILM };
