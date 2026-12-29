import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import type { Scene, SceneMeta } from '../shell';
import { since } from '../shell';
import { Art, BOOKS, Bd, Box, C, CLOTH, Chip, Counter, FONT, Ground, H, Hd, Icon, LoanPaper, Mark, NotHere, OldSheet, Paper, PlainCoin, RiverMap, Rv, Tag, Ui, Volume, W, YearRibbon, backOut, clamp, easeOut, lerp, seeded, shadow, smooth, type Cam } from '../kit';
import { DayLight, Dust, LampLight, SearchLight, Stage3D, camPath, handheld, ss, type Cam as Cam3 } from '../three/base';
import { DESK_STAGE, TREE_TANK, TreeTank, treeTankStage } from '../three/sets';
import { CoinPile, GoldCoin, PalmBundle } from '../three/props';
import { Floor, Panel as Panel3 } from '../three/base';

// Segment 04, paragraphs 28..35: places one can visit; how old the written story is (1491, 1803, 1881); the two rivers; the Nawab's debt.

const INK = '#4A2A10', BLUE = '#2E6C93', SLATE = '#3E5566';
const glowInk: React.CSSProperties = { textShadow: '0 0 26px rgba(255,248,226,0.95), 0 0 8px rgba(255,248,226,0.95)' };

// ── shared small parts ───────────────────────────────────────────────────────────────────────────────────────────────
/** the same camera as kit's Art, for layers that must stick to the painting; children are placed in 1920 x 1080 painting pixels */
const camAt = (a: Cam, b: Cam, k: number): Cam => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const Over: React.FC<{ cam: Cam; blend?: React.CSSProperties['mixBlendMode']; children: React.ReactNode }> = ({ cam: [fx, fy, z], blend, children }) => {
  const x = clamp(W / 2 - fx * W * z, W - W * z, 0), y = clamp(H / 2 - fy * H * z, H - H * z, 0);
  return <AbsoluteFill style={{ overflow: 'hidden', mixBlendMode: blend }}><div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${x}px, ${y}px) scale(${z})` }}>{children}</div></AbsoluteFill>;
};
const Glow: React.FC<{ x: number; y: number; r: number; o: number; c?: string; ry?: number }> = ({ x, y, r, o, c = '255,190,90', ry = r }) => (
  <div style={{ position: 'absolute', left: x - r, top: y - ry, width: r * 2, height: ry * 2, opacity: o, background: `radial-gradient(closest-side, rgba(${c},0.9), rgba(${c},0.35) 38%, rgba(${c},0) 100%)` }} />
);
/** A picture of the Lord never dissolves into a card: the scene goes down to a plain colour in its last `o` seconds and comes up from it in its first `i`
 *  seconds (with nofade in META, so that the player adds no cross-fade of its own). */
const NIGHT0 = '#0B111D';   // between the two grey-blue papers
const DARK0 = '#0E0805', WARM0 = '#F3DFB2';   // WARM0: segment 03 ends its picture of the Lord on the same plain light
const dip = (S: Scene, i: number, o: number, c = DARK0, c2 = c): Scene => (sp) => {
  const a = i > 0 ? 1 - smooth(sp.t / i) : 0, b = o > 0 ? smooth((sp.t - sp.d + o + 0.04) / o) : 0;
  return <><S {...sp} />{a > 0 && <AbsoluteFill style={{ background: c, opacity: a }} />}{b > 0 && <AbsoluteFill style={{ background: c2, opacity: b }} />}</>;
};
const flick = (T: number, i: number) => 1 + 0.1 * Math.sin(T * 7.3 + i * 2.1) + 0.07 * Math.sin(T * 12.7 + i * 4.7);
/** slow, sparse falling petals in front of a painting */
const Petals: React.FC<{ T: number; n?: number; seed?: number; o?: number }> = ({ T, n = 12, seed = 3, o = 1 }) => {
  const r = seeded(seed), cols = ['#F6A21E', '#FFF3DC', '#E9768C', '#FFC84A'];
  return <AbsoluteFill style={{ opacity: o }}>{Array.from({ length: n }, (_, i) => {
    const x0 = r() * W, sp = 34 + r() * 34, ph = r() * 1400, a = r() * 6.28, s = 13 + r() * 15, far = r();
    const y = ((T * sp + ph) % 1250) - 80, x = x0 + 46 * Math.sin(T * 0.5 + a), rot = T * (18 + 22 * r()) + a * 57;
    return <div key={i} style={{ position: 'absolute', left: x, top: y, width: s, height: s * 0.66, borderRadius: '60% 40% 62% 38% / 70% 55% 45% 30%', background: cols[i % 4], opacity: 0.45 + 0.4 * far, transform: `rotate(${rot}deg) scaleY(${0.45 + 0.55 * Math.abs(Math.sin(T * 0.9 + a))})`, filter: `blur(${far > 0.7 ? 1.6 : 0.4}px)`, boxShadow: '0 2px 5px rgba(0,0,0,0.3)' }} />;
  })}</AbsoluteFill>;
};
/** a small framed cut of a painting; cam [fx, fy, zoom] on the whole painting, zoom 1 = its width fills the frame */
const Framed: React.FC<{ id: string; p: number; x: number; y: number; w: number; h: number; cam: Cam; rot?: number }> = ({ id, p, x, y, w, h, cam: [fx, fy, z], rot = 0 }) => {
  if (p <= 0) return null;
  const e = easeOut(p), pw = w * z, ph = pw * (H / W);
  return <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, boxSizing: 'content-box', opacity: clamp(p * 1.6), transform: `translateY(${(1 - e) * 36}px) rotate(${rot}deg) scale(${0.94 + 0.06 * e})`, padding: 11, borderRadius: 12, background: 'linear-gradient(135deg,#F7DB90,#B87A1C 45%,#F2C766 70%,#8F5C0C)', boxShadow: '0 22px 50px rgba(40,18,4,0.55)' }}>
    <div style={{ position: 'relative', width: w, height: h, overflow: 'hidden', borderRadius: 5, boxShadow: 'inset 0 0 0 3px rgba(60,30,6,0.7)' }}>
      <Img src={staticFile(`tirumala/art/${id}.jpg`)} style={{ position: 'absolute', width: pw, height: ph, left: clamp(w / 2 - fx * pw, w - pw, 0), top: clamp(h / 2 - fy * ph, h - ph, 0), objectFit: 'cover' }} />
    </div>
  </div>;
};
const dash = (q: number) => ({ pathLength: 1, strokeDasharray: 1.001, strokeDashoffset: 1 - easeOut(q) });

// ── p28 the route sheet ──────────────────────────────────────────────────────────────────────────────────────────────
type P2 = [number, number];
const SPOT: Record<'tank' | 'town' | 'manga' | 'nara', P2> = { tank: [1030, 344], town: [1180, 596], manga: [705, 716], nara: [1540, 840] };
const Pin: React.FC<{ at: P2; p: number; lit?: number; name?: string; side?: 'l' | 'r' | 'b'; s?: number }> = ({ at: [x, y], p, lit = 0, name, side = 'r', s = 54 }) => p <= 0 ? null : (
  <g transform={`translate(${x} ${y})`} opacity={clamp(p * 2)}>
    <ellipse cx={0} cy={4} rx={26 * easeOut(p)} ry={8} fill="rgba(60,30,6,0.35)" />
    {lit > 0 && <circle r={26 + 60 * lit} cy={-44} fill="none" stroke={C.red} strokeWidth={4} opacity={(1 - lit) * 0.9} />}
    <g transform={`translate(0 ${-90 * (1 - backOut(p))}) scale(${1 + 0.18 * Math.sin(Math.PI * clamp(lit))})`}>
      <path d="M0 0 C-10 -22 -32 -38 -32 -62 A32 32 0 1 1 32 -62 C32 -38 10 -22 0 0 Z" fill={lit > 0 ? C.red : '#F4E3BC'} stroke={INK} strokeWidth={4.5} />
      <circle cy={-62} r={12.5} fill={lit > 0 ? '#FFF1CC' : 'none'} stroke={INK} strokeWidth={3.5} />
    </g>
    {name && lit > 0 && <text x={side === 'r' ? 46 : side === 'l' ? -46 : 0} y={side === 'b' ? 66 : -40} textAnchor={side === 'r' ? 'start' : side === 'l' ? 'end' : 'middle'} style={{ fontFamily: FONT.head, fontSize: s, fill: C.maroon, paintOrder: 'stroke', stroke: '#EFDDB4', strokeWidth: 10, strokeLinejoin: 'round' }} opacity={clamp(lit * 2 - 0.3)}>{name}</text>}
  </g>
);
/** seven rounded hills in pencil and green wash */
const Hills: React.FC<{ p: number }> = ({ p }) => {
  const hs: [number, number, number][] = [[540, 0, 1.0], [1400, 0, 1.05], [680, 0, 1.25], [1270, 0, 1.3], [810, 0, 1.45], [1130, 0, 1.5], [975, 0, 1.8]];
  return <g strokeLinecap="round" strokeLinejoin="round">{hs.map(([x, , s], i) => { const q = clamp(p * 2.4 - i * 0.2); return q <= 0 ? null : <g key={i} transform={`translate(${x} ${585 - 60 * s}) scale(${s})`}>
    <path d="M-150 60 C-120 -10 -80 -62 -30 -70 C30 -80 92 -30 150 60 Z" fill={['#A9BF86', '#A9BF86', '#97B278', '#97B278', '#86A56B', '#86A56B', '#75985F'][i]} opacity={0.85 * q} />
    <path d="M-150 60 C-120 -10 -80 -62 -30 -70 C30 -80 92 -30 150 60" fill="none" stroke={INK} strokeWidth={4} {...dash(q)} />
    <path d="M-52 -40 q-14 30 -10 62 M-14 -52 q-6 34 4 70 M30 -44 q10 30 26 56 M66 -22 q14 24 30 44" fill="none" stroke={INK} strokeWidth={2.4} opacity={0.5 * q} />
  </g>; })}</g>;
};
/** little gateway tower in line, base at (0,0) */
const Tower: React.FC<{ at: P2; s?: number; p: number }> = ({ at, s = 1, p }) => p <= 0 ? null : (
  <g transform={`translate(${at[0]} ${at[1]}) scale(${s})`} fill="#F3E2BA" stroke={INK} strokeWidth={3.4} strokeLinejoin="round" opacity={clamp(p * 1.5)}>
    <path d="M-46 0 V-34 H46 V0 Z M-40 -34 L-34 -62 H34 L40 -34 Z M-33 -62 L-28 -86 H28 L33 -62 Z M-27 -86 L-23 -106 H23 L27 -86 Z M-25 -106 Q0 -134 25 -106 Z" /><path d="M-10 0 V-22 H10 V0" fill={INK} /><path d="M-14 -122 V-132 M0 -124 V-136 M14 -122 V-132" />
  </g>
);
/** a leaf-roofed ashram that draws itself, base at (0,0) */
const Ashram: React.FC<{ at: P2; p: number; T: number }> = ({ at, p, T }) => p <= 0 ? null : (
  <g transform={`translate(${at[0]} ${at[1]})`} strokeLinecap="round" strokeLinejoin="round" stroke={INK} strokeWidth={3.6} fill="none">
    <g opacity={clamp(p * 1.6 - 0.5)} stroke="none"><path d="M-96 0 V-62 H96 V0 Z" fill="#E3C48E" /><path d="M-132 -52 L0 -156 L132 -52 Q0 -78 -132 -52 Z" fill="#B99549" /><path d="M-22 0 V-46 Q0 -62 22 -46 V0 Z" fill="#5b3a1c" /><ellipse cx={0} cy={10} rx={215} ry={17} fill="#A9BF86" opacity={0.8} /></g>
    <path d="M-96 0 V-62 M96 0 V-62 M-96 0 H96 M-22 0 V-46 Q0 -62 22 -46 V0" {...dash(clamp(p * 2))} /><path d="M-132 -52 L0 -156 L132 -52 Q0 -78 -132 -52 Z" {...dash(clamp(p * 1.8 - 0.4))} />
    <path d="M-88 -72 L-10 -142 M-52 -78 L-4 -138 M-16 -82 L0 -136 M20 -82 L4 -136 M56 -78 L10 -138 M94 -70 L18 -138" strokeWidth={2} opacity={0.6 * clamp(p * 2 - 1)} />
    {([[-196, 1.05], [186, 1.25]] as P2[]).map(([x, s], i) => <g key={i} transform={`translate(${x} 0) scale(${s}) rotate(${1.4 * Math.sin(T * 0.9 + i)})`} opacity={clamp(p * 2 - 0.9)}><path d="M0 0 V-90 M0 -52 l-16 -18 M0 -44 l14 -18" /><path d="M0 -172 c-22 0 -34 14 -32 28 c-20 4 -26 26 -14 38 c10 14 32 12 46 6 c14 8 38 8 46 -6 c12 -14 4 -34 -14 -38 c2 -14 -10 -28 -32 -28 z" fill="#7FA262" /></g>)}
    <g transform="translate(118 -6)" opacity={clamp(p * 2 - 1.1)}>{[0, 1, 2].map((i) => <path key={i} d={`M${i * 5} ${-8 - i * 22} q${10 * Math.sin(T + i)} -12 0 -22`} stroke="#8c7a66" strokeWidth={4} opacity={0.5 - i * 0.12} />)}</g>
  </g>
);
const Trees: React.FC<{ p: number; T: number }> = ({ p, T }) => <g opacity={0.8 * p} stroke={INK} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">{([[420, 700, 0.8], [350, 760, 1], [1340, 760, 0.7], [1700, 730, 0.9], [1760, 800, 1.1], [980, 760, 0.7], [1050, 800, 0.95], [860, 850, 0.8], [1290, 930, 1], [1420, 700, 0.6]] as const).map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y}) scale(${s}) rotate(${1.5 * Math.sin(T + i)})`}><path d="M0 0 V-34" /><path d="M0 -82 c-24 0 -34 18 -28 32 c-8 18 16 24 28 18 c12 6 36 0 28 -18 c6 -14 -4 -32 -28 -32 z" fill={i % 2 ? '#8FAE6E' : '#A3BC80'} /></g>)}</g>;
const ROAD_NM = 'M1540 840 C1470 700 1330 640 1180 590 C1000 540 820 760 705 716';
const Route: React.FC<{ cam: [number, number, number]; children: React.ReactNode }> = ({ cam: [cx, cy, z], children }) => (
  <AbsoluteFill style={{ background: 'radial-gradient(1500px 1000px at 46% 38%, #F8EBC9 0%, #EFDDB4 58%, #D3B47A 100%)', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${W / 2 - cx * z}px, ${H / 2 - cy * z}px) scale(${z})` }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'visible' }}>
        <g stroke="#8a5f2c" strokeWidth={1.3} opacity={0.17}>{Array.from({ length: 15 }, (_, i) => <path key={i} d={`M-300 ${i * 100 - 160} H2300 M${i * 170 - 260} -300 V1500`} />)}</g>
        {children}
      </svg>
    </div>
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 46%, rgba(70,36,8,0) 56%, rgba(70,36,8,0.42) 100%)' }} />
  </AbsoluteFill>
);
const route: Scene = ({ t, d, T, on }) => {
  const k = t / d, pin = (i: number) => on('pins', 0.5, i * 0.42);
  return <>
    <Route cam={[lerp(900, 960, k), lerp(575, 545, k), lerp(1.08, 1.16, k)]}>
      <Hills p={0.35 + t / 1.4} /><Tower at={[965, 356]} s={0.8} p={clamp(t / 0.7 - 0.4)} /><Tower at={[1262, 602]} s={0.8} p={clamp(t / 0.7 - 0.7)} />
      <Trees p={clamp(t - 0.3)} T={T} />
      <path d={ROAD_NM} fill="none" stroke={C.red} strokeWidth={6} strokeDasharray="2 17" strokeLinecap="round" opacity={0.65 * clamp(t - 0.7)} /><path d="M1180 596 C1080 520 1160 430 1030 344" fill="none" stroke={C.red} strokeWidth={6} strokeDasharray="2 17" strokeLinecap="round" opacity={0.65 * clamp(t - 0.7)} />
      <Pin at={SPOT.nara} p={pin(0)} /><Pin at={SPOT.manga} p={pin(1)} /><Pin at={SPOT.tank} p={pin(2)} /><Pin at={SPOT.town} p={pin(3)} />
    </Route>
    <Box x={92} y={760}><Rv p={(t - 0.25) / 0.6}><Hd s={104} c={C.maroon} style={glowInk}>వెళ్లి చూడగల చోట్లు</Hd></Rv></Box>
    <Box r={70} b={64}><Ui s={30} c="rgba(74,42,16,0.8)">నమూనా పటం · కొలతలకు కాదు</Ui></Box>
  </>;
};
const weddingTown: Scene = ({ t, d, T, on }) => {
  const cam = camAt([0.44, 0.3, 1.05], [0.5, 0.2, 1.2], smooth(0.08 + 0.92 * (t / d)));
  return <>
    <Art id="21_village_temple" from={cam} vig={0.22} />
    <Over cam={cam} blend="screen"><Glow x={430} y={560} r={620} ry={190} o={0.3 + 0.08 * Math.sin(T)} c="255,236,190" /></Over>
    <Petals T={T} n={6} seed={11} o={0.75} />
    <Box x={92} y={210}>
      <Rv p={on('near', 0.5)} hold><Ui s={52} c={C.hillDeep} w={800} style={glowInk}>పుత్తూరు దగ్గర</Ui></Rv>
      <Rv p={on('name', 0.6)} hold><Hd s={114} c={C.maroon} style={{ ...glowInk, lineHeight: 1.35 }}>నారాయణవనం</Hd></Rv>
    </Box>
    <Box x={92} b={150}><Rv p={on('near', 0.5, 0.2)} dy={20}><Chip s={50}>పెళ్లి జరిగిన ఊరు అని సంప్రదాయం</Chip></Rv><div style={{ marginTop: 20 }}><Tag k="bel" p={on('bel', 0.45)} s={44} /></div></Box>
  </>;
};
const Moon: React.FC<{ q: number }> = ({ q }) => (
  <svg width={116} height={116} viewBox="-58 -58 116 116"><circle r={48} fill="#D9BF8B" stroke={INK} strokeWidth={4} />
    {q > 0 && <path d={`M0 -46 A46 46 0 0 1 0 46 A${46 * Math.abs(1 - 2 * q) + 0.01} 46 0 0 ${q < 0.5 ? 0 : 1} 0 -46`} fill="#FFF8DE" />}{q >= 1 && <><circle r={48} fill="none" stroke={C.turm} strokeWidth={5} /><circle cx={-14} cy={-10} r={8} fill="#E9DBAF" /><circle cx={15} cy={13} r={11} fill="#E9DBAF" /><circle cx={12} cy={-20} r={5} fill="#E9DBAF" /></>}</svg>
);
const ashram: Scene = (sp) => {
  const { t, T, on } = sp, go = smooth(clamp((t - 0.2) / 3.4)), late = clamp((t - 3.4) / 7);
  const cam: [number, number, number] = [lerp(1330, 905, go) + 12 * late, lerp(620, 572, go), lerp(1.12, 1.36, go) + 0.05 * late], m = since(sp, 'months');
  return <>
    <Route cam={cam}>
      <Hills p={2} /><Tower at={[965, 356]} s={0.8} p={1} />
      <Trees p={1 - on('months')} T={T} />
      <g opacity={1 - on('months', 0.5, -0.3)}><path d={ROAD_NM} fill="none" stroke={C.red} strokeWidth={6} strokeDasharray="2 17" strokeLinecap="round" opacity={0.35} />
        <path d={ROAD_NM} fill="none" stroke={C.red} strokeWidth={8} {...dash(clamp((t - 0.2) / 3.2))} />
        <Pin at={SPOT.nara} p={1} lit={1} name="నారాయణవనం" side="l" s={46} /></g>
      <Ashram at={[590, 700]} p={on('hut', 1.5)} T={T} />
      <Pin at={SPOT.manga} p={on('place', 0.5)} lit={on('place', 0.7, 0.15)} />
    </Route>
    <Framed id="25_kalyanam" p={on('couple', 0.7)} x={1300} y={116} w={530} h={392} cam={[0.507 , 0.36 - 0.012 * clamp(t / 10), 2.25 + 0.012 * t]} />
    {on('months') > 0 && <Box x={1258} y={560} w={606}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>{Array.from({ length: 6 }, (_, i) => <div key={i} style={{ width: 86, opacity: on('months', 0.3, i * 0.05), transform: 'scale(0.78)', transformOrigin: '0 0' }}><Moon q={clamp((m - i * 0.27) / 0.3)} /></div>)}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 24, marginTop: 2 }}><Hd s={150} c={C.maroon} style={{ ...glowInk, lineHeight: 1.1 }}>{Math.max(1, Math.min(6, Math.floor(m / 0.27) + 1))}</Hd><Hd s={92} c={C.maroon} style={glowInk}>నెలలు</Hd></div>
      <Ui s={42} c={INK} style={{ opacity: on('web') }}>అగస్త్య మహర్షి ఆశ్రమంలో</Ui>
    </Box>}
    <Box x={92} y={792}><Rv p={on('place', 0.6, 0.35)}><Hd s={104} c={C.maroon} style={glowInk}>శ్రీనివాస మంగాపురం</Hd></Rv></Box>
  </>;
};

// ── p29 the tree today, and the plan of the tank ────────────────────────────────────────────────────────────────────
const treeToday: Scene = (sp) => {
  const { t, T, on } = sp, cut = since(sp, 'gen') - 0.05, up = cut >= 0;
  const cam: Cam3 = up
    ? camPath([{ t: -1, pos: [-12.2, 1.4, 2.2], look: [-17.2, 5.0, -0.3], fov: 52 }, { t: 5, pos: [-13.0, 1.55, 4.2], look: [-17.4, 7.6, 0], fov: 50 }], cut)
    : camPath([{ t: -1.5, pos: [13.4, 1.8, 6.4], look: [-8.5, 3.6, -0.3], fov: 41 }, { t: 4.4, pos: [7.4, 1.7, 11.6], look: [-13, 4.2, 0], fov: 41 }, { t: 11, pos: [-6.2, 1.65, 13.4], look: [-17.2, 4.8, 0], fov: 46 }], t);
  return <>
    <Stage3D shadows q={0.6} {...treeTankStage('day')} cam={handheld(cam, t, 0.5)}><TreeTank t={T - 519} time="day" wind={0.6} /></Stage3D>
    {!up && <Box x={92} b={150}>
      <Rv p={on('tree', 0.5)}><Chip s={58}>స్వామి పుష్కరిణి దగ్గర రావి చెట్టు</Chip></Rv>
      <div style={{ marginTop: 20, display: 'flex', gap: 22, alignItems: 'center' }}><Rv p={on('wit', 0.5)} hold><Chip s={44}>అప్పుకు సాక్షిగా నిలిచిన చెట్టు</Chip></Rv><Tag k="bel" p={on('wit', 0.45, 0.6)} s={42} /></div>
    </Box>}
    {up && <Box x={92} b={150}><Rv p={on('gen', 0.5, 0.35)}><Chip s={64}>తర్వాతి తరం చెట్టు అని చెబుతారు</Chip></Rv><div style={{ marginTop: 20 }}><Tag k="bel" p={on('gen', 0.4, 0.7)} s={42} /></div></Box>}
  </>;
};
const FlipName: React.FC<{ a: string; b: string; p: number; k: number }> = ({ a, b, p, k }) => p <= 0 ? null : (
  <div style={{ width: 640, height: 190, perspective: 1200, opacity: clamp(p * 1.6), transform: `translateX(${(1 - easeOut(p)) * 50}px)` }}>
    <div style={{ width: '100%', height: '100%', borderRadius: 18, background: k < 0.5 ? 'linear-gradient(160deg,#2F7EA6,#1C4E70)' : 'linear-gradient(160deg,#E8B43C,#A66E0C)', border: '3px solid rgba(255,233,180,0.85)', boxShadow: '0 20px 44px rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotateX(${k < 0.5 ? k * 180 : (k - 1) * 180}deg)` }}>
      <Hd s={104} c={k < 0.5 ? '#F3FAFF' : '#3A1C04'} style={{ marginTop: -26, whiteSpace: 'nowrap' }}>{k < 0.5 ? a : b}</Hd>
    </div>
  </div>
);
const tankPlan: Scene = ({ t, d, T, on }) => {
  const k = smooth(t / d), n = on('north', 0.6), s = on('name', 1.1), cx = 470, cy = 500;
  const sq = (h: number) => `M${cx - h} ${cy - h} H${cx + h} V${cy + h} H${cx - h} Z`;
  const stream = 'M900 128 C780 88 700 172 590 138 C500 112 430 176 330 142 C250 118 190 160 110 138';
  return <>
    <Ground t={T} tone="hill" lx={0.7} />
    <div style={{ position: 'absolute', left: 70, top: 128, width: 1010, height: 830, opacity: clamp(t / 0.4), transform: `scale(${1 + 0.06 * k}) rotate(-0.5deg)`, transformOrigin: '0% 0%' }}>
      <OldSheet w={1010} h={800} seed={21} />
      <svg width={1010} height={800} viewBox="0 0 1010 800" style={{ position: 'absolute', left: 0, top: 0, overflow: 'hidden' }}>
        <defs><radialGradient id="s4w" cx="0.4" cy="0.35" r="0.9"><stop offset="0" stopColor="#8CC4D6" /><stop offset="1" stopColor="#3C7F9E" /></radialGradient></defs>
        <g stroke={INK} strokeLinejoin="round" fill="none">
          {[238, 218, 198, 178].map((h, i) => <path key={h} d={sq(h)} fill={['#E2C691', '#D6B77E', '#CBA96D', 'url(#s4w)'][i]} strokeWidth={3.4} opacity={clamp(t * 2.2 - i * 0.25)} />)}
          <g stroke="#E6F6FB" strokeWidth={3} opacity={0.6 * clamp(t * 2 - 1)}>{Array.from({ length: 16 }, (_, i) => { const x = cx - 162 + ((i * 97) % 280), y = cy - 150 + (i * 21) % 310; return <path key={i} d={`M${x + 6 * Math.sin(T + i)} ${y} q10 -7 20 0 t20 0`} />; })}</g>
          <g opacity={clamp(t * 2 - 0.9)}><rect x={cx - 42} y={cy - 42} width={84} height={84} fill="#E9D5A6" strokeWidth={3.6} /><path d={`M${cx - 42} ${cy - 42} L${cx + 42} ${cy + 42} M${cx + 42} ${cy - 42} L${cx - 42} ${cy + 42}`} strokeWidth={2.6} /><rect x={cx - 15} y={cy - 15} width={30} height={30} fill="#C98A1C" strokeWidth={3} /></g>
        </g>
        <text x={cx} y={cy + 128} textAnchor="middle" style={{ fontFamily: FONT.head, fontSize: 54, fill: '#fff', paintOrder: 'stroke', stroke: '#1C4E70', strokeWidth: 9, strokeLinejoin: 'round' }} opacity={clamp(t * 2 - 0.6)}>స్వామి పుష్కరిణి</text>
        {/* the north side */}
        <g opacity={n}><path d={`M${cx - 238} ${cy - 246} H${cx + 238}`} stroke={C.turm} strokeWidth={12} strokeLinecap="round" opacity={0.55 + 0.3 * Math.sin(T * 3)} /></g>
        <g transform={`translate(862 330) scale(${1 + 0.35 * Math.sin(Math.PI * n)})`} stroke={n > 0 ? C.red : INK} fill="none" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"><path d="M0 74 V-62 M-24 -30 L0 -66 L24 -30" /><text y={124} textAnchor="middle" style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: 42, fill: n > 0 ? C.red : INK, stroke: 'none' }}>ఉత్తరం</text></g>
        {s > 0 && <g fill="none" strokeLinecap="round"><path d={stream} stroke="#CFEAF4" strokeWidth={52} opacity={0.65 * s} {...dash(s)} /><path d={stream} stroke={BLUE} strokeWidth={36} {...dash(s)} /><path d={stream} stroke="#6FB4D2" strokeWidth={15} opacity={0.6 * clamp(s * 3 - 2)} />
          {[-10, -4, 3, 9].map((o, i) => <path key={i} d={stream} transform={`translate(${i * 7} ${o})`} stroke="#E3F6FD" strokeWidth={2.6 + (i % 2)} strokeDasharray={['60 150', '26 95', '84 190', '40 120'][i]} strokeDashoffset={-T * (60 + i * 17) - i * 50} opacity={0.85 * clamp(s * 3 - 2)} />)}</g>}
        <text x={40} y={772} style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 30, fill: 'rgba(60,32,8,0.8)' }}>నమూనా పటం · కొలతలకు కాదు</text>
      </svg>
    </div>
    <Box x={1180} y={140}><FlipName a="ధనద తీర్థం" b="కుబేర తీర్థం" p={on('name', 0.5)} k={smooth(on('flip', 0.7))} /></Box>
    <Framed id="05_kubera" p={on('built', 0.6)} x={1180} y={366} w={270} h={338} cam={[0.785, 0.33, 3.25 + 0.02 * t]} />
    <Box x={1512} y={378} w={352}><Rv p={on('built', 0.5, 0.25)}><Hd s={58} style={{ lineHeight: 1.45, ...{ textShadow: shadow } }}>కుబేరుడు<br />కట్టించాడని<br />చెబుతారు</Hd></Rv></Box>
    <Box x={1180} y={750} style={{ display: 'flex', alignItems: 'center', gap: 34 }}>
      <div style={{ opacity: on('book', 0.5), transform: `translateX(${(1 - easeOut(on('book', 0.6))) * -50}px) rotate(-2deg)` }}><Volume b={BOOKS[5]} c={CLOTH[5]} w={150} /></div>
      <div><Rv p={on('book', 0.5, 0.3)} hold><Ui s={42} c={C.cream}>ఈ మాట 2025 నాటి<br />దేవస్థానం పుస్తకంలో</Ui></Rv></div>
    </Box>
    <Box x={1504} y={660}><Tag k="bel" p={on('built', 0.45, 0.6)} s={30} /></Box>
  </>;
};

// ── p30 Govindaraja Swami ────────────────────────────────────────────────────────────────────────────────────────────
const town: Scene = ({ t, d, T, on }) => {
  // from the street up to the top of the tower; it stops where the golden finials stand clear, to the left of the label in the corner
  const c: Cam = camAt([1, 0.86, 1.68], [1, 0.0, 1.57], smooth(Math.min(1, t / 6.6))); c[2] += 0.03 * clamp((t - 5) / (d - 5));
  return <>
    <Art id="20_town_gopuram" from={c} vig={0.25} />
    <Over cam={c} blend="screen"><Glow x={1560} y={150} r={520} ry={380} o={0.2 + 0.05 * Math.sin(T * 0.8)} c="255,226,160" /></Over>
    <AbsoluteFill>{Array.from({ length: 7 }, (_, i) => { const x = -120 + ((T * (52 + i * 3) + i * 90) % 2300), y = 250 + i * 26 + 24 * Math.sin(T * 0.6 + i * 1.7), f = 9 * Math.sin(T * 8 + i * 1.3); return <svg key={i} width={40} height={24} viewBox="-20 -12 40 24" style={{ position: 'absolute', left: x, top: y, opacity: 0.55 }}><path d={`M-16 ${-f * 0.6} Q-7 ${-4 - f * 0.2} 0 2 Q7 ${-4 - f * 0.2} 16 ${-f * 0.6}`} fill="none" stroke="#40352c" strokeWidth={2.6} strokeLinecap="round" /></svg>; })}</AbsoluteFill>
    <Box x={92} y={150} style={{ opacity: 1 - on('sfx_paper', 0.35, -0.38) }}><Rv p={on('name', 0.6)}><Chip s={56}>గోవిందరాజ స్వామి ఆలయం</Chip><div style={{ marginTop: 16 }}><Chip s={44}>తిరుపతి</Chip></div></Rv></Box>
    <Paper x={92} y={180} w={770} p={on('sfx_paper', 0.6)} from="L" pad="40px 50px 34px" rot={-0.8 + 0.06 * t}>
      <Ui s={48} c={C.red} w={800}>2026 మే</Ui>
      <Hd s={82} c={C.ink}>దేవస్థానం ప్రకటన</Hd>
      <Rv p={on('says', 0.5)} hold><Bd s={52} w={700}><Mark p={on('says', 0.9, 0.2)}>భక్తుల నమ్మకాన్ని</Mark> ఇలా చెప్పింది</Bd></Rv>
    </Paper>
  </>;
};
/** lamp flames of 29_govindaraja in painting pixels */
const FLAMES: [number, number, number][] = [[163, 444, 90], [919, 263, 130], [1008, 263, 130], [1697, 372, 100], [168, 728, 110], [1771, 726, 110]];
const govinda: Scene = ({ t, d, T, on }) => {
  // from close on the reclining Lord (His face always whole in the frame) the view opens along the whole reclining Lord, then goes slowly to His face
  const open = smooth(clamp((t + 0.3) / 4.2)), k = smooth(clamp((t - 2.6) / (d - 3.1)));
  const cam = camAt(camAt([0.565, 0.54, 1.2], [0.5, 0.5, 1.03], open), [0.325, 0.44, 1.48], k);
  const dusk = smooth(clamp(t / 8)), breathe = 0.5 + 0.5 * Math.sin(T * 1.15), face = smooth(clamp((k - 0.7) / 0.3));
  const a = Math.min(on('name', 0.7), 1 - on('keeper', 0.4)), b = Math.min(on('keeper', 0.7, 0.25), 1 - on('sfx_bell', 0.6, -0.9));
  return <>
    <Art id="29_govindaraja" from={cam} vig={0.3} />
    {/* dusk settles over the hall, never over Him */}
    <Over cam={cam} blend="multiply"><div style={{ position: 'absolute', inset: 0, opacity: 0.72 * dusk, background: 'radial-gradient(ellipse 900px 400px at 820px 560px, rgba(255,255,255,1) 55%, rgba(120,104,140,1) 100%)' }} /></Over>
    <Over cam={cam} blend="screen">
      <Glow x={440} y={330} r={430} ry={340} o={(0.1 + 0.09 * breathe) * (0.5 + 0.5 * k)} c="255,214,120" />
      {FLAMES.map(([x, y, r], i) => <React.Fragment key={i}><Glow x={x} y={y} r={r * (1 + 0.25 * dusk) * flick(T, i)} o={(0.25 + 0.4 * dusk) * flick(T, i + 3)} /><Glow x={x} y={y} r={r * 0.24 * flick(T * 1.2, i)} o={0.55} c="255,232,170" /></React.Fragment>)}
      <Glow x={245} y={690} r={150} o={0.34 * on('measure', 0.7) * (0.75 + 0.25 * Math.sin(T * 2.2))} c="255,205,96" />
    </Over>
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 45% 52%, rgba(8,4,2,0) 50%, rgba(8,4,2,0.62) 100%)', opacity: 0.3 + 0.7 * face }} />
    {/* petals only on the right: none may cross His face, wherever the camera is */}
    <AbsoluteFill style={{ WebkitMaskImage: 'linear-gradient(90deg, transparent 58%, #000 70%)', maskImage: 'linear-gradient(90deg, transparent 58%, #000 70%)' }}><Petals T={T} n={22} seed={5} o={0.85} /></AbsoluteFill>
    <Box r={64} y={116}><Tag k="bel" p={on('name', 0.45, 0.3)} s={38} /></Box>
    <Box r={64} y={212} w={860} style={{ textAlign: 'right' }}>
      <div style={{ position: 'relative', height: 330 }}>
        {a > 0 && <div style={{ position: 'absolute', right: 0, top: 0, opacity: a, transform: `translateY(${(1 - easeOut(a)) * 20}px)` }}><Ui s={44} c={C.goldHi} style={{ textShadow: shadow }}>వేంకటేశ్వర స్వామికి అన్నగా గౌరవం</Ui><Hd s={104} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>గోవిందరాజ స్వామి</Hd></div>}
        {b > 0 && <div style={{ position: 'absolute', right: 0, top: 0, opacity: b, transform: `translateY(${(1 - easeOut(b)) * 20}px)` }}><Ui s={44} c={C.goldHi} style={{ textShadow: shadow }}>భక్తుల నమ్మకం</Ui><Hd s={80} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>కుబేరుడి ధనానికి<br />సంరక్షకుడు</Hd></div>}
      </div>
    </Box>
  </>;
};

// ── p31 1491 ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const howOld: Scene = ({ t, T, on }) => (
  <>
    <Ground t={T} tone="stone" lx={0.2 + 0.18 * t} ly={0.4} dust={60} />
    <Box x={100} y={300} w={1720} style={{ textAlign: 'center' }}>
      <Rv p={(t - 0.15) / 0.5}><Ui s={60} c="rgba(255,246,226,0.85)">ఈ కథ</Ui></Rv>
      <Rv p={on('q', 0.5)}><Hd s={128} c={C.goldHi} style={{ textShadow: shadow }}>రాతపూర్వకంగా ఎప్పటి నుంచి?</Hd></Rv>
    </Box>
    <YearRibbon at={1491} from={2026} appear={t / 0.5} p={on('slide', 1.3)} y={690} />
  </>
);
const stone1491: Scene = ({ t, d, T, on }) => {
  const u = t / d, cam = camAt([0.56, 0.5, 1.06], [0.64, 0.56, 1.2], smooth(u)), L = lerp(42, 80, smooth(clamp(t / 9.5)));
  return <>
    <Art id="13_inscription_wall" from={cam} vig={0.35} />
    {/* raking light: a bright bar crosses the stone, the rest lies in shade */}
    <AbsoluteFill style={{ background: `linear-gradient(98deg, rgba(14,8,4,0.86) ${L - 46}%, rgba(14,8,4,0.7) ${L - 24}%, rgba(255,200,110,0.1) ${L - 4}%, rgba(255,214,130,0.16) ${L + 5}%, rgba(14,8,4,0.6) ${L + 27}%, rgba(14,8,4,0.8) ${L + 50}%)` }} />
    <Over cam={cam} blend="screen"><Glow x={1182} y={680} r={210 * flick(T, 1)} o={0.5 * flick(T, 2)} /><Glow x={1182} y={674} r={40 * flick(T, 3)} o={0.7} c="255,236,180" /></Over>
    <Box x={92} y={170} w={1000}>
      <Rv p={t / 0.5}><div style={{ display: 'flex', alignItems: 'baseline', gap: 28 }}><Hd s={190} c={C.goldHi} style={{ textShadow: shadow, lineHeight: 1.15 }}>1491</Hd><Rv p={on('day', 0.45)} hold dx={-20} dy={0}><Hd s={100} style={{ textShadow: shadow }}>జూన్ 27</Hd></Rv></div></Rv>
      <Rv p={on('read', 0.6)} hold><Hd s={76} style={{ textShadow: shadow, lineHeight: 1.45 }}>తిరువేంగడ మాహాత్మ్యం<br />చదివే ఏర్పాటు</Hd></Rv>
      <div style={{ marginTop: 10 }}><Tag k="rec" p={on('read', 0.45, 0.5)} s={40} /></div>
    </Box>
    {on('years') > 0 && <Box x={92} y={690} style={{ display: 'flex', alignItems: 'center', gap: 34 }}><Counter to={535} p={on('years', 1.3)} s={170} unit="ఏళ్ల క్రితం" /><Tag k="own" p={on('years', 0.45, 0.8)} s={42} /></Box>}
  </>;
};
const bundle: Scene = ({ t, on }) => {
  const cam = handheld(camPath([{ t: -2, pos: [-0.4, 0.2, 0.4], look: [0.03, 0.03, 0], fov: 36 }, { t: 5, pos: [0.0, 0.24, 0.47], look: [0.02, 0.035, 0] }, { t: 11, pos: [0.34, 0.27, 0.42], look: [0.0, 0.03, 0.0] }], t), t, 0.12);
  return <>
    <Stage3D cam={cam} shadows q={0.6} exposure={1.15} envIntensity={0.45}>
      <LampLight pos={[-0.5, 0.42, 0.2]} t={t} intensity={0.16} flame={false} />
      <SearchLight pos={[0.75, 1.15, -0.55]} target={[0.02, 0, 0]} angle={11} intensity={0.09} color="#ffe2b0" penumbra={0.8} cone={0.5} castShadow />
      <Panel3 size={[5, 2.6]} mat="stone" position={[0, 0.6, -0.95]} receiveShadow /><Floor size={[2.6, 1.9]} mat="teak" position={[0, 0, 0]} receiveShadow />
      <PalmBundle />
      <Dust t={t} light={[0.35, 0.5, -0.2]} reach={0.7} count={160} mote={0.0022} size={[1.2, 0.7, 0.8]} centre={[0.2, 0.42, -0.2]} />
    </Stage3D>
    <Box x={92} y={150}><Rv p={on('none', 0.5)}><Chip s={64}>గ్రంథంలో ఏముందో ఎక్కడా చెప్పలేదు</Chip></Rv><Rv p={on('hist', 0.5)} style={{ marginTop: 18 }}><Chip s={44}>దేవస్థానం చరిత్రకారుడి మాట</Chip></Rv></Box>
    <Box x={92} b={150} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 20 }}><Tag k="unk" p={on('we', 0.45)} s={44} /><Rv p={on('we', 0.5, 0.25)} hold><Chip s={64} c={C.goldHi}>అప్పు కథ అందులో ఉందని మేము చెప్పలేం</Chip></Rv></Box>
  </>;
};

// ── p32 1803 ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const SLIPS = [{ y: '1803', k: 'కలెక్టర్ నివేదిక' }, { y: '1831', k: 'పత్రికా వ్యాసం' }, { y: '1871', k: 'పత్రికా వార్త' }, { y: '1881', k: 'జిల్లా మాన్యువల్' }];
const searching: Scene = ({ t, T, on }) => {
  const old = smooth(on('oldest', 0.9)), rec = on('recs', 0.6), talk = Math.min(t / 0.6, 1 - on('recs', 0.35, -0.38));
  const lens = lerp(1700, 330, smooth(on('recs', 3.4))), lensO = Math.min(rec, 1 - on('oldest', 0.5));
  return <>
    <Ground t={T} tone="teak" lx={0.5} ly={0.6} />
    <YearRibbon at={1803} from={1491} appear={t / 0.6} p={on('ribbon', 1.6)} y={136} />
    {talk > 0 && <Box x={100} y={330} w={1720} style={{ textAlign: 'center', opacity: clamp(talk * 1.5) }}>
      <Hd s={150} c={C.goldHi} style={{ textShadow: shadow }}>200 ఏళ్ల క్రితం</Hd>
      <Rv p={on('other', 0.5)} hold><Hd s={88} style={{ textShadow: shadow }}>కొంచెం వేరే రూపంలో చెప్పుకునేవారు</Hd></Rv>
      <svg width={1720} height={120} viewBox="0 0 1720 120">{[0, 1, 2].map((i) => <path key={i} d={Array.from({ length: 87 }, (_, j) => `${j ? 'L' : 'M'}${j * 20} ${60 + (26 - i * 7) * Math.sin(j * 0.21 + T * (1.5 + i * 0.35) + i) * Math.sin((Math.PI * j) / 86)}`).join(' ')} fill="none" stroke={C.gold} strokeWidth={4 - i} opacity={0.75 - i * 0.2} />)}</svg>
    </Box>}
    {rec > 0 && SLIPS.map((s, i) => {
      const f = on('recs', 0.5, i * 0.14), lit = on('found', 0.5, (3 - i) * 0.22), first = i === 0;
      const x = 120 + i * 432, sc = first ? 1 + 0.1 * old : 1 - 0.05 * old;
      return <div key={s.y} style={{ position: 'absolute', left: x, top: 356 + 6 * Math.sin(T * 0.8 + i), width: 380, height: 420, opacity: clamp(f * 1.5) * (first ? 1 : 1 - 0.62 * old), transform: `translateY(${(1 - easeOut(f)) * 70}px) rotate(${[-1.2, 0.9, -0.6, 1.3][i]}deg) scale(${sc})`, filter: `brightness(${0.66 + 0.36 * lit})${first && old > 0 ? ` drop-shadow(0 0 ${34 * old}px rgba(255,205,100,${0.8 * old}))` : ''}` }}>
        <OldSheet w={380} h={420} seed={30 + i} />
        <div style={{ position: 'absolute', inset: 0, padding: '34px 30px', textAlign: 'center' }}><Hd s={124} c={C.maroon} style={{ opacity: clamp(f * 1.6), lineHeight: 1.15 }}>{s.y}</Hd><Ui s={42} c={INK} style={{ opacity: clamp(f * 1.6 - 0.3) }}>{s.k}</Ui>
          <svg width={300} height={110} viewBox="0 0 300 110" style={{ marginTop: 22 }}>{[12, 40, 68, 96].map((y, j) => <path key={j} d={Array.from({ length: j === 3 ? 7 : 12 }, (_, q) => `M${8 + q * 24} ${y} q6 -${7 + ((q * 5 + i + j) % 5)} 14 0`).join(' ')} fill="none" stroke={INK} strokeWidth={3} opacity={0.5} />)}</svg></div>
      </div>;
    })}
    {lensO > 0 && <svg width={330} height={330} viewBox="0 0 330 330" style={{ position: 'absolute', left: lens - 165, top: 390 + 40 * Math.sin(T * 1.3), opacity: lensO }}><circle cx={140} cy={140} r={112} fill="rgba(255,236,180,0.2)" stroke={C.gold} strokeWidth={15} /><path d="M222 222 L300 300" stroke={C.gold} strokeWidth={26} strokeLinecap="round" /><path d="M72 110 A76 76 0 0 1 132 62" stroke="rgba(255,255,255,0.75)" strokeWidth={9} fill="none" strokeLinecap="round" /></svg>}
    <Box x={130} y={838}><Rv p={on('oldest', 0.5, 0.2)}><Hd s={78} c={C.goldHi} style={{ textShadow: shadow }}>మాకు దొరికిన వాటిలో అతి పాతది</Hd></Rv></Box>
  </>;
};
const collector: Scene = ({ t, d, T, on }) => {
  const cam = camAt([0.42, 0.52, 1.04], [0.68, 0.5, 1.34], smooth(0.06 + 0.94 * (t / d)));
  return <>
    <Art id="12_collector_desk" from={cam} vig={0.35} dim={0.05} scrim="B" scrimK={0.72} />
    <Over cam={cam} blend="screen"><Glow x={1816} y={430} r={150 * flick(T, 2)} o={0.4 * flick(T, 1)} /><Glow x={420} y={330} r={500} o={0.16} c="255,240,205" /></Over>
    <Box x={92} b={140} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 18 }}>
      <Rv p={on('date', 0.5)}><Chip s={64} c={C.goldHi}>1803 జనవరి 31 · కలెక్టర్ నివేదిక</Chip></Rv>
      <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}><Rv p={on('heard', 0.5)} hold><Chip s={56}>ఈ కథను ఇతరుల దగ్గర విన్నారు</Chip></Rv><Tag k="rec" p={on('heard', 0.45, 0.5)} s={42} /></div>
    </Box>
  </>;
};
const inBook: Scene = ({ t, T, on }) => {
  const out = easeOut(on('sfx_paper', 0.9)), b = on('before', 0.8);
  return <>
    <Ground t={T} tone="desk" lx={0.35} ly={0.5} />
    <YearRibbon at={1803} y={136} />
    {/* the line to the left of 1803 stays softly lit */}
    {b > 0 && <div style={{ position: 'absolute', left: 150, top: 142, width: 440, height: 100, borderRadius: 50, opacity: b * (0.75 + 0.25 * Math.sin(T * 2.4)), background: 'radial-gradient(closest-side, rgba(255,214,120,0.6), rgba(255,205,100,0))', mixBlendMode: 'screen' }} />}
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `translateY(${-6 * Math.sin(T * 0.5)}px)` }}>
      <div style={{ position: 'absolute', left: lerp(240, 720, out), top: 372, width: 880, height: 440, transform: `rotate(${0.8 * out}deg)`, opacity: clamp(out * 3) }}>
        <OldSheet w={880} h={440} seed={44} />
        <div style={{ position: 'absolute', left: 150, top: 44, right: 40 }}><Ui s={44} c={C.red} w={800}>1803 జనవరి 31</Ui><Hd s={78} c={C.ink}>కలెక్టర్ నివేదిక</Hd>
          <svg width={640} height={130} viewBox="0 0 640 130" style={{ marginTop: 10 }}>{[16, 48, 80, 112].map((y, j) => <path key={j} d={Array.from({ length: j === 3 ? 14 : 25 }, (_, q) => `M${6 + q * 25} ${y} q6 -${7 + ((q * 5 + j * 3) % 6)} 14 0`).join(' ')} fill="none" stroke={INK} strokeWidth={3} opacity={0.42} />)}</svg></div>
      </div>
      <Volume b={BOOKS[0]} c={CLOTH[0]} w={400} style={{ position: 'absolute', left: 330, top: 326, opacity: clamp(t / 0.4), transform: `rotate(${-1.5 * out}deg) scale(${0.94 + 0.06 * easeOut(t / 0.7)})` }} />
    </div>
    <Box x={905} y={842} style={{ opacity: 1 - on('before', 0.4) }}><Rv p={on('read', 0.5)}><Hd s={72} c={C.goldHi} style={{ textShadow: shadow }}>మేము చదివింది ఇక్కడ</Hd></Rv></Box>
    <Box x={905} y={842}><Rv p={on('before', 0.6, 0.35)}><Hd s={72} c={C.goldHi} style={{ textShadow: shadow }}>అంతకు ముందు లేదని కాదు</Hd></Rv></Box>
  </>;
};

// ── p33 the two rivers, 1881 ─────────────────────────────────────────────────────────────────────────────────────────
const rivers: Scene = ({ t, d, T, on }) => {
  // the camera walks east along the rivers while a first thin line of water runs ahead of the words; it opens for the whole map, then leans in on the land between
  const land = on('land', 1.5), ease = (a: Cam, b: Cam, q: number) => camAt(a, b, smooth(clamp(q)));
  const cam = ease(ease(ease([300, 395, 1.5], [700, 455, 1.42], (t - 0.2) / 5.2), [650, 415, 1], on('sfx_draw', 1.3, -0.35)), [640, 430, 1.1], on('land', 2.6, 0.2)), z = 0.9 * cam[2];
  const whole = on('sfx_draw', 0.5, 0.6);   // the lettering at the edges of the map waits until the whole map is in the frame; until then its note is pinned to the screen
  const run = (dl: number) => 0.5 * clamp((t - dl) / 4.6);   // under 0.58 the river has no name yet
  return <>
    <Ground t={T} tone="desk" lx={0.35} ly={0.5} />
    <style>{`.s04map > div > svg:last-child > text, .s04map > div > svg:last-child > g:last-of-type { opacity: ${whole} !important; }`}</style>
    <div className="s04map" style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${640 - cam[0] * z}px, ${545 - cam[1] * z}px) scale(${cam[2]})` }}>
      <RiverMap p={0.3 + t / 0.7} x={0} y={0} w={1170} palar={Math.max(run(0.2), on('sfx_draw') > 0 ? 0.5 + 0.5 * on('sfx_draw', 0.9) : 0)} suvarna={Math.max(run(0.9), on('suv') > 0 ? 0.5 + 0.5 * on('suv', 0.9) : 0)} land={land} landLabel="ఈ దేశం" rot={-0.5} />
    </div>
    <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(36,21,11,0) 61%, rgba(36,21,11,0.97) 68%, rgba(30,18,9,1) 100%)' }} />
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(24,14,8,0.85) 0%, rgba(24,14,8,0) 12%, rgba(24,14,8,0) 90%, rgba(24,14,8,0.8) 100%)' }} />
    {whole < 1 && <Box x={56} y={930}><div style={{ display: 'inline-block', padding: '4px 20px 2px', borderRadius: 8, background: 'rgba(24,14,8,0.8)', opacity: clamp((t - 0.45) / 0.4) * (1 - on('sfx_draw', 0.4, -0.35)) }}><Ui s={32} w={700} c={C.cream} style={{ whiteSpace: 'nowrap' }}>నమూనా పటం · కొలతలకు కాదు</Ui></div></Box>}
    <Box x={1310} y={176} w={550}>
      <Rv p={(t - 0.4) / 0.5}><Ui s={48} c={C.goldHi} w={800}>1803 నాటి రూపం</Ui></Rv>
      <Rv p={on('diff', 0.5)} hold><Hd s={76} c={C.goldHi} style={{ textShadow: shadow }}>ఒక తేడా</Hd></Rv>
      <Rv p={on('repay', 0.5)} hold style={{ marginTop: 14 }}><Hd s={60} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>అప్పు తీర్చాల్సింది</Hd></Rv>
      <Rv p={on('notk', 0.5)} hold><Hd s={84} c={on('ruler') > 0 ? `rgba(255,246,226,${1 - 0.5 * on('ruler')})` : C.cream} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>కుబేరుడికి కాదు</Hd></Rv>
      <Rv p={on('land', 0.5)} hold style={{ marginTop: 16 }}><Hd s={66} c={C.goldHi} style={{ textShadow: shadow, lineHeight: 1.25 }}>ఈ దేశాన్ని</Hd></Rv>
      <Rv p={on('ruler', 0.5)} hold><Hd s={84} c={C.goldHi} style={{ textShadow: shadow, lineHeight: 1.2 }}>ఎవరు ఏలితే<br />వారికి</Hd></Rv>
      <div style={{ marginTop: 18 }}><Tag k="rec" p={on('ruler', 0.45, 0.9)} s={42} /></div>
    </Box>
  </>;
};
const COINS = (() => { const r = seeded(77); return Array.from({ length: 84 }, (_, i) => { const u = (r() + r()) / 2, x = 800 + u * 960, hill = 78 * Math.pow(Math.sin(Math.PI * u), 2); return { x, y: 868 + r() * 44 - hill * (i / 84), d: 48 + r() * 22, dl: i < 26 ? i * 0.13 : (i - 26) * 0.024, early: i < 26, a: r() }; }); })();
const manual1881: Scene = (sp) => {
  const { t, T, on } = sp, c = since(sp, 'sfx_coin'), bk = (dur: number, dl = 0) => clamp((t - 0.2 - dl) / dur);
  return <>
    <Ground t={T} tone="teak" lx={0.3} ly={0.6} />
    <YearRibbon at={1881} from={1803} p={clamp((t - 0.2) / 1.4)} y={136} />
    <div style={{ position: 'absolute', left: 180, top: 320, opacity: clamp(bk(0.5) * 1.5), transform: `translateX(${(1 - easeOut(bk(0.8))) * -160}px) rotate(${-2.4 + 0.5 * Math.sin(T * 0.6)}deg)` }}><Volume b={{ year: '1881', lang: 'జిల్లా', kind: 'మాన్యువల్' }} c="#4E3A24" w={430} /></div>
    {/* the coins fall behind the words */}
    {COINS.map((q, i) => { const c1 = q.early ? since(sp, 'book') - 0.1 : c, f = clamp((c1 - q.dl) / 0.6); return f <= 0 ? null : <PlainCoin key={i} d={q.d} style={{ position: 'absolute', left: q.x, opacity: clamp(f * 4), top: q.y - (1 - f * f) * (q.y - 730) - 26 * Math.sin(Math.PI * clamp((c1 - q.dl - 0.6) / 0.26)), transform: `scaleY(${lerp(1, 0.46, f)}) rotate(${q.a * 360}deg)` }} />; })}
    <Box x={760} y={300} w={1100}>
      <Rv p={on('book', 0.5, -0.2)} hold><Hd s={64} style={{ textShadow: shadow }}>ఉత్తర ఆర్కాటు జిల్లా మాన్యువల్</Hd></Rv>
      <Rv p={on('same', 0.5)} hold style={{ marginTop: 4 }}><div style={{ display: 'flex', alignItems: 'center', gap: 22 }}><Icon k="river" s={68} c={C.goldHi} /><Bd s={52} c={C.cream}>అదే మాట: ఆ దేశాన్ని ఏలినవారికి</Bd></div></Rv>
      {on('sfx_coin') > 0 && <div style={{ marginTop: 26 }}><Counter to={11400000} p={on('sfx_coin', 1.3)} s={176} /></div>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 34 }}><Rv p={on('unit', 0.4)}><Hd s={88} style={{ textShadow: shadow }}>రామ టంకాలు</Hd></Rv><Tag k="rec" p={on('unit', 0.45, 0.4)} s={42} /></div>
    </Box>
  </>;
};
const years145: Scene = ({ t, T, on }) => {
  const n = Math.round(145 * smooth(on('sfx_tick', 1.7))), x0 = 140, x1 = 1780, st = (x1 - x0) / 145;
  return <>
    <Ground t={T} tone="maroon" lx={0.6} ly={0.3} />
    <Box x={92} y={168} w={1740} style={{ textAlign: 'center' }}>
      <Rv p={(t - 0.1) / 0.5}><Ui s={54} c="rgba(255,246,226,0.9)">జనం చెప్పుకునే సంఖ్య</Ui></Rv>
      <Rv p={on('num', 0.6)} hold><Hd s={176} c={C.goldHi} style={{ textShadow: '0 6px 40px rgba(255,190,70,0.45)', lineHeight: 1.2 }}>1,14,00,000</Hd></Rv>
    </Box>
    {/* one small printed sheet for every year since 1881 */}
    <svg width={W} height={260} viewBox={`0 0 ${W} 260`} style={{ position: 'absolute', left: 0, top: 500 }}>
      <path d={`M${x0} 150 H${x1}`} stroke="rgba(255,246,226,0.35)" strokeWidth={3} />
      {Array.from({ length: 145 }, (_, i) => { const lit = i < n, near = clamp(1 - Math.abs(i - n) / 7) * (n < 145 && n > 0 ? 1 : 0), big = (i + 1) % 10 === 0; const h = (big ? 86 : 60) + 34 * near; return <rect key={i} x={x0 + i * st + 1.5} y={150 - h} width={st - 3.5} height={h} rx={2} fill={lit ? (big ? C.goldHi : '#F4E3BC') : 'rgba(255,246,226,0.13)'} opacity={clamp(t * 2.4 - i / 80)} />; })}
      <text x={x0} y={214} textAnchor="start" style={{ fontFamily: FONT.head, fontSize: 60, fill: C.cream }} opacity={clamp(t * 2 - 0.5)}>1881</text><text x={x1} y={214} textAnchor="end" style={{ fontFamily: FONT.head, fontSize: 60, fill: C.cream }} opacity={clamp(t * 2 - 1)}>2026</text>
    </svg>
    <Box x={92} y={778} w={1740} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 40 }}><Rv p={on('sfx_tick', 0.5)}><Hd s={100} style={{ textShadow: shadow }}>కనీసం <span style={{ color: C.goldHi }}>{on('sfx_tick') > 0 ? Math.max(1, n) : 145}</span> ఏళ్లుగా అచ్చులో</Hd></Rv><Tag k="own" p={on('sfx_tick', 0.45, 1.7)} s={46} /></Box>
  </>;
};

// ── p34 not in the paper ─────────────────────────────────────────────────────────────────────────────────────────────
const notInPaper: Scene = ({ t, T, on }) => {
  // the whole paper with its full words; a light reads down its six rows, looking for the rulers, and does not find them
  const s = easeOut(on('slip', 0.9)), rd = (t - 0.55) / 0.27, row = Math.floor(rd), look = rd >= 0 && rd < 6 ? (['who', 'lender', 'date', 'sum', 'term', 'wit'] as const)[row] : undefined;
  return <>
    <Ground t={T} tone="teak" lx={0.3} ly={0.4} />
    <div style={{ position: 'absolute', inset: 0, transformOrigin: '30% 50%', transform: `scale(${1 + 0.003 * t})` }}><LoanPaper p={t / 0.5 + 0.2} w={1390} x={50} y={150} rot={-0.3} hl={look} /></div>
    <div style={{ position: 'absolute', left: lerp(1980, 1450, s), top: 176, width: 410, height: 270, transform: `rotate(${lerp(9, 1.4, s) + 0.3 * Math.sin(T)}deg)` }}>
      <OldSheet w={410} h={270} seed={61} />
      <div style={{ position: 'absolute', inset: 0, textAlign: 'center', paddingTop: 42 }}><Hd s={66} c={C.ink} style={{ whiteSpace: 'nowrap' }}>పాలకుల మాట</Hd><div style={{ marginTop: 12 }}><NotHere p={on('no', 0.4)} s={40} /></div></div>
    </div>
    <div style={{ position: 'absolute', left: 1562, top: 484, opacity: on('book', 0.4), transform: `translateY(${(1 - easeOut(on('book', 0.5))) * 40}px)` }}><Volume b={BOOKS[0]} c={CLOTH[0]} w={180} /></div>
    <Box x={1450} y={742} w={410} style={{ textAlign: 'center' }}><Rv p={on('book', 0.5, 0.1)} hold><Ui s={42} c={C.cream} style={{ lineHeight: 1.36 }}>దేవస్థానం ప్రచురించిన<br />చరిత్ర గ్రంథం</Ui></Rv><div style={{ marginTop: 14 }}><Tag k="rec" p={on('book', 0.45, 0.3)} s={36} /></div></Box>
  </>;
};

// ── p35 another loan, in history ─────────────────────────────────────────────────────────────────────────────────────
/** grey-blue office paper with a round seal: never to be confused with the palm-leaf-brown loan paper */
const BluePaper: React.FC<{ w: number; h: number; children?: React.ReactNode; seal?: number; s?: number }> = ({ w, h, children, seal = 1, s = 150 }) => (
  <div style={{ position: 'relative', width: w, height: h, borderRadius: 6, background: 'linear-gradient(155deg,#D5DFE6 0%,#B9C8D3 60%,#9FB2C0 100%)', boxShadow: '0 26px 60px rgba(0,0,0,0.55), inset 0 0 0 10px rgba(62,85,102,0.12), inset 0 0 0 12px rgba(62,85,102,0.35)', color: '#1C2A35' }}>
    <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.12) 0px, rgba(40,60,80,0.03) 3px, rgba(255,255,255,0) 6px)' }} />
    <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 2, background: 'rgba(40,60,80,0.16)' }} />
    {children}
    {seal > 0 && <svg width={s} height={s} viewBox="-60 -60 120 120" style={{ position: 'absolute', right: s * 0.28, bottom: s * 0.22, transform: `scale(${1 + 0.7 * (1 - easeOut(seal))})`, opacity: clamp(seal * 2) }}><circle r={54} fill="none" stroke="#7A2B22" strokeWidth={6} /><circle r={42} fill="none" stroke="#7A2B22" strokeWidth={2.5} />{Array.from({ length: 8 }, (_, i) => <path key={i} d="M0 -10 L7 -30 L0 -37 L-7 -30 Z" transform={`rotate(${i * 45})`} fill="#7A2B22" />)}<circle r={8} fill="#7A2B22" /></svg>}
  </div>
);
const Scribble: React.FC<{ w: number; n?: number; c?: string }> = ({ w, n = 4, c = '#1C2A35' }) => <svg width={w} height={n * 32} viewBox={`0 0 ${w} ${n * 32}`} style={{ display: 'block' }}>{Array.from({ length: n }, (_, j) => <path key={j} d={Array.from({ length: Math.floor((w / 25) * (j === n - 1 ? 0.5 : 1)) }, (_, q) => `M${6 + q * 25} ${18 + j * 32} q6 -${7 + ((q * 5 + j * 3) % 6)} 14 0`).join(' ')} fill="none" stroke={c} strokeWidth={3} opacity={0.42} />)}</svg>;
const otherLoan: Scene = ({ t, T, on }) => {
  const e = easeOut(on('sfx_paper', 0.8));
  return <>
    <Ground t={T} tone="night" lx={0.6} ly={0.35} />
    <div style={{ position: 'absolute', left: 330, top: lerp(1120, 215, e), transform: `rotate(${lerp(-7, -1.2, e) + 0.25 * t}deg) scale(${1 + 0.012 * t})` }}>
      <BluePaper w={1260} h={650} seal={on('title', 0.4, 0.5)} s={190}><div style={{ position: 'absolute', left: 90, top: 80 }}><Rv p={on('title', 0.5)} hold><Ui s={56} c="#7A2B22" w={800}>చరిత్రలో</Ui><Hd s={190} c="#1C2A35" style={{ lineHeight: 1.25 }}>ఇంకో అప్పు</Hd></Rv><div style={{ marginTop: 36 }}><Scribble w={760} n={5} /></div></div></BluePaper>
    </div>
  </>;
};
const PL = [{ k: 'rev', l: ['తిరుపతి', 'ఆదాయం'] }, { k: 'naw', l: ['ఆర్కాటు నవాబు', 'అప్పు'] }, { k: 'com', l: ['ఈస్ట్ ఇండియా', 'కంపెనీ'] }];
/** a cut of a painting that fills its box; cam as in Framed */
const Cut: React.FC<{ id: string; w: number; h: number; cam: Cam }> = ({ id, w, h, cam: [fx, fy, z] }) => { const pw = w * z, ph = pw * (H / W); return <div style={{ position: 'relative', width: w, height: h, overflow: 'hidden' }}><Img src={staticFile(`tirumala/art/${id}.jpg`)} style={{ position: 'absolute', width: pw, height: ph, left: clamp(w / 2 - fx * pw, w - pw, 0), top: clamp(h / 2 - fy * ph, h - ph, 0) }} /></div>; };
const nawab: Scene = ({ t, d, T, on }) => {
  const X = [96, 710, 1324], y = 306, PW = 500, link = (i: number) => (i ? on('com', 0.6, 0.2) : on('naw', 0.6, 0.2));
  const go = smooth(on('rev', 1.0, -0.75)), nw = on('naw', 0.5), sc = lerp(1.3, 1, go);   // the grey-blue paper lies in the middle from the start, then takes its place between the two plates
  return <>
    <div style={{ position: 'absolute', inset: 0, filter: 'blur(5px) saturate(0.55)', transform: 'scale(1.02)' }}><Art id="12_collector_desk" from={[0.62, 0.62, 1.2]} to={[0.78, 0.66, 1.42]} u={t / d} vig={0.5} /></div>
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(12,18,32,0.86) 0%, rgba(14,20,34,0.66) 45%, rgba(10,14,24,0.88) 100%)' }} />
    <Box x={96} y={138} w={1728}><Rv p={t / 0.5}><Hd s={96} c="#E3EEF6" style={{ textShadow: shadow }}>18వ శతాబ్దం మధ్య కాలం</Hd></Rv></Box>
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>{[0, 1].map((i) => { const a = X[i] + PW, b = X[i + 1], q = link(i); return q <= 0 ? null : <g key={i} stroke={C.goldHi} strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={`M${a + 14} ${y + 190} H${lerp(a + 16, b - 20, easeOut(q))}`} /><path d={`M${b - 48} ${y + 162} L${b - 18} ${y + 190} L${b - 48} ${y + 218}`} opacity={clamp(q * 3 - 2) * (0.75 + 0.25 * Math.sin(T * 3 + i))} /></g>; })}</svg>
    {PL.map((q, i) => { if (i === 1) return null; const p = on(q.k, 0.6), e = easeOut(p), lit = i === 2 ? Math.sin(Math.PI * on('give', 1.2)) : 0; return p <= 0 ? null : (
      <div key={q.k} style={{ position: 'absolute', left: X[i], top: y + (1 - e) * 60 + 3 * Math.sin(T * 0.9 + i), width: PW, height: 390, opacity: clamp(p * 1.6), borderRadius: 14, overflow: 'hidden', boxShadow: `0 22px 48px rgba(0,0,0,0.6), 0 0 ${lit * 90}px rgba(255,205,100,${0.8 * lit})`, border: '5px solid #C99A45', boxSizing: 'border-box', background: '#16202c' }}>
        {i === 0 ? <Cut id="20_town_gopuram" w={490} h={380} cam={[0.77, 0.36, 2.0 + 0.012 * t]} /> : <Cut id="12_collector_desk" w={490} h={380} cam={[0.8, 0.62, 2.0 + 0.012 * t]} />}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 250, background: 'linear-gradient(180deg, rgba(10,14,22,0) 0%, rgba(10,14,22,0.86) 46%, rgba(10,14,22,0.95) 100%)' }} />
        <Hd s={62} c={C.cream} style={{ position: 'absolute', left: 0, right: 0, bottom: 14, textAlign: 'center', whiteSpace: 'nowrap', lineHeight: 1.24, textShadow: shadow }}>{q.l[0]}<br />{q.l[1]}</Hd>
      </div>); })}
    <div style={{ position: 'absolute', left: X[1], top: y + 40 * (1 - go) + (1 - easeOut(t / 0.45)) * 90, opacity: clamp(t / 0.3), transform: `rotate(${lerp(-1.6, 0, go) + 0.2 * Math.sin(T * 0.8)}deg) scale(${sc + 0.03 * Math.sin(Math.PI * nw)})`, borderRadius: 8, boxShadow: `0 0 ${80 * Math.sin(Math.PI * nw)}px rgba(255,205,100,0.7)` }}>
      <BluePaper w={PW} h={390} s={118}><div style={{ position: 'absolute', left: 40, top: 44 }}><Hd s={64} c="#1C2A35" style={{ whiteSpace: 'nowrap', lineHeight: 1.3 }}>ఆర్కాటు నవాబు<br />అప్పు</Hd><div style={{ marginTop: 16 }}><Scribble w={280} n={4} /></div></div></BluePaper>
    </div>
    <Box x={96} y={748} w={1728} style={{ display: 'flex', alignItems: 'center', gap: 36 }}>
      <div style={{ opacity: on('book', 0.4), transform: `translateY(${(1 - easeOut(on('book', 0.6))) * 50}px) rotate(-1.5deg)` }}><Volume b={{ year: '1954', lang: 'ఇంగ్లీషు', kind: 'చరిత్ర' }} c="#2C4A60" w={154} /></div>
      <div><Rv p={on('book', 0.5, 0.15)} hold><Hd s={64} style={{ textShadow: shadow }}>దేవస్థానం ప్రచురించిన చరిత్ర గ్రంథంలో</Hd></Rv><div style={{ marginTop: 12 }}><Tag k="rec" p={on('book', 0.45, 0.4)} s={42} /></div></div>
    </Box>
  </>;
};
/** our reading of it: for some time the temple's revenue went toward that debt. Real coins slide over a dark table from the picture of the temple town to the
 *  grey-blue paper. The camera looks almost straight down, so that the picture and the paper can lie on the same table. */
const repay: Scene = (sp) => {
  const { t, d, T, on } = sp, fl = since(sp, 'flow') + 1.5, hit = on('went', 0.7), N = 22, SP = 0.2, DUR = 1.9;
  const got = clamp((fl - DUR) / (N * SP));
  return <>
    <Stage3D shadows q={0.65} {...DESK_STAGE} exposure={1.2} cam={{ pos: [0, 0.655, 0.16], look: [0, 0, 0.004], fov: 40 }}>
      <DayLight azimuth={-58} elevation={44} intensity={0.75} sky={0.42} color="#ffe2b4" castShadow area={0.6} />
      <pointLight position={[0.05, 0.3, -0.1]} color="#ffc070" intensity={0.12} distance={1.4} decay={1.7} />
      <Floor size={[1.8, 1.3]} mat="teak" position={[0, 0, 0]} receiveShadow />
      <CoinPile position={[-0.128, 0, 0.012]} max={70} count={70 - 44 * clamp(fl / (N * SP))} spread={0.042} seed={3} glow={0.65} />
      <CoinPile position={[0.128, 0, 0.012]} max={70} count={6 + 58 * got} spread={0.042} seed={8} glow={0.65} />
      {Array.from({ length: N }, (_, i) => { const q = (fl - i * SP) / DUR; if (q <= 0 || q >= 1) return null; const e = q < 0.5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q), m = 0.35 * e + 0.65 * q, lane = ((i * 2) % 5 - 2) * 0.0085; return <GoldCoin key={i} position={[-0.094 + 0.188 * m, 0.0002 + (i % 5) * 0.00005, 0.012 + lane * 1.6 - 0.022 * Math.sin(Math.PI * m)]} spin={i * 47 + 130 * m} />; })}
    </Stage3D>
    <Framed id="20_town_gopuram" p={0.4 + t / 0.4} x={104} y={290} w={470} h={430} cam={[0.78, 0.4, 2.15 + 0.02 * t]} rot={-1.2} />
    <Box x={92} y={770} w={516} style={{ textAlign: 'center' }}><Chip s={60}>ఆలయ ఆదాయం</Chip></Box>
    <div style={{ position: 'absolute', left: 1320, top: 312, transform: `rotate(1.6deg) scale(${1 + 0.03 * hit})`, opacity: clamp(t / 0.35), borderRadius: 8, boxShadow: `0 0 ${90 * hit}px rgba(255,205,100,${0.75 * hit})` }}><BluePaper w={500} h={390} s={130}><div style={{ position: 'absolute', left: 46, top: 46 }}><Hd s={82} c="#1C2A35" style={{ whiteSpace: 'nowrap' }}>నవాబు అప్పు</Hd><div style={{ marginTop: 14 }}><Scribble w={270} n={5} /></div></div></BluePaper></div>
    <Box x={96} y={128} w={1728} style={{ textAlign: 'center' }}><Rv p={on('ours', 0.6)}><span style={{ display: 'inline-block', fontFamily: FONT.head, fontSize: 74, lineHeight: 1.62, color: C.teak, background: C.goldHi, padding: '0 50px 8px', borderRadius: 60, boxShadow: '0 12px 30px rgba(0,0,0,0.5)' }}>మేము అర్థం చేసుకున్నంతలో</span></Rv></Box>
    <Box x={640} y={830} w={1220} style={{ textAlign: 'center' }}><Rv p={on('flow', 0.5)}><Hd s={78} c={C.goldHi} style={{ textShadow: `${shadow}, 0 0 24px rgba(0,0,0,0.8)` }}>కొంత కాలం ఆ అప్పు తీర్చడానికి</Hd></Rv></Box>
  </>;
};
const apart: Scene = ({ t, T, on }) => {
  const e = easeOut(clamp(t / 1.6));
  return <>
    <Ground t={T} tone="teak" lx={0.5} ly={0.45} />
    <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(60,30,8,0) 50%, rgba(30,48,70,0.55) 74%)' }} />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 210px 640px at 50% 42%, rgba(255,226,150,0.55), rgba(255,205,100,0))', opacity: 0.4 + 0.6 * on('two', 0.8) }} />
    <div style={{ position: 'absolute', left: lerp(330, 110, e), top: 230, transform: `rotate(${-1.4 * e}deg)` }}><OldSheet w={640} h={420} seed={5} /><div style={{ position: 'absolute', inset: 0, padding: '70px 60px' }}><Hd s={90} c={C.maroon} style={{ whiteSpace: 'nowrap' }}>కుబేరుడి కథ</Hd><div style={{ marginTop: 14 }}><Scribble w={510} n={5} c={INK} /></div></div></div>
    <div style={{ position: 'absolute', left: lerp(950, 1170, e), top: 230, transform: `rotate(${1.4 * e}deg)` }}><BluePaper w={640} h={420} s={120}><div style={{ position: 'absolute', left: 60, top: 70 }}><Hd s={96} c="#1C2A35">నవాబు అప్పు</Hd><div style={{ marginTop: 14 }}><Scribble w={340} n={5} /></div></div></BluePaper></div>
    <Box x={92} y={758} w={1736} style={{ textAlign: 'center' }}><Rv p={on('no', 0.45, -0.25)}><Hd s={104} c={C.goldHi} style={{ textShadow: shadow }}>ఈ రెండింటికీ సంబంధం లేదు</Hd></Rv></Box>
  </>;
};

export const SCENES: Record<string, Scene> = { route: dip(route, 0.45, 0, WARM0), weddingTown, ashram: dip(ashram, 0, 0.4, WARM0), treeToday: dip(treeToday, 0.45, 0, WARM0), tankPlan: dip(tankPlan, 0, 0.4), town: dip(town, 0.4, 0.3), govinda: dip(govinda, 0.45, 0.35), howOld: dip(howOld, 0.3, 0), stone1491, bundle, searching, collector, inBook, rivers, manual1881, years145, notInPaper, otherLoan: dip(otherLoan, 0, 0.25, NIGHT0), nawab: dip(nawab, 0.3, 0, NIGHT0), repay, apart };

const R1803A = 'కలెక్టర్ నివేదిక, 1803 జనవరి 31 · ది తిరుమల టెంపుల్ (దేవస్థానం, 1981), పేజీ 497';
const M1881 = 'ఉత్తర ఆర్కాటు జిల్లా మాన్యువల్, 1881, పేజీ 151';
const HT254 = 'హిస్టరీ ఆఫ్ తిరుపతి, సంపుటి 2 · దేవస్థానం, 1954';
const PRESS26 = 'దేవస్థానం ప్రకటన · 2026 మే 21';
export const META: Record<string, SceneMeta> = {
  route: { nofade: true }, weddingTown: { recon: true }, ashram: { story: true, src: 'దేవస్థానం వెబ్ సైట్ · 2026 డిసెంబరు 28న చదివాం' },
  treeToday: { nofade: true, recon: true, src: 'టీవీ9 తెలుగు · 2026 డిసెంబరు 3' }, tankPlan: { story: true, src: 'ఆనంద నిలయం (ఇంగ్లీషు) · దేవస్థానం, 2025' },
  town: { nofade: true, recon: true, src: PRESS26 }, govinda: { nofade: true, story: true, src: PRESS26 },
  howOld: { nofade: true }, stone1491: { recon: true, src: 'ఎ హిస్టరీ ఆఫ్ తిరుపతి, సంపుటి 2, 1941 · శాసనం 95' }, bundle: { recon: true, src: 'హిస్టరీ ఆఫ్ తిరుపతి, సంపుటి 2 · దేవస్థానం ప్రచురణ' },
  searching: { src: '1803, 1831: ది తిరుమల టెంపుల్ (దేవస్థానం, 1981) · 1871: ఇండియన్ యాంటిక్వరీ, 1872 · 1881: ఉత్తర ఆర్కాటు జిల్లా మాన్యువల్' }, collector: { recon: true, src: R1803A }, inBook: { src: R1803A },
  rivers: { src: R1803A }, manual1881: { src: M1881 }, years145: { src: M1881 },
  notInPaper: { story: true, src: 'ది తిరుమల టెంపుల్ · దేవస్థానం ప్రచురణ, 1981' }, otherLoan: { src: HT254 }, nawab: { nofade: true, src: HT254 }, repay: { src: HT254 }, apart: {},
};
