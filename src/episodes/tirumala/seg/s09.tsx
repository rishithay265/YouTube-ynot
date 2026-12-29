import React from 'react';
import * as THREE from 'three';
import type { Scene, SceneMeta } from '../shell';
import { Art, Bd, Box, C, Chip, Counter, FONT, Ground, H, Hd, Icon, OldSheet, Rv, Tag, Ui, Volume, W, YearRibbon, backOut, clamp, easeOut, lerp, seeded, shadow, smooth, type ArtId } from '../kit';
import { Glow, LampLight, Stage3D, camPath, clamp01, handheld, mix, ss, type Cam as Cam3 } from '../three/base';
import { COUNTING, COUNTING_STAGE, CountingFloor, DESK_STAGE, DeskTop, HALL_STAGE, HILLS_STAGE, HillsDawn, PILLARED_HALL, PillaredHall } from '../three/sets';
import { Flame, KeyBunch, Ledger, Marigold, ringDown } from '../three/props';

// Segment 09: paragraphs 59..68. The counting of the gifts (daylight, white cotton), one day in numbers, and then the quiet half of the
// film: the accounts are read out in the morning, and to whom. The seat is empty while the question is open (17); the Lord is there with
// the answer (28). He appears only in the paintings 28 and 22, moved by camera and light; no text ever lies on Him.

// ── paintings: camera, and light that sticks to places of the painting ───────────────────────────────────────────────
type P3 = [number, number, number];
const full: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: W, height: H };
/** camera on a painting: from a to b, k 0..1 (already eased by the caller) */
const cam2 = (a: P3, b: P3, k: number): P3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** where a point (0..1, 0..1) of the painting lies on the frame under camera c */
const onArt = (c: P3, x: number, y: number): [number, number] => {
  const z = Math.max(1, c[2]); return [clamp(W / 2 - c[0] * W * z, W - W * z, 0) + x * W * z, clamp(H / 2 - c[1] * H * z, H - H * z, 0) + y * H * z];
};
const flick = (t: number, s = 0) => 1 + 0.1 * Math.sin(t * 7.3 + s) + 0.07 * Math.sin(t * 12.7 + s * 2.1) + 0.05 * Math.sin(t * 3.1 + s * 0.7);
/** warm light added at a place of the painting */
const Lit: React.FC<{ c: P3; x: number; y: number; r: number; k: number; col?: string }> = ({ c, x, y, r, k, col = '255,186,88' }) => {
  if (k <= 0) return null; const [a, b] = onArt(c, x, y), R = r * W * c[2];
  return <div style={{ position: 'absolute', left: a - R, top: b - R, width: 2 * R, height: 2 * R, mixBlendMode: 'screen', background: `radial-gradient(circle, rgba(${col},${0.8 * k}) 0%, rgba(${col},${0.36 * k}) 26%, rgba(${col},${0.1 * k}) 55%, rgba(${col},0) 71%)` }} />;
};
/** the flame of a painted lamp, alive: a small bright tongue over the painted one, and its glow */
const FlameOn: React.FC<{ c: P3; x: number; y: number; s?: number; T: number; seed?: number; glow?: number }> = ({ c, x, y, s = 1, T, seed = 0, glow = 1 }) => {
  const [a, b] = onArt(c, x, y), z = c[2] * s, f = flick(T, seed), lean = 5 * Math.sin(T * 2.3 + seed) + 3 * Math.sin(T * 5.9 + seed);
  return <><Lit c={c} x={x} y={y} r={0.075 * s} k={0.5 * f * glow} />
    <svg width={80} height={120} viewBox="-40 -90 80 120" style={{ position: 'absolute', left: a - 40, top: b - 90, transform: `scale(${z}) rotate(${lean}deg)`, transformOrigin: '40px 100px', mixBlendMode: 'screen', filter: 'blur(1.6px)' }}>
      <path d={`M0 ${-26 - 9 * f} C 8 -14, 9 -2, 0 10 C -9 -2, -8 -14, 0 ${-26 - 9 * f} Z`} fill="rgba(255,214,120,0.7)" /><path d={`M0 ${-13 - 5 * f} C 4 -7, 4 0, 0 7 C -4 0, -4 -7, 0 ${-13 - 5 * f} Z`} fill="rgba(255,250,226,0.95)" />
    </svg></>;
};
/** light BEHIND a head: a ring that breathes and leaves the face itself untouched */
const Halo: React.FC<{ c: P3; x: number; y: number; r: number; k: number; T: number }> = ({ c, x, y, r, k, T }) => {
  const [a, b] = onArt(c, x, y), w = Math.sin(T * 1.05), R = r * W * c[2] * (1 + 0.04 * w), q = k * (0.84 + 0.16 * w);
  return <div style={{ position: 'absolute', left: a - R, top: b - R * 1.12, width: 2 * R, height: 2.24 * R, mixBlendMode: 'screen', background: `radial-gradient(closest-side, rgba(255,204,112,0) 30%, rgba(255,204,112,${0.5 * q}) 50%, rgba(255,180,80,${0.22 * q}) 68%, rgba(255,170,70,0) 100%)` }} />;
};
/** everything away from a place falls into the dark. rx, ry in parts of the painting */
const Dusk: React.FC<{ c: P3; x: number; y: number; rx: number; ry: number; k: number; col?: string }> = ({ c, x, y, rx, ry, k, col = '6,8,18' }) => {
  const [a, b] = onArt(c, x, y);
  return <div style={{ ...full, background: `radial-gradient(ellipse ${rx * W * c[2]}px ${ry * H * c[2]}px at ${a}px ${b}px, rgba(${col},0) 34%, rgba(${col},${0.55 * k}) 74%, rgba(${col},${0.88 * k}) 100%)` }} />;
};
/** fine gold motes that hang in lamp light round a point of the frame */
const Motes: React.FC<{ T: number; n?: number; k?: number; at?: [number, number]; reach?: number; seed?: number }> = ({ T, n = 26, k = 1, at = [W / 2, H / 2], reach = 1200, seed = 12 }) => {
  const g = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => ({ x: r(), y: r(), s: 5 + r() * r() * 13, ph: r() * 6.28, v: 0.6 + r() * 0.8, a: 0.35 + r() * 0.6 })); }, [n, seed]);
  return <div style={{ ...full, overflow: 'hidden', mixBlendMode: 'screen' }}>{g.map((q, i) => {
    const x = (((q.x + 0.004 * T * q.v + 0.01 * Math.sin(T * 0.5 + q.ph)) % 1.1) + 1.1) % 1.1 * W, y = ((((q.y - 0.009 * T * q.v) % 1.1) + 1.1) % 1.1) * H, near = clamp(1.15 - Math.hypot(x - at[0], y - at[1]) / reach), S = q.s * 1.9;
    return <div key={i} style={{ position: 'absolute', left: x, top: y, width: S, height: S, borderRadius: '50%', opacity: k * q.a * near * (0.6 + 0.4 * Math.sin(T * 1.6 * q.v + q.ph)), background: 'radial-gradient(circle, rgba(255,246,214,1) 0%, rgba(255,208,116,0.7) 20%, rgba(255,176,60,0.18) 48%, rgba(255,170,50,0) 70%)' }} />; })}</div>;
};
/** a few petals that fall slowly. off = circles [x, y, r] on the frame that they fade away from (faces, hands) */
const PETAL = [['#ffd9e2', '#e77a99'], ['#fffdf2', '#e9d9ae'], ['#ffd873', '#e08a1c']];
const Petals: React.FC<{ T: number; n?: number; k?: number; seed?: number; cols?: number[]; off?: [number, number, number][]; big?: boolean }> = ({ T, n = 12, k = 1, seed = 7, cols = [0, 1, 2], off = [], big = true }) => {
  const g = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, (_, i) => ({ x: r(), y: r(), z: big && i % 8 === 7 ? 2.3 : 0.9 + r() * 0.5, ph: r() * 6.28, s: 0.7 + r() * 0.6, c: PETAL[cols[Math.floor(r() * cols.length)]] })); }, [n, seed]); // eslint-disable-line
  return <div style={{ ...full, overflow: 'hidden' }}>{g.map((q, i) => {
    const y = (((q.y + T * 0.05 * q.z) % 1.2) - 0.1) * H, x = (((q.x + 0.035 * Math.sin(T * 0.6 * q.s + q.ph)) % 1) + 1) % 1 * W, s = 23 * q.z * q.s;
    const away = off.reduce((m, [a, b, R]) => Math.min(m, clamp((Math.hypot(x - a, y - b) - R) / 50)), 1), o = k * (q.z > 2 ? 0.5 : 0.92) * away; if (o <= 0.01) return null;
    return <div key={i} style={{ position: 'absolute', left: x, top: y, width: s * 1.45, height: s, opacity: o, borderRadius: '78% 22% 72% 28% / 62% 40% 60% 38%', background: `linear-gradient(120deg, ${q.c[0]}, ${q.c[1]})`, transform: `rotate(${T * 34 * q.s + q.ph * 57}deg) scaleY(${0.5 + 0.5 * Math.abs(Math.cos(T * 1.2 * q.s + q.ph))})`, filter: q.z > 2 ? 'blur(5px)' : 'drop-shadow(0 4px 4px rgba(30,10,0,0.35))' }} />; })}</div>;
};
const Vig: React.FC<{ k?: number }> = ({ k = 0.5 }) => <div style={{ ...full, background: `radial-gradient(ellipse at 50% 46%, rgba(6,6,12,0) 50%, rgba(6,6,12,${k}) 100%)` }} />;
/** window light that wanders over a pale room */
const Sun: React.FC<{ T: number; k?: number }> = ({ T, k = 0.3 }) => <div style={{ ...full, overflow: 'hidden', mixBlendMode: 'soft-light', opacity: k * 2 }}>{[0, 1, 2, 3].map((i) => <div key={i} style={{ position: 'absolute', left: -300 + i * 560 + 46 * Math.sin(T * 0.35) + T * 9 % 200, top: -200, width: 250, height: 1500, transform: 'rotate(24deg)', background: 'linear-gradient(90deg, rgba(255,214,130,0), rgba(255,226,160,1) 30%, rgba(255,226,160,1) 70%, rgba(255,214,130,0))', filter: 'blur(14px)' }} />)}</div>;

// ── words ────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** quiet words for the second half: no card, they only breathe in and out. x, y = top-left */
const Say: React.FC<{ p: number; out?: number; x: number; y: number; w?: number; s?: number; c?: string; font?: string; lh?: number; center?: boolean; children: React.ReactNode }> = ({ p, out = 0, x, y, w = 1000, s = 60, c = C.cream, font = FONT.body, lh = 1.5, center, children }) => {
  const o = smooth(clamp(p)) * (1 - smooth(clamp(out))); if (o <= 0) return null;
  return <div style={{ position: 'absolute', left: x, top: y + (1 - easeOut(p)) * 14, width: w, textAlign: center ? 'center' : 'left', fontFamily: font, fontWeight: font === FONT.head ? 400 : 700, fontSize: s, lineHeight: lh, color: c, opacity: o, textShadow: shadow }}>{children}</div>;
};
const GoldRule: React.FC<{ p: number; x: number; y: number; w?: number }> = ({ p, x, y, w = 150 }) => p <= 0 ? null : <div style={{ position: 'absolute', left: x, top: y, width: w * easeOut(p), height: 3, background: `linear-gradient(90deg, ${C.gold}, rgba(231,178,74,0.1))` }} />;
/** a hundi tied up in its white cloth, drawn. Origin = middle of its foot, 100 wide, about 150 high */
const Bundle: React.FC<{ x?: number; y?: number; s?: number; o?: number; r?: number }> = ({ x = 0, y = 0, s = 1, o = 1, r = 0 }) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o}>
  <path d="M-36 0 C-70 -24 -66 -78 -28 -100 L28 -100 C66 -78 70 -24 36 0 Z" fill="#efe2c4" stroke="#5a3c1c" strokeWidth={3} /><path d="M8 -2 C40 -20 44 -70 22 -98 L28 -100 C66 -78 70 -24 36 0 Z" fill="#c7ae7e" opacity={0.7} />
  <path d="M-8 -98 C-30 -40 -26 -20 -18 -2 M10 -98 C30 -50 26 -20 20 -2 M0 -96 V-4 M-28 -96 C-46 -60 -44 -30 -34 -6 M28 -96 C46 -60 44 -30 34 -6" stroke="#cbb68c" strokeWidth={3} fill="none" />
  <path d="M-28 -100 C-16 -110 -12 -114 -9 -122 C-14 -128 -20 -134 -25 -142 Q-16 -140 -12 -147 Q-5 -141 0 -148 Q6 -141 13 -146 Q17 -139 25 -141 C20 -133 14 -128 9 -122 C12 -114 16 -110 28 -100 Z" fill="#fbf4e2" stroke="#5a3c1c" strokeWidth={3} strokeLinejoin="round" />
  <path d="M-13 -113 Q0 -107 13 -113" stroke="#a4281c" strokeWidth={8} strokeLinecap="round" fill="none" />
</g>;

// ── p59 the counting ─────────────────────────────────────────────────────────────────────────────────────────────────
const TRICKLE = (() => { const r = seeded(59); return Array.from({ length: 190 }, (_, i) => ({ t0: -0.5 + i * 0.024 + r() * 0.03, x: (r() - 0.5) * 0.09, z: (r() - 0.5) * 0.09, dx: (r() - 0.5) * 0.3, dz: (r() - 0.5) * 0.3, a: r() * 6.28, w: 5 + r() * 9, m: Math.floor(r() * 3) })); })();
/** the last coins that run down on the heap; plain bright metal, so that they shine against the light room */
const Trickle: React.FC<{ t: number }> = ({ t }) => { const g = React.useMemo(() => new THREE.CylinderGeometry(0.019, 0.019, 0.0035, 20), []);
  return <group>{TRICKLE.map((c, i) => { const s = t - c.t0; if (s < 0 || s > 0.62) return null; const f = Math.min(s, 0.47), y = 1.27 - 0.4 * f - 4.0 * f * f, b = Math.max(0, s - 0.47) / 0.15;
    return <mesh key={i} geometry={g} position={[0.62 + c.x + c.dx * (f * 0.35 + b * 0.35), Math.max(0.2, y) + 0.05 * 4 * b * (1 - b) - 0.03 * b, 4.64 + c.z + c.dz * (f * 0.35 + b * 0.35)]} rotation={[c.a + s * c.w, c.a * 2, s * c.w * 0.7]}><meshStandardMaterial color={['#f2b93f', '#e4e6e6', '#d07c48'][c.m]} metalness={0.25} roughness={0.35} emissive={['#6b4406', '#55585a', '#50220c'][c.m]} emissiveIntensity={0.55} /></mesh>; })}</group>; };
const counting: Scene = ({ t, on }) => {
  const c: Cam3 = handheld(camPath([
    { t: -1.5, pos: [0.0, 0.42, 6.05], look: [0.62, 0.16, 4.4], fov: 36 }, { t: 4, pos: [0.95, 0.6, 6.15], look: [0.15, 0.1, 3.7], fov: 38 }, { t: 13, pos: [2.5, 1.55, 6.75], look: [-1.0, 0.0, 1.6], fov: 42 },
  ], t), t, 0.3);
  const n = clamp(on('day', 1.5)) * 14;
  return <>
    <Stage3D shadows {...COUNTING_STAGE} exposure={0.74} envIntensity={1.0} q={0.6} cam={c}>
      <CountingFloor t={t} fill={0.35 + 0.5 * ss(3, 12, t)} beams={0.55 + 0.45 * Math.sin(t * 0.5)} />
      <Trickle t={t} /><pointLight position={[0.9, 1.1, 5.5]} color="#ffe2ae" intensity={1.6 * (1 - ss(3.6, 5, t))} distance={3} decay={1.6} />
    </Stage3D>
    <div style={{ ...full, background: 'linear-gradient(90deg, rgba(24,13,6,0.82) 0%, rgba(24,13,6,0.62) 34%, rgba(24,13,6,0) 62%)', opacity: smooth(on('name', 0.7)) }} />
    {on('name') > 0 && <Box x={110} y={200}><Rv p={on('name', 0.6)}><Hd s={150} c={C.goldHi} style={{ textShadow: shadow, lineHeight: 1.25 }}>పరకామణి</Hd></Rv>
      <Rv p={on('name', 0.6, 0.5)}><Ui s={48} c={C.cream} w={700} style={{ textShadow: shadow }}>హుండీ కానుకల లెక్కింపు</Ui></Rv></Box>}
    {on('y2020') > 0 && <Box x={110} y={560}>
      <Chip p={on('y2020', 0.5)} s={44} c={C.goldHi}>2020 · దేవస్థానం చెప్పిన లెక్క</Chip>
      <svg width={760} height={150} viewBox="0 0 760 150" style={{ display: 'block', marginTop: 26, overflow: 'visible' }}>{Array.from({ length: 14 }, (_, i) => { const q = clamp(n - i); return q <= 0 ? null : <Bundle key={i} x={26 + i * 53} y={130 - 30 * (1 - easeOut(q))} s={0.62 * (0.7 + 0.3 * backOut(q))} o={i === 13 ? 0.62 * q : q} />; })}</svg>
      <Rv p={on('day', 0.5, 0.2)}><Hd s={76} style={{ textShadow: shadow, lineHeight: 1.3, marginTop: 8 }}>రోజుకు 13, 14 హుండీలు</Hd></Rv></Box>}
  </>;
};
const rows: Scene = ({ t, d, T, on }) => {
  const c = cam2([0.432, 0.36, 1.17], [0.5, 0.5, 1.0], smooth(t / (d + 0.3)));
  return <><Art id="16_counting_hall" from={c} vig={0.12} /><Sun T={T} k={0.32} />
    <Box x={110} y={330} w={760} style={{ opacity: clamp((d - 0.05 - t) / 0.3) }}><Rv p={on('n', 0.5)}><Hd s={128} c={C.maroon} style={{ lineHeight: 1.25, whiteSpace: 'nowrap' }}>దాదాపు 600</Hd></Rv><Rv p={on('n', 0.5, 0.25)}><Hd s={84} c={C.ink}>మంది</Hd></Rv><div style={{ marginTop: 26 }}><Chip p={on('shift', 0.45)} s={52}>వంతుల వారీగా</Chip></div></Box></>;
};

/** a dark, uneven roadside tree */
const Tree: React.FC<{ x: number; y: number; s: number; seed: number; T: number }> = ({ x, y, s, seed, T }) => {
  const g = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: 30 }, (_, i) => { const a = r() * 6.28, q = Math.sqrt(r()), l = Math.floor(i / 10); return { x: Math.cos(a) * q * (128 - l * 22) - l * 13, y: -232 + Math.sin(a) * q * (82 - l * 12) - l * 20, r: (46 - l * 11) * (0.7 + r() * 0.6), l }; }); }, [seed]);
  return <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-13 6 C-8 -60 -10 -90 -34 -170 L-18 -174 C-6 -130 0 -120 2 -110 C8 -140 20 -160 34 -178 L46 -168 C22 -130 12 -80 16 6 Z" fill="#3d2a1a" />
    <g transform={`rotate(${0.5 * Math.sin(T * 0.7 + seed)} 0 0)`} filter="url(#s9leaf)">{g.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={c.r} fill={['#1f3826', '#2f5233', '#567a3f'][c.l]} opacity={c.l === 2 ? 0.75 : 1} />)}</g></g>;
};
/** The new building from the street, in the same drawing as the lorry's ride that follows: its windows light up when the building is named, the date stands on the open sky. */
const newHall: Scene = ({ t, d, T, on }) => {
  const u = smooth((t + 0.3) / (d + 0.6)), z = lerp(1.0, 1.06, u), G = 850, bld = on('bld', 1.2, -0.1), X0 = 900, id = (n: string) => `url(#s9n${n})`;
  return <>
    <div style={{ ...full, filter: 'blur(5px) sepia(0.35) saturate(0.95) brightness(0.93)', transform: 'scale(1.02)' }}><Art id="21_village_temple" from={[0.33 - 0.012 * u, 0.5, 1.98]} vig={0} /></div>
    <div style={{ ...full, background: 'linear-gradient(180deg, rgba(255,226,170,0) 30%, rgba(255,226,176,0.42) 74%)' }} />
    <svg width={W} height={H} style={full}>
      <defs>
        <linearGradient id="s9nwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fdf4e0" /><stop offset="1" stopColor="#cdbb98" /></linearGradient><linearGradient id="s9nroad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a8926f" /><stop offset="1" stopColor="#5a4a38" /></linearGradient>
        <filter id="s9npaint" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves={3} seed={4} result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale={5} xChannelSelector="R" yChannelSelector="G" result="g" /><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.3  0 0 0 0 0.12  0 0.6 0 0 -0.2" result="w" /><feComposite in="w" in2="g" operator="in" result="wash" /><feMerge><feMergeNode in="g" /><feMergeNode in="wash" /></feMerge></filter>
        <filter id="s9leaf" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves={3} seed={9} result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale={38} xChannelSelector="R" yChannelSelector="G" /></filter>
      </defs>
      <g transform={`translate(1400 ${G}) scale(${z}) translate(-1400 ${-G})`}>
        {[-20, 200, 770].map((x, i) => <Tree key={x} x={x} y={G - 2} s={[0.66, 0.56, 0.72][i]} seed={i + 11} T={T} />)}
        <g filter={id('paint')}><rect x={-100} y={G} width={2200} height={320} fill={id('road')} /></g>
        {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${-60 + i * 150} ${G + 104} h78 l-7 11 h-78 Z`} fill="#eadbb8" opacity={0.6} />)}
        <path d={`M${X0} ${G} L${X0 - 60} ${G + 50} L${X0 + 1100} ${G + 50} V${G} Z`} fill="rgba(30,16,6,0.35)" />
        <g filter={id('paint')}>
          <rect x={X0} y={360} width={1100} height={490} fill={id('wall')} stroke="#5a4a34" strokeWidth={5} /><rect x={X0 - 30} y={326} width={1160} height={40} fill="#3a6247" stroke="#1f3828" strokeWidth={4} /><rect x={X0} y={366} width={1100} height={22} fill="rgba(60,40,15,0.28)" /><rect x={X0} y={590} width={1100} height={16} fill="#3a6247" /><rect x={X0} y={606} width={1100} height={14} fill="rgba(60,40,15,0.25)" /><rect x={X0} y={818} width={1100} height={32} fill="#9d8a68" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => [410, 640].map((y, j) => { const x = X0 + 48 + i * 154, on1 = smooth(bld * 2.4 - i * 0.16 - j * 0.1); return j && i === 0 ? null : <g key={`${i}${j}`}><rect x={x - 6} y={y - 6} width={118} height={144} fill="#7d6a4c" /><rect x={x} y={y} width={106} height={132} fill="#a08c69" /><rect x={x} y={y} width={106} height={132} fill="#ffdc92" opacity={on1} /><path d={`M${x + 35} ${y} v132 M${x + 71} ${y} v132 M${x} ${y + 44} h106`} stroke="#5a4a34" strokeWidth={4} /><path d={`M${x} ${y} h106 v14 h-106 Z`} fill="rgba(60,30,5,0.35)" /></g>; }))}
          <rect x={X0 + 28} y={634} width={142} height={216} fill="#33261a" stroke="#5a4a34" strokeWidth={6} /><rect x={X0 + 31} y={637} width={136} height={213} fill="#f0b65a" opacity={0.55 * smooth(bld * 1.6)} /></g>
      </g>
    </svg>
    <Vig k={0.3} />
    <div style={{ ...full, background: 'radial-gradient(760px 420px at 420px 420px, rgba(255,248,228,0.75), rgba(255,248,228,0))' }} />
    <Box x={110} y={224} w={760} style={{ opacity: clamp((d - 0.05 - t) / 0.3) }}><Rv p={(t - 0.25) / 0.5}><Hd s={100} c={C.maroon} style={{ lineHeight: 1.3, whiteSpace: 'nowrap' }}>2023 ఫిబ్రవరి 5</Hd></Rv>
      <Rv p={on('bld', 0.5, -0.1)}><Hd s={78} c={C.ink} style={{ lineHeight: 1.4, whiteSpace: 'nowrap' }}>నుంచి కొత్త భవనంలో<br />లెక్కింపు</Hd></Rv></Box></>;
};
/** The vessel's way to the new building, on one long street: it rolls on its trolley into the lift, down, out of the door, up the ramp; then we ride with the lorry. */
const lorry: Scene = ({ t, T, on }) => {
  const roll = smooth((t - 0.2) / 1.2), lift = smooth(on('sfx_swoosh', 1.2)), load = smooth(on('van', 1.4, -0.05)), shut = smooth(on('go', 0.55, -0.1)), go = on('go', 3.0, 0.4), g = go * go * (3 - 2 * go);
  const G = 850, shaft = 700, vx0 = 1130, vx = lerp(vx0, 2500, g), zoom = lerp(1.12 + 0.012 * t, 1, g), cx = lerp(850, vx + 330, clamp(g * 1.25));
  const X = (x: number) => (x - cx) * zoom + W / 2, Y = (y: number) => (y - 620) * zoom + 600;
  // the trolley always stands on something: upper floor, lift floor, ground, ramp, lorry floor
  const rear = vx0 - 150, deck = 814, foot = 862, cage = lerp(462, G, lift), inLorry = go > 0;
  const tx = inLorry ? vx - 30 : lerp(lerp(400, shaft, roll), vx0 - 30, load), ty = load > 0 ? lerp(G, deck, clamp((tx - foot) / (rear - foot))) : lift > 0 ? cage : 462, tilt = load > 0 && tx > foot - 20 && tx < rear + 20 ? -15 * Math.sin(Math.PI * clamp((tx - foot + 20) / (rear - foot + 40))) : 0;
  const bump = go > 0 && go < 1 ? 1.4 * Math.sin(T * 21) : 0, spin = (tx * 57.3) / 9;
  const load3d = <g transform={`translate(${tx} ${ty + (inLorry ? bump : 0)}) rotate(${tilt})`}><Bundle y={-27} s={0.92} /><rect x={-48} y={-29} width={96} height={10} rx={3} fill="#6d4a26" stroke="#2f1d0d" strokeWidth={2.5} />{[-34, 34].map((w) => <g key={w} transform={`translate(${w} -10) rotate(${spin})`}><circle r={9.5} fill="#241a12" /><path d="M-6 0 H6 M0 -6 V6" stroke="#b9a37a" strokeWidth={2.5} /></g>)}</g>;
  const wheel = (x: number) => <g transform={`translate(${x} 0) rotate(${((vx - vx0) * 57.3) / 39})`}><circle r={39} fill="#191512" /><circle r={31} fill="none" stroke="#3b332b" strokeWidth={3} /><circle r={21} fill="#a59c8b" stroke="#4a4238" strokeWidth={4} />{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={13 * Math.cos((a * Math.PI) / 180)} cy={13 * Math.sin((a * Math.PI) / 180)} r={3} fill="#4a4238" />)}</g>;
  const ramp = lerp(163, 270, shut);           // degrees: lies on the ground, then folds up and closes the back
  return <>
    <div style={{ ...full, filter: 'blur(5px) sepia(0.35) saturate(0.95) brightness(0.93)', transform: 'scale(1.02)' }}><Art id="21_village_temple" from={[0.262 + 0.05 * ((cx - 850) / 1920), 0.5, 1.98]} vig={0} /></div>
    <div style={{ ...full, background: 'linear-gradient(180deg, rgba(255,226,170,0) 30%, rgba(255,226,176,0.42) 74%)' }} />
    <svg width={W} height={H} style={full}>
      <defs>
        <radialGradient id="s9warm" cx="0.5" cy="0.12" r="0.95"><stop offset="0" stopColor="#ffcf78" stopOpacity="0.72" /><stop offset="0.5" stopColor="#e09a44" stopOpacity="0.2" /><stop offset="1" stopColor="#2a1509" stopOpacity="0.4" /></radialGradient>
        {([['s9new', '#fdf4e0', '#cdbb98', 0, 1], ['s9old', '#d8bb8b', '#9a7446', 1, 1], ['s9road', '#a8926f', '#5a4a38', 0, 1], ['s9cab', '#54976a', '#25503a', 0, 1], ['s9cur', '#3f7650', '#1f4430', 0, 1], ['s9in', '#33261a', '#6a5236', 0, 1], ['s9roof', '#a8623a', '#6d3720', 0, 1], ['s9col', '#6e4a28', '#b58a54', 1, 0]] as const).map(([id, a, b, x, y]) => <linearGradient key={id} id={id} x1="0" y1="0" x2={x} y2={y}><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>)}
        {/* paint: uneven washes and edges that are not ruler-straight, so that the drawing sits with the paintings */}
        <filter id="s9paint" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves={4} seed={4} result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale={6} xChannelSelector="R" yChannelSelector="G" result="g" /><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.24  0 0 0 0 0.13  0 0 0 0 0.05  0 1.3 0 0 -0.52" result="w" /><feComposite in="w" in2="g" operator="in" result="wash" /><feMerge><feMergeNode in="g" /><feMergeNode in="wash" /></feMerge></filter>
        <filter id="s9clean" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves={3} seed={4} result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale={5} xChannelSelector="R" yChannelSelector="G" result="g" /><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.3  0 0 0 0 0.12  0 0.6 0 0 -0.2" result="w" /><feComposite in="w" in2="g" operator="in" result="wash" /><feMerge><feMergeNode in="g" /><feMergeNode in="wash" /></feMerge></filter>
        <filter id="s9leaf" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves={3} seed={9} result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale={38} xChannelSelector="R" yChannelSelector="G" /></filter>
      </defs>
      <g transform={`translate(${W / 2} 600) scale(${zoom}) translate(${-cx} -620)`}>
        {[-60, 1500, 1700, 2010, 2380, 3700].map((x, i) => <Tree key={x} x={x} y={G - 2} s={[1.15, 0.95, 1.25, 1.05, 1.2, 1.2][i]} seed={i + 3} T={T} />)}
        <g filter="url(#s9paint)"><rect x={cx - 1050} y={G} width={2100} height={420} fill="url(#s9road)" /></g>
        <rect x={cx - 1050} y={G} width={2100} height={60} fill="url(#s9warm)" opacity={0.35} />
        {Array.from({ length: 34 }, (_, i) => <path key={i} d={`M${-800 + i * 150} ${G + 104} h78 l-7 11 h-78 Z`} fill="#eadbb8" opacity={0.6} />)}
        {/* the first building, cut open */}
        <path d={`M846 ${G} L980 ${G + 60} L250 ${G + 60} L144 ${G} Z`} fill="rgba(30,16,6,0.42)" />
        <g filter="url(#s9paint)">
          <rect x={150} y={250} width={690} height={600} fill="url(#s9old)" stroke="#4a2f16" strokeWidth={6} />
          {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M153 ${296 + i * 43} H837 M${190 + (i % 2) * 44} ${296 + i * 43} v43 M${800 - (i % 2) * 26} ${296 + i * 43} v43`} stroke="rgba(74,47,22,0.35)" strokeWidth={2.5} fill="none" />)}
          <path d="M108 258 L140 206 H850 L882 258 Z" fill="url(#s9roof)" stroke="#4a2212" strokeWidth={5} />{Array.from({ length: 27 }, (_, i) => <path key={i} d={`M${140 + i * 27} 208 L${128 + i * 28} 256`} stroke="rgba(60,24,10,0.45)" strokeWidth={3} />)}
          <rect x={186} y={280} width={418} height={182} fill="#5d3b1f" /><rect x={186} y={280} width={418} height={182} fill="url(#s9warm)" />
          <rect x={186} y={506} width={418} height={344} fill="#5d3b1f" /><rect x={186} y={506} width={418} height={344} fill="url(#s9warm)" opacity={0.8} />
          {[250, 400, 550].map((x) => <g key={x}><rect x={x - 14} y={506} width={28} height={344} fill="url(#s9col)" /><rect x={x - 24} y={506} width={48} height={20} fill="#b58a54" /><rect x={x - 22} y={830} width={44} height={20} fill="#8a6236" /></g>)}
        </g>
        {[232, 306].map((x, i) => <Bundle key={x} x={x} y={462} s={0.84 - i * 0.05} />)}
        <rect x={shaft - 74} y={280} width={148} height={570} fill="#21180f" />
        {/* the two ways through: upper room to lift, lift to street */}
        <rect x={602} y={288} width={26} height={174} fill="#21180f" /><rect x={772} y={640} width={74} height={210} fill="#21180f" />
        <path d={`M600 288 H628 M626 280 V288 M626 462 V850 M774 280 V640 H846`} stroke="#d9a94a" strokeWidth={5} fill="none" />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${shaft - 66} ${326 + i * 60} h14 M${shaft + 52} ${326 + i * 60} h14`} stroke="#8f7650" strokeWidth={4} opacity={0.7} />)}
        <path d={`M${shaft - 22} 282 V${cage - 176} M${shaft + 22} 282 V${cage - 176}`} stroke="#d8c7a0" strokeWidth={3.5} />
        <rect x={shaft - 66} y={cage - 178} width={132} height={178} fill="rgba(255,214,140,0.17)" />
        <path d={`M150 462 H626`} stroke="#3a2410" strokeWidth={6} />
        {/* lorry, back to front: inside, vessel, curtain and frame */}
        <ellipse cx={vx + 65} cy={G + 34} rx={265} ry={20} fill="rgba(20,10,4,0.5)" />
        <g transform={`translate(${vx} ${bump})`}><rect x={-150} y={600} width={300} height={222} fill="url(#s9in)" />{[-90, -30, 30, 90].map((x) => <path key={x} d={`M${x} 604 V814`} stroke="rgba(0,0,0,0.35)" strokeWidth={4} />)}
          {shut < 1 && <g transform={`translate(-150 816) rotate(${ramp})`}><rect x={0} y={-4} width={lerp(124, 206, shut)} height={9} fill="#8a8274" stroke="#3a332a" strokeWidth={2.5} /></g>}</g>
        {load3d}
        <g><rect x={shaft - 68} y={cage - 180} width={136} height={8} fill="#d8c7a0" /><rect x={shaft - 68} y={cage - 1} width={136} height={9} fill="#d8c7a0" />{lift > 0 && lift < 1 && [-60, 60].map((x) => <rect key={x} x={shaft + x - 3} y={cage - 176} width={6} height={176} fill="#d8c7a0" />)}</g>
        <g filter="url(#s9clean)" opacity={X(3700) < -50 || X(2560) > W + 60 ? 0 : 1}>
          {/* the new building */}
          <path d={`M2620 ${G} L2560 ${G + 50} L3600 ${G + 50} L3660 ${G} Z`} fill="rgba(30,16,6,0.35)" />
          <rect x={2620} y={360} width={980} height={490} fill="url(#s9new)" stroke="#5a4a34" strokeWidth={5} /><rect x={2590} y={326} width={1040} height={40} fill="#3a6247" stroke="#1f3828" strokeWidth={4} /><rect x={2620} y={366} width={980} height={22} fill="rgba(60,40,15,0.28)" /><rect x={2620} y={590} width={980} height={16} fill="#3a6247" /><rect x={2620} y={606} width={980} height={14} fill="rgba(60,40,15,0.25)" /><rect x={2620} y={818} width={980} height={32} fill="#9d8a68" />
          {[0, 1, 2, 3, 4, 5].map((i) => [410, 640].map((y, j) => j && i === 0 ? null : <g key={`${i}${j}`}><rect x={2662 + i * 154} y={y - 6} width={118} height={144} fill="#7d6a4c" /><rect x={2668 + i * 154} y={y} width={106} height={132} fill={(i + j) % 3 ? '#f3d391' : '#c9b288'} /><path d={`M${2703 + i * 154} ${y} v132 M${2739 + i * 154} ${y} v132 M${2668 + i * 154} ${y + 44} h106`} stroke="#5a4a34" strokeWidth={4} /><path d={`M${2668 + i * 154} ${y} h106 v14 h-106 Z`} fill="rgba(60,30,5,0.35)" /></g>))}
          <rect x={2648} y={634} width={142} height={216} fill="#33261a" stroke="#5a4a34" strokeWidth={6} /></g>
        <g transform={`translate(${vx} ${bump})`}>
          {shut > 0 && <g><rect x={-150 + 300 * (1 - shut)} y={606} width={300 * shut} height={212} fill="url(#s9cur)" />{Array.from({ length: 12 }, (_, i) => { const x = 150 - (i + 0.5) * 25 * shut; return <path key={i} d={`M${x} 608 V816`} stroke="rgba(8,24,14,0.4)" strokeWidth={5} />; })}</g>}
          <rect x={-156} y={592} width={312} height={17} rx={4} fill="#d6a23e" stroke="#5c3d0e" strokeWidth={3} /><rect x={-156} y={600} width={11} height={222} fill="#c6943a" stroke="#5c3d0e" strokeWidth={2} /><rect x={145} y={600} width={11} height={222} fill="#c6943a" stroke="#5c3d0e" strokeWidth={2} /><rect x={-156} y={814} width={440} height={20} rx={4} fill="#2e2318" stroke="#17100a" strokeWidth={2} />
          <path d="M160 826 V660 Q160 648 174 648 H236 L282 734 V826 Z" fill="url(#s9cab)" stroke="#17301f" strokeWidth={4} /><path d="M182 668 H228 L258 730 H182 Z" fill="#bcd6d8" stroke="#17301f" strokeWidth={3} /><path d="M190 672 L212 672 L196 726 H188 Z" fill="rgba(255,255,255,0.5)" /><path d="M172 742 H274 M172 742 V820" stroke="rgba(10,30,18,0.5)" strokeWidth={3} fill="none" /><rect x={184} y={752} width={20} height={5} fill="#d6a23e" /><circle cx={274} cy={782} r={10} fill="#ffe7a0" stroke="#5c3d0e" strokeWidth={2} /></g>
        <g transform={`translate(${vx} 846)`}>{wheel(-84)}{wheel(212)}</g>
      </g>
    </svg>
    <Vig k={0.42} />
    {on('sfx_swoosh') > 0 && <div style={{ position: 'absolute', left: X(shaft + 170), top: Y(330), opacity: 1 - clamp(on('van', 0.4) * 1.5) }}><Chip p={on('sfx_swoosh', 0.45)} s={56}>సన్నని లిఫ్టు</Chip></div>}
    {on('van') > 0 && <div style={{ position: 'absolute', left: X(vx - 150), top: Y(466) }}><Chip p={on('van', 0.45, 0.2)} s={56}>ప్రత్యేక లారీ</Chip></div>}
    <Box x={110} y={876}><Chip p={on('note', 0.5)} s={42} c={C.goldHi}>అప్పటి దేవస్థానం ప్రకటన ప్రకారం</Chip></Box>
  </>;
};

// ── p60 who counts ───────────────────────────────────────────────────────────────────────────────────────────────────
const people: Scene = ({ t, d, T, on }) => {
  const c = cam2([0.86, 0.72, 1.36], [0.52, 0.7, 1.32], smooth((t + 0.6) / (d + 1.2)));
  return <><Art id="16_counting_hall" from={c} vig={0.15} /><Sun T={T + 7} k={0.3} />
    <div style={{ ...full, background: 'linear-gradient(0deg, rgba(24,13,6,0.86) 0%, rgba(24,13,6,0.6) 20%, rgba(24,13,6,0) 40%)' }} />
    <Box x={56} y={800} w={1808} style={{ display: 'flex', justifyContent: 'center', gap: 34 }}>
      {([['a', 'దేవస్థానం సిబ్బంది', 'book'], ['b', 'బ్యాంకు సిబ్బంది', 'coin'], ['c', 'స్వచ్ఛంద సేవకులు', 'lamp']] as const).map(([k, w, ic]) => <Chip key={k} hold p={on(k, 0.45)} s={50} c={k === 'c' ? C.goldHi : C.cream}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 18 }}><span style={{ marginTop: -10 }}><Icon k={ic} s={48} c={C.gold} /></span>{w}</span></Chip>)}
    </Box></>;
};
/** one stack of n plain brass coins, bright enough to shine on the white cloth */
const Stack: React.FC<{ n: number; at: [number, number, number] }> = ({ n, at }) => {
  const g = React.useMemo(() => { const R = 0.0195, H1 = 0.0029, p = [new THREE.Vector2(0.0001, 0)]; for (let i = 0; i < n; i++) p.push(new THREE.Vector2(R * 0.93, i * H1), new THREE.Vector2(R, (i + 0.25) * H1), new THREE.Vector2(R, (i + 0.75) * H1), new THREE.Vector2(R * 0.93, (i + 1) * H1)); p.push(new THREE.Vector2(R * 0.8, n * H1 - 0.0004), new THREE.Vector2(0.0001, n * H1 - 0.0004)); return new THREE.LatheGeometry(p, 30); }, [n]);
  return n <= 0 ? null : <mesh geometry={g} position={at} castShadow receiveShadow><meshStandardMaterial color="#ffc94f" metalness={0.2} roughness={0.26} emissive="#7a5208" emissiveIntensity={0.5} side={THREE.DoubleSide} flatShading /></mesh>;
};
const seva: Scene = ({ t, on }) => {
  const c = handheld(camPath([{ t: -1, pos: [-0.72, 0.5, 3.56], look: [-1.38, 0.05, 2.81], fov: 34 }, { t: 7, pos: [-0.98, 0.38, 3.46], look: [-1.35, 0.03, 2.86], fov: 33 }], t), t, 0.25), S = COUNTING.stacks(0, 1), gold = ss(-0.5, 5.6, t);
  return <><Stage3D shadows {...COUNTING_STAGE} exposure={0.56} q={0.7} cam={c}><CountingFloor t={t + 20} rows={3} pile={false} fill={0.25 + 0.7 * ss(-0.5, 6.4, t)} beams={0.8} />
      {/* brass-coloured coins in stacks in front of the steel ones, and a few flowers on the cloth */}
      {Array.from({ length: 9 }, (_, i) => <Stack key={i} n={Math.ceil(clamp01(gold * 9 - i) * (8 + (i * 5) % 4))} at={[S[0] - 0.2 + i * 0.05, S[1], S[2] + 0.155 + (i % 2) * 0.05]} />)}
      {([[-0.31, 0.09, 'yellow', 1.9], [-0.27, 0.15, 'orange', 1.7], [0.29, 0.1, 'yellow', 1.8], [0.335, 0.05, 'orange', 1.6], [-0.345, 0.17, 'yellow', 1.5]] as const).map(([x, z, col, sc], i) => <Marigold key={i} color={col} scale={sc} position={[S[0] + x, S[1], S[2] + z]} />)}
      <pointLight position={[-2.1, 0.55, 2.95]} color="#ffb765" intensity={1.5} distance={2.6} decay={1.7} /></Stage3D>
    <div style={{ ...full, mixBlendMode: 'soft-light', background: 'linear-gradient(100deg, rgba(255,176,80,0.75), rgba(255,190,110,0.2) 70%)' }} />
    <div style={{ ...full, background: 'linear-gradient(180deg, rgba(24,13,6,0.66) 0%, rgba(24,13,6,0.42) 20%, rgba(24,13,6,0) 38%)' }} />
    <Box x={0} y={140} w={W} style={{ textAlign: 'center' }}><Rv p={on('free', 0.5)} style={{ display: 'inline-block' }}><Hd s={84} style={{ textShadow: shadow }}>జీతం లేదు</Hd></Rv><Rv p={on('seva', 0.6)} style={{ display: 'inline-block', marginLeft: 50 }}><Hd s={104} c={C.goldHi} style={{ textShadow: shadow }}>స్వామి సేవ</Hd></Rv></Box>
    <Box x={0} y={882} w={W} style={{ textAlign: 'center' }}><Chip p={on('hours', 0.5)} s={44}>గంటల తరబడి, నేల మీద కూర్చుని</Chip></Box></>;
};
const Ornament: React.FC = () => <g>
  {Array.from({ length: 41 }, (_, i) => { const a = Math.PI * (0.06 + (0.88 * i) / 40), x = -Math.cos(a) * 470, y = Math.sin(a) * 400, big = i % 4 === 0; return <g key={i} transform={`translate(${x} ${y}) rotate(${90 - (a * 180) / Math.PI})`}><circle r={big ? 27 : 17} fill="url(#s9gold)" stroke="#7a4a10" strokeWidth={2.5} />{big && <><circle r={13} fill={i % 8 === 0 ? '#c3202c' : '#1f7a4c'} stroke="#7a4a10" strokeWidth={2} /><circle cx={-4} cy={-5} r={3.6} fill="#fff" opacity={0.8} /><path d="M0 27 l-8 22 q8 12 16 0 z" fill="url(#s9gold)" stroke="#7a4a10" strokeWidth={2} /></>}</g>; })}
  <g transform="translate(0 432)"><path d="M0 -40 C70 -40 96 14 72 70 C52 116 20 128 0 164 C-20 128 -52 116 -72 70 C-96 14 -70 -40 0 -40 Z" fill="url(#s9gold)" stroke="#7a4a10" strokeWidth={3} />{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={Math.cos(i * 0.5236) * 50} cy={34 + Math.sin(i * 0.5236) * 50} r={8} fill="#fffaf0" stroke="#7a4a10" strokeWidth={1.5} />)}<circle cy={34} r={29} fill="#c3202c" stroke="#7a4a10" strokeWidth={3} /><circle cx={-9} cy={24} r={7} fill="#fff" opacity={0.75} /></g>
</g>;
const loupe: Scene = ({ t, T, d, on }) => {
  const u = smooth(t / (d - 0.3)), a = Math.PI * lerp(0.3, 0.5, u), lx = 660 - Math.cos(a) * 470 * 1, ly = 200 + lerp(Math.sin(a) * 400, 462, u), Z = 2.0, R = 205;
  return <>
    {/* red silk, lit from the upper left, under the necklace */}
    <svg width={W} height={H} style={full}><defs><filter id="s9silk" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.0011 0.0052" numOctaves={3} seed={21} /><feColorMatrix type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" /><feComponentTransfer><feFuncR type="table" tableValues="0.16 0.2 0.5 0.3 0.62 0.36 0.74 0.5 0.4" /><feFuncG type="table" tableValues="0.01 0.02 0.07 0.03 0.12 0.04 0.2 0.08 0.05" /><feFuncB type="table" tableValues="0.03 0.05 0.12 0.06 0.17 0.08 0.24 0.12 0.08" /></feComponentTransfer></filter></defs>
      <g transform="rotate(-24 960 540)"><rect x={-300} y={-500} width={2520} height={2080} filter="url(#s9silk)" /></g></svg>
    <div style={{ ...full, background: `radial-gradient(900px 760px at ${640 + 20 * Math.sin(T * 0.5)}px 460px, rgba(40,4,10,0) 40%, rgba(34,4,10,0.72) 100%), linear-gradient(90deg, rgba(34,4,10,0) 52%, rgba(34,4,10,0.6) 72%)` }} />
    <svg width={W} height={H} style={full}><defs><linearGradient id="s9gold" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#ffeaa4" /><stop offset="0.5" stopColor="#e3a93a" /><stop offset="1" stopColor="#9a641a" /></linearGradient><clipPath id="s9lens"><circle cx={lx} cy={ly} r={R} /></clipPath><radialGradient id="s9glass" cx="0.32" cy="0.26" r="0.9"><stop offset="0" stopColor="#fff" stopOpacity="0.34" /><stop offset="0.4" stopColor="#fff" stopOpacity="0.04" /><stop offset="1" stopColor="#fff" stopOpacity="0.16" /></radialGradient></defs>
      <g transform="translate(660 200)" style={{ filter: 'drop-shadow(5px 12px 7px rgba(20,0,4,0.75))' }}><path d="M-462 75 C-470 -10 -330 -62 -170 -40 S 120 -96 270 -58 S 470 -6 462 75" fill="none" stroke="#7a4a10" strokeWidth={9} strokeLinecap="round" /><path d="M-462 75 C-470 -10 -330 -62 -170 -40 S 120 -96 270 -58 S 470 -6 462 75" fill="none" stroke="#efc05a" strokeWidth={6} strokeDasharray="9 4" strokeLinecap="round" /><Ornament /></g>
      <g transform={`rotate(38 ${lx} ${ly})`} style={{ filter: 'drop-shadow(8px 16px 9px rgba(20,0,4,0.6))' }}><rect x={lx + R + 26} y={ly - 20} width={244} height={40} rx={18} fill="#3b2110" stroke="#1d0f06" strokeWidth={3} /><rect x={lx + R + 40} y={ly - 13} width={214} height={8} rx={4} fill="rgba(255,220,170,0.28)" /><rect x={lx + R - 6} y={ly - 13} width={24} height={26} fill="url(#s9gold)" stroke="#7a4a10" strokeWidth={2} /><rect x={lx + R + 14} y={ly - 24} width={34} height={48} rx={7} fill="url(#s9gold)" stroke="#7a4a10" strokeWidth={3} /></g>
      <circle cx={lx} cy={ly} r={R} fill="#7d1526" style={{ filter: 'drop-shadow(8px 18px 12px rgba(20,0,4,0.6))' }} /><g clipPath="url(#s9lens)"><g transform={`translate(${lx - (lx - 660) * Z} ${ly - (ly - 200) * Z}) scale(${Z})`}><Ornament /></g></g>
      <circle cx={lx} cy={ly} r={R} fill="url(#s9glass)" stroke="#e7b24a" strokeWidth={17} /><circle cx={lx} cy={ly} r={R + 8} fill="none" stroke="#7a4a10" strokeWidth={3} />
    </svg>
    <Box x={1200} y={340} w={640}><Rv p={t / 0.5}><Hd s={84} style={{ lineHeight: 1.3, textShadow: shadow }}>బంగారం,<br />విలువైన వస్తువులు</Hd></Rv><div style={{ marginTop: 40 }}><Chip p={on('exp', 0.45)} s={60} c={C.goldHi}>నిపుణుల పరీక్ష</Chip></div></Box></>;
};

// ── p61 foreign coins ────────────────────────────────────────────────────────────────────────────────────────────────
const HEAP = (() => { const r = seeded(61); const l = Array.from({ length: 100 }, (_, i) => { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 100) * 345; return { x: Math.cos(a) * q + (r() - 0.5) * 12, y: Math.sin(a) * q * 0.94 + (r() - 0.5) * 12, k: r(), rot: r() * 360, d: r() }; }); const ord = l.map((c, i) => [c.k, i] as const).sort((a, b) => a[0] - b[0]); const rank = new Array<number>(100); ord.forEach(([, i], n) => { rank[i] = n; }); return l.map((c, i) => ({ ...c, rank: rank[i] })); })();
const foreign: Scene = ({ t, T, on }) => {
  const e = on('eighty', 1.5) * 80;
  return <><Ground t={T} tone="hill" lx={0.35} ly={0.4} />
    <svg width={W} height={H} style={full}>
      <defs>{[['s9ca', '#f3dfb0', '#a8833f'], ['s9cb', '#eceff2', '#8b949c'], ['s9cc', '#e9b48c', '#94572f'], ['s9cm', '#ffd34f', '#d9731a']].map(([id, a, b]) => <linearGradient key={id} id={id} x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>)}</defs>
      <ellipse cx={560} cy={590} rx={430} ry={390} fill="#f6efdf" opacity={0.95} transform={`rotate(${-3 + 0.3 * t} 560 590)`} /><ellipse cx={560} cy={590} rx={408} ry={368} fill="none" stroke="#cdbb92" strokeWidth={3} strokeDasharray="16 12" transform={`rotate(${-3 + 0.3 * t} 560 590)`} />
      <g transform={`translate(560 590) rotate(${0.8 * t}) scale(${1 + 0.006 * t})`}>
        {HEAP.map((c, i) => { const f = clamp((t - 0.15 - c.d * 1.7) / 0.55), m = clamp(e - c.rank), turn = Math.cos(m * Math.PI), col = turn > 0 ? ['s9cb', 's9cc', 's9ca'][i % 3] : 's9cm'; if (f <= 0) return null; const y = c.y - (1 - f * f) * 700;
          return <g key={i} transform={`translate(${c.x} ${y}) rotate(${c.rot + (1 - f) * 200}) scale(${Math.max(0.06, Math.abs(turn))} 1)`}><ellipse cx={3} cy={6} rx={33} ry={33} fill="rgba(40,20,5,0.35)" /><circle r={32} fill={`url(#${col})`} stroke="rgba(70,40,10,0.7)" strokeWidth={2.5} /><circle r={24} fill="none" stroke="rgba(70,40,10,0.35)" strokeWidth={2} /><path d={turn > 0 ? (i % 2 ? 'M-9 -9 H9 V9 H-9 Z' : 'M0 -12 L10 8 H-10 Z') : 'M0 -13 C 9 -6 9 6 0 13 C -9 6 -9 -6 0 -13 M-13 0 H13'} fill="none" stroke="rgba(70,40,10,0.55)" strokeWidth={3} /></g>; })}
      </g>
    </svg>
    <Box x={1080} y={150} w={790}><Rv p={t / 0.5}><Hd s={92} style={{ textShadow: shadow, lineHeight: 1.3 }}>విదేశీ నాణేలు</Hd></Rv><Rv p={on('y2016', 0.5)}><Ui s={48} c={C.goldHi} w={700}>2016 · పాత నిల్వ తెరిచినప్పుడు</Ui></Rv></Box>
    {on('ten') > 0 && <Box x={1080} y={378}><svg width={760} height={92} viewBox="0 0 760 92" style={{ display: 'block', overflow: 'visible' }}>{Array.from({ length: 10 }, (_, i) => { const q = clamp(on('ten', 0.9) * 10 - i); return q <= 0 ? null : <g key={i} transform={`translate(${34 + i * 74} 88) scale(${backOut(q)})`}><path d="M-24 0 C-36 -20 -30 -46 -13 -56 L13 -56 C30 -46 36 -20 24 0 Z" fill="#c7a26a" stroke="#4c3212" strokeWidth={3} /><path d="M-14 -56 L-18 -72 Q0 -64 18 -72 L14 -56 Z" fill="#dcbb85" stroke="#4c3212" strokeWidth={3} /></g>; })}</svg><Rv p={on('ten', 0.5, 0.3)}><Ui s={46} c={C.cream} w={700}>మొదటి 10 సంచులు</Ui></Rv></Box>}
    {on('eighty') > 0 && <Box x={1080} y={590} w={790}><Rv p={on('eighty', 0.5)}><Hd s={124} c={C.goldHi} style={{ textShadow: shadow, whiteSpace: 'nowrap', lineHeight: 1.25 }}>దాదాపు 80 శాతం</Hd></Rv><Rv p={on('my', 0.5)}><Hd s={82} style={{ textShadow: shadow }}>మలేషియా నాణేలు</Hd></Rv></Box>}
  </>;
};

// ── p62 one year, one day ────────────────────────────────────────────────────────────────────────────────────────────
const RIDGE = (i: number, x: number) => 1010 - i * 92 + 52 * Math.sin(x * 0.0031 + i * 1.9) + 24 * Math.sin(x * 0.0083 + i * 3.1);
const climb: Scene = ({ t, d, T, on }) => {
  const z = 1 + 0.07 * (t / d);
  return <><div style={{ ...full, background: 'linear-gradient(180deg, #0d1430 0%, #27305a 40%, #7a4a55 66%, #d98a4c 84%)' }} />
    <svg width={W} height={H} style={{ ...full, transform: `scale(${z})`, transformOrigin: '60% 100%' }}>
      {[6, 5, 4, 3, 2, 1, 0].map((i) => { let p = `M-40 1200 L-40 ${RIDGE(i, -40)}`; for (let x = 0; x <= 1960; x += 40) p += ` L${x} ${RIDGE(i, x)}`; const c = lerp(0, 1, i / 6), dir = i % 2 ? -1 : 1;
        return <g key={i}><path d={`${p} L1960 1200 Z`} fill={`rgb(${Math.round(lerp(12, 92, c))},${Math.round(lerp(26, 70, c))},${Math.round(lerp(22, 84, c))})`} />
          {Array.from({ length: 46 }, (_, k) => { const h = (n: number) => { const q = Math.sin(i * 127.1 + k * 311.7 + n * 74.7) * 43758.5453; return q - Math.floor(q); }, a = (k + h(1)) / 46, v = 0.016 + h(2) * 0.006, u = (((a + dir * T * v) % 1) + 1) % 1, x = lerp(150, 1800, u), y = RIDGE(i, x) + 6 + h(3) * 14, s = lerp(6, 2.4, c), on1 = clamp(t * 26 - i * 9 - k * 0.5 + 8), gl = 0.7 + 0.3 * Math.sin(T * 4 + k * 2.1);
            return <g key={k} opacity={on1 * gl * Math.min(1, u * 10, (1 - u) * 10)}><circle cx={x} cy={y} r={s * 2.7} fill="#ffb84d" opacity={0.28} /><circle cx={x} cy={y} r={s} fill="#fff0bd" /></g>; })}</g>; })}
    </svg>
    <Box x={0} y={136} w={W} style={{ textAlign: 'center' }}>
      <Rv p={t / 0.5}><Hd s={88} c={C.cream} style={{ textShadow: shadow }}>2024</Hd></Rv>
      {on('n') > 0 && <div style={{ marginTop: 4, textShadow: shadow }}><Counter to={25500000} p={on('n', 1.7)} s={176} /></div>}
      <Rv p={on('who', 0.4)}><Hd s={76} style={{ textShadow: shadow }}>మంది భక్తులు</Hd></Rv></Box></>;
};
const DIYAS: [number, number][] = [[0.105, 0.815], [0.121, 0.816], [0.147, 0.815], [0.162, 0.814], [0.181, 0.812], [0.206, 0.812], [0.223, 0.81], [0.367, 0.804], [0.391, 0.803], [0.417, 0.802], [0.44, 0.8], [0.465, 0.799], [0.486, 0.799], [0.012, 0.842], [0.026, 0.858], [0.056, 0.884], [0.071, 0.903], [0.014, 0.906]];
const oneDay: Scene = ({ t, d, T, on }) => {
  const c = cam2([0.44, 0.6, 1.17], [0.62, 0.44, 1.1], smooth((t + 1) / (d + 2))), k = t / d;
  const dawn = 1 - ss(0.06, 0.26, k), noon = ss(0.14, 0.36, k) * (1 - ss(0.48, 0.68, k)), night = ss(0.7, 0.9, k), stars = React.useMemo(() => { const r = seeded(27); return Array.from({ length: 60 }, () => ({ x: 0.36 + r() * 0.64, y: r() * 0.42, s: 1.5 + r() * 2.6, ph: r() * 6 })); }, []);
  const row = (p: number, l: string, v: React.ReactNode, m: string, col: string) => p <= 0 ? null : <div style={{ opacity: clamp(p * 1.8), transform: `translateX(${(1 - easeOut(p)) * 40}px)`, padding: '10px 0 4px', borderTop: '2px solid rgba(231,178,74,0.4)' }}>
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}><Ui s={46} c={C.cream} w={700} style={{ whiteSpace: 'nowrap' }}>{l}</Ui><span style={{ fontFamily: FONT.head, fontSize: 80, lineHeight: 1.25, color: col, whiteSpace: 'nowrap' }}>{v}</span></div><Ui s={40} c="rgba(255,246,226,0.86)" w={600} style={{ textAlign: 'right', marginTop: -8, minHeight: 10 }}>{m}</Ui></div>;
  const cnt = (key: string, to: number) => Math.round(to * easeOut(on(key, 1.1)));
  return <><div style={{ ...full, filter: `contrast(${1 + 0.1 * noon}) brightness(${1 + 0.12 * noon})` }}><Art id="02_temple_front" from={c} vig={0.1} /></div>
    <div style={{ ...full, opacity: dawn, mixBlendMode: 'multiply', background: 'linear-gradient(180deg, #5a74b8 0%, #a7a3c9 45%, #b9a7b4 100%)' }} />
    {/* noon: the blue lies only in the open sky right of the tower; the town itself gets hard warm light, so its ink lines stay dark */}
    {noon > 0 && (() => { const [sx, sy] = onArt(c, 0.43, 0.56), m = `linear-gradient(90deg, rgba(0,0,0,0) ${sx - 150}px, #000 ${sx + 130}px), linear-gradient(180deg, #000 ${sy * 0.62}px, rgba(0,0,0,0) ${sy}px)`, m2 = `linear-gradient(90deg, rgba(0,0,0,0) ${sx - 150}px, #000 ${sx + 130}px), linear-gradient(180deg, #000 ${sy * 0.36}px, rgba(0,0,0,0) ${sy * 0.86}px)`; return <>
      <div style={{ ...full, opacity: noon * 0.8, mixBlendMode: 'soft-light', background: 'linear-gradient(180deg, #dfeaf6 0%, #fff3d6 55%, #ffe9c0 100%)' }} />
      <div style={{ ...full, opacity: noon * 0.62, mixBlendMode: 'screen', background: 'linear-gradient(180deg, #4a90cc 0%, #4a86ae 60%, #2c4a55 100%)', maskImage: m, WebkitMaskImage: m, maskComposite: 'intersect', WebkitMaskComposite: 'source-in' }} />
      <div style={{ ...full, opacity: noon * 0.8, mixBlendMode: 'color', background: '#6fa8d8', maskImage: m2, WebkitMaskImage: m2, maskComposite: 'intersect', WebkitMaskComposite: 'source-in' }} />
      {DIYAS.map(([x, y], i) => { const [a, b] = onArt(c, x, y), R = 26 * c[2]; return <div key={i} style={{ position: 'absolute', left: a - R, top: b - R, width: 2 * R, height: 2 * R, opacity: noon, mixBlendMode: 'color', background: 'radial-gradient(circle, #a8947e 40%, rgba(168,148,126,0) 72%)' }} />; })}</>; })()}
    <div style={{ ...full, opacity: night, mixBlendMode: 'multiply', background: 'linear-gradient(180deg, #2a3670 0%, #4a5490 48%, #7d7396 100%)' }} />
    {night > 0 && stars.map((s, i) => { const [x, y] = onArt(c, s.x, s.y); return <div key={i} style={{ position: 'absolute', left: x, top: y, width: s.s, height: s.s, borderRadius: '50%', background: '#fff', opacity: night * (0.45 + 0.4 * Math.sin(T * 2 + s.ph)) }} />; })}
    <Lit c={c} x={0.287} y={0.7} r={0.1} k={(0.2 + 0.4 * night) * (1 - noon) * flick(T)} />{DIYAS.map(([x, y], i) => <Lit key={i} c={c} x={x} y={y} r={0.014} k={(0.4 + 0.6 * night) * (1 - noon) * flick(T, i * 1.7)} col="255,196,100" />)}
    <div style={{ position: 'absolute', left: 1080, top: 130, width: 784, boxSizing: 'border-box', padding: '22px 40px 20px', borderRadius: 20, background: 'rgba(20,12,8,0.8)', border: '1.5px solid rgba(231,178,74,0.6)', boxShadow: '0 20px 50px rgba(0,0,0,0.45)', opacity: clamp(on('one', 0.5) * 1.6) }}>
      <Hd s={80} c={C.goldHi} style={{ lineHeight: 1.36 }}>ఒక్క రోజు</Hd>
      {on('date') <= 0 ? <Rv p={on('week', 0.5)} hold><Ui s={46} c={C.cream} w={700}>ఈ వీడియో సిద్ధం చేస్తున్న వారంలో</Ui></Rv> : <Rv p={on('date', 0.5)}><Hd s={64} style={{ lineHeight: 1.25, paddingBottom: 8 }}>2026 డిసెంబరు 27</Hd></Rv>}
      {row(on('darshan', 0.5), 'దర్శనం', <>{cnt('darshan', 92000).toLocaleString('en-IN')}</>, 'మందికి పైగా', C.cream)}
      {row(on('hair', 0.5), 'తలనీలాలు', <>{cnt('hair', 21000).toLocaleString('en-IN')}</>, 'మందికి పైగా', C.cream)}
      {row(on('hundi', 0.5), 'హుండీ కానుకలు', <>₹{(4.76 * easeOut(on('hundi', 1.1))).toFixed(2)} కోట్లు</>, '', C.goldHi)}
    </div></>;
};

// ── p63..65 to whom? ─────────────────────────────────────────────────────────────────────────────────────────────────
const fourAM: Scene = ({ t }) => <Stage3D {...HILLS_STAGE} q={0.6} exposure={0.98} cam={handheld(camPath([{ t: -2, pos: [-1.6, 1.7, 1], look: [-6, 5.2, -100], fov: 37 }, { t: 7, pos: [0.6, 2.1, -0.6], look: [-6.6, 6.6, -100], fov: 33 }], t), t, 0.2)}><HillsDawn t={t} night={1} sun={0} lamps={1} mist={0.85} /></Stage3D>;
/** the empty seat: one unbroken push. Also drawn under the first second of the answer, so the Lord comes into the very same light. */
const EmptySeatView: React.FC<{ t: number; T: number }> = ({ t, T }) => {
  const c = cam2([0.62, 0.52, 1.02], [0.68, 0.49, 1.1], smooth((t + 2) / 18));
  return <><Art id="17_morning_reading" from={c} vig={0} /><Dusk c={c} x={0.7} y={0.55} rx={0.62} ry={0.95} k={0.55} /><Lit c={c} x={0.66} y={0.55} r={0.2} k={0.12 * flick(T, 1)} />
    <FlameOn c={c} x={0.6445} y={0.402} s={0.9} T={T} /><Motes T={T} n={18} k={0.6} at={onArt(c, 0.64, 0.42)} reach={700} /><Vig k={0.45} /></>;
};
const ask: Scene = ({ t, T, on }) => <>
  <EmptySeatView t={t} T={T} />
  <Say p={t / 0.5} out={on('koluvu', 0.6, -1.4)} x={120} y={440} w={760} s={78} c={C.cream}>ఎవరికి చదువుతారు?</Say>
  <Say p={on('koluvu', 0.7)} out={on('panch', 0.5, -0.4)} x={120} y={420} w={760} s={62}>తోమాల సేవ తర్వాత<br /><span style={{ color: C.goldHi, fontFamily: FONT.head, fontSize: 104 }}>కొలువు</span></Say>
  <Say p={on('panch', 0.7, 0.1)} out={on('lekka', 0.5, -0.4)} x={120} y={450} w={760} s={70}>ఆ రోజు పంచాంగం</Say>
  <Say p={on('lekka', 0.7, 0.1)} out={on('off', 0.5)} x={120} y={410} w={760} s={70}>నిన్నటి<br />ఆదాయ వ్యయాల లెక్క</Say>
</>;
/** the Lord on His throne, the answer. Drawn again, without words, under the dip to dark that opens the next beat. */
const LordView: React.FC<{ t: number; d: number; T: number }> = ({ t, d, T }) => {
  const c = cam2([0.74, 0.47, 1.045], [0.78, 0.4, 1.12], smooth((t + 1) / (d + 2.5))), warm = smooth((t - 0.3) / 2.4);
  return <>
      <Art id="28_koluvu" from={c} vig={0} />
      <Halo c={c} x={0.7797} y={0.285} r={0.075} k={0.62 * warm} T={T} />
      <Lit c={c} x={0.78} y={0.5} r={0.34} k={0.1 * warm * flick(T, 2)} />
      <FlameOn c={c} x={0.8632} y={0.468} s={0.95} T={T} glow={0.75} />{[[0.337, 0.468]].map(([x, y], i) => <Lit key={i} c={c} x={x} y={y} r={0.03} k={0.4 * flick(T, 4 + i)} />)}
      <Motes T={T} n={20} k={0.55 * warm} at={onArt(c, 0.84, 0.42)} reach={620} seed={28} /><Vig k={0.42} /></>;
};
const answer: Scene = ({ t, d, T, on }) => {
  const k = smooth((t - 0.32) / 1.0), out = (t - d + 0.36) / 0.32;
  return <>{k < 1 && <EmptySeatView t={t + 12.83} T={T} />}<div style={{ ...full, background: '#05060c', opacity: smooth(t / 0.5) }} />
    <div style={{ ...full, opacity: k }}><LordView t={t} d={d} T={T} /></div>
    <Say p={(t - 0.12) / 0.55} out={(t - 2.0) / 0.6} x={120} y={410} w={760} s={186} c={C.goldHi} font={FONT.head} lh={1.3}>స్వామికే.</Say>
    <Say p={on('over', 0.8)} out={out} x={120} y={400} w={780} s={62} lh={1.55}><span style={{ fontFamily: FONT.ui, fontSize: 42, color: C.goldHi }}>దేవస్థానం పుస్తకం</span><br />ఆదాయ వ్యయాలను<br />పర్యవేక్షించేవారు ఆయనే</Say>
    <div style={{ opacity: 1 - clamp(out) }}><GoldRule p={on('over', 1, 0.3)} x={122} y={706} /></div>
  </>;
};
/** The earthen lamp of this close shot. Same bowl as the shared lamp, but a short burnt wick lying in the spout; the scene adds the flame. Spout toward +Z. */
const BOWL: [number, number][] = [[0.0005, 0], [0.02, 0], [0.024, 0.002], [0.036, 0.011], [0.0445, 0.022], [0.0468, 0.03], [0.0455, 0.0318], [0.0432, 0.03], [0.04, 0.022], [0.031, 0.0135], [0.016, 0.009], [0.0005, 0.0085]];
const ClayLamp: React.FC<{ position: [number, number, number]; rotation: [number, number, number]; scale: number }> = (rest) => {
  const [bowl, wick] = React.useMemo(() => {
    const g = new THREE.LatheGeometry(new THREE.SplineCurve(BOWL.map(([a, b]) => new THREE.Vector2(a, b))).getPoints(44).map((p) => new THREE.Vector2(Math.max(p.x, 1e-6), p.y)), 96), p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), R = Math.hypot(x, z), far = ss(0.02, 0.046, R), k = Math.exp(-(a * a) / 0.16) * far, sd = Math.exp(-((Math.abs(a) - 0.72) ** 2) / 0.09) * far, m = 1 + 0.42 * k - 0.1 * sd + 0.012 * Math.sin(a * 5); p.setXYZ(i, x * m * (1 - 0.35 * k), p.getY(i) + 0.003 * k, z * m); }
    g.computeVertexNormals();
    return [g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.002, 0.0245, 0.03], [0, 0.028, 0.046], [0, 0.0345, 0.057]].map((q) => new THREE.Vector3(...(q as [number, number, number])))), 16, 0.0021, 8)];
  }, []);
  return <group {...rest}>
    <mesh geometry={bowl} receiveShadow><meshStandardMaterial color="#7d4128" roughness={0.95} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 0.0232, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.0385, 40]} /><meshStandardMaterial color="#1f0f03" roughness={0.25} /></mesh>
    <mesh geometry={wick}><meshStandardMaterial color="#1c120b" roughness={1} /></mesh>
  </group>;
};
const mangalam: Scene = ({ t, T, on }) => { const [x, , z] = PILLARED_HALL.reader;
  const c = handheld(camPath([{ t: -1, pos: [0.62, 1.2, -2.64], look: [0.13, 0.4, -3.62], fov: 36 }, { t: 6.5, pos: [0.44, 0.98, -2.78], look: [0.17, 0.4, -3.6], fov: 33 }], t), t, 0.2);
  // The flame and its glow stand half way to the camera at half the size: the same to the eye, but no glow disc cuts through the cloth (the cut showed as a straight line).
  const near = (p: number[]) => p.map((v, i) => lerp(v, c.pos[i], 0.5)) as [number, number, number], tip = [x + 0.38 + 1.7 * 0.058 * Math.sin(0.5), 0.323 + 1.7 * 0.0335, z - 0.1 + 1.7 * 0.058 * Math.cos(0.5)];
  // the reading is over: only the book, the flame and the dark floor. We come here through the dark, never across Him.
  return <>{t < 0.4 && <><LordView t={t + 8.56} d={8.56} T={T} /><div style={{ ...full, background: '#05060c', opacity: smooth(t / 0.28) }} /></>}<div style={{ ...full, opacity: smooth((t - 0.24) / 0.5) }}><Stage3D shadows {...HALL_STAGE} exposure={1.35} q={0.65} cam={c}><PillaredHall t={t} day={0} lamps={0.35} haze={0.5} shadow="lamp" />
    <mesh position={[x, 0.15, z]} castShadow receiveShadow><boxGeometry args={[0.95, 0.3, 0.5]} /><meshStandardMaterial color="#4a2a16" roughness={0.6} /></mesh><mesh position={[x, 0.31, z]} castShadow receiveShadow><boxGeometry args={[1.03, 0.025, 0.56]} /><meshStandardMaterial color="#5c3620" roughness={1} /></mesh>
    <Ledger open={1} write={1} ribbon position={[x + 0.02, 0.323, z + 0.02]} /><ClayLamp scale={1.7} rotation={[0, 0.5, 0]} position={[x + 0.38, 0.323, z - 0.1]} /><Flame t={t} size={0.085 * 1.7 * 0.5} position={near(tip)} /><Glow pos={near([x + 0.427, 0.44, z - 0.013])} size={0.25} color="#ffb050" opacity={0.34 * flick(t)} /><pointLight position={[x + 0.427, 0.6, z - 0.013]} color="#ffb765" intensity={0.62 * flick(t)} distance={3.5} decay={1.8} /></Stage3D>
    <div style={{ ...full, background: 'linear-gradient(180deg, rgba(5,6,12,0.97) 0%, rgba(5,6,12,0.9) 24%, rgba(5,6,12,0.42) 42%, rgba(5,6,12,0) 56%)' }} /></div>
    <Say p={on('bless', 0.9)} x={0} y={150} w={W} center s={100} c={C.goldHi} lh={1.7}>“నిత్యైశ్వర్యో భవ”</Say></>;
};
const doors: Scene = ({ t, d, T, on }) => {
  const c = cam2([0.8, 0.5, 1.22], [0.62, 0.5, 1.03], smooth((t + 0.8) / (d + 1.6)));
  return <><Art id="18_golden_doors" from={c} vig={0} /><Dusk c={c} x={0.67} y={0.5} rx={0.6} ry={0.9} k={0.75} /><Lit c={c} x={0.67} y={0.55} r={0.26} k={0.13 * flick(T, 3)} />
    {[[0.447, 0.632], [0.493, 0.628], [0.872, 0.648], [0.903, 0.65]].map(([x, y], i) => <FlameOn key={i} c={c} x={x} y={y} s={0.42} T={T} seed={i * 2.2} glow={1.3} />)}<Vig k={0.5} />
    <Say p={on('alone', 0.8)} x={120} y={400} w={640} s={104} c={C.cream} font={FONT.head} lh={1.3}>“ఏకాంతంలో”</Say><GoldRule p={on('book', 0.8)} x={122} y={560} /><Say p={on('book', 0.7)} x={120} y={584} w={640} s={50} c={C.goldHi} font={FONT.ui}>2015 పుస్తకం</Say></>;
};
const quarter: Scene = ({ T, t, on }) => {
  const q = lerp(0, 1, smooth(on('pav', 3.0))), R = 285, a = q * 90, ax = Math.sin((a * Math.PI) / 180), ay = -Math.cos((a * Math.PI) / 180), ha = ((120 + q * 7.5) * Math.PI) / 180;
  return <><Ground t={T} tone="night" lx={0.3} ly={0.45} />
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ ...full, opacity: smooth(t / 0.8) }}><g transform={`translate(500 540) scale(${1 + 0.006 * t})`}>
      <circle r={R + 46} fill="rgba(20,28,52,0.55)" stroke="rgba(231,178,74,0.35)" strokeWidth={2} />
      {q > 0 && <path d={`M0 0 L0 ${-R} A${R} ${R} 0 0 1 ${ax * R} ${ay * R} Z`} fill="rgba(231,178,74,0.16)" />}
      <circle r={R} fill="none" stroke="rgba(255,246,226,0.2)" strokeWidth={3} strokeDasharray={2 * Math.PI * R} strokeDashoffset={2 * Math.PI * R * (1 - smooth(t / 1.6))} transform="rotate(-90)" />
      {q > 0 && <path d={`M0 ${-R} A${R} ${R} 0 0 1 ${ax * R} ${ay * R}`} fill="none" stroke={C.goldHi} strokeWidth={9} strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 14px rgba(255,200,100,0.8))' }} />}
      {Array.from({ length: 12 }, (_, i) => <line key={i} y1={-R + 16} y2={-R + (i % 3 ? 32 : 46)} stroke={C.cream} strokeWidth={i % 3 ? 3 : 6} opacity={0.75} transform={`rotate(${i * 30})`} />)}
      <line x2={Math.sin(ha) * 150} y2={-Math.cos(ha) * 150} stroke={C.cream} strokeWidth={11} strokeLinecap="round" /><line x2={ax * 236} y2={ay * 236} stroke={C.goldHi} strokeWidth={6} strokeLinecap="round" /><circle r={13} fill={C.goldHi} />
    </g></svg>
    <Say p={on('some', 0.7)} x={930} y={270} w={900} s={62}>కొన్ని రోజుల్లో <span style={{ color: C.goldHi }}>పావుగంట</span></Say><GoldRule p={on('some', 1)} x={932} y={392} />
    <Say p={on('four', 0.7)} x={930} y={430} w={900} s={62}>తెల్లవారుజామున</Say><Say p={on('four', 0.7, 0.6)} x={930} y={530} w={930} s={92} c={C.goldHi} font={FONT.head} lh={1.35}>4:00 నుంచి 4:15 వరకు</Say></>;
};

// ── p66 the custom is old ────────────────────────────────────────────────────────────────────────────────────────────
/** words that light up one phrase after the other, as they are spoken; their place is kept, so nothing jumps */
const Phrases: React.FC<{ list: [string, number, boolean?][]; s?: number; x: number; y: number; w: number }> = ({ list, s = 62, x, y, w }) => <div style={{ position: 'absolute', left: x, top: y, width: w, fontFamily: FONT.body, fontWeight: 700, fontSize: s, lineHeight: 1.62, textShadow: shadow }}>{list.map(([a, p, hi], i) => <span key={i} style={{ opacity: smooth(clamp(p)), color: hi ? C.goldHi : C.cream }}>{a}{' '}</span>)}</div>;
/** one small lamp drawn with light only */
const NightLamp: React.FC<{ x: number; y: number; T: number; s?: number }> = ({ x, y, T, s = 1 }) => { const f = flick(T, 2); return <><div style={{ position: 'absolute', left: x - 520 * s, top: y - 520 * s, width: 1040 * s, height: 1040 * s, background: 'radial-gradient(circle, rgba(255,186,90,0.5) 0%, rgba(255,160,70,0.17) 30%, rgba(255,150,60,0) 68%)', opacity: f * 0.75 }} />
  <svg width={260} height={200} viewBox="-130 -130 260 200" style={{ position: 'absolute', left: x - 130 * s, top: y - 130 * s, transform: `scale(${s})`, transformOrigin: '50% 65%', overflow: 'visible' }}><defs><linearGradient id="s9br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffdf95" /><stop offset="0.5" stopColor="#b97a26" /><stop offset="1" stopColor="#5c360e" /></linearGradient></defs>
    <path d="M-84 0 Q0 12 78 -4 Q56 44 16 46 L24 62 H-26 L-18 46 Q-66 40 -84 0 Z" fill="url(#s9br)" stroke="#2c1705" strokeWidth={3} /><g transform={`translate(66 -6) rotate(${4 * Math.sin(T * 2.2)})`}><path d={`M0 ${-66 * f} C 19 -34 16 -8 0 2 C -16 -8 -19 -34 0 ${-66 * f} Z`} fill="#ffb347" /><path d={`M0 ${-38 * f} C 9 -20 8 -6 0 0 C -8 -6 -9 -20 0 ${-38 * f} Z`} fill="#fff6d8" /></g></svg></>; };
const q1953: Scene = ({ t, T, on }) => <><Ground t={T} tone="night" lx={0.2} ly={0.6} />
  <div style={{ opacity: 0.8 }}><YearRibbon at={1953} appear={on('year', 0.8)} y={136} /></div>
  <NightLamp x={330} y={842} T={T} s={0.85} />
  <Say p={(t - 0.3) / 0.8} out={on('year', 0.6, 1.6)} x={0} y={470} w={W} center s={84}>ఇది కొత్త ఆచారం కాదు</Say>
  {/* the book comes first, large in the middle; it makes room when its words begin */}
  {(() => { const a = on('year', 0.9, 2.15), m = smooth(on('coins', 1.3, -0.75)); return <div style={{ position: 'absolute', left: lerp(750, 190, m), top: lerp(296, 330, m), opacity: smooth(a), transformOrigin: '0 0', transform: `translateY(${lerp(40, 0, easeOut(a)) + 5 * Math.sin(T * 0.6)}px) scale(${lerp(1 + 0.012 * (t - 4), 300 / 420, m)}) rotate(${lerp(-1.5, -3, m)}deg)` }}><Volume b={{ year: '1953', lang: 'దేవస్థానం', kind: 'చరిత్ర గ్రంథం' }} w={420} c="#4a2230" /></div>; })()}
  <Phrases x={640} y={330} w={1200} s={64} list={[['“ముందు రోజు హుండీలో వచ్చిన', on('coins', 0.8)], ['నాణేల లెక్క,', on('coins', 0.6, 1.6), true], ['నగల లెక్క', on('jewels', 0.6), true], ['ప్రతి ఉదయం', on('morn', 0.6)], ['స్వామి ముందు,', on('morn', 0.6, 0.7), true], ['అందరి సమక్షంలో చదివేవారు”', on('all', 0.8)]]} />
  <Say p={on('coins', 0.8, 0.4)} x={642} y={720} w={900} s={46} c={C.goldHi} font={FONT.ui}>1953 పుస్తకం</Say><Box x={940} y={717}><Tag k="rec" s={38} p={on('coins', 0.5, 0.9)} /></Box></>;
const q1803: Scene = ({ t, d, T, on }) => <><Ground t={T} tone="desk" lx={0.2} ly={0.55} />
  {/* a wooden desk at night, one lamp somewhere out of the frame on the left */}
  <div style={{ ...full, mixBlendMode: 'multiply', background: `radial-gradient(ellipse ${1250 * (0.97 + 0.03 * flick(T, 2))}px ${860 * (0.97 + 0.03 * flick(T, 2))}px at 250px 640px, rgb(255,236,206) 0%, rgb(226,178,134) 34%, rgb(128,100,96) 66%, rgb(60,54,72) 100%)` }} /><div style={{ ...full, background: 'linear-gradient(90deg, rgba(10,8,14,0) 26%, rgba(10,8,14,0.62) 44%)' }} />
  <div style={{ opacity: 0.8 }}><YearRibbon at={1803} from={1953} p={on('year', 2.4)} y={136} /></div>
  <div style={{ position: 'absolute', left: 130, top: 326, opacity: smooth((t - 0.35) / 0.7), transform: `translate(${-3 * t}px, ${(1 - easeOut((t - 0.35) / 0.9)) * 60}px) rotate(${-4 + 3 * (1 - easeOut((t - 0.35) / 0.9))}deg)`, filter: 'drop-shadow(16px 20px 14px rgba(0,0,0,0.6))' }}><OldSheet w={420} h={540} seed={18} />
    <svg width={420} height={540} style={{ position: 'absolute', left: 0, top: 0 }}>{Array.from({ length: 5 }, (_, i) => { const r = seeded(40 + i); let p = `M64 ${322 + i * 36}`; for (let x = 0; x < (i === 4 ? 170 : 270); x += 13) p += ` q3 ${-7 - r() * 9} 7 0 t6 ${(r() - 0.5) * 3}`; return <path key={i} d={p} fill="none" stroke="#5a3412" strokeWidth={2.4} opacity={0.5} />; })}</svg>
    <div style={{ position: 'absolute', left: 40, top: 88, width: 340, textAlign: 'center' }}><Hd s={112} c={C.maroon}>1803</Hd><Bd s={54} w={700}>నివేదిక</Bd></div></div>
  <Say p={on('year', 0.8, 0.5)} x={642} y={340} w={1100} s={54} c={C.goldHi} font={FONT.ui}>1803 నాటి ఇంకో నివేదిక</Say><Phrases x={640} y={430} w={1200} s={74} list={[['“లెక్కలన్నీ', on('all', 0.6)], ['శ్రీనివాస మూర్తి', on('all', 0.7, 0.6), true], ['సన్నిధిలో', on('read', 0.5, -0.1), true], ['చదువుతారు”', on('read', 0.6, 0.3)]]} />
  <Box x={642} y={730}><Tag k="rec" s={38} p={on('all', 0.5, 0.9)} /></Box></>;

/** a strip of lamp light lying on a page */
const useGlowTex = () => React.useMemo(() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d')!; const im = g.createImageData(256, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) { const a = Math.max(0, 1 - ((x - 128) / 126) ** 4) * Math.max(0, 1 - ((y - 32) / 30) ** 2) ** 1.4, i = (y * 256 + x) * 4; im.data[i] = 255 * a; im.data[i + 1] = 196 * a; im.data[i + 2] = 96 * a; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c); }, []);
const clerk: Scene = ({ t, on }) => { const tex = useGlowTex(), k = smooth(on('who', 1.2)), L: [number, number, number] = [-0.06, 0.002, 0.05];
  const c = handheld(camPath([{ t: -1, pos: [-0.3, 0.42, 0.5], look: [-0.03, 0.02, 0.03], fov: 34 }, { t: 9.5, pos: [0.14, 0.3, 0.4], look: [-0.01, 0.03, 0.07], fov: 27 }], t), t, 0.12);
  return <><Stage3D shadows {...DESK_STAGE} q={0.75} cam={c}><DeskTop t={t} things={false} day={0} lamp={1} shadow="lamp" lampAt={[0.3, 0, -0.17]} /><Ledger open={1} write={0.25 + 0.4 * ss(0, 5.5, t)} position={L} />
      <mesh position={[L[0] - 0.036, L[1] + 0.064, L[2] + 0.004]} rotation={[-Math.PI / 2, 0, -0.035]} renderOrder={30}><planeGeometry args={[0.12, 0.014]} /><meshBasicMaterial map={tex} transparent blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} opacity={0.26 * k * flick(t)} toneMapped={false} /></mesh>
      <Glow pos={[L[0], 0.1, L[2] + 0.03]} size={0.4} color="#ffb860" opacity={0.1 * k} depthTest={false} /></Stage3D>
    <div style={{ ...full, background: 'linear-gradient(0deg, rgba(8,6,8,0.88) 0%, rgba(8,6,8,0.6) 20%, rgba(8,6,8,0) 38%)', opacity: k }} />
    <Box x={0} y={810} w={W} style={{ textAlign: 'center', whiteSpace: 'nowrap', fontFamily: FONT.body, fontWeight: 700, fontSize: 66, lineHeight: 1.5, color: C.cream, textShadow: shadow }}><span style={{ opacity: k }}>యాత్రికుల్లో భక్తి: </span><span style={{ opacity: smooth(on('more', 0.7)), color: C.goldHi }}>ఎక్కువగా? </span><span style={{ opacity: smooth(on('less', 0.7)), color: C.goldHi }}>తక్కువగా?</span></Box></>;
};
const stone: Scene = ({ t, d, T, on }) => {
  const u = smooth((t + 0.8) / (d + 1.6)), c = cam2([0.56, 0.52, 1.1], [0.42, 0.5, 1.04], u), lx = lerp(0.86, 0.5, u), [a, b] = onArt(c, lx, 0.56), f = flick(T, 5);
  return <><Art id="13_inscription_wall" from={c} vig={0} />
    <div style={{ ...full, mixBlendMode: 'multiply', background: `radial-gradient(ellipse ${620 * f}px ${560 * f}px at ${a}px ${b}px, rgb(255,226,176) 0%, rgb(196,140,86) 34%, rgb(70,50,48) 68%, rgb(24,22,34) 100%)` }} />
    <div style={{ ...full, mixBlendMode: 'multiply', background: 'linear-gradient(90deg, rgb(40,36,48) 0%, rgb(70,60,66) 30%, #fff 56%)' }} />
    <Lit c={c} x={lx} y={0.56} r={0.13} k={0.2 * f} /><FlameOn c={c} x={0.614} y={0.634} s={0.7} T={T} glow={0.8} /><Motes T={T} n={18} k={0.6} at={[a, b]} reach={640} seed={13} /><Vig k={0.5} />
    <div style={{ ...full, opacity: clamp((d - 0.06 - t) / 0.28) }}><Say p={on('y1493', 0.8)} x={120} y={300} w={760} s={112} c={C.goldHi} font={FONT.head} lh={1.3}>సుమారు 1493</Say><Say p={on('ins', 0.7)} x={120} y={450} w={700} s={60}>ఒక శాసనం</Say><GoldRule p={on('newacc', 0.8)} x={122} y={572} />
    <Say p={on('newacc', 0.7)} out={on('govinda', 0.45, -0.45)} x={120} y={600} w={760} s={60}>కొత్త లెక్కలు తెరిచే రోజు</Say><Say p={on('govinda', 0.7, 0.05)} x={120} y={600} w={760} s={60}>గోవిందరాజ స్వామి<br />లెక్కలు వినే ఆచారం</Say></div></>;
};

// ── p67 the keys ─────────────────────────────────────────────────────────────────────────────────────────────────────
const keys: Scene = ({ t, d, T, on }) => {
  const c = cam2([0.44, 0.5, 1.12], [0.6, 0.48, 1.16], smooth((t + 0.6) / (d + 1.2))), sw = 0.5 + 0.09 * t;
  return <><Art id="19_keys_tray" from={c} vig={0} /><Dusk c={c} x={0.75} y={0.45} rx={0.6} ry={0.85} k={0.7} col="14,8,4" /><Lit c={c} x={sw} y={0.35} r={0.24} k={0.2 * flick(T)} /><Petals T={T} n={9} seed={19} cols={[1]} /><Vig k={0.45} />
    <div style={{ ...full, opacity: clamp((d - 0.05 - t) / 0.3) }}><Say p={on('name', 0.7)} x={110} y={280} w={800} s={100} c={C.goldHi} font={FONT.head} lh={1.3}>ఆణివార ఆస్థానం</Say><Say p={t / 0.7} x={114} y={220} w={700} s={52} font={FONT.ui}>ఏడాదికి ఒకసారి</Say><GoldRule p={on('acc', 0.8)} x={114} y={450} />
    <Say p={on('acc', 0.6)} x={110} y={486} w={700} s={64}>ఆలయ లెక్కలు</Say><Say p={on('chevulu', 0.6)} x={110} y={580} w={700} s={64}>తాళం చెవులు</Say><Say p={on('chevulu', 0.6, 0.7)} x={110} y={674} w={700} s={64} c={C.goldHi}>స్వామికి సమర్పణ</Say></div></>;
};
const lacchanna: Scene = ({ t, on }) => {
  const c = handheld(camPath([{ t: -1, pos: [0.1, 0.27, 1.08], look: [-0.2, 0.27, 0], fov: 32 }, { t: 5, pos: [-0.05, 0.27, 0.86], look: [-0.19, 0.265, 0], fov: 31 }], t), t, 0.1);
  return <><Stage3D shadows exposure={1.8} q={0.75} bg="#0a0705" env="lamp" envIntensity={0.8} envRot={t * 9} cam={c}><LampLight pos={[-0.55, 0.62, 0.6]} t={t} castShadow intensity={0.55} flame={false} /><LampLight pos={[0.5, 0.35, -0.35]} t={t} intensity={0.3} flame={false} color="#ff9d50" />
      <Glow pos={[0, 0.25, -0.5]} size={1.7} color="#c8651e" opacity={0.22} /><group rotation={[0, mix(-1.5, 0.12, ss(-0.6, 3.1, t)), 0]}><KeyBunch lift={1} tray={false} sway={ringDown(t + 0.3, 6)} /></group></Stage3D>
    <Say p={on('name', 0.2)} x={150} y={380} w={800} s={190} c={C.goldHi} font={FONT.head} lh={1.35}>లచ్చన్న</Say><Say p={(t - 0.35) / 0.5} x={156} y={310} w={760} s={54} font={FONT.ui}>తాళం చెవుల గుత్తి పేరు</Say></>;
};
const AtFeetView: React.FC<{ t: number; d: number; T: number; ft: number; fk: number }> = ({ t, d, T, ft, fk }) => {
  const u = smooth((t + 0.5) / (d + 1)), c = cam2([0.72, 0.16, 1.32], [0.6, 0.56, 1.14], u);
  return <><Art id="19_keys_tray" from={c} vig={0} /><Dusk c={c} x={0.78} y={lerp(0.3, 0.55, u)} rx={0.52} ry={0.75} k={0.85} col="14,8,4" /><Lit c={c} x={0.79} y={lerp(0.2, 0.48, u)} r={0.27} k={(0.16 + 0.2 * ft) * flick(T)} /><Petals T={T * 1.15} n={20} seed={41} cols={[0, 1, 2]} k={0.4 + 0.6 * fk} off={[[360, 500, 330]]} /><Vig k={0.5} /></>;
};
const atFeet: Scene = ({ t, d, T, on }) => { const out = on('feet', 0.4, -0.4);
  return <><AtFeetView t={t} d={d} T={T} ft={on('feet', 1.5)} fk={on('feet', 1.2)} />
    {/* the name stands exactly where it stood in the shot before, then moves up to make room */}
    {(() => { const m = smooth((t - 0.35) / 0.7); return <div style={{ position: 'absolute', left: lerp(150, 110, m), top: lerp(380, 280, m), transformOrigin: '0 0', transform: `scale(${lerp(1, 0.68, m)})`, fontFamily: FONT.head, fontWeight: 400, fontSize: 190, lineHeight: 1.35, color: C.goldHi, textShadow: shadow, whiteSpace: 'nowrap', opacity: 1 - smooth(out) }}>లచ్చన్న</div>; })()}
    <Say p={on('give', 0.6, 0.35)} out={out} x={112} y={490} w={760} s={58}>జీయరు స్వాములు<br />కార్యనిర్వహణాధికారి</Say><Say p={on('feet', 0.6, 0.05)} out={(t - d + 0.36) / 0.32} x={110} y={400} w={700} s={66}>ఆ తర్వాత<br /><span style={{ color: C.goldHi }}>స్వామి పాదాల దగ్గర</span></Say></>;
};

// ── p68 the story, and the morning ───────────────────────────────────────────────────────────────────────────────────
const LordStory: React.FC<{ t: number; T: number }> = ({ t, T }) => { const c = cam2([0.56, 0.4, 1.13], [0.66, 0.35, 1.2], smooth((t + 0.8) / 5)), [fx, fy] = onArt(c, 0.705, 0.26);
  return <><Art id="22_srinivasa" from={c} vig={0} /><div style={{ ...full, mixBlendMode: 'multiply', background: 'linear-gradient(90deg, rgb(150,96,62) 0%, rgb(214,160,110) 38%, #fff 66%)' }} />{/* the halo stays off His figure: light laid over His dark skin turns it grey */}<div style={{ ...full, ...(() => { const [mx, my] = onArt(c, 0.705, 0.55), m = `radial-gradient(${0.165 * W * c[2]}px ${0.66 * H * c[2]}px at ${mx}px ${my}px, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 62%, rgba(0,0,0,1) 100%)`; return { maskImage: m, WebkitMaskImage: m }; })() }}><Halo c={c} x={0.705} y={0.2} r={0.2} k={0.9} T={T} /></div>
    {[[0.459, 0.712], [0.519, 0.712], [0.889, 0.712], [0.95, 0.712]].map(([x, y], i) => <Lit key={i} c={c} x={x} y={y} r={0.035} k={0.55 * flick(T, i * 2)} />)}<Petals T={T} n={13} seed={22} big={false} off={[[fx, fy, 430 * c[2]], ...[0.42, 0.6, 0.78, 0.95].map((y): [number, number, number] => [onArt(c, 0.705, y)[0], onArt(c, 0.705, y)[1], 430 * c[2]]), [300, 560, 330]]} /><Vig k={0.35} /></>; };
const LINE = { x: 110, y: 400, w: 720, s: 66, lh: 1.55 };
/** through a short dip to dark: the keys never lie over Him */
const story: Scene = ({ t, T }) => <>{t < 0.3 && <AtFeetView t={t + 5.31} d={5.34} T={T} ft={1} fk={1} />}<div style={{ ...full, background: '#05060c', opacity: smooth(t / 0.22) }} /><div style={{ ...full, opacity: smooth((t - 0.18) / 0.42) }}><LordStory t={t} T={T} /></div><Say {...LINE} p={(t - 0.35) / 0.4}>కథలో స్వామి<br />అప్పు పత్రం<br />రాసి ఇచ్చారు.</Say></>;
const listens: Scene = ({ t, d, T }) => {
  const c = cam2([0.6296, 0.37, 1.35], [0.58, 0.471, 1.06], smooth((t + 0.5) / (d + 0.9))), k = smooth((t - 0.3) / 0.85);
  return <><LordStory t={t + 2.33} T={T} /><Say {...LINE} p={1} out={t / 0.5}>కథలో స్వామి<br />అప్పు పత్రం<br />రాసి ఇచ్చారు.</Say>
    <div style={{ ...full, background: '#05060c', opacity: smooth(t / 0.45) }} /><div style={{ ...full, opacity: k }}><Art id="28_koluvu" from={c} vig={0} /><Halo c={c} x={0.7797} y={0.285} r={0.075} k={0.62} T={T} /><FlameOn c={c} x={0.8632} y={0.468} s={0.95} T={T} glow={0.75} /><Motes T={T} n={18} k={0.5} at={onArt(c, 0.84, 0.42)} reach={620} seed={28} /><Vig k={0.42} /></div>
    <Say {...LINE} p={(t - 0.45) / 0.55}>ఆలయంలో<br />ప్రతి ఉదయం<br />లెక్క వింటున్నారు.</Say>
    <div style={{ ...full, background: '#05060c', opacity: smooth((t - d + 0.36) / 0.32) }} /></>;
};

export const SCENES: Record<string, Scene> = { counting, rows, newHall, lorry, people, seva, loupe, foreign, climb, oneDay, fourAM, ask, answer, mangalam, doors, quarter, q1953, q1803, clerk, stone, keys, lacchanna, atFeet, story, listens };

const B15U = 'ఉత్సవాస్ ఆఫ్ లార్డ్ శ్రీ వేంకటేశ్వర · దేవస్థానం, 2015, పేజీలు 39-43';
const PK20 = 'దేవస్థానం ప్రకటన · 2020 ఆగస్టు 14';
const PK23 = 'దేవస్థానం ప్రకటన · 2023 ఫిబ్రవరి 5';
const PKS = 'దేవస్థానం వెబ్ సైట్, పరకామణి సేవ · దేవస్థానం ప్రకటన, 2024 ఆగస్టు 30';
const R1803B = '1803 నాటి ఇంకో నివేదిక · ది తిరుమల టెంపుల్ (దేవస్థానం, 1981), పేజీలు 537-538';
const ANI = 'దేవస్థానం ప్రకటనలు · 2024 జూలై 16, 2026 జూలై 5';
export const META: Record<string, SceneMeta> = {
  counting: { recon: true, src: PK20 }, rows: { recon: true, src: PK20 }, newHall: { recon: true, src: PK23 }, lorry: { recon: true, src: PK23 },
  people: { recon: true, src: PKS }, seva: { recon: true, src: PKS }, loupe: { src: PKS }, foreign: { src: 'దేవస్థానం ప్రకటన · 2016 అక్టోబరు 26' },
  climb: { src: 'డెక్కన్ క్రానికల్ · 2025 జనవరి' }, oneDay: { recon: true, src: 'దేవస్థానం రోజువారీ ప్రకటన · 2026 డిసెంబరు 28' },
  fourAM: { recon: true }, ask: { recon: true, src: B15U }, answer: { recon: true, src: B15U, nofade: true }, mangalam: { recon: true, src: B15U, nofade: true }, doors: { recon: true, src: B15U },
  quarter: { src: 'దేవస్థానం వెబ్ సైట్ · 2026 డిసెంబరు 28న చదివాం' }, q1953: { src: 'హిస్టరీ ఆఫ్ తిరుపతి, సంపుటి 1 · దేవస్థానం, 1953' }, q1803: { src: R1803B }, clerk: { recon: true, src: R1803B },
  stone: { recon: true, src: 'టెంపుల్స్ ఆఫ్ తిరుమల, తిరుపతి, తిరుచానూరు · దేవస్థానం, 2013 ముద్రణ, పేజీ 67' },
  keys: { recon: true, src: ANI }, lacchanna: { recon: true, src: ANI }, atFeet: { recon: true, src: ANI }, story: { story: true, nofade: true }, listens: { recon: true, nofade: true },
};
