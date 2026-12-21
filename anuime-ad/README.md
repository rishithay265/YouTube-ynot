# AnUIme: 30s vertical ad

Remotion project (React + TypeScript, `@remotion/three`) for a 1080×1920, 60 fps, 30 s ad for [anuime.com](https://anuime.com).

| Time | Scene | File |
|---|---|---|
| 0–3s | A grey UI gets redacted, then collapses into static | `src/scenes/Hook.tsx` |
| 3–9s | Kira cuts the static with Hikari; the UI re-renders in her world | `src/scenes/KiraScene.tsx` |
| 9–15s | Mochi (half-redacted) remembers components back with the Remembering Book | `src/scenes/MochiScene.tsx` |
| 15–21s | Atlas and Rivet rebuild the page in the Studio: timeline, world switch, ⌘K | `src/scenes/AtlasScene.tsx` |
| 21–26s | `npx anuime add` (real CLI output), then an AI agent via the AnUIme MCP server | `src/scenes/ProofScene.tsx` |
| 26–30s | All three characters, the logo lockup on navy, anuime.com | `src/scenes/CtaScene.tsx` |

- `src/theme/tokens.ts`: the one theme file (palette, `worldInk`, fonts, springs, safe areas, scene timings).
- `src/components/Kit.tsx`: native AnUIme components per world (Button, Card, Input, Nav, Loader), rebuilt from the live /themes page.
- `src/components/Captions.tsx`: burned-in kinetic captions driven by ElevenLabs word timestamps in `src/voice.json`.
- `src/three/`: rigged repo `.glb` characters with their own clips; Mochi's redaction is a shader on her model.

## Setup

```bash
npm install
scripts/setup-assets.sh /path/to/anuime
```

Voice lines (`public/vo/*.mp3`), music and SFX (`public/audio/`) were generated with ElevenLabs. Voice IDs are locked in `src/voice.json`. Media stays out of git.

## Render

3D needs WebGL through SwiftShader in headless Chrome: `--gl=swangle` plus a browser that allows it (`--enable-unsafe-swiftshader`).

```bash
npx remotion render src/index.ts AnUImeAd out/raw-prores.mov --codec=prores --prores-profile=hq --audio-codec=pcm-16 --gl=swangle
node scripts/srt.mjs
node scripts/contrast.mjs
node scripts/contact-sheet.mjs
```

The final masters are loudness-normalised to -14 LUFS with ffmpeg (see `scripts/finish.sh`).
