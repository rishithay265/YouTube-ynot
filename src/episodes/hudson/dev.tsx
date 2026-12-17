import React, { useMemo } from 'react';
import { Composition, AbsoluteFill } from 'remotion';
import { Shot3D, Shot3DProps } from './three/Shot3D';
import { landTexture } from './three/World';
import { HudsonFilm, HUDSON_LEN } from './film';

// Debug view of the generated land texture (what the 3D ground is painted with).
const TexView: React.FC = () => {
  const url = useMemo(() => (landTexture().t.image as HTMLCanvasElement).toDataURL('image/jpeg', 0.85), []);
  return <AbsoluteFill style={{ background: '#2060a0' }}><img src={url} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /></AbsoluteFill>;
};

export const DevRoot: React.FC = () => (
  <>
    <Composition id="HudsonTest" component={Shot3D as React.FC<any>} durationInFrames={600} width={1920} height={1080} fps={30}
      defaultProps={{ rig: 'chase', clock0: 180 } as Shot3DProps} />
    <Composition id="HudsonTex" component={TexView} durationInFrames={1} width={2048} height={1500} fps={30} />
    <Composition id="HudsonFilm" component={HudsonFilm} durationInFrames={HUDSON_LEN} width={1920} height={1080} fps={30} />
  </>
);
