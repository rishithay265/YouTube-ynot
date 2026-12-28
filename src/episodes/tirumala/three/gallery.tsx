import React from 'react';
import { GALLERY_BASE } from './base';
import { GALLERY_SETS } from './sets';
import { GALLERY_PROPS } from './props';
import { GALLERY_COMBOS } from './combos';

// The 3D gallery: every item is a small test shot taking t (seconds). One composition "G-<name>" is registered per item
// by src/tirumala-gallery.entry.tsx (1920x1080, 30 fps, 240 frames).
//   research/tirumala/stills.sh src/tirumala-gallery.entry.tsx G-<name> <outDir> 1,4 0.5
export type GalleryItem = React.FC<{ t: number }>;
export const GALLERY: Record<string, GalleryItem> = { ...GALLERY_BASE, ...GALLERY_SETS, ...GALLERY_PROPS, ...GALLERY_COMBOS };
