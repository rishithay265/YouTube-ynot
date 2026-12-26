import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { PuriFilm, PURI_LEN } from './episodes/puri/film';
import { KitDemo, KIT_DEMO_LEN } from './episodes/puri/kit';

// Fast entry for the Puri Ratna Bhandar film alone:
//   research/puri/stills.sh src/puri.entry.tsx PuriFilm <outDir> <t1,t2,...> [scale]
// PuriKitDemo shows every component of the 2D kit, one page every 4 seconds (pages listed in KIT.md).
registerRoot(() => (
  <>
    <Composition id="PuriFilm" component={PuriFilm} durationInFrames={PURI_LEN} width={1920} height={1080} fps={30} />
    <Composition id="PuriKitDemo" component={KitDemo} durationInFrames={KIT_DEMO_LEN} width={1920} height={1080} fps={30} />
  </>
));
