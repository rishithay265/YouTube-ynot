// Renders 12 stills from the ad into one contact sheet (out/contact-sheet.png).
// Usage: node scripts/contact-sheet.mjs [frame ...]
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const frames = process.argv.slice(2).map(Number);
const pick = frames.length ? frames : [30, 150, 262, 364, 470, 600, 760, 950, 1100, 1235, 1440, 1745];
const out = path.join(root, "out", "sheet");
mkdirSync(out, { recursive: true });

const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts") });
const browserExecutable = process.env.REMOTION_BROWSER || null;
const chromiumOptions = { gl: "swangle" };
const composition = await selectComposition({ serveUrl, id: "AnUImeAd", browserExecutable, chromiumOptions });
const files = [];
for (const frame of pick) {
  const output = path.join(out, `f${String(frame).padStart(4, "0")}.png`);
  await renderStill({ serveUrl, composition, frame, output, scale: 0.5, browserExecutable, chromiumOptions });
  files.push(output);
  console.log("still", frame);
}
const cols = 6;
const args = [];
files.forEach((f) => args.push("-i", f));
const rows = Math.ceil(files.length / cols);
let filter = files.map((_, i) => `[${i}]drawtext=text='${pick[i]} (${(pick[i] / 60).toFixed(2)}s)':x=12:y=12:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.6[v${i}]`).join(";");
for (let r = 0; r < rows; r++) {
  const ins = files.map((_, i) => i).filter((i) => Math.floor(i / cols) === r).map((i) => `[v${i}]`).join("");
  filter += `;${ins}hstack=${Math.min(cols, files.length - r * cols)}[r${r}]`;
}
filter += rows > 1 ? `;${Array.from({ length: rows }, (_, r) => `[r${r}]`).join("")}vstack=${rows}` : "";
if (rows === 1) filter = filter.replace(/\[r0\]$/, "");
execFileSync("ffmpeg", ["-y", "-v", "error", ...args, "-filter_complex", filter, path.join(root, "out", "contact-sheet.png")]);
console.log("sheet ready");
