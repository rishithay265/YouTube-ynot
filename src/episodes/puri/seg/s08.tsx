import React from 'react';
import type { Scene, SceneMeta } from '../shell';
import { Todo } from '../shell';

// Segment 08: paragraphs 69..78. Scaffold: replace "todo" with real scenes (see KIT.md).
//   python3 research/puri/build.py --seg 08
//   research/puri/stills.sh src/episodes/puri/entries/s08.entry.tsx PuriSeg <outDir> <t1,t2,...> 0.5

export const SCENES: Record<string, Scene> = {
  todo: Todo,
};

export const META: Record<string, SceneMeta> = {
  todo: {},
};
