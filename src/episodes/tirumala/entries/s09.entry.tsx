import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { TirumalaSeg, TIRUMALA_LEN } from '../shell';
import type { SegTimeline } from '../shell';
import * as seg from '../seg/s09';
import TL from '../timeline/s09.json';

// Segment 09 alone, on the film's own clock (second 412.5 here is second 412.5 of the film). It imports no other segment,
// so another writer's half-finished file cannot break these stills:
//   research/tirumala/stills.sh src/episodes/tirumala/entries/s09.entry.tsx TirumalaSeg <outDir> <t1,t2,...> [scale]
const Seg: React.FC = () => <TirumalaSeg seg={seg} tl={TL as unknown as SegTimeline} />;
registerRoot(() => <Composition id="TirumalaSeg" component={Seg} durationInFrames={TIRUMALA_LEN} width={1920} height={1080} fps={30} />);
