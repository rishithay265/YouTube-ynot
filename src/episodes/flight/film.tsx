import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, getStaticFiles } from 'remotion';
import { A350, PlaneDefs, PlaneState } from './plane';

// Taxi · Takeoff · Landing: an Airbus A350-900 in Air India-style livery, at golden hour. 1920×1080, 30 fps.
// Motion is physics-led: constant-acceleration takeoff roll, rotation about the main gear, liftoff at ~8° pitch,
// gear retraction, a 3° approach, flare, main-gear touchdown with tyre smoke, de-rotation, spoilers, reverse thrust.
// Sound: real recordings from Freesound (public/flight/*.wav, credited), cued per scene when present.

const FPS = 30, W = 1920, H = 1080, G = 790;
export const FLIGHT_LEN = Math.round(38.5 * FPS);
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const DEG = Math.PI / 180;

type Cam = { x: number; y: number; k: number; vx: number };
type Air = { x: number; alt: number; pitch: number; s: PlaneState; v: number };
type Shot = { cam: Cam; air: Air; label: string; puffs?: { x: number; t: number }[]; haze?: number; dusk?: number };

// ---------- the four shots ----------
const BEACON = (t: number) => Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * 0.9)), 8);
const STROBE = (t: number) => { const p = (t * 1.1) % 1; return p < 0.05 || (p > 0.12 && p < 0.16) ? 1 : 0; };

function taxi(t: number): Shot {
  const v = 8, x = v * t;
  const s: PlaneState = { gear: 1, flaps: 0.35, spoiler: 0, reverser: 0, beacon: BEACON(t), strobe: 0, landingLights: 0.5, compress: 0.5 + 0.25 * Math.sin(t * 7.3) * Math.sin(t * 2.1) };
  return { cam: { x: 0.86 * x + 4, y: 0, k: 16, vx: 0.86 * v }, air: { x, alt: 0, pitch: 0.12 * Math.sin(t * 7.3) * Math.sin(t * 2.1), s, v }, label: 'TAXI', haze: 0.15 };
}

function takeoff(t: number): Shot {
  const A = 3.6, T0 = 2.0, TR = 7.4, RATE = 3.6, TL = 9.6;
  const tt = Math.max(0, t - T0), v = A * tt, x = 0.5 * A * tt * tt;
  const pitch = Math.min(12, Math.max(0, (t - TR) * RATE));
  const alt = t < TL ? 0 : 1.7 * Math.pow(t - TL, 2) + 0.8 * (t - TL);
  const gear = 1 - smooth((t - (TL + 1.4)) / 1.8);
  const k = lerp(16, 11, smooth((t - 8) / 4));
  const shake = Math.min(1, v / 26) * (t < TL ? 1 : Math.max(0, 1 - (t - TL)));
  const s: PlaneState = { gear, flaps: 0.35, spoiler: 0, reverser: 0, beacon: BEACON(t), strobe: STROBE(t), landingLights: 1, compress: t < TL ? 0.5 - 0.4 * clamp((t - TR) / (TL - TR)) : 0 };
  return {
    cam: { x: x - 2 - 0.1 * v + Math.sin(t * 37) * 0.06 * shake, y: alt * 0.55 + Math.sin(t * 41) * 0.03 * shake, k, vx: v },
    air: { x, alt, pitch, s, v }, label: 'TAKEOFF', haze: 0.25 + 0.6 * clamp(t / 2.5),
  };
}

function landing(t: number): Shot {
  const TD = 6.0, V0 = 30;
  const v = t < TD ? V0 : Math.max(6, V0 - 3.0 * (t - TD));
  const x = t < TD ? V0 * t : V0 * TD + (V0 * (t - TD) - 1.5 * Math.pow(t - TD, 2) * (v > 6 ? 1 : 1));
  let alt: number;
  const F0 = 4.6, slope = 3.2;
  if (t < F0) alt = slope * (TD - t);
  else if (t < TD) { // Hermite flare: alt(F0)=slope*(TD-F0), alt'(F0)=-slope → alt(TD)=0, alt'(TD)=-0.45
    const h = TD - F0, u = (t - F0) / h, a0 = slope * h, m0 = -slope * h, m1 = -0.45 * h;
    alt = (2 * u ** 3 - 3 * u ** 2 + 1) * a0 + (u ** 3 - 2 * u ** 2 + u) * m0 + (u ** 3 - u ** 2) * m1;
  } else alt = 0;
  const pitch = t < F0 ? 2.5 : t < TD ? lerp(2.5, 6, smooth((t - F0) / (TD - F0))) : t < 6.9 ? 6 : lerp(6, 0, smooth((t - 6.9) / 1.2));
  const rev = smooth((t - 6.6) / 0.6) * (1 - smooth((t - 11) / 0.6));
  const s: PlaneState = { gear: 1, flaps: 1, spoiler: smooth((t - 6.15) / 0.35), reverser: rev, beacon: BEACON(t), strobe: STROBE(t), landingLights: 1, compress: t < TD ? 0 : 0.6 + 0.3 * Math.exp(-(t - TD) * 4) * Math.sin((t - TD) * 18) };
  return {
    cam: { x: x - 1 + 0.08 * v, y: alt * 0.5, k: 14, vx: v }, air: { x, alt, pitch, s, v }, label: 'LANDING',
    puffs: [0, 0.07, 0.15, 0.24, 0.34].map((d) => ({ x: V0 * TD + V0 * d - 1.5, t: TD + d })), haze: rev * 0.9, dusk: 1,
  };
}

// ---------- scenery ----------
const SkyDusk: React.FC<{ hz: number; dusk: number }> = ({ hz, dusk }) => (
  <g>
    <defs>
      <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={dusk ? '#1B2442' : '#2B3A63'} />
        <stop offset="0.45" stopColor={dusk ? '#7A4E6A' : '#8C6A7C'} />
        <stop offset="0.78" stopColor="#E98F5A" />
        <stop offset="1" stopColor="#FFCB8E" />
      </linearGradient>
      <radialGradient id="sunG"><stop offset="0" stopColor="#FFF4D2" /><stop offset="0.25" stopColor="#FFD27A" stopOpacity="0.9" /><stop offset="1" stopColor="#FF9A4A" stopOpacity="0" /></radialGradient>
    </defs>
    <rect width={W} height={hz + 40} fill="url(#skyG)" />
    <circle cx={W * 0.78} cy={hz - 40} r={320} fill="url(#sunG)" opacity={0.85} />
    <circle cx={W * 0.78} cy={hz - 40} r={34} fill="#FFF1C6" />
  </g>
);

const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Far skyline: terminal, control tower, parked aircraft, city. Repeats every 900 m (×parallax).
const Skyline: React.FC<{ camX: number; k: number; hz: number }> = ({ camX, k, hz }) => {
  const p = 0.12, span = 900 * k * p, off = -((camX * k * p) % span);
  const tile = (ox: number, key: number) => (
    <g key={key} transform={`translate(${ox} ${hz})`}>
      {Array.from({ length: 26 }, (_, i) => { const w = 40 + rnd(i) * 90, h = 30 + rnd(i + 50) * 140, x = i * (span / 26); return <rect key={i} x={x} y={-h} width={w} height={h} fill="#3A2D3E" opacity={0.55} />; })}
      {/* terminal */}
      <path d={`M ${span * 0.2},0 L ${span * 0.2},-60 Q ${span * 0.35},-110 ${span * 0.5},-60 L ${span * 0.5},0 Z`} fill="#2C2333" />
      {Array.from({ length: 40 }, (_, i) => <rect key={i} x={span * 0.21 + i * (span * 0.29 / 40)} y={-34} width={span * 0.004} height={8} fill="#FFD38A" opacity={0.75} />)}
      {/* control tower */}
      <path d={`M ${span * 0.62},0 L ${span * 0.625},-170 L ${span * 0.615},-180 L ${span * 0.655},-180 L ${span * 0.645},-170 L ${span * 0.65},0 Z`} fill="#241C2B" />
      <rect x={span * 0.612} y={-196} width={span * 0.046} height={16} fill="#3E3348" />
      <rect x={span * 0.615} y={-192} width={span * 0.04} height={8} fill="#9FD6FF" opacity={0.6} />
      {/* parked aircraft tails */}
      {[0.72, 0.8, 0.88].map((u, i) => <path key={i} d={`M ${span * u},0 L ${span * u + 30},-62 L ${span * u + 46},-62 L ${span * u + 40},0 Z`} fill="#2A2232" />)}
    </g>
  );
  return <g>{[-1, 0, 1, 2].map((n) => tile(off + n * span, n))}</g>;
};

const Ground: React.FC<{ cam: Cam; gy: number; taxiway: boolean; t: number }> = ({ cam, gy, taxiway, t }) => {
  const sx = (x: number, p = 1) => W / 2 + (x - cam.x) * cam.k * p;
  const blur = (p: number) => Math.min(260, cam.vx * cam.k * p / FPS * 0.9);
  const lights = (step: number, p: number, y: number, col: string, r: number) => {
    const first = Math.floor((cam.x - (W / 2) / (cam.k * p)) / step) - 1, n = Math.ceil(W / (cam.k * p * step)) + 3;
    return Array.from({ length: n }, (_, i) => {
      const x = (first + i) * step, X = sx(x, p), b = blur(p);
      return (
        <g key={i}>
          <rect x={X - 1.5} y={y - 4} width={3} height={8} fill="#2A2A2A" />
          {b > 6 ? <rect x={X - b} y={y - 10 - r / 2} width={b} height={r} rx={r / 2} fill={col} opacity={0.85} /> : <circle cx={X} cy={y - 10} r={r} fill={col} />}
          <circle cx={X} cy={y - 10} r={r * 5} fill={col} opacity={0.18} />
        </g>
      );
    });
  };
  const marks = (step: number, p: number, y: number) => {
    const first = Math.floor((cam.x - (W / 2) / (cam.k * p)) / step) - 1, n = Math.ceil(W / (cam.k * p * step)) + 3;
    return Array.from({ length: n }, (_, i) => { const X = sx((first + i) * step, p); return <rect key={i} x={X} y={y} width={Math.max(4, blur(p) * 0.6 + 6) * 1.6} height={2.5} fill="#EDEDED" opacity={0.55} />; });
  };
  return (
    <g>
      {/* far grass and the far edge of the runway */}
      <rect x={0} y={gy - 70} width={W} height={50} fill="#5C6B3A" />
      <rect x={0} y={gy - 24} width={W} height={56} fill="#3B3D42" />
      <rect x={0} y={gy - 24} width={W} height={3} fill="#55575C" />
      {!taxiway && marks(30, 0.97, gy - 4)}
      {taxiway && <rect x={0} y={gy - 2} width={W} height={2} fill="#E3B43C" opacity={0.8} />}
      {/* near grass */}
      <rect x={0} y={gy + 32} width={W} height={H - gy} fill="#4E5C2E" />
      <defs><linearGradient id="grassG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5F6E38" /><stop offset="1" stopColor="#2F3A1C" /></linearGradient></defs>
      <rect x={0} y={gy + 32} width={W} height={H - gy} fill="url(#grassG)" />
      {lights(taxiway ? 15 : 30, 1.06, gy + 40, taxiway ? '#4F8CFF' : '#FFF1C2', 4)}
      {lights(taxiway ? 15 : 30, 0.9, gy - 26, taxiway ? '#4F8CFF' : '#FFF1C2', 3)}
      {/* taxiway sign */}
      {taxiway && [140, 420].map((xs) => { const X = sx(xs, 1.1); return <g key={xs}><rect x={X} y={gy + 52} width={90} height={44} fill="#141414" /><rect x={X + 4} y={gy + 56} width={40} height={36} fill="#F2C84B" /><text x={X + 24} y={gy + 83} textAnchor="middle" fontFamily="Arial Black, Arial" fontWeight={900} fontSize={26} fill="#141414">A</text><text x={X + 67} y={gy + 83} textAnchor="middle" fontFamily="Arial Black, Arial" fontWeight={900} fontSize={26} fill="#F2C84B">27</text></g>; })}
      {/* foreground grass tufts (parallax 1.4) */}
      {Array.from({ length: 30 }, (_, i) => { const step = 22, p = 1.4, first = Math.floor((cam.x - W / 2 / (cam.k * p)) / step); const x = (first + i) * step + rnd(first + i) * 10, X = sx(x, p); return <path key={i} d={`M ${X},${H} q 8,-40 ${14 + rnd(i) * 10},-${30 + rnd(first + i) * 30} q -4,30 6,${30 + rnd(first + i) * 30} Z`} fill="#26301A" opacity={0.85} />; })}
      {/* heat haze shimmer over the runway */}
      <rect x={0} y={gy - 30} width={W} height={20} fill="#FFFFFF" opacity={0.03 + 0.02 * Math.sin(t * 9)} />
    </g>
  );
};

const Clouds: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <defs>
      <linearGradient id="hiSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1C3D7A" /><stop offset="0.6" stopColor="#5C88C4" /><stop offset="1" stopColor="#F4C58E" /></linearGradient>
      <radialGradient id="cl"><stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" /><stop offset="0.6" stopColor="#FCE9D6" stopOpacity="0.7" /><stop offset="1" stopColor="#F2D2B6" stopOpacity="0" /></radialGradient>
    </defs>
    <rect width={W} height={H} fill="url(#hiSky)" />
    <circle cx={W * 0.82} cy={H * 0.7} r={60} fill="#FFF3D0" />
    {[{ y: 900, sp: 520, n: 9, r: 220, o: 1 }, { y: 760, sp: 300, n: 8, r: 150, o: 0.8 }, { y: 300, sp: 900, n: 5, r: 120, o: 0.5 }].map((L, li) =>
      Array.from({ length: L.n + 2 }, (_, i) => {
        const span = W + 600, x = ((i * span / L.n - t * L.sp) % span + span) % span - 300;
        return <ellipse key={`${li}-${i}`} cx={x} cy={L.y + rnd(i + li * 9) * 60} rx={L.r * (1 + rnd(i) * 0.8)} ry={L.r * 0.38} fill="url(#cl)" opacity={L.o} />;
      }))}
  </g>
);

const PlaneOnScreen: React.FC<{ air: Air; cam: Cam; haze: number; t: number }> = ({ air, cam, haze, t }) => {
  const px = W / 2 + (air.x - cam.x) * cam.k, py = G + (cam.y - air.alt) * cam.k, sc = cam.k / 10;
  return (
    <g transform={`translate(${px} ${py}) scale(${sc}) rotate(${-air.pitch})`}>
      {/* engine exhaust haze */}
      {haze > 0.01 && Array.from({ length: 6 }, (_, i) => (
        <ellipse key={i} cx={72 - i * 26 - (t * 60) % 26} cy={-31 + Math.sin(t * 13 + i) * 1.5} rx={14 + i * 5} ry={6 + i * 2} fill="#D8D3CC" opacity={haze * 0.10 * (1 - i / 6)} />
      ))}
      <A350 s={air.s} />
    </g>
  );
};

const Smoke: React.FC<{ puffs: { x: number; t: number }[]; cam: Cam; gy: number; t: number }> = ({ puffs, cam, gy, t }) => (
  <g>
    {puffs.map((p, i) => {
      const age = t - p.t; if (age < 0 || age > 3.2) return null;
      const X = W / 2 + (p.x - cam.x) * cam.k - age * 18, r = (34 + age * 150) * cam.k / 16, o = 0.7 * Math.exp(-age * 0.9);
      return <g key={i}><circle cx={X} cy={gy - r * 0.45} r={r} fill="#E9E5DF" opacity={o} /><circle cx={X - r * 0.6} cy={gy - r * 0.3} r={r * 0.7} fill="#D9D4CD" opacity={o * 0.8} /></g>;
    })}
  </g>
);

const Label: React.FC<{ text: string; o: number }> = ({ text, o }) => (
  <g opacity={o}>
    <rect x={70} y={70} width={8} height={56} fill="#C8102E" />
    <text x={96} y={112} fontFamily="'Helvetica Neue', Arial, sans-serif" fontWeight={800} fontSize={48} letterSpacing={8} fill="#FFFFFF" style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.6))' }}>{text}</text>
  </g>
);

const GroundShot: React.FC<{ shot: Shot; t: number; taxiway: boolean }> = ({ shot, t, taxiway }) => {
  const { cam, air } = shot;
  const gy = G + cam.y * cam.k, hz = gy - 70;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <PlaneDefs />
      <SkyDusk hz={hz} dusk={shot.dusk ?? 0} />
      <Skyline camX={cam.x} k={cam.k} hz={hz} />
      <Ground cam={cam} gy={gy} taxiway={taxiway} t={t} />
      {shot.puffs && <Smoke puffs={shot.puffs} cam={cam} gy={gy} t={t} />}
      <PlaneOnScreen air={air} cam={cam} haze={shot.haze ?? 0} t={t} />
    </svg>
  );
};

// ---------- timeline ----------
const T_TAXI = 9.5, T_TO = 12, T_CR = 3, T_LD = 14;
const S1 = 0, S2 = S1 + T_TAXI, S3 = S2 + T_TO, S4 = S3 + T_CR;

const sfx = (name: string) => getStaticFiles().some((f) => f.name === `flight/${name}.wav`);

export const FlightFilm: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const fadeIn = smooth(t / 0.8), fadeOut = 1 - smooth((t - (FLIGHT_LEN / FPS - 1.2)) / 1.2);
  let body: React.ReactNode, label = '', lo = 0;
  if (t < S2) { const lt = t - S1; body = <GroundShot shot={taxi(lt)} t={lt} taxiway />; label = 'TAXI'; lo = smooth((lt - 0.6) / 0.6) * (1 - smooth((lt - 7) / 0.8)); }
  else if (t < S3) { const lt = t - S2; body = <GroundShot shot={takeoff(lt)} t={lt} taxiway={false} />; label = 'TAKEOFF'; lo = smooth((lt - 0.4) / 0.6) * (1 - smooth((lt - 6) / 0.8)); }
  else if (t < S4) {
    const lt = t - S3, air: Air = { x: 0, alt: 0, pitch: 2, v: 0, s: { gear: 0, flaps: 0, spoiler: 0, reverser: 0, beacon: BEACON(lt), strobe: STROBE(lt), landingLights: 0, compress: 0 } };
    body = (
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <PlaneDefs />
        <Clouds t={lt} />
        <g transform={`translate(${W * 0.47} ${H * 0.46 + Math.sin(lt * 1.3) * 6}) scale(0.55) rotate(-2)`}><A350 s={air.s} /></g>
      </svg>
    );
    label = 'CRUISE'; lo = smooth((lt - 0.3) / 0.5) * (1 - smooth((lt - 2.2) / 0.5));
  } else { const lt = t - S4; body = <GroundShot shot={landing(lt)} t={lt} taxiway={false} />; label = 'LANDING'; lo = smooth((lt - 0.4) / 0.6) * (1 - smooth((lt - 5) / 0.8)); }
  // dip to black at each cut
  const cuts = [S2, S3, S4];
  const dip = Math.max(...cuts.map((c) => 1 - clamp(Math.abs(t - c) / 0.25)));
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {body}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0 }}><Label text={label} o={lo} /></svg>
      <AbsoluteFill style={{ background: '#000', opacity: Math.max(1 - fadeIn * fadeOut, dip * 0.9) }} />
      {sfx('taxi') && <Sequence from={0} durationInFrames={Math.round(T_TAXI * FPS) + 8}><Audio src={staticFile('flight/taxi.wav')} /></Sequence>}
      {sfx('takeoff') && <Sequence from={Math.round(S2 * FPS)} durationInFrames={Math.round((T_TO + T_CR) * FPS)}><Audio src={staticFile('flight/takeoff.wav')} /></Sequence>}
      {sfx('landing') && <Sequence from={Math.round(S4 * FPS)} durationInFrames={Math.round(T_LD * FPS)}><Audio src={staticFile('flight/landing.wav')} /></Sequence>}
    </AbsoluteFill>
  );
};
