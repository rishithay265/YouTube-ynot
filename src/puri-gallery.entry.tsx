import React from 'react';
import { Composition, registerRoot, useCurrentFrame } from 'remotion';
import { GALLERY, type GalleryItem } from './episodes/puri/three/gallery';

// Gallery of 3D test shots for the Puri film: one composition per item, id "G-<name>".
//   research/puri/stills.sh src/puri-gallery.entry.tsx G-materials /tmp/out 1,4 0.5
const FPS = 30;
const wrap = (Item: GalleryItem): React.FC => () => {
  const f = useCurrentFrame();
  return <Item t={f / FPS} />;
};
const ITEMS = Object.entries(GALLERY).map(([name, Item]) => ({ id: `G-${name}`, C: wrap(Item) }));

registerRoot(() => (
  <>
    {ITEMS.map(({ id, C }) => (
      <Composition key={id} id={id} component={C} durationInFrames={240} width={1920} height={1080} fps={FPS} />
    ))}
  </>
));
