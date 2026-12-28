// The 3D base of the Tirumala film is the Puri film's base, unchanged (Stage3D, camera helpers, materials, lights, dust, helpers).
// It is documented in research/puri/build-notes/KIT.md ("3D base"). Things only this film needs live in three/sets.tsx and three/props.tsx.
export * from '../../puri/three/base';
import type React from 'react';
/** This film adds no gallery items of its own to the base. */
export const GALLERY_BASE: Record<string, React.FC<{ t: number }>> = {};
