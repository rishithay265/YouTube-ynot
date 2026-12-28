import React from 'react';
import type { Scene, SceneMeta } from '../shell';
import { Todo } from '../shell';

// Segment 02: paragraphs 6..17. Scaffold: replace "todo" with real scenes (see KIT.md).
//   python3 research/tirumala/build.py --seg 02
//   research/tirumala/stills.sh src/episodes/tirumala/entries/s02.entry.tsx TirumalaSeg <outDir> <t1,t2,...> 0.5

export const SCENES: Record<string, Scene> = {
  todo: Todo,
};

export const META: Record<string, SceneMeta> = {
  todo: {},
};
