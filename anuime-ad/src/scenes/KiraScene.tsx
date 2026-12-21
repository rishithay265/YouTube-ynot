/** 3-9s: Kira stands in the static. One clean cut with Hikari, and the UI re-renders in her world. */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Chip, NamePlate, Slash } from "../components/Fx";
import { Button, Card, Input, Loader, Nav } from "../components/Kit";
import { Scanlines, Static } from "../components/Static";
import { Character, useCast } from "../three/Character";
import { Stage } from "../three/Stage";
import { brand, f, scenes, springs, worlds } from "../theme/tokens";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const k = worlds.kira;
const S0 = scenes.kira[0];
/** local frame for a global second */
const L = (s: number) => f(s) - S0;

/** The cut line, bottom-left to top-right. */
const A: [number, number] = [-80, 1420];
const B: [number, number] = [1160, 420];

export const KiraScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cast = useCast(["kira"]);
  const cut = L(3.7 + 2.32); // "cut."
  const after = frame - cut;

  // static halves slide apart along the cut's normal
  const nx = -(B[1] - A[1]);
  const ny = B[0] - A[0];
  const nl = Math.hypot(nx, ny);
  const open = interpolate(after, [0, 26], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
  const dx = (nx / nl) * 520 * open;
  const dy = (ny / nl) * 520 * open;
  const half = (side: 1 | -1) => {
    const poly =
      side === 1
        ? `polygon(${A[0]}px ${A[1]}px, ${B[0]}px ${B[1]}px, 1200px -200px, -200px -200px, -200px ${A[1]}px)`
        : `polygon(${A[0]}px ${A[1]}px, ${B[0]}px ${B[1]}px, 1200px ${B[1]}px, 1200px 2200px, -200px 2200px)`;
    return (
      <AbsoluteFill style={{ clipPath: poly, transform: `translate(${side * -dx}px, ${side * -dy}px)`, opacity: 1 - open * 0.9 }}>
        <Static opacity={1} tear={0.6} tint={[0.82, 0.8, 1]} seed={side === 1 ? 11 : 12} />
        <Scanlines opacity={0.2} />
      </AbsoluteFill>
    );
  };

  const world = interpolate(after, [-2, 16], [0, 1], clamp);
  const drift = (d: number) => interpolate(frame, [cut, cut + 190], [0, -60 * d], clamp);
  const piece = (delay: number) => spring({ frame: after - delay, fps, config: springs.snappy });
  const plateOut = interpolate(after, [-14, 0], [1, 0], clamp);
  const push = interpolate(frame, [0, 372], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ background: k.bg, overflow: "hidden" }}>
      {/* revealed world */}
      <AbsoluteFill style={{ opacity: world }}>
        <AbsoluteFill
          style={{
            background: `radial-gradient(70% 45% at 50% 55%, ${k.accent}55, transparent 70%), radial-gradient(40% 30% at 85% 20%, ${k.signal}33, transparent 70%)`,
          }}
        />
        <AbsoluteFill
          style={{
            backgroundImage: `linear-gradient(${k.accent}22 1px, transparent 1px), linear-gradient(90deg, ${k.accent}22 1px, transparent 1px)`,
            backgroundSize: "72px 72px",
            transform: `perspective(900px) rotateX(58deg) translateY(${520 + push * 60}px) scale(2.2)`,
            transformOrigin: "50% 100%",
            opacity: 0.6,
          }}
        />
        {/* the same native components, re-rendered as Kira's world: far layer */}
        <div style={{ position: "absolute", left: 30, top: 560 + drift(0.6), transform: `rotate(-5deg) scale(${0.8 * piece(4)})`, transformOrigin: "left top", opacity: piece(4) }}>
          <Card world="kira" width={460} />
        </div>
        <div style={{ position: "absolute", left: 640, top: 1010 + drift(0.5), transform: `scale(${0.85 * piece(12)})`, transformOrigin: "left top", opacity: piece(12) * 0.95 }}>
          <Loader world="kira" size={1} />
        </div>
        <div style={{ position: "absolute", left: 30, top: 1010 + drift(0.8), transform: `rotate(3deg) scale(${0.78 * piece(16)})`, transformOrigin: "left top", opacity: piece(16) }}>
          <Input world="kira" width={420} />
        </div>
      </AbsoluteFill>

      {/* the static, cut in two */}
      {after < 0 ? (
        <AbsoluteFill>
          <Static opacity={1} tear={0.6} tint={[0.82, 0.8, 1]} seed={11} />
          <Scanlines opacity={0.2} />
        </AbsoluteFill>
      ) : (
        <>
          {half(1)}
          {half(-1)}
        </>
      )}

      {/* Kira */}
      {cast ? (
        <Stage world="kira" cam={{ pos: [0.04 - push * 0.04, 0.5, 3.66 - push * 0.25], target: [0, 0.5, 0] }}>
          <Character gltf={cast.kira!} clip={frame < cut - 40 ? "idle" : "action"} clipFrom={cut - 40} loop={false} rotationY={-0.12} />
        </Stage>
      ) : null}

      {/* near layer pieces in front of her */}
      <AbsoluteFill style={{ opacity: world, pointerEvents: "none" }}>
        <div style={{ position: "absolute", left: 650, top: 690 + drift(1.4), transform: `rotate(-3deg) scale(${0.9 * piece(8)})`, transformOrigin: "left top", opacity: piece(8) }}>
          <Button world="kira" />
        </div>
      </AbsoluteFill>

      <Slash at={cut} from={A} to={B} />

      <div style={{ opacity: plateOut }}>
        <NamePlate at={10} name={k.name} sub={`${k.place}  \u00b7  ${k.tag}`} color={k.signal} ink={brand.white} plate="rgba(16,14,36,0.88)" />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 290, display: "flex", justifyContent: "center", opacity: piece(2), transform: `translateY(${(1 - piece(2)) * -30}px)` }}>
        <Nav world="kira" />
      </div>
      <Chip at={cut + 30} label="THEMES · ONE CUT, NEW WORLD" color={k.accentText} bg="rgba(16,14,36,0.85)" y={372} />
    </AbsoluteFill>
  );
};
