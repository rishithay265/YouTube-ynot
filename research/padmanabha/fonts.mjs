// Fetch the film's four type families (all SIL Open Font License) into public/padmanabha/fonts, so renders need no network.
//   node research/padmanabha/fonts.mjs        (uses curl, which honours the machine's proxy and CA settings)
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
const WANT = [
  ['NotoSerifTelugu', 'normal', ['500', '700', '900'], ['telugu', 'latin']],
  ['AnekTelugu', 'normal', ['500', '700', '800'], ['telugu', 'latin']],
  ['Ramabhadra', 'normal', ['400'], ['telugu', 'latin']],
  ['CormorantGaramond', 'normal', ['500', '600', '700'], ['latin']],
  ['CormorantGaramond', 'italic', ['500', '600', '700'], ['latin']],
];
const out = path.resolve('public/padmanabha/fonts'); fs.mkdirSync(out, { recursive: true });
const manifest = [];
for (const [mod, style, weights, subsets] of WANT) {
  const m = require(`@remotion/google-fonts/${mod}`);
  const info = m.getInfo();
  for (const w of weights) for (const s of subsets) {
    const url = info.fonts[style]?.[w]?.[s];
    if (!url) { console.log('missing', mod, style, w, s); continue; }
    const file = `${mod}-${style}-${w}-${s}.woff2`;
    if (!fs.existsSync(path.join(out, file))) execFileSync('curl', ['-sSfL', '--retry', '2', '-o', path.join(out, file), url]);
    manifest.push({ family: info.fontFamily, style, weight: w, file, unicodeRange: info.unicodeRanges[s] });
  }
}
fs.writeFileSync(path.resolve('src/episodes/padmanabha/fonts.json'), JSON.stringify(manifest, null, 1));
console.log(manifest.length, 'font files');
