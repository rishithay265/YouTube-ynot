/** 15-21s: Atlas and Rivet rebuild the page in the Studio: timeline, world switch, Cmd K. */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Chip, NamePlate, Rivet } from "../components/Fx";
import { MiniApp } from "../components/Kit";
import { Character, useCast } from "../three/Character";
import { Stage } from "../three/Stage";
import { brand, f, fonts, scenes, springs, worlds, type WorldId } from "../theme/tokens";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const a = worlds.atlas;
const L = (s: number) => f(s) - scenes.atlas[0];

const STUDIO = { x: 50, y: 300, w: 980, h: 640 };
const SWITCH: [number, WorldId][] = [
  [L(19.0), "kira"],
  [L(19.45), "mochi"],
  [L(19.9), "atlas"],
];
const PALETTE_AT = L(20.25);

const Studio: React.FC<{ world: WorldId; build: number; switchAt: number; stamp: number }> = ({ world, build, switchAt, stamp }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wipe = interpolate(frame - switchAt, [0, 10], [0, 1], clamp);
  const head = interpolate(frame, [L(16.0), L(21.0)], [0.08, 0.92], clamp);
  return (
    <div
      style={{
        position: "absolute",
        left: STUDIO.x,
        top: STUDIO.y,
        width: STUDIO.w,
        height: STUDIO.h,
        background: "#121a26",
        border: `2px solid ${a.accent}55`,
        borderRadius: 18,
        boxShadow: "0 50px 100px rgba(0,0,0,0.45)",
        overflow: "hidden",
      }}
    >
      {/* top bar: title + world switch */}
      <div style={{ height: 70, display: "flex", alignItems: "center", padding: "0 24px", gap: 14, borderBottom: `1px solid ${a.accent}33` }}>
        <div style={{ font: `700 28px ${fonts.display}`, color: a.text }}>AnUIme Studio</div>
        <div style={{ flex: 1 }} />
        {(["kira", "mochi", "atlas"] as WorldId[]).map((w) => (
          <div
            key={w}
            style={{
              font: `600 20px ${fonts.mono}`,
              letterSpacing: 2,
              padding: "8px 14px",
              borderRadius: 8,
              color: w === world ? brand.navy : a.muted,
              background: w === world ? [brand.violet, brand.pink, a.accent][["kira", "mochi", "atlas"].indexOf(w)] : "transparent",
              border: `1px solid ${a.muted}55`,
            }}
          >
            {w.toUpperCase()}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", height: STUDIO.h - 70 - 150 }}>
        {/* canvas */}
        <div style={{ flex: 1, position: "relative", background: "#0d131c", overflow: "hidden" }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: `radial-gradient(${a.muted}33 1.5px, transparent 1.5px)`,
              backgroundSize: "26px 26px",
            }}
          />
          <div style={{ position: "absolute", left: 22, top: 18, transform: "scale(0.56)", transformOrigin: "left top" }}>
            <BuildApp world={world} build={build} />
          </div>
          <div style={{ position: "absolute", inset: 0, background: "#ffffff", opacity: (1 - wipe) * (frame >= switchAt ? 0.5 : 0), clipPath: `inset(0 0 0 ${wipe * 100}%)` }} />
          {stamp > 0 ? (
            <div
              style={{
                position: "absolute",
                right: 18,
                bottom: 18,
                font: `600 22px ${fonts.mono}`,
                letterSpacing: 4,
                color: a.accent,
                border: `2px solid ${a.accent}`,
                padding: "8px 14px",
                transform: `scale(${1 + (1 - stamp) * 0.6})`,
                opacity: stamp,
                background: "#0d131ccc",
              }}
            >
              SYSTEM LOCKED
            </div>
          ) : null}
        </div>
        {/* Character Director */}
        <div style={{ width: 250, borderLeft: `1px solid ${a.accent}33`, padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ font: `600 18px ${fonts.mono}`, letterSpacing: 3, color: a.accent }}>CHARACTER DIRECTOR</div>
          {[
            ["Cast", world === "kira" ? "Kira" : world === "mochi" ? "Mochi" : "Atlas"],
            ["Mood", world === "kira" ? "Focused" : world === "mochi" ? "Warm" : "Steady"],
            ["Entrance", world === "kira" ? "Cut in" : world === "mochi" ? "Float" : "Assemble"],
            ["Theme", world[0].toUpperCase() + world.slice(1)],
          ].map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", font: `500 20px ${fonts.ui}`, color: a.muted, borderBottom: `1px solid ${a.muted}22`, paddingBottom: 10 }}>
              <span>{k}</span>
              <span style={{ color: a.text }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
      {/* timeline */}
      <div style={{ height: 150, borderTop: `1px solid ${a.accent}33`, position: "relative", padding: "14px 24px" }}>
        {["Atlas", "Rivet", "Page"].map((t, i) => (
          <div key={t} style={{ height: 38, display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 70, font: `500 18px ${fonts.mono}`, color: a.muted }}>{t}</div>
            <div style={{ flex: 1, height: 14, position: "relative", background: `${a.muted}18`, borderRadius: 4 }}>
              {[0.12, 0.34, 0.52, 0.71, 0.88].slice(0, 3 + i).map((k, j) => (
                <div
                  key={j}
                  style={{
                    position: "absolute",
                    left: `${(k + i * 0.04) * 100}%`,
                    top: -4,
                    width: 18,
                    height: 18,
                    transform: `rotate(45deg) scale(${spring({ frame: frame - L(15.6) - j * 5 - i * 3, fps, config: springs.pop })})`,
                    background: [brand.cyan, brand.blue, brand.violet][i],
                  }}
                />
              ))}
            </div>
          </div>
        ))}
        <div style={{ position: "absolute", top: 8, bottom: 8, left: `calc(110px + ${head} * (100% - 140px))`, width: 3, background: brand.pink, boxShadow: `0 0 12px ${brand.pink}` }} />
      </div>
    </div>
  );
};

/** The page being built: MiniApp with blocks that drop in one by one. */
const BuildApp: React.FC<{ world: WorldId; build: number }> = ({ world, build }) => (
  <div style={{ position: "relative" }}>
    <div style={{ clipPath: `inset(0 0 ${(1 - build) * 100}% 0)` }}>
      <MiniApp world={world} width={880} title="Launch board" />
    </div>
  </div>
);

const Palette: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: springs.snappy });
  if (frame < at) return null;
  const query = "add loader";
  const typed = query.slice(0, Math.max(0, Math.floor((frame - at - 6) / 2.2)));
  const items = ["Add kira-energy-loader", "Switch world · Mochi", "Open Character Director"];
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: "rgba(4,12,29,0.55)", opacity: s }} />
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 420,
          width: 860,
          background: "#f7f8fb",
          borderRadius: 22,
          boxShadow: "0 40px 90px rgba(0,0,0,0.5)",
          transform: `scale(${0.85 + 0.15 * s})`,
          opacity: s,
          overflow: "hidden",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "26px 30px", borderBottom: "1px solid #e1e4ea" }}>
          <div style={{ font: `600 24px ${fonts.mono}`, color: "#5b6472", border: "1px solid #cdd2da", borderRadius: 8, padding: "4px 10px" }}>⌘K</div>
          <div style={{ font: `500 34px ${fonts.ui}`, color: "#121826" }}>
            {typed}
            <span style={{ opacity: Math.floor(frame / 15) % 2 ? 0 : 1, color: brand.violet }}>|</span>
          </div>
        </div>
        {items.map((t, i) => (
          <div
            key={t}
            style={{
              padding: "22px 30px",
              font: `500 30px ${fonts.ui}`,
              color: "#121826",
              background: i === 0 ? "#e8ecf4" : "transparent",
              opacity: interpolate(frame - at, [10 + i * 3, 18 + i * 3], [0, 1], clamp),
            }}
          >
            {t}
          </div>
        ))}
      </div>
    </>
  );
};

export const AtlasScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cast = useCast(["atlas"]);
  const wipe = interpolate(frame, [0, 22], [0, 100], clamp);
  const studioIn = spring({ frame: frame - L(16.0), fps, config: springs.heavy });
  const build = interpolate(frame, [L(16.4), L(18.3)], [0, 1], clamp);
  const strike = L(18.42);
  const stamp = interpolate(frame - strike, [0, 6, 50, 60], [0, 1, 1, 0], clamp);
  const shake = frame >= strike && frame < strike + 14 ? Math.sin((frame - strike) * 2.3) * (14 - (frame - strike)) * 1.4 : 0;
  const ring = interpolate(frame - strike, [0, 28], [0, 1], clamp);

  let world: WorldId = "atlas";
  let switchAt = -100;
  for (const [t, w] of SWITCH) if (frame >= t) [switchAt, world] = [t, w];

  // camera pulls back once the Studio opens
  const pull = interpolate(frame, [L(15.9), L(16.5)], [0, 1], { ...clamp, easing: (t) => t * t * (3 - 2 * t) });
  const plateOut = interpolate(frame, [L(15.85), L(16.05)], [1, 0], clamp);

  // Rivet: shoulder -> over the studio, scanning
  const rx = interpolate(frame, [L(15.5), L(16.4), L(18.3), L(18.8)], [700, 760, 860, 760], clamp);
  const ry = interpolate(frame, [L(15.5), L(16.4), L(18.3)], [760, 250, 250], clamp);
  const scanX = interpolate(frame, [L(16.4), L(18.3)], [140, 900], clamp);
  const scan = interpolate(frame, [L(16.4), L(16.6), L(18.2), L(18.35)], [0, 1, 1, 0], clamp);

  return (
    <AbsoluteFill style={{ clipPath: `inset(0 0 ${100 - wipe}% 0)`, transform: `translate(${shake}px, ${shake * 0.4}px)` }}>
      <AbsoluteFill style={{ background: a.bg }} />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${a.accent}1c 1px, transparent 1px), linear-gradient(90deg, ${a.accent}1c 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
        }}
      />
      <AbsoluteFill style={{ background: `radial-gradient(60% 40% at 50% 70%, ${a.steel}55, transparent 70%)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: `${wipe}%`, height: 4, background: a.accent, boxShadow: `0 0 30px ${a.accent}`, opacity: wipe < 100 ? 1 : 0 }} />

      {cast ? (
        <Stage world="atlas" cam={{ pos: [0, 0.5 - pull * 0.34, 3.66 + pull * 1.5], target: [0, 0.5 - pull * 0.34, 0] }}>
          <Character
            gltf={cast.atlas!}
            clip={frame < strike - 30 ? "idle" : "action"}
            clipFrom={strike - 30}
            loop={false}
            rotationY={0.1}
            position={[0, -pull * 0.42, 0]}
          />
        </Stage>
      ) : null}

      <div style={{ opacity: studioIn, transform: `translateY(${(1 - studioIn) * 120}px) scale(${0.9 + 0.1 * studioIn})`, transformOrigin: "50% 0%" }}>
        <Studio world={world} build={build} switchAt={switchAt} stamp={stamp} />
      </div>
      {ring > 0 && ring < 1 ? (
        <div
          style={{
            position: "absolute",
            left: 540 - 400,
            top: STUDIO.y + 330 - 400,
            width: 800,
            height: 800,
            borderRadius: 999,
            border: `6px solid ${a.accent}`,
            transform: `scale(${0.2 + ring})`,
            opacity: 1 - ring,
          }}
        />
      ) : null}

      <Rivet x={rx} y={ry} scan={scan} scanTo={[scanX, STUDIO.y + 380, 200]} scale={1.1} />

      <div style={{ opacity: plateOut }}>
        <NamePlate at={14} name={a.name} sub={`${a.place}  ·  ${a.tag}`} color={a.accent} ink={a.text} />
      </div>
      <Chip at={L(16.3)} label="STUDIO · CHARACTER DIRECTOR" color={a.accent} bg="rgba(31,39,51,0.9)" y={962} />
      <Palette at={PALETTE_AT} />
    </AbsoluteFill>
  );
};
