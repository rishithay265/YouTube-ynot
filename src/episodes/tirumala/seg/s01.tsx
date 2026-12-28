import React from 'react';
import { AbsoluteFill } from 'remotion';
import type { Scene, SceneMeta } from '../shell';
import { since } from '../shell';
import TL from '../timeline/s01.json';
import { Art, Bd, Box, C, Chip, Counter, FONT, Ground, H, Hd, Legend, LoanPaper, Mark, NotHere, OldSheet, Paper, PlacesBoard, RECON_LABEL, Rv, Tag, Ui, W, backOut, clamp, easeOut, inr, lerp, seeded, shadow, smooth, type ArtId, type Cam } from '../kit';
import { Glow, Stage3D, camPath, clamp01, flicker, handheld, mix, ss, type Cam as Cam3 } from '../three/base';
import { DESK_STAGE, DeskTop, HALL_STAGE, HILLS_STAGE, HillsDawn, PILLARED_HALL, PillaredHall, TreeTank, treeTankStage } from '../three/sets';
import { CoinPile, CoinPour, Diya, GoldCoin, Ledger, OldHundi, PalmLeafDeed, WeddingGoods, deedHead } from '../three/props';

// Segment 01, paragraphs 0..5: the hook. The loan paper, the Lord, Kubera, three witnesses, the tree; one question, three places.
type V3 = [number, number, number];
const DEG = Math.PI / 180;
const NIGHT = 'rgba(20,10,4,';

/** Where a point of a 3D shot lands on the 1920 x 1080 frame, so that 2D labels can follow it. */
const project = (cam: Cam3, p: V3): [number, number] => {
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
  const f = unit(sub(cam.look as V3, cam.pos as V3)), r = unit([-f[2], 0, f[0]]);
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = sub(p, cam.pos as V3), z = dot(d, f), k = H / 2 / Math.tan(((cam.fov ?? 40) * DEG) / 2) / z;
  return [W / 2 + dot(d, r) * k, H / 2 - dot(d, u) * k];
};

// ── light and petals over a painting ─────────────────────────────────────────────────────────────────────────────────
type Spot = { x: number; y: number; r: number; a?: number; seed?: number };
/** A lamp-light shade to multiply with: 0 = white, 1 = deep amber brown. It keeps a pale sky golden where a black veil would turn it grey. */
const warm = (a: number) => `rgb(${Math.round(255 - 150 * a)}, ${Math.round(255 - 225 * a)}, ${Math.round(255 - 290 * a * 0.86)})`;
/** A painting with a camera move and light that belongs to it: `flames` flicker on its painted lamps, `halo` breathes around a head
 *  (a ring: the face itself stays untouched), `pool` darkens everything away from a point. All positions are fractions of the painting. */
const Lit: React.FC<{ id: ArtId; from: Cam; to: Cam; u: number; T: number; ease?: boolean; flames?: Spot[]; halo?: Spot; pool?: Spot; vig?: number; dim?: number; children?: React.ReactNode }> = ({ id, from, to, u, T, ease, flames = [], halo, pool, vig = 0.3, dim, children }) => {
  const k = ease ? smooth(u) : clamp(u), z = lerp(from[2], to[2], k);
  const ox = clamp(W / 2 - lerp(from[0], to[0], k) * W * z, W - W * z, 0), oy = clamp(H / 2 - lerp(from[1], to[1], k) * H * z, H - H * z, 0);
  const at = (s: Spot) => ({ x: ox + s.x * W * z, y: oy + s.y * H * z, r: s.r * W * z });
  const disc = (s: Spot, bg: string, o: number, key: React.Key) => { const q = at(s); return <div key={key} style={{ position: 'absolute', left: q.x - q.r, top: q.y - q.r, width: q.r * 2, height: q.r * 2, background: bg, opacity: o, mixBlendMode: 'screen' }} />; };
  const pl = pool && at(pool);
  return <>
    <Art id={id} from={from} to={to} u={u} ease={ease} vig={vig} dim={dim} />
    {pl && <AbsoluteFill style={{ mixBlendMode: 'multiply', background: `radial-gradient(circle at ${pl.x}px ${pl.y}px, #fff ${pl.r * 0.5}px, ${warm((pool?.a ?? 0.6) * 0.5)} ${pl.r * 1.05}px, ${warm(pool?.a ?? 0.6)} ${pl.r * 2}px)` }} />}
    {halo && disc(halo, 'radial-gradient(circle, rgba(255,206,110,0) 27%, rgba(255,206,110,0.62) 40%, rgba(255,176,70,0.28) 56%, rgba(255,160,50,0) 70%)', (halo.a ?? 0.8) * (0.72 + 0.28 * Math.sin(T * 1.5)), 'halo')}
    {flames.map((f, i) => disc(f, 'radial-gradient(circle, rgba(255,214,130,0.95) 0%, rgba(255,170,64,0.42) 22%, rgba(255,140,40,0.14) 46%, rgba(255,130,30,0) 70%)', (f.a ?? 0.75) * flicker(T, 0.28, i + (f.seed ?? 0)), i))}
    {children}
  </>;
};
/** A few petals that fall slowly in front of a painting. `clear` = a band of x (0..1) that they never cross: a face stands there. */
const Petals: React.FC<{ T: number; n?: number; seed?: number; clear?: [number, number]; cols?: string[]; o?: number; size?: number }> = ({ T, n = 14, seed = 7, clear = [2, 3], cols = ['#f39ab4', '#e8607f', '#ffd27a', '#ffb13d'], o = 1, size = 1 }) => {
  const r = seeded(seed);
  return <svg width={W} height={H} style={{ position: 'absolute', inset: 0, opacity: o }}>
    {Array.from({ length: n }, (_, i) => {
      const a = r(), v = 0.055 + r() * 0.05, ph = r(), w = r() * 6.28, big = 0.7 + r() * 1.1, c = cols[Math.floor(r() * cols.length)], free = 1 - Math.max(0, clear[1] - clear[0]);
      let x = clear[0] > 1 ? a : a * free; if (clear[0] <= 1 && x > clear[0]) x += clear[1] - clear[0];
      const q = (ph + T * v) % 1, y = -60 + q * (H + 120), px = x * W + 34 * Math.sin(T * 0.8 + w), tilt = Math.cos(T * 1.3 + w);
      return <g key={i} transform={`translate(${px} ${y}) rotate(${w * 57 + T * 26 * (i % 2 ? 1 : -1)}) scale(${big * size} ${big * size * (0.45 + 0.5 * Math.abs(tilt))})`} opacity={0.9 * clamp(Math.min(q * 8, (1 - q) * 8))} style={{ filter: big > 1.4 ? 'blur(2px)' : undefined }}>
        <path d="M0 -17 C 13 -14, 15 5, 0 17 C -15 5, -13 -14, 0 -17 Z" fill={c} /><path d="M0 -13 C 3 -4, 2 6, 0 13" stroke="rgba(120,20,30,0.28)" strokeWidth={1.4} fill="none" />
      </g>;
    })}
  </svg>;
};
/** Points of gold light that rise. */
const Motes: React.FC<{ T: number; n?: number; seed?: number; o?: number }> = ({ T, n = 26, seed = 3, o = 1 }) => {
  const r = seeded(seed);
  return <AbsoluteFill style={{ opacity: o, mixBlendMode: 'screen' }}>{Array.from({ length: n }, (_, i) => {
    const x = r(), v = 0.02 + r() * 0.035, ph = r(), s = 5 + r() * 11, w = r() * 6.28, q = (ph + T * v) % 1;
    return <div key={i} style={{ position: 'absolute', left: x * W + 24 * Math.sin(T * 0.6 + w), top: H * (1.04 - q * 1.1), width: s, height: s, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,236,180,1) 0%, rgba(255,190,90,0.5) 45%, rgba(255,170,60,0) 72%)', opacity: clamp(Math.min(q, 1 - q) * 5) * (0.45 + 0.55 * Math.abs(Math.sin(T * 1.1 + w))) }} />;
  })}</AbsoluteFill>;
};
/** Heart-shaped peepal leaf with its long tip; origin = middle. */
const LEAF_D = 'M0 -46 C 14 -62, 50 -58, 56 -26 C 62 8, 26 34, 9 52 C 4 60, 3 74, 0 92 C -3 74, -4 60, -9 52 C -26 34, -62 8, -56 -26 C -50 -58, -14 -62, 0 -46 Z';
const Peepal: React.FC<{ c?: string; vein?: string; stem?: boolean }> = ({ c = '#7fae3f', vein = 'rgba(240,250,190,0.75)', stem = true }) => <g>
  {stem && <path d="M0 -46 Q 4 -70 -8 -92" stroke="#8a6a2c" strokeWidth={4} fill="none" strokeLinecap="round" />}
  <path d={LEAF_D} fill={c} /><path d="M0 -46 V74 M0 -30 Q 26 -38 44 -30 M0 -30 Q -26 -38 -44 -30 M0 -8 Q 26 -14 46 -4 M0 -8 Q -26 -14 -46 -4 M0 14 Q 18 12 30 18 M0 14 Q -18 12 -30 18" stroke={vein} strokeWidth={2.6} fill="none" strokeLinecap="round" />
</g>;
const Big: React.FC<{ p: number; s: number; c?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ p, s, c = C.cream, style, children }) => <Rv p={p} dy={30}><Hd s={s} c={c} style={{ textShadow: shadow, whiteSpace: 'nowrap', ...style }}>{children}</Hd></Rv>;

// ── p0: the cold open ────────────────────────────────────────────────────────────────────────────────────────────────
/** The hook form of the loan paper: it stands at the left through the first four shots and never jumps between them. */
const HookPaper: React.FC<{ T: number; who?: number; lender?: number; sum?: number; n?: number }> = ({ T, who = 0, lender = 0, sum = 0, n = 1400000 }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `translate(${3 * Math.sin(T * 0.5)}px, ${4 * Math.sin(T * 0.7)}px)` }}>
    <LoanPaper x={78} y={196} w={748} p={clamp((T + 0.55) / 0.75)} rot={-0.6} v={{ sum: '14,00,000 బంగారు నాణేలు' }} fp={{ who, lender, sum }} hl={sum > 0 ? 'sum' : lender > 0 ? 'lender' : who > 0 ? 'who' : undefined} />
  </div>
);
/** The dark side on which the paper lies, over a painting. */
const Shade: React.FC<{ k?: number }> = ({ k = 1 }) => <AbsoluteFill style={{ background: `linear-gradient(90deg, ${NIGHT}${0.9 * k}) 0%, ${NIGHT}${0.78 * k}) 30%, ${NIGHT}${0.3 * k}) 44%, ${NIGHT}0) 54%)` }} />;

const DEED_AT: V3 = [0.22, 0.002, 0.08], DEED_ROT = -0.36;
/** The palm leaf on the dark desk. A small warm light travels and the strokes appear behind it: no hand, no moving stylus. */
const DeedShot: React.FC<{ t: number; cam: Cam3; write: number }> = ({ t, cam, write }) => {
  const h = deedHead(write);
  return <Stage3D q={0.7} shadows {...DESK_STAGE} cam={cam}>
    <DeskTop t={t} things={false} day={0} lamp={0.75} shadow="lamp" lampAt={[0.36, 0, -0.2]} />
    <group position={DEED_AT} rotation={[0, DEED_ROT, 0]}>
      <PalmLeafDeed write={write} />
      <pointLight position={[h[0], 0.035, h[2] + 0.004]} color="#ffc56e" intensity={0.012 * flicker(t, 0.15)} distance={0.35} decay={1.7} />
      <Glow pos={[h[0], 0.007, h[2]]} size={0.055} color="#ffcf7a" opacity={0.95} depthTest={false} /><Glow pos={[h[0], 0.007, h[2]]} size={0.014} color="#fff3cf" opacity={1} depthTest={false} />
    </group>
  </Stage3D>;
};
const paperOpen: Scene = ({ t, T }) => <>
  <DeedShot t={T} write={0.12 + 0.2 * Math.max(0, t)} cam={handheld(camPath([{ t: -1.2, pos: [0.0, 0.66, 0.64], look: [0.04, 0, 0.06], fov: 36 }, { t: 3.2, pos: [0.08, 0.44, 0.56], look: [0.062, 0, 0.075], fov: 36 }], t), T, 0.3)} />
  <HookPaper T={T} />
</>;
const theLord: Scene = ({ t, d, T, on }) => <>
  <Lit id="22_srinivasa" from={[0.54, 0.47, 1.04]} to={[0.557, 0.42, 1.13]} u={(t + 0.35) / (d + 0.7)} T={T} vig={0.2}
    pool={{ x: 0.705, y: 0.42, r: 0.24, a: 0.62 }} halo={{ x: 0.705, y: 0.2, r: 0.2, a: 0.9 * clamp(t / 1.2) }}
    flames={[{ x: 0.457, y: 0.712, r: 0.05 }, { x: 0.486, y: 0.716, r: 0.05 }, { x: 0.517, y: 0.712, r: 0.05 }, { x: 0.886, y: 0.712, r: 0.05 }, { x: 0.916, y: 0.716, r: 0.05 }, { x: 0.946, y: 0.712, r: 0.05 }]} />
  <Shade />
  <Motes T={T} n={18} o={0.7} /><Petals T={T} n={13} seed={12} clear={[0.48, 0.9]} />
  <HookPaper T={T} who={on('who', 0.8)} />
</>;
const kubera: Scene = ({ t, d, T, on }) => <>
  <Lit id="05_kubera" from={[0.612, 0.72, 1.32]} to={[0.585, 0.42, 1.2]} u={(t + 0.2) / (d + 0.5)} ease T={T} pool={{ x: 0.77, y: 0.5, r: 0.3, a: 0.5 }}
    flames={[{ x: 0.585, y: 0.72, r: 0.07, a: 0.35 }, { x: 0.887, y: 0.8, r: 0.07, a: 0.4 }, { x: 0.55, y: 0.77, r: 0.07, a: 0.3 }]} />
  <Shade k={0.85} /><Motes T={T} n={22} seed={9} o={0.8} />
  <HookPaper T={T} who={1} lender={on('lender', 0.7)} />
</>;
const amount: Scene = ({ t, T, on }) => <>
  <DeedShot t={T} write={0.55 + 0.1 * t} cam={handheld(camPath([{ t: -1, pos: [0.1, 0.4, 0.56], look: [0.09, 0, 0.14], fov: 34 }, { t: 4.5, pos: [0.19, 0.25, 0.47], look: [0.13, 0, 0.145], fov: 33 }], t), T, 0.25)} />
  <AbsoluteFill style={{ background: `linear-gradient(0deg, ${NIGHT}0.94) 0%, ${NIGHT}0.72) 30%, ${NIGHT}0) 58%)` }} />
  <HookPaper T={T} who={1} lender={1} sum={on('sum', 1)} n={1400000 * easeOut(on('sum', 1))} />
  {on('sum') > 0 && <Box x={900} y={668} w={964} style={{ textAlign: 'center', opacity: clamp(on('sum', 0.25)) }}>
    <Counter to={1400000} p={on('sum', 1)} s={190} style={{ textShadow: shadow }} />
    <Big p={on('sfx_coin', 0.5)} s={76}>బంగారు నాణేలు</Big>
  </Box>}
</>;

/** A round seal of a witness, pressed in lac: petal ring, an emblem, the name under it. */
const WSeal: React.FC<{ x: number; y: number; p: number; T: number; k: 'lotus' | 'trident' | 'leaf'; q?: number; name?: string; np?: number; lit?: number }> = ({ x, y, p, T, k, q = 1, name, np = 1, lit = 0 }) => {
  if (p <= 0) return null;
  const e = backOut(p), g = '#ffd98a';
  return <div style={{ position: 'absolute', left: x - 140, top: y - 140, width: 280, textAlign: 'center', opacity: clamp(p * 2) }}>
    <svg width={280} height={280} viewBox="-140 -140 280 280" style={{ display: 'block', overflow: 'visible', transform: `scale(${1.25 - 0.25 * e}) rotate(${(1 - e) * -14}deg)`, filter: `drop-shadow(0 14px 18px rgba(0,0,0,0.6)) drop-shadow(0 0 ${34 * lit}px rgba(255,200,100,${0.9 * lit}))` }}>
      <defs><radialGradient id={`s1w${k}`} cx="0.36" cy="0.28" r="0.85"><stop offset="0" stopColor="#d2473a" /><stop offset="0.55" stopColor="#a3221c" /><stop offset="1" stopColor="#5f0f0d" /></radialGradient></defs>
      <path d={`M ${Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * 6.283, r = 122 + 5 * Math.sin(i * 2.7) + 4 * Math.sin(i * 1.3 + 1); return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join(' L ')} Z`} fill={`url(#s1w${k})`} stroke="#5f0f0d" strokeWidth={3} strokeLinejoin="round" />
      <circle r={96} fill="rgba(70,8,8,0.35)" stroke={g} strokeWidth={4} /><circle r={104} fill="none" stroke={g} strokeWidth={2} opacity={0.6} strokeDasharray="3 9" />
      <g opacity={q}>
        {k === 'lotus' && <g fill="rgba(255,217,138,0.2)" stroke={g} strokeWidth={5} strokeLinejoin="round" transform="translate(0 14)"><path d="M0 34 C -30 10, -26 -34, 0 -62 C 26 -34, 30 10, 0 34 Z" /><path d="M-6 34 C -44 24, -56 -10, -48 -44 C -28 -32, -18 -14, -14 4 M6 34 C 44 24, 56 -10, 48 -44 C 28 -32, 18 -14, 14 4" /><path d="M-10 36 C -50 40, -74 16, -78 -12 C -62 -12, -50 -4, -42 6 M10 36 C 50 40, 74 16, 78 -12 C 62 -12, 50 -4, 42 6" /></g>}
        {k === 'trident' && <g fill="none" stroke={g} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round"><path d="M0 74 V-66 M-42 -56 C -46 -14, -30 2, 0 2 C 30 2, 46 -14, 42 -56" /><path d="M0 -78 L-9 -58 H9 Z M-42 -70 L-50 -50 H-34 Z M42 -70 L34 -50 H50 Z" fill={g} strokeWidth={3} /><path d="M-18 24 H18" strokeWidth={7} /></g>}
        {k === 'leaf' && <g transform={`translate(0 -12) scale(${0.88 * backOut(q)}) rotate(${4 * Math.sin(T * 1.6)})`}><Peepal c="#8dbb4a" /></g>}
      </g>
      {q < 1 && <text y={52} textAnchor="middle" fontFamily={FONT.ui} fontWeight={800} fontSize={150} fill={g} opacity={(1 - q) * (0.75 + 0.25 * Math.sin(T * 4))}>?</text>}
    </svg>
    {name && <div style={{ opacity: clamp(np * 1.8), transform: `translateY(${(1 - easeOut(np)) * 16}px)`, fontFamily: FONT.ui, fontWeight: 800, fontSize: 48, lineHeight: 1.3, color: C.cream, textShadow: shadow, whiteSpace: 'nowrap', marginTop: 12 }}>{name}</div>}
  </div>;
};
const SX = [230, 540, 850], SY = 640;
const witnesses: Scene = ({ t, d, T, on }) => {
  // the tree stands in the painting too, but it is the punch line: only the two witnesses get light, one after the other
  const b = smooth(on('brahma', 0.6, -0.15)), s = smooth(on('shiva', 0.7, -0.1)), z = lerp(1.24, 1.32, clamp(t / d)), fx = lerp(0.596, 0.62, smooth(clamp((t - 2.6) / 1.6)));
  const from: Cam = [fx, 0.44, z], ox = clamp(W / 2 - fx * W * z, W - W * z, 0), oy = clamp(H / 2 - 0.44 * H * z, H - H * z, 0), px = (x: number) => ox + x * W * z, py = (y: number) => oy + y * H * z;
  const bx = px(0.752), sx = px(0.925), y = py(0.42);
  const bo = b * (1 - 0.42 * s);
  return <>
    <Art id="06_witnesses" from={from} vig={0} />
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <radialGradient id="s1hole"><stop offset="0.55" stopColor="#000" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <mask id="s1mask"><rect width={W} height={H} fill="#fff" /><ellipse cx={bx} cy={y} rx={245} ry={620} fill="url(#s1hole)" opacity={bo} /><ellipse cx={sx} cy={y} rx={235} ry={620} fill="url(#s1hole)" opacity={s} /></mask>
      </defs>
      <rect width={W} height={H} fill="#170d06" opacity={0.93} mask="url(#s1mask)" />
    </svg>
    <Motes T={T} n={20} seed={21} o={0.55} />
    <Box x={92} y={262}><Big p={on('three', 0.45, -0.75)} s={128} c={C.goldHi}>సాక్షులు ముగ్గురు</Big></Box>
    <WSeal x={SX[0]} y={SY} p={on('three', 0.45, -0.2)} T={T} k="lotus" q={b} name="బ్రహ్మదేవుడు" np={on('brahma', 0.45)} lit={b * (1 - s)} />
    <WSeal x={SX[1]} y={SY} p={on('three', 0.45)} T={T} k="trident" q={s} name="పరమశివుడు" np={on('shiva', 0.45)} lit={s} />
    <WSeal x={SX[2]} y={SY} p={on('three', 0.45, 0.2)} T={T} k="leaf" q={0} />
    <Box x={98} y={884}><Tag k="rec" p={on('brahma', 0.4, 0.7)} s={42} /></Box>
  </>;
};
const treeWitness: Scene = (sp) => {
  const { t, T, on } = sp, lf = smooth(on('tree', 0.5, 0.25)), f = clamp((t - 1.5) / 2.3);
  const cam = handheld(camPath([{ t: -0.9, pos: [-11.6, 1.35, 1.2], look: [-17.2, 1.9, 2.3], fov: 46 }, { t: 3.9, pos: [-13.0, 2.2, 1.7], look: [-17.2, 7.6, 2.6], fov: 52 }], t), T, 0.4);
  const lx = 1500 - 120 * Math.sin(f * 5.2), ly = -120 + f * 1050;
  return <>
    <Stage3D q={0.6} shadows {...treeTankStage('night')} exposure={1.05} cam={cam}><TreeTank t={T} time="night" glow={mix(0.35, 0.8, ss(0, 1.8, t))} mirror={false} /></Stage3D>
    <AbsoluteFill style={{ background: `linear-gradient(90deg, ${NIGHT}0.72) 0%, ${NIGHT}0.45) 38%, ${NIGHT}0) 60%)` }} />
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}><defs><linearGradient id="s1leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#dbe27a" /><stop offset="0.5" stopColor="#93b440" /><stop offset="1" stopColor="#4d7426" /></linearGradient></defs><g transform={`translate(${lx} ${ly}) rotate(${32 * Math.cos(f * 5.2)}) scale(${1.15 * Math.max(0.25, Math.abs(Math.cos(f * 4.3)))} 1.15)`} style={{ filter: 'drop-shadow(0 0 22px rgba(255,205,110,0.7))' }}><Peepal c="url(#s1leaf)" /></g></svg>
    <Box x={92} y={138}><Big p={clamp((t + 0.05) / 0.4)} s={112} c={C.goldHi}>మూడో సాక్షి</Big><Big p={on('tree', 0.45)} s={148}>ఒక చెట్టు</Big></Box>
    <WSeal x={SX[0]} y={SY + 34} p={1} T={T} k="lotus" name="బ్రహ్మదేవుడు" /><WSeal x={SX[1]} y={SY + 34} p={1} T={T} k="trident" name="పరమశివుడు" />
    <WSeal x={SX[2]} y={SY + 34} p={1} T={T} k="leaf" q={lf} name="రావి చెట్టు" np={on('ravi', 0.45)} lit={lf} />
  </>;
};

// ── p1: what we say at home ──────────────────────────────────────────────────────────────────────────────────────────
const bride: Scene = ({ t, d, T, on }) => <>
  <Lit id="27_padmavathi" from={[0.47, 0.5, 1.03]} to={[0.42, 0.42, 1.17]} u={t / d} T={T} vig={0.25} pool={{ x: 0.35, y: 0.42, r: 0.36, a: 0.3 }} halo={{ x: 0.347, y: 0.26, r: 0.2, a: 0.6 }} />
  <Petals T={T} n={20} seed={31} clear={[0.2, 0.52]} cols={['#f7a8bf', '#f07f9f', '#ffd9e2', '#ffcf6e']} size={1.15} />
  <Box x={1376} y={500} w={484} style={{ textAlign: 'center' }}>
    <Rv p={on('wed', 0.5, -0.1)} dy={26}><Hd s={118} c={C.maroon} style={{ textShadow: '0 0 26px rgba(255,250,235,0.95), 0 0 8px rgba(255,250,235,0.9)' }}>పెళ్లి కోసం</Hd></Rv>
    <Rv p={on('wed', 0.5, 0.9)} dy={26} hold><Hd s={104} c={C.ink} style={{ textShadow: '0 0 26px rgba(255,250,235,0.95), 0 0 8px rgba(255,250,235,0.9)' }}>చేసిన అప్పు</Hd></Rv>
    <div style={{ marginTop: 48, display: 'inline-block' }}><Tag k="bel" p={on('wed', 0.4, 1.3)} s={42} /></div>
  </Box>
</>;
const hundi: Scene = ({ t, d, T, on }) => {
  const a = lerp(38, -8, smooth(t / d) * 0.5 + (t / d) * 0.5) * DEG, r = lerp(2.35, 1.75, t / d), h = lerp(2.25, 1.95, smooth(t / d));
  const pos: V3 = [Math.sin(a) * r, h, Math.cos(a) * r], rt: V3 = [Math.cos(a), 0, -Math.sin(a)], sh = -0.42;
  const cam = handheld({ pos, look: [rt[0] * sh, lerp(1.62, 1.28, smooth(t / d)), rt[2] * sh], fov: 42 }, T, 0.4);
  return <>
    <Stage3D q={0.6} shadows {...HALL_STAGE} cam={cam}>
      <PillaredHall t={T} hook={false} seat={false} lamps={0.45} day={0.1} rim={0.9} haze={0.6} shadow="lamp" mirror={false} />
      <OldHundi hook={PILLARED_HALL.hook[1]} position={PILLARED_HALL.hundi} sway={0.6 * Math.sin(T * 1.1)} glint={clamp01(t / d)} />
      <CoinPour u={clamp01((t + 0.9) / 9.5)} count={620} fall={0.085} from={[0.05, 3.0, 0.03]} to={[0, 1.18, 0]} spread={0.15} />
      <pointLight position={[0.35, 2.15, 0.55]} color="#ffe2a8" intensity={1.5} distance={1.8} decay={1.6} />
      <pointLight position={[0.9, 2.1, 1.1]} color="#ffc983" intensity={2.6 * flicker(T, 0.06)} distance={4} decay={1.8} />
    </Stage3D>
    <AbsoluteFill style={{ background: `linear-gradient(90deg, ${NIGHT}0.8) 0%, ${NIGHT}0.5) 36%, ${NIGHT}0) 58%)` }} />
    <Box x={96} y={196}><Tag k="bel" p={clamp((t - 0.3) / 0.4)} s={lerp(42, 50, smooth(on('home', 0.4)))} /></Box>
    <Box x={96} y={320} w={1000}>
      <Rv p={on('gifts', 0.4)} hold><Hd s={84} c={C.cream} style={{ textShadow: shadow }}>మన కానుకలతో</Hd></Rv>
      <Rv p={on('interest', 0.4, -0.35)} hold><Hd s={150} c={C.goldHi} style={{ textShadow: shadow, lineHeight: 1.2 }}>వడ్డీ</Hd></Rv>
      <div style={{ height: 34 }} />
      <Rv p={on('kali', 0.5)} hold><Hd s={92} c={C.cream} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>కలియుగం ముగిసే వరకు</Hd></Rv>
    </Box>
  </>;
};
const name: Scene = ({ t, d, T, on }) => <>
  <Stage3D q={0.7} shadows {...DESK_STAGE} cam={handheld({ pos: [-0.026, 0.05, lerp(0.17, 0.145, t / d)], look: [-0.034, 0.012, 0], fov: 30 }, T, 0.08)}>
    <DeskTop t={T} things={false} day={0.05} lamp={0.8} shadow="lamp" lampBody={false} lampAt={[-0.2, 0, 0.05]} beam={0} />
    <GoldCoin kind="varaha" scale={2.7} position={[0.0, 0.001, 0]} tilt={86} spin={-58 + 34 * t} />
    <pointLight position={[0.07, 0.09, 0.09]} color="#ffe0a8" intensity={0.05} distance={0.6} decay={1.6} />
  </Stage3D>
  <AbsoluteFill style={{ background: `linear-gradient(90deg, ${NIGHT}0.66) 0%, ${NIGHT}0.3) 44%, ${NIGHT}0) 62%)` }} />
  <Motes T={T} n={24} seed={5} o={0.6} />
  <Box x={96} y={300}><Big p={clamp((t - 0.1) / 0.4)} s={76}>అందుకే ఆయన</Big>
    <div style={{ clipPath: `inset(-20% ${(1 - smooth(on('name', 0.8))) * 100}% -30% -2%)` }}><Hd s={172} c={C.goldHi} style={{ whiteSpace: 'nowrap', lineHeight: 1.35, textShadow: `${shadow}, 0 0 44px rgba(255,190,80,0.5)` }}>వడ్డికాసులవాడు</Hd></div>
    <div style={{ marginTop: 56 }}><Tag k="bel" s={44} /></div></Box>
</>;

// ── p2: one question, three places ───────────────────────────────────────────────────────────────────────────────────
const question: Scene = ({ t, d, T, on }) => <>
  <Ground t={T} tone="teak" lx={0.5} ly={0.45} />
  <div style={{ position: 'absolute', inset: 0, opacity: 0.2 * clamp(t / 0.8), filter: 'blur(3px)', transform: `scale(${1.12 + 0.07 * (t / d)}) rotate(${-2.5 + 0.8 * (t / d)}deg)` }}><LoanPaper w={1400} fp={0} title="" /></div>
  <AbsoluteFill style={{ background: `radial-gradient(900px 420px at 50% 52%, ${NIGHT}0.62), ${NIGHT}0) 100%)` }} />
  <Box x={0} y={210} w={W} style={{ textAlign: 'center' }}><div style={{ display: 'inline-block' }}><Chip p={on('one', 0.4)} s={56} c={C.goldHi}>ఒకే ప్రశ్న</Chip></div></Box>
  <Box x={0} y={352} w={W} style={{ textAlign: 'center' }}><div style={{ transform: `scale(${1 + 0.02 * Math.max(0, t - 2)})` }}>
    <Big p={on('ask', 0.4)} s={184}>ఆ అప్పు ఎక్కడ</Big><Big p={on('ask2', 0.4, -0.15)} s={184} c={C.goldHi}>రాసి ఉంది?</Big></div></Box>
</>;
const WAIT = [{ s: 'wait' as const }, { s: 'wait' as const }, { s: 'wait' as const }];
const board: Scene = ({ t, d, T, on }) => {
  const f = on('three') > 0 ? 2 : on('two') > 0 ? 1 : on('one') > 0 ? 0 : undefined;
  return <>
    <Ground t={T} tone="teak" lx={0.2 + 0.6 * (t / d)} ly={0.3} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${0.985 + 0.02 * (t / d)})` }}>
      <PlacesBoard t={T} p={clamp(t / 0.6)} rp={[on('one', 0.6), on('two', 0.6), on('three', 0.6)]} focus={f} rows={WAIT} />
      <Box x={722} y={770} w={476} style={{ textAlign: 'center' }}><Rv p={on('printed', 0.5)}><Ui s={40} style={{ opacity: 1 - 0.35 * on('three') }}>దేవస్థానం స్వయంగా ముద్రించినవి</Ui></Rv></Box>
      <Box x={1300} y={780} w={476} style={{ textAlign: 'center' }}><Rv p={on('press', 0.5)}><Ui s={42}>పత్రికల్లో వచ్చిన పద్దులు</Ui></Rv></Box>
    </div>
  </>;
};

// ── p3: a glimpse of the first place, and the other thing ────────────────────────────────────────────────────────────
const foot: Scene = ({ t, T, on }) => {
  const up = easeOut(on('sfx_paper_2', 0.8, -0.2)), rows: [string, number, number][] = [['హుండీ', on('hundi', 0.4), on('hundi', 0.35, 0.65)], ['వడ్డీ రేటు', on('rate', 0.4), on('rate', 0.35, 0.55)], ['కలియుగం ముగిసే వరకు', on('kali', 0.4), on('kaliNo', 0.35, 0.4)]];
  return <>
    <Ground t={T} tone="teak" lx={0.5} ly={0.3} />
    <div style={{ position: 'absolute', inset: 0, filter: `blur(${3 + 11 * smooth(t / 1.2)}px) brightness(${0.62 - 0.26 * smooth(t / 1.2)})`, transform: `scale(${1.005 - 0.06 * smooth(t / 1.6)})` }}><PlacesBoard t={T} rows={WAIT} /></div>
    <Box x={0} y={400} w={W} style={{ textAlign: 'center', opacity: 1 - on('sfx_paper_2', 0.3, -0.25) }}><Big p={clamp((t - 0.1) / 0.4)} s={96}>మూడు చోట్లా దొరికినవి</Big><Big p={on('differ', 0.4)} s={150} c={C.goldHi}>ఒకేలా లేవు</Big></Box>
    {up > 0 && <div style={{ position: 'absolute', left: 230, width: 1460, top: 180 + (1 - up) * 900 - 6 * Math.max(0, t - 3), transform: `rotate(${-0.7 + 0.08 * t}deg)` }}>
      <OldSheet w={1460} h={760} seed={5} />
      <div style={{ position: 'absolute', left: 0, top: 34, width: 1460, textAlign: 'center' }}><Hd s={72} c={C.maroon}>పురాణంలోని అప్పు పత్రం</Hd></div>
      {rows.map(([l, p, n], i) => <div key={l} style={{ position: 'absolute', left: 90, right: 90, top: 186 + i * 178, height: 150 }}>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 14, borderBottom: '4px dashed rgba(90,50,12,0.5)' }} />
        {p > 0 && <div style={{ position: 'absolute', left: -20, right: -20, top: 6, bottom: 4, borderRadius: 12, background: 'rgba(226,166,28,0.26)', opacity: Math.min(clamp(p), i < 2 ? 1 - 0.75 * clamp(rows[i + 1][1]) : 1) }} />}
        <div style={{ position: 'absolute', left: 10, top: 26 }}><Rv p={p} dx={-30} dy={0}><Hd s={84} c={C.ink} style={{ whiteSpace: 'nowrap' }}>{l}</Hd></Rv></div>
        <div style={{ position: 'absolute', right: 20, top: 26 }}><NotHere p={n} s={68} rot={[-1.6, 1.1, -0.8][i]}>లేదు</NotHere></div>
      </div>)}
    </div>}
  </>;
};
const later: Scene = ({ t, d, T, on }) => {
  const r = seeded(17), bars = Array.from({ length: 14 }, () => [0.25 + r() * 0.6, r()]);
  const page = (side: number) => <div style={{ position: 'absolute', left: side ? 780 : 0, top: 0, width: 780, height: 900, background: `linear-gradient(${side ? 90 : 270}deg, #b99a62 0%, #f0dfb8 14%, #fbf0d4 60%, #ead7ab 100%)`, borderRadius: 8 }}>
    {bars.slice(side * 7, side * 7 + 7).map(([w], i) => <React.Fragment key={i}>
      <div style={{ position: 'absolute', left: 70, right: 60, top: 150 + i * 104, height: 3, background: 'rgba(90,60,20,0.35)' }} />
      <div style={{ position: 'absolute', left: 80, top: 86 + i * 104, width: 610 * w * easeOut(clamp((t + 0.5 - i * 0.08) / 0.9)), height: 46, borderRadius: 6, background: side ? '#8a5a3a' : '#55805a', opacity: 0.85, filter: 'blur(7px)' }} />
    </React.Fragment>)}
  </div>;
  return <>
    <Ground t={T} tone="desk" lx={0.6} ly={0.25} />
    <div style={{ position: 'absolute', left: 180, top: 270, width: 1560, height: 900, transformOrigin: '50% 60%', transform: `perspective(1500px) rotateX(${lerp(62, 54, t / d)}deg) rotateZ(${lerp(-9, -4, t / d)}deg) scale(1.12)`, boxShadow: '0 60px 90px rgba(0,0,0,0.6)' }}>{page(0)}{page(1)}
      <div style={{ position: 'absolute', left: -900 + 2600 * (t / d), top: 0, width: 520, height: 900, background: 'linear-gradient(90deg, rgba(255,235,180,0), rgba(255,240,200,0.5), rgba(255,235,180,0))' }} /></div>
    <AbsoluteFill style={{ background: `radial-gradient(1000px 360px at 50% 30%, ${NIGHT}0.72), ${NIGHT}0) 100%)` }} />
    <Box x={0} y={190} w={W} style={{ textAlign: 'center' }}><Big p={clamp((t - 0.05) / 0.4)} s={104}>బడ్జెటులో ఏముంది?</Big><Big p={on('later', 0.4)} s={130} c={C.goldHi}>తర్వాత చూద్దాం</Big></Box>
  </>;
};
const beforeDawn: Scene = ({ t, d, T, on }) => <>
  <Stage3D q={0.6} {...HILLS_STAGE} cam={handheld(camPath([{ t: -1, pos: [-4, 1.3, 3], look: [-9, 5, -100], fov: 40 }, { t: d + 1, pos: [3.5, 2.7, -3], look: [-7, 10, -100], fov: 33 }], t), T, 0.4)}>
    <HillsDawn t={T} night={mix(1, 0.72, ss(0, d, t))} lamps={1} sun={0} mist={0.85} />
  </Stage3D>
  <AbsoluteFill style={{ background: `linear-gradient(180deg, ${NIGHT}0.55) 0%, ${NIGHT}0) 60%)` }} />
  <Box x={0} y={128} w={W} style={{ textAlign: 'center' }}><Big p={clamp((t - 0.3) / 0.5) * (1 - on('daily', 0.35, -0.3))} s={96}>ఇంకో సంగతి</Big></Box>
  <Box x={0} y={116} w={W} style={{ textAlign: 'center' }}><Big p={on('daily', 0.5)} s={108} c={C.goldHi}>ప్రతి రోజూ తెల్లవారుజామున</Big><Big p={on('read', 0.5)} s={88}>నిన్నటి లెక్క చదువుతారు</Big></Box>
</>;
const doors: Scene = ({ t, d, T, on }) => <>
  <Lit id="18_golden_doors" from={[0.6, 0.5, 1.03]} to={[0.62, 0.48, 1.12]} u={t / d} T={T} vig={0.4} pool={{ x: 0.7, y: 0.5, r: 0.36, a: 0.5 }}
    flames={[{ x: 0.451, y: 0.625, r: 0.07 }, { x: 0.47, y: 0.62, r: 0.1, a: 0.6 }, { x: 0.492, y: 0.625, r: 0.07 }, { x: 0.875, y: 0.645, r: 0.07 }, { x: 0.898, y: 0.62, r: 0.1, a: 0.6 }, { x: 0.918, y: 0.65, r: 0.07 }]} />
  <Motes T={T} n={16} seed={8} o={0.5} />
  <Box x={100} y={330}><Big p={on('whom', 0.6)} s={124} c={C.goldHi}>ఎవరికి</Big><Big p={on('whom', 0.6, 0.35)} s={76}>చదువుతారో తెలిస్తే</Big></Box>
</>;

// ── p4: how we work ──────────────────────────────────────────────────────────────────────────────────────────────────
const leela: Scene = ({ t, d, T, on }) => <>
  <Lit id="04_palm_leaf_desk" from={[0.4, 0.42, 1.22]} to={[0.6, 0.5, 1.16]} u={t / d} T={T} vig={0.35} pool={{ x: 0.3, y: 0.4, r: 0.44, a: 0.55 }} flames={[{ x: 0.245, y: 0.115, r: 0.13, a: 0.85 }]} />
  <AbsoluteFill style={{ background: `linear-gradient(270deg, ${NIGHT}0.86) 0%, ${NIGHT}0.66) 36%, ${NIGHT}0) 62%)` }} />
  <Box x={1010} y={190} w={854} style={{ textAlign: 'right' }}>
    <Big p={on('leela', 0.5)} s={92}>ఈ కథ</Big><Big p={on('leela', 0.6, 0.35)} s={176} c={C.goldHi}>స్వామి లీల</Big>
    <div style={{ height: 40 }} />
    <Rv p={on('books', 0.5)} hold><Hd s={64} style={{ textShadow: shadow }}>దేవస్థానం పుస్తకాలు<br />చెప్పినట్టే చెబుతాం</Hd></Rv>
    <div style={{ height: 40 }} /><Chip p={on('verdict', 0.5)} s={54}>తీర్పు చెప్పడం మా పని కాదు</Chip>
  </Box>
</>;
const legend: Scene = ({ t, d, T, on }) => <>
  <Ground t={T} tone="desk" lx={0.75} ly={0.35} />
  <div style={{ position: 'absolute', inset: 0, transform: `translateX(${-14 * (t / d)}px)` }}>
    <Box x={150} y={132}><Big p={clamp((t - 0.05) / 0.4)} s={84}>ఏ మాట ఎక్కడిది?</Big></Box>
    <Legend p={[on('tags', 0.4, 0.35), on('tags', 0.4, 0.85), on('tags', 0.4, 1.35), on('tags', 0.4, 1.85)]} x={150} y={278} s={56} />
    <Box x={150} y={846}><Chip p={on('unread', 0.5)} s={50}>చదవలేకపోయిన పత్రం ఉంటే ఆ మాటా చెబుతాం</Chip></Box>
  </div>
</>;
const madeUp: Scene = ({ t, d, T, on }) => {
  const k = smooth(on('sfx_stamp', 0.75, -0.35)), a = lerp(50, 100, k), p = easeOut(clamp((t - 0.25) / 0.5));
  return <>
    <Lit id="10_old_hundi_hall" from={[0.72, 0.68, 1.42]} to={[0.56, 0.52, 1.06]} u={t / d} ease T={T} vig={0.4} flames={[]} />
    <AbsoluteFill style={{ background: `${NIGHT}${0.38 * p * (1 - k)})` }} />
    {/* the same label the player draws top-right: here it is born large and flies to its place */}
    <div style={{ position: 'absolute', left: lerp(W / 2, W - 56, k), top: lerp(430, 40, k), display: 'flex', alignItems: 'center', gap: 10, fontFamily: FONT.ui, fontWeight: 700, fontSize: 25, color: C.cream, background: 'rgba(24,14,8,0.8)', borderRadius: 22, padding: '6px 20px 2px 16px', border: '1.5px solid rgba(231,178,74,0.6)', whiteSpace: 'nowrap', opacity: p, transformOrigin: `${a}% 0`, transform: `translateX(${-a}%) scale(${lerp(3.1 * (0.85 + 0.15 * p), 1, k)})` }}>
      <span style={{ width: 11, height: 11, borderRadius: '50%', background: C.gold, display: 'inline-block', marginTop: -4 }} />{RECON_LABEL}</div>
    <Box x={100} y={720}><Big p={on('sfx_stamp', 0.45)} s={130} c={C.goldHi}>ఊహా చిత్రాలు</Big></Box>
  </>;
};
const fourThings: Scene = ({ t, T, on }) => {
  const at: [number, V3, string][] = [[0, [-0.6, 0.02, 0.03], 'పెళ్లి'], [on('deed', 0.4), [-0.12, 0.01, 0.13], 'అప్పు పత్రం'], [on('hundi', 0.4), [0.16, 0.2, -0.27], 'పాత హుండీ'], [on('read', 0.4), [0.52, 0.03, 0.09], 'లెక్క చదవడం']];
  const cam = handheld(camPath([
    { t: -0.6, pos: [-0.6, 0.42, 0.82], look: [-0.56, 0.04, 0.02], fov: 38 }, { t: 1.2, pos: [-0.18, 0.4, 0.8], look: [-0.14, 0.04, 0.05], fov: 38 }, { t: 2.4, pos: [0.14, 0.42, 0.86], look: [0.14, 0.12, -0.1], fov: 38 },
    { t: 3.9, pos: [0.46, 0.4, 0.82], look: [0.48, 0.04, 0.03], fov: 38 }, { t: 5.9, pos: [0.04, 0.66, 1.34], look: [0.03, 0.08, -0.04], fov: 42 }, { t: 10.2, pos: [-0.02, 0.6, 1.24], look: [0.0, 0.08, -0.04], fov: 42 }], t), T, 0.3);
  const on3 = [clamp(t / 0.5), ...at.slice(1).map((a) => a[0])], k = (i: number) => smooth(on3[i]) * (0.55 + 0.45 * (i < 3 ? 1 - on3[i + 1] : 1)), all = smooth(clamp((t - 4.8) / 1));
  const scan = smooth(on('made', 1.5, -0.1)), sx = lerp(-40, W + 40, scan), out = 1 - on('not', 0.3, -0.2);
  return <>
    <Stage3D q={0.6} shadows {...DESK_STAGE} cam={cam}>
      <DeskTop t={T} things={false} day={0.45} lamp={0.5} lampBody={false} lampAt={[0.78, 0, -0.18]} />
      <WeddingGoods n={8} scale={0.2} position={[-0.6, 0.002, 0.03]} glow={0.6} /><PalmLeafDeed position={[-0.12, 0.002, 0.13]} />
      <group position={[0.16, 0, -0.27]} scale={0.3}><OldHundi hook={1.62} /></group>
      <Ledger open={ss(2.6, 4.4, t)} write={1} position={[0.56, 0.002, 0.09]} scale={0.8} /><Diya t={T} position={[0.8, 0.002, -0.16]} />
      {at.map(([, p], i) => <pointLight key={i} position={[p[0], 0.42, p[2] + 0.16]} color="#ffd59a" intensity={(i === 2 ? 0.16 : 0.5) * Math.max(k(i), 0.8 * all)} distance={1.1} decay={1.8} />)}
    </Stage3D>
    {/* first plain clay; a line of light passes and the real materials appear behind it */}
    {scan < 1 && <div style={{ position: 'absolute', left: Math.max(0, sx), top: 0, width: W - Math.max(0, sx), height: H, backdropFilter: 'grayscale(1) contrast(0.78) brightness(1.12)', backgroundImage: 'linear-gradient(rgba(255,246,226,0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(255,246,226,0.09) 1px, transparent 1px)', backgroundSize: '60px 60px', backgroundPosition: `${-Math.max(0, sx)}px 0` }} />}
    {scan > 0 && scan < 1 && <div style={{ position: 'absolute', left: sx - 70, top: 0, width: 140, height: H, background: 'linear-gradient(90deg, rgba(255,200,100,0), rgba(255,226,160,0.55) 46%, #fff6dc 50%, rgba(255,226,160,0.55) 54%, rgba(255,200,100,0))' }} />}
    {at.map(([, p, l], i) => { const [x, y] = project(cam, p), o = Math.min(on3[i], out, i === 2 ? Math.max(clamp(1 - on3[3] * 1.6), clamp((all - 0.75) / 0.25)) : 1), yy = i === 2 ? lerp(520, y - 10, all) : y + (i === 3 ? lerp(190, 130, all) : 118), dx = i === 2 ? lerp(250, 190, all) : 0; return o > 0 && x > -300 && x < W + 300 ? <div key={l} style={{ position: 'absolute', left: x + dx, top: clamp(yy, 150, 880), transform: 'translateX(-50%)', opacity: clamp((x - 150) / 120) * clamp((W - 150 - x) / 120) }}><Chip p={o} s={lerp(56, 46, all)}>{l}</Chip></div> : null; })}
    {on('not') > 0 && <AbsoluteFill style={{ background: `linear-gradient(0deg, ${NIGHT}${0.85 * on('not', 0.3)}) 0%, ${NIGHT}0) 50%)` }} />}
    <Box x={0} y={720} w={W} style={{ textAlign: 'center' }}><Big p={on('not', 0.4)} s={140} c={C.goldHi}>ఇవి ఫోటోలు కావు</Big></Box>
  </>;
};

// ── p5: the tellings differ ──────────────────────────────────────────────────────────────────────────────────────────
const Phone: React.FC<{ x: number; y: number; rot: number; p: number; h: number }> = ({ x, y, rot, p, h }) => p <= 0 ? null : (
  <div style={{ position: 'absolute', left: x + (1 - easeOut(p)) * 500, top: y, width: 400, height: 724, borderRadius: 48, background: '#17110c', padding: 16, boxSizing: 'border-box', transform: `rotate(${rot + (1 - easeOut(p)) * 10}deg)`, opacity: clamp(p * 2), boxShadow: '0 34px 70px rgba(0,0,0,0.6), 0 0 0 2px rgba(231,178,74,0.5)' }}>
    <div style={{ height: '100%', borderRadius: 34, background: C.paper, overflow: 'hidden' }}>
      <div style={{ height: 70, background: C.maroon, display: 'flex', alignItems: 'center', paddingLeft: 26, fontFamily: FONT.ui, fontWeight: 800, fontSize: 30, color: C.cream, paddingTop: 8, boxSizing: 'border-box' }}>వార్త</div>
      <div style={{ margin: 22, height: 220, borderRadius: 14, background: `linear-gradient(150deg, #e6c98d, #b98a4a)`, position: 'relative' }}>{[0, 1, 2, 3, 4].map((i) => <svg key={i} width={90} height={60} viewBox="0 0 90 60" style={{ position: 'absolute', left: 76 + (i % 3) * 58, top: 110 - Math.floor(i / 3) * 44 }}><ellipse cx={45} cy={34} rx={38} ry={16} fill="#a8700f" /><ellipse cx={45} cy={27} rx={38} ry={16} fill="#ffd77f" stroke="#a8700f" strokeWidth={2} /></svg>)}</div>
      {Array.from({ length: h }, (_, i) => <div key={i} style={{ margin: '0 22px 18px', height: i === 0 ? 30 : 18, width: [330, 300, 320, 260, 310, 190][i % 6], borderRadius: 9, background: i === 0 ? 'rgba(58,28,10,0.55)' : 'rgba(58,28,10,0.2)' }} />)}
    </div>
  </div>
);
const newsCards: Scene = ({ t, d, T, on }) => <>
  <Ground t={T} tone="desk" lx={0.7} ly={0.4} />
  <div style={{ position: 'absolute', inset: 0, transform: `translateX(${-20 * (t / d)}px)` }}>
    <Phone x={1420} y={200} rot={9} p={on('sfx_paper_3', 0.5, 0.5)} h={5} /><Phone x={1210} y={176} rot={3} p={on('sfx_paper_3', 0.5, 0.25)} h={6} /><Phone x={1000} y={170} rot={-4} p={clamp((t - 0.35) / 0.5)} h={6} />
  </div>
  <Box x={110} y={250}><div style={{ height: 96 }}><Tag k="bel" p={on('sfx_paper_3', 0.4)} s={46} /></div><Big p={clamp((t - 0.2) / 0.4)} s={96}>జనం చెప్పుకునే కథ</Big><Big p={on('differ', 0.4, -0.15)} s={118} c={C.goldHi}>మూడు రకాల</Big><Big p={on('differ', 0.4, 0.1)} s={118} c={C.goldHi}>సంఖ్యలు</Big></Box>
</>;

const HEAPS = TL.beats.filter((b) => b.scene.startsWith('heap')), HS = HEAPS[0]?.s ?? 0, HE = HEAPS[HEAPS.length - 1]?.e ?? HS + 11;
const HX: number[] = [-0.42, 0, 0.42];
/** Three heaps of the same size on one desk; one camera runs through all three scenes. Which heap is lit is the only difference. */
const Heaps: React.FC<{ T: number; i: 0 | 1 | 2; k: number; n: number; top: string; low: string }> = ({ T, i, k, n, top, low }) => {
  const s = T - HS, len = HE - HS, st = HEAPS.map((b) => b.s - HS);
  const k0 = (tt: number, dx: number, x: number, z = 0.52) => ({ t: tt, pos: [x + dx, 0.19, z] as V3, look: [x + dx * 0.4, 0.052, 0] as V3, fov: 34 });
  const cam = handheld(camPath([k0(-0.8, -0.16, HX[0], 0.66), k0((st[1] ?? 4) - 0.2, 0.05, HX[0]), k0((st[1] ?? 4) + 1.2, -0.06, HX[1]), k0((st[2] ?? 7) - 0.1, 0.05, HX[1], 0.48), k0((st[2] ?? 7) + 1.3, -0.04, HX[2]), k0(len + 0.8, 0.12, HX[2], 0.45)], s), T, 0.25);
  const lx = i === 0 ? HX[0] : lerp(HX[i - 1], HX[i], smooth(clamp((s - (st[i] ?? 0)) / 1.1)));
  const [x] = project(cam, [HX[i], 0, 0.02]);
  return <>
    <Stage3D q={0.6} shadows {...DESK_STAGE} cam={cam}>
      <DeskTop t={T} things={false} day={0.12} lamp={0.35} shadow="lamp" lampBody={false} lampAt={[0, 0, -0.3]} beam={0.2} />
      {HX.map((q, j) => <CoinPile key={q} count={340} max={340} seed={j + 2} position={[q, 0.002, 0.02]} rotation={[0, j * 1.7, 0]} />)}
      <pointLight position={[lx + 0.1, 0.3, 0.2]} color="#ffd9a0" intensity={0.55 * flicker(T, 0.05)} distance={0.75} decay={1.7} />
    </Stage3D>
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${NIGHT}0.72) 0%, ${NIGHT}0.35) 38%, ${NIGHT}0) 58%)` }} />
    <div style={{ position: 'absolute', left: clamp(x, 900, 1020), top: 130, transform: 'translateX(-50%)', textAlign: 'center' }}>
      <div style={{ display: 'inline-block' }}><Chip p={clamp((T - (HEAPS[i]?.s ?? 0) - 0.35) / 0.4)} s={46}>ఒక వార్తా సైట్</Chip></div>
      {n > 0 && <div style={{ fontFamily: FONT.head, fontSize: 176, lineHeight: 1.12, color: C.goldHi, textShadow: shadow, whiteSpace: 'nowrap', marginTop: 14, opacity: clamp(n * 2), transform: `scale(${0.92 + 0.08 * backOut(n)})` }}>{top}</div>}
      <Big p={k} s={78}>{low}</Big>
    </div>
    <Box x={84} y={878}><Tag k="bel" s={44} /></Box>
  </>;
};
const heapA: Scene = ({ T, on }) => <Heaps T={T} i={0} n={on('n', 0.45)} k={on('n', 0.4, 0.55)} top="14,00,000" low="రామ ముద్ర నాణేలు" />;
const heapB: Scene = ({ T, on }) => <Heaps T={T} i={1} n={on('n', 0.45)} k={on('n', 0.4, 0.3)} top="1 కోటి" low="గడ్యాల బంగారం" />;
const heapC: Scene = ({ T, on }) => <Heaps T={T} i={2} n={on('n', 0.45)} k={on('n', 0.4, 0.7)} top="1,14,00,000" low="బంగారు నాణేలు" />;

const website: Scene = (sp) => {
  const { t, d, T, on } = sp, up = smooth(on('total', 0.7, -0.35)), s = since(sp, 'says');
  const row = (l: string, p: number, i: number) => p <= 0 ? null : <div style={{ position: 'relative', height: 108, opacity: clamp(p * 2), transform: `translateX(${(1 - easeOut(p)) * -40}px)` }}>
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 10, borderBottom: '4px dashed rgba(90,50,12,0.45)' }} /><div style={{ position: 'absolute', left: 8, top: 14 }}><Hd s={66} c={C.ink}>{l}</Hd></div>
    <div style={{ position: 'absolute', right: 20, top: 12 }}><NotHere p={on('none', 0.35, i * 0.18)} s={52} rot={i ? 0.9 : -1.2}>అక్కడ లేదు</NotHere></div></div>;
  return <>
    <Ground t={T} tone="desk" lx={0.35 + 0.3 * (t / d)} ly={0.35} />
    <div style={{ position: 'absolute', left: 190, top: lerp(210, 132, up), width: 1540, height: lerp(500, 806, up), borderRadius: 24, overflow: 'hidden', background: `linear-gradient(170deg, #fffaf0, ${C.paper})`, boxShadow: '0 40px 90px rgba(0,0,0,0.6), 0 0 0 2px rgba(231,178,74,0.6)', opacity: clamp(t / 0.3), transform: `translateY(${(1 - easeOut(clamp(t / 0.6))) * 90}px) scale(${0.985 + 0.02 * (t / d)})` }}>
      <div style={{ height: 92, background: '#3a2a1c', display: 'flex', alignItems: 'center', gap: 16, padding: '0 30px' }}>{['#c8574a', '#d9a441', '#6f9a5b'].map((c) => <div key={c} style={{ width: 24, height: 24, borderRadius: '50%', background: c }} />)}
        <div style={{ marginLeft: 26, flex: 1, height: 56, borderRadius: 28, background: 'rgba(255,246,226,0.94)', display: 'flex', alignItems: 'center', paddingLeft: 30, fontFamily: FONT.ui, fontWeight: 700, fontSize: 36, color: C.ink, paddingTop: 6, boxSizing: 'border-box' }}>దేవస్థానం వెబ్ సైట్</div></div>
      <div style={{ padding: '40px 70px 0' }}>
        <Rv p={clamp((t - 1.1) / 0.4)}><Ui s={44} c={C.maroon} w={800}>ఒకే వాక్యం</Ui></Rv>
        <Bd s={70} w={900} style={{ lineHeight: 1.55, marginTop: 14 }}>{['“పెళ్లి', 'ఖర్చుల', 'కోసం', 'స్వామి', 'కుబేరుడి', 'దగ్గర'].map((w, i) => <span key={w} style={{ opacity: clamp((s - [0, 0.25, 0.55, 0.9, 1.5, 2.0][i]) / 0.25) }}>{w} </span>)}
          <span style={{ opacity: on('big', 0.25) }}><Mark p={on('big', 0.8, 0.2)}>పెద్ద అప్పు</Mark></span> <span style={{ opacity: on('big', 0.25, 0.55) }}>తీసుకున్నారు”</span></Bd>
        <div style={{ height: 24 }} />{row('మొత్తం', on('total', 0.4), 0)}{row('వడ్డీ', on('rate', 0.4), 1)}
      </div>
    </div>
  </>;
};

export const SCENES: Record<string, Scene> = { paperOpen, theLord, kubera, amount, witnesses, treeWitness, bride, hundi, name, question, board, foot, later, beforeDawn, doors, leela, legend, madeUp, fourThings, newsCards, heapA, heapB, heapC, website };
const PUR = 'భవిష్యోత్తర పురాణ భాగం, అధ్యాయం 11 · దేవస్థానం సంస్కృత ముద్రణలు, 1960, 1991';
export const META: Record<string, SceneMeta> = {
  paperOpen: { story: true, src: PUR }, theLord: { story: true, src: PUR }, kubera: { story: true, src: PUR }, amount: { story: true, src: PUR }, witnesses: { story: true, src: PUR }, treeWitness: { story: true, src: PUR, nofade: true },
  bride: { story: true }, hundi: { recon: true }, name: { recon: true, nofade: true },
  question: {}, board: {}, foot: { src: PUR }, later: {}, beforeDawn: { recon: true }, doors: { recon: true },
  leela: { story: true }, legend: {}, madeUp: {}, fourThings: { recon: true },
  newsCards: {},
  heapA: { recon: true, src: 'టీవీ9 తెలుగు · 2026 డిసెంబరు 3' }, heapB: { recon: true, nofade: true, src: 'జస్ట్ తెలుగు · 2026 ఫిబ్రవరి 7' }, heapC: { recon: true, nofade: true, src: 'హెచ్ఎంటీవీ తెలుగు · 2026 అక్టోబరు 1' },
  website: { src: 'దేవస్థానం వెబ్ సైట్ · 2026 డిసెంబరు 28న చదివాం' },
};
