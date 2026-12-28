import React from 'react';
import type { Scene, SceneMeta } from '../shell';
import { Todo } from '../shell';

// Segment 03: paragraphs 18..27. Scaffold: replace "todo" with real scenes (see KIT.md).
//   python3 research/tirumala/build.py --seg 03
//   research/tirumala/stills.sh src/episodes/tirumala/entries/s03.entry.tsx TirumalaSeg <outDir> <t1,t2,...> 0.5

export const SCENES: Record<string, Scene> = {
  todo: Todo,
};

export const META: Record<string, SceneMeta> = {
  todo: {},
};
