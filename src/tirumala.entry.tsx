import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { TirumalaFilm, TIRUMALA_LEN } from './episodes/tirumala/film';
import { KitDemo, KIT_DEMO_LEN } from './episodes/tirumala/kit';

// Fast entry for the Tirumala Ratna Bhandar film alone:
//   research/tirumala/stills.sh src/tirumala.entry.tsx TirumalaFilm <outDir> <t1,t2,...> [scale]
// TirumalaKitDemo shows every component of the 2D kit, one page every 6 seconds (pages listed in KIT.md).
registerRoot(() => (
  <>
    <Composition id="TirumalaFilm" component={TirumalaFilm} durationInFrames={TIRUMALA_LEN} width={1920} height={1080} fps={30} />
    <Composition id="TirumalaKitDemo" component={KitDemo} durationInFrames={KIT_DEMO_LEN} width={1920} height={1080} fps={30} />
  </>
));
