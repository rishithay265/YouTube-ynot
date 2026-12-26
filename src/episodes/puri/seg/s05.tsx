import React from 'react';
import type { Scene, SceneMeta } from '../shell';
import { Todo } from '../shell';

// Segment 05: paragraphs 41..48. Scaffold: replace "todo" with real scenes (see KIT.md).
//   python3 research/puri/build.py --seg 05
//   research/puri/stills.sh src/episodes/puri/entries/s05.entry.tsx PuriSeg <outDir> <t1,t2,...> 0.5

export const SCENES: Record<string, Scene> = {
  todo: Todo,
};

export const META: Record<string, SceneMeta> = {
  todo: {},
};
