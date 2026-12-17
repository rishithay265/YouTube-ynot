// Dev-only entry for the Hudson film (renders without touching src/Root.tsx):
//   npx remotion still src/episodes/hudson/dev-index.ts HudsonTest out.png --props='{"rig":"chase","clock0":180}'
import { registerRoot } from 'remotion';
import { DevRoot } from './dev';
registerRoot(DevRoot);
