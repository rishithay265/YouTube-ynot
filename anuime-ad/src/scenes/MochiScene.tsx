/** 9-15s: Mochi, half-redacted, remembers the components back into place with the Remembering Book. */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Book, Chip, NamePlate, Pearl } from "../components/Fx";
import { Button, Card, Input, Loader, Nav } from "../components/Kit";
import { Static } from "../components/Static";
import { Character, useCast } from "../three/Character";
import { Stage } from "../three/Stage";
import { brand, f, scenes, springs, worlds } from "../theme/tokens";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const m = worlds.mochi;
const L = (s: number) => f(s) - scenes.mochi[0];
const BOOK: [number, number] = [330, 760];

/** A component slot: a static-filled ghost until its pearl lands, then the real component springs in. */
const Slot: React.FC<{ at: number; x: number; y: number; w: number; h: number; children: React.ReactNode; tilt?: number }> = ({
  at,
  x,
  y,
  w,
  h,
  children,
  tilt = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: springs.pop });
  const ghost = Math.min(interpolate(frame - at, [-4, 6], [1, 0], clamp), interpolate(frame, [L(10.55), L(10.75)], [0, 1], clamp));
  const ring = interpolate(frame - at, [0, 24], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h }}>
      {ghost > 0 ? (
        <div style={{ position: "absolute", inset: 0, borderRadius: 26, border: `3px dashed ${m.muted}88`, overflow: "hidden", opacity: ghost }}>
          <Static opacity={0.35} tear={0.3} tint={[0.85, 0.75, 0.82]} w={60} h={30} seed={at} />
        </div>
      ) : null}
      {frame >= at ? (
        <>
          <div
            style={{
              position: "absolute",
              left: w / 2 - 120,
              top: h / 2 - 120,
              width: 240,
              height: 240,
              borderRadius: 999,
              border: `4px solid ${brand.pink}`,
              transform: `scale(${0.3 + ring * 1.6})`,
              opacity: 1 - ring,
            }}
          />
          <div style={{ transform: `scale(${0.4 + 0.6 * s}) rotate(${(1 - s) * 10 + tilt}deg)`, transformOrigin: "50% 50%", opacity: Math.min(1, s * 1.4) }}>
            {children}
          </div>
        </>
      ) : null}
    </div>
  );
};

export const MochiScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cast = useCast(["mochi"]);
  const iris = interpolate(frame, [0, 26], [0, 1500], { ...clamp, easing: (t) => t * t * (3 - 2 * t) });
  const plateOut = interpolate(frame, [L(10.4), L(10.6)], [1, 0], clamp);

  const slots = [
    { at: L(10.75), x: 280, y: 300, w: 520, h: 90, el: <Nav world="mochi" /> },
    { at: L(11.25), x: 20, y: 430, w: 430, h: 190, el: <Card world="mochi" width={420} />, tilt: -3 },
    { at: L(11.75), x: 690, y: 660, w: 300, h: 100, el: <Button world="mochi" label="Make a wish!" /> },
    { at: L(12.3), x: 840, y: 900, w: 110, h: 110, el: <Loader world="mochi" size={1.1} /> },
    { at: L(12.75), x: 30, y: 980, w: 390, h: 140, el: <Input world="mochi" width={380} />, tilt: 2 },
  ];
  const bookIn = spring({ frame: frame - L(9.6), fps, config: springs.soft });
  const glow = 0.6 + 0.4 * Math.sin(frame / 7);

  return (
    <AbsoluteFill style={{ clipPath: `circle(${iris}px at 540px 820px)` }}>
      <AbsoluteFill style={{ background: m.bg }} />
      <AbsoluteFill
        style={{
          background: `radial-gradient(40% 25% at 20% 30%, ${m.lavender}88, transparent 70%), radial-gradient(45% 30% at 85% 60%, ${m.blush}99, transparent 70%), radial-gradient(30% 20% at 50% 90%, ${m.gold}66, transparent 70%)`,
        }}
      />
      {/* floating dream dots for depth */}
      {Array.from({ length: 16 }).map((_, i) => {
        const x = (i * 211) % 1080;
        const y = ((i * 397) % 1500) + 250 - ((frame * (0.4 + (i % 4) * 0.2)) % 200);
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: 10 + (i % 3) * 6, height: 10 + (i % 3) * 6, borderRadius: 99, background: [m.blush, m.lavender, m.gold][i % 3], opacity: 0.5 }} />;
      })}

      {cast ? (
        <Stage world="mochi" cam={{ pos: [0, 0.5, 3.66], target: [0, 0.5, 0] }}>
          <Character gltf={cast.mochi!} clip={frame < L(12.2) ? "greeting" : "confirmation"} clipFrom={frame < L(12.2) ? L(9.3) : L(12.2)} loop={false} redact={0.82} />
        </Stage>
      ) : null}

      <div style={{ opacity: bookIn, transform: `translateY(${(1 - bookIn) * 60 + Math.sin(frame / 18) * 8}px)` }}>
        <Book glow={glow} size={230} style={{ left: BOOK[0] - 115, top: BOOK[1] - 70 }} />
      </div>

      {slots.map((s, i) => (
        <Pearl key={`p${i}`} from={[BOOK[0], BOOK[1] - 40]} to={[s.x + s.w / 2, s.y + s.h / 2]} start={s.at - 22} color={[brand.pink, m.lavender, m.gold][i % 3]} />
      ))}
      {slots.map((s, i) => (
        <Slot key={i} at={s.at} x={s.x} y={s.y} w={s.w} h={s.h} tilt={s.tilt}>
          {s.el}
        </Slot>
      ))}

      <div style={{ opacity: plateOut }}>
        <NamePlate at={16} name="Mochi" sub={`${m.place}  ·  ${m.tag}`} color={m.accent} ink={m.text} />
      </div>
      <Chip at={L(13.2)} label="NATIVE COMPONENTS · MOTION PRESETS" color={m.accentText} bg="rgba(255,250,244,0.92)" y={1150} />
    </AbsoluteFill>
  );
};
