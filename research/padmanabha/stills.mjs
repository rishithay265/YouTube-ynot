// node research/padmanabha/stills.mjs <outDir> <t1,t2,...>  (run from the repo root) — bundle once, render half-size check frames at the given seconds
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'path';
const [out, list, entry = 'src/padmanabha.entry.tsx', id = 'PadmanabhaFilm'] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir: path.resolve('public') });
const composition = await selectComposition({ serveUrl, id });
for (const t of list.split(',')) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(parseFloat(t) * 30));
  await renderStill({ composition, serveUrl, frame, output: path.join(out, `t${String(Math.round(parseFloat(t) * 10)).padStart(5, '0')}.jpeg`), imageFormat: 'jpeg', jpegQuality: 82, scale: 0.5 });
  console.log('still', t);
}
