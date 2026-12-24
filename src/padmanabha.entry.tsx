import React from 'react';
import { Composition, Still, registerRoot } from 'remotion';
import { PadmanabhaFilm, PADMA_LEN } from './episodes/padmanabha/film';
import { PadmanabhaThumb } from './episodes/padmanabha/thumb';

// Fast entry for the Vault B film alone:  npx remotion render src/padmanabha.entry.tsx PadmanabhaFilm out.mp4
registerRoot(() => (
  <>
    <Composition id="PadmanabhaFilm" component={PadmanabhaFilm} durationInFrames={PADMA_LEN} width={1920} height={1080} fps={30} />
    <Still id="PadmanabhaThumb" component={PadmanabhaThumb} width={1920} height={1080} />
  </>
));
