/** 0-3s: a plain grey UI gets redacted line by line, then collapses into static. */
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { GlitchBurst, glitchShift } from "../components/Fx";
import { Scanlines, Static } from "../components/Static";
import { f, fonts } from "../theme/tokens";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const grey = { bg: "#e4e6ea", panel: "#f4f5f7", line: "#c9ccd2", ink: "#6b7079", bar: "#d5d8de" };

/** Black redaction bar with static inside, sweeping over a label. */
const Redact: React.FC<{ at: number; w: number; h: number }> = ({ at, w, h }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 8], [0, 1], clamp);
  if (p <= 0) return null;
  return (
    <div style={{ position: "absolute", left: -6, top: -4, width: (w + 12) * p, height: h + 8, background: "#111", overflow: "hidden" }}>
      <Static opacity={0.5} tear={0.2} seed={at} w={60} h={12} />
    </div>
  );
};

const Label: React.FC<{ text: string; size: number; weight?: number; at: number; color?: string; mono?: boolean }> = ({
  text,
  size,
  weight = 500,
  at,
  color = grey.ink,
  mono,
}) => (
  <div style={{ position: "relative", display: "inline-block", font: `${weight} ${size}px ${mono ? fonts.mono : fonts.ui}`, color }}>
    {text}
    <Redact at={at} w={text.length * size * 0.55} h={size * 1.1} />
  </div>
);

export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const storyAt = f(0.35 + 1.76); // narrator lands on "story."
  const zoom = interpolate(frame, [0, storyAt], [1.06, 1.0], clamp);
  const takeover = interpolate(frame, [storyAt - 8, storyAt + 22], [0, 1], clamp);
  const shake = glitchShift(frame, storyAt - 6, 20, 50) + glitchShift(frame, 54, 6, 8) + glitchShift(frame, 92, 6, 10);
  const tear = (i: number) => (frame > storyAt - 6 ? (random(`row${i}-${Math.floor(frame / 3)}`) - 0.5) * 140 * takeover : 0);

  const rows = [0, 1, 2, 3];
  return (
    <AbsoluteFill style={{ background: grey.bg }}>
      <AbsoluteFill style={{ transform: `scale(${zoom}) translateX(${shake}px)`, filter: `saturate(0)` }}>
        {/* app chrome */}
        <div style={{ position: "absolute", left: 70, right: 70, top: 300, height: 980, background: grey.panel, borderRadius: 18, border: `2px solid ${grey.line}`, overflow: "hidden" }}>
          <div style={{ height: 96, borderBottom: `2px solid ${grey.line}`, display: "flex", alignItems: "center", padding: "0 36px", gap: 22 }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: grey.bar }} />
            <Label text="Dashboard" size={34} weight={600} at={40} />
            <div style={{ flex: 1 }} />
            <div style={{ width: 160, height: 40, borderRadius: 8, background: grey.bar }} />
          </div>
          <div style={{ padding: 40, display: "flex", flexDirection: "column", gap: 34, transform: `translateX(${tear(0)}px)` }}>
            <Label text="Overview" size={52} weight={700} at={58} color="#4a4f58" />
            <div style={{ display: "flex", gap: 24 }}>
              {["Users", "Revenue", "Tasks"].map((t, i) => (
                <div key={t} style={{ flex: 1, height: 170, borderRadius: 12, border: `2px solid ${grey.line}`, background: "#fff", padding: 24, transform: `translateX(${tear(i + 1)}px)` }}>
                  <Label text={t} size={26} at={70 + i * 6} />
                  <div style={{ font: `700 54px ${fonts.ui}`, color: "#9aa0a8", marginTop: 18 }}>--</div>
                </div>
              ))}
            </div>
            {rows.map((r) => (
              <div key={r} style={{ display: "flex", alignItems: "center", gap: 20, height: 74, borderBottom: `2px solid ${grey.line}`, transform: `translateX(${tear(r + 5)}px)` }}>
                <div style={{ width: 44, height: 44, borderRadius: 99, background: grey.bar }} />
                <Label text={["Item one", "Item two", "Item three", "Item four"][r]} size={28} at={88 + r * 5} />
                <div style={{ flex: 1 }} />
                <div style={{ width: 120, height: 24, borderRadius: 6, background: grey.bar }} />
              </div>
            ))}
            <div style={{ display: "flex", gap: 20, marginTop: 10 }}>
              <div style={{ padding: "22px 46px", background: "#9da2aa", borderRadius: 8, font: `600 28px ${fonts.ui}`, color: "#fff", position: "relative" }}>
                Submit
                <Redact at={108} w={90} h={30} />
              </div>
              <div style={{ padding: "22px 46px", border: `2px solid ${grey.line}`, borderRadius: 8, font: `600 28px ${fonts.ui}`, color: grey.ink }}>Cancel</div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
      {/* static creeps from the edges, then takes the frame */}
      <Static
        opacity={interpolate(frame, [0, 100], [0.04, 0.16], clamp) + takeover}
        tear={0.3 + takeover}
        style={{ maskImage: takeover > 0.98 ? undefined : `radial-gradient(ellipse at center, transparent ${60 * (1 - takeover)}%, black ${95 - 50 * takeover}%)` }}
      />
      <Scanlines opacity={0.1 + takeover * 0.15} />
      <GlitchBurst at={storyAt - 6} len={18} seed={3} />
    </AbsoluteFill>
  );
};
