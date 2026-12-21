/** Shared motion pieces: Hikari's slash, glitch bursts, name plates, feature chips, Mochi's book, Rivet. */
import { interpolate, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { brand, fonts, springs, worlds, W } from "../theme/tokens";
import { Static } from "./Static";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Hikari: one diagonal cut of light across the frame. `at` is the frame the blade lands. */
export const Slash: React.FC<{ at: number; from: [number, number]; to: [number, number] }> = ({ at, from, to }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at - 5, at + 1], [0, 1], clamp);
  const fade = interpolate(frame, [at + 2, at + 26], [1, 0], clamp);
  if (frame < at - 6 || fade <= 0) return null;
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const flash = interpolate(frame, [at, at + 2, at + 12], [0, 0.85, 0], clamp);
  return (
    <>
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <filter id="hikari" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>
        {[
          { w: 70, c: worlds.kira.accent, blur: true, o: 0.9 },
          { w: 34, c: brand.cyan, blur: true, o: 1 },
          { w: 9, c: "#ffffff", blur: false, o: 1 },
        ].map((s, i) => (
          <line
            key={i}
            x1={from[0]}
            y1={from[1]}
            x2={to[0]}
            y2={to[1]}
            stroke={s.c}
            strokeWidth={s.w * (0.4 + 0.6 * fade)}
            strokeLinecap="round"
            strokeDasharray={len}
            strokeDashoffset={len * (1 - p)}
            opacity={s.o * fade}
            filter={s.blur ? "url(#hikari)" : undefined}
          />
        ))}
      </svg>
      <div style={{ position: "absolute", inset: 0, background: "#ffffff", opacity: flash, mixBlendMode: "screen" }} />
    </>
  );
};

/** A short burst of torn static bands. Pair with `glitchShift` on the layer beneath. */
export const GlitchBurst: React.FC<{ at: number; len?: number; seed?: number }> = ({ at, len = 14, seed = 1 }) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0 || t > len) return null;
  const bands = 7;
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {Array.from({ length: bands }).map((_, i) => {
        const r = random(`g${seed}-${i}-${Math.floor(t / 2)}`);
        const y = random(`gy${seed}-${i}-${Math.floor(t / 2)}`) * 1920;
        const h = 20 + r * 140;
        const c = [brand.cyan, brand.pink, brand.violet, "#ffffff"][i % 4];
        return (
          <div key={i} style={{ position: "absolute", left: 0, right: 0, top: y, height: h, overflow: "hidden", mixBlendMode: "screen" }}>
            <div style={{ position: "absolute", inset: 0, background: c, opacity: 0.18 + r * 0.25 }} />
            <Static opacity={0.55} tear={0.9} seed={i + seed * 10} h={60} w={270} />
          </div>
        );
      })}
    </div>
  );
};

/** Horizontal jitter for a layer during a glitch window. */
export const glitchShift = (frame: number, at: number, len = 14, amt = 36) => {
  const t = frame - at;
  if (t < 0 || t > len) return 0;
  return (random(`shift-${at}-${Math.floor(t / 2)}`) - 0.5) * 2 * amt * (1 - t / len);
};

/** Character name plate: kinetic name in the display face, world + weapon in mono. */
export const NamePlate: React.FC<{ at: number; name: string; sub: string; color: string; ink: string; top?: number; plate?: string }> = ({
  at,
  name,
  sub,
  color,
  ink,
  top = 290,
  plate,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bar = spring({ frame: frame - at, fps, config: springs.snappy });
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
      {plate ? (
        <div
          style={{
            position: "absolute",
            top: -22,
            width: 860,
            height: 210,
            borderRadius: 28,
            background: plate,
            opacity: bar,
            transform: `scaleX(${0.8 + 0.2 * bar})`,
          }}
        />
      ) : null}
      <div style={{ display: "flex", gap: 2, position: "relative" }}>
        {name.split("").map((ch, i) => {
          const s = spring({ frame: frame - at - i * 1.4, fps, config: springs.pop });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                font: `700 74px ${fonts.display}`,
                letterSpacing: -1,
                color: ink,
                opacity: s,
                transform: `translateY(${(1 - s) * 40}px) rotate(${(1 - s) * 8}deg)`,
                whiteSpace: "pre",
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
      <div style={{ height: 4, width: 420 * bar, background: color, marginTop: 10, borderRadius: 2, position: "relative" }} />
      <div
        style={{
          marginTop: 16,
          position: "relative",
          font: `500 26px ${fonts.mono}`,
          letterSpacing: 5,
          color: ink,
          opacity: interpolate(frame - at, [8, 22], [0, 0.92], clamp),
        }}
      >
        {sub.toUpperCase()}
      </div>
    </div>
  );
};

/** Small product label, e.g. "THEMES". */
export const Chip: React.FC<{ at: number; label: string; color: string; bg: string; x?: number; y: number }> = ({
  at,
  label,
  color,
  bg,
  x,
  y,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: springs.snappy });
  return (
    <div
      style={{
        position: "absolute",
        top: y,
        left: x ?? 0,
        right: x === undefined ? 0 : undefined,
        display: "flex",
        justifyContent: "center",
        opacity: s,
        transform: `translateY(${(1 - s) * -20}px)`,
      }}
    >
      <div
        style={{
          font: `600 24px ${fonts.mono}`,
          letterSpacing: 4,
          color,
          background: bg,
          padding: "10px 20px",
          borderRadius: 999,
          border: `1px solid ${color}55`,
        }}
      >
        {label}
      </div>
    </div>
  );
};

/** Mochi's Remembering Book: a simple glowing open book, drawn in code. */
export const Book: React.FC<{ glow?: number; size?: number; style?: React.CSSProperties }> = ({ glow = 1, size = 220, style }) => {
  const frame = useCurrentFrame();
  const flip = (frame % 40) / 40;
  const w = size;
  const h = size * 0.62;
  return (
    <div style={{ position: "absolute", width: w, height: h, ...style }}>
      <div
        style={{
          position: "absolute",
          left: -w * 0.5,
          top: -h * 0.9,
          width: w * 2,
          height: h * 2.2,
          background: `radial-gradient(closest-side, ${worlds.mochi.gold}cc, ${brand.pink}55 45%, transparent 72%)`,
          opacity: 0.85 * glow,
        }}
      />
      <svg viewBox="0 0 200 124" width={w} height={h} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <path d="M100 26 C 70 8, 30 8, 6 18 L 6 112 C 30 102, 70 102, 100 120 Z" fill="#fffaf2" stroke={worlds.mochi.accent} strokeWidth="3" />
        <path d="M100 26 C 130 8, 170 8, 194 18 L 194 112 C 170 102, 130 102, 100 120 Z" fill="#fffaf2" stroke={worlds.mochi.accent} strokeWidth="3" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i} opacity={0.55}>
            <path d={`M20 ${40 + i * 16} Q 55 ${34 + i * 16} 88 ${44 + i * 16}`} stroke={worlds.mochi.lavender} strokeWidth="3" fill="none" />
            <path d={`M112 ${44 + i * 16} Q 145 ${34 + i * 16} 180 ${40 + i * 16}`} stroke={worlds.mochi.lavender} strokeWidth="3" fill="none" />
          </g>
        ))}
        <path
          d={`M100 26 C ${100 + 60 * Math.cos(flip * Math.PI)} 6, ${100 + 90 * Math.cos(flip * Math.PI)} 10, ${100 + 94 * Math.cos(flip * Math.PI)} 18 L ${100 + 94 * Math.cos(flip * Math.PI)} 112 C ${100 + 70 * Math.cos(flip * Math.PI)} 102, 100 108, 100 120 Z`}
          fill="#ffffff"
          opacity={0.8}
          stroke={worlds.mochi.blush}
          strokeWidth="2"
        />
        <line x1="100" y1="26" x2="100" y2="120" stroke={worlds.mochi.accent} strokeWidth="4" />
      </svg>
    </div>
  );
};

/** A pearl of memory flying from the book to a component (quadratic arc). */
export const Pearl: React.FC<{ from: [number, number]; to: [number, number]; start: number; dur?: number; color?: string }> = ({
  from,
  to,
  start,
  dur = 22,
  color = brand.pink,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [start, start + dur], [0, 1], clamp);
  if (frame < start || frame > start + dur + 2) return null;
  const e = 1 - Math.pow(1 - p, 3);
  const cx = (from[0] + to[0]) / 2 + (to[0] > from[0] ? -120 : 120);
  const cy = Math.min(from[1], to[1]) - 160;
  const x = (1 - e) * (1 - e) * from[0] + 2 * (1 - e) * e * cx + e * e * to[0];
  const y = (1 - e) * (1 - e) * from[1] + 2 * (1 - e) * e * cy + e * e * to[1];
  return (
    <div
      style={{
        position: "absolute",
        left: x - 14,
        top: y - 14,
        width: 28,
        height: 28,
        borderRadius: 99,
        background: `radial-gradient(circle at 35% 35%, #ffffff, ${color} 60%)`,
        boxShadow: `0 0 26px ${color}, 0 0 60px ${color}88`,
      }}
    />
  );
};

/** Rivet: Atlas's palm-sized repair drone, drawn in code. */
export const Rivet: React.FC<{ x: number; y: number; scan?: number; scanTo?: [number, number, number]; scale?: number }> = ({
  x,
  y,
  scan = 0,
  scanTo,
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame / 9) * 6;
  const a = worlds.atlas;
  return (
    <>
      {scan > 0 && scanTo ? (
        <svg width={W} height={1920} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          <defs>
            <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={a.accent} stopOpacity="0.75" />
              <stop offset="1" stopColor={a.accent} stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <polygon
            points={`${x},${y + bob + 18} ${scanTo[0] - scanTo[2] / 2},${scanTo[1]} ${scanTo[0] + scanTo[2] / 2},${scanTo[1]}`}
            fill="url(#beam)"
            opacity={scan}
          />
          <line
            x1={scanTo[0] - scanTo[2] / 2}
            x2={scanTo[0] + scanTo[2] / 2}
            y1={scanTo[1]}
            y2={scanTo[1]}
            stroke={a.accent}
            strokeWidth={4}
            opacity={scan}
          />
        </svg>
      ) : null}
      <svg
        viewBox="-60 -40 120 80"
        width={120 * scale}
        height={80 * scale}
        style={{ position: "absolute", left: x - 60 * scale, top: y - 40 * scale + bob, overflow: "visible" }}
      >
        <ellipse cx="-34" cy="-22" rx={22 + Math.sin(frame) * 3} ry="4" fill={a.muted} opacity="0.55" />
        <ellipse cx="34" cy="-22" rx={22 + Math.cos(frame) * 3} ry="4" fill={a.muted} opacity="0.55" />
        <line x1="-34" y1="-20" x2="-20" y2="-8" stroke={a.muted} strokeWidth="4" />
        <line x1="34" y1="-20" x2="20" y2="-8" stroke={a.muted} strokeWidth="4" />
        <rect x="-30" y="-14" width="60" height="34" rx="12" fill={a.surface} stroke={a.accent} strokeWidth="3" />
        <circle cx="0" cy="3" r="9" fill={a.bg} stroke={a.accent} strokeWidth="3" />
        <circle cx="0" cy="3" r="4" fill={a.accent} />
        <rect x="-22" y="20" width="44" height="5" rx="2" fill={a.steel} />
      </svg>
    </>
  );
};
