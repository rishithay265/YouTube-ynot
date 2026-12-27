import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import * as THREE from 'three';
import type { Scene, SceneMeta } from '../shell';
import {
  Art, Bd, Box, C, Chip, Compare, Counter, DocCard, FONT, Ground, H, Hd, Icon, Kicker, Lower, Mark, Paper, QIcon, Quote, Rv, Stamp, Tag, Ui, W, YearRibbon,
  backOut, clamp, easeOut, lerp, light, seeded, smooth,
} from '../kit';
import { Dust, Floor, LampLight, Stage3D, TILE, camPath, handheld, mat, mix, ss } from '../three/base';
import { JV_DOOR, JV_DOOR_STAGE, JayaVijayaDoor, TREASURY, TREASURY_STAGE, Treasury } from '../three/sets';
import { Coin, CoinPile, Padlock } from '../three/props';

// Segment 04 (paragraphs 31..40): where the treasure came from. The 1466 inscription, the Telugu links, the elephants, the raids.

// ---------------------------------------------------------------- small drawn things
type Ln = { s?: number; c?: string; w?: number };
const stroke = (c: string, w: number) => ({ fill: 'none', stroke: c, strokeWidth: w, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });

type OrnK = 'crown' | 'ear' | 'neck' | 'feet' | 'bangle';
/** Line drawings of the ornaments the inscription names. The golden feet are shown only by a lotus. */
const Orn: React.FC<Ln & { k: OrnK }> = ({ k, s = 84, c = C.goldHi, w = 3.6 }) => (
  <svg width={s} height={s} viewBox="0 0 64 64" style={{ flex: 'none', display: 'block', filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.8))' }}>
    <g {...stroke(c, w)}>
      {k === 'crown' && <><path d="M9 48 L6 21 L19 33 L32 11 L45 33 L58 21 L55 48 Z" /><path d="M10 55 H54" /><circle cx={32} cy={39} r={3.6} fill={c} /><circle cx={19} cy={42} r={2} fill={c} /><circle cx={45} cy={42} r={2} fill={c} /></>}
      {k === 'ear' && [18, 46].map((x) => <g key={x}><path d={`M${x} 6 v7`} /><circle cx={x} cy={21} r={8} /><circle cx={x} cy={21} r={2.4} fill={c} /><path d={`M${x - 9} 38 q9 -11 18 0 z`} /><path d={`M${x - 6} 43 v6 M${x} 43 v10 M${x + 6} 43 v6`} /></g>)}
      {k === 'neck' && <><path d="M8 8 C 8 40, 22 46, 32 46 C 42 46, 56 40, 56 8" strokeDasharray="0.1 6.4" strokeWidth={w * 1.5} /><path d="M17 8 C 17 28, 25 34, 32 34 C 39 34, 47 28, 47 8" /><path d="M32 46 l7 6 l-7 9 l-7 -9 z" fill={c} /></>}
      {k === 'feet' && <><path d="M32 14 C 41 25, 41 37, 32 47 C 23 37, 23 25, 32 14 Z" /><path d="M23 27 C 14 25, 10 27, 8 31 C 11 42, 21 47, 32 47" /><path d="M41 27 C 50 25, 54 27, 56 31 C 53 42, 43 47, 32 47" /><path d="M16 55 H48" /></>}
      {k === 'bangle' && <><ellipse cx={26} cy={30} rx={20} ry={22} /><ellipse cx={26} cy={30} rx={13.5} ry={15.5} /><path d="M44 18 A20 22 0 0 1 42 48" /><path d="M50 17 A21 23 0 0 1 48 50" /></>}
    </g>
  </svg>
);
const Gem: React.FC<{ c: string; round?: boolean; p: number }> = ({ c, round, p }) => (
  <svg width={46} height={46} viewBox="0 0 40 40" style={{ transform: `scale(${backOut(p)})`, opacity: clamp(p * 2), filter: `drop-shadow(0 0 ${8 + 14 * Math.sin(clamp(p) * Math.PI)}px ${c})` }}>
    {round ? <><circle cx={20} cy={20} r={14} fill={c} /><circle cx={15} cy={15} r={4.4} fill="#fff" opacity={0.9} /></> : <><path d="M10 8 H30 L37 17 L20 36 L3 17 Z" fill={c} stroke="rgba(255,255,255,0.7)" strokeWidth={1.4} /><path d="M3 17 H37 M10 8 L15 17 L20 36 L25 17 L30 8 M15 17 L20 8 L25 17" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={1.2} /></>}
  </svg>
);
/** A bullock-cart body with a load (side view). */
const Cart: React.FC<Ln> = ({ s = 110, c = C.goldHi, w = 3 }) => (
  <svg width={s} height={s * 0.72} viewBox="0 0 100 72" style={{ display: 'block' }}>
    <g {...stroke(c, w)}><path d="M12 38 H70 L96 48" /><path d="M16 38 V24 M66 38 V24" /><path d="M18 36 C 18 14, 30 9, 41 9 C 53 9, 64 14, 64 36" fill="rgba(231,178,74,0.25)" /><path d="M22 26 H60 M31 12 V36 M51 12 V36" /><circle cx={41} cy={50} r={18} /><circle cx={41} cy={50} r={4} fill={c} />{[0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 4; return <path key={i} d={`M${41 - 18 * Math.cos(a)} ${50 - 18 * Math.sin(a)} L${41 + 18 * Math.cos(a)} ${50 + 18 * Math.sin(a)}`} />; })}</g>
  </svg>
);

/** Rows of strokes that only suggest carved writing: never readable, never an alphabet. */
const Carved: React.FC<{ w: number; h: number; rows: number; seed?: number; c?: string; sw?: number; p?: number }> = ({ w, h, rows, seed = 1, c = 'rgba(214,200,170,0.55)', sw = 2, p = 1 }) => {
  const d = React.useMemo(() => {
    const r = seeded(seed), rh = h / rows; const out: string[] = [];
    for (let j = 0; j < rows; j++) { let x = 2 + r() * 5; let q = ''; const y = rh * (j + 0.55), f = (v: number) => v.toFixed(1);
      while (x < w - rh * 0.8) {
        const a = rh * (0.3 + r() * 0.26), u = rh * 0.27, m = Math.floor(r() * 6);
        // every mark is an open hood over a different curl, so that none of them can be taken for a letter
        const hood = `M${f(x)} ${f(y + u * 0.5)} C${f(x - a * 0.12)} ${f(y - u * 1.35)} ${f(x + a * 1.12)} ${f(y - u * 1.35)} ${f(x + a)} ${f(y + u * 0.35)} `;
        const curl = [
          `q${f(-a * 0.08)} ${f(u * 0.8)} ${f(-a * 0.42)} ${f(u * 0.55)} q${f(-a * 0.24)} ${f(-u * 0.35)} 0 ${f(-u * 0.6)} `,
          `M${f(x + a * 0.5)} ${f(y - u * 0.25)} q${f(a * 0.34)} ${f(u * 0.5)} 0 ${f(u * 0.85)} q${f(-a * 0.3)} ${f(u * 0.1)} ${f(-a * 0.2)} ${f(-u * 0.4)} `,
          `q${f(a * 0.05)} ${f(u * 1.0)} ${f(-a * 0.5)} ${f(u * 0.75)} M${f(x + a * 0.3)} ${f(y + u * 0.1)} q${f(a * 0.2)} ${f(-u * 0.45)} ${f(a * 0.36)} 0 `,
          `M${f(x)} ${f(y + u * 0.5)} q${f(a * 0.12)} ${f(u * 0.8)} ${f(a * 0.4)} ${f(u * 0.35)} q${f(a * 0.12)} ${f(-u * 0.6)} ${f(-a * 0.1)} ${f(-u * 0.55)} `,
          `M${f(x + a * 0.34)} ${f(y + u * 0.2)} a${f(u * 0.24)} ${f(u * 0.24)} 0 1 1 ${f(u * 0.3)} ${f(u * 0.24)} q${f(a * 0.1)} ${f(u * 0.6)} ${f(a * 0.45)} ${f(u * 0.5)} `,
          `q${f(-a * 0.3)} ${f(u * 0.3)} ${f(-a * 0.5)} ${f(-u * 0.1)} M${f(x + a * 0.2)} ${f(y + u * 1.05)} q${f(a * 0.3)} ${f(-u * 0.35)} ${f(a * 0.65)} ${f(-u * 0.05)} `,
        ];
        q += hood + curl[m];
        x += a + rh * (r() < 0.12 ? 0.4 : 0.17);
      }
      out.push(q); }
    return out;
  }, [w, h, rows, seed]);
  return <svg width={w} height={h} style={{ display: 'block' }}>{d.map((q, i) => { const k = clamp(p * rows - i); return k > 0 ? <path key={i} d={q} {...stroke(c, sw)} opacity={k} /> : null; })}</svg>;
};

/** Polished black stone. */
const slabStyle = (sh = 0): React.CSSProperties => ({
  background: `linear-gradient(${112 + sh * 14}deg, rgba(190,205,200,0) ${20 + sh * 40}%, rgba(190,205,200,0.13) ${31 + sh * 40}%, rgba(190,205,200,0) ${44 + sh * 40}%), radial-gradient(120% 90% at 22% 12%, #333a37 0%, #1b1f1e 46%, #0d0f0f 100%)`,
  border: '2px solid #4a524e', borderRadius: 8, boxShadow: '0 30px 70px rgba(0,0,0,0.65), inset 0 2px 0 rgba(255,255,255,0.16), inset 0 0 60px rgba(0,0,0,0.7)', boxSizing: 'border-box',
});
/** Text cut into the stone, letter by letter from the left, with the chisel's spark at its edge. */
const Cut: React.FC<{ p: number; s: number; c?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ p, s, c = '#F0C76B', style, children }) => (
  <div style={{ position: 'relative', display: 'inline-block', whiteSpace: 'nowrap', visibility: p <= 0 ? 'hidden' : undefined, ...style }}>
    <div style={{ fontFamily: FONT.head, fontSize: s, lineHeight: 1.36, color: c, textShadow: '0 -2px 2px rgba(0,0,0,0.95), 0 2px 1px rgba(255,255,255,0.16)', clipPath: `inset(-20% ${(1 - p) * 100}% -25% -2%)` }}>{children}</div>
    {p > 0 && p < 1 && <div style={{ position: 'absolute', left: `${p * 100}%`, top: '45%', width: 90, height: 90, margin: '-45px 0 0 -45px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,236,180,0.95) 0%, rgba(255,180,70,0.4) 24%, rgba(255,160,50,0) 68%)' }} />}
  </div>
);
/** A window onto part of a painting. cx, cy = the point at the window's centre (0..1), z = width of the whole painting in px. */
const Crop: React.FC<{ id: string; w: number; h: number; cx: number; cy: number; z: number; style?: React.CSSProperties }> = ({ id, w, h, cx, cy, z, style }) => {
  const zh = z / 1.793;
  return <div style={{ position: 'relative', width: w, height: h, overflow: 'hidden', borderRadius: 10, ...style }}><Img src={staticFile(`puri/art/${id}.jpg`)} style={{ position: 'absolute', width: z, height: zh, left: clamp(w / 2 - cx * z, w - z, 0), top: clamp(h / 2 - cy * zh, h - zh, 0) }} /></div>;
};
/** An old gold coin turning on its upright axis (drawn; plain leaf pattern, no emblem). */
const FlatCoin: React.FC<{ s: number; a: number }> = ({ s, a }) => {
  const k = Math.cos(a), th = Math.abs(Math.sin(a)) * s * 0.07;
  return (
    <div style={{ position: 'relative', width: s, height: s }}>
      {[1, 0.5, 0].map((q) => <div key={q} style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#8a5a12', transform: `translateX(${th * q}px) scaleX(${Math.max(0.02, Math.abs(k))})` }} />)}
      <div style={{ position: 'absolute', inset: 0, transform: `scaleX(${Math.max(0.02, Math.abs(k))})` }}>
        <svg width={s} height={s} viewBox="0 0 200 200">
          <defs><radialGradient id="cg" cx={`${50 + 34 * Math.sin(a * 2)}%`} cy="32%" r="78%"><stop offset="0" stopColor="#fff1b8" /><stop offset="0.35" stopColor="#efbd4c" /><stop offset="0.8" stopColor="#b77a1c" /><stop offset="1" stopColor="#80500f" /></radialGradient></defs>
          <path d="M100 2 C 150 0, 199 46, 197 101 C 196 155, 152 198, 99 197 C 46 197, 2 152, 3 98 C 4 44, 52 3, 100 2 Z" fill="url(#cg)" stroke="#7a4c0e" strokeWidth={2.5} />
          <circle cx={100} cy={100} r={77} fill="none" stroke="#8a5a12" strokeWidth={7} strokeDasharray="0.1 14.2" strokeLinecap="round" />
          <circle cx={100} cy={100} r={66} fill="none" stroke="rgba(122,76,14,0.6)" strokeWidth={2} />
          <g {...stroke('#8a5a12', 5)}><path d="M100 146 C 104 120, 96 92, 101 56" /><path d="M101 124 q24 -4 36 -24 M99 124 q-24 -4 -36 -24 M100 98 q20 -4 30 -22 M99 98 q-20 -4 -30 -22" /></g>
          <g {...stroke('rgba(255,244,200,0.7)', 2)}><path d="M102.5 146 C 106.500 120, 98.500 92, 103.500 58" /></g>
        </svg>
      </div>
    </div>
  );
};
const over = (t: number, a: number, b: number) => clamp((t - a) / (b - a));

// ---------------------------------------------------------------- p31
/** One question on paper; k = 1 in front, falling to 0 as the next question lands on it. */
const QCard: React.FC<{ p: number; back: number; y: number; t: number; children: React.ReactNode; icon: React.ReactNode; s: number; h: number; c?: string }> = ({ p, back, y, t, children, icon, s, h, c = C.ink }) => p <= 0 ? null : (
  <div style={{ position: 'absolute', left: 240, top: y, width: 1440, height: h, transform: `translateY(${(1 - easeOut(p)) * 130 + 5 * Math.sin(t * 0.7 + y)}px) scale(${1 - 0.16 * back}) rotate(${(1 - easeOut(p)) * 2 - 0.5 + 0.35 * Math.sin(t * 0.4 + y)}deg)`, opacity: clamp(p * 1.8) }}>
    <Paper x={0} y={0} w={1440} h={h} pad="0 60px" style={{ display: 'flex', alignItems: 'center', gap: 46 }}>{icon}<div style={{ fontFamily: FONT.head, fontSize: s, lineHeight: 1.28, color: c, marginTop: s * 0.12 }}>{children}</div></Paper>
    <div style={{ position: 'absolute', inset: 0, borderRadius: 10, background: 'rgba(24,12,5,0.5)', opacity: back }} />
  </div>
);
const questions: Scene = ({ t, T, on }) => {
  const a = clamp((t - 0.5) / 0.7), b = on('jewels', 0.7), c = on('wealth', 0.7), m1 = smooth(b), m2 = smooth(c);
  return (
    <>
      <Ground t={T} tone="desk" lx={0.5} />
      <QCard p={a} back={m1} t={T} y={lerp(390, 122, m1) - 12 * m2} h={lerp(290, 210, m1)} s={lerp(112, 92, m1)} icon={<QIcon k="key" s={150} c={C.red} />}>తాళం చెవులు కనిపించలేదు</QCard>
      <QCard p={b} back={m2} t={T} y={lerp(400, 300, m2)} h={lerp(290, 230, m2)} s={lerp(122, 100, m2)} icon={<QIcon k="jewel" s={150} c={C.red} />}>నగలు భద్రంగా ఉన్నాయా?</QCard>
      <Box x={240} y={760} w={1440} style={{ textAlign: 'center' }}><Chip p={Math.min(on('before'), 1 - on('wealth', 0.3))} s={62}>దానికి ముందు ఇంకో ప్రశ్న</Chip></Box>
      <QCard p={c} back={0} t={T} y={540} h={410} s={138} c={C.red} icon={<div style={{ width: 150, height: 150, borderRadius: '50%', background: C.red, flex: 'none', transform: `scale(${1 + 0.05 * Math.sin(T * 4)})`, display: 'grid', placeItems: 'center' }}><Icon k="q" s={104} c="#fff" /></div>}>
        <span style={{ fontSize: 92, color: C.ink }}>అసలు ఇంత సంపద</span><br />ఎక్కడి నుంచి?<div style={{ height: 9, marginTop: 6, borderRadius: 5, background: C.gold, width: `${easeOut(on('where', 0.8)) * 100}%` }} />
      </QCard>
    </>
  );
};
const wall: Scene = ({ t, d, on }) => (
  <>
    <Art id="01_temple_dawn" from={[0.52, 0.48, 1.04]} to={[0.64, 0.74, 1.34]} u={t / d} ease scrim="L" scrimK={0.62} />
    <Box x={110} y={360} w={1000}>
      <Rv p={on('proof', 0.5)}><Ui s={54} c={C.goldHi} w={800} style={light}>ఒక గట్టి ఆధారం</Ui></Rv>
      <Rv p={on('wall', 0.5)} dx={-50} dy={0}><Hd s={138} style={{ ...light, lineHeight: 1.2 }}>ఆలయ గోడ<br />మీదే ఉంది</Hd></Rv>
    </Box>
  </>
);

// ---------------------------------------------------------------- p32
const door: Scene = (sp) => {
  const { t, d, on } = sp;
  const cam = handheld(camPath([
    { t: -1.4, pos: [1.7, 1.5, 7.4], look: [0, 2.0, 0], fov: 40 },
    { t: 4.6, pos: [0.35, 1.7, 4.5], look: [-0.35, 1.9, 0], fov: 38 },
    { t: d + 1.2, pos: [-0.75, 1.85, 1.75], look: [-0.98, 1.86, 0.1], fov: 38 }], t), t, 0.5);
  const tw = sp.bt.cues.twelve - sp.bt.s, k = t - tw + 0.9;
  return (
    <>
      <Stage3D shadows {...JV_DOOR_STAGE} exposure={1.4} envIntensity={0.9} q={0.6} cam={cam}>
        <JayaVijayaDoor t={t} light={1.15} glowRow={k > 0 ? Math.min(22, 5 + Math.floor(k * 5)) : -1} glow={0.55 + 0.45 * Math.abs(Math.sin(k * 5 * Math.PI))} />
        <Dust t={t} centre={[-0.8, 1.6, 1.2]} size={[3.4, 2.4, 1.6]} light={[-2.2, 2.4, 1.6]} count={160} />
      </Stage3D>
      <Lower p={Math.min(on('name', 0.6), 1 - on('twelve', 0.3, -0.5))} title="జయ విజయ ద్వారం" sub="జగమోహనంలోకి వెళ్లే దారి" s={64} />
      <Box x={90} y={650}><Chip p={Math.min(on('stone'), 1 - on('twelve', 0.3, -0.5))} s={42}>నల్లని నునుపు రాయి</Chip></Box>
      <Box x={1060} y={250} w={780}>
        <Rv p={on('twelve', 0.4)} dx={60} dy={0}><div style={{ display: 'flex', alignItems: 'baseline', gap: 30, ...light }}><Hd s={300} c={C.goldHi} style={{ lineHeight: 1.05 }}>12</Hd><Hd s={104}>శాసనాలు</Hd></div></Rv>
        <Rv p={on('twelve', 0.4, 0.35)}><Bd s={48} c={C.cream} style={light}>ద్వారానికి రెండు పక్కలా</Bd></Rv>
        <Box x={4} y={490}><Tag k="rec" p={on('twelve', 0.4, 0.7)} s={42} /></Box>
      </Box>
    </>
  );
};
const dated: Scene = ({ T, t, on }) => {
  const up = smooth(on('y1466', 0.65, -0.45)), kg = on('king', 0.6);
  return (
    <>
      <Ground t={T} tone="stone" lx={0.4} ly={0.2} />
      {Array.from({ length: 12 }, (_, i) => {
        const me = i === 4, p = clamp((t - 0.05 - i * 0.045) / 0.4), w = 128, h = 300, x = 90 + i * 146;
        const e = me ? easeOut(kg) : 0;
        return (
          <div key={i} style={{ position: 'absolute', left: x, top: lerp(250, 128, up), width: w, height: h, opacity: clamp(p * 1.5) * (me ? 1 : 1 - 0.62 * kg) * (me ? 1 : 1 - 0.25 * up), transform: `translateY(${(1 - easeOut(p)) * 60 + 3 * Math.sin(T * 0.8 + i)}px) scale(${1 + 0.16 * e})`, zIndex: me ? 2 : 1, ...slabStyle((T * 0.06 + i * 0.05) % 1), ...(me ? { borderColor: kg > 0 ? C.gold : '#4a524e', boxShadow: `0 0 ${70 * e}px rgba(255,190,80,${0.65 * e}), 0 24px 50px rgba(0,0,0,0.6)` } : {}) }}>
            <div style={{ padding: '14px 12px' }}><Carved w={100} h={268} rows={9} seed={i + 3} c={me && kg > 0.4 ? '#FFD98A' : undefined} /></div>
          </div>
        );
      })}
      <Box x={90} y={lerp(640, 474, up)} w={1740}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 34 }}>
          <Rv p={on('king', 0.5)}><Hd s={lerp(108, 64, up)} style={{ ...light, whiteSpace: 'nowrap' }}>గజపతి కపిలేంద్ర దేవుడిది</Hd></Rv>
          <Tag k="rec" p={on('king', 0.4, 0.5)} s={38} />
        </div>
      </Box>
      <Box x={90} y={570} w={900}>
        <Rv p={on('y1466', 0.5, 0.2)}><div style={{ display: 'flex', alignItems: 'baseline', gap: 28, ...light }}><Hd s={210} c={C.goldHi} style={{ lineHeight: 1.1 }}>1466</Hd><Rv p={on('dec', 0.4)} dy={0} dx={-24}><Hd s={92}>డిసెంబరు</Hd></Rv></div></Rv>
      </Box>
      <Paper x={1080} y={560} w={760} h={236} p={on('y1893', 0.5)} pad="26px 38px" from="R" rot={0.6}>
        <div style={{ display: 'flex', gap: 28, alignItems: 'center' }}><Icon k="book" s={96} c={C.red} /><div><Hd s={72} c={C.red} style={{ lineHeight: 1.2 }}>1893</Hd><Bd s={42} style={{ lineHeight: 1.35 }}>అనువదించిన పండితుడు<br /><Mark p={on('calc', 0.6)}>లెక్కగట్టిన తేదీ</Mark></Bd></div></div>
      </Paper>
      <YearRibbon at={1466} from={2018} appear={on('y1466', 0.5, -0.4)} p={on('y1466', 1.5)} y={838} />
    </>
  );
};

// ---------------------------------------------------------------- p33
const LINES: [string, OrnK, string][] = [['crown', 'crown', 'కిరీటం'], ['ear', 'ear', 'కర్ణాభరణాలు'], ['diamond', 'neck', 'హారాలు'], ['feetgem', 'feet', 'బంగారు పాదాలు'], ['bangle', 'bangle', 'కంకణాలు']];
const GEMS: [string, string, string, boolean][] = [['diamond', 'వజ్రాలు', '#d8efff', false], ['ruby', 'కెంపులు', '#d6243c', false], ['pearl', 'ముత్యాలు', '#f3ead8', true], ['emerald', 'పచ్చలు', '#1f9a63', false]];
const list: Scene = ({ t, d, T, on }) => {
  // hold the king whole (the top of the painting stays at the top of the frame), slide right until he has left the frame, and only then go down to the carver and the tray
  const s1 = smooth(over(t, -0.5, 6.2)), s2 = smooth(over(t, 5.4, 11.2)), s3 = smooth(over(t, 9.6, d + 0.6));
  const z = lerp(lerp(1.26, 1.1, s1), 1.3, s2), px = (W - W * z) * s2, py = (H - H * z) * 0.8 * s3;
  return (
    <>
      <Art id="06_gajapati" from={[(W / 2 - px) / (W * z), (H / 2 - py) / (H * z), z]} scrim="R" scrimK={0.45} />
      <Lower p={Math.min(on('gave', 0.6), 1 - on('crown', 0.4, -0.2))} title="జగన్నాథ స్వామికి సమర్పించిన నగలు" sub="1466 శాసనం ఆధారంగా" s={56} />
      {on('wrote') > 0 && (
        <Box x={1040} y={132} w={800} h={820} style={{ ...slabStyle((T * 0.05) % 1), padding: '20px 40px', opacity: clamp(on('wrote', 0.5) * 1.5), transform: `translate(${(1 - easeOut(on('wrote', 0.7))) * 160}px, ${3 * Math.sin(T * 0.7)}px)` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid rgba(231,178,74,0.45)', paddingBottom: 8, marginBottom: 6 }}>
            <Ui s={42} c={C.cream} w={700}>శాసనంలోని జాబితా</Ui><Tag k="rec" s={32} p={on('wrote', 0.4, 0.5)} />
          </div>
          {LINES.map(([q, ic, txt], i) => (
            <div key={q} style={{ height: i === 2 ? 216 : 122, position: 'relative' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 32, height: 122 }}>
                <div style={{ transform: `scale(${backOut(on(q, 0.5))})`, opacity: clamp(on(q, 0.3)) }}><Orn k={ic} s={88} /></div>
                <Cut p={i === 2 ? on('neck', 0.6, -2.9) : on(q, 0.6)} s={i === 3 ? 72 : 76}>{txt}</Cut>
              </div>
              {i === 2 && <div style={{ display: 'flex', gap: 20, marginTop: -4 }}>{GEMS.map(([g, n, c, r]) => <div key={g} style={{ width: 166, textAlign: 'center', opacity: on(g, 0.2) > 0 ? 1 : 0 }}><div style={{ display: 'flex', justifyContent: 'center' }}><Gem c={c} round={r} p={on(g, 0.5)} /></div><Ui s={36} c={C.cream}>{n}</Ui></div>)}</div>}
            </div>
          ))}
        </Box>
      )}
    </>
  );
};
const warn: Scene = ({ t, d, T, on }) => {
  const z = 1 + 0.05 * smooth(t / d);
  return (
    <>
      <Ground t={T} tone="night" lx={0.5} />
      <AbsoluteFill style={{ transform: `scale(${z})` }}>
        <Box x={150} y={190} w={1620} h={690} style={{ ...slabStyle((0.1 + t * 0.09) % 1), overflow: 'hidden' }}>
          <Box x={50} y={26} style={{ opacity: 0.32 }}><Carved w={1520} h={96} rows={2} seed={21} sw={3} /></Box>
          <Box x={50} y={572} style={{ opacity: 0.22 }}><Carved w={1520} h={96} rows={2} seed={22} sw={3} /></Box>
          <Box x={0} y={140} w={1616} style={{ textAlign: 'center' }}>
            <Cut p={on('w1', 1.2)} s={92} c="#F3E3BD">వీటిని ఎవరు తీసుకున్నా</Cut><br />
            <Cut p={on('w2', 0.8)} s={92} c="#F3E3BD">జగన్నాథ స్వామికి</Cut><br />
            <Cut p={on('w3', 0.8)} s={136} c="#F2553F">ద్రోహం చేసినట్టే</Cut>
          </Box>
        </Box>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(900px 620px at 50% 56%, rgba(230,60,35,${0.16 * on('w3', 0.8)}) 0%, rgba(0,0,0,0) 70%)` }} />
      <Box x={0} y={128} w={W} style={{ display: 'flex', justifyContent: 'center', gap: 26, alignItems: 'center' }}><Chip p={clamp((t - 0.3) / 0.5)} s={46}>శాసనం చివర ఒక హెచ్చరిక</Chip><Tag k="rec" p={clamp((t - 0.9) / 0.4)} s={38} /></Box>
    </>
  );
};

// ---------------------------------------------------------------- p34
const dark: Scene = ({ t, T, on }) => {
  const k = smooth(on('dark', 1.0, -0.4)); const fl = 1 + 0.05 * Math.sin(T * 9) * Math.sin(T * 3.7);
  const r = lerp(2300, 700, k) * fl;
  return (
    <>
      <Ground t={T} tone="desk" lx={0.6} />
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${1.02 + 0.012 * t})` }}>
        <DocCard p={clamp(t / 0.6)} x={280} y={200} w={1360} s={62} rot={-1.2} kicker="1893 · శాసనాలను అనువదించిన పండితుడు" title="ఇంకో చిన్న సంగతి" lines={['ఆ ద్వారం దగ్గర', 'చీకటిగా ఉండేది']} lp={[on('door'), on('dark', 0.4)]} hl={1} hlP={on('dark', 0.6, 0.2)}>
          <div style={{ position: 'absolute', right: 60, top: 60, opacity: 0.9 }}><Icon k="book" s={150} c={C.red} /></div>
        </DocCard>
      </div>
      <AbsoluteFill style={{ background: `radial-gradient(circle ${r}px at 34% 57%, rgba(60,24,4,0) 12%, rgba(30,12,3,${0.4 * k}) 42%, rgba(8,4,2,${0.95 * k}) 100%)` }} />
    </>
  );
};
/** A limb between two points (metres). */
const Limb: React.FC<{ a: [number, number, number]; b: [number, number, number]; r: number; children: React.ReactNode }> = ({ a, b, r, children }) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q} castShadow><capsuleGeometry args={[r, n, 5, 10]} />{children}</mesh>;
};
/** A walker who is never drawn: only the shadow of head, body and the open hand on the wall crosses the stone. */
const Walker: React.FC<{ x: number; h?: number; step?: number }> = ({ x, h = 1, step = 0 }) => {
  const m = <meshBasicMaterial colorWrite={false} depthWrite={false} />;
  return (
    <group position={[x, 0.015 * Math.abs(Math.sin(step * 4)), 0.62]} scale={[h, h, 1]}>
      <mesh position={[0, 1.52, 0]} scale={[0.92, 1.18, 1]} castShadow><sphereGeometry args={[0.095, 16, 14]} />{m}</mesh>
      <Limb a={[0, 1.3, 0]} b={[0, 1.42, 0]} r={0.045}>{m}</Limb>
      <Limb a={[-0.02, 0.8, 0]} b={[0, 1.22, 0]} r={0.12}>{m}</Limb>
      <Limb a={[0.06, 1.27, -0.04]} b={[0.24, 1.06, -0.24]} r={0.036}>{m}</Limb>
      <Limb a={[0.24, 1.06, -0.24]} b={[0.45, 1.16, -0.47]} r={0.03}>{m}</Limb>
      <Limb a={[0.45, 1.16, -0.47]} b={[0.485, 1.172, -0.475]} r={0.037}>{m}</Limb>
      {[-0.06, 0.12, 0.3, 0.48, 1.1].map((q, i) => <Limb key={q} a={[0.48, 1.17, -0.485]} b={[0.48 + (i === 4 ? 0.07 : 0.11) * Math.cos(q), 1.17 + (i === 4 ? 0.07 : 0.11) * Math.sin(q), -0.49]} r={0.0115}>{m}</Limb>)}
    </group>
  );
};
const worn: Scene = (sp) => {
  const { t, d, on } = sp;
  const c0 = sp.bt.cues.cent - sp.bt.s, g0 = sp.bt.cues.gone - sp.bt.s;
  const cam = handheld(camPath([
    { t: -1, pos: [-0.35, 1.75, 2.5], look: [-1.15, 1.35, 0.1], fov: 38 },
    { t: 4, pos: [-0.72, 1.12, 1.6], look: [-1.18, 0.95, 0.1], fov: 38 },
    { t: d + 1.2, pos: [-0.95, 0.86, 1.22], look: [-1.17, 0.74, 0.1], fov: 38 }], t), t, 0.5);
  // walkers: slow at first, then the centuries hurry past
  const run = (q: number) => q * 0.6 + 0.4 * Math.pow(Math.max(0, q - c0), 1.6);
  const r0 = sp.bt.cues.rows - sp.bt.s + 0.2, LOOP = 3.4, GAP = 1.13;   // nobody new sets out once the rubbed rows are named
  return (
    <>
      <Stage3D shadows {...JV_DOOR_STAGE} exposure={1.6} envIntensity={0.9} q={0.6} cam={cam}>
        <JayaVijayaDoor t={t} light={0} worn={ss(c0 + 0.3, g0 + 0.5, t)} />
        <LampLight pos={[mix(-2.1, -3.4, ss(r0 - 0.4, g0 + 0.4, t)), 1.6, mix(2.5, 1.9, ss(r0 - 0.4, g0 + 0.4, t))]} t={t} intensity={mix(2.6, 4.6, ss(r0 - 0.4, g0 + 0.4, t))} castShadow flame={false} />
        <pointLight position={[0.6, 1.8, 2.4]} color="#9fb4d8" intensity={2.4} distance={8} decay={2} />
        {[0, 1, 2].map((i) => { const ph = run(t) + 0.9 + i * GAP, last = Math.floor((run(r0 - 1.7) + 0.9 + i * GAP) / LOOP), c = Math.floor(ph / LOOP); return <Walker key={i} x={c > last ? 9 : -3.2 + (ph - c * LOOP)} h={0.95 + 0.05 * i} step={ph} />; })}
        <Dust t={t} centre={[-1.4, 1.0, 0.7]} size={[1.6, 1.4, 0.8]} light={[-2.0, 1.3, 0.7]} count={140} mote={0.008} />
      </Stage3D>
      <Box x={1010} y={300} w={840}>
        <Rv p={Math.min(on('feel', 0.5, -0.5), 1 - on('cent', 0.3, -0.25))}><Hd s={92} style={light}>గోడను తడుముతూ<br />నడిచిన యాత్రికులు</Hd></Rv>
      </Box>
      <Box x={1010} y={300} w={840}>
        <Rv p={on('cent', 0.5, 0.1)}><Hd s={84} c={C.goldHi} style={light}>శతాబ్దాల స్పర్శ</Hd></Rv>
        <Rv p={on('rows', 0.5)} style={{ marginTop: 14 }}><Hd s={100} style={{ ...light, lineHeight: 1.25 }}>కింది వరుస<br />అక్షరాలు</Hd></Rv>
        <div style={{ ...light, fontFamily: FONT.head, fontSize: 100, color: C.cream, lineHeight: 1.25, opacity: on('gone', 0.25) > 0 ? 1 - 0.45 * on('gone', 1) : 0, letterSpacing: on('gone', 1) * 3, filter: `blur(${on('gone', 1) * 1.6}px)` }}>అరిగిపోయాయి</div>
      </Box>
    </>
  );
};

// ---------------------------------------------------------------- p35: the map (coast and rivers from latitude and longitude)
const K = 150, KX = K * Math.cos((17.5 * Math.PI) / 180);
const P2 = (lon: number, lat: number): [number, number] => [(lon - 80) * KX, (17 - lat) * K];
const curve = (pts: [number, number][]) => { // Catmull-Rom through the points
  const q = pts.map(([a, b]) => P2(a, b)); let s = `M${q[0][0].toFixed(1)} ${q[0][1].toFixed(1)}`;
  for (let i = 0; i < q.length - 1; i++) { const a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], e = q[Math.min(q.length - 1, i + 2)]; s += ` C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`; }
  return s;
};
const COAST: [number, number][] = [[80.28, 12.4], [80.3, 13.08], [80.33, 13.45], [80.24, 13.8], [80.13, 14.25], [80.18, 14.6], [80.05, 15.03], [80.1, 15.45], [80.4, 15.77], [80.66, 15.87], [80.82, 15.72], [81.02, 15.74], [81.17, 16.0], [81.3, 16.32], [81.6, 16.32], [81.75, 16.31], [82.1, 16.48], [82.33, 16.62], [82.36, 16.83], [82.27, 16.98], [82.58, 17.24], [83.0, 17.48], [83.31, 17.69], [83.47, 17.9], [83.95, 18.21], [84.14, 18.34], [84.59, 18.88], [84.92, 19.25], [85.2, 19.44], [85.56, 19.69], [85.83, 19.8], [86.12, 19.87], [86.42, 19.98], [86.72, 20.28], [86.95, 20.75], [87.05, 21.25], [87.5, 21.6], [88.2, 21.7], [89.5, 21.75], [91, 21.9]];
const KRISHNA: [number, number][] = [[74.5, 16.8], [76.2, 16.25], [77.3, 16.4], [77.9, 16.2], [78.3, 15.96], [78.87, 16.1], [79.31, 16.57], [79.7, 16.66], [80.05, 16.77], [80.4, 16.6], [80.62, 16.5], [80.82, 16.2], [80.92, 16.0], [80.98, 15.74]];
const GODAVARI: [number, number][] = [[74.5, 19.6], [77.3, 19.1], [78.2, 18.98], [79.2, 18.75], [79.9, 18.8], [80.43, 18.34], [80.89, 17.67], [81.35, 17.42], [81.65, 17.25], [81.78, 17.0], [81.75, 16.7], [81.72, 16.32]];
const GODA2: [number, number][] = [[81.78, 16.94], [82.0, 16.8], [82.33, 16.7]];
const HILLS: [number, number][] = [[78.9, 15.3], [78.75, 15.65], [79.05, 15.85], [79.0, 14.9], [81.4, 17.75], [81.75, 17.9], [82.2, 18.0], [82.5, 18.25], [82.9, 18.35], [83.0, 18.7], [83.5, 18.85], [83.8, 19.2], [84.2, 19.5], [83.3, 19.4], [82.6, 18.75], [84.4, 19.95], [83.9, 20.2]];
const COASTP = curve(COAST), LAND = `${COASTP} L${P2(91, 27).join(' ')} L${P2(68, 27).join(' ')} L${P2(68, 11).join(' ')} L${P2(80.2, 11).join(' ')} Z`;
type Place = { k: string; lon: number; lat: number; n: string; sub: string; side: 'R' | 'B' };
const PLACES: Place[] = [
  { k: 'rjy', lon: 81.8, lat: 17.0, n: 'రాజమహేంద్రవరం', sub: 'ఆయన ఆధీనంలో', side: 'R' },
  { k: 'kvd', lon: 80.26, lat: 16.26, n: 'కొండవీడు', sub: 'ఆయన ప్రతినిధి పాలన', side: 'R' },
  { k: 'wgl', lon: 79.61, lat: 17.95, n: 'ఓరుగల్లు కోట', sub: 'కొడుకు వేయించిన శాసనం', side: 'R' },
  { k: 'ssm', lon: 78.87, lat: 16.07, n: 'శ్రీశైలం', sub: 'దానాలు చేశాడు', side: 'B' },
];
const map: Scene = ({ t, T, on }) => {
  type V = [number, number, number];
  let v: V = [82.6, 17.6, 1.02];
  const go = (to: V, k: number) => { const e = smooth(k); v = [lerp(v[0], to[0], e), lerp(v[1], to[1], e), lerp(v[2], to[2], e)]; };
  go([82.3, 17.6, 1.1], t / 3); go([80.9, 17.0, 1.78], on('read', 2.6)); go([81.3, 16.95, 2.0], on('rjy', 1.6, -0.3)); go([80.75, 16.75, 2.02], on('kvd', 1.6, -0.4)); go([80.45, 17.15, 2.02], on('wgl', 1.7, -0.5)); go([80.3, 16.75, 2.0], on('ssm', 1.7, -0.6)); go([80.65, 16.85, 2.08], on('krishna', 3.4, -0.3));
  const [cx, cy] = P2(v[0], v[1]), z = v[2] + 0.012 * Math.sin(T * 0.4);
  const at = (lon: number, lat: number): [number, number] => { const [x, y] = P2(lon, lat); return [W / 2 + (x - cx) * z, H / 2 + (y - cy) * z]; };
  const puri = at(85.83, 19.81), kr = on('krishna', 1.6), tel = Math.min(on('telugu', 0.8), 1 - on('rjy', 0.5, -0.4));
  const next = (i: number) => { const n = ['kvd', 'wgl', 'ssm', 'krishna'][i]; return on(n, 0.4, -0.2); };
  return (
    <AbsoluteFill style={{ background: '#7fa3a5', overflow: 'hidden' }}>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <pattern id="sea" width={46} height={20} patternUnits="userSpaceOnUse"><path d="M4 11 q6 -6 12 0 q6 6 12 0" fill="none" stroke="rgba(30,70,78,0.28)" strokeWidth={1.6} /></pattern>
          <radialGradient id="landg" gradientUnits="userSpaceOnUse" cx={-60} cy={20} r={1100}><stop offset="0" stopColor="#f6e6c0" /><stop offset="0.55" stopColor="#ecd5a4" /><stop offset="1" stopColor="#d3b27a" /></radialGradient>
          <radialGradient id="tel"><stop offset="0" stopColor="rgba(208,122,30,0.55)" /><stop offset="0.6" stopColor="rgba(208,122,30,0.28)" /><stop offset="1" stopColor="rgba(208,122,30,0)" /></radialGradient>
        </defs>
        <g transform={`translate(${W / 2 - cx * z} ${H / 2 - cy * z}) scale(${z})`}>
          <rect x={-3000} y={-2000} width={6000} height={4000} fill="url(#sea)" transform={`translate(${(T * 3) % 46} 0)`} />
          {[64, 44, 27, 13].map((w, i) => <path key={w} d={COASTP} fill="none" stroke={`rgba(233,246,240,${0.13 + i * 0.09})`} strokeWidth={w} strokeLinejoin="round" />)}
          <path d={LAND} fill="url(#landg)" />
          <path d={COASTP} fill="none" stroke="#6b4522" strokeWidth={2.6} strokeLinejoin="round" />
          <ellipse cx={P2(80, 16.7)[0]} cy={P2(80, 16.7)[1]} rx={390} ry={300} fill="url(#tel)" opacity={on('telugu', 1.2)} transform={`rotate(-32 ${P2(80, 16.7).join(' ')})`} />
          {HILLS.map(([a, b], i) => { const [x, y] = P2(a, b); return <g key={i}><path d={`M${x - 15} ${y + 8} Q${x - 4} ${y - 15} ${x} ${y - 14} Q${x + 5} ${y - 13} ${x + 16} ${y + 8}`} fill="#dcc08c" stroke="rgba(107,69,34,0.6)" strokeWidth={1.7} /><path d={`M${x + 3} ${y - 9} l6 13 M${x + 8} ${y - 3} l4 8`} stroke="rgba(107,69,34,0.45)" strokeWidth={1.3} /></g>; })}
          {[GODAVARI, GODA2].map((g, i) => <path key={i} d={curve(g)} fill="none" stroke="#5f97a3" strokeWidth={i ? 2.4 : 3.6} strokeLinecap="round" />)}
          <path d={curve(KRISHNA)} fill="none" stroke="#5f97a3" strokeWidth={3.8} strokeLinecap="round" />
          {kr > 0 && <><path d={curve(KRISHNA)} fill="none" stroke="rgba(190,238,250,0.75)" strokeWidth={15} strokeLinecap="round" pathLength={1} strokeDasharray={`${smooth(kr)} 1`} /><path d={curve(KRISHNA)} fill="none" stroke="#0f6f8c" strokeWidth={6.5} strokeLinecap="round" pathLength={1} strokeDasharray={`${smooth(kr)} 1`} /></>}
          <path d={curve([[85.83, 19.81], [84.1, 18.75], [82.9, 17.75], [81.8, 17.0]])} fill="none" stroke={C.red} strokeWidth={4.5} strokeDasharray="13 9" strokeDashoffset={-T * 10} opacity={0.85} mask="url(#rt)" />
          <mask id="rt"><path d={curve([[85.83, 19.81], [84.1, 18.75], [82.9, 17.75], [81.8, 17.0]])} fill="none" stroke="#fff" strokeWidth={30} pathLength={1} strokeDasharray={`${smooth(on('telugu', 1.8))} 1`} /></mask>
        </g>
      </svg>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 48%, rgba(40,20,8,0) 48%, rgba(40,20,8,0.55) 100%)' }} />
      {/* Puri */}
      <Pin x={puri[0]} y={puri[1]} p={clamp((t - 0.3) / 0.5)} c={C.red} /><Box x={puri[0] + 34} y={puri[1] - 44}><Chip p={clamp((t - 0.4) / 0.5)} s={52}>పూరీ</Chip></Box>
      <Box x={at(79.9, 0)[0] - 400} y={at(0, 17.0)[1] - 70} w={800} style={{ textAlign: 'center', opacity: tel }}><Hd s={112} c={C.redDeep} style={{ textShadow: '0 0 24px rgba(255,240,205,1), 0 0 8px rgba(255,240,205,1)' }}>తెలుగు నేల</Hd></Box>
      {PLACES.map((pl, i) => {
        const [x, y] = at(pl.lon, pl.lat), p = on(pl.k, 0.5), off = easeOut(next(i)); if (p <= 0) return null;
        const seen = 1 - off;
        return (
          <React.Fragment key={pl.k}>
            <Pin x={x} y={y} p={p} c={off < 0.5 ? C.red : '#7c4a1e'} ring={(T * 0.8) % 1} on={off < 0.5} />
            <div style={{ position: 'absolute', left: pl.side === 'R' ? x + 34 : x, top: pl.side === 'R' ? y - 52 : y + 26, transform: `${pl.side === 'B' ? 'translateX(-50%) ' : ''}scale(${lerp(1, 0.78, off)})`, transformOrigin: pl.side === 'R' ? '0 50px' : '50% 0' }}>
              <Chip p={p} s={56} bg={off < 0.5 ? 'rgba(126,23,16,0.94)' : undefined} style={{ textAlign: pl.side === 'B' ? 'center' : 'left', whiteSpace: 'nowrap' }}>
                {pl.n}{seen > 0.02 && <div style={{ fontSize: 42, fontWeight: 600, color: C.goldHi, lineHeight: 1.5, overflow: 'hidden', paddingTop: 8 * seen, maxHeight: 78 * seen, opacity: seen * clamp(on(pl.k, 0.3, i === 2 ? 0.4 : 0.15)) }}>{pl.sub}</div>}
              </Chip>
            </div>
          </React.Fragment>
        );
      })}
      <Paper x={1230} y={600} w={610} p={on('krishna', 0.5, 0.2)} pad="26px 40px 24px" from="R" rot={0.8}>
        <Hd s={62} c={'#0f5f78'} style={{ lineHeight: 1.25 }}>కృష్ణా నది ఒడ్డున<br /><span style={{ color: C.ink }}>మరణించాడని…</span></Hd>
        <Rv p={on('panji', 0.4, -0.3)} hold style={{ display: 'flex', alignItems: 'center', gap: 22, marginTop: 12 }}><Icon k="book" s={74} c={C.bel} /><Bd s={44} style={{ lineHeight: 1.3 }}><Mark p={on('panji', 0.7)}>మాదలా పాంజి</Mark><br />చెప్పే మాట</Bd></Rv>
      </Paper>
      <Box x={90} y={136}><Tag k="rec" p={Math.min(on('read', 0.5), 1 - on('panji', 0.3, -0.4))} s={42} label="ఆయన శాసనాల ప్రకారం" /></Box>
      <Box x={90} y={136}><Tag k="bel" p={on('panji', 0.4)} s={42} label="గ్రంథం చెప్పే మాట" /></Box>
    </AbsoluteFill>
  );
};
const Pin: React.FC<{ x: number; y: number; p: number; c: string; ring?: number; on?: boolean }> = ({ x, y, p, c, ring = 0, on }) => p <= 0 ? null : (
  <div style={{ position: 'absolute', left: x, top: y }}>
    {on && <div style={{ position: 'absolute', left: -60, top: -60, width: 120, height: 120, borderRadius: '50%', border: `5px solid ${c}`, transform: `scale(${0.25 + ring * 0.75})`, opacity: 1 - ring, boxSizing: 'border-box' }} />}
    <div style={{ position: 'absolute', left: -17, top: -17, width: 34, height: 34, borderRadius: '50%', background: c, border: '5px solid #FFF6E2', boxSizing: 'border-box', boxShadow: '0 5px 14px rgba(0,0,0,0.6)', transform: `translateY(${(1 - backOut(p)) * -70}px) scale(${0.6 + 0.4 * backOut(p)})`, opacity: clamp(p * 3) }} />
  </div>
);

// ---------------------------------------------------------------- p36
const elephants: Scene = ({ t, d, on }) => {
  const s2 = on('suna', 0.6), out = on('suna', 0.3, -0.32);
  return (
    <>
      <Art id="07_elephants" from={[0.2, 0.62, 1.32]} to={[0.72, 0.42, 1.12]} u={t / d} scrim="T" scrimK={0.72} />
      <Box x={90} y={150} w={1740} style={{ opacity: 1 - out, transform: `translateX(${-70 * easeOut(out)}px)` }}>
        <Rv p={on('sixteen', 0.5)}><div style={{ display: 'flex', alignItems: 'baseline', gap: 30, ...light }}><Hd s={220} c={C.goldHi} style={{ lineHeight: 1.05 }}>16</Hd><Hd s={108}>ఏనుగుల మీద సంపద</Hd></div></Rv>
        <Tag k="bel" p={on('trad', 0.4)} s={50} label="సంప్రదాయం చెబుతుంది" style={{ marginTop: 6 }} />
      </Box>
      {s2 > 0 && <Box x={90} y={150} w={1740}>
        <Rv p={s2} dx={70} dy={0}><div style={{ display: 'flex', alignItems: 'baseline', gap: 34, ...light, whiteSpace: 'nowrap' }}><Hd s={150}>సునా బేష</Hd><Rv p={on('gold', 0.5)} dx={40} dy={0}><Hd s={104} c={C.goldHi}>= స్వర్ణాలంకారం</Hd></Rv></div></Rv>
        <Tag k="bel" p={on('said', 0.4, -0.9)} s={50} label="అప్పటి నుంచే మొదలైందని అంటారు" style={{ marginTop: 14 }} />
      </Box>}
    </>
  );
};
const noeleph: Scene = ({ t, T, on }) => {
  const sa = smooth(on('some', 0.35, -0.2)), sb = smooth(on('some', 0.5, 0.1));
  return (
    <>
      <Ground t={T} tone="stone" lx={0.6} />
      {sa < 1 && <div style={{ position: 'absolute', inset: 0, transform: `translateX(${-500 * sa}px) scale(${1 + 0.01 * t})`, opacity: 1 - sa }}>
        <Box x={180} y={150} w={820} h={800} style={{ ...slabStyle((T * 0.05) % 1), padding: '34px 50px' }}>
          <Ui s={50} c={C.goldHi} w={800}>1466 శాసనం</Ui>
          {LINES.map(([k, ic, tx], i) => <Rv key={k} p={clamp((t - 0.25 - i * 0.12) / 0.4)} dx={-30} dy={0} style={{ display: 'flex', alignItems: 'center', gap: 26, height: 126 }}><Orn k={ic} s={78} /><Hd s={62} c="#E9D4A0">{tx}</Hd></Rv>)}
        </Box>
        <Box x={1080} y={200}><Crop id="07_elephants" w={720} h={410} cx={0.27} cy={0.66} z={2300} style={{ border: `4px solid ${C.gold}`, filter: `grayscale(${on('none', 0.5)}) brightness(${1 - 0.35 * on('none', 0.5)})`, opacity: clamp((t - 0.7) / 0.5) }} /></Box>
        <Box x={1080} y={360} w={720} style={{ textAlign: 'center' }}><Stamp low p={on('none', 0.3)} s={86}>ప్రస్తావన లేదు</Stamp></Box>
        <Box x={1080} y={690} w={720} style={{ textAlign: 'center' }}><Hd s={92} style={light}>ఏనుగులు?</Hd></Box>
      </div>}
      {sb > 0 && <div style={{ position: 'absolute', inset: 0, transform: `translateX(${260 * (1 - sb)}px)`, opacity: sb }}>
        <Box x={120} y={170} w={1680} style={{ textAlign: 'center' }}><Ui s={56} c={C.goldHi} w={800} style={light}>కొన్ని చోట్ల ఏనుగులకు బదులు</Ui></Box>
        <Box x={120} y={300}><Crop id="07_elephants" w={660} h={400} cx={0.3 + 0.01 * t} cy={0.63} z={2250} style={{ border: '4px solid rgba(231,178,74,0.8)', opacity: 1 - 0.45 * on('carts', 0.6) }} /></Box>
        <Box x={120} y={730} w={660} style={{ textAlign: 'center' }}><Hd s={88} style={{ opacity: 1 - 0.45 * on('carts', 0.6) }}>16 ఏనుగులు</Hd></Box>
        <Box x={790} y={430} w={150} style={{ textAlign: 'center' }}><Hd s={130} c={C.gold}>→</Hd></Box>
        <Box x={960} y={310} w={860} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px 20px' }}>{Array.from({ length: 16 }, (_, i) => <div key={i} style={{ opacity: clamp(on('carts', 0.9, -0.3) * 8 - i * 0.45), transform: `translateX(${(1 - easeOut(clamp(on('carts', 0.9, -0.3) * 4 - i * 0.2))) * 90 - 3 * Math.sin(T * 1.2 + i)}px)` }}><Cart s={118} /></div>)}</Box>
        <Box x={960} y={730} w={800} style={{ textAlign: 'center' }}><Rv p={on('carts', 0.5)}><Hd s={88} c={C.goldHi}>16 బండ్లు</Hd></Rv></Box>
      </div>}
    </>
  );
};
const split: Scene = ({ t, T, on }) => (
  <>
    <Ground t={T} tone="desk" />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.008 * t})` }}>
      <Compare p={t / 0.5} y={190} h={660} lh="నగల జాబితా" rh="ఏనుగుల లెక్క" lc={C.rec} rc={C.bel} pl={clamp((t - 0.4) / 0.5)} pr={Math.max(0.28 * clamp((t - 0.4) / 0.5), on('eleph', 0.4))}
        l={<><div style={{ width: 660, height: 300, ...slabStyle(0.3), display: 'flex', alignItems: 'center', justifyContent: 'space-evenly' }}>{(['crown', 'ear', 'neck', 'bangle'] as const).map((k) => <Orn key={k} k={k} s={122} />)}</div><div style={{ marginTop: 34 }}><Tag k="rec" p={on('rec', 0.35)} s={62} label="రికార్డు" /></div></>}
        r={<><Crop id="07_elephants" w={660} h={300} cx={0.28 + 0.01 * t} cy={0.67} z={2100} /><div style={{ marginTop: 34 }}><Tag k="bel" p={on('trad', 0.35)} s={62} label="సంప్రదాయం" /></div></>} />
      {/* the empty place waits for its picture; the sign comes only when both sides are there */}
      <div style={{ position: 'absolute', left: 1026, top: 340, width: 660, height: 300, borderRadius: 10, border: `4px dashed ${C.bel}`, boxSizing: 'border-box', opacity: 0.45 * clamp((t - 0.5) / 0.4) * (1 - on('eleph', 0.35)) }} />
      {on('eleph') > 0 && <div style={{ position: 'absolute', left: 914, top: 474, width: 92, height: 92, borderRadius: '50%', background: C.paper, border: `4px solid ${C.gold}`, boxSizing: 'border-box', textAlign: 'center', fontFamily: FONT.ui, fontWeight: 800, fontSize: 50, lineHeight: '92px', color: C.ink, transform: `scale(${backOut(on('eleph', 0.4, 0.3))})` }}>≠</div>}
    </div>
  </>
);

// ---------------------------------------------------------------- p37
/** Two crossed swords, in the line style of QIcon. */
const Swords: React.FC<Ln> = ({ s = 84, c = C.gold, w = 4.5 }) => (
  <svg width={s} height={s} viewBox="0 0 64 64" style={{ flex: 'none', display: 'block' }}><g {...stroke(c, w)}>{[1, -1].map((k) => <g key={k} transform={`translate(32 0) scale(${k} 1)`}><path d="M-24 8 L14 46" /><path d="M5 50 L18 37" /><path d="M14 46 L23 55" /></g>)}</g></svg>
);
const panji: Scene = ({ t, d, on }) => {
  const story = (k: string, y: number, tx: string, ic: React.ReactNode) => { const q = on(k, 0.5), f = easeOut(on('from', 0.7, -0.1)); return (
    <Rv p={q} dx={60} dy={0} style={{ position: 'absolute', left: 1190, top: y, transform: `translateX(${-20 * f + (1 - easeOut(q)) * 60}px)` }}><div style={{ width: 660, whiteSpace: 'nowrap', background: 'rgba(24,14,8,0.9)', borderLeft: `9px solid ${C.gold}`, borderRadius: 10, padding: '26px 34px 16px', display: 'flex', gap: 28, alignItems: 'center' }}>{ic}<Hd s={76}>{tx}</Hd></div></Rv>); };
  const f = on('from', 0.8, -0.1);
  return (
    <>
      <Art id="08_palm_leaf" from={[0.56, 0.5, 1.04]} to={[0.46, 0.48, 1.22]} u={t / d} vig={0.4} />
      <Box x={1160} y={170}><Chip p={clamp((t - 0.2) / 0.5)} s={52} bg="rgba(126,23,16,0.94)">ఇక్కడ ఒక జాగ్రత్త</Chip></Box>
      {story('wealth', 320, 'పాత సంపద కథలు', <QIcon k="jewel" s={84} />)}
      {story('raids', 500, 'దాడుల కథలు', <Swords s={84} />)}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>{[395, 575].map((y) => <path key={y} d={`M1160 ${y} C 1060 ${y}, 1000 ${y + 10}, ${820 + (y - 395) * 0.2} ${500 + (y - 395) * 0.45}`} fill="none" stroke={C.red} strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={`${smooth(f)} 1`} opacity={f > 0 ? 0.95 : 0} />)}</svg>
      <Box x={1090} y={700}><Rv p={on('from', 0.5)}><div style={{ background: 'rgba(24,14,8,0.92)', border: `3px solid ${C.gold}`, borderRadius: 14, padding: '22px 44px 12px' }}><Ui s={42} c={C.goldHi}>చాలావరకు వచ్చింది ఇక్కడి నుంచే</Ui><Hd s={104} style={{ lineHeight: 1.3 }}>మాదలా పాంజి</Hd></div></Rv></Box>
    </>
  );
};
const caution: Scene = ({ t, d, on }) => (
  <>
    <Art id="08_palm_leaf" from={[0.36, 0.44, 1.32]} to={[0.3, 0.52, 1.2]} u={t / d} dim={0.55} />
    <Quote p={t / 0.6} x={190} y={230} w={1540} s={78} text="వేరే ఆధారంతో సరిపోలితే తప్ప దాన్ని పూర్తిగా నమ్మలేం" hl="పూర్తిగా నమ్మలేం" mark={on('notfull', 0.8)} who="ఒక చరిత్రకారుడు" date="1891" tag="rec" />
    <Box x={0} y={760} w={W} style={{ textAlign: 'center' }}><Rv p={on('y1891', 0.5)}><div style={{ display: 'inline-flex', alignItems: 'baseline', gap: 26, ...light }}><Hd s={150} c={C.goldHi} style={{ lineHeight: 1.1 }}>1891</Hd><Hd s={78}>లోనే రాసిన మాట</Hd></div></Rv></Box>
  </>
);

// ---------------------------------------------------------------- p38
const eighteen: Scene = ({ t, d, on }) => {
  const k = on('n', 1.3) * 18;
  return (
    <>
      <Art id="01_temple_dawn" from={[0.66, 0.42, 1.3]} to={[0.6, 0.46, 1.12]} u={t / d} dim={0.62} />
      <Box x={110} y={190}><Rv p={on('n', 0.4)}><div style={{ display: 'flex', alignItems: 'baseline', gap: 34, ...light }}><Hd s={330} c={C.goldHi} style={{ lineHeight: 1.05, minWidth: 370 }}>{Math.max(1, Math.min(18, Math.ceil(k)))}</Hd><Hd s={130}>సార్లు దాడులు</Hd></div></Rv></Box>
      <svg width={1700} height={230} style={{ position: 'absolute', left: 120, top: 600 }}>
        {Array.from({ length: 18 }, (_, i) => { const g = Math.floor(i / 5), n = i % 5, q = clamp(k - i), x = 20 + g * 370; if (q <= 0) return null; const [x1, y1, x2, y2] = n === 4 ? [x - 14, 150, x + 226, 50] : [x + 20 + n * 56, 20, x + 12 + n * 56, 190]; return <path key={i} d={`M${x1} ${y1} L${lerp(x1, x2, q)} ${lerp(y1, y2, q)}`} {...stroke(n === 4 ? '#E8543F' : C.cream, 15)} opacity={0.92} />; })}
      </svg>
      <Box x={120} y={850}><Tag k="bel" p={on('said', 0.35, -0.2)} s={54} label="అంటారు" /></Box>
    </>
  );
};
const RAIDS: [string, string][] = [['', 'రక్తబాహు'], ['1340', 'ఇలియాస్ షా'], ['1360', 'ఫిరోజ్ షా తుగ్లక్'], ['1509', 'ఇస్మాయిల్ ఘాజీ'], ['1568', 'కాలాపహాడ్'], ['1592', 'సులేమాన్, ఉస్మాన్'], ['1601', 'మీర్జా ఖుర్రం'], ['1610', 'కేశోదాస్ మారు'], ['1611', 'కల్యాణ్ మల్ల'], ['1617', 'ముకర్రం ఖాన్'], ['1621', 'మీర్జా అహ్మద్ బేగ్'], ['1645', 'మీర్జా మక్కీ']];
const magazine: Scene = ({ t, d, T, on }) => {
  const sc = smooth(over(t, 5.0, d - 0.8)) * 178; // about two rows, then at rest with the top row clear of the mask
  return (
    <>
      <Ground t={T} tone="desk" lx={0.7} />
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.006 * t})` }}>
        <Paper x={110} y={150} w={640} h={790} p={clamp(t / 0.6)} rot={-2.4} pad={0} from="L" style={{ overflow: 'hidden', background: 'linear-gradient(170deg,#8d2219,#5e120d)' }}>
          <div style={{ padding: '46px 44px' }}><Ui s={44} c={C.goldHi} w={800}>ఒడిశా ప్రభుత్వ పత్రిక</Ui><Hd s={104} style={{ lineHeight: 1.2, marginTop: 8 }}>2011<br />జూలై</Hd><div style={{ height: 5, background: C.gold, width: 220, margin: '14px 0 26px' }} /></div>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}><Crop id="01_temple_dawn" w={640} h={350} cx={0.72} cy={0.42} z={1000} style={{ borderRadius: 0 }} /></div>
        </Paper>
        <Paper x={800} y={130} w={1010} h={820} p={on('art', 0.6)} rot={0.7} pad="34px 54px" from="R">
          <Kicker s={40}>ఒక వ్యాసం</Kicker>
          <Hd s={74} c={C.ink} style={{ lineHeight: 1.25 }}>ఆలయం మీద దాడులు</Hd>
          <Rv p={on('base', 0.5)} hold><div style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 6 }}><Icon k="book" s={62} c={C.bel} /><Bd s={46}><Mark p={on('base', 0.7)}>మాదలా పాంజి ఆధారంగా</Mark></Bd></div></Rv>
          <div style={{ position: 'relative', height: 420, marginTop: 16, overflow: 'hidden', borderTop: `3px solid ${C.line}`, WebkitMaskImage: 'linear-gradient(180deg, transparent 0, #000 5%, #000 84%, transparent 100%)' }}>
            {Array.from({ length: 6 }, (_, i) => <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: 16 + i * 84, height: 84, opacity: clamp(on('art', 0.4, 0.25 + i * 0.09)) * (1 - on('names', 0.3, -0.5)), borderBottom: `2px solid ${C.line}`, display: 'flex', alignItems: 'center', gap: 60, boxSizing: 'border-box' }}><div style={{ width: 130, height: 30, borderRadius: 6, background: 'rgba(179,38,30,0.4)' }} /><div style={{ width: 300 + ((i * 137) % 260), height: 26, borderRadius: 6, background: 'rgba(42,26,14,0.28)' }} /></div>)}
            <div style={{ transform: `translateY(${16 - sc}px)` }}>
              {RAIDS.map(([y, n], i) => <Rv key={n} p={on('names', 0.4, -0.5 + i * 0.12)} dx={-24} dy={0} hold><div style={{ display: 'flex', alignItems: 'center', height: 84, borderBottom: `2px solid ${C.line}` }}><Hd s={56} c={C.red} style={{ width: 200 }}>{y || '—'}</Hd><Bd s={50}>{n}</Bd></div></Rv>)}
            </div>
          </div>
          <Rv p={on('names', 0.4, 0.4)}><Bd s={48} c={C.inkSoft} style={{ paddingLeft: 200, paddingTop: 8, opacity: 0.75 }}>… మరికొన్ని</Bd></Rv>
        </Paper>
      </div>
    </>
  );
};

// ---------------------------------------------------------------- p39
const LOOT: [string, string][] = [['1610', 'ఆలయ ఖజానా'], ['1617', 'సంపద, బంగారం'], ['1647', 'వజ్రాలు, ముత్యాలు, బంగారం']];
const loot: Scene = ({ t, T, on }) => {
  const m = on('much', 0.5);
  return (
    <>
      <Ground t={T} tone="teak" lx={0.5} />
      <Box x={110} y={134} w={1700}><Rv p={on('ten', 0.5, -0.5)}><div style={{ display: 'flex', alignItems: 'baseline', gap: 26, ...light, whiteSpace: 'nowrap' }}><Ui s={62} c={C.cream}>సుమారు</Ui><Hd s={170} c={C.goldHi} style={{ lineHeight: 1.1 }}>10</Hd><Hd s={74}>దాడుల్లో ఖజానా దోపిడీ ప్రస్తావన</Hd></div></Rv></Box>
      <Box x={1520} y={206}><Tag k="rec" p={on('ten', 0.4, 0.4)} s={40} /></Box>
      <Paper x={150} y={390} w={1620} h={540} p={clamp((t - 0.3) / 0.6)} pad={0} rot={-0.5 + 0.25 * Math.sin(T * 0.4)}>
        <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 560, background: `rgba(179,38,30,${0.12 * m})`, borderLeft: `3px solid ${C.line}` }} />
        {['సంవత్సరం', 'పత్రిక చెప్పింది', 'ఎంత పోయింది?'].map((h, i) => <Box key={h} x={[50, 350, 1110][i]} y={24}><Ui s={42} c={i === 2 && m > 0 ? C.red : C.inkSoft} w={800}>{h}{i === 1 && <span style={{ color: C.red }}> · ఉదాహరణకు 3</span>}</Ui></Box>)}
        <div style={{ position: 'absolute', left: 40, right: 40, top: 98, height: 4, background: C.red }} />
        {LOOT.map(([y, s], i) => { const q = clamp((t - 0.9 - i * 0.55) / 0.45), yy = 118 + i * 136; return (
          <React.Fragment key={y}>
            <Box x={50} y={yy + 14}><Rv p={q} dy={14}><Hd s={76} c={C.red}>{y}</Hd></Rv></Box>
            <Box x={350} y={yy + 24} w={750}><Rv p={q} dy={14}><Bd s={50} style={{ whiteSpace: 'nowrap' }}>{s}</Bd></Rv></Box>
            <Box x={1130} y={yy + 30} w={440} h={78} style={{ border: `4px dashed ${m > 0 ? C.red : C.line}`, borderRadius: 10, opacity: q, transform: `scale(${1 + 0.05 * Math.sin(clamp((t - 4.1 - i * 0.3) / 0.5) * Math.PI)})` }} />
            {i < 2 && <div style={{ position: 'absolute', left: 40, right: 40, top: yy + 130, height: 2, background: C.line }} />}
          </React.Fragment>); })}
        <Box x={1160} y={262}><Stamp p={on('none', 0.3)} s={86}>రాసి లేదు</Stamp></Box>
      </Paper>
    </>
  );
};
const gift: Scene = ({ t, T, on }) => {
  const k = easeOut(on('king', 0.7, -0.2));
  return (
    <>
      <Ground t={T} tone="teak" lx={0.3} ly={0.5} dust={60} />
      <div style={{ position: 'absolute', left: lerp(710, 190, k), top: 300, transform: `translateY(${(1 - backOut(t / 0.6)) * -260 + 8 * Math.sin(T * 1.4)}px)`, opacity: clamp(t * 4), filter: 'drop-shadow(0 40px 40px rgba(0,0,0,0.6))' }}><FlatCoin s={500} a={t * 1.7 - 0.6} /></div>
      <Box x={0} y={150} w={W} style={{ textAlign: 'center' }}><Rv p={Math.min(clamp((t - 0.2) / 0.5), 1 - on('king', 0.3, -0.3))}><Hd s={104} style={light}>ఒక చిన్న ఉదాహరణ</Hd></Rv></Box>
      <Box x={820} y={390} w={1030}><Rv p={on('king', 0.5)} dx={60} dy={0}><Ui s={56} c={C.goldHi} w={800} style={light}>సమర్పించినది</Ui><Hd s={118} style={{ ...light, lineHeight: 1.24 }}>మొదటి<br />రామచంద్ర దేవుడు</Hd></Rv></Box>
    </>
  );
};
const coins: Scene = (sp) => {
  const { t, d, on } = sp;
  const n0 = sp.bt.cues.now - sp.bt.s - 0.9, o0 = sp.bt.cues.one - sp.bt.s;
  // the pile thins out with the counter down to its first coin; that very coin, lying flat on the cloth, is then lifted and stood up
  const lift = o0 - 0.12, fall = ss(n0, lift, t), up = ss(lift, o0 + 0.55, t), left = 1 - fall;
  const pile = Math.min(400, 1 + 399 * left, 1 + 999 * Math.pow(left, 1.65));
  const cam = camPath([
    { t: -0.8, pos: [-0.3, 0.2, 0.42], look: [0.05, 0.03, 0], fov: 34 },
    { t: 2.2, pos: [0.02, 0.15, 0.4], look: [0.07, 0.035, 0], fov: 34 },
    { t: d + 0.8, pos: [0.12, 0.085, 0.27], look: [0.05, 0.045, 0], fov: 34 }], t);
  return (
    <>
      <Stage3D shadows q={0.75} exposure={1.3} envIntensity={1.7} envRot={t * 16} bg="#0a0503" fog={['#0a0503', 0.45, 1.5]} cam={cam}>
        <LampLight pos={[-0.34, 0.42, 0.26]} t={t} intensity={0.12} castShadow flame={false} distance={3} />
        <pointLight position={[0.4, 0.3, -0.35]} color="#ffb060" intensity={0.12} distance={2} decay={2} />
        <Floor size={[7, 7]} mat={mat('velvetRed', { tint: '#8c6f68' })} tile={TILE.velvetRed} position={[0, 0, 0]} receiveShadow />
        <CoinPile max={400} count={t < lift ? pile : 0} spread={0.1} />
        {/* the fine coin already covers the pile's plain first coin while the last others leave, so its face does not change in the clear */}
        {t >= lift - 0.2 && <group position={[mix(-0.00047, 0, up), mix(0.00155, 0.05, up), mix(-0.00698, 0, up)]} rotation={[0, (0.05 + (Math.max(t, lift) - o0) * 0.22) * Math.PI * 2, 0]}><group rotation={[(up - 1) * Math.PI / 2, 0, 0]}><Coin scale={mix(1.01, 2.7, up)} lean={6 * up} /></group></group>}
        <Dust t={t} centre={[0, 0.16, 0]} size={[0.7, 0.3, 0.4]} light={[-0.2, 0.3, 0.15]} reach={0.5} count={70} mote={0.0022} />
      </Stage3D>
      <Box x={1040} y={190} w={820}>
        <div style={light}>
          <Rv p={t / 0.4} dx={50} dy={0}><Counter to={1} from={1000} p={fall > 0 ? 1 - Math.pow(1 - fall, 0.55) : 0} s={270} /></Rv>
          <div style={{ position: 'relative', height: 130 }}><Box x={0} y={0}><Rv p={Math.min(clamp((t - 0.3) / 0.4), 1 - on('one', 0.25, -0.26))}><Hd s={88}>బంగారు నాణేలు</Hd></Rv></Box><Box x={0} y={0}><Rv p={on('one', 0.35)}><Hd s={88}>మిగిలింది ఒక్కటే</Hd></Rv></Box></div>
          <Tag k="rec" p={on('gave', 0.4, 0.3)} s={42} />
        </div>
      </Box>
    </>
  );
};
const NX = 50, NY = 20;
const rest: Scene = ({ t, T, on }) => {
  const g = smooth(on('raid', 4.2)), keep = 527;
  const dots = React.useMemo(() => { const r = seeded(44); return Array.from({ length: NX * NY }, (_, i) => ({ x: 24 + (i % NX) * 34.4, y: 20 + Math.floor(i / NX) * 23, k: 0.12 + 0.82 * ((i % NX) / NX) + (r() - 0.5) * 0.18 })); }, []);
  const [kx, ky] = [dots[keep].x, dots[keep].y];
  return (
    <>
      <Ground t={T} tone="teak" lx={0.5} ly={0.2} />
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.005 * t})` }}>
        <svg width={1730} height={480} style={{ position: 'absolute', left: 95, top: 126, overflow: 'visible' }}>
          <defs><radialGradient id="dg" cx="35%" cy="30%"><stop offset="0" stopColor="#fff0b5" /><stop offset="0.5" stopColor="#e7b24a" /><stop offset="1" stopColor="#94611a" /></radialGradient></defs>
          {dots.map((o, i) => { if (i === keep) return null; const q = clamp((g * 1.15 - o.k) / 0.12); return q < 1 ? <circle key={i} cx={o.x} cy={o.y + 26 * q * q} r={9.4} fill="url(#dg)" opacity={1 - q} /> : <circle key={i} cx={o.x} cy={o.y} r={8} fill="none" stroke="rgba(231,178,74,0.2)" strokeWidth={1.6} />; })}
          <circle cx={kx} cy={ky} r={9.4 + 13 * g + 2 * Math.sin(T * 3)} fill="url(#dg)" style={{ filter: `drop-shadow(0 0 ${10 + 26 * g}px rgba(255,215,120,1))` }} />
          <circle cx={kx} cy={ky} r={34 + 26 * ((T * 0.7) % 1)} fill="none" stroke={C.goldHi} strokeWidth={3.5} opacity={g * (1 - ((T * 0.7) % 1))} />
        </svg>
      </div>
      <Paper x={100} y={630} w={820} h={222} p={on('raid', 0.5)} from="L" pad="26px 40px" rot={-0.8}><Ui s={40} c={C.red} w={800}>మిగతావి</Ui><Hd s={86} c={C.ink} style={{ lineHeight: 1.2 }}>దాడుల్లో పోయాయి</Hd></Paper>
      <Paper x={1000} y={630} w={820} h={222} p={on('repair', 0.5)} from="R" pad="26px 40px" rot={0.6}><Ui s={40} c={C.red} w={800}>లేదా మరమ్మతుకు తీసినప్పుడు</Ui><Hd s={74} c={on('gone') > 0 ? C.redDeep : C.ink} style={{ lineHeight: 1.2 }}>కనిపించకుండా పోయాయి</Hd></Paper>
      <Box x={0} y={868} w={W} style={{ display: 'flex', justifyContent: 'center', gap: 26, alignItems: 'center' }}><Tag k="rec" p={on('mag', 0.4)} s={40} /><Chip p={on('mag', 0.4, 0.2)} s={42}>అదే ప్రభుత్వ పత్రిక · మరో సంచిక</Chip></Box>
    </>
  );
};

// ---------------------------------------------------------------- p40
const gate: Scene = ({ t, d, on }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.7, 1.5, 3.9], look: [-0.45, 1.2, 0.3], fov: 42 }, { t: d + 0.8, pos: [0.05, 1.28, 2.15], look: [-0.36, 1.12, 0.3], fov: 42 }], t), t, 0.6);
  return (
    <>
      <Stage3D shadows {...TREASURY_STAGE} q={0.6} exposure={1.3} cam={cam}>
        <Treasury t={t} lamp={0} outerLamp={0.75} corridor={false} shadowFrom="outer" />
        {TREASURY.gateLocks.map((p, i) => <Padlock key={i} position={p} seed={i + 1} metal={i === 1 ? 'brass' : 'iron'} seal={i === 2} sway={1.2 * Math.sin(t * 1.1 + i)} />)}
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(270deg, rgba(6,3,1,0) 38%, rgba(6,3,1,0.82) 78%)' }} />
      <Box x={100} y={330} w={1100}>
        <Rv p={clamp((t - 0.2) / 0.5)}><Hd s={88} style={light}>లోపల ఏం మిగిలిందో<br />తెలియాలంటే</Hd></Rv>
        <Rv p={on('open', 0.5)}><Hd s={148} c={C.goldHi} style={{ ...light, lineHeight: 1.22 }}>ఆ గది తెరవాలి</Hd></Rv>
      </Box>
    </>
  );
};

export const SCENES: Record<string, Scene> = { questions, wall, door, dated, list, warn, dark, worn, map, elephants, noeleph, split, panji, caution, eighteen, magazine, loot, gift, coins, rest, gate };

const JASB = 'ఆధారం: M.M. చక్రవర్తి, Journal of the Asiatic Society of Bengal, 1893';
const TRAD = 'ఆధారం: Odisha Review, 2022 జూన్-జూలై · PTI, 2026 జూలై 25 · 1466 శాసనం (JASB, 1893)';
const OR11 = 'ఆధారం: Orissa Review (ఒడిశా ప్రభుత్వ పత్రిక), 2011 జూలై, పేజీలు 82-89';
const OR22 = 'ఆధారం: Odisha Review (ఒడిశా ప్రభుత్వ పత్రిక), 2022 జూన్-జూలై';
const CARVE = 'నమూనా చిత్రం · అసలు అక్షరాలు కావు';
export const META: Record<string, SceneMeta> = {
  questions: {}, wall: { src: JASB },
  door: { src: JASB, label: CARVE }, dated: { src: JASB }, list: { src: JASB, label: 'ఊహాచిత్రం' }, warn: { src: JASB }, dark: { src: JASB }, worn: { src: JASB, label: CARVE },
  map: { src: 'ఆధారం: R. సుబ్రహ్మణ్యం, The Suryavamsi Gajapatis of Orissa (1957), అధ్యాయం 3' },
  elephants: { src: TRAD }, noeleph: { src: TRAD }, split: { src: TRAD },
  panji: { src: 'ఆధారం: M.M. చక్రవర్తి, Journal of the Asiatic Society of Bengal (1891 ఫిబ్రవరిలో చదివిన వ్యాసం)' },
  caution: { src: 'ఆధారం: M.M. చక్రవర్తి, Journal of the Asiatic Society of Bengal (1891 ఫిబ్రవరిలో చదివిన వ్యాసం)' },
  eighteen: { src: OR11 }, magazine: { src: OR11 }, loot: { src: OR11 },
  gift: { src: OR22 }, coins: { src: OR22 }, rest: { src: OR22 },
  gate: { recon: true },
};
