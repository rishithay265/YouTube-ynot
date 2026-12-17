// Render several stills from one bundle (wrap in the render lock):
//   flock <lock> node research/hudson/stills.mjs <outDir> <compId> name=frame[@{"json":"props"}] ...
// Uses the dev entry so src/Root.tsx is not needed; CHROME env = browser executable.
import { bundle } from '@remotion/bundler';
import { selectComposition, renderStill } from '@remotion/renderer';
import path from 'path';
import fs from 'fs';

const [outDir, id, ...specs] = process.argv.slice(2);
const entry = process.env.ENTRY || 'src/episodes/hudson/dev-index.ts';
const browserExecutable = process.env.CHROME;
const scale = Number(process.env.SCALE || 1);
fs.mkdirSync(outDir, { recursive: true });
// Bundle only the Hudson assets (PUBDIR holds a 'hudson' link to public/hudson): copying all of public/ fills the disk.
const serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir: path.resolve(process.env.PUBDIR || 'public') });
for (const s of specs) {
  const [name, rest] = s.split('=');
  const at = rest.indexOf('@');
  const frame = Number(at < 0 ? rest : rest.slice(0, at));
  const inputProps = at < 0 ? {} : JSON.parse(rest.slice(at + 1));
  const comp = await selectComposition({ serveUrl, id, inputProps, browserExecutable, chromiumOptions: { gl: 'swangle' } });
  const t0 = Date.now();
  await renderStill({ composition: comp, serveUrl, frame, output: path.join(outDir, `${name}.png`), inputProps, scale, browserExecutable, chromiumOptions: { gl: 'swangle' } });
  console.log('ok', name, frame, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
fs.rmSync(serveUrl.replace('file://', ''), { recursive: true, force: true });
