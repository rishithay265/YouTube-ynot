// Check frames for the Puri film. Bundles once, then renders stills at the given seconds.
//   node research/puri/stills.mjs <entry.tsx> <compositionId> <outDir> <t1,t2,...> [scale=0.5]
// Run it through research/puri/stills.sh, which holds the shared render lock.
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import fs from 'fs';
import path from 'path';
const [entry, id, out, list, scale = '0.5'] = process.argv.slice(2);
if (!entry || !id || !out || !list) { console.error('usage: stills.mjs <entry.tsx> <compositionId> <outDir> <t1,t2,...> [scale]'); process.exit(2); }
const browserExecutable = process.env.PURI_CHROME || undefined;
const chromiumOptions = { gl: process.env.PURI_GL || 'swangle' };
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir: path.resolve('public') });
const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions });
for (const t of list.split(',')) {
  const sec = parseFloat(t);
  const frame = Math.max(0, Math.min(composition.durationInFrames - 1, Math.round(sec * composition.fps)));
  const file = path.join(out, `${id}_t${String(Math.round(sec * 10)).padStart(5, '0')}.jpeg`);
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame, output: file, imageFormat: 'jpeg', jpegQuality: 84, scale: parseFloat(scale), browserExecutable, chromiumOptions });
  console.log('still', id, t, file, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
