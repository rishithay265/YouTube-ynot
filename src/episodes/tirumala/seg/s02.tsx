import React from 'react';
import * as THREE from 'three';
import type { Scene, SceneMeta } from '../shell';
import { since } from '../shell';
import { Art, Bd, Box, C, Chip, Counter, FONT, Ground, H, Hd, Icon, LoanPaper, Mark, OldSheet, Paper, PlacesBoard, PlainCoin, Rv, Tag, Ui, Volume, W, WriteIn, backOut, clamp, easeOut, lerp, seeded, shadow, smooth } from '../kit';
import type { ArtId } from '../kit';
import { Dust, Floor, Glow, LampLight, Panel as Wall, Block, Stage3D, camPath, clamp01, handheld, mix, ss, DayLight } from '../three/base';
import type { Cam as Cam3, CamKey, V3 } from '../three/base';
import { DESK_STAGE, DeskTop, TREE_TANK, TreeTank, treeTankStage } from '../three/sets';
import { BrassTray, CoinPour, Diya, GheePot, LeafPlates, MangalaPlate, Marigold, PalmBundle, PalmLeafDeed, WeddingGoods, deedHead, leafRowX } from '../three/props';

// Segment 02: paragraphs 6..17: where it is in the Purana, and the story itself. The Lord, Padmavathi Devi, Shiva, Brahma and Kubera appear only
// in the paintings 05 and 23..26, moved by camera, light and layers; text never lies over a face or a hand.

// ── paintings: a camera with several keys, and light that sticks to places of the painting ───────────────────────────
type P3 = [number, number, number];
/** camera on a painting through keys [t, fx, fy, zoom]; smooth, starts and ends at rest */
const pan = (keys: [number, number, number, number][], t: number): P3 => camPath(keys.map(([a, x, y, z]) => ({ t: a, pos: [x, y, z] as V3, look: [0, 0, 0] as V3 })), t).pos as P3;
/** where a point (0..1, 0..1) of the painting lies on the frame under camera c */
const onArt = (c: P3, px: number, py: number): [number, number] => {
  const z = Math.max(1, c[2]); return [clamp(W / 2 - c[0] * W * z, W - W * z, 0) + px * W * z, clamp(H / 2 - c[1] * H * z, H - H * z, 0) + py * H * z];
};
const flick = (t: number, s = 0) => 1 + 0.07 * Math.sin(t * 7.3 + s) + 0.05 * Math.sin(t * 12.7 + s * 2.1) + 0.04 * Math.sin(t * 3.1 + s * 0.7);
const full: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: W, height: H };

/** Warm light added at a place of the painting (screen blend). */
const Lit: React.FC<{ c: P3; x: number; y: number; r: number; k: number; col?: string }> = ({ c, x, y, r, k, col = '255,196,98' }) => {
  if (k <= 0) return null; const [a, b] = onArt(c, x, y), R = r * W * c[2];
  return <div style={{ position: 'absolute', left: a - R, top: b - R, width: 2 * R, height: 2 * R, mixBlendMode: 'screen', background: `radial-gradient(circle, rgba(${col},${0.85 * k}) 0%, rgba(${col},${0.42 * k}) 28%, rgba(${col},${0.12 * k}) 58%, rgba(${col},0) 72%)` }} />;
};
/** A halo that breathes BEHIND a head: a ring of light that leaves the face itself untouched. */
const Halo: React.FC<{ c: P3; x: number; y: number; r: number; k: number; T: number }> = ({ c, x, y, r, k, T }) => {
  if (k <= 0) return null; const [a, b] = onArt(c, x, y), R = r * W * c[2] * (1 + 0.05 * Math.sin(T * 1.1)), q = k * (0.86 + 0.14 * Math.sin(T * 1.1));
  return <div style={{ position: 'absolute', left: a - R, top: b - R * 1.1, width: 2 * R, height: 2.2 * R, mixBlendMode: 'screen', background: `radial-gradient(closest-side, rgba(255,214,120,0) 38%, rgba(255,214,120,${0.55 * q}) 56%, rgba(255,190,90,${0.24 * q}) 72%, rgba(255,180,80,0) 100%)` }} />;
};
/** Everything away from one place of the painting falls into soft dusk. rx, ry are parts of the painting's width and height. */
const Dusk: React.FC<{ c: P3; x: number; y: number; rx: number; ry: number; k: number }> = ({ c, x, y, rx, ry, k }) => {
  const [a, b] = onArt(c, x, y);
  return <div style={{ ...full, background: `radial-gradient(ellipse ${rx * W * c[2]}px ${ry * H * c[2]}px at ${a}px ${b}px, rgba(22,10,4,0) 38%, rgba(22,10,4,${0.5 * k}) 78%, rgba(18,8,3,${0.8 * k}) 100%)` }} />;
};
/** Glints that come and go on a stretch of painted water. */
const Glints: React.FC<{ c: P3; T: number; box: [number, number, number, number]; n?: number; seed?: number }> = ({ c, T, box, n = 26, seed = 4 }) => {
  const g = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => ({ x: r(), y: r(), w: 14 + r() * 32, ph: r() * 6.28, v: 0.7 + r() * 0.9 })); }, [n, seed]);
  return <>{g.map((q, i) => { const o = Math.max(0, Math.sin(T * q.v + q.ph)) ** 5; if (o < 0.02) return null; const [a, b] = onArt(c, box[0] + q.x * (box[2] - box[0]) + 0.004 * Math.sin(T * 0.6 + q.ph), box[1] + q.y * (box[3] - box[1]));
    return <div key={i} style={{ position: 'absolute', left: a - q.w * c[2] / 2, top: b - 3, width: q.w * c[2], height: 5 * c[2], borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,250,222,0.95), rgba(255,236,180,0))', opacity: 0.75 * o, mixBlendMode: 'screen' }} />; })}</>;
};
/** circles on the frame round the faces of a painting, for layers that must keep off them */
const faces = (c: P3, l: [number, number, number][]): [number, number, number][] => l.map(([x, y, q]) => [...onArt(c, x, y), q * W * c[2]] as [number, number, number]);
/** Flower petals (or gold motes) in three depths, falling slowly. k: 0..1 how many are out. */
const PETAL = [['#ffd9e2', '#e77a99'], ['#fffdf2', '#e9d9ae'], ['#ffd873', '#e08a1c'], ['#ff9fb4', '#c93a5e']];
const Petals: React.FC<{ T: number; n?: number; k?: number; seed?: number; cols?: number[]; v?: number; off?: [number, number, number][] }> = ({ T, n = 26, k = 1, seed = 7, cols = [0, 1, 2, 3], v = 1, off = [] }) => {
  const g = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, (_, i) => ({ x: r(), y: r(), z: i % 9 === 8 ? 2.6 : i % 3 === 0 ? 1.35 : 0.8 + r() * 0.3, ph: r() * 6.28, s: 0.7 + r() * 0.6, c: PETAL[cols[Math.floor(r() * cols.length)]] })); }, [n, seed]); // eslint-disable-line
  return <div style={{ ...full, overflow: 'hidden', pointerEvents: 'none' }}>{g.map((q, i) => {
    const sp = (0.05 + 0.02 * q.s) * q.z * v, y = ((q.y + T * sp) % 1.2) - 0.1, x = q.x + 0.045 * Math.sin(T * 0.7 * q.s + q.ph) * q.z + 0.02 * Math.sin(T * 0.23 + q.ph), s = 17 * q.z * q.s, a = T * 46 * q.s + q.ph * 57 + 30 * Math.sin(T * 0.9 + q.ph), f = Math.cos(T * 1.5 * q.s + q.ph);
    const X = ((x % 1) + 1) % 1 * W, Y = y * H, away = off.reduce((m, [a, b, R]) => Math.min(m, clamp((Math.hypot(X + s * 0.7 - a, Y + s / 2 - b) - R) / 46)), 1);
    const o = clamp(k * n - i) * (q.z > 2 ? 0.55 : 0.95) * away; if (o <= 0.01) return null;
    return <div key={i} style={{ position: 'absolute', left: X, top: Y, width: s * 1.45, height: s, opacity: o, borderRadius: '78% 22% 72% 28% / 62% 40% 60% 38%', background: `linear-gradient(120deg, ${q.c[0]}, ${q.c[1]})`, transform: `rotate(${a}deg) scaleY(${0.28 + 0.72 * Math.abs(f)})`, filter: q.z > 2 ? 'blur(5px)' : q.z > 1.2 ? 'drop-shadow(0 4px 4px rgba(40,10,0,0.35))' : 'blur(0.6px)' }} />;
  })}</div>;
};
/** Gold motes; dir = drift in parts of the frame per second. */
const Motes: React.FC<{ T: number; n?: number; k?: number; dir?: [number, number]; seed?: number; s?: number }> = ({ T, n = 40, k = 1, dir = [0.006, -0.012], seed = 12, s = 1 }) => {
  const g = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => ({ x: r(), y: r(), s: 3 + r() * r() * 11, ph: r() * 6.28, v: 0.6 + r() * 0.9, a: 0.35 + r() * 0.65 })); }, [n, seed]);
  return <div style={{ ...full, overflow: 'hidden', mixBlendMode: 'screen' }}>{g.map((q, i) => { const x = (((q.x + T * dir[0] * q.v + 0.01 * Math.sin(T + q.ph)) % 1.1) + 1.1) % 1.1 - 0.05, y = (((q.y + T * dir[1] * q.v) % 1.1) + 1.1) % 1.1 - 0.05, S = q.s * 3 * s;
    return <div key={i} style={{ position: 'absolute', left: x * W - S / 2, top: y * H - S / 2, width: S, height: S, borderRadius: '50%', opacity: k * q.a * (0.62 + 0.38 * Math.sin(T * 2.1 * q.v + q.ph)), background: 'radial-gradient(circle, rgba(255,250,220,1) 0%, rgba(255,214,120,0.85) 16%, rgba(255,180,60,0.25) 42%, rgba(255,170,50,0) 70%)' }} />; })}</div>;
};
const PEEPAL = 'M0 0 C 26 -8 58 14 58 48 C 58 82 24 98 8 126 C 4 138 2 152 0 172 C -2 152 -4 138 -8 126 C -24 98 -58 82 -58 48 C -58 14 -26 -8 0 0 Z';
/** Soft shadows of peepal leaves that sway over the picture. */
const LeafShade: React.FC<{ T: number; k?: number; seed?: number; n?: number }> = ({ T, k = 0.3, seed = 3, n = 17 }) => {
  const g = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => ({ x: r() * W, y: r() * H, s: 1 + r() * 1.5, a: r() * 90 - 45, ph: r() * 6.28 })); }, [n, seed]);
  return <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ ...full, mixBlendMode: 'multiply', opacity: k, filter: 'blur(11px)' }}>{g.map((q, i) => <path key={i} d={PEEPAL} fill="#2a1c06" transform={`translate(${q.x + 16 * Math.sin(T * 0.5 + q.ph)} ${q.y + 8 * Math.sin(T * 0.37 + q.ph)}) rotate(${q.a + 9 * Math.sin(T * 0.8 + q.ph)}) scale(${q.s})`} />)}</svg>;
};
const Vig: React.FC<{ k?: number }> = ({ k = 0.5 }) => <div style={{ ...full, background: `radial-gradient(ellipse at 50% 46%, rgba(18,8,3,0) 48%, rgba(18,8,3,${k}) 100%)` }} />;
const Still: React.FC<{ id: ArtId; c: P3; dim?: number }> = ({ id, c, dim }) => <Art id={id} from={c} dim={dim} vig={0} />;

// ── words ────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** A name plate: a small line and a large one on a dark ground. */
const Plate: React.FC<{ p: number; top: string; big: string; s?: number; tag?: boolean; align?: 'left' | 'right' | 'center' }> = ({ p, top, big, s = 62, tag, align = 'left' }) => p <= 0 ? null : (
  <div style={{ display: 'inline-block', textAlign: align, padding: '16px 34px 16px', borderRadius: 14, background: 'rgba(24,12,6,0.86)', border: '1.5px solid rgba(231,178,74,0.65)', borderBottom: `5px solid ${C.gold}`, boxShadow: '0 14px 36px rgba(0,0,0,0.5)', opacity: clamp(p * 1.6), transform: `translateY(${(1 - easeOut(p)) * 26}px)`, whiteSpace: 'nowrap' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, justifyContent: align === 'center' ? 'center' : undefined }}><Ui s={40} c={C.cream} w={700}>{top}</Ui>{tag && <Tag k="rec" s={34} />}</div>
    <Hd s={s} c={C.goldHi} style={{ lineHeight: 1.45 }}>{big}</Hd>
  </div>
);
/** Large light words on a picture. */
const Say: React.FC<{ p: number; s?: number; c?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ p, s = 76, c = C.cream, style, children }) => (
  <Rv p={p}><Hd s={s} c={c} style={{ textShadow: `${shadow}, 0 0 40px rgba(20,8,0,0.7)`, lineHeight: 1.34, ...style }}>{children}</Hd></Rv>
);
const out = (a: number, b: number) => Math.min(a, 1 - b);
/** 1, falling to 0 in the last 0.3 s of a beat: words leave before the cross-fade, so that none of them lies over the Lord in the next shot. */
const tail = (d: number, t: number) => clamp((d - t - 0.03) / 0.3);
const Words: React.FC<{ d: number; t: number; children: React.ReactNode }> = ({ d, t, children }) => <div style={{ ...full, opacity: tail(d, t) }}>{children}</div>;

// ── joins ────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** A scene that goes down to one plain dark colour in its last `o` seconds and/or comes up from it in its first `i` seconds (with nofade in
 *  META, so that the player adds no cross-fade). Next to a divine figure nothing of another picture may ever show through. Same as in s03. */
const DARK0 = '#1B110A';
const Down: React.FC<{ t: number; d: number; i?: number; o?: number }> = ({ t, d, i = 0, o = 0 }) => {
  const a = Math.max(i > 0 ? 1 - smooth(t / i) : 0, o > 0 ? smooth((t - d + o + 0.04) / o) : 0);
  return a > 0 ? <div style={{ ...full, background: DARK0, opacity: a }} /> : null;
};
const dip = (S: Scene, i: number, o: number): Scene => (sp) => <><S {...sp} /><Down t={sp.t} d={sp.d} i={i} o={o} /></>;
/** The player's source strip, drawn by the scene itself where it may only appear after a while. */
const Source: React.FC<{ p: number; children: React.ReactNode }> = ({ p, children }) => p <= 0 ? null : (
  <div style={{ position: 'absolute', left: 56, bottom: 26, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(24,14,8,0.84)', borderRadius: 8, padding: '6px 20px 5px 14px', borderLeft: `5px solid ${C.gold}`, opacity: p }}>
    <Icon k="doc" s={30} c={C.goldHi} /><div style={{ fontFamily: FONT.ui, fontWeight: 500, fontSize: 25, color: C.cream, lineHeight: 1.4, whiteSpace: 'nowrap' }}>{children}</div>
  </div>
);

// ── a palm-leaf strip in 2D: abstract strokes only ───────────────────────────────────────────────────────────────────
const strokesOf = (w: number, rows: number, seed: number, y0: number, dy: number) => { const r = seeded(seed), o: string[] = []; for (let k = 0; k < rows; k++) { let x = 54; const end = w - 60 - (k === rows - 1 ? r() * w * 0.3 : 0); while (x < end) { const y = y0 + k * dy, q = r(), s = dy * 0.3;
  o.push(q < 0.35 ? `M${x.toFixed(1)} ${y} q${s} ${-s * 1.3} ${s * 1.5} 0 q${-s * 0.7} ${s} ${-s * 1.2} ${s * 0.2}` : q < 0.65 ? `M${x.toFixed(1)} ${y - s * 0.6} q${s * 1.6} ${-s * 0.4} ${s * 1.3} ${s * 0.8} q${-s} ${s * 0.6} ${-s * 0.3} ${-s * 0.5}` : `M${x.toFixed(1)} ${y + s * 0.4} q${s * 0.4} ${-s * 1.6} ${s * 1.2} ${-s * 0.5} l${s * 0.4} ${s * 0.5}`); x += dy * (q > 0.9 ? 1.05 : 0.62); } } return o.join(' '); };
const Strip: React.FC<{ w: number; h: number; rows?: number; seed?: number; lit?: number; marks?: number }> = ({ w, h, rows = 2, seed = 1, lit = 0, marks = 0.72 }) => {
  const d = React.useMemo(() => strokesOf(w, rows, seed, h / (rows + 1) + h * 0.03, h / (rows + 1)), [w, h, rows, seed]);
  const e = h * 0.1, path = `M8 ${e} Q ${w * 0.25} 0 ${w * 0.5} ${e * 0.5} T ${w - 10} ${e} L ${w} ${h * 0.5} L ${w - 10} ${h - e} Q ${w * 0.7} ${h} ${w * 0.5} ${h - e * 0.5} T 8 ${h - e} L 0 ${h * 0.5} Z`;
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', filter: `drop-shadow(0 10px 14px rgba(0,0,0,0.5)) ${lit > 0 ? `drop-shadow(0 0 ${26 * lit}px rgba(255,200,90,${0.8 * lit}))` : ''}` }}>
    <defs><linearGradient id={`st${seed}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0d79a" /><stop offset="0.5" stopColor="#dcb76f" /><stop offset="1" stopColor="#b98d47" /></linearGradient></defs>
    <path d={path} fill={`url(#st${seed})`} stroke="#6d4717" strokeWidth={2} />
    {[0.22, 0.44, 0.7, 0.86].map((q) => <path key={q} d={`M14 ${h * q} Q ${w * 0.5} ${h * q - 5} ${w - 14} ${h * q + 2}`} stroke="#8d642a" strokeWidth={1.2} opacity={0.35} fill="none" />)}
    <path d={path} fill="#fff1c0" opacity={0.42 * lit} />
    <path d={d} stroke="#4a2a0d" strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={marks} />
    <circle cx={30} cy={h / 2} r={8} fill="#2c190a" />
  </svg>;
};

// ── 3D helpers ───────────────────────────────────────────────────────────────────────────────────────────────────────
const cam3 = (k: CamKey[], t: number, a = 0.15): Cam3 => handheld(camPath(k, t), t, a);
const project = (cam: Cam3, p: V3): [number, number] => {
  const f = new THREE.Vector3(...cam.look).sub(new THREE.Vector3(...cam.pos)).normalize(), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f), d = new THREE.Vector3(...p).sub(new THREE.Vector3(...cam.pos)), k = H / 2 / Math.tan(((cam.fov ?? 40) * Math.PI) / 360) / d.dot(f);
  return [W / 2 + d.dot(r) * k, H / 2 - d.dot(u) * k];
};

// ── p6 ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
const hills: Scene = ({ t, d, T, on }) => {
  const c = pan([[-1.2, 0.3, 0.78, 1.34], [d + 1.6, 0.4, 0.3, 1.16]], t);
  const mist = (y: number, v: number, k: number, s: number) => { const [, b] = onArt(c, 0, y); return <div style={{ position: 'absolute', left: -500 + ((T * v + s) % 500), top: b - 120, width: W + 1000, height: 240, opacity: k, filter: 'blur(18px)', background: 'radial-gradient(420px 70px at 18% 50%, rgba(255,250,238,0.9), rgba(255,250,238,0) 100%), radial-gradient(520px 60px at 44% 60%, rgba(255,250,238,0.8), rgba(255,250,238,0) 100%), radial-gradient(460px 74px at 70% 44%, rgba(255,250,238,0.85), rgba(255,250,238,0) 100%), radial-gradient(400px 60px at 92% 60%, rgba(255,250,238,0.7), rgba(255,250,238,0) 100%)' }} />; };
  return <>
    <Still id="01_hills_dawn" c={c} />
    {mist(0.56, 22, 0.55, 0)}{mist(0.7, 36, 0.6, 210)}{mist(0.86, 58, 0.45, 90)}
    <Lit c={c} x={0.16} y={0.33} r={0.3} k={0.4 + 0.3 * smooth(t / d)} col="255,220,150" />
    <Box x={0} y={0} w={W} h={H} style={{ background: `linear-gradient(90deg, rgba(40,18,6,${0.55 * on('title')}) 0%, rgba(40,18,6,0) 62%)` }} />
    <Box x={110} y={300}><Say p={on('title', 0.6)} s={132} c={C.goldHi}>శ్రీనివాస కల్యాణం</Say><Say p={on('not', 0.5)} s={70}>ఒక్క పురాణంలో లేదు</Say></Box>
  </>;
};
const FAN = 15;
const volume: Scene = ({ t, T, on }) => {
  const open = smooth(on('sfx_paper', 1.4)), g = smooth(on('gather', 0.8)), two = smooth(on('two', 0.8)), v = on('varaha', 0.7), b = on('bhav', 0.7), bk = on('book', 0.7);
  const px = 560, py = 540, zoom = 1 + 0.012 * Math.sin(T * 0.4);
  const leaf = (i: number) => {
    const m = i === 6 ? v : i === 8 ? b : 0, sel = i === 6 || i === 8, a = (i - 7) * 7.4 * open * (1 - 0.18 * g) + (sel ? 0 : Math.sign(i - 7) * 7 * two), dx = sel ? 60 * two : -40 * two;
    const A = sel ? lerp(a, i === 6 ? -7.5 : 7.5, two) + 0.35 * Math.sin(T * 0.7 + i) : a + 0.5 * Math.sin(T * 0.7 + i), hh = 112;
    return <div key={i} style={{ position: 'absolute', left: px, top: py - hh / 2, width: 1120, height: hh, transformOrigin: '0 50%', transform: `rotate(${A}deg) translateX(${lerp(-1100, 60, open) + dx}px) scale(${1 + 0.04 * easeOut(m)})`, filter: sel ? undefined : `brightness(${1 - 0.55 * two})`, zIndex: sel ? 3 : 1 }}>
      <Strip w={1120} h={hh} seed={i + 1} lit={m * (0.85 + 0.15 * Math.sin(T * 2))} marks={sel ? 0.72 - 0.66 * easeOut(m) : 0.7} />
      {sel && m > 0 && <div style={{ position: 'absolute', left: 250, top: -2, width: 850, height: hh, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><WriteIn p={m} s={i === 6 ? 74 : 70}>{i === 6 ? 'వరాహ పురాణం' : 'భవిష్యోత్తర పురాణం'}</WriteIn></div>}
    </div>;
  };
  return <div style={{ ...full, isolation: 'isolate' }}>{/* its own stack: the box with zIndex must fade with the scene */}
    <Ground t={T} tone="teak" lx={lerp(0.5, 0.3, open)} ly={0.5} />
    <div style={{ ...full, transformOrigin: '355px 540px', transform: `translateX(${605 * (1 - open)}px) scale(${zoom + 0.02 * (t / 12) + (0.16 + 0.02 * t) * (1 - open)})` }}>
      <div style={{ ...full, clipPath: 'polygon(575px -900px, 2600px -900px, 2600px 2200px, 575px 2200px)', opacity: clamp(open * 12) }}>{Array.from({ length: FAN }, (_, i) => i).filter((i) => i !== 6 && i !== 8).map(leaf)}{leaf(6)}{leaf(8)}</div>
      <div style={{ position: 'absolute', left: 120, top: 235, width: 470, height: 610, perspective: 1800, zIndex: 5, opacity: clamp(t / 0.35), transform: `translateX(${(1 - easeOut(t / 0.8)) * -90}px)` }}>
        <div style={{ position: 'absolute', left: 14, top: 14, width: 452, height: 596, borderRadius: 8, background: 'repeating-linear-gradient(90deg, #EBD9B2 0px, #EBD9B2 3px, #C2A56e 4px)', boxShadow: '0 30px 60px rgba(0,0,0,0.6)' }} />
        <div style={{ position: 'absolute', inset: 0, transformOrigin: '0 50%', transform: `rotateY(${-26 * open}deg)`, borderRadius: '8px 16px 16px 8px', overflow: 'hidden', background: C.maroon, boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0 2px, rgba(0,0,0,0.05) 2px 4px), linear-gradient(115deg, rgba(255,240,205,0.3), rgba(255,240,205,0) 45%, rgba(0,0,0,0.3))' }} />
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 46, background: 'linear-gradient(90deg, rgba(0,0,0,0.4), rgba(255,255,255,0.14) 55%, rgba(0,0,0,0.42))' }} />
          <div style={{ position: 'absolute', left: 66, right: 22, top: 24, bottom: 24, border: '3px solid rgba(231,178,74,0.6)', borderRadius: 8 }} />
          <div style={{ position: 'absolute', left: 82, right: 36, top: 160, padding: '26px 0 30px', textAlign: 'center', background: '#F6E8C6', boxShadow: '0 3px 8px rgba(0,0,0,0.5), inset 0 0 0 5px #F6E8C6, inset 0 0 0 7px rgba(90,50,12,0.55)' }}><Hd s={70} c={C.ink}>వేంకటాచల</Hd><Hd s={70} c={C.maroon}>మాహాత్మ్యం</Hd></div>
        </div>
      </div>
    </div>
    <Box x={660} y={866} w={1200} style={{ textAlign: 'center' }}><Chip p={out(on('sfx_paper', 0.5, 0.85), on('two', 0.3))} s={52}>అనేక పురాణాల భాగాలు కలిపి ఉంటాయి</Chip></Box>
    <Box x={640} y={150}><Say p={on('two', 0.5)} s={62}>వాటిలో ముఖ్యమైనవి</Say></Box>
    {bk > 0 && <Box x={1010} y={758} style={{ display: 'flex', alignItems: 'center', gap: 30, opacity: clamp(bk * 1.6), transform: `translateY(${(1 - easeOut(bk)) * 60}px)`, zIndex: 6, background: 'rgba(24,14,8,0.84)', border: '1.5px solid rgba(231,178,74,0.6)', borderRadius: 16, padding: '14px 36px 14px 26px' }}>
      <Volume b={{ year: '1981', lang: 'దేవస్థానం', kind: 'చరిత్ర' }} w={124} /><div><Ui s={44} c={C.cream} w={700}>దేవస్థానం ప్రచురించిన</Ui><Ui s={44} c={C.cream} w={700} style={{ marginBottom: 8 }}>చరిత్ర గ్రంథం చెప్పేది</Ui><Tag k="rec" s={32} p={clamp(bk * 2 - 1)} /></div>
    </Box>}
  </div>;
};

// ── p7 ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Rice grains and gold falling in front of the picture. */
const GrainRain: React.FC<{ T: number; k: number }> = ({ T, k }) => {
  const g = React.useMemo(() => { const r = seeded(31); return Array.from({ length: 74 }, (_, i) => ({ x: r(), y: r(), z: 0.6 + r() * 1.1, ph: r() * 6.28, gold: i % 6 === 0 })); }, []);
  return <div style={{ ...full, overflow: 'hidden', opacity: k }}>{g.map((q, i) => { const y = ((q.y + T * 0.3 * q.z) % 1.15) - 0.08, x = q.x + 0.01 * Math.sin(T + q.ph), s = (q.gold ? 26 : 9) * q.z, f = Math.abs(Math.cos(T * 3.2 * q.z + q.ph));
    return <div key={i} style={{ position: 'absolute', left: x * W, top: y * H, width: q.gold ? s : s * 2.3, height: q.gold ? s : s * 0.72, borderRadius: '50%', background: q.gold ? 'radial-gradient(circle at 35% 30%, #fff3c0, #f0b93c 45%, #9a5f10)' : 'linear-gradient(180deg, #fffdf2, #dccda2)', transform: `rotate(${q.gold ? 20 * Math.sin(q.ph) : T * 90 + q.ph * 57}deg) scaleY(${q.gold ? 0.25 + 0.75 * f : 1})`, boxShadow: '0 3px 6px rgba(40,10,0,0.35)', filter: q.z > 1.45 ? 'blur(2px)' : undefined }} />; })}</div>;
};
const goods: Scene = ({ t, d, T, on }) => {
  const c = pan([[-1, 0.3, 0.24, 1.5], [3.2, 0.6, 0.44, 1.26], [d + 1.5, 0.64, 0.56, 1.14]], t), sk = on('skanda', 0.6);
  return <>
    <Still id="09_wedding_goods" c={c} /><Lit c={c} x={0.36} y={0.8} r={0.2} k={0.3 * flick(T)} />
    <Box x={0} y={0} w={W} h={H} style={{ background: `linear-gradient(270deg, rgba(34,5,3,0.94) 0%, rgba(34,5,3,0.86) 34%, rgba(34,5,3,0.5) 45%, rgba(34,5,3,0) 60%)`, opacity: smooth((t - 1) / 1.6) }} />
    <GrainRain T={T} k={on('quote', 0.8) * (1 - 0.35 * sk)} /><Vig k={0.35} />
    <Box x={1190} y={250 - 70 * smooth(sk)} w={674}>
      <Rv p={clamp((t - 1.6) / 0.5)}><Chip s={46}>వరాహ పురాణ భాగం</Chip></Rv>
      <div style={{ height: 14 }} />
      <Say p={on('quote', 0.6)} s={96} c={C.goldHi}>“ధనంతో,</Say><Say p={on('quote', 0.6, 0.6)} s={96} c={C.goldHi}>ధాన్యంతో</Say><Say p={on('quote', 0.6, 1.2)} s={96}>నింపాడు”</Say>
      <div style={{ height: 34 }} />
      {sk > 0 && <Rv p={sk}><Chip s={46}>స్కాంద పురాణ భాగం</Chip></Rv>}
      <Say p={on('same', 0.45)} s={72}>అదే మాట</Say>
    </Box>
    <Box x={90} b={140}><Tag k="rec" p={on('quote', 0.4, 0.9)} s={38} /></Box>
  </>;
};
const search: Scene = ({ t, d, T, on }) => {
  const none = on('none', 0.5), still = smooth(on('still', 1)), bx = lerp(-160, 1800, smooth((t - 0.3) / 2.5)), run = 1 - on('none', 0.4);
  const page = (y: number, lab: string, seed: number) => <div style={{ position: 'absolute', left: 110, top: y, width: 1700, height: 204, transform: `translateX(${(1 - easeOut(t / 0.7)) * (seed === 21 ? -120 : 120)}px) rotate(${(seed === 21 ? -0.4 : 0.3) + 0.12 * Math.sin(T * 0.6 + seed)}deg)`, opacity: clamp(t / 0.4) }}>
    <Strip w={1700} h={204} rows={4} seed={seed} lit={0.25 + 0.45 * still} />
    <div style={{ position: 'absolute', left: 60, top: -62 }}><Chip s={44}>{lab}</Chip></div>
  </div>;
  return <>
    <Ground t={T} tone="desk" lx={0.5} ly={0.3} />
    <div style={{ ...full, transform: `scale(${1 + 0.025 * (t / d)})`, transformOrigin: '50% 30%' }}>
      {page(194, 'వరాహ పురాణ భాగం', 21)}{page(476, 'స్కాంద పురాణ భాగం', 34)}
      {/* words were looked up here and there; not every line was read */}{Array.from({ length: 12 }, (_, i) => { const q = on('words', 0.3, i * 0.13) * (1 - still); return q <= 0 ? null : <div key={i} style={{ position: 'absolute', left: 220 + ((i * 617) % (((i * 7) % 4) === 3 ? 900 : 1400)), top: (i % 2 ? 476 : 194) + 21 + 41 * ((i * 7) % 4), width: 96 + (i * 37) % 70, height: 40, borderRadius: 8, background: 'rgba(255,190,40,0.42)', border: '3px solid #b5651a', opacity: q, transform: `scale(${1.35 - 0.35 * easeOut(q)})`, boxShadow: '0 0 22px rgba(255,205,90,0.8)' }} />; })}
      {run > 0 && <div style={{ opacity: run }}>
        <div style={{ position: 'absolute', left: bx - 110, top: 150, width: 220, height: 570, mixBlendMode: 'screen', background: 'radial-gradient(closest-side, rgba(255,240,180,0.95), rgba(255,205,100,0.45) 55%, rgba(255,190,80,0))' }} />
        <svg width={260} height={260} viewBox="0 0 150 150" style={{ position: 'absolute', left: bx - 100, top: 300 + 130 * Math.sin(t * 2.6), filter: 'drop-shadow(0 12px 14px rgba(0,0,0,0.5))' }}><circle cx={60} cy={60} r={46} fill="rgba(255,248,220,0.2)" stroke={C.goldHi} strokeWidth={8} /><path d="M95 95 L134 134" stroke="#5B3513" strokeWidth={15} strokeLinecap="round" /></svg>
      </div>}
    </div>
    <Box x={110} y={740} w={1700} style={{ textAlign: 'center' }}>{none <= 0 && <Chip p={on('loan', 0.4)} s={62}><span style={{ color: C.goldHi }}>అప్పు</span> అన్న మాట ఉందా?</Chip>}</Box>
    <Box x={110} y={712} w={1700}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 34 }}><Say p={none} s={84} c={C.goldHi}>మాకు కనిపించలేదు</Say><Tag k="unk" p={on('none', 0.4, 0.5)} s={38} /></div>
      <div style={{ display: 'flex', gap: 30, whiteSpace: 'nowrap', marginTop: 8 }}><Say p={on('words', 0.5)} s={82}>పదాలు వెతికి చూశాం</Say><Say p={on('verses', 0.5)} s={82}>· ప్రతి శ్లోకమూ చదవలేదు</Say></div>
    </Box>
  </>;
};

// ── p8 the bundle opens ──────────────────────────────────────────────────────────────────────────────────────────────
const bundle: Scene = ({ t, d, T, on }) => {
  const c = cam3([{ t: -1.5, pos: [-0.4, 0.2, 0.46], look: [0, 0.02, 0.0], fov: 34 }, { t: 4, pos: [-0.12, 0.27, 0.46], look: [-0.03, 0.035, 0.02], fov: 34 }, { t: d + 1.2, pos: [0.1, 0.25, 0.43], look: [0.03, 0.03, 0.05], fov: 34 }], t);
  return <>
    <Stage3D shadows {...DESK_STAGE} q={0.65} exposure={1.45} cam={c}>
      <DeskTop t={t} things={false} day={0.35} lamp={0.8} lampBody={false} lampAt={[-0.42, 0, 0.16]} shadow="lamp" beam={0.3} />
      <PalmBundle open={clamp01((t - 0.3) / 3.2)} slip={clamp01((t - 3.6) / 2)} position={[0, 0.002, 0]} />
      <Glow pos={[0, 0.05, 0.12]} size={0.5} color="#ffcf78" opacity={0.13 * ss(4, 6, t)} depthTest={false} />
      <Dust t={t} centre={[0, 0.2, 0]} size={[1, 0.4, 0.6]} count={70} mote={0.0024} light={[-0.3, 0.25, 0.1]} reach={0.6} />
    </Stage3D>
    <Box x={90} y={128}><Say p={on('part', 0.6)} s={86} c={C.goldHi}>భవిష్యోత్తర పురాణ భాగం</Say><Say p={on('sfx_paper', 0.5)} s={74}>అధ్యాయం 11</Say></Box>
    <Box x={90} y={866} style={{ display: 'flex', alignItems: 'center', gap: 24 }}><Chip p={on('print', 0.5)} s={46}>ముద్రించింది: దేవస్థానం</Chip><Tag k="rec" p={on('print', 0.4, 0.4)} s={36} /></Box>
    <PlacesBoard compact t={T} p={t / 0.5} focus={0} say={{ i: 0, text: 'పత్రం దొరికింది', p: on('found', 0.5, 0.4) }} rows={[{ s: 'found', from: 'wait', p: on('found', 0.9) }, { s: 'wait' }, { s: 'wait' }]} />
  </>;
};

// ── p9 the guests, and Shiva's advice ────────────────────────────────────────────────────────────────────────────────
const ROWS = leafRowX(4);
const hungry: Scene = ({ t, d, T, on }) => {
  const c = cam3([{ t: -1, pos: [-0.62, 0.62, 1.0], look: [-0.15, 0.26, -1.6], fov: 42 }, { t: d + 1, pos: [0.3, 0.86, -1.1], look: [0.02, 0.38, -4.4], fov: 40 }], t, 0.4);
  const hz = project(c, [c.pos[0] + (c.look[0] - c.pos[0]) * 400, 0, -900])[1], z = 1.5;   // the hills of the feast painting stand on the 3D horizon
  return <>
    <div style={{ ...full, background: '#efcf9c' }}><div style={{ position: 'absolute', left: -W * (z - 1) * (0.42 + 0.1 * (t / d)), top: hz + 16 - 0.3 * H * z, width: W * z, height: H * z, filter: 'blur(1.6px) saturate(0.95)' }}><div style={{ transform: `scale(${z})`, transformOrigin: '0 0', width: W, height: H, position: 'relative' }}><Art id="08_feast_rows" vig={0} /></div></div>
      <div style={{ ...full, background: `linear-gradient(180deg, rgba(255,226,170,0.05) 0px, rgba(247,214,160,0.3) ${hz - 60}px, #ecc48f ${hz + 14}px)` }} /></div>
    <Stage3D shadows q={0.6} exposure={0.92} env="day" bg="none" fog={['#ecc48f', 6, 30]} vignette={0.35} cam={c}>
      <DayLight azimuth={-128} elevation={21} intensity={1.1} sky={0.7} color="#ffd79c" castShadow target={[0, 0, -2.4]} area={5} />
      <Floor size={[60, 90]} mat="stoneFloor" position={[0, 0, -30]} receiveShadow /><LeafPlates food={false} rows={4} length={36} fill={mix(0.07, 1, smooth((t + 0.3) / 6))} />
      {/* what is ready for the guests: water pots, lamps and flowers in the lanes between the rows */}
      {([[ROWS[3] + 0.95, -2.5], [ROWS[3] + 1.0, -4.6], [0.1, -5.6], [-0.1, -9.5]] as [number, number][]).map(([x0, q], i) => <group key={q} position={[x0, 0, 0]}>
        <GheePot full={false} scale={2.1} position={[0.17 * (i % 2 ? 1 : -1), 0, q]} rotation={[0, i, 0]} /><GheePot full={false} scale={1.5} position={[0.17 * (i % 2 ? 1 : -1) + 0.34, 0, q + 0.16]} rotation={[0, i + 2, 0]} />
        {i < 3 && <group scale={1.8} position={[-0.34, 0, q + 0.45]}><Diya t={T + i} /></group>}
      </group>)}
      {[-2.6, -4.4, -6.8].map((q, i) => <group key={q} scale={1.9} position={[0, 0, q]}><Diya t={T + i * 2} /></group>)}
      {[ROWS[0] - 0.36, ROWS[3] + 0.36].map((x, k) => Array.from({ length: 34 }, (_, i) => <Marigold key={`${k}${i}`} color={(['orange', 'yellow', 'orange', 'red'] as const)[i % 4]} scale={2.1} position={[x + 0.05 * Math.sin(i * 0.9 + k), 0.012, 0.4 - i * 0.17]} rotation={[0.2 * Math.sin(i * 3), i * 1.7, 0]} />))}
    </Stage3D>
    <div style={{ ...full, mixBlendMode: 'screen', background: `linear-gradient(118deg, rgba(255,214,140,${0.3 + 0.05 * Math.sin(T * 0.7)}) 0%, rgba(255,214,140,0) 42%)` }} />
    <Petals T={T} n={22} seed={33} cols={[2, 2, 0, 1]} k={0.9} />
    <Words d={d} t={t}>
      <Box x={0} y={560} w={W} h={520} style={{ background: 'linear-gradient(0deg, rgba(30,14,4,0.8), rgba(30,14,4,0))', opacity: Math.max(on('before', 0.5), on('hunger')) }} />
      {on('hunger', 0.3) < 1 && <Box x={90} y={790}><div style={{ opacity: 1 - on('hunger', 0.3) }}><Say p={on('before', 0.5)} s={84}>పెళ్లికి బయలుదేరే ముందే</Say></div></Box>}
      <Box x={90} y={730}><Say p={on('hunger', 0.5)} s={112} c={C.goldHi}>అతిథులకు ఆకలి</Say><Say p={on('feed', 0.5)} s={64}>వాళ్లకు భోజనం పెట్టాలి</Say></Box>
      <Box r={70} y={866}><Tag k="rec" p={on('hunger', 0.4, 0.5)} s={36} /></Box>
    </Words>
  </>;
};
const advice: Scene = (sp) => {
  const { t, d, T, on, bt } = sp, sh = bt.cues.shiva - bt.s, q1 = bt.cues.q1 - bt.s;
  // one unbroken move, never so close that Brahma, Shiva or the Lord is cut by an edge of the frame: a little nearer for Shiva, then wide
  const c = pan([[-1, 0.572, 0.385, 1.27], [sh - 0.05, 0.566, 0.38, 1.29], [sh + 1.6, 0.54, 0.37, 1.35], [q1 - 0.95, 0.54, 0.37, 1.35], [q1 + 0.8, 0.553, 0.43, 1.25], [d + 1.5, 0.56, 0.47, 1.19]], t);
  const a = smooth(on('shiva', 1.4)), w = smooth(on('q1', 1.7, -0.9));
  return <>
    <Still id="26_shiva_advice" c={c} />
    <Dusk c={c} x={lerp(lerp(0.605, 0.42, a), 0.5, w)} y={0.4} rx={lerp(0.6, 0.55, w)} ry={1} k={0.4} />
    <Halo c={c} x={0.612} y={0.245} r={0.085} k={0.75 - 0.35 * a + 0.3 * w} T={T} /><Halo c={c} x={0.405} y={0.225} r={0.08} k={0.75 * a} T={T + 2} />
    <Motes T={T} n={26} k={0.55} /><Petals T={T} n={13} seed={9} cols={[1, 2]} k={0.9} off={faces(c, [[0.415, 0.25, 0.06], [0.605, 0.27, 0.06], [0.26, 0.34, 0.08]])} /><Vig k={0.4} />
    <Box r={56} y={836} style={{ transform: 'scale(0.87)', transformOrigin: '100% 0' }}><Plate p={out(on('said', 0.5), on('shiva', 0.3, -0.1))} top="స్వామి అన్నారు" big="తన దగ్గర ధనం లేదని" s={62} tag /></Box>
    <Words d={d} t={t}><Paper x={1392} y={124} w={472} p={out(on('q1', 0.5, 0.62), on('q2', 0.3, -0.1))} pad="26px 34px 20px" from="R" rot={0.5}><Ui s={40} c={C.red} w={800}>పరమశివుడి సలహా</Ui><Bd s={54} w={700} style={{ lineHeight: 1.45 }}>“మొదలుపెట్టిన పెళ్లిని పూర్తి <Mark p={on('q1', 0.6, 1.4)}>చేయాల్సిందే.”</Mark></Bd></Paper>
    <Paper x={1372} y={118} w={492} p={on('q2', 0.55)} pad="26px 34px 24px" from="R" rot={-0.4}><Ui s={40} c={C.red} w={800}>పరమశివుడి సలహా</Ui><Bd s={64} w={700} style={{ lineHeight: 1.42 }}>“ధనం లేకపోతే</Bd><div style={{ fontFamily: FONT.head, fontSize: 76, lineHeight: 1.36, color: C.maroon, whiteSpace: 'nowrap' }}><Mark p={on('loan', 0.6)}>అప్పు చేయాలి.”</Mark></div></Paper>
    <Box r={70} y={880}><Tag k="rec" s={36} p={on('q1', 0.4, 1)} /></Box></Words>
    <Source p={on('q1', 0.4)}>{PUR}</Source>
  </>;
};

// ── p10 aside, to the west of the tank ───────────────────────────────────────────────────────────────────────────────
const aside: Scene = ({ t, d, T, on }) => {
  const c = pan([[-1.2, 0.53, 0.41, 1.22], [d + 1.2, 0.552, 0.42, 1.165]], t);   // Kubera stays whole at the left edge
  return <><Still id="24_kubera_bows" c={c} /><Glints c={c} T={T} box={[0.0, 0.62, 0.2, 0.82]} n={14} /><Glints c={c} T={T} box={[0.33, 0.62, 0.62, 0.78]} n={26} seed={8} />
    <Dusk c={c} x={0.62} y={0.45} rx={0.75} ry={1} k={0.75 * smooth(on('away', 1.3))} /><Halo c={c} x={0.752} y={0.225} r={0.105} k={0.4 + 0.5 * on('away', 1.2)} T={T} /><LeafShade T={T} k={0.16} /><Vig k={0.45} /></>;
};
const tank: Scene = ({ t, d, T, on }) => {
  const c = cam3([{ t: -1, pos: [8.2, 2.5, 5.9], look: [-12, 0.1, 1.0], fov: 44 }, { t: d + 1.2, pos: [6.4, 2.1, 5.5], look: [-13, 0.7, 0.8], fov: 44 }], t, 0.4);
  return <>
    <Stage3D shadows {...treeTankStage('dawn')} q={0.6} cam={c}><TreeTank t={T} time="dawn" glow={0.25} /></Stage3D>
    {[0].map((i) => <div key={i} style={{ position: 'absolute', left: -400 + ((T * (16 + 12 * i)) % 300), top: 420 + 90 * i, width: W + 800, height: 190, opacity: 0.28, filter: 'blur(24px)', background: 'radial-gradient(620px 60px at 24% 50%, rgba(255,240,220,0.9), rgba(255,240,220,0)), radial-gradient(700px 56px at 66% 50%, rgba(255,240,220,0.85), rgba(255,240,220,0))' }} />)}
    <div style={{ ...full, mixBlendMode: 'soft-light', background: `radial-gradient(1500px 1000px at 78% 30%, rgba(255,214,130,${0.46 + 0.04 * Math.sin(T)}), rgba(255,170,90,0.17) 60%, rgba(255,150,90,0))` }} /><Petals T={T} n={9} cols={[1, 2]} k={0.7} seed={41} />
    <Words d={d} t={t}><Box x={90} y={866}><Chip p={on('west', 0.6)} s={56}>స్వామి పుష్కరిణికి <span style={{ color: C.goldHi }}>పడమర</span> · రావి చెట్టు దగ్గర</Chip></Box></Words>
  </>;
};

// ── p11 "all this wealth is Yours" ───────────────────────────────────────────────────────────────────────────────────
const yours: Scene = ({ t, d, T, on }) => {
  const c = pan([[-1, 0.52, 0.42, 1.17], [3.1, 0.54, 0.44, 1.11], [d + 2, 0.55, 0.455, 1.05]], t), n = smooth(on('nide', 1.4)), q2 = on('q2', 0.4);
  return <>
    <Still id="24_kubera_bows" c={c} /><Glints c={c} T={T} box={[0.33, 0.62, 0.62, 0.78]} n={24} seed={8} />
    <Lit c={c} x={0.53} y={0.88} r={0.13} k={0.3 * flick(T)} />
    <Dusk c={c} x={0.6} y={0.5} rx={0.7} ry={1} k={0.28 - 0.03 * n} /><Halo c={c} x={0.285} y={0.36} r={0.085} k={0.45 * (1 - n)} T={T} />
    <Lit c={c} x={0.885} y={0.2} r={0.1} k={0.3 * n} col="255,205,120" /><Halo c={c} x={0.752} y={0.225} r={0.11} k={n} T={T} />
    <Motes T={T} n={34} k={0.7 * n} dir={[0.014, -0.012]} />
    <Box x={0} y={0} w={W} h={430} style={{ background: 'linear-gradient(180deg, rgba(30,14,4,0.86) 0%, rgba(30,14,4,0.62) 55%, rgba(30,14,4,0) 100%)', WebkitMaskImage: 'linear-gradient(90deg, #000 45%, transparent 70%)', maskImage: 'linear-gradient(90deg, #000 45%, transparent 70%)', opacity: on('q', 0.6) }} />
    <Vig k={0.42} />
    <Box x={90} y={122}><div style={{ display: 'flex', gap: 26, alignItems: 'center' }}><Rv p={on('q', 0.4)}><Ui s={44} c={C.goldHi} w={800} style={{ textShadow: shadow }}>కుబేరుడి మాట</Ui></Rv><Tag k="rec" p={on('q', 0.4, 0.4)} s={32} /></div></Box>
    <Box x={90} y={172}>{q2 < 1 && <div style={{ opacity: 1 - q2 }}><Say p={on('q', 0.55)} s={86}>“ఈ ధనమంతా <span style={{ color: C.goldHi }}>నీదే స్వామీ.”</span></Say></div>}</Box>
    <Box x={90} y={180}><Say p={on('q2', 0.5, 0.2)} s={62}>“నేను నీ ధనాన్ని కాపాడుతున్నవాడిని మాత్రమే.”</Say></Box>
  </>;
};
const lender: Scene = ({ t, d, T, on }) => {
  const q = on('q', 0.6);
  return <>
    <Ground t={T} tone="maroon" lx={0.5} ly={0.55} dust={20} />
    <div style={{ ...full, transform: `scale(${1 + 0.05 * (t / d)})`, opacity: tail(d, t) }}>
      <div style={{ ...full, WebkitMaskImage: 'radial-gradient(circle at 960px 590px, transparent 210px, #000 520px)', maskImage: 'radial-gradient(circle at 960px 590px, transparent 210px, #000 520px)' }}>{Array.from({ length: 28 }, (_, i) => <div key={i} style={{ position: 'absolute', left: W / 2 - 3, top: 590 - 760, width: 6, height: 760, transformOrigin: '50% 100%', transform: `rotate(${i * (360 / 28) + T * 3}deg)`, background: 'linear-gradient(0deg, rgba(255,205,110,0.5), rgba(255,205,110,0) 82%)', opacity: 0.95 * easeOut(q), filter: 'blur(3px)' }} />)}</div>
      <Box x={0} y={250} w={W} style={{ textAlign: 'center' }}><Say p={clamp((t - 0.38) / 0.45)} s={66}>అప్పు ఇచ్చేవాడి మొదటి మాట:</Say></Box>
      <Box x={0} y={420} w={W} style={{ textAlign: 'center', transform: `scale(${0.9 + 0.1 * backOut(q)})` }}><Say p={q} s={206} c={C.goldHi}>“ఇది నీ సొమ్మే”</Say></Box>
    </div>
    <Motes T={T} n={54} k={0.5 + 0.5 * q} dir={[0.0, -0.05]} />
  </>;
};

// ── p12 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const kali: Scene = ({ t, d, T, on }) => {
  const c = pan([[-0.8, 0.73, 0.34, 1.7], [d + 1, 0.56, 0.48, 1.08]], t);
  return <>
    <Still id="05_kubera" c={c} /><div style={{ ...full, background: 'linear-gradient(90deg, rgba(60,8,6,0.8) 0%, rgba(60,8,6,0.62) 26%, rgba(60,8,6,0) 52%)', opacity: 0.35 + 0.65 * smooth((t - 1) / 1.4) }} /><Lit c={c} x={0.12} y={0.1} r={0.36} k={0.12 + 0.03 * Math.sin(T * 0.9)} col="255,214,130" />
    {[[0.56, 0.76], [0.585, 0.715], [0.6, 0.82], [0.888, 0.8]].map(([x, y], i) => <Lit key={i} c={c} x={x} y={y} r={0.055} k={0.4 * flick(T, i * 2)} />)}
    <Motes T={T} n={30} k={0.75} dir={[-0.012, -0.008]} /><Vig k={0.4} /><Down t={t} d={d} i={0.4} o={0.3} />{/* the words are short: they stay lit while the picture goes down */}
    <Box x={110} y={360} style={{ opacity: clamp((d - t - 0.03) / 0.13) }}><Rv p={on('q', 0.4)}><Ui s={46} c={C.cream} w={800} style={{ textShadow: shadow }}>అయినా కుబేరుడు అడిగాడు:</Ui></Rv><Say p={on('q', 0.55, 0.1)} s={138} c={C.goldHi}>“ఇది కలియుగం.”</Say><Tag k="rec" p={on('q', 0.4, 0.5)} s={36} /></Box>
  </>;
};
const blank: Scene = ({ t, d, on }) => {
  const c = cam3([{ t: -0.8, pos: [0.0, 0.52, 0.56], look: [0.0, 0, 0.07], fov: 34 }, { t: d + 1, pos: [-0.13, 0.15, 0.42], look: [0.0, 0.035, 0.07], fov: 32 }], t, 0.1);
  return <>
    <Stage3D shadows {...DESK_STAGE} q={0.7} exposure={1.5} cam={c}>
      <DeskTop t={t} things={false} day={0} lamp={0.9} shadow="lamp" lampAt={[-0.36, 0, -0.06]} beam={0} />
      <PalmLeafDeed write={0} stylus={0} curl={0.35} position={[0, 0.002, 0.08]} />
      <Dust t={t} centre={[0, 0.15, 0]} size={[0.8, 0.3, 0.4]} count={60} mote={0.0022} light={[-0.3, 0.2, 0]} reach={0.5} />
    </Stage3D>
    <Box x={0} y={0} w={W} h={470} style={{ background: 'linear-gradient(180deg, rgba(12,6,2,0.8), rgba(12,6,2,0))' }} />
    <Box x={0} y={126} w={W} style={{ textAlign: 'center' }}><Rv p={clamp((t - 0.38) / 0.4)}><Ui s={48} c={C.goldHi} w={800} style={{ textShadow: shadow }}>యుగ ధర్మం ప్రకారం</Ui></Rv><Say p={on('q', 0.5)} s={84}>“నువ్వు <span style={{ color: C.goldHi }}>పత్రం రాసి ఇస్తే</span> ధనం ఇస్తాను.”</Say></Box>
  </>;
};

// ── p13 the Lord writes ──────────────────────────────────────────────────────────────────────────────────────────────
const writes: Scene = ({ t, d, T, on, bt }) => {
  const b = bt.cues.brahma - bt.s, l = bt.cues.lord - bt.s, kb = smooth(on('brahma', 1.3)), kl = smooth(on('lord', 1.6));
  const c = pan([[-1, 0.5, 0.5, 1.02], [b - 0.5, 0.49, 0.48, 1.08], [b + 1.4, 0.482, 0.46, 1.115], [l + 0.1, 0.483, 0.46, 1.12], [l + 2.4, 0.53, 0.44, 1.2], [d + 2, 0.53, 0.44, 1.21]], t);
  return <>
    <Still id="23_loan_deed" c={c} />
    <Glints c={c} T={T} box={[0.02, 0.5, 0.15, 0.7]} n={14} /><Glints c={c} T={T} box={[0.275, 0.5, 0.325, 0.68]} n={10} seed={6} /><Glints c={c} T={T} box={[0.89, 0.5, 1, 0.72]} n={12} seed={7} />
    <LeafShade T={T} k={0.26 - 0.1 * kl} />
    <Dusk c={c} x={0.51} y={0.5} rx={0.9 - 0.1 * kl} ry={1.1} k={0.25 + 0.1 * kl} />
    <Halo c={c} x={0.5} y={0.31} r={0.1 + 0.022 * kl} k={0.55 - 0.2 * kb + 0.45 * kl} T={T} /><Halo c={c} x={0.202} y={0.37} r={0.125} k={0.75 * kb * (1 - kl)} T={T} />
    <Lit c={c} x={0.53} y={0.72} r={0.085} k={0.3 * kl * flick(T * 0.6)} col="255,220,140" />
    <Motes T={T} n={36} k={0.35 + 0.5 * kl} /><Petals T={T} n={11} seed={15} cols={[0, 1]} k={0.95} v={0.8} off={faces(c, [[0.5, 0.34, 0.07], [0.205, 0.42, 0.07], [0.695, 0.23, 0.045], [0.81, 0.36, 0.055], [0.53, 0.7, 0.12]])} /><Vig k={0.5} />
    <Box x={76} y={122}><Chip p={out(on('brahma', 0.5, 0.35), on('lord', 0.4))} s={48}>మాటలు చెప్పింది: <span style={{ color: C.goldHi }}>బ్రహ్మదేవుడు</span></Chip></Box>
    <Box x={76} y={97}><Tag k="rec" s={30} p={on('lord', 0.4, 1)} /></Box><Box x={76} y={160}><Chip p={on('lord', 0.6, 0.6)} s={44}>స్వయంగా రాసినవారు: <span style={{ color: C.goldHi }}>శ్రీనివాసుడు</span></Chip></Box>
  </>;
};
const whoWrote: Scene = ({ t, d, T, on }) => {
  const v = smooth(on('verse', 0.7)), w = on('wrote', 0.6), bk = on('book', 1.5), turn = Math.sin(Math.PI * smooth(bk)), near = lerp(1.1, 1.27, smooth(t / 6.6));   // a slow push in on the one card, let go when the verse comes
  return <>
    <Ground t={T} tone="teak" lx={lerp(0.5, 0.72, v)} ly={0.45} /><LeafShade T={T} k={0.5} seed={5} />
    <div style={{ ...full, transform: `scale(${lerp(near, 1 + 0.02 * (t / d), v)}) translateX(${-14 * v}px)` }}>
      {v > 0 && <div style={{ position: 'absolute', left: 900, top: 90, width: 1020, height: 860, background: 'radial-gradient(closest-side, rgba(255,205,100,0.5), rgba(255,190,80,0))', opacity: v * (0.85 + 0.15 * Math.sin(T * 2)) }} />}
      <Paper x={110 + 445 * (1 - v)} y={214} w={810} h={620} p={clamp((t - 0.36) / 0.55)} from="L" rot={-0.5} pad="40px 50px">
        <Box r={44} y={40} style={{ transformOrigin: '50% 50%', transform: `perspective(900px) translateY(${10 * turn}px) rotateY(${-34 * turn}deg) rotate(${3 - 3 * easeOut(bk)}deg) scale(${1 + 0.14 * turn})` }}><Volume b={{ year: '2025', lang: 'ఇంగ్లీషు', kind: 'కథనం' }} c="#2C6268" w={170} /></Box>
        <Hd s={64} c="#2C6268"><Mark p={on('y2025', 0.7)}>2025 పుస్తకం</Mark></Hd><div style={{ height: 16 }} /><Ui s={48} c={C.inkSoft}><Mark p={on('eng', 0.7)}>ఇంగ్లీషు కథనం</Mark></Ui>
        <div style={{ height: 72 }} />
        <Rv p={clamp((t - 0.8) / 0.4)} hold><Bd s={76} w={700}>బ్రహ్మ రాశాడు</Bd><Ui s={42} c={C.inkSoft} style={{ marginTop: 10 }}>అని చెబుతుంది</Ui></Rv>
      </Paper>
      {v > 0 && <Paper x={1000} y={214} w={810} h={620} p={on('verse', 0.55, 0.3)} from="R" rot={0.4} pad="40px 50px" style={{ boxShadow: `0 26px 60px rgba(0,0,0,0.5), 0 0 0 5px ${C.gold}, 0 0 ${60 + 40 * w}px rgba(255,205,100,${0.5 + 0.3 * w})` }}>
        <Hd s={64} c={C.maroon}>శ్లోకం ప్రకారం</Hd>
        <div style={{ position: 'relative', height: 112, marginTop: 14 }}><Strip w={700} h={100} rows={2} seed={41} lit={0.3 + 0.5 * w} /></div>
        <div style={{ height: 32 }} />
        <Rv p={on('said', 0.45)} hold><Bd s={76} w={700}>బ్రహ్మ చెప్పాడు</Bd></Rv>
        <Rv p={w} hold><div style={{ fontFamily: FONT.head, fontSize: 96, lineHeight: 1.45, color: C.maroon, whiteSpace: 'nowrap' }}><Mark p={on('wrote', 0.7, 0.2)}>స్వామి రాశారు</Mark></div></Rv>
        <Box r={40} y={36}><Tag k="rec" s={34} p={on('said', 0.4)} /></Box>
      </Paper>}
    </div>
  </>;
};

// ── p14 the paper ────────────────────────────────────────────────────────────────────────────────────────────────────
const NARROW = { who: 'శ్రీనివాసుడు' };
const leafObject: Scene = ({ t, d, T, on }) => {
  const w = clamp01(0.42 + 0.13 * t), h = deedHead(w, 5);
  const c = cam3([{ t: -1, pos: [-0.16, 0.13, 0.25], look: [0.06, 0.012, 0.075], fov: 32 }, { t: d + 1, pos: [-0.03, 0.2, 0.3], look: [0.1, 0.005, 0.07], fov: 32 }], t, 0.08);
  return <>
    <Stage3D shadows {...DESK_STAGE} q={0.75} exposure={1.55} cam={c}>
      <DeskTop t={t} things={false} day={0} lamp={0.85} shadow="lamp" lampAt={[-0.3, 0, -0.08]} beam={0} />
      <PalmLeafDeed write={w} lines={5} stylus={0} curl={0.3} position={[0, 0.002, 0.08]} />
      <Glow pos={[h[0], h[1] + 0.006, h[2] + 0.08]} size={0.05} color="#ffe2a0" opacity={0.6} depthTest={false} /><Glow pos={[h[0], h[1] + 0.01, h[2] + 0.08]} size={0.13} color="#ffb850" opacity={0.2} depthTest={false} />
      <Dust t={t} centre={[0, 0.15, 0]} size={[0.8, 0.3, 0.4]} count={60} mote={0.0022} light={[-0.3, 0.2, 0]} reach={0.5} />
    </Stage3D>
    <Box x={W * 0.42} y={0} w={W * 0.58} h={H} style={{ background: 'linear-gradient(90deg, rgba(14,7,3,0), rgba(14,7,3,0.7) 45%)', opacity: on('sfx_paper', 0.6) }} />
    <LoanPaper w={800} x={1040} rot={0.4 + 0.1 * Math.sin(T * 0.6)} p={on('sfx_paper', 0.7, -0.1)} v={NARROW} hl={on('who') > 0 ? 'who' : undefined} fp={{ who: on('who', 0.8) }} />
  </>;
};
/** Little emblems that explain the field being read. */
const Emblem: React.FC<{ p: number; T: number; k: 'pot' | 'moon' | 'coin' | 'beads'; u?: number }> = ({ p, T, k, u = 1 }) => p <= 0 ? null : (
  <div style={{ position: 'absolute', left: 1652, top: 0, width: 212, height: 212, opacity: clamp(p * 1.6), transform: `scale(${0.7 + 0.3 * backOut(p)}) translateY(${5 * Math.sin(T * 1.1)}px)` }}>
    <svg width={212} height={212} viewBox="-106 -106 212 212" style={{ overflow: 'visible', filter: 'drop-shadow(0 12px 20px rgba(0,0,0,0.55))' }}>
      <defs><radialGradient id="s2em" cx="0.4" cy="0.3" r="0.9"><stop offset="0" stopColor={k === 'moon' ? '#28406a' : '#5a2430'} /><stop offset="1" stopColor={k === 'moon' ? '#0c1428' : '#22090f'} /></radialGradient><linearGradient id="s2au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffeaa8" /><stop offset="0.45" stopColor="#e7b24a" /><stop offset="1" stopColor="#8f5a12" /></linearGradient><radialGradient id="s2mn" cx="0.4" cy="0.35" r="0.8"><stop offset="0" stopColor="#fffdf0" /><stop offset="1" stopColor="#e8d9a4" /></radialGradient></defs>
      <circle r={100} fill="url(#s2em)" stroke="#e7b24a" strokeWidth={4} />
      {k === 'pot' && <g><path d="M-38 -18 C -74 6 -62 66 0 68 C 62 66 74 6 38 -18 Z" fill="url(#s2au)" stroke="#5b3208" strokeWidth={3} /><ellipse cy={-22} rx={44} ry={11} fill="#6b3d0c" stroke="#5b3208" strokeWidth={3} />{[-26, -9, 9, 26, -17, 0, 17, -8, 9].map((x, i) => <ellipse key={i} cx={x} cy={i < 4 ? -26 : i < 7 ? -38 : -49} rx={13} ry={8} fill="url(#s2au)" stroke="#7a4a0c" strokeWidth={2} />)}<path d="M-46 20 Q 0 38 46 20" stroke="#7a4a0c" strokeWidth={4} fill="none" /></g>}
      {k === 'moon' && <g>{[[-66, -30], [-50, 48], [62, 34], [40, -62], [-20, -74], [72, -8]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.6} fill="#fff" opacity={0.5 + 0.5 * Math.sin(T * 2 + i * 2)} />)}<circle r={52} fill="#33476c" /><path d={`M0 -52 A 52 52 0 0 1 0 52 A ${Math.max(0.1, 52 * Math.abs(1 - u))} 52 0 0 0 0 -52 Z`} fill="url(#s2mn)" /></g>}
      {k === 'coin' && <foreignObject x={-70} y={-70} width={140} height={140}><div style={{ transform: `scaleX(${0.35 + 0.65 * Math.abs(Math.cos(T * 1.3))})` }}><PlainCoin d={138} /></div></foreignObject>}
      {k === 'beads' && Array.from({ length: 23 }, (_, i) => { const a = -2.36 + (i / 22) * 4.72 - Math.PI / 2 + Math.PI, last = i === 22, on = u * 23 > i; return <circle key={i} cx={Math.sin(a + Math.PI / 2 + 0) * 64} cy={-Math.cos(a + Math.PI / 2) * 64} r={last ? 13 + 2 * Math.sin(T * 3) * u : 5.4} fill={last ? (u >= 1 ? '#fff0b8' : '#7a4a20') : on ? '#e7b24a' : '#6b3a30'} style={last && u >= 1 ? { filter: 'drop-shadow(0 0 10px #ffd070)' } : undefined} />; })}
    </svg>
  </div>
);
const paper: Scene = ({ t, d, T, on }) => {
  const ks = ['date', 'sum', 'term'] as const; let row = 1; for (const k of ks) row += smooth(on(k, 0.8));
  const grow = smooth(t / 1.1), coins = out(on('rama', 0.5), on('term', 0.35)), tl = (row - 2.6) / 2.6;
  const hl = on('term') > 0 ? 'term' : on('sum') > 0 ? 'sum' : on('date') > 0 ? 'date' : 'lender';
  const date = 0.175 * on('kali', 0.6) + 0.425 * on('vilambi', 1.2) + 0.4 * on('vaisakha', 1.1), term = 0.34 * on('wed', 1.2) + 0.41 * on('end', 0.9) + 0.25 * on('interest', 0.7);
  const ly = 170 + 122 + 98 * (row + 0.5);
  return <>
    <Ground t={T} tone="desk" lx={0.35} ly={lerp(0.35, 0.65, (row - 1) / 3)} /><LeafShade T={T} k={0.55} seed={11} />
    <div style={{ ...full, perspective: 2600, perspectiveOrigin: '45% 50%' }}>
      <div style={{ ...full, transformOrigin: '900px 540px', transform: `translate(${lerp(284, 0, grow)}px, ${-22 * tl}px) scale(${lerp(0.95, 1.0, grow) + 0.025 * (t / d)}) rotateX(${2.6 * tl}deg) rotateY(${1.4 * Math.sin(T * 0.35)}deg)` }}>
        <LoanPaper x={190} y={160} rot={-0.35} hl={hl} fp={{ who: 1, lender: 0.55 * on('lender', 0.7) + 0.45 * on('kubera', 0.6), date, sum: 0.64 * on('rama', 1.1) + 0.36 * on('sfx_coin', 0.6), term }} />
        <div style={{ position: 'absolute', left: 190, top: ly - 150, width: 1400, height: 300, mixBlendMode: 'soft-light', background: 'radial-gradient(closest-side, rgba(255,244,190,0.95), rgba(255,230,150,0))' }} />
        {coins > 0 && <div style={{ position: 'absolute', left: 250, top: 686, width: 1290, height: 226, borderRadius: 20, background: 'linear-gradient(100deg, #2a0f0a, #4a1a12 55%, #260c08)', border: `3px solid ${C.gold}`, boxShadow: '0 24px 50px rgba(0,0,0,0.6)', opacity: clamp(coins * 1.6), transform: `translateY(${(1 - easeOut(coins)) * 40}px)`, display: 'flex', alignItems: 'center', gap: 40, padding: '0 40px', boxSizing: 'border-box' }}>
          <div style={{ position: 'relative', width: 270, height: 150, flex: 'none' }}>{[0, 1, 2].map((i) => <div key={i} style={{ position: 'absolute', left: i * 66, top: 4 + 6 * Math.sin(T * 1.6 + i), transform: `scale(${backOut(on('rama', 0.5, 0.12 * i))})` }}><PlainCoin d={138} /></div>)}</div>
          <div><Ui s={46} c={C.cream}>రామ ముద్ర ఉన్న నిష్కాలు</Ui>{on('sfx_coin') > 0 && <div style={{ height: 134, marginTop: -2 }}><Counter to={1400000} p={on('sfx_coin', 0.75)} s={122} /></div>}</div>
        </div>}
      </div>
    </div>
    <Box x={0} y={300}><Emblem k="pot" T={T} p={out(on('lender', 0.5), on('date', 0.3))} /><Emblem k="moon" T={T} p={out(on('date', 0.5, 0.2), on('sum', 0.3))} u={0.22 * on('date', 0.9, 0.3) + 0.78 * on('vaisakha', 1.4)} /><Emblem k="coin" T={T} p={out(on('sum', 0.5, 0.2), on('term', 0.3))} /><Emblem k="beads" T={T} p={on('term', 0.5, 0.2)} u={on('wed', 2.2)} /></Box>
    <Box r={64} y={58}><Tag k="rec" s={36} p={clamp((t - 0.8) / 0.4)} /></Box>
  </>;
};
const Seal: React.FC<{ p: number; k: 'brahma' | 'shiva' }> = ({ p, k }) => {
  return <div style={{ width: 52, height: 52, flex: 'none', opacity: clamp(p * 3), transform: `scale(${1 + 0.7 * (1 - easeOut(p))})` }}><svg width={52} height={52} viewBox="-50 -50 100 100" style={{ overflow: 'visible' }}>
    <g>
      <path d="M0 -46 C 22 -48 44 -34 44 -8 C 50 16 34 44 8 45 C -18 50 -44 36 -46 8 C -50 -20 -28 -46 0 -46 Z" fill="#a3221c" stroke="#6d120e" strokeWidth={2} /><circle r={33} fill="none" stroke="#6d120e" strokeWidth={4} /><circle r={33} cx={-1.5} cy={-1.5} fill="none" stroke="#e06a58" strokeWidth={1.6} />
      {k === 'brahma' ? [0, 90, 180, 270].map((a) => <path key={a} d="M0 -4 C 11 -11 10 -23 0 -28 C -10 -23 -11 -11 0 -4 Z" transform={`rotate(${a})`} fill="#7d1712" stroke="#ec8a76" strokeWidth={1.4} />) : <g fill="none" stroke="#ec8a76" strokeWidth={3.4} strokeLinecap="round"><path d="M0 26 V-26 M-15 -20 C -15 0 15 0 15 -20" /><path d="M-9 12 H9" /></g>}
    </g></svg></div>;
};
const witnesses: Scene = ({ t, d, T, on }) => {
  const c = pan([[-1, 0.3, 0.5, 1.07], [d + 1, 0.72, 0.5, 1.06]], t), m = smooth(on('w2', 1.1, -0.25)), nm = (p: number, s: string) => <Rv p={p} dx={-14} dy={0}><Bd s={36} w={900} c="#3A1C0A" style={{ whiteSpace: 'nowrap', lineHeight: 1.3 }}>{s}</Bd></Rv>;
  return <>
    <Still id="23_loan_deed" c={c} /><Glints c={c} T={T} box={[0.89, 0.5, 1, 0.72]} n={12} seed={7} /><LeafShade T={T} k={0.2} />
    <Dusk c={c} x={lerp(0.36, 0.6, m)} y={0.42} rx={0.6} ry={1} k={0.35} />
    <Halo c={c} x={0.202} y={0.37} r={0.125} k={1 - m} T={T} /><Halo c={c} x={0.693} y={0.205} r={0.08} k={m} T={T} /><Motes T={T} n={24} k={0.5} />
    {/* the two names stand on the leaves, in the free corner above Brahma's crowns: nothing lies on Them */}
    <div style={{ position: 'absolute', left: 64, top: 100, width: 560, height: 122, transform: `translateX(${(1 - easeOut(t / 0.5)) * -60}px)`, opacity: clamp(t / 0.3) }}><OldSheet w={560} h={122} seed={14} style={{ filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.5))' }} />
      <div style={{ position: 'absolute', left: 26, top: 0, height: 122, display: 'flex', alignItems: 'center' }}><Hd s={42} c={C.maroon} style={{ marginTop: 8 }}>సాక్షులు</Hd></div>
      {(['w1', 'w2'] as const).map((k, i) => <div key={k} style={{ position: 'absolute', left: 184, top: 7 + 54 * i, height: 54, display: 'flex', alignItems: 'center', gap: 14 }}><Seal k={i ? 'shiva' : 'brahma'} p={on(k, 0.3)} />{nm(on(k, 0.4), i ? 'త్రినేత్రుడైన శివుడు' : 'చతుర్ముఖ బ్రహ్మ')}</div>)}
    </div>
  </>;
};
const treeKing: Scene = (sp) => {
  const { t, d, T, on } = sp, s = since(sp, 'raja') + 0.5;
  const c = cam3([{ t: -1, pos: [-13.3, 1.25, 2.6], look: [-17.2, 5.4, -0.2], fov: 54 }, { t: d + 1, pos: [-13.9, 1.6, 1.5], look: [-17.0, 7.9, 0.1], fov: 56 }], t, 0.4), u = clamp(s / 2.9);
  return <>
    <Stage3D shadows {...treeTankStage('day')} q={0.6} exposure={0.95} cam={c}><TreeTank t={T} time="day" wind={0.7} mirror={false} /></Stage3D>
    <div style={{ ...full, mixBlendMode: 'screen', background: `radial-gradient(900px 700px at ${62 + 2 * Math.sin(T)}% 12%, rgba(255,240,180,${0.4 + 0.08 * Math.sin(T * 1.7)}), rgba(255,240,180,0))` }} />
    <Box x={0} y={480} w={W} h={600} style={{ background: 'linear-gradient(0deg, rgba(8,18,6,0.85), rgba(8,18,6,0))' }} />
    {s > 0 && u < 1 && <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={full}><defs><linearGradient id="s2lf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f0ea96" /><stop offset="0.45" stopColor="#a3c04a" /><stop offset="1" stopColor="#4f7a26" /></linearGradient><linearGradient id="s2lf2" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#24400e" stopOpacity="0.45" /><stop offset="0.5" stopColor="#24400e" stopOpacity="0.06" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.16" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>
      <g transform={`translate(${1290 + 300 * u + 520 * u * u + 90 * Math.sin(s * 2.3)} ${-190 + 1010 * u}) rotate(${-14 + 30 * Math.sin(s * 2.3 + 0.9)}) scale(${1.0 + 0.18 * u})`} style={{ filter: 'drop-shadow(0 0 12px rgba(255,236,150,0.55)) drop-shadow(0 16px 14px rgba(0,0,0,0.35))' }}><g transform={`scale(${0.72 + 0.28 * Math.cos(s * 2.6)} 1)`}><path d="M0 0 Q 4 -22 -9 -40" stroke="#93903e" strokeWidth={5} fill="none" strokeLinecap="round" /><path d={PEEPAL} fill="url(#s2lf)" /><path d={PEEPAL} fill="url(#s2lf2)" /><path d="M0 2 V150 M0 24 Q 22 14 42 16 M0 48 Q 26 40 48 46 M0 72 Q 22 68 40 78 M0 24 Q -22 14 -42 16 M0 48 Q -26 40 -48 46 M0 72 Q -22 68 -40 78" stroke="#f4f6c4" strokeWidth={2} fill="none" opacity={0.75} strokeLinecap="round" /></g></g></svg>}
    <Box x={90} y={610}><div style={{ display: 'flex', alignItems: 'center', gap: 26 }}><Rv p={clamp((t - 0.38) / 0.4)}><Ui s={52} c={C.cream} w={800} style={{ textShadow: shadow }}>మూడో సాక్షి</Ui></Rv><Tag k="rec" s={34} p={on('raja', 0.4, 0.4)} /></div><Say p={on('raja', 0.5)} s={134} c={C.goldHi}>అశ్వత్థ రాజం</Say></Box>
    <Box x={90} y={866}><Say p={on('king', 0.45)} s={70} style={{ whiteSpace: 'nowrap' }}>రావి చెట్లకు రాజు</Say></Box>
  </>;
};

// ── p15 the money goes back, and the wedding goods ───────────────────────────────────────────────────────────────────
const pour: Scene = ({ t, d, on, bt }) => {
  const stop = bt.cues.none - bt.s, c = cam3([{ t: -1, pos: [-0.34, 0.2, 0.54], look: [-0.09, 0.06, 0.04], fov: 36 }, { t: d + 1, pos: [0.02, 0.25, 0.5], look: [-0.075, 0.04, 0.04], fov: 36 }], t, 0.12);
  return <>
    <Stage3D shadows {...DESK_STAGE} q={0.65} exposure={1.5} envIntensity={0.8} envRot={t * 9} cam={c}>
      <DeskTop t={t} things={false} day={0.15} lamp={1} shadow="lamp" lampBody={false} lampAt={[0.32, 0, 0.12]} beam={0} />
      <BrassTray r={0.135} position={[0.04, 0.002, 0.04]} />
      <CoinPour u={clamp01((t + 0.9) / (stop + 1.2))} count={420} from={[0.09, 0.46, 0.02]} to={[0.04, 0.009, 0.04]} spread={0.085} fall={0.45 / (stop + 1.2)} />
      <Glow pos={[0.04, 0.07, 0.04]} size={0.55} color="#ffc460" opacity={0.3 + 0.25 * ss(stop, stop + 0.6, t)} depthTest={false} />
    </Stage3D>
    <Box x={0} y={0} w={W} h={H} style={{ background: 'linear-gradient(90deg, rgba(14,7,3,0.78) 0%, rgba(14,7,3,0.5) 32%, rgba(14,7,3,0) 56%)' }} />
    <Box x={90} y={270} w={860}><Say p={clamp((t - 0.8) / 0.5)} s={74}>ఆ ధనం స్వామి దగ్గర</Say><Say p={on('ask', 0.5)} s={74}>ఎంతసేపు ఉంది?</Say><div style={{ height: 30 }} /><Say p={on('none', 0.45)} s={122} c={C.goldHi}>“ఉండనే లేదు.”</Say><Tag k="rec" s={36} p={on('none', 0.4, 0.4)} /></Box>
  </>;
};
const giveBack: Scene = ({ t, d, T, on }) => {
  const c = pan([[-0.8, 0.542, 0.4, 1.21], [0.9, 0.544, 0.405, 1.19], [d + 0.9, 0.55, 0.42, 1.13]], t), k = smooth((t - 0.6) / 2.2);
  return <>
    <Still id="24_kubera_bows" c={c} /><Glints c={c} T={T} box={[0.33, 0.62, 0.62, 0.78]} n={24} seed={8} />
    <Dusk c={c} x={lerp(0.68, 0.54, k)} y={0.44} rx={0.62} ry={1} k={0.4} /><Halo c={c} x={0.752} y={0.225} r={0.11} k={1 - 0.4 * k} T={T} /><Lit c={c} x={0.335} y={0.57} r={0.1} k={0.5 * k} /><Lit c={c} x={0.53} y={0.88} r={0.12} k={0.35 * flick(T)} />
    <Motes T={T} n={70} k={0.95} dir={[-0.16, 0.055]} s={1.25} /><Vig k={0.45} />
    <Box x={530} y={858}><Chip p={on('back', 0.5, 0.75)} s={58}>మళ్లీ <span style={{ color: C.goldHi }}>కుబేరుడి చేతికే</span></Chip></Box>
  </>;
};
const GOODS: { n: string; at: V3 }[] = [{ n: 'బియ్యం', at: [-0.45, 0.5, -0.26] }, { n: 'పప్పులు', at: [0.24, 0.3, -0.27] }, { n: 'బెల్లం', at: [0.79, 0.2, -0.22] }, { n: 'నెయ్యి', at: [0.72, 0.24, 0.16] }, { n: 'బట్టలు', at: [-0.66, 0.17, 0.36] }, { n: 'తాంబూలం', at: [-0.08, 0.06, 0.2] }, { n: 'కర్పూరం', at: [0.27, 0.06, 0.31] }, { n: 'మంగళ సూత్రం', at: [0.09, 0.05, 0.47] }];
const shopping: Scene = ({ t, d, T, on, bt }) => {
  const at = (k: string) => bt.cues[k] - bt.s, n = GOODS.slice(1, 7).reduce((a, _, i) => a + on(`g${i + 2}`, 0.75, -0.18), t > at('g1') - 0.42 ? 1 : 0), drop = 1.7 * (1 - on('g1', 0.85, -0.42)) ** 3, qo = 1 - on('g1', 0.28, -0.62), m = on('g8', 0.62, -0.1), me = easeOut(m), lit = on('g8', 0.5, 0.35), e = smooth(on('end', 1));
  const c = cam3([{ t: -1, pos: [-1.0, 0.95, 1.7], look: [-0.25, 0.08, 0.0], fov: 38 }, { t: at('g2'), pos: [-0.35, 0.85, 1.42], look: [-0.05, 0.12, -0.08], fov: 38 }, { t: at('g4'), pos: [0.5, 0.82, 1.5], look: [0.5, 0.1, -0.02], fov: 37 }, { t: at('g5') + 0.3, pos: [-0.2, 0.8, 1.5], look: [-0.25, 0.08, 0.1], fov: 38 }, { t: at('g8') + 0.5, pos: [0.13, 0.6, 1.08], look: [0.14, 0.02, 0.44], fov: 24 }, { t: at('end') - 0.7, pos: [0.12, 0.61, 1.07], look: [0.14, 0.02, 0.45], fov: 23 }, { t: at('end') + 1.1, pos: [0.22, 0.98, 2.0], look: [0.02, 0.33, 0.02], fov: 38 }, { t: d + 0.8, pos: [0.3, 1.0, 2.06], look: [0.02, 0.34, 0.02], fov: 38 }], t, 0.25);
  return <>
    <Stage3D cam={c} shadows exposure={1.85} q={0.65}><LampLight pos={[-0.9, 1.35, 1.0]} t={t} castShadow intensity={0.95} flame={false} />
      <Wall size={[9, 4.5]} mat="stone" position={[0, 2.25, -1.1]} receiveShadow /><Floor size={[9, 7]} mat="stoneFloor" position={[0, 0, 2.4]} receiveShadow />
      <WeddingGoods n={0} />
      {/* the rice sacks come down from above the frame; they have landed before the next item moves */}
      {n > 0 && <WeddingGoods n={n} spread={false} position={[0, drop, 0]} />}
      {/* the mangala sutra comes last, from the front edge, and lies on a bed of dark red kumkum so that the thread and its two gold discs are seen */}
      {m > 0 && <group position={[0.09, 0.006 + 0.05 * Math.sin(Math.PI * me) * (1 - me), 0.47 + 0.62 * (1 - me)]} rotation={[0, -0.5 * (1 - me), 0]}>
        <MangalaPlate glow={0.35 * lit} /><mesh position={[0, 0.0084, 0.006]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.95, 1]} receiveShadow><circleGeometry args={[0.083, 48]} /><meshStandardMaterial color="#5a0709" roughness={0.95} /></mesh>
        <pointLight position={[0.05, 0.16, 0.12]} color="#ffdf9a" intensity={0.12 * lit} distance={0.5} decay={1.6} />
      </group>}<Dust t={t} light={[-0.9, 1.35, 1]} centre={[0, 0.7, 0]} size={[2.4, 1.2, 1.4]} count={110} mote={0.006} /></Stage3D>
    <Petals T={T} n={24} k={0.25 + 0.75 * e} cols={[2, 2, 1, 0]} seed={22} />
    {/* a new full-frame layer on every frame: the renderer must repaint all of it, so no faded label can stay behind */}
    <div key={Math.round(T * 30)} style={{ ...full, background: 'rgba(0,0,0,0.004)' }}>{GOODS.map((g, i) => { const p = on(`g${i + 1}`, 0.35, i === 7 ? 0.42 : i === 0 ? 0.14 : 0), nx = i < 7 ? on(`g${i + 2}`, 0.2, -0.1) : on('end', 0.3, -0.6); if (p <= 0 || nx >= 1) return null; const [x, y] = project(c, g.at), lx = i === 7 ? x + 640 : clamp(x, 260, W - 270), ly = i === 7 ? y + 30 : Math.max(170, y - 130);
      return <React.Fragment key={g.n}><svg width={W} height={H} style={{ ...full, opacity: 1 - nx }}><line x1={x} y1={y - 6} x2={i === 7 ? lx - 250 : lx} y2={lerp(y - 6, i === 7 ? ly : ly + 36, easeOut(p))} stroke="rgba(20,8,2,0.7)" strokeWidth={8} /><line x1={x} y1={y - 6} x2={i === 7 ? lx - 250 : lx} y2={lerp(y - 6, i === 7 ? ly : ly + 36, easeOut(p))} stroke={C.goldHi} strokeWidth={4} /></svg>
        <div style={{ position: 'absolute', left: lx, top: ly, transform: 'translate(-50%,-50%)', opacity: 1 - nx, whiteSpace: 'nowrap' }}><Chip p={p} s={i === 7 ? 74 : 66} c={C.goldHi}>{g.n}</Chip></div></React.Fragment>; })}</div>
    <Box x={0} y={0} w={W} h={380} style={{ background: 'linear-gradient(180deg, rgba(16,7,3,0.82), rgba(16,7,3,0))', opacity: Math.max(qo, e) }} />
    <Box x={90} y={124}>{qo > 0 && <div style={{ opacity: qo }}><Say p={clamp((t - 0.38) / 0.45)} s={100}>“పెళ్లి ఖర్చు <span style={{ color: C.goldHi }}>నువ్వే చూడు”</span></Say></div>}</Box>
    <Box x={0} y={104} w={W} style={{ textAlign: 'center' }}><Say p={on('end', 0.5, 0.45)} s={88}>అప్పు ఇచ్చినవాడే <span style={{ color: C.goldHi }}>సామాను కొన్నాడు</span></Say></Box>
    <Box r={70} y={870}><Tag k="rec" s={36} p={on('g1', 0.4)} /></Box>
  </>;
};

// ── p16 the feast ────────────────────────────────────────────────────────────────────────────────────────────────────
/** Falling water over a painted cliff: soft light streaks inside a feathered column, mist where it lands. Places are fractions of the painting. */
const SoftFall: React.FC<{ c: P3; T: number; x: number; y0: number; y1: number; w: number; n?: number; seed?: number }> = ({ c, T, x, y0, y1, w, n = 26, seed = 2 }) => {
  const g = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, (_, i) => ({ x: (i + r()) / n, w: 0.02 + r() * 0.06, l: 0.12 + r() * 0.3, v: 0.55 + r() * 0.35, ph: r(), o: 0.35 + r() * 0.6 })); }, [n, seed]);
  const [l, t0] = onArt(c, x - w / 2, y0), [rr, b] = onArt(c, x + w / 2, y1), ww = rr - l, h = b - t0;
  return <>
    <div style={{ position: 'absolute', left: l - ww * 0.12, top: t0, width: ww * 1.24, height: h, filter: 'blur(1.4px)', overflow: 'hidden', WebkitMaskImage: 'linear-gradient(180deg, transparent 0, #000 5%, #000 86%, transparent 100%)', maskImage: 'linear-gradient(180deg, transparent 0, #000 5%, #000 86%, transparent 100%)', clipPath: 'polygon(14% 0, 86% 0, 100% 100%, 0 100%)' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(214,234,238,0) 0%, rgba(226,241,243,0.82) 20%, rgba(170,206,216,0.86) 46%, rgba(238,248,248,0.9) 74%, rgba(214,234,238,0) 100%)' }} />
      {g.map((q, i) => [0, 1].map((k) => { const u = (T * q.v + q.ph + k * 0.5) % 1; return <div key={`${i}${k}`} style={{ position: 'absolute', left: `${8 + q.x * 84}%`, top: `${(u * u * 0.35 + u * 0.65) * 135 - 32}%`, width: `${q.w * 100}%`, height: `${q.l * 100}%`, borderRadius: 40, background: 'linear-gradient(180deg, rgba(255,255,255,0), rgba(255,255,255,0.95) 55%, rgba(255,255,255,0))', opacity: q.o }} />; }))}
    </div>
    {[0, 1, 2, 3, 4].map((i) => { const u = (T * 0.13 + i / 5) % 1, R = ww * (0.7 + 1.1 * u); return <div key={i} style={{ position: 'absolute', left: l + ww / 2 - R + ww * 0.5 * Math.sin(i * 2.4 + T * 0.3), top: b - R * 0.45 - 60 * u, width: 2 * R, height: R, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,252,244,0.75), rgba(255,250,238,0))', opacity: 0.8 * Math.sin(Math.PI * u) }} />; })}
  </>;
};
type Food = 'rice' | 'dal' | 'payasam';
const FOODS: Record<Food, { base: string; bits: string[]; rough: number; up: number; size: V3; n: number }> = {
  rice: { base: '#b9a67e', bits: ['#fffaf0', '#e8dcc0', '#fffdf6', '#d9cba8'], rough: 0.8, up: 0.036, size: [0.0024, 0.0024, 0.0068], n: 900 },
  dal: { base: '#d8900f', bits: ['#f0b32c', '#c97f10', '#e9a620'], rough: 0.28, up: 0.012, size: [0.0044, 0.0026, 0.0044], n: 300 },
  payasam: { base: '#ecd6a4', bits: ['#f8ead0', '#a8641c', '#e8c88a', '#f8ead0'], rough: 0.24, up: 0.008, size: [0.0052, 0.0034, 0.0078], n: 90 },
};
/** What cooks in the pot, heaped in its mouth. */
const InPot: React.FC<{ k: Food; T: number }> = ({ k, T }) => {
  const f = FOODS[k], R = 0.057, q = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => { const m = q.current; if (!m) return; const r = seeded(k.length * 7), o = new THREE.Object3D(), col = new THREE.Color(); for (let i = 0; i < f.n; i++) { const a = r() * 6.2832, s = Math.sqrt(r()) * 0.96; o.position.set(Math.cos(a) * s * R, f.up * Math.sqrt(1 - s * s) + 0.0012, Math.sin(a) * s * R); o.rotation.set(r() * 1.2 - 0.6, r() * 6.28, r() * 1.2 - 0.6); o.scale.set(...f.size); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.set(f.bits[Math.floor(r() * f.bits.length)])); } m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }, [k, f]);
  return <group position={[0, 0.166, 0]}>
    <mesh scale={[R, f.up + 0.001, R]} receiveShadow><sphereGeometry args={[1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={f.base} roughness={f.rough} /></mesh>
    <instancedMesh ref={q} args={[undefined, undefined, f.n]} castShadow receiveShadow><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial roughness={f.rough + 0.1} /></instancedMesh>
    {k !== 'rice' && [0, 1, 2, 3].map((i) => { const u = (T * 0.8 + i * 0.27) % 1, a = i * 2.1 + Math.floor(T * 0.8 + i * 0.27) * 1.3; return <mesh key={i} position={[Math.cos(a) * 0.028, f.up * 0.6, Math.sin(a) * 0.028]} scale={0.007 * Math.sin(Math.PI * u)}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color={f.base} roughness={0.15} /></mesh>; })}
  </group>;
};
const POTS: { k: Food; x: number }[] = [{ k: 'rice', x: 0 }, { k: 'dal', x: 1.7 }, { k: 'payasam', x: 3.4 }];
const POT_S = 2.3, POT_Y = 0.13;
/** A wood fire under a pot: soft tongues in three layers, wide at the logs and thin at the tip. (x, y) = the foot of the fire, k = size in px. */
const Fire: React.FC<{ x: number; y: number; k: number; T: number; o: number }> = ({ x, y, k, T, o }) => o <= 0 ? null : <div style={{ position: 'absolute', left: x - k, top: y - k, width: 2 * k, height: 1.3 * k, opacity: o }}>
  <div style={{ position: 'absolute', inset: '-10% -20%', background: 'radial-gradient(closest-side, rgba(255,120,24,0.5), rgba(255,110,20,0))', opacity: flick(T, 3) }} />
  <svg viewBox="-100 -100 200 130" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', filter: `blur(${k * 0.009}px)` }}>
    <defs>{[['a', '#ff5a08', '#e23a04'], ['b', '#ffa01e', '#ff7a10'], ['c', '#fff0a8', '#ffc33c']].map(([id, lo, hi]) => <linearGradient key={id} id={`s2fire${id}`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={lo} stopOpacity="0" /><stop offset="0.16" stopColor={lo} stopOpacity="0.95" /><stop offset="0.62" stopColor={hi} stopOpacity="0.85" /><stop offset="1" stopColor={hi} stopOpacity="0" /></linearGradient>)}</defs>
    {[['a', 9, 74, 15, 58], ['b', 8, 56, 12, 50], ['c', 7, 34, 8, 42]].map(([id, n, h0, w0, sp], l) => Array.from({ length: n as number }, (_, i) => {
      const q = i / ((n as number) - 1) * 2 - 1, ph = i * 2.4 + l * 1.3, X = q * (sp as number), H0 = (h0 as number) * (1 - 0.45 * q * q) * (0.78 + 0.22 * Math.sin(T * (7 + (i % 3)) + ph) + 0.12 * Math.sin(T * 13.7 + ph * 2)), w = (w0 as number) * (0.9 + 0.1 * Math.sin(T * 6 + ph)), sw = 9 * Math.sin(T * 4.6 + ph) - q * 12;
      return <path key={`${l}${i}`} d={`M${X} 14 C ${X - w * 1.3} 6 ${X - w * 0.9} ${-H0 * 0.38} ${X + sw * 0.4} ${-H0 * 0.62} Q ${X + sw * 0.7} ${-H0 * 0.84} ${X + sw} ${-H0} Q ${X + sw * 0.6 + w * 0.5} ${-H0 * 0.66} ${X + w * 0.7} ${-H0 * 0.42} C ${X + w * 1.2} ${-H0 * 0.18} ${X + w * 1.1} 8 ${X} 14 Z`} fill={`url(#s2fire${id})`} />; }))}
  </svg></div>;
const waters: Scene = ({ t, d, T, on, bt }) => {
  const at = (k: string) => bt.cues[k] - bt.s;
  // one camera travels along a stone ledge with three pots; behind it stand the three waters, out of focus as in a deep view
  const cam = cam3([{ t: -1, pos: [-0.62, 0.88, 1.75], look: [-0.5, 0.4, 0], fov: 38 }, { t: at('rice') + 0.2, pos: [-0.34, 0.84, 1.5], look: [-0.3, 0.385, 0], fov: 37 }, { t: at('dal') - 0.45, pos: [-0.24, 0.83, 1.46], look: [-0.26, 0.385, 0], fov: 37 }, { t: at('dal') + 0.65, pos: [1.26, 0.84, 1.5], look: [1.34, 0.385, 0], fov: 37 }, { t: at('payasam') - 0.45, pos: [1.34, 0.83, 1.47], look: [1.37, 0.385, 0], fov: 37 }, { t: at('payasam') + 0.65, pos: [3.0, 0.84, 1.5], look: [3.05, 0.385, 0], fov: 37 }, { t: d + 1, pos: [3.16, 0.83, 1.44], look: [3.1, 0.385, 0], fov: 37 }], t, 0.25);
  const a = smooth((t - at('dal') + 0.4) / 0.95), b = smooth((t - at('payasam') + 0.4) / 0.95), drift = cam.pos[0];
  const c1 = pan([[-1, 0.62, 0.62, 1.36], [at('dal') + 0.6, 0.7, 0.62, 1.44]], t), c2 = pan([[at('dal') - 0.5, 0.6, 0.47, 2.25], [at('payasam') + 0.6, 0.665, 0.455, 2.35]], t), c3 = pan([[at('payasam') - 0.5, 0.665, 0.4, 2.3], [d + 0.5, 0.735, 0.355, 2.4]], t);
  const layer = (o: number, blur: number, child: React.ReactNode) => o <= 0 ? null : <div style={{ ...full, opacity: o }}><div style={{ ...full, filter: `blur(${blur}px)` }}>{child}</div></div>;
  const steam = (i: number, k: number) => { if (k <= 0) return null; const [x, y] = project(cam, [POTS[i].x, POT_Y + 0.18 * POT_S, 0]); if (x < -400 || x > W + 400) return null; return <React.Fragment key={i}>{[0, 1, 2, 3, 4, 5, 6].map((j) => { const u = (T * 0.27 + j / 7) % 1, X = x + ((j % 3) - 1) * 46 + 60 * Math.sin(u * 4.2 + j * 2) * u, R = 46 + 120 * u; return <div key={j} style={{ position: 'absolute', left: X - R, top: y - 20 - 420 * u - R, width: 2 * R, height: 2 * R, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,250,240,0.6), rgba(255,250,240,0))', opacity: k * 0.62 * Math.sin(Math.PI * u) }} />; })}</React.Fragment>; };
  const plate = (p: number, top: string, big: string) => { if (p <= 0) return null; return <Box x={110} y={336}><Plate p={p} top={top} big={big} s={96} /></Box>; };
  const hot = [on('rice', 0.6, -0.3), on('dal', 0.6, -0.5), on('payasam', 0.6, -0.5)];
  return <>
    <div style={full}>
      {layer(1, 1.2, <><Still id="03_tree_tank" c={c1} /><Glints c={c1} T={T} box={[0.44, 0.58, 0.95, 0.86]} n={34} /></>)}
      {layer(a, 1.6, <><Still id="01_hills_dawn" c={c2} /><SoftFall c={c2} T={T} x={0.633} y0={0.468} y1={0.62} w={0.036} /></>)}
      {layer(b, 1.6, <><Still id="01_hills_dawn" c={c3} /><SoftFall c={c3} T={T + 5} x={0.7125} y0={0.318} y1={0.475} w={0.016} n={16} seed={8} /></>)}
    </div>
    {/* morning haze, thicker for the moment in which one water gives way to the next */}
    <div style={{ ...full, background: 'linear-gradient(180deg, rgba(255,232,190,0.16), rgba(255,236,204,0.22) 45%, rgba(40,22,8,0.5) 100%)' }} />
    {[0, 1, 2].map((i) => <div key={i} style={{ position: 'absolute', left: -700 + (((T * (24 + 14 * i) - drift * 260 + i * 420) % 700) + 700) % 700 - 200, top: 330 + 110 * i, width: W + 1200, height: 300, opacity: 0.35 + 0.6 * Math.max(Math.sin(Math.PI * a), Math.sin(Math.PI * b)), filter: 'blur(26px)', background: 'radial-gradient(520px 90px at 22% 50%, rgba(255,248,232,0.8), rgba(255,248,232,0)), radial-gradient(640px 100px at 58% 50%, rgba(255,248,232,0.75), rgba(255,248,232,0)), radial-gradient(460px 80px at 86% 50%, rgba(255,248,232,0.7), rgba(255,248,232,0))' }} />)}
    <Stage3D shadows q={0.62} exposure={1.05} env="day" envIntensity={0.75} bg="none" vignette={0.3} cam={cam}>
      <DayLight azimuth={-52} elevation={30} intensity={1.15} sky={0.55} color="#ffdca8" castShadow target={[POTS[a < 0.5 ? 0 : b < 0.5 ? 1 : 2].x, 0.2, 0]} area={1.6} />
      <Block size={[7.4, 0.5, 1.5]} mat="stoneBlock" r={0.03} position={[1.7, -0.25, 0]} receiveShadow />
      {POTS.map((q, i) => <group key={q.k} position={[q.x, 0, 0]}>
        {[0.5, 2.6, 4.7].map((g, j) => <Block key={j} size={[0.15, 0.14, 0.13]} mat="granite" r={0.035} seed={i * 3 + j + 1} position={[Math.cos(g) * 0.17, 0.066, Math.sin(g) * 0.17]} rotation={[0.05, g * 1.7, 0.04]} castShadow receiveShadow />)}
        <group position={[0, POT_Y, 0]} scale={POT_S}><GheePot full={false} rotation={[0, i, 0]} /><InPot k={q.k} T={T} /></group>
        {[-0.5, 0.15, 0.7].map((g, j) => <mesh key={j} position={[0.05 * (j - 1), 0.03 + 0.012 * (j % 2), 0.16]} rotation={[Math.PI / 2 - 0.08, 0, g]} castShadow receiveShadow><cylinderGeometry args={[0.02, 0.026, 0.42, 12]} /><meshStandardMaterial color="#3a2010" roughness={0.95} emissive="#ff4a0a" emissiveIntensity={0.05 * hot[i]} /></mesh>)}
        <pointLight position={[0, 0.07, 0.24]} color="#ff8a34" intensity={0.3 * hot[i] * flick(T, i)} distance={0.9} decay={1.7} />
      </group>)}
    </Stage3D>
    {POTS.map((q, i) => { const [x, y] = project(cam, [q.x, 0.03, 0.15]), [x2] = project(cam, [q.x + 0.2, 0.03, 0.15]); return x < -300 || x > W + 300 ? null : <Fire key={i} x={x} y={y} k={(x2 - x) * 1.15} T={T + i * 3} o={hot[i]} />; })}
    <div style={full}>{POTS.map((_, i) => steam(i, hot[i]))}</div>
    <Petals T={T} n={10} seed={52} cols={[2, 1]} k={0.8} /><Vig k={0.4} />
    <Box x={0} y={0} w={W} h={400} style={{ background: 'linear-gradient(180deg, rgba(30,14,4,0.7), rgba(30,14,4,0))', opacity: out(on('feast', 0.5, -0.8), on('rice', 0.3)) }} />
    <Box x={0} y={150} w={W} style={{ textAlign: 'center' }}><Chip p={out(on('feast', 0.5, -0.8), on('rice', 0.3))} s={66}>దేవస్థానం పుస్తకాల్లో <span style={{ color: C.goldHi }}>ఆ విందు వర్ణన</span></Chip></Box>
    {plate(out(on('rice', 0.5, 0.2), on('dal', 0.3, -0.45)), 'స్వామి పుష్కరిణి', 'అన్నం')}
    {plate(out(on('dal', 0.5, 0.2), on('payasam', 0.3, -0.45)), 'పాపనాశనం', 'పప్పు')}
    {plate(on('payasam', 0.5, 0.2), 'ఆకాశగంగ', 'పాయసం')}
    <Box x={110} y={250}><Tag k="rec" s={40} p={on('rice', 0.4, 0.5)} /></Box>
  </>;
};
const feast: Scene = ({ t, d, T, on }) => {
  const c = pan([[-1, 0.3, 0.66, 1.5], [d + 1, 0.56, 0.36, 1.16]], t);
  return <><Still id="08_feast_rows" c={c} /><Lit c={c} x={0.5} y={0.28} r={0.34} k={0.4} col="255,226,160" />
    <Box x={0} y={0} w={W} h={520} style={{ background: 'linear-gradient(180deg, rgba(44,20,6,0.82), rgba(44,20,6,0.4) 60%, rgba(44,20,6,0))', opacity: on('pan', 0.5) }} /><Vig k={0.4} />
    <Box x={0} y={136} w={W} style={{ textAlign: 'center' }}><Say p={on('pan', 0.5)} s={78}>పాండవ తీర్థం నుంచి</Say><Say p={on('sri', 0.5)} s={116} c={C.goldHi}>శ్రీశైలం వరకు</Say></Box>
    <Box r={70} y={872}><Tag k="rec" s={36} p={on('sri', 0.4, 0.3)} /></Box><Petals T={T} n={8} cols={[1, 2]} k={0.8} seed={3} /></>;
};

// ── p17 three days, and the wedding ──────────────────────────────────────────────────────────────────────────────────
const TILES = ['సప్తమి', 'అష్టమి', 'నవమి', 'దశమి'];
const MoonT: React.FC<{ n: number; s: number }> = ({ n, s }) => { const f = n / 15, k = 40 * Math.abs(1 - 2 * f); return <svg width={s} height={s} viewBox="-50 -50 100 100"><circle r={42} fill="#2b3a5a" stroke="#c9a24a" strokeWidth={3} /><path d={`M0 -40 A 40 40 0 0 1 0 40 A ${k} 40 0 0 ${f > 0.5 ? 1 : 0} 0 -40 Z`} fill="#fff4cc" /></svg>; };
const Garland: React.FC<{ s: number }> = ({ s }) => <svg width={s} height={s} viewBox="0 0 100 100">{Array.from({ length: 19 }, (_, i) => { const a = Math.PI * (i / 18), x = 50 - 38 * Math.cos(a), y = 14 + 66 * Math.sin(a); return <circle key={i} cx={x} cy={y} r={8.5} fill={['#e8862a', '#fff6e0', '#d6416a'][i % 3]} stroke="rgba(60,20,0,0.5)" strokeWidth={1.5} />; })}<circle cx={50} cy={90} r={9} fill="#d6416a" /></svg>;
const days: Scene = ({ t, d, T, on }) => {
  const c = pan([[-1, 0.69, 0.56, 1.42], [d + 1, 0.6, 0.5, 1.08]], t), st = on('step', 1.6) * 3, w = 396, g = 36, x0 = (W - 4 * w - 3 * g) / 2, y0 = 372, mid = (i: number) => x0 + w / 2 + i * (w + g);
  return <>
    <Still id="07_wedding_hall" c={c} dim={0.5} /><Lit c={c} x={0.687} y={0.7} r={0.16} k={0.5 * flick(T)} />
    <Petals T={T} n={14} cols={[2, 1, 0]} seed={19} k={0.4 + 0.6 * on('das')} />
    <Words d={d} t={t}>{TILES.map((n, i) => { const p = i === 0 ? on('sap', 0.5, -0.5) : i === 3 ? on('das', 0.5, -0.5) : on('das', 0.5, -1.55 + 0.35 * i), key = i === 0 || i === 3, lit = on('step') > 0 ? clamp(1 - Math.abs(st - i) * 1.3) : 0, done = on('step') > 0 && st >= i - 0.05; const hot = Math.max(lit, key ? 0.6 : done ? 0.25 : 0);
      return p <= 0 ? null : <div key={n} style={{ position: 'absolute', left: x0 + i * (w + g), top: y0, width: w, height: 420, borderRadius: 18, overflow: 'hidden', background: key ? `linear-gradient(170deg, ${C.paper}, ${C.paper2})` : 'linear-gradient(170deg, #e4d2aa, #cdb585)', opacity: clamp(p * 1.6), transform: `translateY(${(1 - backOut(p)) * 80 + 5 * Math.sin(T * 0.9 + i)}px) scale(${1 + 0.04 * lit})`, boxShadow: `0 24px 50px rgba(0,0,0,0.55), 0 0 0 ${key ? 5 : 2}px ${key ? C.gold : 'rgba(231,178,74,0.5)'}, 0 0 ${70 * hot}px rgba(255,205,100,${hot})` }}>
        <div style={{ height: 104, background: key ? C.maroon : '#7a5a34', textAlign: 'center' }}><Hd s={66} style={{ lineHeight: 1.5 }}>{n}</Hd></div>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 28, height: 170, marginTop: 16 }}><MoonT n={7 + i} s={key ? 122 : 140} />{i === 0 && <svg width={130} height={130} viewBox="-65 -20 130 200"><path d={PEEPAL} fill="#7fae3f" stroke="#3d6420" strokeWidth={4} /><path d="M0 0 V150 M0 40 L36 28 M0 70 L38 66 M0 40 L-36 28 M0 70 L-38 66" stroke="#e8f0b0" strokeWidth={4} fill="none" /></svg>}{i === 3 && <Garland s={132} />}</div>
        {key && <div style={{ textAlign: 'center' }}><Hd s={72} c={C.maroon}>{i === 0 ? 'పత్రం' : 'పెళ్లి'}</Hd></div>}
      </div>; })}
    {on('fri') > 0 && <div style={{ position: 'absolute', left: mid(3) - w / 2, top: y0 + 440, width: w, textAlign: 'center' }}><Chip p={on('fri', 0.4)} s={56} c={C.goldHi}>శుక్రవారం</Chip></div>}
    {st > 0 && <svg width={W} height={H} style={full}>{[0, 1, 2].map((i) => { const q = clamp(st - i); if (q <= 0) return null; const a = mid(i), b = mid(i + 1); return <g key={i}><path d={`M${a} 356 Q ${(a + b) / 2} 262 ${b} 356`} fill="none" stroke="rgba(20,8,2,0.7)" strokeWidth={15} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - q} /><path d={`M${a} 356 Q ${(a + b) / 2} 262 ${b} 356`} fill="none" stroke={C.goldHi} strokeWidth={8} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - q} /></g>; })}</svg>}
    <Box x={0} y={118} w={W} style={{ textAlign: 'center' }}><div style={{ display: 'inline-flex', alignItems: 'center', gap: 34 }}><Say p={on('three', 0.45)} s={128} c={C.goldHi}>3 రోజులు</Say><Tag k="own" s={38} p={on('three', 0.4, 0.3)} /></div></Box></Words>
  </>;
};
const kalyanam: Scene = ({ t, d, T, on }) => {
  // one slow opening; every face is whole from the first frame to the last
  const c = pan([[-1.4, 0.52, 0.41, 1.21], [0.9, 0.52, 0.42, 1.18], [d - 1.6, 0.52, 0.47, 1.07], [d + 2.5, 0.52, 0.5, 1.02]], t), k = smooth(t / 2);
  return <>
    <Still id="25_kalyanam" c={c} />
    <Lit c={c} x={0.52} y={0.2} r={0.34} k={0.26 + 0.05 * Math.sin(T * 0.9)} col="255,222,150" />
    <Halo c={c} x={0.418} y={0.36} r={0.092} k={0.75 * k} T={T} /><Halo c={c} x={0.612} y={0.385} r={0.084} k={0.75 * k} T={T + 1.5} />
    <Lit c={c} x={0.378} y={0.87} r={0.12} k={0.62 * flick(T * 1.3)} col="255,160,60" /><Lit c={c} x={0.507} y={0.6} r={0.045} k={0.5 + 0.25 * Math.sin(T * 5)} col="235,245,255" />
    <Dusk c={c} x={0.52} y={0.5} rx={0.62} ry={1.05} k={0.5} />
    <Motes T={T} n={52} k={0.85} dir={[0.004, 0.03]} /><Petals T={T} n={64} k={0.45 + 0.55 * k} seed={27} v={1.15} off={faces(c, [[0.43, 0.38, 0.06], [0.61, 0.4, 0.055], [0.545, 0.2, 0.05], [0.51, 0.6, 0.05], [0.43, 0.58, 0.115], [0.61, 0.62, 0.11], [0.22, 0.68, 0.1], [0.14, 0.55, 0.085], [0.13, 0.36, 0.06], [0.88, 0.4, 0.07]])} /><Vig k={0.4} />
    <Box r={64} y={812}><Plate p={on('gift', 0.55, -0.1)} top="ఆకాశ రాజు ఇచ్చినవి" big="కోట్ల కొద్దీ నిష్కాలు" s={56} /></Box>
  </>;
};

export const SCENES: Record<string, Scene> = { hills, volume, goods, search, bundle, hungry: dip(hungry, 0, 0.35), advice: dip(advice, 0.4, 0.35), aside: dip(aside, 0.4, 0.35), tank: dip(tank, 0.35, 0.35), yours: dip(yours, 0.4, 0.35), lender: dip(lender, 0.35, 0.3), kali, blank: dip(blank, 0.35, 0), writes: dip(writes, 0, 0.35), whoWrote: dip(whoWrote, 0.35, 0), leafObject, paper, witnesses: dip(witnesses, 0, 0.3), treeKing: dip(treeKing, 0.35, 0), pour, giveBack: dip(giveBack, 0, 0.35), shopping: dip(shopping, 0.35, 0), waters, feast, days: dip(days, 0, 0.35), kalyanam: dip(kalyanam, 0.5, 0.4) };

const PUR = 'భవిష్యోత్తర పురాణ భాగం, అధ్యాయం 11 · దేవస్థానం సంస్కృత ముద్రణలు, 1960, 1991';
const PURW = 'భవిష్యోత్తర పురాణ భాగం · సంస్కృత పాఠం, వెబ్ పేజీ, 2020';
const VARSKA = 'వరాహ పురాణ భాగం (దేవస్థానం ముద్రణ, 1959) · స్కాంద పురాణ భాగం (ఇంగ్లీషు అనువాదం, వెబ్)';
const st: SceneMeta = { story: true, src: PUR };
export const META: Record<string, SceneMeta> = {
  hills: { recon: true }, volume: { src: 'ది తిరుమల టెంపుల్ · దేవస్థానం ప్రచురణ, 1981' }, goods: { story: true, src: VARSKA }, search: { src: VARSKA },
  bundle: st, hungry: st, advice: { story: true, nofade: true /* its strip comes with the wide shot: see Source */ }, aside: { ...st, nofade: true }, tank: { ...st, nofade: true }, yours: { ...st, nofade: true }, lender: { nofade: true, src: PUR }, kali: { ...st, nofade: true }, blank: { ...st, nofade: true }, writes: { ...st, nofade: true }, whoWrote: { nofade: true, src: 'ఆనంద నిలయం (ఇంగ్లీషు) · దేవస్థానం, 2025' },
  leafObject: st, paper: { nofade: true, src: PUR }, witnesses: { ...st, nofade: true }, treeKing: { ...st, nofade: true }, pour: st, giveBack: { ...st, nofade: true }, shopping: { ...st, nofade: true },
  waters: { story: true, src: 'ది ఆంబ్రోసియల్ గ్లోరీ ఆఫ్ తిరుమల · దేవస్థానం, 2023, పేజీలు 202-204' }, feast: { story: true, src: 'ఎటర్నల్ గ్లోరీ ఆఫ్ తిరుమల తిరుపతి ష్రైన్ · దేవస్థానం, 2024' },
  days: { story: true, src: PURW }, kalyanam: { nofade: true, story: true, src: PURW },
};
