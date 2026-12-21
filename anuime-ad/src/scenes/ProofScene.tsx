/** 21-26s: the real CLI, then an AI agent building through the AnUIme MCP server. */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Chip, GlitchBurst, glitchShift } from "../components/Fx";
import { Loader } from "../components/Kit";
import { brand, f, fonts, scenes, springs, worlds } from "../theme/tokens";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const L = (s: number) => f(s) - scenes.proof[0];

export const CMD = "npx anuime add kira-energy-loader";
export const TYPE_FROM = L(21.2);
export const TYPE_RATE = 2.4; // frames per character
export const ENTER_AT = TYPE_FROM + Math.ceil(CMD.length * TYPE_RATE) + 6;

/** Output lines exactly as packages/cli/src/index.mjs prints them. */
const OUT: { at: number; mark: string; markColor: string; text: string; dim?: boolean }[] = [
  { at: ENTER_AT + 6, mark: "›", markColor: brand.cyan, text: "Resolving kira-energy-loader" },
  { at: ENTER_AT + 16, mark: "✔", markColor: "#4ade80", text: "Wrote components/ui/kira-energy-loader.tsx" },
  { at: ENTER_AT + 26, mark: "", markColor: "", text: "Done. Docs: https://anuime.com/components/kira-energy-loader", dim: true },
];

const TOOLS = [
  { at: L(24.0), name: "list_components", arg: "" },
  { at: L(24.35), name: "get_component", arg: "card" },
  { at: L(24.7), name: "get_install_command", arg: "card" },
];

export const ProofScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: springs.snappy });
  const typed = CMD.slice(0, Math.max(0, Math.floor((frame - TYPE_FROM) / TYPE_RATE)));
  const cursorOn = Math.floor(frame / 16) % 2 === 0 || (frame > TYPE_FROM && frame < ENTER_AT);
  const preview = spring({ frame: frame - (ENTER_AT + 30), fps, config: springs.pop });
  const agent = spring({ frame: frame - L(23.25), fps, config: springs.soft });
  const exitAt = L(26.0);
  const shift = glitchShift(frame, exitAt - 4, 14, 60);

  return (
    <AbsoluteFill style={{ background: brand.navyDeep, transform: `translateX(${shift}px)` }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(60% 35% at 50% 30%, ${brand.blue}33, transparent 70%), radial-gradient(50% 30% at 50% 85%, ${brand.violet}33, transparent 70%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${brand.blue}12 1px, transparent 1px), linear-gradient(90deg, ${brand.blue}12 1px, transparent 1px)`,
          backgroundSize: "54px 54px",
        }}
      />

      {/* terminal */}
      <div
        style={{
          position: "absolute",
          left: 50,
          top: 330,
          width: 980,
          borderRadius: 20,
          background: "#0b1222",
          border: `1px solid ${brand.blue}44`,
          boxShadow: "0 40px 90px rgba(0,0,0,0.5)",
          transform: `scale(${0.88 + 0.12 * enter}) translateY(${(1 - enter) * 40}px)`,
          opacity: enter,
          overflow: "hidden",
        }}
      >
        <div style={{ height: 58, display: "flex", alignItems: "center", gap: 12, padding: "0 22px", background: "#111a2e" }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
            <div key={c} style={{ width: 16, height: 16, borderRadius: 99, background: c }} />
          ))}
          <div style={{ flex: 1, textAlign: "center", font: `500 22px ${fonts.mono}`, color: brand.mist }}>~/my-app</div>
        </div>
        <div style={{ padding: "30px 30px 36px", font: `400 27px/1.7 ${fonts.mono}`, color: brand.white, minHeight: 300 }}>
          <div>
            <span style={{ color: brand.cyan }}>$ </span>
            {typed}
            <span style={{ display: "inline-block", width: 14, height: 30, marginLeft: 3, verticalAlign: "-5px", background: cursorOn && frame < ENTER_AT + 4 ? brand.white : "transparent" }} />
          </div>
          {OUT.map((o) =>
            frame >= o.at ? (
              <div key={o.text} style={{ color: o.dim ? brand.mist : brand.white, fontSize: o.dim ? 22 : undefined, opacity: interpolate(frame - o.at, [0, 5], [0, 1], clamp), whiteSpace: "nowrap" }}>
                {"  "}
                {o.mark ? <span style={{ color: o.markColor }}>{o.mark} </span> : null}
                {o.dim ? (
                  <>
                    <span style={{ color: brand.white, fontWeight: 600 }}>Done.</span>
                    {o.text.slice(5)}
                  </>
                ) : (
                  o.text
                )}
              </div>
            ) : null,
          )}
        </div>
      </div>

      {/* what just landed in the project */}
      <div
        style={{
          position: "absolute",
          left: 50,
          top: 772,
          width: 980,
          height: 110,
          borderRadius: 16,
          background: worlds.kira.bg,
          border: `1px solid ${worlds.kira.accent}66`,
          display: "flex",
          alignItems: "center",
          gap: 36,
          padding: "0 36px",
          opacity: preview,
          transform: `translateY(${(1 - preview) * 30}px)`,
        }}
      >
        <div style={{ font: `500 24px ${fonts.mono}`, color: worlds.kira.accentText }}>{"<KiraEnergyLoader />"}</div>
        <Loader world="kira" size={1.05} />
      </div>

      {/* agent through MCP */}
      <div
        style={{
          position: "absolute",
          left: 50,
          top: 920,
          width: 980,
          borderRadius: 20,
          background: "#0e1730",
          border: `1px solid ${brand.violet}55`,
          padding: 30,
          opacity: agent,
          transform: `translateY(${(1 - agent) * 60}px)`,
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, font: `600 24px ${fonts.mono}`, letterSpacing: 2, color: brand.mist }}>
          <div style={{ width: 14, height: 14, borderRadius: 99, background: "#4ade80", boxShadow: "0 0 12px #4ade80" }} />
          AI AGENT · ANUIME MCP SERVER
        </div>
        <div style={{ alignSelf: "flex-end", maxWidth: 700, background: brand.blue, color: brand.navy, font: `500 28px ${fonts.ui}`, padding: "16px 22px", borderRadius: "20px 20px 4px 20px" }}>
          Add a pricing card in Mochi's world.
        </div>
        {TOOLS.map((t) => {
          const s = spring({ frame: frame - t.at, fps, config: springs.snappy });
          const done = frame > t.at + 12;
          return (
            <div key={t.name} style={{ display: "flex", alignItems: "center", gap: 16, font: `500 26px ${fonts.mono}`, color: brand.white, opacity: s, transform: `translateX(${(1 - s) * -30}px)` }}>
              <span style={{ color: done ? "#4ade80" : brand.cyan, width: 26 }}>{done ? "✔" : "›"}</span>
              <span style={{ color: brand.cyan }}>anuime.{t.name}</span>
              <span style={{ color: brand.mist }}>{t.arg}</span>
            </div>
          );
        })}
      </div>

      <Chip at={4} label="CLI · MCP SERVER FOR AI AGENTS" color={brand.cyan} bg="rgba(4,12,29,0.9)" y={262} />
      <GlitchBurst at={exitAt - 4} len={16} seed={7} />
    </AbsoluteFill>
  );
};
