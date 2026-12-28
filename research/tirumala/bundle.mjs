// Bundle the film once for the full render and print the bundle folder.
import { bundle } from '@remotion/bundler';
import path from 'path';
const [entry] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir: path.resolve(process.env.TIRUMALA_PUBLIC || 'public') });
console.log(serveUrl);
process.exit(0);
