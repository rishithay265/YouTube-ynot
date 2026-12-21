/** The 30s AnUIme vertical ad: six scenes, burned-in captions, VO + music + SFX mix. */
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile } from "remotion";
import { Captions, lines } from "./components/Captions";
import { AtlasScene } from "./scenes/AtlasScene";
import { CtaScene } from "./scenes/CtaScene";
import { Hook } from "./scenes/Hook";
import { KiraScene } from "./scenes/KiraScene";
import { MochiScene } from "./scenes/MochiScene";
import { ProofScene } from "./scenes/ProofScene";
import { DURATION, f, FPS, scenes } from "./theme/tokens";

const span = (k: keyof typeof scenes) => ({ from: scenes[k][0], durationInFrames: scenes[k][1] - scenes[k][0] });

/** Speech windows (frames) for ducking the music. */
const speech = lines.map((l) => [f(l.at + l.words[0][1]) - 6, f(l.at + l.words[l.words.length - 1][2]) + 10] as const);

/** Music sits at 0.55 and ducks to 0.16 under every line, with short ramps. */
const musicVolume = (frame: number) => {
  let duck = 0;
  for (const [a, b] of speech) {
    const v = interpolate(frame, [a - 8, a, b, b + 14], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    duck = Math.max(duck, v);
  }
  const fadeOut = interpolate(frame, [DURATION - 12, DURATION], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (0.55 - 0.39 * duck) * fadeOut;
};

const sfx: { file: string; at: number; volume: number }[] = [
  { file: "sfx_glitch.wav", at: 2.0, volume: 0.75 },
  { file: "sfx_slash.wav", at: 5.79, volume: 0.95 },
  { file: "sfx_chimes.wav", at: 10.1, volume: 0.7 },
  { file: "sfx_chimes.wav", at: 11.65, volume: 0.6 },
  { file: "sfx_hammer.wav", at: 18.4, volume: 0.9 },
  { file: "sfx_typing.wav", at: 21.2, volume: 0.7 },
  { file: "sfx_enter.wav", at: 22.64, volume: 0.7 },
  { file: "sfx_glitch.wav", at: 25.93, volume: 0.55 },
  { file: "sfx_logo.wav", at: 26.12, volume: 0.9 },
];

export const Ad: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Sequence {...span("hook")} name="Hook">
      <Hook />
    </Sequence>
    <Sequence {...span("kira")} name="Kira">
      <KiraScene />
    </Sequence>
    <Sequence {...span("mochi")} name="Mochi">
      <MochiScene />
    </Sequence>
    <Sequence {...span("atlas")} name="Atlas">
      <AtlasScene />
    </Sequence>
    <Sequence {...span("proof")} name="Proof">
      <ProofScene />
    </Sequence>
    <Sequence {...span("cta")} name="CTA">
      <CtaScene />
    </Sequence>

    <Captions />

    <Audio src={staticFile("audio/music.mp3")} volume={musicVolume} />
    {lines.map((l) => (
      <Sequence key={l.id} from={f(l.at)} name={`VO ${l.id}`}>
        <Audio src={staticFile(`vo/${l.id}.mp3`)} volume={1} />
      </Sequence>
    ))}
    {sfx.map((s, i) => (
      <Sequence key={i} from={Math.round(s.at * FPS)} name={`SFX ${s.file}`}>
        <Audio src={staticFile(`audio/${s.file}`)} volume={s.volume} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
