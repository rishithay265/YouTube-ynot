import React from 'react';
import { AbsoluteFill } from 'remotion';
import type { Scene, SceneMeta } from '../shell';
import { AnswersBoard, Art, BOOKS, Bd, Box, C, CLOTH, Chip, FONT, Ground, H, Hd, Icon, LoanPaper, PSTATE, Paper, PlaceArt, Rv, Tag, Ui, Volume, W, backOut, clamp, easeOut, lerp, seeded, shadow, smooth, type AnswerRow, type AnswerState, type Cam, ASTATE } from '../kit';
import { Stage3D, camPath, flicker, handheld } from '../three/base';
import { DESK_STAGE, DeskTop } from '../three/sets';
import { PalmLeafDeed } from '../three/props';

// Segment 10, paragraphs 69..77: the four answers, Kubera's own words, the advice, and the close on the Lord.

const LINE = 'rgba(231,178,74,0.7)', INK = '#3A1C0A';
const GLOW = '0 0 26px rgba(255,246,222,0.95), 0 0 9px rgba(255,246,222,0.95)';       // dark words on a light sky
const full: React.CSSProperties = { position: 'absolute', inset: 0 };
/** A join next to the Lord: the scene before goes down to this one plain dark colour, the next one rises from it. Nothing ever shows through Him. i, o = seconds in, out. */
const DARK0 = '#120806';
const dip = (S: Scene, i: number, o: number): Scene => (sp) => {
  const a = i > 0 ? 1 - smooth(sp.t / i) : 0, b = o > 0 ? smooth((sp.t - sp.d + o + 0.04) / o) : 0;
  return <><S {...sp} />{a > 0 && <div style={{ ...full, background: DARK0, opacity: a }} />}{b > 0 && <div style={{ ...full, background: DARK0, opacity: b }} />}</>;
};
/** The words and cards of a beat are gone just before the next beat fades in over it. */
const leave = (t: number, d: number, dur = 0.26) => clamp((d - 0.05 - t) / dur);

// ── light over a painting ────────────────────────────────────────────────────────────────────────────────────────────
/** The camera of a painting at u, and where a point of the painting then lands on the frame. */
const camAt = (a: Cam, b: Cam, k: number): Cam => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const onArt = ([fx, fy, z]: Cam, x: number, y: number): [number, number] => [clamp(W / 2 - fx * W * z, W - W * z, 0) + x * W * z, clamp(H / 2 - fy * H * z, H - H * z, 0) + y * H * z];
/** A ring of light that breathes behind a head: its middle is empty, so the face itself stays untouched. */
const Halo: React.FC<{ c: Cam; x: number; y: number; r: number; k: number; T: number }> = ({ c, x, y, r, k, T }) => {
  const [a, b] = onArt(c, x, y), R = r * W * c[2] * (1 + 0.04 * Math.sin(T * 1.1)), q = k * (0.84 + 0.16 * Math.sin(T * 1.1));
  return <div style={{ position: 'absolute', left: a - R, top: b - R, width: 2 * R, height: 2 * R, mixBlendMode: 'screen', background: `radial-gradient(closest-side, rgba(255,214,120,0) 27%, rgba(255,214,120,${0.58 * q}) 44%, rgba(255,190,90,${0.26 * q}) 64%, rgba(255,180,80,0) 100%)` }} />;
};
const Flames: React.FC<{ c: Cam; at: [number, number][]; r?: number; k?: number; T: number }> = ({ c, at, r = 0.05, k = 0.8, T }) => <>{at.map(([x, y], i) => {
  const [a, b] = onArt(c, x, y), R = r * W * c[2];
  return <div key={i} style={{ position: 'absolute', left: a - R, top: b - R, width: 2 * R, height: 2 * R, mixBlendMode: 'screen', opacity: k * flicker(T, 0.26, i), background: 'radial-gradient(circle, rgba(255,216,136,0.95) 0%, rgba(255,172,66,0.42) 22%, rgba(255,140,40,0.14) 46%, rgba(255,130,30,0) 70%)' }} />;
})}</>;
const LORD_LAMPS: [number, number][] = [[0.457, 0.712], [0.517, 0.712], [0.886, 0.712], [0.946, 0.712]];
/** A mask that keeps a light layer off His figure in painting 22: clear over Him, full strength around Him, with a soft edge. Warm washes and halos laid over His dark skin turn it grey. */
const offHim = (c: Cam): React.CSSProperties => { const [x, y] = onArt(c, 0.705, 0.55), m = `radial-gradient(${0.165 * W * c[2]}px ${0.66 * H * c[2]}px at ${x}px ${y}px, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 62%, rgba(0,0,0,1) 100%)`; return { maskImage: m, WebkitMaskImage: m }; };
/** Petals that fall slowly in front of a painting and never cross the band `clear` of the frame, where He stands. */
const PET = [['#ffd9e2', '#e77a99'], ['#fffdf2', '#e9d9ae'], ['#ffd873', '#e08a1c'], ['#ff9fb4', '#c93a5e']];
const Petals: React.FC<{ T: number; n?: number; seed?: number; o?: number; clear?: [number, number] }> = ({ T, n = 14, seed = 7, o = 1, clear = [2, 3] }) => {
  const g = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => ({ x: r(), y: r(), z: 0.7 + r() * 0.9, ph: r() * 6.28, c: PET[Math.floor(r() * 4)] })); }, [n, seed]);
  return <div style={{ ...full, overflow: 'hidden', opacity: o }}>{g.map((q, i) => {
    const y = ((q.y + T * 0.05 * q.z) % 1.2) - 0.1, x = q.x + 0.03 * Math.sin(T * 0.6 + q.ph), s = 21 * q.z;
    const away = clamp(Math.max(clear[0] - x, x - clear[1]) / 0.03);
    return away <= 0 ? null : <div key={i} style={{ position: 'absolute', left: x * W, top: y * H, width: s * 1.45, height: s, opacity: 0.95 * away, borderRadius: '78% 22% 72% 28% / 62% 40% 60% 38%', background: `linear-gradient(120deg, ${q.c[0]}, ${q.c[1]})`, transform: `rotate(${T * 38 + q.ph * 57}deg) scaleY(${0.3 + 0.7 * Math.abs(Math.cos(T * 1.2 + q.ph))})`, filter: q.z > 1.4 ? 'blur(1.6px)' : undefined, boxShadow: '0 2px 4px rgba(60,20,0,0.22)' }} />;
  })}</div>;
};
const Motes: React.FC<{ T: number; n?: number; seed?: number; o?: number }> = ({ T, n = 24, seed = 3, o = 1 }) => {
  const g = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => ({ x: r(), y: r(), s: 6 + r() * 12, v: 0.018 + r() * 0.03, ph: r() * 6.28 })); }, [n, seed]);
  return <AbsoluteFill style={{ opacity: o, mixBlendMode: 'screen' }}>{g.map((q, i) => { const k = (q.y + T * q.v) % 1; return <div key={i} style={{ position: 'absolute', left: q.x * W + 22 * Math.sin(T * 0.6 + q.ph), top: H * (1.04 - k * 1.1), width: q.s, height: q.s, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,236,180,1) 0%, rgba(255,190,90,0.5) 45%, rgba(255,170,60,0) 72%)', opacity: clamp(Math.min(k, 1 - k) * 5) * (0.45 + 0.55 * Math.abs(Math.sin(T * 1.1 + q.ph))) }} />; })}</AbsoluteFill>;
};

// ── the question and its answer ──────────────────────────────────────────────────────────────────────────────────────
const Num: React.FC<{ n: number; p: number; s?: number; ink?: boolean }> = ({ n, p, s = 96, ink }) => (
  <div style={{ flex: 'none', width: s, height: s, borderRadius: '50%', border: `4px solid ${ink ? C.maroon : C.gold}`, color: ink ? C.maroon : C.goldHi, boxSizing: 'border-box', fontFamily: FONT.ui, fontWeight: 800, fontSize: s * 0.58, lineHeight: `${s * 1.02}px`, textAlign: 'center', transform: `scale(${backOut(p)})` }}>{n}</div>
);
/** The answer opens from the left like a drawer, with one warm pulse: the same gesture as on the board. */
const Answer: React.FC<{ p: number; k: AnswerState; s?: number; pad?: string; font?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ p, k, s = 96, pad, font = FONT.head, style, children }) => {
  if (p <= 0) return null;
  const e = easeOut(p), pulse = p < 1 ? Math.sin(p * Math.PI) : 0, a = ASTATE[k];
  return <div style={{ display: 'inline-flex', alignItems: 'center', gap: s * 0.36, padding: pad ?? `${s * 0.1}px ${s * 0.6}px ${s * 0.12}px ${s * 0.34}px`, borderRadius: 20, background: `linear-gradient(100deg, ${a.c}, ${a.c}E0)`, border: '3px solid rgba(255,255,255,0.85)', clipPath: p < 1 ? `inset(-120px ${(1 - e) * 112 - 12}% -120px -120px)` : undefined,
    boxShadow: `0 16px 40px rgba(0,0,0,0.42), 0 0 ${80 * pulse}px rgba(255,217,138,${0.9 * pulse})`, ...style }}>
    <div style={{ flex: 'none', transform: `scale(${backOut(clamp(p * 1.6 - 0.5))})`, marginTop: s * 0.02 }}><Icon k={a.icon} s={s * 0.86} c="#fff" w={6} /></div>
    <div style={{ fontFamily: font, fontWeight: font === FONT.head ? 400 : 700, fontSize: s, lineHeight: font === FONT.head ? 1.3 : 1.5, color: '#fff', opacity: clamp(p * 2 - 0.5) }}>{children}</div>
  </div>;
};

// ── p69 the first question again ─────────────────────────────────────────────────────────────────────────────────────
const STATES = [{ k: 'purana' as const, s: 'found' as const }, { k: 'books' as const, s: 'found' as const }, { k: 'budget' as const, s: 'none' as const }];
const NAMES = ['పురాణం', 'దేవస్థానం పుస్తకాలు', 'బడ్జెట్'];
const firstQ: Scene = ({ t, d, T, on }) => {
  const q = smooth(on('ask', 0.7, -0.15)), sp = smooth(on('ask2', 0.8, 0.1));
  return <>
    <Ground t={T} tone="teak" lx={0.5} ly={0.45} />
    {/* the three places, each closed: a warm light runs along the row; then the three rows become four empty ones behind the question */}
    <div style={{ ...full, opacity: 1 - 0.8 * q, filter: `blur(${5 * q}px)`, transform: `scale(${1 + 0.05 * (t / d) - 0.05 * q})` }}>
      {STATES.map((r, i) => { const a = clamp((t + 0.1 - i * 0.22) / 0.55), run = clamp((t - 0.35 - i * 0.28) / 0.8); return (
        <div key={i} style={{ position: 'absolute', left: 210, top: 210 + i * 226 - sp * 40 * (1 - i), width: 1500, height: 190 - 30 * sp, borderRadius: 24, overflow: 'hidden', background: 'linear-gradient(180deg, rgba(64,40,21,0.96), rgba(30,18,9,0.97))', border: `2px solid ${LINE}`, boxShadow: '0 24px 60px rgba(0,0,0,0.5)', opacity: clamp(a * 1.6), transform: `translateY(${(1 - easeOut(a)) * 50}px)` }}>
          <div style={{ position: 'absolute', left: `${run * 125 - 25}%`, top: 0, bottom: 0, width: '25%', background: 'linear-gradient(90deg, rgba(255,217,138,0), rgba(255,217,138,0.55), rgba(255,217,138,0))', opacity: run < 1 ? 1 : 0 }} />
          <div style={{ position: 'absolute', left: 26, top: 4 }}><PlaceArt k={r.k} w={300} sway={3 * Math.sin(T * 0.6 + i)} /></div>
          <Hd s={76} style={{ position: 'absolute', left: 390, top: 44, whiteSpace: 'nowrap' }}>{NAMES[i]}</Hd>
          <div style={{ position: 'absolute', right: 40, top: 40, width: 108, height: 108, borderRadius: '50%', background: PSTATE[r.s].c, border: '3px solid rgba(255,255,255,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${backOut(clamp(run * 2 - 1))})` }}><Icon k={PSTATE[r.s].icon} s={62} c="#fff" w={6} /></div>
        </div>); })}
      {sp > 0 && <div style={{ position: 'absolute', left: 210, top: 852, width: 1500, height: 160, borderRadius: 24, border: `2px dashed ${LINE}`, opacity: sp }} />}
    </div>
    <AbsoluteFill style={{ opacity: q, background: 'radial-gradient(1100px 520px at 50% 48%, rgba(20,10,4,0.8), rgba(20,10,4,0) 100%)' }} />
    <Box x={0} y={290} w={W} style={{ textAlign: 'center', transform: `scale(${1 + 0.018 * Math.max(0, t - 1.9)})` }}>
      <Rv p={on('ask', 0.4)} dy={30}><Hd s={172} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>కుబేరుడి అప్పు</Hd></Rv>
      <Rv p={on('ask2', 0.4, -0.05)} dy={30}><Hd s={172} c={C.goldHi} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>ఎక్కడ రాసి ఉంది?</Hd></Rv>
    </Box>
  </>;
};

// ── p70 answer 1: it is in the Purana ────────────────────────────────────────────────────────────────────────────────
/** One long palm leaf with two cord holes and worn, unreadable strokes above and below the words that are set on it. */
const Leaf: React.FC<{ w: number; h: number; seed?: number; lit?: number; dull?: number; children?: React.ReactNode }> = ({ w, h, seed = 1, lit = -1, dull = 0, children }) => {
  const marks = React.useMemo(() => { const r = seeded(seed); return [h * 0.17, h * 0.86].map((y) => { let s = ''; for (let x = 60; x < w - 90;) { const q = 10 + r() * 12; s += `M${x} ${y} q${q / 2} ${-9 - r() * 8} ${q} 0 q${-q * 0.3} ${7 + r() * 5} ${-q * 0.6} ${3} `; x += q + 7 + (r() > 0.85 ? 18 : 0); } return s; }); }, [w, h, seed]);
  const id = `s10l${seed}`, d = `M10 ${h * 0.14} Q${w / 2} ${-h * 0.03} ${w - 10} ${h * 0.12} Q${w + 4} ${h / 2} ${w - 12} ${h * 0.9} Q${w / 2} ${h * 1.04} 12 ${h * 0.88} Q-4 ${h / 2} 10 ${h * 0.14} Z`;
  return <div style={{ position: 'relative', width: w, height: h, filter: `saturate(${1 - 0.45 * dull}) brightness(${1 - 0.18 * dull})` }}>
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', filter: 'drop-shadow(0 22px 26px rgba(0,0,0,0.55))' }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F4DFA9" /><stop offset="0.5" stopColor="#E6C681" /><stop offset="1" stopColor="#C99A4E" /></linearGradient><clipPath id={`${id}c`}><path d={d} /></clipPath>
        <linearGradient id={`${id}g`}><stop offset="0" stopColor="#fff6d6" stopOpacity="0" /><stop offset="0.5" stopColor="#fff6d6" stopOpacity="0.85" /><stop offset="1" stopColor="#fff6d6" stopOpacity="0" /></linearGradient></defs>
      <path d={d} fill={`url(#${id})`} stroke="#8A6126" strokeWidth={3} />
      <g clipPath={`url(#${id}c)`}>
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M0 ${h * (0.1 + i * 0.1)} Q${w / 2} ${h * (0.06 + i * 0.105)} ${w} ${h * (0.1 + i * 0.1)}`} stroke="#8A6126" strokeWidth={1.4} opacity={0.22} fill="none" />)}
        {marks.map((m, i) => <path key={i} d={m} stroke={INK} strokeWidth={2.6} opacity={0.42} fill="none" strokeLinecap="round" />)}
        {lit > -0.3 && lit < 1.3 && <rect x={(lit - 0.12) * w} y={0} width={w * 0.24} height={h} fill={`url(#${id}g)`} />}
      </g>
      {[0.022, 0.978].map((k) => <circle key={k} cx={w * k} cy={h / 2} r={8} fill="#2a160a" />)}
    </svg>
    <div style={{ ...full, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
  </div>;
};
const Ans1View: React.FC<React.ComponentProps<Scene> & { /** 1 = the cards stand, 0 = gone (only the second beat uses it) */ o?: number }> = ({ t, d, T, on, o }) => {
  const lf = easeOut(on('sfx_paper', 0.9)), v = on('var', 0.7), up = smooth(v), nf = on('nf', 0.5);
  const lens = clamp(on('var', 1.9, 0.25));
  return <>
    <Ground t={T} tone="maroon" lx={0.25 + 0.3 * (t / d)} ly={0.35} />
    <div style={{ ...full, transform: `scale(${1 + 0.02 * (t / d)})`, transformOrigin: '50% 55%', opacity: o }}>
      <div style={{ position: 'absolute', left: 110, top: lerp(400, 150, lf), display: 'flex', alignItems: 'center', gap: 34 }}>
        <Num n={1} p={clamp((t - 0.05) / 0.5)} s={110} />
        <Rv p={clamp((t - 0.05) / 0.45)} dx={-40} dy={0}><Hd s={120} style={{ whiteSpace: 'nowrap', textShadow: shadow }}>పురాణంలో ఉందా?</Hd></Rv>
        <div style={{ marginLeft: 36, transform: `scale(${1 + 0.05 * Math.sin(Math.PI * clamp(on('yes', 0.7)))})` }}><Answer p={on('yes', 0.7)} k="yes" s={118}>ఉంది</Answer></div>
      </div>
      {lf > 0 && <div style={{ position: 'absolute', left: 110, top: lerp(430, 344, up) + 4 * Math.sin(T * 0.8), clipPath: `inset(-60px ${(1 - lf) * 100}% -80px -40px)`, transform: `translateX(${(1 - lf) * -140}px) rotate(${-0.8 + 0.5 * (t / d)}deg)` }}>
        <Leaf w={1690} h={250} seed={3} lit={lerp(-0.2, 1.3, clamp((t - 3.4) / 2.6))}>
          <div style={{ textAlign: 'center', marginTop: 12 }}><Bd s={80} w={900} c={INK} style={{ whiteSpace: 'nowrap', lineHeight: 1.4 }}>భవిష్యోత్తర పురాణ భాగం<span style={{ opacity: on('ch', 0.5) }}> · <span style={{ color: C.maroon }}>అధ్యాయం 11</span></span></Bd></div>
        </Leaf></div>}
      {on('deed') > 0 && <Box x={1310} y={lerp(700, 598, up)} style={{ transform: 'rotate(-1.2deg)' }}><Chip p={on('deed', 0.5)} s={50} c={C.goldHi}>అప్పు పత్రం ఇక్కడే</Chip></Box>}
      {on('deed') > 0 && <Box x={150} y={lerp(704, 604, up)}><Tag k="rec" p={on('deed', 0.4, 0.2)} s={46} /></Box>}
      {v > 0 && [0, 1].map((i) => { const q = easeOut(on('var', 0.7, i * 0.55)); return q <= 0 ? null : <div key={i} style={{ position: 'absolute', left: 130 + i * 850, top: 716, opacity: q, transform: `translateY(${(1 - q) * 70 + 3 * Math.sin(T + i * 2)}px) rotate(${i ? 0.7 : -0.6}deg)` }}>
        <Leaf w={800} h={124} seed={11 + i} dull={0.8}><Bd s={54} w={700} c={INK} style={{ marginTop: 6 }}>{i ? 'స్కాంద భాగం' : 'వరాహ భాగం'}</Bd></Leaf></div>; })}
      {lens > 0 && lens < 1 && <svg width={190} height={190} viewBox="0 0 150 150" style={{ position: 'absolute', left: lerp(150, 1570, smooth(lens)), top: 694 + 16 * Math.sin(t * 3), opacity: clamp(Math.min(lens * 6, (1 - lens) * 6)), filter: 'drop-shadow(0 10px 12px rgba(0,0,0,0.5))' }}><circle cx={60} cy={60} r={44} fill="rgba(255,248,220,0.25)" stroke={C.goldHi} strokeWidth={8} /><path d="M93 93 L134 134" stroke="#5B3513" strokeWidth={15} strokeLinecap="round" /></svg>}
      {nf > 0 && <Box x={0} y={856} w={W} style={{ textAlign: 'center' }}><Chip p={nf} s={46}>వరాహ, స్కాంద భాగాల్లో మాకు కనిపించలేదు</Chip></Box>}
    </div>
  </>;
};

/** One picture in two beats, only so that the source strip names the right books: first the Bhavishyottara portion, then the two others. */
const A1 = 6.59, A1D = 9.47;       // where the second beat begins inside the picture, and the length of both together
const ans1: Scene = (sp) => <Ans1View {...sp} d={A1D} />;
const ans1b: Scene = (sp) => <Ans1View {...sp} t={sp.t + A1} d={A1D} o={leave(sp.t, sp.d)} on={(k, dur = 0.45, delay = 0) => (k === 'var' || k === 'nf' ? sp.on(k, dur, delay) : 1)} />;

// ── p71 answer 2: those words are not in that paper ──────────────────────────────────────────────────────────────────
const ans2: Scene = ({ t, d, T, on }) => {
  const no = on('sfx_stamp', 0.7), z = smooth(on('sfx_stamp', 1.3, -0.5)), bk = on('other', 0.7), o = leave(t, d);
  return <>
    <Ground t={T} tone="desk" lx={0.72} ly={0.42} />
    <AbsoluteFill style={{ opacity: o < 1 ? o : undefined }}>
    <div style={{ ...full, transform: `translate(${-4 * Math.sin(T * 0.4)}px, ${3 * Math.sin(T * 0.6)}px) scale(${lerp(0.98 + 0.01 * (t / d), 1.02 + 0.008 * (t / d), z)})`, transformOrigin: '1850px 930px' }}>
      <LoanPaper w={1000} x={850} y={134} p={clamp((t + 0.1) / 0.6)} extra={1} mp={[clamp((t - 0.2) / 0.5), on('hundi', 0.6, 0.1), on('kali', 0.6)]} np={[on('sfx_stamp', 0.35, 0.1), on('sfx_stamp', 0.35, 0.3), on('sfx_stamp', 0.35, 0.5)]} />
      {/* the two words he is asking about: a ring of lamp light on each line */}
      {(['hundi', 'kali'] as const).map((k, i) => { const p = on(k, 0.8, 0.15); return p <= 0 ? null : <div key={k} style={{ position: 'absolute', left: 878, top: 134 + 122 + 63 * 6 + 20 + (i + 1) * 84 + 5, width: 944 * easeOut(p), height: 76, borderRadius: 12, background: 'rgba(226,166,28,0.30)', mixBlendMode: 'multiply' }} />; })}
    </div>
    <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(24,12,5,0.96) 0%, rgba(24,12,5,0.9) 32%, rgba(24,12,5,0) 38%)', opacity: 0.5 + 0.5 * z }} />
    <Box x={84} y={140} w={620}><Num n={2} p={clamp((t - 0.05) / 0.5)} s={104} />
      <Rv p={clamp((t - 0.1) / 0.45)} dx={-40} dy={0}><Hd s={72} style={{ marginTop: 14, textShadow: shadow, whiteSpace: 'nowrap', lineHeight: 1.3 }}>హుండీ, కలియుగాంతం<br />ఆ పత్రంలో ఉన్నాయా?</Hd></Rv></Box>
    <Box x={84} y={474}><Answer p={no} k="no" s={104}>లేవు</Answer></Box>
    {bk > 0 && <>{[3, 2].map((b, i) => { const q = easeOut(on('other', 0.7, i * 0.25)); return <div key={b} style={{ position: 'absolute', left: 84 + i * 200, top: 652 + (1 - q) * 200, opacity: q, transform: `rotate(${(i ? 2.5 : -2) + Math.sin(T * 0.7 + i)}deg)` }}><Volume b={{ ...BOOKS[b], kind: b === 2 ? 'రచన' : BOOKS[b].kind }} w={170} c={CLOTH[b]} /></div>; })}
      <Box x={488} y={666} w={400}><Rv p={on('other', 0.5, 0.3)}><Bd s={50} w={700} c={C.goldHi} style={{ textShadow: shadow, lineHeight: 1.6, whiteSpace: 'nowrap' }}>ఆ మాటలు<br />వేరే రచనల్లో</Bd></Rv></Box></>}
    {on('some') > 0 && <Box x={84} y={892}><Chip p={on('some', 0.5)} s={44}>కొన్ని <span style={{ color: C.goldHi }}>దేవస్థానం ముద్రించినవే</span></Chip></Box>}
    </AbsoluteFill>
  </>;
};

// ── p72 answer 3: not under that name ────────────────────────────────────────────────────────────────────────────────
const HEADS = ['హుండీ, ఇతర మూలధన రాబడులు', 'బ్యాంకు డిపాజిట్ల మీద వడ్డీ', 'ప్రసాదాలు', 'దర్శనం టికెట్లు', 'సిబ్బందికి చెల్లింపులు', 'సామగ్రి'];
const ans3: Scene = ({ t, d, T, on }) => {
  const sc = clamp(on('scan', 2.6)), out = smooth(on('sfx_paper_2', 0.7, -0.15)), nm = on('name', 0.8), seen = on('unseen', 0.5);
  const book = (i: number, k: string, year: string, a: string, b: string) => { const q = easeOut(on(k, 0.7)); return q <= 0 ? null : (
    <div key={k} style={{ position: 'absolute', left: 1050 + i * 408, top: 190 + (1 - q) * 160, opacity: q, transform: `rotate(${(i ? 1.4 : -1.6) + 0.5 * Math.sin(T * 0.7 + i)}deg)` }}>
      <Volume b={{ year, lang: a, kind: b }} w={352} c={i ? '#2C3F5E' : '#5B3A1E'} />
      {/* tied shut: a cord with a knot, because we have not opened it */}
      <svg width={372} height={470} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}><path d="M-3 372 H362 M176 -3 V76 M176 312 V464" stroke="#d8a43c" strokeWidth={9} strokeDasharray="7 3" /><circle cx={176} cy={372} r={18} fill="#d8a43c" /><path d="M176 372 q-52 -40 -58 6 q10 26 58 -6 q52 -40 58 6 q-10 26 -58 -6 M172 382 l-22 52 M182 382 l26 46" stroke="#d8a43c" strokeWidth={8} fill="none" strokeLinecap="round" /></svg>
    </div>); };
  return <>
    <div style={{ ...full, background: 'linear-gradient(165deg,#F7ECD2 0%,#EDDCB6 60%,#D9C08C 100%)' }} />
    <div style={{ ...full, background: `radial-gradient(1200px 900px at ${62 + 8 * Math.sin(T * 0.3)}% 30%, rgba(255,255,245,0.8), rgba(255,255,245,0))` }} />
    <div style={{ ...full, background: 'radial-gradient(ellipse at 50% 46%, rgba(110,70,20,0) 50%, rgba(110,70,20,0.45) 100%)' }} />
    {/* the published heads: a soft bar of light reads down the page, line by line */}
    <div style={{ position: 'absolute', left: 1000, top: 140, width: 850, height: 780, opacity: 1 - out, transform: `translate(${out * 260}px, ${out * 60}px) rotate(${lerp(1.4, 0.4, t / d) + 6 * out}deg) scale(${0.97 + 0.03 * (t / 6)})`, background: 'linear-gradient(180deg,#FFFDF6,#F4EAD2)', borderRadius: 8, boxShadow: '0 34px 70px rgba(80,45,5,0.45)', border: '1px solid rgba(90,60,20,0.4)' }}>
      <div style={{ position: 'absolute', left: 70, top: 0, bottom: 0, width: 3, background: 'rgba(179,38,30,0.45)' }} />
      <Hd s={58} c={C.maroon} style={{ position: 'absolute', left: 98, top: 24, whiteSpace: 'nowrap' }}>బడ్జెట్ పద్దులు · 2026-27</Hd>
      {HEADS.map((h, i) => { const y = 136 + i * 104, near = clamp(1 - Math.abs(sc * 6.4 - 0.2 - i) * 1.1) * (sc > 0 && sc < 1 ? 1 : 0); return <div key={h} style={{ position: 'absolute', left: 0, right: 0, top: y, height: 104, borderTop: '2px solid rgba(60,80,120,0.25)', background: `rgba(255,208,96,${0.5 * near})` }}>
        <Ui s={46} w={700} c={C.ink} style={{ position: 'absolute', left: 98, top: 26, whiteSpace: 'nowrap', opacity: clamp((t - 0.2 - i * 0.1) * 3) }}>{h}</Ui></div>; })}
      {sc > 0 && sc < 1 && <svg width={170} height={170} viewBox="0 0 150 150" style={{ position: 'absolute', right: 26, top: 100 + sc * 6 * 100, filter: 'drop-shadow(0 10px 12px rgba(80,45,5,0.5))' }}><circle cx={60} cy={60} r={44} fill="rgba(255,240,190,0.35)" stroke="#B9831F" strokeWidth={9} /><path d="M93 93 L134 134" stroke="#5B3513" strokeWidth={15} strokeLinecap="round" /></svg>}
    </div>
    {book(0, 'sfx_paper_2', 'బడ్జెట్', 'పూర్తి', 'పుస్తకం')}{book(1, 'audit', 'ఆడిట్', 'అయిన', 'లెక్కలు')}
    {seen > 0 && <Box x={1050} y={752} w={770} style={{ textAlign: 'center' }}><div style={{ display: 'inline-block', opacity: clamp(seen * 2), transform: `translateY(${(1 - easeOut(seen)) * 26}px)`, background: C.unk, border: '3px solid rgba(255,255,255,0.9)', borderRadius: 20, padding: '14px 46px 2px', boxShadow: '0 16px 40px rgba(80,45,5,0.45)' }}><Hd s={64} c="#fff" style={{ whiteSpace: 'nowrap' }}>మేము చూడలేదు</Hd></div></Box>}
    <Box x={84} y={150} w={880}><Num n={3} p={clamp((t - 0.05) / 0.5)} s={104} ink />
      <Rv p={clamp((t - 0.1) / 0.45)} dx={-40} dy={0}><Bd s={82} w={900} c={C.ink} style={{ marginTop: 10, lineHeight: 1.55, whiteSpace: 'nowrap' }}>దేవస్థానం<br />లెక్కల్లో ఉందా?</Bd></Rv></Box>
    <Box x={84} y={560}><Answer p={nm} k="name" s={58} font={FONT.body} pad="8px 40px 10px 26px">ప్రచురితమైన పద్దుల్లో<br />ఆ పేరుతో లేదు</Answer></Box>
    <Box x={84} y={822}><Tag k="unk" p={on('name', 0.4, 0.8)} s={46} /></Box>
  </>;
};
/** The same name IS in the temple's devotional books, web site and notices: three lamps of text warm up beside the temple. */
const devBooks: Scene = ({ t, d, T, on }) => {
  const c = camAt([0.5, 0.62, 1.2], [0.5, 0.4, 1.14], smooth((t + 0.3) / (d + 0.6)));
  const row = (i: number, k: string, a: string, icon: 'book' | 'news' | 'doc') => { const p = on(k, 0.55); return <div key={k} style={{ height: 150, display: 'flex', alignItems: 'center', gap: 28, opacity: clamp(p * 1.7), transform: `translateX(${(1 - easeOut(p)) * 60}px)` }}>
    <div style={{ width: 96, height: 96, borderRadius: '50%', flex: 'none', background: 'radial-gradient(circle, #ffe6a6, #e39c2c)', boxShadow: `0 0 ${46 + 14 * Math.sin(T * 2 + i)}px rgba(255,196,90,0.85)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon k={icon} s={56} c={INK} w={5.5} /></div>
    <Hd s={66} style={{ whiteSpace: 'nowrap', textShadow: shadow, marginTop: 8 }}>{a}: <span style={{ color: C.goldHi }}>ఉంది</span></Hd></div>; };
  return <>
    <Art id="02_temple_front" from={c} scrim="R" scrimK={0.72} />
    <Flames c={c} at={[[0.28, 0.72]]} r={0.12} k={0.6} T={T} /><Flames c={c} at={[[0.02, 0.88], [0.055, 0.88], [0.125, 0.79], [0.22, 0.79], [0.4, 0.79]]} r={0.022} T={T} />
    <Motes T={T} n={18} o={0.55} />
    <Box x={1120} y={250}>{row(0, 'books', 'భక్తి గ్రంథాల్లో', 'book')}{row(1, 'web', 'వెబ్ సైటులో', 'news')}{row(2, 'press', 'ప్రకటనల్లో', 'doc')}</Box>
  </>;
};

// ── p73 answer 4, and the four together ──────────────────────────────────────────────────────────────────────────────
/** the board's question in the text face, which draws the deep joined letters (ల్లో) whole */
const Q = (a: string) => (<span style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 41, lineHeight: 1.55 }}>{a}</span>) as unknown as string;
const ROWS: AnswerRow[] = [
  { q: Q('పురాణంలో ఉందా?'), a: 'ఉంది', s: 'yes' }, { q: Q('హుండీ, కలియుగాంతం ఆ పత్రంలో ఉన్నాయా?'), a: 'లేవు', s: 'no' },
  { q: Q('దేవస్థానం లెక్కల్లో ఉందా?'), a: 'ప్రచురితమైన పద్దుల్లో ఆ పేరుతో లేదు', s: 'name' }, { q: Q('ఆ పత్రం ఎక్కడైనా భద్రంగా ఉందా?'), a: 'మాకు తెలియదు', s: 'unk' },
];
const boardAt = (k: number): React.CSSProperties => ({ ...full, transform: `translateY(-62px) scale(${0.925 + 0.012 * k})` });
const q4: Scene = ({ t, d, T }) => <>
  <Ground t={T} tone="teak" lx={0.5} ly={0.7} />
  <div style={{ ...boardAt(t / d) }}><AnswersBoard p={clamp(0.3 + t / 0.5)} focus={3} rows={ROWS.map((r, i) => ({ ...r, p: i < 3 ? 1 : clamp((t - 0.3) / 0.5), ap: i < 3 ? clamp((t - 0.05 - i * 0.12) / 0.45) : 0 }))} />
    {/* the place of the fourth answer waits */}
    <div style={{ position: 'absolute', right: 126, top: 135 + 112 + 3 * 172 + 20, width: 808, height: 132, borderRadius: 16, border: `3px dashed rgba(255,217,138,${0.45 + 0.3 * Math.sin(T * 3.2)})`, boxSizing: 'border-box', opacity: clamp((t - 0.6) / 0.4) }} /></div>
</>;
/** Out of focus on purpose: we have not seen the leaf, so the picture never sharpens. Only light slides over it. */
const unknown: Scene = ({ t, d, T, on }) => {
  const u = t / d;
  return <>
    <div style={{ position: 'absolute', inset: 0, filter: 'blur(13px)', transform: 'scale(1.07)' }}><Stage3D q={0.5} shadows {...DESK_STAGE} vignette={0} cam={handheld(camPath([{ t: -1.5, pos: [-0.16, 0.36, 0.5], look: [0.06, 0, 0.06], fov: 34 }, { t: d + 1, pos: [0.3, 0.24, 0.42], look: [0.18, 0, 0.09], fov: 34 }], t), T, 0.3)}>
      <DeskTop t={T} things={false} day={0} lamp={0.7} shadow="lamp" lampAt={[0.46, 0, -0.12]} />
      <PalmLeafDeed position={[0.18, 0.002, 0.08]} rotation={[0, -0.12, 0]} />
      <pointLight position={[lerp(-0.12, 0.42, u), 0.09, 0.14]} color="#ffd89a" intensity={0.09} distance={0.55} decay={1.7} />
    </Stage3D></div>
    <AbsoluteFill style={{ background: 'radial-gradient(1100px 620px at 50% 46%, rgba(14,8,4,0.62), rgba(14,8,4,0.12) 100%)' }} />
    <Box x={0} y={236} w={W} style={{ textAlign: 'center', opacity: leave(t, d) }}><Rv p={clamp((t - 0.15) / 0.45)}><Hd s={196} style={{ textShadow: shadow, transform: `scale(${1 + 0.03 * u})` }}>మాకు తెలియదు.</Hd></Rv></Box>
    <Box x={0} y={590} w={W} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34, opacity: leave(t, d) }}>
      <Chip p={on('photo', 0.5)} s={62} hold><span style={{ color: C.goldHi }}>ఫోటో:</span> మాకు దొరకలేదు</Chip>
      <Chip p={on('list', 0.5)} s={62} hold><span style={{ color: C.goldHi }}>జాబితాల్లో:</span> మాకు కనిపించలేదు</Chip></Box>
  </>;
};
const four: Scene = ({ t, d, T, on }) => <>
  <Ground t={T} tone="teak" lx={0.5} ly={0.4} />
  <div style={{ ...boardAt(1 + t / d), opacity: clamp((d - 0.06 - t) / 0.22) }}><AnswersBoard p={1} rows={ROWS.map((r, i) => ({ ...r, ap: i < 3 ? 1 : clamp((t - 0.1) / 0.6) }))} /></div>
  <Box x={0} y={872} w={W} style={{ textAlign: 'center', opacity: clamp((d - 0.06 - t) / 0.22) }}><Chip p={on('foot', 0.4)} s={42}>శ్లోకాల కాలం: <span style={{ color: C.goldHi }}>తెలియదు</span></Chip></Box>
</>;

// ── p74 Kubera's words, the 2015 book's words ────────────────────────────────────────────────────────────────────────
const yours: Scene = ({ t, d, T, on }) => {
  const u = smooth((t + 0.4) / (d + 0.9)), c = camAt([0.535, 0.4, 1.1], [0.566, 0.37, 1.32], u);   // fy * z stays under 0.5: the top of the painting is the top of the frame, so His crown is whole from the first frame
  return <>
    <Art id="22_srinivasa" from={c} vig={0.24} />
    <div style={{ ...full, ...offHim(c) }}><Halo c={c} x={0.705} y={0.2} r={0.2} k={0.5 + 0.6 * u} T={T} /></div><Flames c={c} at={LORD_LAMPS} T={T} />
    <div style={{ ...full, ...offHim(c), mixBlendMode: 'soft-light', background: 'linear-gradient(100deg, rgba(255,170,60,0.75), rgba(255,206,110,0.35))', opacity: 0.35 + 0.5 * u }} />
    <Petals T={T} n={13} seed={19} clear={[0.4, 0.98]} />
    <Box x={92} y={300} w={680}>
      <Rv p={on('said', 0.5)}><Ui s={52} w={800} c={C.maroon} style={{ textShadow: GLOW }}>కుబేరుడి మాట</Ui></Rv>
      <Rv p={on('all', 0.5)}><Hd s={112} c={C.maroonDeep} style={{ textShadow: GLOW, whiteSpace: 'nowrap', marginTop: 10 }}>“ఈ ధనమంతా</Hd></Rv>
      <Rv p={on('his', 0.5)}><Hd s={112} c={C.maroonDeep} style={{ textShadow: GLOW, whiteSpace: 'nowrap' }}>నీదే స్వామీ”</Hd></Rv>
      <div style={{ marginTop: 50 }}><Tag k="rec" p={on('his', 0.4, 0.5)} s={44} /></div>
    </Box>
  </>;
};
/** Four simple line drawings: the hill path, a healing pot of herbs, a book under a lamp, a leaf with food. */
const Draw: React.FC<{ k: number; p: number }> = ({ k, p }) => {
  const L = { fill: 'none', stroke: INK, strokeWidth: 6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - clamp(p * 1.2) };
  return <svg width={200} height={200} viewBox="0 0 200 200">
    {k === 0 && <><path {...L} d="M8 168 L70 62 L104 116 L138 46 L192 168 Z" /><path {...L} d="M60 168 Q104 150 84 132 Q70 118 100 116" stroke={C.hill} /><path {...L} d="M126 46 h24 M130 46 v-14 h16 v14 M138 32 v-14" stroke={C.red} />{[30, 48, 66].map((x) => <g key={x} opacity={clamp(p * 3 - 2)}><circle cx={x} cy={148} r={6} fill={C.maroon} /><path d={`M${x} 156 v16`} stroke={C.maroon} strokeWidth={8} strokeLinecap="round" /></g>)}</>}
    {k === 1 && <><path {...L} d="M44 96 H156 Q160 160 122 170 H78 Q40 160 44 96 Z" /><path {...L} d="M112 92 L160 36" strokeWidth={13} stroke={C.maroon} /><path {...L} d="M70 92 Q40 60 62 32 Q92 50 82 92 M92 90 Q92 58 116 50 Q122 74 104 92" stroke={C.hill} /><path {...L} d="M100 114 v36 M82 132 h36" stroke={C.red} strokeWidth={9} /></>}
    {k === 2 && <><path {...L} d="M100 74 Q62 48 20 62 V150 Q62 138 100 162 Q138 138 180 150 V62 Q138 48 100 74 Z M100 74 V162" /><path {...L} d="M38 84 Q62 78 84 92 M38 106 Q62 100 84 114 M116 92 Q138 78 162 84 M116 114 Q138 100 162 106" stroke={C.maroon} strokeWidth={5} /><path {...L} d="M100 52 Q86 34 100 14 Q114 34 100 52" stroke={C.red} /></>}
    {k === 3 && <><path {...L} d="M10 128 Q60 74 188 92 Q172 160 74 170 Q24 164 10 128 Z" stroke={C.hill} /><path {...L} d="M20 130 Q96 116 182 98" stroke={C.hill} strokeWidth={4} /><path {...L} d="M66 118 Q84 74 118 82 Q138 90 140 112" /><path {...L} d="M84 62 q-10 -14 0 -26 q10 -12 0 -24 M112 58 q-10 -14 0 -26 q10 -12 0 -24" stroke={C.maroon} strokeWidth={5} /><circle cx={56} cy={146} r={9} fill={C.red} opacity={p} /><circle cx={150} cy={122} r={9} fill={C.turm} opacity={p} /></>}
  </svg>;
};
/** A brass lamp on a stem; it is unlit until its word is spoken. */
const BrassLamp: React.FC<{ p: number; T: number; i: number }> = ({ p, T, i }) => {
  const f = flicker(T, 0.16, i * 3), on = backOut(p);
  return <svg width={260} height={330} viewBox="-130 -110 260 330" style={{ overflow: 'visible' }}>
    <defs><linearGradient id="s10br" x1="0" x2="1"><stop offset="0" stopColor="#7a4d10" /><stop offset="0.32" stopColor="#ffe29a" /><stop offset="0.6" stopColor="#c98a24" /><stop offset="1" stopColor="#5c380a" /></linearGradient><radialGradient id="s10fl" cx="0.5" cy="0.72" r="0.7"><stop offset="0" stopColor="#fffbe0" /><stop offset="0.45" stopColor="#ffd05a" /><stop offset="1" stopColor="#ff8a1e" /></radialGradient></defs>
    <ellipse cx={0} cy={212} rx={104} ry={14} fill="rgba(0,0,0,0.5)" />
    <path d="M-14 40 Q-26 66 -12 84 Q-30 100 -12 118 Q-22 150 -14 172 H14 Q22 150 12 118 Q30 100 12 84 Q26 66 14 40 Z M-78 206 Q-70 180 -20 172 H20 Q70 180 78 206 Q0 222 -78 206 Z" fill="url(#s10br)" stroke="#4a2c08" strokeWidth={2} />
    <path d="M-92 4 Q-86 46 0 48 Q86 46 92 4 Q0 22 -92 4 Z" fill="url(#s10br)" stroke="#4a2c08" strokeWidth={2} /><ellipse cx={0} cy={5} rx={92} ry={13} fill="#6d430c" stroke="#f3cd7a" strokeWidth={3} />
    <path d="M0 8 V-10" stroke="#2a1608" strokeWidth={7} strokeLinecap="round" />
    {p > 0 && <g transform={`translate(${2 * Math.sin(T * 5 + i)} -8) scale(${on * (0.96 + 0.05 * Math.sin(T * 9 + i))} ${on * f})`}><path d="M0 -84 C 22 -46 26 -20 0 0 C -26 -20 -22 -46 0 -84 Z" fill="url(#s10fl)" /></g>}
  </svg>;
};
const FOUR = [['l1', 'యాత్రికుల\nక్షేమం'], ['l2', 'ఆరోగ్యం'], ['l3', 'విద్య'], ['l4', 'అన్నం']] as const;
const lamps: Scene = ({ t, d, T, on }) => {
  const g = smooth(on('gift', 1.3, -0.1)), lit = FOUR.map(([k]) => on(k, 0.55)), sum = lit.reduce((a, b) => a + b, 0) / 4;
  const bx = lerp(300, 84, g), bw = lerp(430, 286, g), by = lerp(236, 474, g);
  return <>
    <Ground t={T} tone="maroon" lx={0.6} ly={0.75} />
    <AbsoluteFill style={{ background: `radial-gradient(1300px 700px at 62% 70%, rgba(255,186,84,${0.1 + 0.34 * sum}), rgba(255,170,60,0) 100%)` }} />
    <div style={{ ...full, transform: `scale(${1 + 0.025 * (t / d)})` }}>
      {/* the shelf on which the book and the lamps stand */}
      <div style={{ position: 'absolute', left: -60, right: -60, top: 850, height: 34, opacity: g, background: 'linear-gradient(180deg,#9a6a34,#4a2c12)', boxShadow: '0 -2px 0 rgba(255,224,160,0.35), 0 30px 60px rgba(0,0,0,0.6)' }} />
      <div style={{ position: 'absolute', left: bx - 160, top: by - 130, width: bw + 320, height: bw * 1.32 + 260, background: 'radial-gradient(closest-side, rgba(255,205,110,0.42), rgba(255,190,90,0))', opacity: clamp(t) * (0.8 + 0.2 * Math.sin(T * 1.4)) }} />
      <div style={{ position: 'absolute', left: bx, top: by + (1 - easeOut(t / 0.7)) * 60, opacity: clamp(t / 0.4), transform: `rotate(${lerp(-2.2, 0, g) + 0.4 * Math.sin(T * 0.8)}deg)` }}><Volume b={BOOKS[2]} w={bw} c={CLOTH[2]} /></div>
      {g < 1 && <Box x={840} y={270} w={1000} style={{ opacity: 1 - clamp(g * 2.2), transform: `translateX(${g * 90}px)` }}>
        <Rv p={clamp((t - 0.3) / 0.5)}><Ui s={62} w={800} c={C.goldHi}>2015 నాటి దేవస్థానం పుస్తకం</Ui></Rv>
        <Rv p={on('word', 0.5)}><Hd s={128} style={{ textShadow: shadow, lineHeight: 1.3, marginTop: 24 }}>స్వామి ఇంకో<br />మాట అంటారు</Hd></Rv></Box>}
      {g > 0 && <>
        <Box x={84} y={150} w={1740} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><Rv p={on('gift', 0.6, 0.35)}><Hd s={76} style={{ whiteSpace: 'nowrap', textShadow: shadow }}>“భక్తులు ఇచ్చే ఈ ధనాన్ని <span style={{ color: C.goldHi }}>…కోసం</span>”</Hd></Rv><Tag k="rec" p={on('gift', 0.4, 0.8)} s={44} /></Box>
        {FOUR.map(([k, word], i) => { const x = 440 + i * 354, a = on('gift', 0.4, 0.78 + i * 0.1), p = lit[i];   /* only when the book has reached its place */ return a <= 0 ? null : <div key={k} style={{ position: 'absolute', left: x, top: 0, width: 340, height: H, opacity: easeOut(a) }}>
          {p > 0 && <div style={{ position: 'absolute', left: -130, top: 220, width: 600, height: 700, background: 'radial-gradient(closest-side, rgba(255,204,104,0.5), rgba(255,180,70,0))', opacity: p * flicker(T, 0.14, i), mixBlendMode: 'screen' }} />}
          <div style={{ position: 'absolute', left: 40, top: 640 - 110 + (1 - easeOut(a)) * 60 }}><BrassLamp p={p} T={T} i={i} /></div>
          {p > 0 && <div style={{ position: 'absolute', left: 60, top: 268 + (1 - easeOut(p)) * 60 + 4 * Math.sin(T * 0.9 + i), width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(circle at 40% 32%, #fffaf0, #f3dfae)', border: `5px solid ${C.gold}`, boxShadow: '0 16px 36px rgba(0,0,0,0.45)', opacity: clamp(p * 1.8), display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div style={{ transform: 'scale(0.82)' }}><Draw k={i} p={on(k, 1.1, 0.1)} /></div></div>}
          {p > 0 && <div style={{ position: 'absolute', left: -20, width: 380, top: 884, textAlign: 'center', opacity: clamp(p * 1.8) }}><Hd s={50} c={C.goldHi} style={{ whiteSpace: 'nowrap', lineHeight: 1.25, textShadow: shadow }}>{word.replace('\n', ' ')}</Hd></div>}
        </div>; })}</>}
    </div>
  </>;
};
const feast: Scene = ({ t, d, T, on }) => {
  const u = smooth((t + 0.3) / (d + 0.5)), c = camAt([0.56, 0.86, 1.55], [0.5, 0.42, 1.06], u);
  return <>
    <Art id="08_feast_rows" from={c} vig={0.3} />
    <div style={{ ...full, mixBlendMode: 'screen', background: `radial-gradient(1300px 620px at ${50 + 4 * Math.sin(T * 0.4)}% 8%, rgba(255,214,130,0.55), rgba(255,200,110,0) 100%)`, opacity: u }} />
    <Motes T={T} n={20} o={0.7} />
    {/* steam over the food of the nearest leaves */}
    {[[0.578, 0.94], [0.43, 0.95], [0.6, 0.83], [0.4, 0.84]].map(([x, y], i) => { const [a, b] = onArt(c, x, y); return <div key={i} style={{ position: 'absolute', left: a - 60 + 10 * Math.sin(T + i), top: b - 190, width: 120, height: 190, borderRadius: '50%', filter: 'blur(18px)', background: 'linear-gradient(0deg, rgba(255,255,250,0.42), rgba(255,255,250,0))', opacity: 0.5 + 0.4 * Math.sin(T * 1.6 + i * 2) }} />; })}
    <Box x={0} y={122} w={W} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
      <Chip p={on('form', 0.5)} s={66} hold>ఇది ఆ పుస్తకం చెప్పిన రూపం</Chip><Chip p={on('not', 0.5)} s={56} c={C.goldHi} hold>పురాణ శ్లోకం కాదు</Chip></Box>
  </>;
};

// ── p75 the advice ───────────────────────────────────────────────────────────────────────────────────────────────────
/** A rumour, shown only as grey strokes nobody can read: no figure, no name. It keeps talking: line after line writes itself and moves up.
 *  a = seconds since it appeared, z = how near it is (size, blur, shadow, drift) */
const Bubble: React.FC<{ a: number; x: number; y: number; w: number; rows: number; seed: number; flip?: boolean; T: number; z?: number }> = ({ a, x, y, w, rows, seed, flip, T, z = 1 }) => {
  const lines = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: 14 }, () => { const out: [number, number][] = []; let q = 40; const e = w - 50 - r() * w * 0.22; while (q < e - 20) { const l = 26 + r() * 78; out.push([q, Math.min(q + l, e)]); q += l + 32; } return out; }); }, [seed, w]);
  if (a <= 0) return null;
  const p = clamp(a / 0.5), h = rows * 58 + 62, id = `s10b${seed}`, pen = 0.4 + a / 0.85, k = Math.floor(pen - rows + 0.12), f = pen - rows + 0.12 - k, up = Math.max(0, pen - rows < -0.12 ? 0 : k + smooth(f / 0.3));
  const box = `M28 0 H${w - 28} Q${w} 0 ${w} 28 V${h - 28} Q${w} ${h} ${w - 28} ${h} ${flip ? `H${w - 60} L${w - 40} ${h + 38} L${w - 120} ${h}` : `H120 L40 ${h + 38} L60 ${h}`} H28 Q0 ${h} 0 ${h - 28} V28 Q0 0 28 0 Z`;
  return <div style={{ position: 'absolute', left: x + (flip ? -1 : 1) * 7 * z * a, top: y + 8 * z * Math.sin(T * 0.8 + seed) - 3 * a, width: w, height: h, opacity: clamp(p * 1.8), transform: `scale(${z * (0.7 + 0.3 * backOut(p))}) rotate(${(flip ? 1 : -1) * 0.8 + 0.7 * Math.sin(T * 0.5 + seed)}deg)`, transformOrigin: flip ? '100% 100%' : '0% 100%', filter: z < 0.9 ? 'blur(2.5px)' : undefined }}>
    <svg width={w} height={h + 40} style={{ position: 'absolute', overflow: 'visible', filter: `drop-shadow(0 ${22 * z}px ${24 * z}px rgba(10,6,2,0.6))` }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" stopColor="#f3ead6" /><stop offset="0.6" stopColor="#ddd0b4" /><stop offset="1" stopColor="#bfae8c" /></linearGradient><clipPath id={`${id}c`}><rect x={0} y={24} width={w} height={h - 42} /></clipPath>
        <filter id={`${id}p`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves={4} seed={seed} /><feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.24  0 0 0 0 0.1  0 0.55 0 0 -0.2" /><feComposite in2="SourceGraphic" operator="in" /></filter></defs>
      <path d={box} fill={`url(#${id})`} stroke="rgba(90,64,30,0.55)" strokeWidth={2.5} /><path d={box} fill="#000" filter={`url(#${id}p)`} />
      <g clipPath={`url(#${id}c)`}>{lines.map((l, i) => { const yy = 52 + (i - up) * 58, pr = clamp(pen - i) * w; if (yy < -10 || yy > h + 20 || pr <= 0) return null; return l.map(([a0, b0]) => pr <= a0 ? null : <path key={`${i}-${a0}`} d={`M${a0} ${yy} H${Math.min(b0, Math.max(a0 + 1, pr))}`} stroke="#857a67" strokeWidth={15} strokeLinecap="round" opacity={0.85} />); })}</g></svg>
  </div>;
};
const askKindly: Scene = ({ t, d, T, on }) => {
  const k = smooth(on('sfx_paper_3', 0.8, -0.1)), kind = on('kind', 0.6), since = (q: string) => 12 * on(q, 12);
  return <>
    {/* the talk of the place: a village by its temple, out of focus, at dusk */}
    <div style={{ ...full, filter: 'blur(7px) saturate(0.9)', transform: 'scale(1.03)' }}><Art id="21_village_temple" from={camAt([0.42, 0.58, 1.3], [0.58, 0.5, 1.16], smooth((t + 0.5) / (d + 1)))} vig={0} /></div>
    <div style={{ ...full, mixBlendMode: 'multiply', background: 'linear-gradient(180deg, #6d6486 0%, #a5806e 48%, #4e4a4a 100%)' }} /><div style={{ ...full, background: 'radial-gradient(ellipse at 50% 45%, rgba(16,10,8,0.12) 30%, rgba(16,10,8,0.66) 100%)' }} /><Motes T={T} n={14} seed={8} o={0.4} />
    <div style={{ ...full, opacity: 1 - 0.86 * k, filter: `blur(${9 * k}px)`, transform: `scale(${1.0 + 0.03 * (t / d) - 0.08 * k})` }}>
      <Bubble a={since('b')} x={1090} y={610} w={720} rows={2} seed={14} flip T={T} z={0.8} />
      <Bubble a={t - 0.25} x={130} y={190} w={820} rows={3} seed={3} T={T} /><Bubble a={since('a')} x={1010} y={300} w={760} rows={3} seed={8} flip T={T} z={1.04} />
      <Bubble a={since('c')} x={330} y={560} w={700} rows={2} seed={21} T={T} z={1.1} />
    </div>
    <Box x={0} y={842} w={W} style={{ textAlign: 'center', opacity: 1 - clamp(k * 1.8) }}><Rv p={on('any', 0.6)}><Bd s={66} w={700} c={C.cream} style={{ textShadow: shadow, lineHeight: 1.5 }}>ఎవరైనా లెక్క చెబితే…</Bd></Rv></Box>
    {k > 0 && <Paper x={270} y={210} w={1380} h={600} p={k} rot={-0.5 + 0.12 * (t - 6)} pad="0">
      <div style={{ position: 'absolute', left: 44, top: 30 }}><PlaceArt k="purana" w={350} sway={3 * Math.sin(T * 0.7)} /></div><div style={{ position: 'absolute', left: 44, top: 216, opacity: clamp(on('sfx_paper_3', 0.5, 0.5)) }}><PlaceArt k="books" w={350} sway={3 * Math.sin(T * 0.6)} /></div>
      <Box x={470} y={62}><Rv p={on('sfx_paper_3', 0.5, 0.1)}><Hd s={138} c={C.ink} style={{ whiteSpace: 'nowrap' }}>“ఏ గ్రంథం,</Hd></Rv><Rv p={on('ch', 0.5)}><Hd s={138} c={C.maroon} style={{ whiteSpace: 'nowrap' }}>ఏ అధ్యాయం?”</Hd></Rv></Box>
      <div style={{ position: 'absolute', left: 74, right: 74, top: 436, height: 3, background: C.gold, transform: `scaleX(${easeOut(kind)})`, transformOrigin: '0 50%' }} />
      <Box x={0} y={456} w={1380} style={{ textAlign: 'center' }}><Rv p={kind}><Hd s={82} c={C.hill}>మర్యాదగా అడగండి</Hd></Rv></Box>
    </Paper>}
  </>;
};
const bond: Scene = ({ t, d, T, on }) => {
  const u = smooth((t + 0.5) / (d + 1)), c = camAt([0.575, 0.66, 1.26], [0.555, 0.36, 1.2], u);
  return <>
    <Art id="18_golden_doors" from={c} vig={0.42} />
    <Flames c={c} at={[[0.449, 0.625], [0.489, 0.625], [0.874, 0.635], [0.92, 0.635]]} r={0.075} k={0.5 + 0.4 * u} T={T} />
    <div style={{ ...full, mixBlendMode: 'soft-light', background: (() => { const [a, b] = onArt(c, 0.7, 0.5); return `radial-gradient(760px 820px at ${a}px ${b}px, rgba(255,214,120,0.95), rgba(255,190,90,0) 100%)`; })(), opacity: 0.25 + 0.6 * u }} />
    <Petals T={T} n={7} seed={31} o={0.75} clear={[0.02, 0.4]} />
    <Box x={92} y={270} w={700}><Rv p={on('bhakti', 0.8)}><Hd s={92} c={C.goldHi} style={{ whiteSpace: 'nowrap', textShadow: shadow }}>అది మీ భక్తి.</Hd></Rv>
      <Rv p={on('bond', 0.9)}><Hd s={74} style={{ whiteSpace: 'nowrap', textShadow: shadow, marginTop: 26, lineHeight: 1.36 }}>మీకూ స్వామికీ<br />మధ్య ఉన్న బంధం.</Hd></Rv></Box>
  </>;
};

// ── p76 the promise to the viewer ────────────────────────────────────────────────────────────────────────────────────
const PREDAWN = '#0b1024';
const LEAF_D = 'M0 -46 C 14 -62, 50 -58, 56 -26 C 62 8, 26 34, 9 52 C 4 60, 3 74, 0 92 C -3 74, -4 60, -9 52 C -26 34, -62 8, -56 -26 C -50 -58, -14 -62, 0 -46 Z';
const evening: Scene = ({ t, d, T, on }) => {
  const u = smooth((t + 0.4) / (d + 0.8)), c = camAt([0.44, 0.3, 1.34], [0.46, 0.68, 1.26], u);
  const out = clamp((d - 0.06 - t) / 0.3);   // the words are gone before He appears: nothing ghosts over His face in the cross-fade
  const f = clamp((t - 1.2) / 6.6), [lx, ly] = onArt(c, 0.45 - 0.05 * f + 0.025 * Math.sin(f * 9) * (1 - f), lerp(0.3, 0.9, f)), rip = clamp((t - 7.8) / 2.2), [rx, ry] = onArt(c, 0.4, 0.9);
  const row = (k: string, icon: 'book' | 'doc' | 'chat', a: React.ReactNode, b?: string, bp = 0) => <div style={{ opacity: clamp(on(k, 0.5) * 1.7), transform: `translateX(${(1 - easeOut(on(k, 0.6))) * 50}px)`, display: 'flex', alignItems: 'center', gap: 26, minHeight: 168 }}>
    <div style={{ width: 88, height: 88, flex: 'none', borderRadius: '50%', border: `3px solid ${C.gold}`, background: 'rgba(24,14,8,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon k={icon} s={50} c={C.goldHi} /></div>
    <Ui s={54} w={700} c={C.cream} style={{ textShadow: shadow, lineHeight: 1.34, marginTop: 8 }}>{a}{b && <span style={{ color: C.goldHi, opacity: bp }}> {b}</span>}</Ui></div>;
  return <>
    <Art id="03_tree_tank" from={c} vig={0.3} />
    <div style={{ ...full, mixBlendMode: 'multiply', background: 'linear-gradient(180deg, #8f86b8 0%, #f0b98a 52%, #a98fb0 100%)', opacity: 0.45 + 0.3 * u }} />
    <Flames c={c} at={[[0.319, 0.645]]} r={0.06} k={0.7 + 0.25 * u} T={T} />
    <div style={{ ...full, background: 'linear-gradient(270deg, rgba(20,12,16,0.78) 0%, rgba(20,12,16,0.64) 42%, rgba(20,12,16,0) 62%)' }} />
    <svg width={W} height={H} style={full}>
      {rip > 0 && [0, 0.25].map((o) => { const q = clamp(rip - o); return <ellipse key={o} cx={rx} cy={ry} rx={20 + 130 * q} ry={5 + 26 * q} fill="none" stroke="#fff3d6" strokeWidth={3} opacity={0.8 * (1 - q) * clamp(q * 8)} />; })}
      {t > 1.2 && <g transform={`translate(${lx} ${ly}) rotate(${40 * Math.sin(f * 11)}) scale(${0.5 * (1 - 0.3 * f)} ${0.5 * (0.45 + 0.5 * Math.abs(Math.cos(f * 8)))})`} opacity={clamp((t - 1.2) * 3)}><path d={LEAF_D} fill="#c9a23a" /><path d="M0 -46 V74 M0 -30 Q26 -38 44 -30 M0 -30 Q-26 -38 -44 -30 M0 -8 Q26 -14 46 -4 M0 -8 Q-26 -14 -46 -4" stroke="#6f5212" strokeWidth={3} fill="none" /></g>}
    </svg>
    <Box x={980} y={230} w={880} style={{ opacity: out }}>{row('new', 'book', <>కొత్త బడ్జెట్ వచ్చాక<br />మారితే చెబుతాం</>)}{row('list', 'doc', 'ఆధారాల జాబితా వీడియో కింద')}{row('wrong', 'chat', 'తప్పు కనిపిస్తే చెప్పండి.', 'సరిచేస్తాం.', on('fix', 0.4))}</Box>
    <Box r={60} y={890}><Ui s={34} w={500} c="rgba(255,246,226,0.92)" style={{ textShadow: shadow, whiteSpace: 'nowrap', opacity: clamp((t - 0.8) / 0.6) * out }}>దృశ్యాలు ఊహా చిత్రాలు · కంప్యూటర్ సహాయంతో తయారు చేసినవి</Ui></Box>
    {/* the evening goes down into the blue before dawn; He rises out of that same blue */}
    <div style={{ ...full, background: PREDAWN, opacity: smooth((t - d + 0.42) / 0.38) }} />
  </>;
};

// ── p77 the film closes on Him ───────────────────────────────────────────────────────────────────────────────────────
/** Night blue turns to rose and then to nothing (white under multiply), so the light never goes grey on the way to gold. */
const dawnOf = (sun: number) => (n: [number, number, number], rose = [255, 204, 178]) => { const a = clamp(sun / 0.5), b = clamp((sun - 0.5) / 0.5); return `rgb(${n.map((v, i) => Math.round(lerp(lerp(v, rose[i], a), 255, b))).join(',')})`; };
/** solid at the left, gone before Him, with eased ends: a plain two-stop fade shows its start as an upright edge on the sky */
const NIGHT_MASK = `linear-gradient(100deg, ${Array.from({ length: 13 }, (_, i) => `rgba(0,0,0,${(1 - smooth(i / 12)).toFixed(3)}) ${(12 + (i * 42) / 12).toFixed(1)}%`).join(', ')})`;
const G2 = 1.44;   // the second word, seconds after the first
const govinda: Scene = ({ t, d, T, on }) => {
  const k = 1 - (1 - clamp((t + 0.35) / (d + 0.35))) ** 3.4, z = lerp(1.85, 1.0, k);
  // the painting grows and shrinks about one point of its top edge, straight over Him: the tip of His crown is inside the frame at every moment, His feet at the end
  const c: Cam = [(0.5 + 0.8156 * (z - 1)) / z, 0.5 / z, z];
  const sun = smooth((t - 0.5) / 6.5), w = smooth(on('g', 1.5, 0.05)), w1 = smooth(on('g', 0.8, 0.02)), w2 = smooth(on('g', 0.65, G2)), [sx, sy] = onArt(c, 0.1, 0.665), [hx, hy] = onArt(c, 0.705, 0.3);
  const dawn = dawnOf(sun);
  return <>
    <Art id="22_srinivasa" from={c} vig={0.18} />
    {/* the blue before dawn lies on the sky and the hills only; He Himself stands in true colour from the first moment */}
    <div style={{ ...full, mixBlendMode: 'multiply', background: `radial-gradient(${520 * c[2]}px ${1000 * Math.sqrt(c[2])}px at ${hx}px ${hy + 200}px, ${dawn([242, 242, 251], [255, 250, 246])} 0%, ${dawn([242, 242, 251], [255, 250, 246])} 50%, ${dawn([128, 144, 204])} 74%, ${dawn([62, 78, 150])} 100%)` }} />
    {/* the first light over the hills, and a gold wash on Him */}
    <div style={{ ...full, ...offHim(c), mixBlendMode: 'screen', opacity: sun * (0.92 + 0.08 * Math.sin(T * 0.9)), background: `radial-gradient(${520 + 620 * sun}px ${300 + 330 * sun}px at ${sx}px ${sy}px, rgba(255,206,120,0.85), rgba(255,170,80,0.3) 45%, rgba(255,150,60,0) 100%)` }} />
    <div style={{ ...full, ...offHim(c), mixBlendMode: 'soft-light', opacity: 0.75 * sun, background: 'linear-gradient(95deg, #ffb347 0%, rgba(255,207,122,0.75) 42%, rgba(255,214,140,0.42) 62%, rgba(255,190,100,0.6) 100%)' }} />
    <div style={{ ...full, ...offHim(c), mixBlendMode: 'soft-light', opacity: 0.55 * smooth((t - 0.2) / 1.4) * (1 - 0.7 * sun), background: `radial-gradient(${420 * c[2]}px ${900 * Math.sqrt(c[2])}px at ${hx}px ${hy + 160}px, rgba(255,214,140,0.95) 0%, rgba(255,206,130,0.8) 50%, rgba(255,200,120,0) 100%)` }} />
    <div style={{ ...full, ...offHim(c) }}><Halo c={c} x={0.705} y={0.2} r={0.21} k={0.25 + 0.9 * sun} T={T} /></div>
    <Flames c={c} at={LORD_LAMPS} k={0.95 - 0.25 * sun} T={T} />
    {/* the last of the night stays high in the left of the sky: the namam is written on it. It thins out before it reaches Him, so it never tints Him */}
    <div style={{ ...full, mixBlendMode: 'multiply', opacity: 0.3 + 0.65 * w, maskImage: NIGHT_MASK, background: 'linear-gradient(152deg, #43386e 0%, #6d4f78 20%, #b9848a 36%, #f3d3b8 47%, #ffffff 55%)' }} />
    <Motes T={T} n={16} seed={5} o={0.35 + 0.35 * sun} />
    <Petals T={T} n={18} seed={12} clear={[0.44, 0.985]} o={clamp((t - 0.3) / 1.5)} />
    <Box x={110} y={172} w={720}>
      {/* each word is written as it is said; the second keeps its place from the start */}
      <Hd s={152} c={C.goldHi} style={{ whiteSpace: 'nowrap', lineHeight: 1.24, textShadow: '0 3px 16px rgba(40,14,20,0.75), 0 0 46px rgba(255,196,90,0.55)' }}>{[w1, w2].map((q, i) => <div key={i} style={{ visibility: q > 0 ? undefined : 'hidden', clipPath: `inset(-30% ${(1 - q) * 104 - 4}% -40% -4%)` }}>{i ? 'గోవింద' : 'గోవిందా'}</div>)}</Hd>
      <div style={{ opacity: clamp((t - 5.4) / 1.4), marginTop: 34, fontFamily: FONT.ui, fontWeight: 700, fontSize: 46, color: C.cream, letterSpacing: 1.5, textShadow: '0 2px 12px rgba(40,14,20,0.8)' }}>TheGodmanFiles</div>
    </Box>
    {t < 0.7 && <div style={{ ...full, background: PREDAWN, opacity: 1 - smooth(t / 0.6) }} />}
  </>;
};

export const SCENES: Record<string, Scene> = { firstQ, ans1, ans1b, ans2, ans3, devBooks, q4, unknown, four: dip(four, 0, 0.3), yours: dip(yours, 0.4, 0.33), lamps: dip(lamps, 0.4, 0), feast, askKindly, bond, evening, govinda };
const PUR = 'భవిష్యోత్తర పురాణ భాగం, అధ్యాయం 11 · దేవస్థానం సంస్కృత ముద్రణలు, 1960, 1991', B15P = 'శాంక్టోరమ్ ఆఫ్ గాడెస్ పద్మావతి · దేవస్థానం, 2015, పేజీలు 76-77';
export const META: Record<string, SceneMeta> = {
  firstQ: {}, ans1: { src: PUR }, ans1b: { nofade: true, src: 'వరాహ పురాణ భాగం (దేవస్థానం ముద్రణ, 1959) · స్కాంద పురాణ భాగం (ఇంగ్లీషు అనువాదం, వెబ్)' }, ans2: { story: true, src: 'దేవస్థానం ముద్రించిన ఆరు పుస్తకాలు: 1981 · తెలుగు వచనం · 2015 · 2023 · 2024 · 2025' },
  ans3: { src: 'పద్దులు: డెక్కన్ క్రానికల్, 2026 ఫిబ్రవరి 28 · ది హన్స్ ఇండియా, 2026 మార్చి 1' }, devBooks: { recon: true, src: 'దేవస్థానం వెబ్ సైట్ · 2026 డిసెంబరు 28న చదివాం' },
  q4: {}, unknown: { story: true }, four: {}, yours: { story: true, nofade: true, src: PUR }, lamps: { nofade: true, src: B15P }, feast: { story: true, src: B15P }, askKindly: {}, bond: { recon: true }, evening: { recon: true }, govinda: { story: true, nofade: true },
};
