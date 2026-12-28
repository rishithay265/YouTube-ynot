// Check frames for the Tirumala film. Bundles once, then renders stills at the given seconds.
//   node research/tirumala/stills.mjs <entry.tsx> <compositionId> <outDir> <t1,t2,...> [scale=0.5]
// Run it through research/tirumala/stills.sh, which holds the shared render lock.
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import fs from 'fs';
import path from 'path';
const [entry, id, out, list, scale = '0.5'] = process.argv.slice(2);
if (!entry || !id || !out || !list) { console.error('usage: stills.mjs <entry.tsx> <compositionId> <outDir> <t1,t2,...> [scale]'); process.exit(2); }
const browserExecutable = process.env.TIRUMALA_CHROME || undefined;
const chromiumOptions = { gl: process.env.TIRUMALA_GL || 'swangle' };
fs.mkdirSync(out, { recursive: true });
// A slim public folder (only this film's files and the fonts) keeps each bundle small; stills.sh prepares it.
const publicDir = path.resolve(process.env.TIRUMALA_PUBLIC || 'public');
const serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir });
const cleanup = () => { try { fs.rmSync(serveUrl, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
process.on('SIGINT', () => process.exit(130));
process.on('SIGTERM', () => process.exit(143));
// One browser for the whole run: starting a browser per still cost several seconds each.
let browser = null;
try { browser = await openBrowser('chrome', { browserExecutable, chromiumOptions }); } catch (e) { console.error('shared browser failed, falling back:', String(e && e.message)); }
const puppeteerInstance = browser || undefined;
try {
const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions, puppeteerInstance });
for (const t of list.split(',')) {
  const sec = parseFloat(t);
  const frame = Math.max(0, Math.min(composition.durationInFrames - 1, Math.round(sec * composition.fps)));
  const file = path.join(out, `${id}_t${String(Math.round(sec * 10)).padStart(5, '0')}.jpeg`);
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame, output: file, imageFormat: 'jpeg', jpegQuality: 84, scale: parseFloat(scale), browserExecutable, chromiumOptions, puppeteerInstance });
  console.log('still', id, t, file, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
} finally { cleanup(); if (browser) { try { await browser.close({ silent: true }); } catch {} } }
process.exit(process.exitCode || 0);
