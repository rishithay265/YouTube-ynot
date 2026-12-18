// Chunked, resumable render of the Hudson film (one bundle, many short locked renders so other jobs can interleave).
//   node research/hudson/render.mjs bundle <bundleDir>
//   node research/hudson/render.mjs chunk <bundleDir> <from> <to> <out.mp4>      (wrap each call in the render lock)
// Env: CHROME = browser executable, SCALE (default 1), PUBDIR (public dir with a 'hudson' link), ENTRY, COMP.
import { bundle } from '@remotion/bundler';
import { selectComposition, renderMedia } from '@remotion/renderer';
import path from 'path';
import fs from 'fs';

const [cmd, dir, a, b, out] = process.argv.slice(2);
const entry = process.env.ENTRY || 'src/episodes/hudson/dev-index.ts';
const id = process.env.COMP || 'HudsonFilm';
const browserExecutable = process.env.CHROME;
const chromiumOptions = { gl: 'swangle' };

if (cmd === 'bundle') {
  fs.rmSync(dir, { recursive: true, force: true });
  await bundle({ entryPoint: path.resolve(entry), publicDir: path.resolve(process.env.PUBDIR || 'public'), outDir: path.resolve(dir) });
  console.log('bundled', dir);
} else if (cmd === 'chunk') {
  const serveUrl = path.resolve(dir);
  const comp = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions });
  const t0 = Date.now();
  const tmp = out + '.part.mp4';
  await renderMedia({
    composition: comp, serveUrl, codec: 'h264', crf: Number(process.env.CRF || 18), jpegQuality: 95, muted: true, outputLocation: tmp,
    frameRange: [Number(a), Number(b)], scale: Number(process.env.SCALE || 1), concurrency: Number(process.env.CONC || 3),
    browserExecutable, chromiumOptions,
    onProgress: ({ renderedFrames }) => { if (renderedFrames % 100 === 0 && renderedFrames) console.log('frames', renderedFrames, ((Date.now() - t0) / 1000).toFixed(0) + 's'); },
  });
  fs.renameSync(tmp, out);
  console.log('chunk', a, b, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
