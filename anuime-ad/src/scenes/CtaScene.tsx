/** 26-30s: the team together, the logo lockup on navy, anuime.com. */
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Character, useCast } from "../three/Character";
import { Stage } from "../three/Stage";
import { brand, f, fonts, scenes, springs } from "../theme/tokens";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const L = (s: number) => f(s) - scenes.cta[0];

export const CtaScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cast = useCast(["kira", "mochi", "atlas"]);
  const logo = spring({ frame: frame - L(26.15), fps, config: springs.heavy });
  const url = spring({ frame: frame - L(26.6), fps, config: springs.snappy });
  const pop = (d: number) => spring({ frame: frame - L(26.35) - d, fps, config: springs.pop });
  const hit = L(29.5);
  const pulse = interpolate(frame - hit, [0, 30], [0, 1], clamp);
  const breathe = 1 + Math.sin(frame / 30) * 0.006;

  return (
    <AbsoluteFill style={{ background: brand.navy }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(55% 30% at 50% 22%, ${brand.cyan}2e, transparent 70%), radial-gradient(60% 35% at 50% 70%, ${brand.violet}38, transparent 70%), radial-gradient(40% 25% at 85% 85%, ${brand.pink}22, transparent 70%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${brand.blue}10 1px, transparent 1px), linear-gradient(90deg, ${brand.blue}10 1px, transparent 1px)`,
          backgroundSize: "64px 64px",
          maskImage: "radial-gradient(ellipse at 50% 60%, black 30%, transparent 75%)",
        }}
      />

      {cast ? (
        <Stage world="brand" cam={{ pos: [0, 0.586, 6.18], target: [0, 0.586, 0] }}>
          <Character gltf={cast.kira!} clip="confirmation" clipFrom={L(26.4)} loop={false} position={[-0.6, 0, 0]} rotationY={0.25} scale={pop(0)} />
          <Character gltf={cast.mochi!} clip="greeting" clipFrom={L(26.5)} loop={false} position={[0, 0, -0.25]} scale={pop(6)} redact={0.55} />
          <Character gltf={cast.atlas!} clip="confirmation" clipFrom={L(26.6)} loop={false} position={[0.6, 0, 0]} rotationY={-0.25} scale={pop(12)} />
        </Stage>
      ) : null}

      {/* master logo lockup (public/logo size), resized only */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 300,
          display: "flex",
          justifyContent: "center",
          opacity: Math.min(1, logo * 1.3),
          transform: `translateY(${(1 - logo) * -50}px) scale(${(0.86 + 0.14 * logo) * breathe})`,
        }}
      >
        <Img src={staticFile("brand/dark_theme_logo.png")} style={{ width: 800 }} />
      </div>
      {pulse > 0 && pulse < 1 ? (
        <div
          style={{
            position: "absolute",
            left: 540 - 500,
            top: 420 - 500,
            width: 1000,
            height: 1000,
            borderRadius: 999,
            border: `5px solid ${brand.cyan}`,
            transform: `scale(${0.3 + pulse})`,
            opacity: (1 - pulse) * 0.8,
          }}
        />
      ) : null}

      <div style={{ position: "absolute", left: 0, right: 0, top: 630, display: "flex", justifyContent: "center", opacity: url, transform: `translateY(${(1 - url) * 24}px)` }}>
        <div
          style={{
            font: `600 44px ${fonts.ui}`,
            letterSpacing: 1,
            color: brand.white,
            padding: "14px 38px",
            borderRadius: 999,
            background: "rgba(34,211,238,0.12)",
            border: `2px solid ${brand.cyan}`,
            boxShadow: `0 0 40px ${brand.cyan}44`,
          }}
        >
          anuime.com
        </div>
      </div>
    </AbsoluteFill>
  );
};
