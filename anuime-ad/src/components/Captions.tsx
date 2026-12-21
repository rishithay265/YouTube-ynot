/**
 * Burned-in kinetic captions. Every word springs in at its ElevenLabs timestamp
 * (src/voice.json), the spoken word lights up in the speaker's colour, and the
 * plate keeps contrast above WCAG AA on any background.
 */
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import voice from "../voice.json";
import { brand, fonts, H, safe, speakers, springs, type Speaker } from "../theme/tokens";

type Line = { id: string; who: string; at: number; text: string; words: [string, number, number][] };
export const lines = voice.lines as Line[];

/** Where each caption sits (bottom edge, px from top). Default stays above the 400px bottom zone. */
const anchor: Record<string, number> = { narr_cta: 1500 };
const emphasis: Record<string, string[]> = {
  narr_hook: ["story."],
  kira: ["cut."],
  mochi: ["remember"],
  atlas: ["impossible."],
  narr_agent: ["agent"],
  narr_cta: ["characters."],
};

const Caption: React.FC<{ line: Line }> = ({ line }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const start = line.at + line.words[0][1];
  const end = line.at + line.words[line.words.length - 1][2];
  const exitAt = end + 0.45;
  if (t < start - 0.1 || t > exitAt + 0.3) return null;

  const sp = speakers[line.who as Speaker] ?? speakers.narrator;
  const plateIn = spring({ frame: frame - Math.round((start - 0.08) * fps), fps, config: springs.snappy });
  const out = interpolate(t, [exitAt, exitAt + 0.22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const bottom = anchor[line.id] ?? safe.bottom - 20;
  const isCta = line.id === "narr_cta";

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: H - bottom,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity: 1 - out,
        transform: `translateY(${out * 26}px)`,
      }}
    >
      {sp.label ? (
        <div
          style={{
            font: `600 24px ${fonts.mono}`,
            letterSpacing: 6,
            color: sp.hi,
            background: "rgba(7,21,47,0.9)",
            padding: "8px 18px",
            borderRadius: 10,
            marginBottom: 12,
            transform: `scale(${plateIn})`,
          }}
        >
          {sp.label}
        </div>
      ) : null}
      <div
        style={{
          maxWidth: 940,
          padding: isCta ? "22px 34px" : "20px 30px",
          borderRadius: 24,
          background: "rgba(7,21,47,0.88)",
          border: "1px solid rgba(255,255,255,0.12)",
          boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
          textAlign: "center",
          transform: `scale(${0.92 + 0.08 * plateIn})`,
          opacity: plateIn,
        }}
      >
        {line.words.map(([word, ws, we], i) => {
          const wf = Math.round((line.at + ws) * fps);
          const s = spring({ frame: frame - wf + 3, fps, config: springs.pop });
          const speaking = t >= line.at + ws - 0.02 && t <= line.at + we + 0.12;
          const emph = (emphasis[line.id] ?? []).includes(word);
          const color = speaking || (emph && t > line.at + ws) ? sp.hi : brand.white;
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                margin: "0 10px",
                font: `700 ${isCta ? 70 : 62}px/1.18 ${fonts.display}`,
                color,
                opacity: 0.32 + 0.68 * s,
                transform: `translateY(${(1 - s) * 14}px) scale(${0.88 + 0.12 * s})`,
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const Captions: React.FC = () => (
  <>
    {lines.map((l) => (
      <Caption key={l.id} line={l} />
    ))}
  </>
);
