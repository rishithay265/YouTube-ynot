import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { PuriSeg, PURI_LEN } from '../shell';
import type { SegTimeline } from '../shell';
import * as seg from '../seg/s05';
import TL from '../timeline/s05.json';

// Segment 05 alone, on the film's own clock (second 412.5 here is second 412.5 of the film). It imports no other segment,
// so another writer's half-finished file cannot break these stills:
//   research/puri/stills.sh src/episodes/puri/entries/s05.entry.tsx PuriSeg <outDir> <t1,t2,...> [scale]
const Seg: React.FC = () => <PuriSeg seg={seg} tl={TL as unknown as SegTimeline} />;
registerRoot(() => <Composition id="PuriSeg" component={Seg} durationInFrames={PURI_LEN} width={1920} height={1080} fps={30} />);
