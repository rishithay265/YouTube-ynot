// Builds out/anuime-ad.srt from the ElevenLabs word timestamps in src/voice.json.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const voice = JSON.parse(readFileSync(path.join(root, "src/voice.json"), "utf8"));
const ts = (s) => {
  const ms = Math.round(s * 1000);
  const p = (n, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
const who = { narrator: "", kira: "KIRA: ", mochi: "MOCHI: ", atlas: "ATLAS: " };
const cues = voice.lines.map((l, i) => {
  const a = l.at + l.words[0][1];
  const b = l.at + l.words.at(-1)[2] + 0.45;
  return `${i + 1}\n${ts(a)} --> ${ts(b)}\n${who[l.who]}${l.text}\n`;
});
mkdirSync(path.join(root, "out"), { recursive: true });
writeFileSync(path.join(root, "out/anuime-ad.srt"), cues.join("\n"));
const words = voice.lines.reduce((n, l) => n + l.words.length, 0);
console.log(`${cues.length} cues, ${words} spoken words`);
