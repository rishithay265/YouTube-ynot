// Render one stretch of the Tirumala film as a silent video chunk.
//   node research/tirumala/render.mjs <entry.tsx> <compositionId> <out.mp4> <firstFrame> <lastFrame> [concurrency=3]
// Sound is added afterwards from the mix. Run it only while holding every render slot (see render_film.sh).
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import fs from 'fs';
import path from 'path';
const [entry, id, out, f0, f1, conc = '3'] = process.argv.slice(2);
if (!entry || !id || !out || f0 === undefined || f1 === undefined) { console.error('usage: render.mjs <entry> <id> <out.mp4> <first> <last> [concurrency]'); process.exit(2); }
const browserExecutable = process.env.TIRUMALA_CHROME || undefined;
const chromiumOptions = { gl: process.env.TIRUMALA_GL || 'swangle' };
const publicDir = path.resolve(process.env.TIRUMALA_PUBLIC || 'public');
const serveUrl = process.env.TIRUMALA_BUNDLE || await bundle({ entryPoint: path.resolve(entry), publicDir });
const cleanup = () => { if (!process.env.TIRUMALA_BUNDLE) { try { fs.rmSync(serveUrl, { recursive: true, force: true }); } catch {} } };
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));
const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions });
const t0 = Date.now(); let last = 0;
await renderMedia({
  composition, serveUrl, codec: 'h264', outputLocation: out, frameRange: [parseInt(f0), parseInt(f1)],
  muted: true, crf: parseInt(process.env.TIRUMALA_CRF || '15'), pixelFormat: 'yuv420p', imageFormat: 'jpeg', jpegQuality: 95, x264Preset: 'medium',
  concurrency: parseInt(conc), browserExecutable, chromiumOptions, timeoutInMilliseconds: 180000,
  onProgress: ({ renderedFrames, encodedFrames }) => { if (renderedFrames - last >= 150) { last = renderedFrames; console.log('frames', renderedFrames, 'encoded', encodedFrames, ((Date.now() - t0) / 1000).toFixed(0) + 's'); } },
});
console.log('done', out, parseInt(f1) - parseInt(f0) + 1, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + 's');
cleanup(); process.exit(0);
