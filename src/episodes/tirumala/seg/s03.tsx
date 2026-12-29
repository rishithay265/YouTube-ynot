import React from 'react';
import type { Scene, SceneMeta } from '../shell';
import { Art, BOOKS, BookCard, BookTable, Box, C, CLOTH, Chip, FONT, Ground, H, Hd, Icon, LOAN_FIELDS, LoanPaper, Mark, NotHere, OldSheet, PlacesBoard, PlainCoin, Quote, Rv, Tag, Ui, Volume, W, WriteIn, backOut, clamp, easeOut, lerp, seeded, shadow, smooth, type BookCell } from '../kit';
import { Dust, Floor, LampLight, Stage3D, camPath, clamp01, handheld, mix, ss, type Cam as Cam3 } from '../three/base';
import { DESK_STAGE, DeskTop } from '../three/sets';
import { BookVolume, DIYA_FLAME, Diya, PalmLeafDeed } from '../three/props';

// Segment 03, paragraphs 18..27: three things the paper does not say, 1 against 432, the six temple books, and "it is all leela".
type V3 = [number, number, number];
const DEG = Math.PI / 180;
const INK = '#3A1C0A', LINE = 'rgba(231,178,74,0.7)';
const GLOW = '0 0 22px rgba(255,246,222,0.95), 0 0 8px rgba(255,246,222,0.9)';   // dark words on a light sky

/** Where a point of the 3D shot lands on the 1920 x 1080 frame, so that 2D labels can follow it. */
const project = (cam: Cam3, p: V3): [number, number] => {
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
  const f = unit(sub(cam.look as V3, cam.pos as V3)), r = unit([-f[2], 0, f[0]]);
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = sub(p, cam.pos as V3), z = dot(d, f), k = H / 2 / Math.tan(((cam.fov ?? 40) * DEG) / 2) / z;
  return [W / 2 + dot(d, r) * k, H / 2 - dot(d, u) * k];
};

// ── small 2D parts ───────────────────────────────────────────────────────────────────────────────────────────────────
const PEEPAL = 'M0 -46 C 22 -58, 56 -34, 46 4 C 38 34, 14 42, 2 88 C -10 42, -38 34, -46 4 C -56 -34, -22 -58, 0 -46 Z';
/** Soft shadows of peepal leaves moving over a table or a wall. */
const LeafShade: React.FC<{ T: number; o?: number }> = ({ T, o = 0.5 }) => {
  const L = React.useMemo(() => { const r = seeded(33); return Array.from({ length: 22 }, () => ({ x: r() * 2100 - 90, y: r() * 1100 - 40, s: 1 + r() * 1.5, a: r() * 360, ph: r() * 6.28, v: 0.5 + r() * 0.5 })); }, []);
  return <svg width={W} height={H} style={{ position: 'absolute', inset: 0, filter: 'blur(9px)', opacity: o }}>{L.map((l, i) => <path key={i} d={PEEPAL} fill="rgba(6,3,1,0.62)" transform={`translate(${l.x + 16 * Math.sin(T * l.v + l.ph)} ${l.y + 9 * Math.cos(T * l.v * 0.8 + l.ph)}) rotate(${l.a + 7 * Math.sin(T * l.v * 1.1 + l.ph)}) scale(${l.s})`} />)}</svg>;
};
/** Flower petals sinking slowly in front of a painting. */
const Petals: React.FC<{ T: number; n?: number; seed?: number; o?: number; x0?: number; x1?: number }> = ({ T, n = 14, seed = 4, o = 0.9, x0 = 0, x1 = W }) => {
  const P = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => ({ x: r(), y: r(), s: 0.6 + r() * 0.9, v: 0.035 + r() * 0.03, ph: r() * 6.28, c: ['#F2A0B4', '#FBE3B0', '#E8667E', '#FFF4DC'][Math.floor(r() * 4)] })); }, [n, seed]);
  return <svg width={W} height={H} style={{ position: 'absolute', inset: 0, opacity: o }}>{P.map((p, i) => {
    const y = (((p.y + T * p.v) % 1) + 1) % 1, x = lerp(x0, x1, p.x) + 46 * Math.sin(T * 0.6 + p.ph);
    return <path key={i} d="M0 -15 C 12 -9, 12 9, 0 16 C -12 9, -12 -9, 0 -15 Z" fill={p.c} opacity={0.88 * clamp(y * 8) * clamp((1 - y) * 8)} transform={`translate(${x} ${y * 1160 - 40}) rotate(${T * 34 * (i % 2 ? 1 : -1) + p.ph * 57}) scale(${p.s * (0.45 + 0.55 * Math.abs(Math.cos(T * 0.9 + p.ph)))} ${p.s})`} />;
  })}</svg>;
};
/** Rows of abstract marks: "writing" that is never readable. dev: rounded marks hanging from a line; lat: short upright marks. */
const Strokes: React.FC<{ w: number; rows: number; gap?: number; p?: number; kind?: 'dev' | 'lat'; c?: string; seed?: number }> = ({ w, rows, gap = 46, p = 1, kind = 'dev', c = INK, seed = 3 }) => {
  const R = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: rows }, (_, i) => { const end = w * (i === rows - 1 ? 0.55 : 0.93 + r() * 0.07); let x = 0, d = '', bar = ''; while (x < end) { const word = (kind === 'dev' ? 70 : 40) + r() * 80, e = Math.min(x + word, end); if (e - x < 34) break; bar += `M${x} 0 H${e} `; for (let q = x + 6; q < e - 8; q += kind === 'dev' ? 19 : 12) { const v = r(); d += kind === 'dev' ? (v < 0.5 ? `M${q + 12} 0 V24 M${q} 9 q6 -6 11 1 q1 8 -9 8 ` : `M${q} 5 q11 1 9 9 q-3 9 -11 5 M${q + 13} 0 V24 `) : (v < 0.5 ? `M${q} 6 V20 q5 2 7 -6 ` : `M${q + 7} 10 q-7 -5 -7 4 q2 9 8 2 `); } x = e + 16; } return { d, bar, end }; }); }, [w, rows, kind, seed]);
  return <svg width={w} height={rows * gap} style={{ overflow: 'visible' }}>{R.map((r, i) => { const q = clamp(p * rows - i); return q <= 0 ? null : <g key={i} transform={`translate(0 ${i * gap + 10})`} clipPath={undefined} style={{ clipPath: q < 1 ? `inset(-10px ${(1 - q) * 100}% -40px -4px)` : undefined }} fill="none" stroke={c} strokeLinecap="round" strokeWidth={2.8} opacity={0.8}><path d={r.d} />{kind === 'dev' && <path d={r.bar} strokeWidth={3.4} />}</g>; })}</svg>;
};
/** A picture of the Lord, of Padmavathi Devi or of Kubera never dissolves into a card: the scene goes down to a plain colour in its last `o` seconds and comes
 *  up from it in its first `i` seconds (with nofade in META, so that the player adds no cross-fade of its own). */
const DARK0 = '#1B110A', WARM0 = '#F3DFB2';
const dip = (S: Scene, i: number, o: number, c = DARK0, c2 = c): Scene => (sp) => {
  const a = i > 0 ? 1 - smooth(sp.t / i) : 0, b = o > 0 ? smooth((sp.t - sp.d + o + 0.04) / o) : 0;
  return <><S {...sp} />{a > 0 && <div style={{ position: 'absolute', inset: 0, background: c, opacity: a }} />}{b > 0 && <div style={{ position: 'absolute', inset: 0, background: c2, opacity: b }} />}</>;
};
const Cream: React.FC<{ s: number; c?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ s, c = C.cream, style, children }) => <Hd s={s} c={c} style={{ textShadow: shadow, whiteSpace: 'nowrap', ...style }}>{children}</Hd>;

// ── p18 the paper, filmed by a camera that leans in ──────────────────────────────────────────────────────────────────
// With the three empty lines open the sheet is 1400 x 812 at (260, 129): places of its rows in that picture
const VX = 706, ROW = (i: number) => 251 + 63 * i, MISS = (i: number) => 649 + 84 * i;
type PCam = [number, number, number];
const camMix = (a: PCam, b: PCam, k: number): PCam => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const PaperCam: React.FC<{ cam: PCam; T: number; children: React.ReactNode; over?: React.ReactNode; /** strength of the dark band behind the chapter label */ band?: number }> = ({ cam: [cx, cy, z], T, children, over, band = 1 }) => (
  <>
    <Ground t={T} tone="teak" lx={0.62} ly={0.35} />
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${W / 2}px, ${H / 2}px) rotate(${-0.5 + 0.12 * Math.sin(T * 0.5)}deg) scale(${z}) translate(${-cx}px, ${-cy}px)` }}>{children}</div>
    <LeafShade T={T} o={0.28} />
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: 210, opacity: band, background: 'linear-gradient(180deg, rgba(24,14,8,1) 0%, rgba(24,14,8,0.98) 50%, rgba(24,14,8,0) 100%)' }} />
    <div style={{ position: 'absolute', left: 0, bottom: 0, width: W, height: 150, background: 'linear-gradient(0deg, rgba(24,14,8,0.92) 0%, rgba(24,14,8,0.6) 45%, rgba(24,14,8,0) 100%)' }} />
    {over}
  </>
);
/** The rest of the sheet sinks into shade and one row stays in the light. */
const Focus: React.FC<{ y: number; h: number; k: number }> = ({ y, h, k }) => k <= 0 ? null : (
  <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, clipPath: 'inset(133px 262px 143px 262px)' }}><div style={{ position: 'absolute', left: 312, top: y, width: 1296, height: h, borderRadius: 12, boxShadow: `0 0 0 3px rgba(200,140,20,${0.75 * k}), 0 0 0 2400px rgba(38,20,6,${0.3 * k})` }} /></div>
);
/** A marker sweep under a part of a written value (the same type as the sheet uses, only the sweep is visible). */
const RowMark: React.FC<{ k: 'date' | 'term'; word: string; p: number }> = ({ k, word, p }) => {
  const i = LOAN_FIELDS.findIndex((f) => f.k === k), v = LOAN_FIELDS[i].v, a = v.indexOf(word), s = Math.min(35, 880 / (v.length * (v.length > 56 ? 0.42 : 0.47)));
  return p <= 0 ? null : <div style={{ position: 'absolute', left: VX, top: ROW(i), height: 63, display: 'flex', alignItems: 'center', mixBlendMode: 'multiply' }}><div style={{ fontFamily: FONT.body, fontWeight: 900, fontSize: s, lineHeight: 1.5, whiteSpace: 'nowrap', color: 'transparent' }}>{v.slice(0, a)}<Mark p={p} c="#F2B632">{word}</Mark>{v.slice(a + word.length)}</div></div>;
};
/** Words looked for on an empty line: grey, because the paper does not have them. */
const Sought: React.FC<{ i: number; p: number; fade?: number; children: React.ReactNode }> = ({ i, p, fade = 0, children }) => (
  <Box x={1088} y={MISS(i)} h={84} style={{ display: 'flex', alignItems: 'center', opacity: 1 - fade }}><WriteIn p={p} s={33} c="#5E564C">{children}</WriteIn></Box>
);
const CAM_A: PCam = [640, 545, 0.86], CAM_B: PCam = [960, 600, 1.35], CAM_C: PCam = [955, 700, 1.33], CAM_D: PCam = [1250, 537, 1.0];

const noThree: Scene = ({ t, T, d, on }) => {
  // two steps: the painting goes down to plain teak with nothing under it; only then do the paper and the heading come
  const k = smooth(on('paper', 0.35, -0.3)), up = smooth(on('paper', 0.3, 0.07));
  return <>
    <PaperCam cam={camMix(CAM_A, [660, 560, 0.9], smooth(t / d))} T={T}>
      <LoanPaper rot={0} p={on('paper', 0.75, 0.07)} extra={on('three', 0.8, -0.2)} mp={[on('three', 0.35, 0.1), on('three', 0.35, 0.3), on('three', 0.35, 0.5)]} np={[0, 0, 0]} />
    </PaperCam>
    {k < 1 ? <><Art id="23_loan_deed" from={[0.5, 0.42, 1.12]} to={[0.5, 0.47, 1.24]} u={t / 2.4} /><div style={{ position: 'absolute', inset: 0, background: DARK0, opacity: k }} /></> : up < 1 && <div style={{ position: 'absolute', inset: 0, background: DARK0, opacity: 1 - up }} />}
    <Box x={74} y={300} w={600}>
      <Rv p={on('paper', 0.45, 0.2)} hold><Cream s={76}>ఆ పత్రంలో<br />లేని</Cream></Rv>
      <Rv p={on('three', 0.45)} hold style={{ display: 'flex', alignItems: 'baseline', gap: 22 }}><Cream s={250} c={C.goldHi} style={{ lineHeight: 1.05 }}>3</Cream><Cream s={104}>మాటలు</Cream></Rv>
    </Box>
  </>;
};
const rate: Scene = ({ t, d, T, on }) => {
  const a = smooth(t / 1.2), down = smooth(on('ask', 0.8, -0.55));
  const cam = camMix(camMix([660, 560, 0.9], CAM_B, a), [955, 640, 1.38], down);
  return <PaperCam cam={[cam[0], cam[1], cam[2] + 0.02 * (t / d)]} T={T} over={<div style={{ opacity: 1 - a, position: 'absolute', left: 74 - 500 * a, top: 300, width: 600 }}><Cream s={76}>ఆ పత్రంలో<br />లేని</Cream><div style={{ display: 'flex', alignItems: 'baseline', gap: 22 }}><Cream s={250} c={C.goldHi} style={{ lineHeight: 1.05 }}>3</Cream><Cream s={104}>మాటలు</Cream></div></div>}>
    <LoanPaper rot={0} extra={1} mp={[1, 1, 1]} np={[on('sfx_stamp', 0.35), 0, 0]} />
    <RowMark k="term" word="వడ్డీతో సహా" p={on('mark', 0.7)} />
    <Focus y={lerp(ROW(4) + 1, MISS(0) + 4, down)} h={lerp(61, 76, down)} k={clamp((t - 0.5) / 0.6)} />
    <Sought i={0} p={on('ask', 0.7)}>ఎంత వడ్డీ?</Sought>
  </PaperCam>;
};
/** The old brass vessel with its cloth, as a faint pen drawing on the paper. */
const Vessel: React.FC<{ p: number }> = ({ p }) => {
  const L = (d: string, i: number, w = 5) => <path key={i} d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - smooth(clamp(p * 1.6 - i * 0.07))} strokeWidth={w} />;
  return <svg width={420} height={520} viewBox="0 0 420 520" style={{ position: 'absolute', left: 1176, top: 424, opacity: 0.2, mixBlendMode: 'multiply' }}><g fill="none" stroke="#7A3F10" strokeLinecap="round" strokeLinejoin="round">
    {['M210 0 V40', 'M176 52 Q210 34 244 52 Q252 180 268 300', 'M176 52 Q168 180 152 300', 'M196 58 Q190 190 184 300', 'M226 58 Q232 190 238 300', 'M70 318 Q210 280 350 318 Q210 356 70 318 Z', 'M70 318 Q74 346 100 356 Q30 420 92 486 Q210 520 328 486 Q390 420 320 356 Q346 346 350 318', 'M58 420 Q210 464 362 420', 'M66 440 Q210 484 354 440'].map((d, i) => L(d, i, i > 4 ? 6 : 4.5))}
  </g></svg>;
};
const hundi: Scene = ({ t, d, T, on }) => {
  const a = smooth(t / 0.9), cam = camMix([955, 640, 1.4], CAM_C, a);
  return <PaperCam cam={[cam[0], cam[1] + 10 * (t / d), cam[2] + 0.04 * (t / d)]} T={T}>
    <LoanPaper rot={0} extra={1} mp={[1, 1, 1]} np={[1, on('sfx_stamp_2', 0.35), 0]} />
    <RowMark k="term" word="వడ్డీతో సహా" p={1 - a} />
    <Vessel p={clamp((t - 0.2) / 1.5)} />
    <Focus y={lerp(MISS(0), MISS(1), a) + 4} h={76} k={1} />
    <Sought i={0} p={1} fade={a}>ఎంత వడ్డీ?</Sought>
    <Sought i={1} p={on('words', 1.3)}>భక్తుల కానుకలతో తీరుస్తాను</Sought>
  </PaperCam>;
};
const kali: Scene = ({ t, T, on }) => {
  const a = smooth(t / 0.9), b = smooth(on('back', 1.5, 0.3)), g = on('sfx_draw', 0.9), n = on('due', 0.9), dead = on('not', 0.6);
  const cam = camMix(camMix([955, 710, 1.37], [955, 730, 1.4], a), CAM_D, b);
  const wx = VX, wy = ROW(2) + 57, ty = ROW(4) + 30;
  // three places beside the paper: their outlines are drawn as the camera settles, and the words fill them one after the other
  const place = (y: number, h: number, dl: number, p: number, words: React.ReactNode, c: string = C.cream) => <div style={{ position: 'absolute', left: 1400, top: y, width: 456, height: h }}>
    <svg width={456} height={h} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}><rect x={2} y={2} width={452} height={h - 4} rx={16} fill={`rgba(24,14,8,${0.35 + 0.45 * clamp(p)})`} stroke={C.gold} strokeWidth={3} strokeOpacity={0.45 + 0.45 * clamp(p)} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - smooth(on('back', 0.9, 0.95 + dl))} opacity={on('back', 0.5, 0.95 + dl)} /></svg>
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}><Rv p={p} dy={14} hold><Hd s={54} c={c} style={{ lineHeight: 1.38 }}>{words}</Hd></Rv></div></div>;
  return <PaperCam cam={cam} T={T} band={1 - b} over={<>
    {place(176, 190, 0, on('word', 0.5, 0.35), <>“కలియుగం”<br />అన్న పదం ఉంది</>)}
    <Box x={1400} y={382} w={456} style={{ textAlign: 'center' }}><Tag k="rec" s={38} p={on('word', 0.4, 0.8)} /></Box>
    {place(478, 190, 0.25, clamp(on('sfx_draw', 0.5, 0.65)), <>అప్పు తీసుకున్న<br />కాలం</>, C.goldHi)}
    {/* the first two words come while the question is asked; కాదు waits for the narrator's own word */}
    {place(722, 130, 0.5, on('due', 0.5, 0.57), <>తీరే గడువు <span style={{ opacity: on('not', 0.3) }}>కాదు</span></>)}
  </>}>
    <LoanPaper rot={0} extra={1} mp={[1, 1, 1]} np={[1, 1, on('not', 0.35, 0.1)]} />
    <RowMark k="date" word="కలియుగం" p={on('word', 0.6)} />
    <Focus y={lerp(MISS(1), MISS(2), a) + 4} h={76} k={1 - smooth(on('word', 0.5, -0.3))} />
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      {on('word') > 0 && <circle cx={wx + 62} cy={ROW(2) + 32} r={lerp(150, 84, easeOut(on('word', 0.6)))} fill="none" stroke="#FFD98A" strokeWidth={4} opacity={0.9 * (1 - clamp(on('word', 1.1) * 1.6 - 0.6))} />}
      {g > 0 && <path d={`M${wx} ${wy} H1622 C 1668 ${wy}, 1660 ${wy + 90}, 1688 ${wy + 122}`} pathLength={1} fill="none" stroke="#B4530E" strokeWidth={7} strokeLinecap="round" strokeDasharray={1} strokeDashoffset={1 - smooth(g)} />}
      {n > 0 && <path d={`M${wx - 6} ${wy - 22} C ${wx - 44} ${wy + 10}, ${wx - 44} ${ty - 40}, ${wx - 26} ${lerp(wy, ty - 14, smooth(n))}`} fill="none" stroke="#33485E" strokeWidth={6} strokeLinecap="round" strokeDasharray="3 15" opacity={clamp(n * 3) * (1 - smooth(dead))} />}
    </svg>
  </PaperCam>;
};

const leafWord: Scene = ({ t, d, T, on }) => {
  const x = mix(-0.1, 0.075, t / d), cam = handheld({ pos: [x - 0.03, 0.125, 0.3], look: [x + 0.012, 0.001, 0.06], fov: 27 }, t, 0.12);
  return <>
    <Stage3D shadows {...DESK_STAGE} q={0.65} exposure={1.5} cam={cam}><DeskTop t={t} things={false} day={0} lamp={1} shadow="lamp" lampBody={false} lampAt={[0.36, 0, -0.06]} beam={0} /><PalmLeafDeed position={[0, 0.002, 0.1]} curl={0.12} /></Stage3D>
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(14,7,3,0.72) 0%, rgba(14,7,3,0.45) 45%, rgba(14,7,3,0) 62%)' }} />
    <Box x={0} y={126} w={W} style={{ textAlign: 'center' }}>
      {/* the word is there from the start, as if only scratched; it lights up when it is spoken */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, opacity: 0.34 * smooth((t - 0.15) / 0.5) * (1 - clamp(on('word', 0.35))), transform: `scale(${1.02 + 0.01 * t})` }}><Hd s={218} c="#D8A765" style={{ lineHeight: 1.18 }}>సహస్రాంతే</Hd></div>
      {on('word') > 0 && <div style={{ opacity: clamp(on('word', 0.7) * 1.4), transform: `scale(${lerp(1.05, 1, easeOut(on('word', 0.9))) + 0.012 * (t - 1.7) / 6})`, filter: `blur(${(1 - easeOut(on('word', 0.6))) * 7}px)` }}><Hd s={218} c={C.goldHi} style={{ lineHeight: 1.18, textShadow: `0 0 60px rgba(255,190,80,0.55), ${shadow}` }}>సహస్రాంతే</Hd></div>}
    </Box>
    {/* the row has its full width from the start and only slides (no width changes): a changing width left stale strips of the box in the render */}
    <Box x={0} y={414} w={W} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 34, transform: `translateX(${247 * (1 - smooth(on('years', 0.5)))}px)`, willChange: 'transform' }}>
      <Rv p={on('means', 0.5)} hold><Cream s={98}>= వెయ్యి చివర</Cream></Rv>
      <div style={{ width: 460, flex: 'none' }}><div style={{ width: 440, willChange: 'transform', transform: `translate(${(1 - easeOut(on('years', 0.9))) * 260}px, ${6 * Math.sin(T * 1.3)}px) rotate(${1.5 + 1.2 * Math.sin(T * 0.9)}deg)`, opacity: clamp(on('years', 0.6) * 1.5), border: '5px dashed rgba(255,246,226,0.85)', borderRadius: 20, textAlign: 'center', background: 'rgba(30,16,8,0.6)', padding: '14px 0 4px', boxSizing: 'border-box' }}><Hd s={78} c="#EADFC8" style={{ lineHeight: 1.35 }}>సంవత్సరాలు</Hd></div></div>
    </Box>
    <Box x={0} y={868} w={W} style={{ textAlign: 'center' }}><Chip p={on('added', 0.5)} s={50}>“సంవత్సరాలు” · అనువాదకులు చేర్చిన పదం</Chip></Box>
  </>;
};

// ── p19 one against 432 ──────────────────────────────────────────────────────────────────────────────────────────────
/** One bright dot against 432 (24 x 18, exactly 432), every dot a small lit bead; slow rings of light run out from the first one. */
const Beads: React.FC<{ T: number; p: number; z: number; xp: number }> = ({ T, p, z, xp }) => {
  const e = easeOut(p), g = 39.5, k = Math.exp(lerp(Math.log(11), 0, smooth(z))), far = smooth(z), edge = Math.min(1, (k - 1) * 1.5);
  const mask = `linear-gradient(90deg, #000 ${lerp(100, 74, edge)}%, rgba(0,0,0,${1 - edge}) 99%), linear-gradient(180deg, #000 ${lerp(100, 74, edge)}%, rgba(0,0,0,${1 - edge}) 99%)`;
  return <div style={{ position: 'absolute', left: 100, top: 125, width: 1720, height: 800, background: 'linear-gradient(180deg, rgba(42,26,14,0.94), rgba(24,14,8,0.96))', border: '2px solid rgba(231,178,74,0.4)', boxShadow: '0 24px 60px rgba(0,0,0,0.5)', borderRadius: 24, boxSizing: 'border-box', overflow: 'hidden', opacity: clamp(p * 1.5), transform: `translateY(${(1 - e) * 50}px)` }}>
    <div style={{ position: 'absolute', left: 40, top: 36, width: 960, height: 726, overflow: 'hidden', maskImage: mask, WebkitMaskImage: mask, maskComposite: 'intersect', WebkitMaskComposite: 'source-in' }}><svg width={960} height={726} viewBox="0 0 960 726">
      <defs><radialGradient id="s3bead" cx="0.4" cy="0.34" r="0.72"><stop offset="0" stopColor="#F6CF72" /><stop offset="0.42" stopColor="#C98A1C" /><stop offset="0.86" stopColor="#6E430A" /><stop offset="1" stopColor="#3F2505" /></radialGradient><radialGradient id="s3bead1" cx="0.42" cy="0.38" r="0.7"><stop offset="0" stopColor="#FFFFF4" /><stop offset="0.6" stopColor="#FFF0B8" /><stop offset="1" stopColor="#FFC95A" /></radialGradient></defs>
      <g transform={`scale(${k})`}>
        {Array.from({ length: 432 }, (_, i) => { if (!i) return null; const c = i % 24, w = Math.floor(i / 24), cx = (c + 0.5) * g, cy = (w + 0.5) * g; if ((cx - 14) * k > 960 || (cy - 14) * k > 726) return null;
          const r = Math.hypot(c, w), ring = Math.pow(0.5 + 0.5 * Math.cos(r * 0.42 - T * 1.7), 6);
          return <g key={i} opacity={clamp(z * 14 - r * 0.35) * 0.96}><circle cx={cx} cy={cy} r={12} fill="url(#s3bead)" /><circle cx={cx} cy={cy} r={12} fill="none" stroke="#F2C766" strokeWidth={0.8} opacity={0.5} /><circle cx={cx} cy={cy} r={12} fill="#FFE39A" opacity={(0.16 + 0.42 * far) * ring} /></g>; })}
        <circle cx={g / 2} cy={g / 2} r={12 * backOut(p)} fill="url(#s3bead1)" /><circle cx={g / 2} cy={g / 2} r={17} fill="none" stroke={C.goldHi} strokeWidth={2.6} opacity={clamp(p * 2 - 1)} />
      </g></svg></div>
    <div style={{ position: 'absolute', left: 1040, top: 70, width: 630 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 22, opacity: clamp(p * 2 - 0.8) }}><div style={{ flex: 'none', width: 34, height: 34, borderRadius: '50%', background: '#FFF0B8', boxShadow: `0 0 0 5px #2A1A0E, 0 0 0 9px ${C.goldHi}` }} /><Hd s={58} c="#FFF0B8" style={{ lineHeight: 1.45, whiteSpace: 'nowrap' }}>1,000 సంవత్సరాలు</Hd></div>
      <div style={{ marginTop: 40, opacity: clamp(z * 4 - 1.6), transform: `translateX(${(1 - easeOut(clamp(z * 4 - 1.6))) * 30}px)` }}><Ui s={36} c="rgba(255,246,226,0.85)" w={700}>కలియుగం · సంప్రదాయం ప్రకారం</Ui><Hd s={58} c={C.goldHi} style={{ lineHeight: 1.45, whiteSpace: 'nowrap' }}>4,32,000 సంవత్సరాలు</Hd></div>
      {xp > 0 && <div style={{ marginTop: 44 }}><Hd s={190} c={C.goldHi} style={{ lineHeight: 1.12, whiteSpace: 'nowrap', opacity: clamp(xp * 2), transform: `scale(${0.5 + 0.5 * backOut(xp)})`, transformOrigin: '0 60%' }}>{Math.round(lerp(1, 432, easeOut(xp)))}<span style={{ fontSize: 88 }}> రెట్లు</span></Hd><div style={{ marginTop: 26 }}><Tag k="own" s={44} p={clamp(xp * 2 - 0.9)} /></div></div>}
    </div>
  </div>;
};
const dots: Scene = ({ t, d, T, on }) => {
  const z = on('lakhs', 3.6, -0.2), far = smooth(z), gx = lerp(355, 160, far), gy = lerp(378, 181, far);
  return <>
    <Ground t={T} tone="maroon" lx={0.25} ly={0.3} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.018 * (t / d)})` }}>
      <Beads T={T} p={t / 0.6} z={z} xp={on('sfx_tick', 1.1)} />
      <Box x={210} y={640} w={1000} style={{ opacity: 1 - clamp(z * 9) }}><Rv p={(t - 0.45) / 0.6} hold><Cream s={118}>ఈ తేడా చిన్నది కాదు</Cream></Rv></Box>
      <div style={{ position: 'absolute', left: gx - 330, top: gy - 330, width: 660, height: 660, borderRadius: '50%', mixBlendMode: 'screen', opacity: clamp(t - 0.3) * lerp(0.75 + 0.12 * Math.sin(T * 7) * Math.sin(T * 2.3), 0.5, far), transform: `scale(${lerp(1, 0.22, far)})`, background: 'radial-gradient(circle, rgba(255,210,120,0.55) 0%, rgba(255,150,40,0.24) 32%, rgba(255,120,20,0) 68%)' }} />
    </div>
  </>;
};

// ── p20 the word that is there, about other things ───────────────────────────────────────────────────────────────────
const Hills: React.FC<{ s?: number }> = ({ s = 190 }) => <svg width={s} height={s * 0.72} viewBox="0 0 190 137" fill="none" stroke={C.hill} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"><path d="M6 128 L58 44 L86 86 L118 22 L184 128 Z" fill="rgba(47,107,74,0.16)" /><path d="M48 60 L58 72 L70 62 M104 50 L118 64 L132 46" /></svg>;
const yavat: Scene = ({ t, d, T, on }) => {
  const cw = 1240, ch = 560, sp = on('other', 1.0, -0.1), e = smooth(clamp(sp * 1.9)), fl = clamp(sp * 1.9 - 0.75), turn = fl < 0.5 ? 1 - fl * 2 : fl * 2 - 1;
  const face = fl >= 0.5;
  const txt = 1 - clamp(sp * 6);
  const front = <><OldSheet w={cw} h={ch} seed={21} /><div style={{ position: 'absolute', inset: 0, opacity: txt }}><div style={{ position: 'absolute', left: 0, top: 84, width: cw, textAlign: 'center' }}><WriteIn p={clamp((t - 0.25) / 1.0)} s={128} c={C.maroon} style={{ lineHeight: 1.3 }}>యావత్ కలియుగం</WriteIn></div>
    <div style={{ position: 'absolute', left: 340, top: 300, width: (cw - 680) * easeOut(on('means', 0.6)), height: 4, background: C.maroon, opacity: 0.55 }} />
    <div style={{ position: 'absolute', left: 0, top: 330, width: cw, textAlign: 'center' }}><Rv p={on('means', 0.6)} hold><Hd s={82} c={INK}>కలియుగం ఉన్నంత కాలం</Hd></Rv></div></div></>;
  return <>
    <Ground t={T} tone="desk" lx={0.5} ly={0.4} /><LeafShade T={T} o={0.4} />
    <div style={{ position: 'absolute', left: (W - cw) / 2, top: 288, width: cw, height: ch, transform: `translateY(${(1 - easeOut(t / 0.6)) * 70}px) rotate(${-0.7 + 0.6 * (t / d)}deg) scale(${1 + 0.05 * (t / d)})`, opacity: clamp(t / 0.35) }}>
      {[0, 1].map((k) => <div key={k} style={{ position: 'absolute', left: 0, top: 0, width: cw, height: ch, transformOrigin: k ? '75% 50%' : '25% 50%', transform: `translateX(${(k ? 1 : -1) * 90 * e}px) rotate(${(k ? 1.8 : -1.8) * e}deg) scaleX(${sp > 0 ? Math.max(0.02, turn) : 1})`, clipPath: sp > 0 ? (k ? `inset(-60px -60px -90px ${cw / 2}px)` : `inset(-60px ${cw / 2}px -90px -60px)`) : k ? 'inset(0 0 0 100%)' : undefined }}>
        {!face ? front : <div style={{ position: 'absolute', left: k * cw / 2, top: 0, width: cw / 2, height: ch }}><OldSheet w={cw / 2} h={ch} seed={22 + k} />
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 44 }}><Hd s={300} c={C.maroon} style={{ lineHeight: 1.1 }}>{k + 1}</Hd>{k ? <Icon k="lamp" s={210} c="#B4530E" w={4} /> : <Hills s={240} />}</div></div>}
      </div>)}
    </div>
    <Box x={0} y={134} w={W} style={{ textAlign: 'center' }}><div style={{ display: 'inline-block' }}>{sp > 0 ? <Chip p={on('other', 0.5, 0.15)} s={56} c={C.goldHi}>వేరే సందర్భాల్లో</Chip> : <Tag k="rec" s={46} p={clamp((t - 0.7) / 0.4)} />}</div></Box>
  </>;
};
const varaha: Scene = ({ t, d, T }) => <>
  <Art id="01_hills_dawn" from={[0.4, 0.6, 1.32]} to={[0.5, 0.56, 1.32]} u={(t + 0.3) / (d + 0.6)} scrim="T" scrimK={0.35} />
  <Box x={110} y={190}><Chip p={(t - 0.12) / 0.4} s={64}><span style={{ color: C.goldHi, marginRight: 26 }}>1</span>స్థలం అడిగినప్పుడు</Chip></Box>
</>;
const lampLit: Scene = ({ t, T, on }) => {
  const l = ss(0, 0.7, on('lit', 1) * 1), cam = handheld({ pos: [0.03 - 0.012 * t, 0.115, 0.36 - 0.012 * t], look: [-0.035, 0.05, 0.0], fov: 30 }, t, 0.15);
  return <>
    <Stage3D shadows {...DESK_STAGE} q={0.65} exposure={1.5} envIntensity={0.12 + 0.3 * l} cam={cam}><DeskTop t={t} things={false} day={0.02} lamp={0} beam={0} lampBody={false} shadow="day" /><Diya t={t} lit={l} light={0} position={[-0.1, 0.002, 0]} rotation={[0, 0.7, 0]} /><pointLight position={[-0.1 + Math.sin(0.7) * DIYA_FLAME[2], 0.1, Math.cos(0.7) * DIYA_FLAME[2]]} color="#ffae5a" intensity={0.085 * l * (1 + 0.08 * Math.sin(t * 11) + 0.05 * Math.sin(t * 23))} distance={1.6} decay={1.7} /></Stage3D>
    <Box x={1010} y={160}><Chip p={(t - 0.25) / 0.4} s={60}><span style={{ color: C.goldHi, marginRight: 24 }}>2</span>దీపం వెలిగించినప్పుడు</Chip></Box>
    <Box x={1010} y={286}><Rv p={on('notloan', 0.5)} hold><Cream s={84}>అప్పు గురించి కాదు.</Cream></Rv></Box>
    <PlacesBoard compact t={T} p={on('notloan', 0.45)} focus={0} say={{ i: 0, text: 'పత్రం ఉంది · 3 మాటలు లేవు', p: on('notloan', 0.4, 0.45) }} rows={[{ s: 'found', from: 'search', p: on('notloan', 0.8, 0.2) }, { s: 'wait' }, { s: 'wait' }]} />
  </>;
};

// ── p21 six books on one desk ────────────────────────────────────────────────────────────────────────────────────────
const SIX: [string, string][] = [['1981', 'ఆలయ చరిత్ర'], ['తెలుగు', 'వచనం'], ['2015', 'ఇంగ్లీషు'], ['2023', 'ఇంగ్లీషు'], ['2024', 'ఇంగ్లీషు'], ['2025', 'ఇంగ్లీషు']];
const BX = (i: number) => (i - 2.5) * 0.212;
const books: Scene = ({ t, d, T, on }) => {
  const S = [0, 0.75, 1.5, 2.4, 3.9], c0 = 4.5; // the first five follow each other; the sixth lands on its phrase
  const land = (i: number) => clamp01(i < 5 ? (t - c0 - S[i]) / 0.75 : on('sfx_paper', 0.7, -0.4));
  const cam = handheld(camPath([{ t: -1, pos: [-0.42, 0.42, 0.98], look: [-0.16, 0, 0.0], fov: 38 }, { t: 4.4, pos: [-0.2, 0.62, 1.06], look: [-0.08, 0, 0.05], fov: 39 }, { t: 9, pos: [0, 0.94, 1.02], look: [0, 0, 0.075], fov: 40 }, { t: d + 1.5, pos: [0.08, 0.86, 0.97], look: [0.0, 0, 0.075], fov: 40 }], t), t, 0.3);
  const out = 1 - on('drop', 0.4, -0.3), q = (k: string) => Math.min(on(k, 0.4), out);
  return <>
    <Stage3D shadows {...DESK_STAGE} q={0.62} cam={cam}>
      <DeskTop t={t} things={false} day={0.62} lamp={0.5} lampBody={false} beam={0.5} />
      {SIX.map((_, i) => { const l = land(i); if (l <= 0) return null; const e = 1 - Math.pow(1 - l, 2.2), tip = Math.sin(l * Math.PI) * (1 - l);
        return <BookVolume key={i} seed={i + 1} color={CLOTH[i]} thickness={[0.044, 0.03, 0.026, 0.036, 0.032, 0.03][i]} position={[BX(i) + 0.05 * (1 - e), 0.002 + 0.34 * (1 - e), 0.045 + 0.1 * (1 - e)]} rotation={[-0.55 * (1 - e) - 0.12 * tip, (i % 2 ? 0.035 : -0.03) + 0.5 * (1 - e), 0.2 * (1 - e)]} />; })}
    </Stage3D>
    <Box x={0} y={236} w={W} style={{ display: 'flex', justifyContent: 'center', gap: 40 }}>
      {(['హుండీ', 'వడ్డీ రేటు', 'కలియుగాంతం'] as const).map((w, i) => <Chip key={w} hold p={q(`q${i + 1}`)} s={72} c={C.goldHi} style={{ fontFamily: FONT.head, fontWeight: 400 }}>{w}</Chip>)}
    </Box>
    <Box x={0} y={420} w={W} style={{ textAlign: 'center' }}><Rv p={q('where')} hold><Cream s={120}>ఎక్కడ ఉన్నాయి?</Cream></Rv></Box>
    {SIX.map(([a, b], i) => { const l = land(i), [x, y] = project(cam, [BX(i), 0.02, 0.19]); return l < 0.8 ? null : <div key={i} style={{ position: 'absolute', left: x, top: y + 10, transform: `translateX(-50%) scale(${backOut(clamp((l - 0.8) * 5))})`, textAlign: 'center', width: 250 }}><div style={{ display: 'inline-block', background: '#F6E8C6', borderTop: `6px solid ${CLOTH[i]}`, borderRadius: 6, padding: '8px 16px 4px', boxShadow: '0 10px 24px rgba(0,0,0,0.5)' }}><Hd s={i === 1 ? 48 : 56} c={INK} style={{ lineHeight: 1.16 }}>{a}</Hd><Ui s={i ? 38 : 34} w={800} c={C.maroon} style={{ whiteSpace: 'nowrap' }}>{b}</Ui></div></div>; })}
    <Box x={90} y={134} style={{ display: 'flex', alignItems: 'center', gap: 28 }}><Chip p={on('who', 0.5, -0.9)} s={50}>మొదట ఎవరు చేర్చారు? <span style={{ color: C.goldHi, opacity: clamp(on('who', 0.4)) }}>మాకు తెలియదు</span></Chip></Box>
    <PlacesBoard compact t={T} p={on('drop', 0.5)} focus={1} rows={[{ s: 'found' }, { s: 'search', from: 'wait', p: on('drop', 0.9, 0.5) }, { s: 'wait' }]} />
    {[0.9, 2.1].map((k, i) => { const p = on('drop', 0.9, k); return p > 0 && p < 1 ? <div key={i} style={{ position: 'absolute', left: 1385, top: 868, width: 330, height: 84, borderRadius: 42, border: `4px solid ${C.goldHi}`, opacity: 1 - p, transform: `scale(${1 + 0.25 * p}, ${1 + 0.55 * p})` }} /> : null; })}
  </>;
};

// ── p22 to p26 the table of the six books ────────────────────────────────────────────────────────────────────────────
type Cid = `${0 | 1 | 2}${0 | 1 | 2 | 3 | 4 | 5}`;
const TX = 70, TY = 146, RH = 140, HWC = 210, CW = (1780 - HWC) / 6, BH = Math.min(222, CW * 0.84) * 1.32 + 44;   // the table's own geometry, for overlays
const cx0 = (c: number) => TX + HWC + c * CW, cy0 = (r: number) => TY + BH + r * RH;
// every cell of the plan's table; '' = the film does not speak about it
const CELL: string[][] = [
  ['లేదు', 'లేదు', '', 'ఉంది', 'భక్తుల\nముడుపులు', ''],
  ['', '', 'యుగం ముగిసే\nవరకు వడ్డీ\nమాత్రమే', 'చక్రవడ్డీ', 'నెలకు\n100కి 1', 'ఉంది ·\nరేటు లేదు'],
  ['వెయ్యేళ్లు', 'వెయ్యేళ్ల\nలోపున', 'కలియుగాంతం', 'వెయ్యేళ్లు', 'లేదు', 'వెయ్యేళ్లు'],
];
type TCam = [number, number, number];   // centre of the view on the table's own picture, and the zoom
const FULL: TCam = [960, 540, 1];
/** The kit's table gives the books and the sheet; the words are drawn here, larger (36 to 38 px before the camera moves in). When the camera leaves the first
 *  column, the name of the row stays at the left edge of the frame, like the frozen column of a ledger. */
const SixTable: React.FC<{ p?: number; cells: Partial<Record<Cid, number>> | 'all'; text?: Partial<Record<Cid, string>>; blur?: number; foot?: number; hlRow?: number; hlRowP?: number; over?: React.ReactNode; T: number; cam?: TCam }> = ({ p = 1, cells, text, blur = 0, foot = 0, hlRow, hlRowP = 1, over, T, cam = FULL }) => {
  const [cx, cy, z] = cam, rk = hlRow === undefined ? 0 : easeOut(clamp(hlRowP)), fade = (r: number) => (r === hlRow ? 1 : 1 - 0.36 * rk), left = cx - W / 2 / z, stick = Math.max(0, left + 14 - TX), sk = clamp(stick / 40);
  return <>
    <Ground t={T} tone="teak" lx={0.5} ly={0.2} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 - 0.05 * blur})`, filter: blur > 0 ? `blur(${7 * blur}px) brightness(${1 - 0.5 * blur})` : undefined }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${W / 2 - cx * z}px, ${H / 2 - cy * z}px) scale(${z})` }}>
        <BookTable p={p} x={TX} y={TY} rowH={RH} hlRow={hlRow} hlRowP={hlRowP} rows={[0, 1, 2].map(() => ({ h: '', cells: [] }))} />
        {CELL.map((row, r) => row.map((s, c) => { const id = `${r}${c}` as Cid, q = cells === 'all' ? 1 : cells[id] ?? 0; if (!s || q <= 0) return null; const tx = text?.[id] ?? s, three = tx.split('\n').length > 2;
          return <div key={id} style={{ position: 'absolute', left: cx0(c), top: cy0(r), width: CW, height: RH, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: clamp(q * 1.8) * fade(r) * (c === 0 ? 1 - clamp((stick - 34) / 30) : 1), transform: `scale(${0.82 + 0.18 * backOut(q)})` }}><div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: id === '22' ? 33 : three ? 36 : 38 /* కలియుగాంతం: one long word, kept clear of its frame */, lineHeight: three ? 1.16 : 1.24, color: C.ink, textAlign: 'center', whiteSpace: 'pre', paddingTop: 6 }}>{tx}</div></div>; }))}
        {over}
        {['హుండీ', 'వడ్డీ', 'గడువు'].map((h, r) => { const q = clamp(p * 2 - 0.8 - r * 0.15); return <div key={h} style={{ position: 'absolute', left: TX + stick, top: cy0(r) + 6, width: 200, height: RH - 12, display: 'flex', alignItems: 'center', borderRadius: 10, background: sk > 0 ? `linear-gradient(90deg, rgba(240,222,180,${sk}) 86%, rgba(240,222,180,0))` : undefined, boxShadow: sk > 0 ? `-30px 0 0 rgba(240,222,180,${sk})` : undefined, opacity: clamp(q * 1.6), transform: `translateX(${(1 - easeOut(q)) * -24}px)` }}><Hd s={44} c={C.maroon} style={{ marginLeft: 26, whiteSpace: 'nowrap', opacity: fade(r) }}>{h}</Hd></div>; })}
        {foot > 0 && <Ui s={34} w={700} c={C.cream} style={{ position: 'absolute', left: TX + 28, top: cy0(3) + 8, opacity: clamp(foot), whiteSpace: 'nowrap', textShadow: shadow }}>ఖాళీ గడి: ఈ వీడియోలో చెప్పని విషయం</Ui>}
      </div>
    </div>
  </>;
};
/** A coloured frame round one cell. */
const Ring: React.FC<{ r: number; c: number; p: number; col: string; n?: number }> = ({ r, c, p, col, n }) => p <= 0 ? null : (
  <div style={{ position: 'absolute', left: cx0(c) + 7, top: cy0(r) + 7, width: CW - 14, height: RH - 14, boxSizing: 'border-box', borderRadius: 12, border: `6px solid ${col}`, background: `${col}22`, opacity: clamp(p * 2), transform: `scale(${1 + 0.22 * (1 - easeOut(p))})`, boxShadow: `0 0 ${34 * Math.sin(clamp(p) * Math.PI)}px ${col}` }}>
    {n && <div style={{ position: 'absolute', right: -14, top: -22, width: 46, height: 46, borderRadius: 23, background: col, color: '#fff', fontFamily: FONT.ui, fontWeight: 800, fontSize: 32, lineHeight: '50px', textAlign: 'center' }}>{n}</div>}
  </div>
);
/** A card that is read in front of the table, then shrinks into its book's column. */
const Fly: React.FC<{ k: number; col: number; row: number; children: React.ReactNode }> = ({ k, col, row, children }) => {
  const e = smooth(k); if (k >= 1) return null;
  return <div style={{ position: 'absolute', inset: 0, transformOrigin: '50% 48%', transform: `translate(${(cx0(col) + CW / 2 - W / 2) * e}px, ${(cy0(row) + RH / 2 - H * 0.48) * e}px) scale(${lerp(1, 0.1, e)})`, opacity: 1 - clamp(k * 3 - 2) }}>{children}</div>;
};
const K3 = ['#24557F', '#A8741A', '#5B3F7A'];   // blue, ochre, violet: one colour for each of the three kinds, the same in both rows; none reads as right or wrong
const NEAR = [0, 1, 5];
const tableOpen: Scene = ({ t, d, T, on }) => <SixTable T={T} p={t / 1.1} cells={{}} cam={[960, 540, 1 + 0.012 * (t / d)]} over={<>
  {NEAR.map((c, i) => { const g = on('near', 0.5, i * 0.28); return g <= 0 ? null : <div key={c} style={{ position: 'absolute', left: cx0(c) + 3, top: TY - 14, width: CW - 6, height: BH + RH * 3 + 22, borderRadius: 18, opacity: easeOut(g), background: 'linear-gradient(180deg, rgba(255,217,138,0) 38%, rgba(226,166,28,0.34) 46%)', boxShadow: '0 0 0 4px rgba(255,217,138,0.95), 0 0 46px rgba(255,205,100,0.45)' }} />; })}
  <Box x={cx0(2)} y={cy0(1) + 14} w={CW * 3} style={{ textAlign: 'center' }}><Chip p={on('near', 0.45, 0.35)} s={56} c={C.goldHi}>సంస్కృత పత్రానికి దగ్గరగా</Chip></Box>
</>} />;

/** An open printed book: Sanskrit marks on the left page, their English on the right, a thread between them. */
const Spread: React.FC<{ l: number; r: number; th: number }> = ({ l, r, th }) => (
  <div style={{ position: 'absolute', left: 260, top: 200, width: 1400, height: 660 }}>
    <div style={{ position: 'absolute', left: -22, top: 14, right: -22, bottom: -20, borderRadius: 14, background: CLOTH[0], boxShadow: '0 40px 80px rgba(0,0,0,0.6)' }} />
    {[0, 1].map((k) => <div key={k} style={{ position: 'absolute', left: k * 700, top: 0, width: 700, height: 660, borderRadius: k ? '4px 12px 12px 4px' : '12px 4px 4px 12px', background: k ? `linear-gradient(90deg, rgba(90,55,15,0.5) 0, rgba(90,55,15,0.1) 70px, rgba(0,0,0,0) 170px), linear-gradient(170deg, #FBF2DC, ${C.paper2})` : `linear-gradient(270deg, rgba(90,55,15,0.4) 0, rgba(90,55,15,0.08) 60px, rgba(0,0,0,0) 150px), linear-gradient(190deg, #FBF2DC, ${C.paper2})` }}>
      <div style={{ position: 'absolute', left: 80, top: 54 }}><Rv p={k ? r : l} hold><Hd s={60} c={C.maroon}>{k ? 'ఇంగ్లీషు అనువాదం' : 'సంస్కృత పత్రం'}</Hd></Rv></div>
      <div style={{ position: 'absolute', left: 80, top: 176 }}><Strokes w={540} rows={7} gap={62} p={k ? r * 1.02 : l * 1.02} kind={k ? 'lat' : 'dev'} seed={k ? 9 : 4} /></div>
    </div>)}
    {th > 0 && <svg width={1400} height={660} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>{[0, 1, 2].map((i) => <path key={i} d={`M632 ${260 + i * 124} C 690 ${230 + i * 124}, 716 ${290 + i * 124}, 770 ${260 + i * 124}`} pathLength={1} fill="none" stroke={C.red} strokeWidth={7} strokeLinecap="round" strokeDasharray={1} strokeDashoffset={1 - smooth(clamp(th * 1.8 - i * 0.4))} />)}</svg>}
  </div>
);
const b1981: Scene = ({ t, d, T, on }) => {
  const a = smooth((t - 0.1) / 0.7), f = on('fly', 0.75, -0.1);
  return <><SixTable T={T} cells={{ '20': on('fly', 0.4, 0.4) }} blur={a * (1 - smooth(f))} />
    <Fly k={f} col={0} row={2}><div style={{ position: 'absolute', inset: 0, opacity: clamp(a * 6), transform: `translateY(${(1 - a) * 420}px) rotate(${-1 + 0.9 * (t / d)}deg) scale(${1 + 0.03 * (t / d)})`, transformOrigin: '50% 50%' }}><Spread l={on('left', 1.6, -2.2)} r={on('right', 1.7)} th={on('right', 1.2, 0.5)} /></div>
      <Box x={0} y={126} w={W} style={{ textAlign: 'center' }}><Chip p={(t - 0.5) / 0.4} s={50}><span style={{ color: C.goldHi, marginRight: 18 }}>1981</span>ఆలయ చరిత్ర</Chip></Box></Fly></>;
};
const b1995: Scene = ({ t, d, T, on }) => {
  const a = smooth((t - 0.05) / 0.6), f = on('fly', 0.75, 0.15);
  return <><SixTable T={T} cells={{ '20': 1, '21': on('fly', 0.4, 0.65), '00': on('sfx_tick_2', 0.4, 0.3), '01': on('sfx_tick_2', 0.4, 0.55) }} blur={a * (1 - smooth(f))} hlRow={0} hlRowP={on('both', 0.5, 0.2)} />
    <Fly k={f} col={1} row={2}><div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.035 * (t / d)})` }}><BookCard p={(t - 0.1) / 0.7} op={on('says', 0.7, -0.5)} b={BOOKS[1]} c={CLOTH[1]} kicker="తెలుగు వచన గ్రంథం" text="వెయ్యి సంవత్సరముల లోపున తిరిగి ఇస్తాను" hl="లోపున" mark={on('within', 0.6)} tag="rec" s={64} y={290} /></div></Fly></>;
};
const b2025: Scene = ({ t, d, T, on }) => {
  const a = smooth((t - 0.05) / 0.6), f = on('fly', 0.75, -0.35), th = on('three', 0.5);
  return <><SixTable T={T} cells={{ '20': 1, '21': 1, '00': 1, '01': 1, '15': on('fly', 0.4, 0.4), '25': on('three', 0.4) }} text={{ '15': on('rate') > 0 ? CELL[1][5] : 'ఉంది' }} blur={a * (1 - smooth(f))} hlRow={2} hlRowP={th}
      over={NEAR.map((c, i) => <Ring key={c} r={2} c={c} p={on('three', 0.5, 0.25 + i * 0.25)} col={K3[0]} />)} />
    <Fly k={f} col={5} row={1}><div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.035 * (t / d)})` }}><BookCard p={(t - 0.1) / 0.7} op={on('verse', 0.7, -0.6)} b={BOOKS[5]} c={CLOTH[5]} kicker="2025 పుస్తకం" text="సంస్కృత శ్లోకాన్నే అనువదించింది" hl="సంస్కృత శ్లోకాన్నే" mark={on('verse', 0.8)} tag="rec" s={66} y={290} /></div></Fly></>;
};

const Asked: React.FC<{ t: number; up: number; children: React.ReactNode }> = ({ t, up, children }) => (
  <div style={{ position: 'absolute', left: 0, width: W, top: lerp(400, 124, smooth(up)), textAlign: 'center', opacity: clamp(t / 0.35), transform: `scale(${lerp(1, 0.5, smooth(up)) * lerp(0.94, 1, easeOut(t / 0.6))})`, transformOrigin: '50% 0' }}><Cream s={150} c={C.goldHi}>{children}</Cream></div>
);
const b2023: Scene = ({ t, T, on }) => {
  const bk = on('sfx_paper_2', 0.8), s = smooth(on('telugu', 0.9, -0.3)), v = on('verse', 0.7), bx = lerp(765, 1150, s), bob = 5 * Math.sin(T * 0.9);
  return <>
    <Ground t={T} tone="desk" lx={0.5} ly={0.45} /><LeafShade T={T} o={0.3} />
    <Asked t={t} up={on('sfx_paper_2', 0.7, -0.35)}>హుండీ మాట ఎక్కడ?</Asked>
    {bk > 0 && <Box x={bx} y={250 + bob} style={{ opacity: clamp(bk * 1.8), transform: `translateY(${(1 - backOut(bk)) * 260}px) rotate(${lerp(-5, 1.5, easeOut(bk))}deg) scale(${1 + 0.006 * (t - 2)})` }}><Volume b={BOOKS[3]} c={CLOTH[3]} w={390} /></Box>}
    {s > 0 && <>
      <Box x={lerp(520, 360, s)} y={300 - bob} style={{ opacity: s, transform: `rotate(-2deg)` }}><Volume b={{ year: 'మూలం', lang: 'తెలుగు', kind: 'రచన' }} c="#5B4636" w={320} /></Box>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}><path d="M712 470 C 830 400, 990 400, 1112 462" pathLength={1} fill="none" stroke={C.goldHi} strokeWidth={9} strokeLinecap="round" strokeDasharray={1} strokeDashoffset={1 - smooth(on('telugu', 0.9))} /><path d="M1084 424 L1118 466 L1064 474" fill="none" stroke={C.goldHi} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={clamp(on('telugu', 0.9) * 5 - 4)} /></svg>
      <Box x={712} y={500} w={400} style={{ textAlign: 'center' }}><Rv p={on('telugu', 0.5, 0.35)}><Cream s={72}>అనువాదం</Cream></Rv></Box>
    </>}
    {v > 0 && <Box x={360} y={812} w={1200} style={{ opacity: clamp(v * 1.6), transform: `translateY(${(1 - easeOut(v)) * 60}px)` }}>
      <div style={{ position: 'relative', height: 128, borderRadius: '10px / 22px', background: 'linear-gradient(180deg, #EBD49A, #CFAE68 60%, #B8924C)', boxShadow: '0 18px 36px rgba(0,0,0,0.55)', overflow: 'hidden' }}><div style={{ position: 'absolute', left: 60, top: 14, opacity: 0.16 }}><Strokes w={1070} rows={3} gap={36} seed={14} /></div>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><NotHere p={on('verse', 0.4, 0.45)} s={58} rot={-0.8}><span style={{ position: 'relative' }}>పురాణ శ్లోకం కాదు</span></NotHere></div></div>
    </Box>}
  </>;
};
const compound: Scene = ({ t, d, T, on }) => {
  const COINS = React.useMemo(() => { let th = -1.2, r = 236; return Array.from({ length: 66 }, () => { const o = { x: Math.cos(th) * r, y: Math.sin(th) * r }; const k = 54 / r; th += k; r += k * 9.6; return o; }); }, []);
  const n = clamp((t - 0.2) / (d - 0.8)) * COINS.length, cx = 500, cy = 590;
  return <>
    <Art id="05_kubera" from={[1, 0.5, 1.05]} to={[1, 0.3, 1.1]} u={t / d} scrim="L" scrimK={0.62} />
    <div style={{ position: 'absolute', left: cx, top: cy, transform: `rotate(${T * 5}deg)` }}>
      {COINS.map((c, i) => { const q = clamp(n - i); return q <= 0 ? null : <div key={i} style={{ position: 'absolute', left: c.x - 25, top: c.y - 25, transform: `rotate(${-T * 5}deg) scale(${backOut(q)})` }}><PlainCoin d={50} /></div>; })}
    </div>
    <Box x={90} y={134}><Chip p={(t - 0.2) / 0.4} s={42}>కుబేరుడు అడిగింది · 2023 పుస్తకం</Chip></Box>
    <Box x={cx - 420} y={cy - 92} w={840} style={{ textAlign: 'center' }}><Rv p={on('word', 0.45)} hold><Cream s={122} c={C.goldHi} style={{ lineHeight: 1.4 }}>చక్రవడ్డీ</Cream></Rv></Box>
  </>;
};
const vessel: Scene = ({ t, d, T, on }) => <>
  <Art id="10_old_hundi_hall" from={[0.56, 0.52, 1.08]} to={[0.665, 0.66, 1.42]} u={(t + 0.3) / (d + 0.3)} ease scrim="L" scrimK={0.72} />
  <div style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen', opacity: 0.55 + 0.12 * Math.sin(T * 1.7), background: 'radial-gradient(520px 420px at 68% 74%, rgba(255,196,96,0.55), rgba(255,170,60,0) 70%)' }} />
  <Quote p={t / 0.6} x={84} y={250} w={850} s={50} from="L" text="భవిష్యత్తులో నా భక్తులు నా హుండీలో ధనం వేస్తారు, దానితో అప్పు తీరుస్తాను" hl="దానితో అప్పు తీరుస్తాను" mark={on('repay', 1.2)} who="2023 పుస్తకంలోని రూపం" tag="rec" />
</>;

/** One column of the table on its own: the book and its three cells, filling as they are spoken. */
const Column: React.FC<{ b: number; p: number; cp: [number, number, number]; t: number }> = ({ b, p, cp, t }) => p <= 0 ? null : (
  <div style={{ position: 'absolute', left: 1376, top: 132, width: 470, opacity: clamp(p * 1.6), transform: `translateX(${(1 - easeOut(p)) * 160}px) rotate(${0.25 * Math.sin(t * 0.7)}deg)` }}>
    <div style={{ display: 'flex', justifyContent: 'center' }}><Volume b={BOOKS[b]} c={CLOTH[b]} w={250} /></div>
    <div style={{ marginTop: 34, borderRadius: 14, background: `linear-gradient(175deg, ${C.paper}, ${C.paper2})`, boxShadow: '0 24px 50px rgba(0,0,0,0.5)' }}>
      {['హుండీ', 'వడ్డీ', 'గడువు'].map((h, r) => <div key={h} style={{ height: 138, display: 'flex', alignItems: 'center', borderTop: r ? '2px solid rgba(42,26,14,0.2)' : undefined, background: cp[r] > 0 ? `rgba(226,166,28,${0.34 * (1 - clamp(cp[r] * 1.0 - 0.0)) + 0.08})` : undefined }}>
        <div style={{ width: 176, paddingLeft: 26, boxSizing: 'border-box' }}><Hd s={44} c={C.maroon}>{h}</Hd></div>
        <div style={{ flex: 1, textAlign: 'center', transform: `scale(${0.8 + 0.2 * backOut(cp[r])})`, opacity: clamp(cp[r] * 1.8) }}><Ui s={43} w={800} style={{ whiteSpace: 'pre', lineHeight: 1.24 }}>{CELL[r][b]}</Ui></div>
      </div>)}
    </div>
  </div>
);
const Knot: React.FC<{ s?: number }> = ({ s = 200 }) => (
  <svg width={s} height={s} viewBox="0 0 200 200"><defs><radialGradient id="s3knot" cx="0.36" cy="0.34" r="0.8"><stop offset="0" stopColor="#FFE27A" /><stop offset="0.6" stopColor="#E9AE1F" /><stop offset="1" stopColor="#A86C08" /></radialGradient></defs>
    <ellipse cx={102} cy={182} rx={70} ry={12} fill="rgba(0,0,0,0.4)" /><path d="M100 78 C 60 84, 30 116, 34 148 C 38 182, 162 182, 166 148 C 170 116, 140 84, 100 78 Z" fill="url(#s3knot)" stroke="#8A5606" strokeWidth={3} />
    <path d="M100 74 C 82 52, 52 34, 34 40 C 40 58, 66 78, 96 82 Z M100 74 C 118 50, 150 30, 168 38 C 160 58, 134 78, 104 82 Z" fill="url(#s3knot)" stroke="#8A5606" strokeWidth={3} strokeLinejoin="round" /><ellipse cx={100} cy={80} rx={17} ry={12} fill="#D9971A" stroke="#8A5606" strokeWidth={3} />
    <path d="M88 94 Q70 120 66 158 M112 94 Q130 120 136 158 M100 94 V160" fill="none" stroke="#A86C08" strokeWidth={3} opacity={0.6} /></svg>
);
const b2024: Scene = ({ t, T, on }) => {
  const tr = on('hundred', 1.3), tray = on('book', 0.7, 0.25), one = easeOut(on('sfx_coin', 0.9)), vows = on('vows', 0.6), g = 53, x0 = 120, y0 = 300;
  return <>
    <Ground t={T} tone="desk" lx={0.3} ly={0.5} />
    <Asked t={t} up={on('book', 0.7, -0.35)}>వడ్డీ రేటు ఎక్కడ?</Asked>
    <Column b={4} t={T} p={on('book', 0.7)} cp={[on('vows', 0.5, 0.9), on('sfx_coin', 0.5, 0.5), on('none', 0.5)]} />
    {tray > 0 && <div style={{ position: 'absolute', left: x0 - 34, top: y0 - 34, width: g * 10 + 68, height: g * 10 + 68, borderRadius: 26, background: 'linear-gradient(150deg, #C99A4A, #8A5E1E 45%, #B98838)', boxShadow: 'inset 0 0 0 5px #E7C27A, inset 0 0 0 16px rgba(60,34,8,0.35), 0 30px 60px rgba(0,0,0,0.55)', opacity: clamp(tray * 2), transform: `translateY(${(1 - easeOut(tray)) * 90}px) scale(${1 + 0.004 * Math.sin(T)})` }}>
      {Array.from({ length: 100 }, (_, i) => { const q = clamp(tr * 118 / 10 - (Math.floor(i / 10) + (i % 10) * 0.12)); return q <= 0 ? null : <PlainCoin key={i} d={47} style={{ position: 'absolute', left: 34 + (i % 10) * g + 3, top: 34 + Math.floor(i / 10) * g + 3 - (1 - easeOut(q)) * 60, opacity: clamp(q * 2) }} />; })}
    </div>}
    {one > 0 && <div style={{ position: 'absolute', left: lerp(560, 860, one), top: lerp(500, 292, one) - 70 * Math.sin(one * Math.PI), transform: `scale(${lerp(0.4, 1, one)}) rotate(${(1 - one) * -200}deg)`, borderRadius: '50%', boxShadow: `0 0 ${50 + 14 * Math.sin(T * 2)}px rgba(255,205,100,0.75)` }}><PlainCoin d={128} /></div>}
    <Box x={760} y={452} w={590}><Rv p={on('hundred', 0.5, 0.5)}><Cream s={60}>నెలకు 100 నాణేలకు</Cream></Rv></Box>
    {on('sfx_coin') > 0 && <Box x={1010} y={270}><Rv p={on('sfx_coin', 0.5, 0.3)}><Cream s={150} c={C.goldHi} style={{ lineHeight: 1.2 }}>1</Cream></Rv></Box>}
    {vows > 0 && <><Box x={750} y={600} style={{ opacity: clamp(vows * 2), transform: `translateY(${(1 - backOut(vows)) * -120}px) rotate(${2 * Math.sin(T * 1.2)}deg)` }}><Knot s={220} /></Box><Box x={980} y={640}><Rv p={on('vows', 0.5, 0.2)}><Cream s={62}>భక్తుల<br />ముడుపుల నుంచి</Cream></Rv></Box></>}
    <Box x={760} y={854}><Chip p={on('term', 0.5)} s={48}>గడువు: <span style={{ opacity: clamp(on('none', 0.35)), color: C.goldHi }}>ఇందులో లేదు</span></Chip></Box>
  </>;
};

// ── p25 the best-known words, and the book that has them ─────────────────────────────────────────────────────────────
const yugaEnd: Scene = ({ t, T, on }) => {
  const w = on('word', 1.6), u = smooth(on('book', 0.9, -0.2));
  const M = React.useMemo(() => { const r = seeded(12); return Array.from({ length: 26 }, () => ({ x: r() * W, y: 700 + r() * 330, s: 0.5 + r() * 0.9, ph: r() * 6.28 })); }, []);
  return <>
    <Ground t={T} tone="maroon" lx={0.5} ly={0.75} />
    {/* many small lights, as many tongues say the same words */}
    {M.map((m, i) => { const a = clamp((t - 0.1 - i * 0.07) / 0.6) * (0.7 + 0.3 * Math.sin(T * 6 + m.ph)) * (1 - 0.55 * u); return <div key={i} style={{ position: 'absolute', left: m.x - 60, top: m.y - 60, width: 120, height: 120, transform: `scale(${m.s})`, opacity: a, background: 'radial-gradient(circle, #FFF3C8 0%, rgba(255,190,80,0.85) 7%, rgba(255,140,40,0.28) 24%, rgba(255,120,20,0) 62%)' }} />; })}
    <Box x={0} y={lerp(300, 120, u)} w={W} style={{ textAlign: 'center', transform: `scale(${lerp(1, 0.52, u) * (1 + 0.006 * t)})`, transformOrigin: '50% 0' }}>
      <div style={{ display: 'inline-block', position: 'relative' }}><Hd s={262} c="rgba(255,226,160,0.2)" style={{ whiteSpace: 'nowrap', lineHeight: 1.3 }}>కలియుగాంతం</Hd><Hd s={262} c={C.goldHi} style={{ position: 'absolute', left: 0, top: 0, whiteSpace: 'nowrap', lineHeight: 1.3, clipPath: `inset(-20% ${(1 - smooth(w)) * 100}% -30% -2%)`, textShadow: '0 0 70px rgba(255,180,70,0.45)' }}>కలియుగాంతం</Hd></div>
    </Box>
    <Box x={0} y={690} w={W} style={{ textAlign: 'center', opacity: 1 - u }}><Rv p={(t - 0.5) / 0.6}><Cream s={68}>మనకు బాగా తెలిసిన మాట</Cream></Rv></Box>
    {u > 0 && <Box x={775} y={360} style={{ opacity: clamp(u * 2), transform: `translateY(${(1 - backOut(u)) * 280}px) rotate(${lerp(-6, -1.5, u) + 0.3 * (t - 4)}deg)`, filter: 'drop-shadow(0 0 60px rgba(255,205,100,0.35))' }}><Volume b={BOOKS[2]} c={CLOTH[2]} w={370} /></Box>}
  </>;
};
const ammavaru: Scene = ({ t, d, T, on }) => <>
  <Art id="27_padmavathi" from={[0.47, 0.36, 1.3]} to={[0.43, 0.41, 1.3]} u={(t + 0.3) / (d + 0.3)} vig={0.22} />
  <Petals T={T} n={9} seed={7} x0={1130} x1={W} />
  <Box x={1330} y={170} w={510} style={{ textAlign: 'center' }}>
    <Rv p={(t - 0.05) / 0.5} style={{ display: 'flex', justifyContent: 'center' }}><Volume b={BOOKS[2]} c={CLOTH[2]} w={250} /></Rv>
    <Rv p={(t - 0.35) / 0.5} style={{ marginTop: 52 }}><Hd s={62} c={C.maroonDeep} style={{ textShadow: GLOW, lineHeight: 1.36 }}>పద్మావతీ అమ్మవారి ఆలయం గురించి</Hd></Rv>
    <div style={{ marginTop: 30 }}><Chip p={on('modern', 0.45)} s={50}>ఆధునిక రచన</Chip></div>
  </Box>
</>;
const ROWZ = Array.from({ length: 12 }, (_, i) => -0.22 - i * 0.3);
const lampRow: Scene = ({ t, d, T, on }) => {
  const go = smooth(clamp((t + 0.2) / (d + 0.2))), big = ss(0, 1, on('end', 0.8, -0.1)), zc = mix(0.98, 0.42, go);
  const cam = handheld({ pos: [mix(0.05, 0, go), 0.3, zc], look: [0, 0.165, zc - 1.15], fov: 34 }, t, 0.15);
  return <>
    <Stage3D shadows q={0.62} exposure={1.25} envIntensity={0.1} bg="#07050a" fog={['#0a0608', 1.6, 4.6]} cam={cam}>
      <Floor size={[7, 9]} mat="stoneFloor" position={[0, 0, -2.4]} receiveShadow />
      {ROWZ.map((z, i) => [-1, 1].map((q) => { const lit = clamp01((t - 0.12 - i * 0.07) / 0.35); return <Diya key={`${i}${q}`} t={t + i * 1.7 + q} seed={i * 2 + q} lit={lit} light={0} position={[q * 0.27, 0, z]} rotation={[0, q * -0.25, 0]} />; }))}
      {/* a few travelling lights stand for the many flames */}
      {[0, 1, 2, 3].map((i) => <pointLight key={i} position={[(i % 2 ? 1 : -1) * 0.25, 0.13, 0.05 - i * 0.62]} color="#ffa850" intensity={0.075 * clamp01((t - 0.12 - i * 0.14) / 0.5) * (1 + 0.07 * Math.sin(t * 9 + i * 2))} distance={2} decay={1.7} />)}
      {/* the one large lamp at the far end */}
      <Diya t={t} seed={5} lit={big} light={0} scale={3} position={[0, 0, -1.25]} />
      <LampLight pos={[0, 0.36, -0.95]} t={t} intensity={0.02 + 0.13 * big} flame={false} castShadow distance={5} />
      <Dust t={t} light={[0, 0.3, -1]} reach={1.4} count={90} mote={0.003} size={[2.4, 0.9, 2.6]} centre={[0, 0.4, -0.8]} />
    </Stage3D>
    <Box x={0} y={150} w={W} style={{ textAlign: 'center' }}><Rv p={Math.min(on('only', 0.45), 1 - on('end', 0.3, -0.1))} hold><Cream s={120}>వడ్డీ మాత్రమే</Cream></Rv></Box>
    <Box x={0} y={130} w={W} style={{ textAlign: 'center' }}><Rv p={on('end', 0.5, 0.35)} hold><Cream s={58}>యుగం చివర</Cream><Cream s={150} c={C.goldHi} style={{ lineHeight: 1.2 }}>అసలు</Cream></Rv></Box>
  </>;
};

// ── p26 the whole table ──────────────────────────────────────────────────────────────────────────────────────────────
const Kinds: React.FC<{ r: number; n: number; p: number }> = ({ r, n, p }) => p <= 0 ? null : (
  <div style={{ position: 'absolute', left: TX + 164, top: cy0(r) + 18, display: 'flex', flexDirection: 'column', gap: 9, opacity: clamp(p * 2) }}>{K3.map((c, i) => <div key={c} style={{ width: 28, height: 28, borderRadius: 14, border: `3px solid ${c}`, background: i < n ? c : 'transparent', boxSizing: 'border-box' }} />)}</div>
);
const table: Scene = ({ t, d, T, on }) => {
  const second = on('rowT') > 0, i = [on('i1', 0.5), on('i2', 0.5), on('i3', 0.5)], g = [on('t1', 0.5), on('t2', 0.5), on('t3', 0.5)], n = (a: number[]) => a.filter((q) => q > 0).length;
  const o1 = 1 - 0.65 * on('rowT', 0.5);
  const fresh = (k: number) => clamp((t - 0.25 - k * 0.14) / 0.4);
  // a small step in to వడ్డీ (the first column, 1981, stays whole with its cells), then back and down for గడువు, which needs every column
  const inn = smooth((t - 1.5) / 2.2), back = smooth(on('rowT', 1.5, 0.1)), A: TCam = [960, 510, 1.052], B: TCam = [960, 566, 1.055];
  const mixC = (a: TCam, b: TCam, k: number): TCam => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const cam = mixC(mixC(FULL, [A[0], A[1], A[2] + 0.004 * clamp((t - 3.7) / 5)], inn), B, back);
  return <SixTable T={T} foot={Math.max(clamp((t - 0.4) / 0.4) * (1 - clamp(inn * 5)), clamp(back * 5 - 4))} hlRow={second ? 2 : 1} hlRowP={second ? on('rowT', 0.5) : on('rowI', 0.5, 0.4)} cam={cam}
    cells={{ '00': 1, '01': 1, '20': 1, '21': 1, '25': 1, '15': 1, '03': fresh(0), '13': fresh(1), '23': fresh(2), '04': fresh(2), '14': fresh(3), '24': fresh(4), '12': fresh(5), '22': fresh(6) }}
    over={<>
      <div style={{ opacity: o1 }}><Ring r={1} c={3} p={i[0]} col={K3[0]} n={1} /><Ring r={1} c={4} p={i[1]} col={K3[1]} n={2} /><Ring r={1} c={5} p={i[2]} col={K3[2]} n={3} /></div>
      {[0, 1, 3, 5].map((c) => <Ring key={c} r={2} c={c} p={g[0]} col={K3[0]} n={1} />)}<Ring r={2} c={2} p={g[1]} col={K3[1]} n={2} /><Ring r={2} c={4} p={g[2]} col={K3[2]} n={3} />
      <Kinds r={1} n={n(i)} p={on('rowI', 0.4, 0.8)} /><Kinds r={2} n={n(g)} p={on('rowT', 0.4, 0.3)} />
    </>} />;
};
const notFault: Scene = ({ t, d, T }) => {
  const q = clamp((t - 0.1) / 0.5);
  return <><SixTable T={T} cells="all" foot={1 - t * 2} blur={smooth(t / 0.6)} cam={[960, 566, 1.055]} /><div style={{ position: 'absolute', inset: 0, background: `rgba(16,9,5,${0.5 * smooth(t / 0.6)})` }} />
    <Box x={0} y={250} w={W} style={{ textAlign: 'center' }}><Rv p={(t - 0.15) / 0.5} hold><Cream s={116}>తప్పు పట్టడానికి కాదు</Cream></Rv></Box>
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `scale(${1.72 + 0.05 * (t / d)})`, transformOrigin: '960px 540px' }}><div style={{ position: 'absolute', left: 650, top: 555, width: 640 }}>
      <PlacesBoard compact anchor="tl" x={0} y={0} t={T} p={q} focus={1} say={{ i: 1, text: 'అప్పు ఉంది · షరతులు మూడు రకాలు', p: (t - 0.75) / 0.4 }} rows={[{ s: 'found' }, { s: 'found', from: 'search', p: clamp((t - 0.5) / 0.8) }, { s: 'wait' }]} />
    </div></div></>;
};
const tree: Scene = ({ t, d, T, on }) => {
  const b = 5.6; // the branches spread from here
  return <>
    <Art id="03_tree_tank" from={[0.24, 0.52, 1.95]} to={[0.42, 0.42, 1.08]} u={clamp((t + 0.2) / (d + 0.2))} ease vig={0.35} scrim="R" scrimK={0.2 * clamp(t / b)} />
    <div style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen', opacity: 0.35 + 0.08 * Math.sin(T), background: 'radial-gradient(700px 520px at 78% 40%, rgba(255,214,130,0.6), rgba(255,200,110,0) 75%)' }} />
    <Box x={1030} y={150}><Chip p={on('one', 0.5)} s={62}>మూల శ్లోకం ఒకటి.</Chip></Box>
    <Box x={1030} y={286}><Chip p={on('many', 0.5)} s={62} c={C.goldHi}>తిరిగి చెప్పిన రూపాలు అనేకం.</Chip></Box>
  </>;
};

// ── p27 leela ────────────────────────────────────────────────────────────────────────────────────────────────────────
const quietLeaf: Scene = ({ t, d, T }) => {
  const u = smooth(t / d), z = lerp(1.15, 2.1, u), fx = lerp(0.4, 0.262, u), fy = lerp(0.44, 0.255, u), x = clamp(W / 2 - fx * W * z, W - W * z, 0) + 0.247 * W * z, y = clamp(H / 2 - fy * H * z, H - H * z, 0) + 0.115 * H * z;
  const fl = 0.85 + 0.1 * Math.sin(T * 7.3) + 0.06 * Math.sin(T * 13.1), end = smooth((t - d + 0.9) / 0.9);
  return <>
    <Art id="04_palm_leaf_desk" from={[0.4, 0.44, 1.15]} to={[0.262, 0.255, 2.1]} u={t / d} ease vig={0.5} />
    <div style={{ position: 'absolute', left: x - 700, top: y - 700, width: 1400, height: 1400, mixBlendMode: 'screen', opacity: fl * lerp(0.6, 1, end), transform: `scale(${lerp(0.7, 1.7, end)})`, background: 'radial-gradient(circle, rgba(255,226,150,0.85) 0%, rgba(255,180,80,0.38) 18%, rgba(255,150,50,0.12) 42%, rgba(255,140,40,0) 66%)' }} />
  </>;
};
const leela: Scene = ({ t, d, T, on }) => {
  const u = smooth(t / (d - 0.4)), z = lerp(1.42, 1.62, u), fx = lerp(0.6, 0.585, u), fy = lerp(0.2, 0.31, u);
  const px = clamp(W / 2 - fx * W * z, W - W * z, 0) + 0.705 * W * z, py = clamp(H / 2 - fy * H * z, H - H * z, 0) + 0.2 * H * z, warm = 1 - smooth(t / 1.8), br = 0.5 + 0.5 * Math.sin(T * 1.1);
  const words = Math.min(clamp((t - 0.35) / 0.9), 1 - on('out', 0.9, 0.35));
  return <>
    <Art id="22_srinivasa" from={[0.6, 0.2, 1.42]} to={[0.585, 0.31, 1.62]} u={u} vig={0.32} />
    {/* the glow that breathes round His crown: a ring, so that it never washes over the face */}
    <div style={{ position: 'absolute', left: px - 620, top: py - 620, width: 1240, height: 1240, mixBlendMode: 'screen', opacity: 0.45 + 0.3 * br, background: 'radial-gradient(circle, rgba(255,214,120,0) 17%, rgba(255,206,110,0.5) 27%, rgba(255,186,90,0.2) 44%, rgba(255,170,70,0) 66%)' }} />
    <Petals T={T} n={9} seed={19} x0={30} x1={800} />
    {/* the lamp of the picture before becomes the light on Him */}
    <div style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen', opacity: 0.8 * warm, background: 'radial-gradient(1500px 1100px at 52% 46%, rgba(255,214,140,0.95), rgba(255,170,80,0.45) 45%, rgba(255,150,60,0.1) 100%)' }} />
    <Box x={96} y={300} w={700} style={{ opacity: words }}>
      <Ui s={44} w={800} c={C.maroon} style={{ textShadow: GLOW }}>2023 పుస్తకం</Ui>
      <Hd s={104} c={C.maroonDeep} style={{ textShadow: GLOW, lineHeight: 1.32, marginTop: 14, whiteSpace: 'nowrap' }}>ఇదంతా<br />భగవంతుడి<br />లీల.</Hd>
    </Box>
  </>;
};

export const SCENES: Record<string, Scene> = { noThree: dip(noThree, 0.35, 0), rate, hundi, kali, leafWord, dots, yavat, varaha, lampLit, books, tableOpen, b1981, b1995, b2025, b2023: dip(b2023, 0, 0.3), compound: dip(compound, 0.4, 0.3), vessel: dip(vessel, 0.35, 0), b2024, yugaEnd: dip(yugaEnd, 0, 0.3), ammavaru: dip(ammavaru, 0.4, 0.3), lampRow, table, notFault, tree, quietLeaf: dip(quietLeaf, 0, 0.45, WARM0), leela: dip(leela, 0.6, 0.4, WARM0) };

const PUR = 'భవిష్యోత్తర పురాణ భాగం, అధ్యాయం 11 · దేవస్థానం సంస్కృత ముద్రణలు, 1960, 1991', PURW = 'భవిష్యోత్తర పురాణ భాగం · సంస్కృత పాఠం, వెబ్ పేజీ, 2020';
const SRC6 = 'దేవస్థానం ముద్రించిన ఆరు పుస్తకాలు: 1981 · తెలుగు వచనం · 2015 · 2023 · 2024 · 2025', B23 = 'ది ఆంబ్రోసియల్ గ్లోరీ ఆఫ్ తిరుమల · దేవస్థానం, 2023, పేజీలు 202-204', B15P = 'శాంక్టోరమ్ ఆఫ్ గాడెస్ పద్మావతి · దేవస్థానం, 2015, పేజీలు 76-77';
export const META: Record<string, SceneMeta> = {
  noThree: { nofade: true, story: true, src: PUR }, rate: { nofade: true, src: PURW }, hundi: { nofade: true, src: PURW }, kali: { nofade: true, src: PUR }, leafWord: { story: true, src: PUR },
  dots: { src: 'భాగవత పురాణం 12.2.31 · 432 రెట్లు: మా లెక్క' },
  yavat: { src: PURW }, varaha: { story: true, src: PURW }, lampLit: { story: true, src: PURW },
  books: { recon: true, src: SRC6 },
  tableOpen: { src: SRC6 }, b1981: { nofade: true, src: 'ది తిరుమల టెంపుల్ · దేవస్థానం ప్రచురణ, 1981' }, b1995: { nofade: true, src: 'శ్రీ వేంకటాచల మాహాత్మ్యం, తెలుగు వచనం · దేవస్థానం, 1995 ముద్రణ, పేజీ 92' }, b2025: { nofade: true, src: 'ఆనంద నిలయం (ఇంగ్లీషు) · దేవస్థానం, 2025' },
  b2023: { src: B23 }, compound: { nofade: true, story: true, src: B23 }, vessel: { nofade: true, recon: true, src: B23 },
  b2024: { src: 'ఎటర్నల్ గ్లోరీ ఆఫ్ తిరుమల తిరుపతి ష్రైన్ · దేవస్థానం, 2024' },
  yugaEnd: { src: B15P }, ammavaru: { nofade: true, story: true /* no strip: it would lie on Her lotus; the scenes before and after carry the same source */ }, lampRow: { nofade: true, src: B15P },
  table: { src: SRC6 }, notFault: { nofade: true }, tree: { story: true },
  quietLeaf: { story: true, src: B23 }, leela: { nofade: true, story: true, src: B23 },
};
