import React from 'react';
import { Img, staticFile } from 'remotion';
import type { Scene, SceneMeta, SP } from '../shell';
import { since } from '../shell';
import { Art, Bd, Box, C, Chip, FONT, Ground, H, Hd, Icon, Lower, Mark, Paper, PlacesBoard, PlainCoin, Rv, Tag, Ui, W, WriteIn, YearRibbon, backOut, clamp, crore, easeOut, inr, lerp, seeded, shadow, smooth, type Cam } from '../kit';
import { Stage3D, camPath, handheld, mix, ss } from '../three/base';
import { DESK_STAGE, DeskTop } from '../three/sets';
import { GoldBars, Ledger, PalmLeafDeed } from '../three/props';

// Segment 08, paragraphs 52..58: the published budget. One big account book carries p53 to p55 (receipts on the left page, spending
// on the right page, one speed for both), then the sums, the search for the name, the 2014 question and the 2022 white paper.
const INK = '#1B2740', INK_SOFT = 'rgba(27,39,64,0.68)', RULE = 'rgba(60,96,150,0.20)';

// ── grounds and paper ────────────────────────────────────────────────────────────────────────────────────────────────
/** A wooden desk in clean window light. dx, dy move it with a camera. */
const Daylight: React.FC<{ T: number; dim?: number }> = ({ T, dim = 0 }) => (
  <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: 'linear-gradient(165deg, #B98F63 0%, #94693F 48%, #6A4526 100%)' }}>
    <div style={{ position: 'absolute', inset: 0, opacity: 0.55, background: 'repeating-linear-gradient(0.7deg, rgba(60,30,8,0.32) 0px, rgba(60,30,8,0) 7px, rgba(255,226,180,0.12) 16px, rgba(60,30,8,0) 27px, rgba(60,30,8,0.22) 43px, rgba(60,30,8,0) 61px)' }} />
    {[0, 270, 540, 810].map((y) => <div key={y} style={{ position: 'absolute', left: 0, right: 0, top: y + 120, height: 3, background: 'rgba(40,20,6,0.42)', boxShadow: '0 2px 0 rgba(255,225,180,0.18)' }} />)}
    <div style={{ position: 'absolute', left: -500, top: -500, width: 2900, height: 2100, transform: `translateX(${26 * Math.sin(T * 0.16)}px) rotate(-24deg)`, background: 'linear-gradient(90deg, rgba(255,244,214,0) 24%, rgba(255,244,214,0.34) 27%, rgba(255,244,214,0.34) 37%, rgba(255,244,214,0) 39%, rgba(255,244,214,0) 42%, rgba(255,244,214,0.28) 45%, rgba(255,244,214,0.28) 56%, rgba(255,244,214,0) 59%)' }} />
    <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 46% 42%, rgba(30,14,4,0) 45%, rgba(30,14,4,0.55) 100%)' }} />
    {dim > 0 && <div style={{ position: 'absolute', inset: 0, background: `rgba(22,12,6,${dim})` }} />}
  </div>
);
/** Lines of print that nobody can read: grey strokes only. */
const Print: React.FC<{ w: number; rows: number; lh?: number; seed?: number; c?: string; th?: number }> = ({ w, rows, lh = 20, seed = 1, c = 'rgba(40,36,34,0.34)', th = 7 }) => {
  const r = seeded(seed), out: React.ReactNode[] = [];
  for (let i = 0; i < rows; i++) { let x = 0; const end = i % 6 === 5 ? w * 0.55 : w; while (x < end - 14) { const l = Math.min(end - x, 18 + r() * 52); out.push(<rect key={`${i}-${x}`} x={x} y={i * lh} width={l} height={th} rx={3} fill={c} />); x += l + 9; } }
  return <svg width={w} height={rows * lh} style={{ display: 'block' }}>{out}</svg>;
};
const Sheet: React.FC<{ w: number; h: number; white?: boolean; style?: React.CSSProperties; children?: React.ReactNode }> = ({ w, h, white, style, children }) => (
  <div style={{ position: 'relative', width: w, height: h, boxSizing: 'border-box', borderRadius: 5, background: white ? 'linear-gradient(168deg, #FFFFFF 0%, #F6F4EE 60%, #E9E5DA 100%)' : `linear-gradient(168deg, #FCF5E3 0%, ${C.paper} 50%, ${C.paper2} 100%)`, boxShadow: '0 26px 46px rgba(30,14,4,0.5), 0 3px 6px rgba(30,14,4,0.35)', ...style }}>{children}</div>
);

// ── small drawings in ink and colour (120 x 120) ─────────────────────────────────────────────────────────────────────
type Pic = 'hundi' | 'bank' | 'laddu' | 'ticket' | 'hair' | 'staff' | 'goods' | 'safe' | 'mint' | 'bars' | 'voucher';
const Draw: React.FC<{ k: Pic; s?: number; p?: number; fill?: number }> = ({ k, s = 120, p = 1, fill = 1 }) => {
  const st = { stroke: INK, strokeWidth: 3.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  if (p <= 0) return <div style={{ width: s, height: s }} />;
  return (
    <svg width={s} height={s} viewBox="0 0 120 120" style={{ display: 'block', overflow: 'visible', transform: `scale(${0.7 + 0.3 * backOut(p)})`, opacity: clamp(p * 2) }}>
      <ellipse cx={62} cy={111} rx={48} ry={6} fill="rgba(27,20,10,0.22)" />
      <g {...st}>
        {k === 'hundi' && <><path d="M24 64 Q16 104 42 110 H78 Q104 104 96 64 Z" fill="#D9A13B" /><path d="M31 72 Q27 96 43 103" fill="none" stroke="#FFE9A8" strokeWidth={5} /><path d="M20 82 Q60 96 100 82" fill="none" strokeWidth={2.4} /><path d="M24 62 L42 10 H78 L96 62 Q60 78 24 62 Z" fill="#FBF6E8" /><path d="M47 12 L38 66 M60 11 V70 M73 12 L82 66" fill="none" strokeWidth={2} opacity={0.55} /><path d="M36 26 Q60 34 84 26" fill="none" stroke="#B3261E" strokeWidth={5} /></>}
        {k === 'bank' && <><path d="M12 42 L60 10 L108 42 Z" fill="#E9DDC2" /><circle cx={60} cy={30} r={6.5} fill="#E7B24A" /><path d="M14 42 H106 V51 H14 Z" fill="#CDBB93" />{[22, 43, 64, 85].map((x, i) => <React.Fragment key={x}><path d={`M${x} 53 h14 v42 h-14 z`} fill="#FBF6E8" /><rect x={x + 1.5} y={95 - 41 * clamp(fill * 4 - i)} width={11} height={41 * clamp(fill * 4 - i)} fill="#E7B24A" stroke="none" /></React.Fragment>)}<path d="M12 96 H108 V108 H12 Z" fill="#CDBB93" /></>}
        {k === 'laddu' && <><path d="M8 96 Q60 74 112 96 Q60 120 8 96 Z" fill="#6E9A4A" />{([[40, 74, 24], [80, 74, 24], [60, 44, 25]] as const).map(([x, y, r], i) => <g key={i}><circle cx={x} cy={y} r={r} fill="#E9A63A" />{Array.from({ length: 11 }, (_, j) => { const a = j * 2.4, q = r * 0.78 * Math.sqrt((j + 0.5) / 11); return <circle key={j} cx={x + Math.cos(a) * q} cy={y + Math.sin(a) * q} r={3.2} fill={j % 4 === 1 ? '#8A3E1A' : '#F8CC6A'} stroke="none" />; })}</g>)}</>}
        {k === 'ticket' && <g transform="rotate(-9 60 60)"><path d="M8 30 H112 V50 a9 9 0 0 0 0 20 V92 H8 V70 a9 9 0 0 0 0 -20 Z" fill="#FBF6E8" /><path d="M82 34 V88" strokeDasharray="5 7" fill="none" /><path d="M24 84 V64 L31 44 H51 L58 64 V84 Z M41 84 V70" fill="#E7B24A" /><path d="M92 48 H103 M92 60 H103 M92 72 H103" fill="none" strokeWidth={2.6} /></g>}
        {k === 'hair' && <><path d="M10 78 Q60 116 110 78 L104 72 H16 Z" fill="#D9A13B" /><ellipse cx={60} cy={74} rx={50} ry={11} fill="#F2CC74" /><path d="M36 72 C30 40, 52 30, 60 48 C66 28, 92 38, 84 72 Q60 80 36 72 Z" fill="#2A211E" /><path d="M44 68 C40 50, 52 44, 58 58 M64 62 C66 44, 80 46, 78 66" fill="none" stroke="#7A6A62" strokeWidth={2.4} /><path d="M50 72 Q60 60 70 72" fill="none" stroke="#E2A61C" strokeWidth={5} /></>}
        {k === 'staff' && <><path d="M44 8 L60 34 L76 8" fill="none" stroke="#B3261E" strokeWidth={6} /><rect x={22} y={32} width={76} height={76} rx={8} fill="#FBF6E8" /><circle cx={60} cy={58} r={11} fill="#5D6F8E" /><path d="M39 88 Q40 72 60 72 Q80 72 81 88 Z" fill="#5D6F8E" /><path d="M36 98 H84" fill="none" strokeWidth={4} /></>}
        {k === 'goods' && <><path d="M10 108 Q2 62 22 50 Q14 40 24 36 H50 Q60 40 52 50 Q74 62 64 108 Z" fill="#E9DDC2" /><path d="M20 50 H54" fill="none" stroke="#B3261E" strokeWidth={5} /><path d="M66 62 H110 V108 H66 Z" fill="#C98A4A" /><path d="M66 62 L76 50 H118 L110 62 Z M110 62 L118 50 V96 L110 108" fill="#E0A968" /><path d="M88 62 V108" fill="none" /></>}
        {k === 'safe' && <><rect x={14} y={16} width={92} height={86} rx={8} fill="#5D6F8E" /><rect x={25} y={27} width={70} height={64} rx={5} fill="#8296B4" /><circle cx={60} cy={59} r={18} fill="#E7B24A" /><path d="M60 41 V77 M42 59 H78 M47 46 L73 72 M73 46 L47 72" fill="none" strokeWidth={2.6} /><path d="M24 102 V110 M96 102 V110" fill="none" strokeWidth={7} /></>}
        {k === 'mint' && <><path d="M8 108 V54 L30 40 V54 L52 40 V54 L74 40 V108 Z" fill="#E9DDC2" /><path d="M84 108 V22 H102 V108 Z" fill="#CDBB93" /><path d="M78 108 H112" /><path d="M20 108 V80 H38 V108" fill="#8A6A3C" /><circle cx={58} cy={80} r={13} fill="#E7B24A" /><circle cx={58} cy={80} r={7} fill="none" strokeWidth={2.2} /></>}
        {k === 'voucher' && <><g transform="rotate(-7 50 50)"><path d="M12 12 H92 V84 l-8 -6 -8 6 -8 -6 -8 6 -8 -6 -8 6 -8 -6 -8 6 -8 -6 -8 6 V12 Z" fill="#FBF6E8" /><path d="M24 28 H56 M24 42 H80 M24 55 H68" fill="none" strokeWidth={4} /><path d="M68 24 H82 M68 31 H82" fill="none" stroke="#B3261E" strokeWidth={3} /></g>{([[78, 98], [78, 89], [78, 80], [103, 98]] as const).map(([x, y], i) => <g key={i}><path d={`M${x - 14} ${y} v7 a14 5.5 0 0 0 28 0 v-7`} fill="#B57F1D" strokeWidth={2.6} /><ellipse cx={x} cy={y} rx={14} ry={5.5} fill="#FFD977" strokeWidth={2.6} /></g>)}</>}
        {k === 'bars' && [[8, 78, 0], [62, 78, 1], [35, 48, 2]].map(([x, y, i]) => <g key={i}><path d={`M${x} ${y + 28} L${x + 7} ${y + 8} H${x + 43} L${x + 50} ${y + 28} Z`} fill="#E7B24A" /><path d={`M${x + 7} ${y + 8} L${x + 13} ${y} H${x + 37} L${x + 43} ${y + 8} Z`} fill="#FFE29A" /></g>)}
      </g>
    </svg>
  );
};

// ── p52 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const L1 = 'పత్రం ఉంది · 3 మాటలు లేవు', L2 = 'అప్పు ఉంది · షరతులు మూడు రకాలు';
const third: Scene = ({ t, d, T, on }) => (
  <>
    <Ground t={T} tone="teak" lx={0.78} ly={0.4} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.022 * (t / d)})`, transformOrigin: '80% 55%' }}>
      <PlacesBoard t={T} p={clamp(0.35 + t / 0.6)} focus={on('third') > 0 ? 2 : undefined} rows={[{ s: 'found', line: L1 }, { s: 'found', line: L2 }, { s: 'search', from: 'wait', p: on('third', 0.9), line: 'పత్రికల్లో వచ్చిన పద్దులు' }]} />
    </div>
  </>
);

const opening: Scene = ({ t, d, T, on }) => {
  const cam = handheld(camPath([{ t: 0, pos: [-0.36, 0.72, 1.04], look: [0.03, 0.1, 0.03], fov: 40 }, { t: 4, pos: [-0.12, 0.64, 0.92], look: [-0.1, 0.125, 0.04], fov: 40 }, { t: 7.2, pos: [-0.06, 0.55, 0.82], look: [-0.17, 0.15, 0.04], fov: 40 }, { t: d, pos: [-0.02, 0.47, 0.74], look: [-0.15, 0.09, 0.03], fov: 40 }], t), t, 0.3);
  return <>
    <Stage3D shadows {...DESK_STAGE} q={0.6} cam={cam}><DeskTop t={T} era="modern" things={false} day={1} beam={0.35} /><Ledger open={ss(0.4, 4.2, t)} turn={ss(5.6, 7.2, t)} blank position={[0.12, 0.002, 0.06]} /></Stage3D>
    <YearRibbon at={2026} from={1987} appear={clamp((t - 0.2) / 0.5)} p={clamp((t - 0.35) / 1.4)} y={136} />
    <Lower p={Math.min(on('feb', 0.6), 1 - on('fy', 0.3))} title="2026 ఫిబ్రవరి 28 · ఆమోదం" s={60} />
    <Lower p={on('fy', 0.6, 0.35)} title="ఆర్థిక సంవత్సరం 2026-27" s={60} />
  </>;
};

/** One digit on a turning wheel: it runs until its word is spoken, then settles. */
const Wheel: React.FC<{ n: number; T: number; at: number; i: number; s: number }> = ({ n, T, at, i, s }) => {
  const v = 11, a0 = v * (at + 100) + i * 3.7, dl = ((n - a0) % 10 + 10) % 10, D = dl < 3.3 ? dl + 10 : dl, dur = (3 * D) / v / 1.6;
  const u = (T - at) / Math.max(0.5, Math.min(dur, 1.0)), pos = u < 0 ? v * (T + 100) + i * 3.7 : a0 + D * easeOut(u), f = ((pos % 10) + 10) % 10, k = Math.floor(f), run = u < 0;
  const h = s * 1.16;
  return (
    <div style={{ position: 'relative', width: s * 0.6, height: h, overflow: 'hidden', WebkitMaskImage: 'linear-gradient(180deg, transparent 0%, #000 16%, #000 84%, transparent 100%)' }}>
      {[k, k + 1].map((q, j) => <div key={j} style={{ position: 'absolute', left: 0, width: '100%', top: (j - (f - k)) * h, height: h, textAlign: 'center', fontFamily: FONT.head, fontSize: s, lineHeight: `${h * 1.06}px`, color: run ? 'rgba(255,217,138,0.5)' : C.goldHi }}>{((q % 10) + 10) % 10}</div>)}
    </div>
  );
};
const total: Scene = ({ t, d, T, bt, on }) => {
  const q = bt.cues, s = 250, at = [q.d1, 0, q.d2, q.d3, q.d3 + 0.25, 0, q.d4, q.d4 + 0.2], g = on('sfx_tick', 0.9, -0.1);
  return <>
    <Ground t={T} tone="night" lx={0.5} ly={0.45} />
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>{Array.from({ length: 13 }, (_, i) => <path key={i} d={`M0 ${((i * 90 + T * 9) % 1170) - 40} H${W}`} stroke="rgba(150,185,235,0.10)" strokeWidth={2} />)}<path d={`M${300} 0 V${H} M308 0 V${H}`} stroke="rgba(220,90,80,0.16)" strokeWidth={2} /></svg>
    <div style={{ position: 'absolute', left: 960, top: 535, width: 1500, height: 700, marginLeft: -750, marginTop: -350, background: 'radial-gradient(closest-side, rgba(231,178,74,0.26), rgba(231,178,74,0))', opacity: 0.35 + 0.65 * g }} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${0.96 + 0.07 * (t / d)})`, transformOrigin: '50% 50%' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 385, display: 'flex', justifyContent: 'center', alignItems: 'center', opacity: clamp(t / 0.4) }}>
        <div style={{ fontFamily: FONT.head, fontSize: s * 0.8, lineHeight: 1.16, color: C.goldHi, marginRight: 14 }}>₹</div>
        {'5,456.26'.split('').map((c, i) => /\d/.test(c) ? <Wheel key={i} n={+c} T={T} at={at[i]} i={i} s={s} /> : <div key={i} style={{ width: s * 0.27, textAlign: 'center', fontFamily: FONT.head, fontSize: s, lineHeight: `${s * 1.23}px`, height: s * 1.16, color: C.goldHi }}>{c}</div>)}
        <div style={{ fontFamily: FONT.head, fontSize: s * 0.52, lineHeight: 1.2, color: C.cream, marginLeft: 34 }}>కోట్లు</div>
      </div>
      <div style={{ position: 'absolute', left: 960 - 720 * easeOut(g), width: 1440 * easeOut(g), top: 712, height: 5, background: `linear-gradient(90deg, rgba(231,178,74,0), ${C.goldHi}, rgba(231,178,74,0))`, boxShadow: '0 0 26px rgba(255,205,100,0.8)' }} />
    </div>
  </>;
};

/** The budget book: the kit's Volume with its label set looser (no red line at the foot of పూర్తి, a smaller second line). */
const BudgetBook: React.FC<{ w: number; c: string; style?: React.CSSProperties }> = ({ w, c, style }) => {
  const h = w * 1.32;
  return (
    <div style={{ position: 'relative', width: w, height: h, ...style }}>
      <div style={{ position: 'absolute', left: w * 0.06, top: w * 0.045, width: w * 0.975, height: h - w * 0.02, borderRadius: w * 0.02, background: 'repeating-linear-gradient(90deg, #EBD9B2 0px, #EBD9B2 2px, #C9AF7C 3px)', boxShadow: '0 18px 30px rgba(0,0,0,0.5)' }} />
      <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, borderRadius: `${w * 0.02}px ${w * 0.045}px ${w * 0.045}px ${w * 0.02}px`, overflow: 'hidden', background: c }}>
        <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.07) 0px, rgba(0,0,0,0.05) 2px, rgba(255,255,255,0) 4px), repeating-linear-gradient(90deg, rgba(0,0,0,0.10) 0px, rgba(255,255,255,0.05) 2px, rgba(0,0,0,0) 4px)' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,240,205,0.28) 0%, rgba(255,240,205,0) 42%, rgba(0,0,0,0.28) 100%)' }} />
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: w * 0.1, background: 'linear-gradient(90deg, rgba(0,0,0,0.38), rgba(255,255,255,0.12) 55%, rgba(0,0,0,0.42))' }} />
        <div style={{ position: 'absolute', left: w * 0.15, right: w * 0.05, top: w * 0.05, bottom: w * 0.05, border: `${Math.max(1.5, w * 0.008)}px solid rgba(231,178,74,0.55)`, borderRadius: w * 0.02 }} />
        <div style={{ position: 'absolute', left: w * 0.19, width: w * 0.73, top: h * 0.17, padding: `${w * 0.05}px 0 ${w * 0.045}px`, background: '#F6E8C6', boxShadow: '0 2px 5px rgba(0,0,0,0.45), inset 0 0 0 3px #F6E8C6, inset 0 0 0 4.5px rgba(90,50,12,0.55)', textAlign: 'center', color: C.ink }}>
          <div style={{ fontFamily: FONT.head, fontSize: w * 0.2, lineHeight: 1.12, marginBottom: w * 0.055 }}>పూర్తి</div>
          <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: w * 0.106, lineHeight: 1.45 }}>బడ్జెట్ పుస్తకం</div>
          <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: w * 0.118, lineHeight: 1.35, color: C.maroon }}>2026-27</div>
        </div>
      </div>
    </div>
  );
};
const sheets: Scene = ({ t, d, T, on }) => {
  const a = clamp(t / 0.55), b = on('heads', 0.6), c = on('sfx_paper', 0.6), seen = on('unseen', 0.5), fl = (i: number) => 5 * Math.sin(T * 0.7 + i * 1.7);
  const card = (i: number, p: number, rot: number, big: string, small: string, sp: number, dim: number, child: React.ReactNode) => p <= 0 ? null : (
    <div style={{ position: 'absolute', left: 90 + i * 600, top: 130 + fl(i) + (1 - easeOut(p)) * 260, width: 540, opacity: clamp(p * 1.8), transform: `rotate(${rot * (1 + 2 * (1 - easeOut(p)))}deg)` }}>
      <div style={{ filter: `brightness(${1 - 0.16 * dim})` }}>{child}</div>
      <div style={{ marginTop: -14, position: 'relative', textAlign: 'center' }}><Chip s={44} p={p} style={{ width: 520, padding: '14px 8px 6px', boxSizing: 'border-box' }}><span style={{ fontSize: 38, color: 'rgba(255,246,226,0.86)' }}>{small}</span><br /><span style={{ fontSize: 48, fontWeight: 800, color: C.goldHi, opacity: sp }}>{big}</span></Chip></div>
    </div>
  );
  return <>
    <Daylight T={T} dim={0.1} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.025 * (t / d)})`, transformOrigin: '50% 45%' }}>
      {card(0, a, -1.4, 'మొత్తం మాత్రమే', 'దేవస్థానం ప్రకటన', on('only'), on('heads'), <Sheet w={540} h={610} white><div style={{ position: 'absolute', left: 46, top: 48 }}><div style={{ width: 250, height: 18, background: INK, borderRadius: 4, marginBottom: 30 }} /><Print w={448} rows={7} seed={3} lh={24} /></div>
        <div style={{ position: 'absolute', left: 34, right: 34, top: 262, height: 120, borderRadius: 10, border: `4px solid ${C.turmDeep}`, background: `rgba(255,205,70,${0.2 + 0.35 * on('only')})`, textAlign: 'center' }}><Hd s={62} c={INK} style={{ lineHeight: '114px' }}>₹5,456.26 కోట్లు</Hd></div>
        <div style={{ position: 'absolute', left: 46, top: 424 }}><Print w={448} rows={6} seed={9} lh={24} /></div></Sheet>)}
      {card(1, b, 0.8, 'పత్రికల్లో చదివాం', 'పద్దుల వారీ వివరాలు', on('press'), on('sfx_paper'), <Sheet w={540} h={610} style={{ background: 'linear-gradient(170deg,#EFE9DC,#DDD4C0)' }}><div style={{ position: 'absolute', left: 36, top: 34, width: 468, height: 54, background: '#2B2723', borderRadius: 3 }} /><div style={{ position: 'absolute', left: 36, top: 102, width: 468, borderTop: '3px solid #2B2723', borderBottom: '1px solid #2B2723', height: 5 }} />
        <div style={{ position: 'absolute', left: 36, top: 128 }}><Print w={210} rows={19} seed={5} lh={24} /></div>
        <div style={{ position: 'absolute', left: 272, top: 128, width: 232, height: 440, background: '#FBF6E8', border: '3px solid #2B2723', boxSizing: 'border-box', padding: 16 }}>{Array.from({ length: 11 }, (_, i) => { const q = clamp(on('heads', 1.5) * 11 - i); return <div key={i} style={{ display: 'flex', justifyContent: 'space-between', height: 36, alignItems: 'center', borderBottom: `1.5px solid ${RULE}` }}><div style={{ width: (80 + ((i * 37) % 50)) * q, height: 9, borderRadius: 3, background: 'rgba(27,39,64,0.6)' }} /><div style={{ width: 42 * q, height: 11, borderRadius: 3, background: C.turmDeep }} /></div>; })}</div></Sheet>)}
      {card(2, c, 1.2, 'మేము చూడలేదు', 'పూర్తి బడ్జెట్ పుస్తకం', seen, 0, <div style={{ width: 540, height: 610, display: 'flex', justifyContent: 'center' }}><BudgetBook w={446} c="#2E4468" style={{ marginTop: 6 }} /></div>)}
    </div>
  </>;
};

// ── the account book of p53 and p54 ──────────────────────────────────────────────────────────────────────────────────
const PW = 1900, PH = 1440;
type V3 = [number, number, number];
const cl = (a: V3, b: V3, u: number): V3 => { const k = smooth(u), z = Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), k)); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), z]; };
const World: React.FC<{ cam: V3; T: number; children: React.ReactNode }> = ({ cam, T, children }) => {
  const z = cam[2] * (1 + 0.006 * Math.sin(T * 0.5)), x = 960 - cam[0] * z + 7 * Math.sin(T * 0.37), y = 535 - cam[1] * z + 5 * Math.cos(T * 0.31);
  return <div style={{ position: 'absolute', left: 0, top: 0, transformOrigin: '0 0', transform: `translate(${x}px, ${y}px) scale(${z})` }}>{children}</div>;
};
const fibres = (() => { const r = seeded(17); return Array.from({ length: 150 }, () => ({ x: r() * PW * 2, y: r() * PH, l: 10 + r() * 34, a: r() * 6.28, o: 0.05 + r() * 0.12 })); })();
const Book: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: PW * 2, height: PH }}>
    <div style={{ position: 'absolute', left: -34, top: -26, width: PW * 2 + 68, height: PH + 58, borderRadius: 26, background: 'linear-gradient(180deg,#6E2230,#4A1320)', boxShadow: '0 60px 90px rgba(25,10,2,0.62)' }} />
    {[14, 9, 4].map((k) => <div key={k} style={{ position: 'absolute', left: -k, top: k, width: PW * 2 + 2 * k, height: PH, background: '#E3D3AE', border: '1px solid rgba(110,80,40,0.4)', borderRadius: 8 }} />)}
    <div style={{ position: 'absolute', inset: 0, borderRadius: 6, background: 'linear-gradient(90deg, #EFE1BF 0%, #FAF2DE 9%, #FBF4E2 38%, #F1E4C6 47%, #CDB98F 49.7%, #B79F72 50%, #D8C7A0 50.4%, #F5EACF 54%, #FBF4E2 66%, #F8EFD8 92%, #EADAB5 100%)' }} />
    <svg width={PW * 2} height={PH} style={{ position: 'absolute', inset: 0 }}>
      {Array.from({ length: 20 }, (_, i) => <path key={i} d={`M0 ${266 + i * 62} H${PW - 30} M${PW + 30} ${266 + i * 62} H${PW * 2}`} stroke={RULE} strokeWidth={2} />)}
      {fibres.map((f, i) => <path key={i} d={`M${f.x} ${f.y} l${Math.cos(f.a) * f.l} ${Math.sin(f.a) * f.l}`} stroke="#8A6A3C" strokeWidth={1.4} opacity={f.o} />)}
      <path d={`M66 0 V${PH} M${PW + 66} 0 V${PH}`} stroke="rgba(179,38,30,0.42)" strokeWidth={3} />
      {[180, 560, 940, 1300].map((y) => <path key={y} d={`M${PW} ${y} v70`} stroke="#8F1D14" strokeWidth={4} opacity={0.7} />)}
    </svg>
    {children}
  </div>
);
const Head: React.FC<{ x: number; word: string; p: number; est: number }> = ({ x, word, p, est }) => (
  <div style={{ position: 'absolute', left: x + 100, top: 52, display: 'flex', alignItems: 'baseline', gap: 44, whiteSpace: 'nowrap' }}>
    <Rv p={p} dx={-40} dy={0}><Hd s={140} c={INK}>{word}</Hd></Rv>
    <Rv p={clamp(p * 1.6 - 0.6)} dx={-30} dy={0}><Ui s={78} c={INK_SOFT} w={800}>2026-27</Ui></Rv>
    <Rv p={est} dx={-20} dy={0} style={{ position: 'relative' }}><Ui s={86} c={C.red} w={800}>అంచనాలు</Ui>
      <svg width={380} height={26} style={{ position: 'absolute', left: -6, top: 106, overflow: 'visible' }}><path d="M2 10 Q90 -2 180 9 T372 7" fill="none" stroke={C.red} strokeWidth={8} strokeLinecap="round" strokeDasharray={390} strokeDashoffset={390 * (1 - smooth(est))} /></svg></Rv>
  </div>
);
const BAR_MAX = 1530, TOP = 1880;
const Line: React.FC<{ x: number; i: number; pic: Pic; label: string; v: number; lp: number; np: number; T: number; tone: 'in' | 'out'; pre?: number }> = ({ x, i, pic, label, v, lp, np, T, tone, pre = 0 }) => {
  const y = 262 + i * 214, g = smooth(np) * 0.35 + easeOut(np) * 0.65, len = (BAR_MAX * v * g) / TOP, full = (BAR_MAX * v) / TOP, cur = v * g;
  const grd = tone === 'in' ? 'linear-gradient(180deg,#B57F1D 0%,#FFE49B 16%,#EDB948 40%,#D29A2C 72%,#8E5F10 100%)' : 'linear-gradient(180deg,#7C3F1C 0%,#F0B07A 16%,#C97B45 40%,#AC6130 72%,#663211 100%)';
  const sh = ((T * 0.22 + i * 0.17) % 1) * (len + 500) - 250;
  const q = Math.max(lp, pre); // the picture and the empty bar may come before the name is read
  if (q <= 0) return null;
  return (
    <div style={{ position: 'absolute', left: x + 90, top: y, width: 1720, height: 200 }}>
      <div style={{ position: 'absolute', left: 0, top: 18 }}><Draw k={pic} s={148} p={q} /></div>
      <div style={{ position: 'absolute', left: 180, top: 14 }}><Rv p={lp} dx={-30} dy={0}><Ui s={69} c={INK} w={800} style={{ whiteSpace: 'nowrap' }}>{label}</Ui></Rv></div>
      <div style={{ position: 'absolute', right: 4, top: -4, opacity: clamp(np * 5), whiteSpace: 'nowrap', display: 'flex', alignItems: 'baseline', gap: 16 }}>
        <span style={{ fontFamily: FONT.head, fontSize: 92, lineHeight: 1.2, color: INK }}>₹{Number.isInteger(v) ? inr(Math.round(cur)) : `${inr(Math.floor(cur + 1e-6))}.${(cur + 1e-6).toFixed(2).split('.')[1]}`}</span><span style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: 60, color: INK }}>కోట్లు</span></div>
      <div style={{ position: 'absolute', left: 180, top: 116, width: full * smooth(q), height: 54, borderRadius: 6, border: `3px dashed rgba(27,39,64,0.28)`, boxSizing: 'border-box', opacity: 1 - clamp(np * 3 - 2) }} />
      {np > 0 && <div style={{ position: 'absolute', left: 180, top: 116, width: len, height: 54, borderRadius: 6, background: grd, boxShadow: '0 9px 14px rgba(60,34,6,0.42), inset 0 0 0 2px rgba(70,40,8,0.55)', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(90deg, rgba(70,40,8,0.13) 0px, rgba(70,40,8,0) 3px, rgba(255,250,220,0.12) 11px, rgba(70,40,8,0) 19px, rgba(70,40,8,0.10) 31px, rgba(0,0,0,0) 47px)' }} />
        <div style={{ position: 'absolute', left: sh, top: -10, width: 170, height: 80, transform: 'skewX(-24deg)', background: 'linear-gradient(90deg, rgba(255,255,240,0), rgba(255,255,240,0.6), rgba(255,255,240,0))' }} /></div>}
      {np > 0 && np < 1 && <div style={{ position: 'absolute', left: 180 + len - 60, top: 83, width: 120, height: 120, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,250,215,0.95), rgba(255,205,95,0.5) 32%, rgba(255,190,70,0) 70%)', opacity: Math.sin(Math.PI * clamp(np)) }} />}
    </div>
  );
};
const LEFT_END: V3 = [1130, 725, 0.63];
const Receipts: React.FC<{ T: number; on: SP['on']; full?: boolean; hp?: number; pre?: number }> = ({ T, on, full, hp = 1, pre = 0 }) => {
  const f = (k: string, dur: number, dl = 0) => (full ? 1 : on(k, dur, dl));
  return <>
    <Head x={0} word="రాబడి" p={hp} est={f('est', 0.8)} />
    <Line x={0} i={0} pic="hundi" label="హుండీ, ఇతర మూలధన రాబడులు" v={1880} lp={f('l1', 0.5)} np={f('n1', 1.7)} T={T} tone="in" pre={pre} />
    <Line x={0} i={1} pic="bank" label="బ్యాంకు డిపాజిట్ల మీద వడ్డీ" v={1205} lp={f('l2', 0.5)} np={f('n2', 1.4)} T={T} tone="in" />
    <Line x={0} i={2} pic="laddu" label="ప్రసాదాలు" v={650} lp={f('l3', 0.5)} np={f('n3', 1.1)} T={T} tone="in" />
    <Line x={0} i={3} pic="ticket" label="దర్శనం టికెట్లు" v={310} lp={f('l4', 0.5)} np={f('n4', 0.9)} T={T} tone="in" />
    <Line x={0} i={4} pic="hair" label="భక్తులు సమర్పించిన తలనీలాలు" v={175} lp={f('l5', 0.5)} np={f('n5', 0.8)} T={T} tone="in" />
    <Rv p={f('l5', 0.5, 0.9)} dy={10} style={{ position: 'absolute', left: 270, top: 1336 }}><Ui s={66} c={INK_SOFT} w={700}>ఇంకా కొన్ని పద్దులు ఉన్నాయి</Ui></Rv>
  </>;
};
/** A large ink sketch in the empty foot of the page while one head is being read. */
const Sketch: React.FC<{ x: number; y: number; w: number; p: number; out: number; children: React.ReactNode }> = ({ x, y, w, p, out, children }) => p <= 0 || out >= 1 ? null : (
  <div style={{ position: 'absolute', left: x, top: y, width: w, opacity: clamp(p * 1.6) * (1 - out), transform: `translateY(${(1 - easeOut(p)) * 60 + 40 * out}px)` }}>{children}</div>
);
/** A print of one of the film's paintings, taped into the book: a crop round [fx, fy] that drifts a little. */
const Taped: React.FC<{ id: string; w: number; h: number; fx: number; fy: number; z: number; rot: number; p: number }> = ({ id, w, h, fx, fy, z, rot, p }) => {
  const k = z * (1 + 0.05 * p), iw = w * k, ih = (iw * 9) / 16;
  return (
    <div style={{ position: 'relative', width: w + 36, height: h + 74, background: '#FFFDF6', boxShadow: '0 16px 26px rgba(50,28,8,0.42), 0 2px 4px rgba(50,28,8,0.35)', transform: `rotate(${rot}deg)` }}>
      <div style={{ position: 'absolute', left: 18, top: 18, width: w, height: h, overflow: 'hidden', boxShadow: 'inset 0 0 0 2px rgba(60,30,8,0.4)' }}><Img src={staticFile(`tirumala/art/${id}.jpg`)} style={{ position: 'absolute', width: iw, height: ih, left: clamp(w / 2 - fx * iw, w - iw, 0), top: clamp(h / 2 - fy * ih, h - ih, 0) }} /></div>
      <Ui s={32} c={INK_SOFT} w={700} style={{ position: 'absolute', left: 0, right: 0, bottom: 4, textAlign: 'center' }}>నమూనా చిత్రం · నిజమైన ఫోటో కాదు</Ui>
      {[[-46, -20, -34], [w - 40, -18, 32]].map(([x, y, a]) => <div key={x} style={{ position: 'absolute', left: x, top: y, width: 130, height: 44, background: 'rgba(240,222,160,0.86)', boxShadow: '0 2px 4px rgba(60,30,8,0.2)', transform: `rotate(${a}deg)` }} />)}
    </div>);
};
const CoinFall: React.FC<{ T: number; n?: number }> = ({ T, n = 9 }) => {
  const r = seeded(8);
  return <svg width={400} height={260} style={{ position: 'absolute', left: 0, top: -96, overflow: 'visible' }}>{Array.from({ length: n }, (_, i) => { const u = (T * 0.62 + i / n) % 1, x = 200 + (r() - 0.5) * 110, y = -20 + 210 * u * u, a = T * 5 + i; return <g key={i} transform={`translate(${x} ${y}) rotate(${20 * Math.sin(a)}) scale(${Math.max(0.25, Math.abs(Math.cos(a)))} 1)`} opacity={clamp(u * 6) * clamp((1 - u) * 5)}><circle r={17} fill="#EDB948" stroke={INK} strokeWidth={3} /><circle r={9} fill="none" stroke="#8E5F10" strokeWidth={2.4} /></g>; })}</svg>;
};
const income: Scene = ({ t, T, on }) => {
  let cam = cl([640, 292, 1.44], [730, 330, 1.27], t / 4.6);
  cam = cl(cam, [950, 492, 1.03], on('l1', 1.3, -0.5)); cam = cl(cam, [950, 545, 0.93], on('l2', 1.4, -0.4)); cam = cl(cam, LEFT_END, on('l3', 1.6, -0.3));
  const np = on('note', 0.5), out = on('l2', 0.35, -0.2);
  return <>
    <Daylight T={T} />
    <World cam={cam} T={T}><Book><Receipts T={T} on={on} hp={clamp((t - 0.1) / 0.6)} pre={clamp((t - 0.35) / 1.1)} />
      <Sketch x={150} y={560} w={400} p={on('l1', 0.6, 0.5)} out={on('l2', 0.4, -0.3)}><CoinFall T={T} /><Draw k="hundi" s={360} /></Sketch>
      <Sketch x={620} y={696} w={800} p={on('l2', 0.6, 0.4)} out={on('l3', 0.4, -0.35)}><div style={{ display: 'flex', gap: 50, alignItems: 'flex-end' }}><Draw k="bank" s={330} fill={on('n2', 1.8)} /><div style={{ transform: `scale(${1 + 0.02 * Math.sin(T * 2)})` }}><Draw k="safe" s={230} /></div></div></Sketch>
    </Book></World>
    {np > 0 && out < 1 && <div style={{ position: 'absolute', left: 700, top: 640 + 60 * out, width: 1060, opacity: clamp(np * 2) * (1 - out), transform: `rotate(${lerp(4, -1.2, easeOut(np))}deg) translateY(${(1 - easeOut(np)) * 160}px)` }}>
      <Sheet w={1060} h={190} style={{ background: 'linear-gradient(170deg,#FFF3B8,#F6DF8A)' }}><div style={{ position: 'absolute', left: 500, top: -26, width: 34, height: 92, borderRadius: 17, border: '7px solid #8C93A0', boxShadow: '2px 4px 4px rgba(0,0,0,0.3)' }} /><Hd s={70} c={INK} style={{ textAlign: 'center', lineHeight: '205px' }}>ఇదంతా హుండీ నగదే అని కాదు</Hd></Sheet></div>}
  </>;
};
/** School and hospital, drawn as outlines on a sheet of tracing film. */
const Outline: React.FC<{ k: 'school' | 'hospital'; p: number }> = ({ k, p }) => {
  const st = { fill: 'none', stroke: '#24508C', strokeWidth: 5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const, pathLength: 1, strokeDasharray: 1.001, strokeDashoffset: 1 - smooth(p) };
  if (p <= 0) return <div style={{ width: 600, height: 350 }} />;
  return <svg width={600} height={350} viewBox="0 0 420 245" style={{ overflow: 'visible' }}>
    <path d="M6 236 H414" {...st} />
    {k === 'school' ? <><path d="M30 236 V120 H390 V236 M20 120 L52 84 H368 L400 120" {...st} /><path d="M160 120 L210 60 L260 120 M185 236 V170 H235 V236 M210 60 V14 L250 26 L210 40" {...st} />{[58, 108, 282, 332].map((x) => <path key={x} d={`M${x} 200 V150 H${x + 32} V200 Z M${x + 16} 150 V200 M${x} 175 H${x + 32}`} {...st} strokeWidth={3.6} />)}</>
      : <><path d="M70 236 V36 H350 V236 M56 36 H364 M182 236 V180 H238 V236 M210 180 V236" {...st} /><path d="M196 58 H224 V76 H242 V104 H224 V122 H196 V104 H178 V76 H196 Z" {...st} stroke="#B3261E" strokeWidth={6} />{[96, 282].flatMap((x) => [64, 118, 172].map((y) => <path key={`${x}${y}`} d={`M${x} ${y} H${x + 42} V${y + 32} H${x} Z M${x + 21} ${y} V${y + 32}`} {...st} strokeWidth={3.6} />))}</>}
  </svg>;
};
const spending: Scene = ({ T, on }) => {
  let cam = cl(LEFT_END, [2560, 300, 1.36], on('sfx_swoosh', 1.5, -0.1));
  cam = cl(cam, [2840, 492, 1.03], on('l1', 1.3, -0.45)); cam = cl(cam, [2850, 545, 0.98], on('l2', 1.2, -0.2)); cam = cl(cam, [2850, 560, 0.97], on('l3', 1.4, -0.3)); cam = cl(cam, [3010, 594, 0.81], on('sfx_paper', 1.2)); cam = cl(cam, [3006, 590, 0.835], on('n4', 7));
  const sp = on('sfx_paper', 0.8), e = easeOut(sp), ex = on('extra', 0.5), ins = on('inside', 0.9);
  const cost = (k: string, v: number) => <Hd s={104} c={INK} style={{ textAlign: 'center', whiteSpace: 'nowrap', opacity: clamp(on(k, 0.3) * 3), lineHeight: 1.15 }}>₹{inr(Math.round(v * easeOut(on(k, 0.9))))} <span style={{ fontSize: 70 }}>కోట్లు</span></Hd>;
  return <>
    <Daylight T={T} />
    <World cam={cam} T={T}><Book>
      <Receipts T={T} on={on} full />
      <Head x={PW} word="ఖర్చు" p={on('sfx_swoosh', 0.7, 0.4)} est={on('sfx_swoosh', 0.8, 0.9)} />
      <div style={{ opacity: 1 - smooth(sp * 1.15) }}>{/* the rows go quite dark under the sheet, so that nothing runs through its own words */}
      <Line x={PW} i={0} pic="staff" label="సిబ్బందికి చెల్లింపులు" v={1859.75} lp={on('l1', 0.5)} np={on('n1', 1.7)} T={T} tone="out" pre={on('sfx_swoosh', 0.9, 0.75)} />
      <Line x={PW} i={1} pic="goods" label="సామగ్రి" v={974.5} lp={on('l2', 0.5)} np={on('n2', 1.4)} T={T} tone="out" />
      <Line x={PW} i={2} pic="safe" label="మూలనిధి, ఇతర పెట్టుబడులు" v={700} lp={on('l3', 0.5)} np={on('n3', 1.1)} T={T} tone="out" />
      </div>
      <Sketch x={PW + 620} y={494} w={960} p={on('l1', 0.6, 0.5)} out={on('l2', 0.4, -0.35)}><Taped id="20_town_gopuram" w={900} h={350} fx={0.74} fy={0.66} z={1.75} rot={-1.4} p={on('l1', 5)} /></Sketch>
      <Sketch x={PW + 760} y={706} w={960} p={on('l2', 0.6, 0.45)} out={on('l3', 0.4, -0.4)}><Taped id="09_wedding_goods" w={860} h={250} fx={0.28} fy={0.27} z={1.75} rot={1.1} p={on('l2', 4)} /></Sketch>
      {sp > 0 && <div style={{ position: 'absolute', left: PW + 40, top: lerp(-900, 286, e), width: 1820, height: 830, opacity: clamp(sp * 2), transform: `rotate(${lerp(-5, -0.4, e)}deg)`, borderRadius: 8, background: `rgba(232,243,252,${0.985})`, border: '2px solid rgba(255,255,255,0.95)', boxShadow: '0 30px 50px rgba(20,30,50,0.35)' }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 8, background: 'linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.65) 42%, rgba(255,255,255,0) 52%), repeating-linear-gradient(0deg, rgba(36,80,140,0.09) 0 2px, transparent 2px 46px), repeating-linear-gradient(90deg, rgba(36,80,140,0.09) 0 2px, transparent 2px 46px)' }} />
        {[[70, 20], [1700, 20]].map(([x, y]) => <div key={x} style={{ position: 'absolute', left: x, top: y - 46, width: 130, height: 56, background: 'rgba(240,222,160,0.82)', transform: `rotate(${x > 500 ? 7 : -6}deg) translateX(-30px)` }} />)}
        <div style={{ position: 'absolute', left: 110, top: 50, width: 720, textAlign: 'center' }}><div style={{ marginLeft: 60 }}><Outline k="school" p={on('l4', 1.5, -0.3)} /></div><Rv p={on('l4', 0.5)} dy={14}><Ui s={84} c="#24508C" w={800} style={{ marginTop: 14 }}>విద్య</Ui></Rv>{cost('n4', 201)}</div>
        <div style={{ position: 'absolute', left: 990, top: 50, width: 720, textAlign: 'center' }}><div style={{ marginLeft: 60 }}><Outline k="hospital" p={on('l5', 1.5, -0.3)} /></div><Rv p={on('l5', 0.5)} dy={14}><Ui s={84} c="#24508C" w={800} style={{ marginTop: 14 }}>ఆసుపత్రులు</Ui></Rv>{cost('n5', 155)}</div>
        {ex > 0 && <div style={{ position: 'absolute', left: 0, right: 0, top: 672, textAlign: 'center' }}><Chip p={ex} s={66}>అదనపు ఖర్చులు కావు{ins > 0 && <span style={{ color: C.goldHi, opacity: clamp(ins * 2) }}> · ఆ పద్దుల్లోనే ఉన్నాయి</span>}</Chip></div>}
      </div>}
    </Book></World>
  </>;
};

// ── p55 the sums, the search ─────────────────────────────────────────────────────────────────────────────────────────
const IN: [string, number][] = [['హుండీ, ఇతర మూలధన రాబడులు', 1880], ['బ్యాంకు డిపాజిట్ల మీద వడ్డీ', 1205], ['ప్రసాదాలు', 650], ['దర్శనం టికెట్లు', 310], ['తలనీలాలు', 175], ['వసతి, కల్యాణ మండపాలు', 173], ['ట్రస్టుల రాబడి', 140], ['ఆర్జిత సేవలు', 135], ['ఇతర చిన్న రాబడులు', 108], ['అప్పులు, అడ్వాన్సులు, డిపాజిట్లు', 81.89], ['అద్దెలు, విద్యుత్తు, నీరు', 74], ['ప్రచురణలు', 31]];
const OUT: [string, number][] = [['సిబ్బందికి చెల్లింపులు', 1859.75], ['సామగ్రి', 974.5], ['మూలనిధి, ఇతర పెట్టుబడులు', 700], ['ఇంజనీరింగ్ పనులు', 475], ['నిర్వహణ', 301], ['ఇతర సంస్థలకు గ్రాంట్లు', 193], ['ఉత్సవాలు, బీమా, పన్నులు, రుసుములు', 163.77], ['హిందూ ధర్మ ప్రచారం', 127], ['ఆలయాలకు సాయం', 95], ['ఇతర మూలధన పనులు', 81], ['పెన్షన్, గ్రాట్యుటీ, ఆరోగ్య పథకం', 75], ['అప్పులు, అడ్వాన్సులు', 62.63], ['సంక్షేమ నిధులు', 55]];
const Slabs: React.FC<{ x: number; items: number[]; s0: number; step: number; last: number; lastAt: number; tone: 'in' | 'out'; glow: number }> = ({ x, items, s0, step, last, lastAt, tone, glow }) => {
  const K = 560 / 5456.26, w = 400, dx = 52, dy = 22, base = 866; let acc = 0; const out: React.ReactNode[] = [];
  const cols = tone === 'in' ? [['#EDB948', '#FFE49B', '#A87218'], ['#DDA334', '#FBD77F', '#936011']] : [['#C97B45', '#EDB183', '#87481F'], ['#B66A37', '#DE9C6A', '#763C17']];
  [...items, last].forEach((v, i) => {
    const h = v * K, y1 = base - acc * K; acc += v; const isL = i === items.length, s = isL ? lastAt : s0 - i * step, u = clamp(s / 0.42); if (s <= 0) return;
    const fall = (1 - u * u) * Math.max(24, Math.min(330, y1 - h - 262)), hit = clamp(1 - (s - 0.42) / 0.3) * (u >= 1 ? 1 : 0), c = isL ? ['#DCE9F8', '#FFFFFF', '#8FAACB'] : cols[i % 2], y = y1 - h - fall;
    out.push(<g key={i} opacity={clamp(s / 0.12)}>
      <path d={`M${x + w} ${y} l${dx} ${-dy} v${h} l${-dx} ${dy} z`} fill={c[2]} /><path d={`M${x} ${y} l${dx} ${-dy} h${w} l${-dx} ${dy} z`} fill={c[1]} /><rect x={x} y={y} width={w} height={Math.max(h - 1.2, 1.5)} fill={c[0]} /><path d={`M${x} ${y + 1} h${w}`} stroke="rgba(255,255,235,0.75)" strokeWidth={2} />
      {hit > 0 && <rect x={x - 14} y={y1 - h - 12} width={w + dx + 28} height={h + 24} rx={8} fill="#FFE7A8" opacity={0.35 * hit} />}
      {isL && glow > 0 && <rect x={x} y={y} width={w} height={h} fill="#fff" opacity={0.25 * glow} />}</g>);
  });
  return <>{out}</>;
};
const sums: Scene = (sp) => {
  const { t, d, T, on } = sp, s0 = since(sp, 'all') + 0.55, eq = on('sfx_tick', 1.0, -0.2), op = since(sp, 'open'), cz = since(sp, 'close'), xL = 470, xR = 975, y0 = 866 - 560;
  const lead = (p: number, side: 1 | -1, y: number, x: number, txt: string) => p <= 0 ? null : <><svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}><path d={`M${x} ${y} H${x + side * 60 * easeOut(p)}`} stroke="#DCE9F8" strokeWidth={4} /></svg><div style={{ position: 'absolute', top: y - 40, ...(side < 0 ? { right: W - x + 68 } : { left: x + 68 }) }}><Chip p={p} s={44}>{txt}</Chip></div></>;
  return <>
    <Ground t={T} tone="night" lx={0.5} ly={0.6} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.03 * smooth(t / d)})`, transformOrigin: '50% 60%' }}>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <ellipse cx={960} cy={884} rx={760} ry={40} fill="rgba(0,0,0,0.5)" /><path d="M400 866 H1540 L1600 842 H470 Z" fill="#2B3850" /><rect x={400} y={866} width={1140} height={12} fill="#445674" />
        <Slabs x={xL} items={IN.map((q) => q[1])} s0={s0} step={0.29} last={493.37} lastAt={op} tone="in" glow={eq} />
        <Slabs x={xR} items={OUT.map((q) => q[1])} s0={s0 - 0.12} step={0.27} last={293.61} lastAt={cz} tone="out" glow={eq} />
        {eq > 0 && <g><path d={`M${948 - 508 * easeOut(eq)} ${y0 - 11} H${948 + 508 * easeOut(eq)}`} stroke="#FFD98A" strokeWidth={16} opacity={0.3} /><path d={`M${948 - 508 * easeOut(eq)} ${y0 - 11} H${948 + 508 * easeOut(eq)}`} stroke="#FFE7A8" strokeWidth={6} /></g>}
      </svg>
      {lead(on('open', 0.5, 0.35), -1, 332 + 4, xL, 'ప్రారంభ నిల్వ')}{lead(on('close', 0.5, 0.35), 1, 322 + 4, xR + 452, 'ముగింపు నిల్వ')}
      <Box x={xL} y={888} w={452} style={{ textAlign: 'center' }}><Rv p={clamp((t - 0.2) / 0.5)}><Hd s={52} c="#FFE29A">రాబడి వైపు</Hd></Rv></Box>
      <Box x={xR} y={888} w={452} style={{ textAlign: 'center' }}><Rv p={clamp((t - 0.35) / 0.5)}><Hd s={52} c="#F0B88C">ఖర్చు వైపు</Hd></Rv></Box>
    </div>
    <Box x={0} y={122} w={W} style={{ textAlign: 'center' }}>
      {eq < 0.35 ? <div style={{ opacity: 1 - clamp(eq * 4) }}><Chip p={clamp((t - 0.3) / 0.5)} s={50}>{on('added') > 0 ? 'పద్దులన్నీ మేము కూడి చూశాం' : 'పత్రికల్లో వచ్చిన పద్దులన్నీ'}</Chip></div>
        : <Hd s={110} c={C.goldHi} style={{ lineHeight: 1.05, opacity: clamp((eq - 0.35) * 4), textShadow: '0 0 40px rgba(255,205,100,0.55)' }}>₹5,456.26 కోట్లు</Hd>}
    </Box>
    <Box r={70} y={470}><Tag k="own" p={on('added', 0.4, 0.2)} s={46} /></Box>
    {eq > 0.6 && <Box x={70} y={450} w={360}><Rv p={(eq - 0.6) * 2.5}><Hd s={58} c={C.cream} style={{ textShadow: shadow }}>రెండు వైపులా అదే మొత్తం</Hd></Rv></Box>}
  </>;
};

const LY = 196, LH = 50;
const Lists: React.FC<{ scan: number; T: number; lit?: number; dim?: number; p?: number }> = ({ scan, T, lit = 0, dim = 0, p = 1 }) => {
  const y = lerp(LY - 60, LY + 13 * LH + 30, scan), on = scan > 0 && scan < 1;
  const page = (items: [string, number][], x: number, head: string, c: string, hot: number) => (
    <div style={{ position: 'absolute', left: x, top: 0, width: 850 }}>
      <div style={{ position: 'absolute', left: 0, top: 112, whiteSpace: 'nowrap', display: 'flex', alignItems: 'baseline', gap: 22 }}><Hd s={58} c={c}>{head}</Hd><Ui s={38} c={INK_SOFT} w={700}>పద్దుల పేర్లు</Ui></div>
      {items.map(([n], i) => { const yy = LY + i * LH, k = on ? Math.exp(-(((yy + 25 - y) / 34) ** 2)) : 0, h = i === hot ? lit : 0, o = clamp(p * 14 - i * 0.7);
        return <div key={i} style={{ position: 'absolute', left: -14, top: yy, width: 850, height: LH, padding: '0 14px', borderBottom: `1.5px solid ${RULE}`, boxSizing: 'border-box', background: h > 0 ? `rgba(255,196,50,${0.65 * h})` : `rgba(255,214,110,${0.5 * k})`, opacity: o, whiteSpace: 'nowrap', fontFamily: FONT.ui, fontWeight: 700, fontSize: 40, lineHeight: '56px', color: INK, transform: `translateX(${10 * k}px)` }}>{n}</div>; })}
    </div>);
  return <>
    <Daylight T={T} />
    <div style={{ position: 'absolute', left: 30, top: 96, width: 1860, height: 1100, borderRadius: 10, boxShadow: '0 30px 60px rgba(25,10,2,0.6), 0 0 0 14px #5A1826', background: 'linear-gradient(90deg, #F1E4C6 0%, #FBF4E2 8%, #FBF4E2 40%, #EFE1BF 47%, #B79F72 50%, #EADAB5 53%, #FBF4E2 60%, #FBF4E2 92%, #EADAB5 100%)' }} />
    {page(IN, 90, 'రాబడి', '#8A5D0C', 9)}{page(OUT, 1010, 'ఖర్చు', '#8A4319', 11)}
    {on && <div style={{ position: 'absolute', left: 30, width: 1860, top: y - 60, height: 120, background: 'linear-gradient(180deg, rgba(255,236,170,0), rgba(255,232,150,0.55) 45%, rgba(255,250,220,0.9) 50%, rgba(255,232,150,0.55) 55%, rgba(255,236,170,0))', mixBlendMode: 'multiply' }} />}
    {dim > 0 && <div style={{ position: 'absolute', inset: 0, background: `rgba(20,16,20,${dim})` }} />}
  </>;
};
/** The question while the light is looking, then the whole finding at once: never half a sentence. */
const Finding: React.FC<{ q: number; a: number }> = ({ q, a }) => (
  <Box x={0} y={852} w={W} style={{ textAlign: 'center' }}>{a <= 0
    ? <Chip p={q} s={54} bg="rgba(20,26,42,0.95)" style={{ padding: '14px 44px 6px' }}>వెతుకుతున్నాం: <span style={{ color: C.goldHi }}>కుబేరుడి అప్పు?</span></Chip>
    : <Chip p={1} s={54} bg="rgba(20,26,42,0.95)" style={{ padding: '14px 44px 6px', opacity: a, whiteSpace: 'nowrap' }}><span style={{ color: 'rgba(255,246,226,0.85)', fontSize: 44 }}>పత్రికల్లో వచ్చిన పద్దుల్లో </span><span style={{ color: C.goldHi }}>కుబేరుడి అప్పు పేరుతో పద్దు ఏదీ లేదు</span></Chip>}</Box>
);
const search: Scene = ({ t, d, T, on }) => (
  <>
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1.014 - 0.014 * (t / d)})`, transformOrigin: '50% 80%' }}><Lists T={T} p={clamp(t / 0.8)} scan={smooth((t - 0.2) / 2.2)} /></div>
    <Finding q={clamp((t - 0.25) / 0.4)} a={on('none') > 0 ? clamp(0.55 + 0.45 * on('none', 0.15)) : 0} />
  </>
);
const ordinary: Scene = ({ t, T, on }) => {
  const up = smooth(on('loans', 1.0, 0.15)), ap = smooth(on('apart', 1.0)), lf = smooth(on('apart', 0.55, 0.8)), nn = on('none', 0.6, -0.2);
  const strip = (x0: number, y0: number, txt: string) => up <= 0 || up >= 1 ? null : <div style={{ position: 'absolute', left: lerp(x0, 560, up), top: lerp(y0, 190, up), width: 800, textAlign: up > 0.3 ? 'center' : 'left', background: '#FFE08A', borderRadius: 8, fontFamily: FONT.ui, fontWeight: 800, fontSize: lerp(40, 64, up), lineHeight: 1.35, color: INK, padding: '8px 14px 0', boxShadow: `0 ${24 * up}px 40px rgba(0,0,0,0.45)`, opacity: 1 - clamp(up * 6 - 5) }}>{txt}</div>;
  const kind = (i: number, k: string, label: string, pic: React.ReactNode) => { const p = on(k, 0.55); return p <= 0 ? null : <div key={k} style={{ position: 'absolute', left: 26 + i * 484, top: 268, width: 450, height: 370, opacity: clamp(p * 1.8), transform: `translateY(${(1 - easeOut(p)) * 90 + 4 * Math.sin(T * 0.9 + i)}px) rotate(${[-1.2, 0.6, 1.3][i]}deg)` }}><Sheet w={450} h={370} white><div style={{ position: 'absolute', left: 140, top: 34 }}>{pic}</div><Ui s={52} c={INK} w={800} style={{ position: 'absolute', left: 0, right: 0, bottom: 26, textAlign: 'center', whiteSpace: 'nowrap' }}>{label}</Ui></Sheet></div>; };
  return <>
    <Lists T={T} scan={1} lit={on('loans', 0.4) * (0.75 + 0.25 * Math.cos(T * 5))} />
    {up > 0 && <div style={{ position: 'absolute', inset: 0, opacity: up }}><Ground t={T} tone="teak" lx={0.78} ly={0.4} /></div>}
    {t < 1.05 && <Finding q={1} a={1 - clamp((t - 0.75) / 0.3)} />}
    {strip(90, LY + 9 * LH - 6, 'అప్పులు, అడ్వాన్సులు')}{strip(1010, LY + 11 * LH - 6, 'అప్పులు, అడ్వాన్సులు')}
    {up > 0.82 && <div style={{ position: 'absolute', left: 0, top: 0, width: 1500, transformOrigin: '0 0', transform: `translate(${lerp(210, 70, ap)}px, ${lerp(150, 190, ap)}px) scale(${lerp(1, 0.74, ap)})`, opacity: clamp((up - 0.82) * 6) }}>
      <div style={{ position: 'absolute', left: 150, top: 0, width: 1200, padding: '8px 30px 20px', boxSizing: 'border-box', textAlign: 'center', background: 'linear-gradient(175deg,#FFE9A6,#FBCF5E)', borderRadius: 10, boxShadow: '0 22px 44px rgba(0,0,0,0.5)' }}><Hd s={84} c={INK} style={{ lineHeight: 1.2 }}>అప్పులు, అడ్వాన్సులు</Hd></div>
      <div style={{ position: 'absolute', left: 0, width: 1500, top: 150, textAlign: 'center' }}><Chip p={on('both', 0.45)} s={50}>రెండు వైపులా ఉంది</Chip></div>
      {kind(0, 'c1', 'ఉద్యోగుల రుణాలు', <Draw k="staff" s={170} />)}{kind(1, 'c2', 'అడ్వాన్సులు', <Draw k="voucher" s={170} />)}{kind(2, 'c3', 'డిపాజిట్లు', <Draw k="bank" s={170} />)}
      <div style={{ position: 'absolute', left: 0, width: 1500, top: 672, textAlign: 'center' }}><Chip p={on('usual', 0.45)} s={62} c={C.goldHi}>మామూలు వ్యవహారం</Chip></div>
    </div>}
    {lf > 0 && <>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}><path d={`M1226 ${520 - 300 * lf} V${520 + 260 * lf}`} stroke={C.gold} strokeWidth={5} strokeDasharray="4 20" strokeLinecap="round" /></svg>
      <div style={{ position: 'absolute', left: 1276, top: 300, width: 580, opacity: lf, transform: `translateX(${(1 - lf) * 90}px)`, textAlign: 'center' }}>
        <svg width={580} height={210} viewBox="0 0 580 210"><defs><linearGradient id="s8leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F3DDA4" /><stop offset="1" stopColor="#CFA55A" /></linearGradient></defs><ellipse cx={296} cy={176} rx={270} ry={16} fill="rgba(0,0,0,0.45)" /><path d="M12 70 Q290 36 568 70 V150 Q290 178 12 150 Z" fill="url(#s8leaf)" stroke="#8A6126" strokeWidth={3} /><circle cx={60} cy={110} r={9} fill="#3a2412" />{[0, 1, 2].map((r) => <path key={r} d={`M92 ${86 + r * 24} ${Array.from({ length: 21 }, (_, i) => `q5 ${i % 3 ? -12 : -6} 10 0 t10 ${(i % 2) * 2 - 1}`).join(' ')}`} fill="none" stroke="#4A2E12" strokeWidth={3.4} />)}</svg>
        <Hd s={66} style={{ textShadow: shadow }}>కుబేరుడి అప్పు కథ</Hd></div>
      <Box x={0} y={830} w={W} style={{ textAlign: 'center' }}><Chip p={nn} s={64} c={C.goldHi}>కుబేరుడి అప్పు కథకు సంబంధం లేదు</Chip></Box>
    </>}
  </>;
};

// ── p56 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const closed: Scene = ({ t, d, T, on }) => (
  <>
    <Ground t={T} tone="teak" lx={0.78} ly={0.4} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1.025 - 0.025 * (t / d)})`, transformOrigin: '80% 55%' }}>
      <PlacesBoard t={T} p={clamp(0.35 + t / 0.6)} focus={2} rows={[{ s: 'found', line: L1 }, { s: 'found', line: L2 }, { s: 'none', from: 'search', fromLine: 'వడ్డీ కట్టే పద్దు?', p: on('seen', 0.4), label: 'మాకు కనిపించలేదు', line: 'ఆ పేరుతో పద్దు, పత్రికల్లో వచ్చిన పద్దుల్లో' }]} />
    </div>
  </>
);
const two: Scene = ({ t, d, T, on }) => {
  const cam = handheld(camPath([{ t: 0, pos: [0.22, 0.6, 1.1], look: [0.09, 0, 0.05], fov: 42 }, { t: 2.6, pos: [0.06, 0.62, 1.04], look: [0.02, 0, 0.05], fov: 42 }, { t: d, pos: [-0.05, 0.6, 0.95], look: [0, 0, 0.05], fov: 42 }], t), t, 0.3), end = clamp((d - 0.12 - t) / 0.36);
  return <>
    <Stage3D shadows {...DESK_STAGE} q={0.6} cam={cam}><DeskTop t={T} things={false} day={0.6} lamp={0.5} /><Ledger open={1} write={1} position={[-0.22, 0.002, 0.08]} scale={0.8} /><PalmLeafDeed position={[0.33, 0.002, 0.1]} rotation={[0, 0.06, 0]} /></Stage3D>
    <Box x={0} y={140} w={W} style={{ textAlign: 'center' }}><Chip p={Math.min(on('verdict', 0.5), end)} s={92} style={{ fontFamily: FONT.head, padding: '16px 56px 4px' }}>ఇది కథ మీద తీర్పు కాదు</Chip></Box>
    <Box x={90} b={140}><Chip p={Math.min(on('budget', 0.5), end)} s={60}>బడ్జెట్: <span style={{ color: C.goldHi }}>చట్టం ప్రకారం రాసే లెక్క</span></Chip></Box>
    {end < 1 && <div style={{ position: 'absolute', inset: 0, background: '#0b0704', opacity: smooth(1 - end) }} />}
  </>;
};
const place = (c: Cam, fx: number, fy: number): [number, number, number] => { const z = c[2], x = clamp(W / 2 - c[0] * W * z, W - W * z, 0), y = clamp(H / 2 - c[1] * H * z, H - H * z, 0); return [x + fx * W * z, y + fy * H * z, z]; };
const lc = (a: Cam, b: Cam, u: number): Cam => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const Petals: React.FC<{ T: number; n?: number }> = ({ T, n = 16 }) => {
  const r = seeded(41);
  return <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>{Array.from({ length: n }, (_, i) => { const side = i % 2 ? 1 - r() * 0.34 : r() * 0.34, v = 55 + r() * 45, ph = r() * 1200, y = ((T * v + ph) % 1240) - 70, x = side * W + 34 * Math.sin(T * 0.8 + ph), s = 0.7 + r() * 0.7, c = ['#F7B23B', '#FFE1E8', '#E98AA6'][i % 3]; return <path key={i} d="M0 -15 C12 -11, 14 6, 0 16 C-14 6, -12 -11, 0 -15 Z" fill={c} opacity={0.82} transform={`translate(${x} ${y}) rotate(${T * 50 + ph}) scale(${s} ${s * (0.45 + 0.55 * Math.abs(Math.cos(T * 1.3 + ph)))})`} />; })}</svg>;
};
const DIP = '#0b0704';
const leela: Scene = ({ t, d, T, on }) => {
  const a: Cam = [0.5, 0.46, 1.02], b: Cam = [0.5, 0.4, 1.17], u = smooth(t / d) * 0.7 + (t / d) * 0.3;
  const words = clamp((d - 0.24 - t) / 0.18), dark = smooth((t - (d - 0.36)) / 0.32); // the words leave, then the whole picture goes down to DIP, before the next painting
  return <>
    <Art id="23_loan_deed" from={a} to={b} u={u} vig={0.55} />
    <Petals T={T} />
    {/* both lines lie on the leaves at the upper left, above Brahma's crowns: no figure is covered */}
    <Box x={56} y={98} style={{ opacity: words }}><Chip p={on('leela', 0.5, -0.5)} s={43} c={C.goldHi} style={{ whiteSpace: 'nowrap', padding: '12px 22px 3px' }}>అప్పు కథ: స్వామి లీల</Chip></Box>
    <Box x={56} y={177} style={{ opacity: words }}><Chip p={on('both', 0.5, -0.1)} s={43} style={{ whiteSpace: 'nowrap', padding: '12px 22px 3px' }}>రెండూ వేరు వేరు</Chip></Box>
    {dark > 0 && <div style={{ position: 'absolute', inset: 0, background: DIP, opacity: dark }} />}
  </>;
};

// ── p57 the question of 2014 ─────────────────────────────────────────────────────────────────────────────────────────
const LAMPS: [number, number][] = [[0.016, 0.838], [0.029, 0.85], [0.044, 0.864], [0.058, 0.88], [0.073, 0.893], [0.014, 0.9], [0.166, 0.807], [0.208, 0.806], [0.365, 0.8], [0.392, 0.8], [0.413, 0.8], [0.45, 0.798], [0.858, 0.788], [0.877, 0.787], [0.9, 0.79], [0.936, 0.791], [0.976, 0.79]];
const asked: Scene = ({ t, d, T, on }) => {
  const a: Cam = [0.5, 0.52, 1.03], b: Cam = [0.46, 0.47, 1.1], u = t / d, c = lc(a, b, u), door = place(c, 0.295, 0.66);
  return <>
    <Art id="02_temple_front" from={a} to={b} u={u} scrim="R" scrimK={0.5} />
    <div style={{ position: 'absolute', left: door[0] - 260, top: door[1] - 330, width: 520, height: 660, borderRadius: '50%', mixBlendMode: 'screen', opacity: 0.55 + 0.1 * Math.sin(T * 2.1), background: 'radial-gradient(closest-side, rgba(255,190,80,0.6), rgba(255,170,60,0))' }} />
    {LAMPS.map(([fx, fy], i) => { const [x, y, z] = place(c, fx, fy - 0.008), k = 0.75 + 0.25 * Math.sin(T * (7 + (i % 5)) + i * 2); return <div key={i} style={{ position: 'absolute', left: x - 34 * z, top: y - 34 * z, width: 68 * z, height: 68 * z, borderRadius: '50%', mixBlendMode: 'screen', opacity: k, background: 'radial-gradient(circle, rgba(255,214,120,0.95), rgba(255,160,50,0.35) 30%, rgba(255,140,40,0) 68%)' }} />; })}
    <Box x={1120} y={160} w={744}>
      <Rv p={on('q', 0.6)} dy={20} hold><Hd s={82} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>ఎవరైనా నేరుగా అడిగారా?</Hd></Rv>
      <Rv p={on('yes', 0.5)} dy={30} hold><Hd s={128} c={C.goldHi} style={{ textShadow: shadow, marginTop: 6 }}>“అడిగారు.”</Hd></Rv>
    </Box>
    {t < 0.45 && <div style={{ position: 'absolute', inset: 0, background: DIP, opacity: 1 - smooth(t / 0.45) }} />}
  </>;
};
const cutting: Scene = ({ t, d, T, on }) => {
  const p = clamp((t - 0.45) / 0.7), e = easeOut(p), w1 = on('who', 0.5), w2 = on('act', 0.5);
  return <>
    <Daylight T={T} dim={0.12} />
    <div style={{ position: 'absolute', left: 260, top: 292, width: 1400, opacity: clamp(p * 2), transform: `translate(${(1 - e) * 240}px, ${(1 - e) * 420}px) rotate(${lerp(9, -1.1, e) + 0.1 * t}deg) scale(${1 + 0.02 * (t / d)})` }}>
      <Sheet w={1400} h={640} style={{ background: 'linear-gradient(172deg,#F3EEE1 0%,#E6DEC9 60%,#D8CDB2 100%)', clipPath: 'polygon(0 0, 6% 0.8%, 21% 0, 44% 1%, 71% 0, 100% 0.6%, 99.4% 34%, 100% 71%, 99.3% 100%, 73% 99%, 41% 100%, 12% 99.1%, 0 100%, 0.7% 62%, 0 28%)' }}>
        <div style={{ position: 'absolute', left: 54, right: 54, top: 34, borderTop: '6px solid #2B2723', borderBottom: '2px solid #2B2723', height: 76, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><Ui s={44} c="#2B2723" w={800} style={{ marginTop: 8 }}>పత్రికల వార్త</Ui><Hd s={56} c={C.red} style={{ marginTop: 8 }}>2014 డిసెంబరు</Hd></div>
        <Hd s={88} c={INK} style={{ position: 'absolute', left: 54, top: 122, whiteSpace: 'nowrap', lineHeight: 1.3 }}>కుబేరుడి అప్పు గురించి ఒక ప్రశ్న</Hd>
        <div style={{ position: 'absolute', left: 54, top: 268, width: 840 }}>
          {w1 < 1 && <div style={{ position: 'absolute', left: 0, top: 14, opacity: 1 - smooth(w1 * 1.6) }}><Print w={834} rows={5} seed={24} lh={32} th={11} /></div>}
          <Rv p={w1} dy={18} hold><Hd s={64} c={INK} style={{ lineHeight: 1.25, whiteSpace: 'nowrap' }}>బెంగళూరుకు చెందిన <Mark p={on('who', 0.8, 0.3)}>ఒక పౌరుడు</Mark></Hd></Rv>
          <Rv p={w2} dy={18} hold><Ui s={51} c={INK} w={800} style={{ marginTop: 16, whiteSpace: 'nowrap' }}>సమాచార హక్కు చట్టం కింద దరఖాస్తు</Ui></Rv>
          <div style={{ marginTop: 18, display: 'flex', gap: 34 }}><Print w={400} rows={5} seed={21} lh={22} /><Print w={400} rows={5} seed={22} lh={22} /></div>
        </div>
        <div style={{ position: 'absolute', right: 54, top: 268, width: 400, height: 326, background: 'linear-gradient(160deg,#C9D4DE,#93A5B8)', border: '3px solid #2B2723', boxSizing: 'border-box', overflow: 'hidden' }}>
          <svg width={394} height={424} viewBox="0 0 394 424" style={{ marginTop: -82 }}><rect y={300} width={394} height={124} fill="#8A6238" /><path d="M0 300 H394" stroke="#5a3b1c" strokeWidth={5} />
            <g transform={`translate(${lerp(-130, 0, smooth(w2))} ${lerp(80, 0, smooth(w2))}) rotate(-7 190 250)`}><rect x={86} y={158} width={222} height={150} rx={5} fill="#FCF5E3" stroke={INK} strokeWidth={5} /><path d="M86 160 L197 246 L308 160" fill="none" stroke={INK} strokeWidth={5} /><circle cx={197} cy={240} r={19} fill={C.red} stroke={INK} strokeWidth={4} /></g>
            <path d="M40 90 H354 M40 60 H354" stroke="rgba(27,39,64,0.25)" strokeWidth={10} /></svg></div>
      </Sheet>
    </div>
    <YearRibbon at={2014} from={2026} appear={clamp((t - 0.1) / 0.5)} p={clamp((t - 0.2) / 1.4)} y={136} />
  </>;
};
const letter: Scene = (sp) => {
  const { t, T, on } = sp, go = smooth(on('sfx_swoosh', 1.1)), drop = on('m2', 0.8), se = on('later', 0.6), nt = on('not', 0.5);
  const q = (k: string, n: number, txt: string) => <div style={{ display: 'flex', alignItems: 'center', gap: 26, height: 128, borderBottom: `2px solid ${RULE}` }}><div style={{ width: 66, height: 66, borderRadius: '50%', background: on(k) > 0 ? C.red : 'rgba(27,39,64,0.14)', color: '#fff', fontFamily: FONT.ui, fontWeight: 800, fontSize: 44, lineHeight: '74px', textAlign: 'center' }}>{n}</div><WriteIn p={on(k, 0.75)} s={78} c={INK}>{txt}</WriteIn></div>;
  const sheet = <Sheet w={1160} h={790} white><div style={{ position: 'absolute', left: 80, right: 80, top: 44 }}><Ui s={48} c={C.red} w={800}>సమాచార హక్కు చట్టం · దరఖాస్తు</Ui><div style={{ height: 4, background: INK, margin: '10px 0 26px' }} /><Bd s={56} c={INK} w={700}>స్వామి తీసుకున్న అప్పులో:</Bd><div style={{ marginTop: 14 }}>{q('q1', 1, 'అసలు ఎంత?')}{q('q2', 2, 'ఎంత తీరింది?')}{q('q3', 3, 'వడ్డీ ఇంకెంత కాలం?')}</div></div><svg width={260} height={70} style={{ position: 'absolute', right: 80, bottom: 26 }}><path d="M8 48 q20 -46 40 -8 t44 -10 t40 12 t60 -16" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeDasharray={330} strokeDashoffset={330 * (1 - on('q3', 0.7, 0.9))} /></svg></Sheet>;
  const lx = lerp(380, 168, go), ly = lerp(134, 420, go), ls = lerp(1 + 0.004 * t, 0.46, go);
  const news = Array.from({ length: 5 }, (_, i) => { const s = since(sp, 'later') - 0.15 - i * 0.62, f = smooth(s / 0.55); return { i, f }; });
  const lensX = 1130 + 330 * Math.sin(T * 1.5), lensY = 480 + 36 * Math.sin(T * 2.3);
  return <>
    <Daylight T={T} dim={0.1 + 0.12 * go} />
    {go > 0 && <svg width={760} height={420} style={{ position: 'absolute', left: 60, top: 540 + 560 * (1 - easeOut(go)) }}><path d="M60 60 H700 L744 250 H16 Z" fill="#4A2E18" /><path d="M84 84 H676 L706 236 H54 Z" fill="#2C1A0C" /></svg>}
    <div style={{ position: 'absolute', left: lx, top: ly, transformOrigin: '0 0', transform: `scale(${ls}) rotate(${lerp((1 - easeOut(t / 0.6)) * 4 - 0.5, -2.2, go)}deg)`, opacity: clamp(t / 0.35) }}>{sheet}</div>
    {drop > 0 && <div style={{ position: 'absolute', left: 230, top: lerp(60, 520, smooth(drop)), transform: `rotate(${lerp(-9, 2.4, smooth(drop))}deg)`, opacity: clamp(drop * 3) }}><Sheet w={480} h={330} white><div style={{ position: 'absolute', left: 40, top: 30 }}><Hd s={62} c={C.red}>అప్పీలు</Hd><Print w={390} rows={6} seed={31} lh={26} /></div></Sheet></div>}
    {go > 0 && <svg width={760} height={420} style={{ position: 'absolute', left: 60, top: 540 + 560 * (1 - easeOut(go)), overflow: 'visible' }}><defs><linearGradient id="s8tray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A06A36" /><stop offset="1" stopColor="#6E431D" /></linearGradient></defs><path d="M10 246 H750 L738 400 H22 Z" fill="url(#s8tray)" stroke="#3A2210" strokeWidth={4} /><path d="M10 246 H750 V260 H11 Z" fill="#C58C50" /><rect x={260} y={290} width={240} height={68} rx={6} fill="#E3C27A" stroke="#6a4a18" strokeWidth={3} /></svg>}
    <Paper x={870} y={134} w={990} h={104} p={on('m1', 0.5)} from="R" pad="22px 36px"><Ui s={54} c={INK} w={800} style={{ whiteSpace: 'nowrap' }}>వార్త నాటికి జవాబు రాలేదు</Ui></Paper>
    <Paper x={870} y={258} w={990} h={104} p={on('m2', 0.5)} from="R" pad="22px 36px"><Ui s={54} c={INK} w={800} style={{ whiteSpace: 'nowrap' }}>ఆయన అప్పీలు చేశారు</Ui></Paper>
    {se > 0 && <div style={{ position: 'absolute', inset: 0, opacity: clamp(se * 2) }}>
      {news.map(({ i, f }) => f <= 0 ? null : <div key={i} style={{ position: 'absolute', left: 880 + i * 186, top: 400 + (1 - f) * 120, opacity: f, transform: `rotate(${(i - 2) * 1.6}deg)` }}><Sheet w={220} h={220} style={{ background: 'linear-gradient(170deg,#EFE9DC,#DDD4C0)' }}><div style={{ position: 'absolute', left: 18, top: 18 }}><div style={{ width: 184, height: 24, background: '#2B2723', marginBottom: 14 }} /><Print w={184} rows={8} seed={50 + i} lh={18} th={6} /></div></Sheet></div>)}
      <svg width={260} height={260} viewBox="-130 -130 260 260" style={{ position: 'absolute', left: lensX - 130 + 200, top: lensY - 130 }}><path d="M46 46 L106 106" stroke="#4A2E18" strokeWidth={24} strokeLinecap="round" /><circle r={62} fill="rgba(215,235,255,0.35)" stroke="#D6A548" strokeWidth={12} /><path d="M-38 -22 Q-24 -46 2 -48" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={7} strokeLinecap="round" /></svg>
    </div>}
    <Paper x={870} y={644} w={990} p={on('nf', 0.5)} from="R" pad="22px 36px 12px"><Ui s={50} c={INK} w={800}>తర్వాతి జవాబు గురించి మాకు ఏ వార్తా దొరకలేదు</Ui></Paper>
    <Box x={870} y={846}><Chip p={nt} s={50} c={C.goldHi}>జవాబు ఇవ్వలేదని దీని అర్థం కాదు</Chip></Box>
  </>;
};

// ── p58 the white paper ──────────────────────────────────────────────────────────────────────────────────────────────
const WhitePaper: React.FC<{ hl?: number; tp?: number }> = ({ hl = 0, tp = 1 }) => (
  <Sheet w={760} h={640} white><div style={{ position: 'absolute', inset: 22, border: `3px solid ${INK}`, opacity: 0.75 }} /><div style={{ position: 'absolute', left: 0, right: 0, top: 78, textAlign: 'center' }}>
    <Rv p={tp} hold dy={24}><Hd s={124} c={INK} style={{ lineHeight: 1.15 }}>శ్వేత పత్రం</Hd></Rv><div style={{ width: 330, height: 6, background: C.gold, margin: '14px auto 30px' }} /><Ui s={52} c={INK_SOFT} w={700}>బ్యాంకుల్లో పెట్టుబడులు,<br />బంగారం డిపాజిట్లు</Ui>
    <Hd s={76} c={C.red} style={{ marginTop: 40 }}><Mark p={hl}>2022 నవంబరు 5</Mark></Hd></div></Sheet>
);
const paper: Scene = ({ t, d, T, on }) => {
  const p = on('sfx_paper', 0.8, -0.1), e = easeOut(p), sh = smooth(p), it = (k: string, pic: Pic, txt: string, i: number) => { const gone = clamp(1 - sh * 5) + clamp((sh - 0.86) / 0.14); return <div style={{ position: 'absolute', left: lerp(280 + i * 760, 96, sh), top: lerp(330, 318 + i * 290, sh), width: 620, textAlign: 'center', transform: `scale(${lerp(1, 0.62, sh)}) translateY(${5 * Math.sin(T * 0.8 + i * 2)}px)`, transformOrigin: '0 0' }}><div style={{ marginLeft: 150 }}><Draw k={pic} s={320} p={on(k, 0.6)} fill={on(k, 5, 0.3)} /></div><div style={{ marginTop: 26 }}><Chip p={on(k, 0.5, 0.15)} s={62} style={{ opacity: clamp(on(k, 0.4, 0.15)) * gone }}>{txt}</Chip></div></div>; };
  return <>
    <Daylight T={T} dim={0.14} />
    {it('a', 'bank', 'పెట్టుబడులు', 0)}{it('b', 'bars', 'బంగారం డిపాజిట్లు', 1)}
    <Box x={0} y={826} w={W} style={{ textAlign: 'center' }}><Rv p={Math.min(on('ask', 0.5), 1 - on('sfx_paper', 0.35, -0.65))}><Hd s={84} style={{ textShadow: shadow }}>దేవస్థానం ఏం చెప్పింది?</Hd></Rv></Box>
    {p > 0 && <div style={{ position: 'absolute', left: 760, top: 292, transform: `translateY(${(1 - e) * 700}px) rotate(${lerp(8, -0.8, e)}deg) scale(${1 + 0.01 * (t / d)})` }}><WhitePaper hl={on('sfx_paper', 0.8, 0.7)} tp={on('white', 0.5)} /></div>}
    <YearRibbon at={2022} from={2014} appear={clamp((t - 0.1) / 0.5)} p={on('year', 1.5)} y={136} />
  </>;
};
/** Inside the white paper: the table of investments lies under the lens, and the line that is read out is lit. */
const HEAPS: [number, number, number][] = [[1500, 960, 150], [1640, 900, 138], [1760, 985, 156], [1395, 1035, 132], [1590, 1050, 144], [1850, 890, 128], [1730, 1080, 140]];
const bank: Scene = ({ t, d, T, on }) => {
  const n = on('n', 2.2), g = lerp(easeOut(n), n, 0.5), hl = smooth(on('cap', 0.8)), k = t / d;
  const other = (seed: number, w: number) => <div style={{ height: 74, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `2px solid ${RULE}`, padding: '0 40px' }}><Print w={w} rows={1} seed={seed} lh={16} th={12} /><Print w={210} rows={1} seed={seed + 5} lh={16} th={12} /></div>;
  return <>
    <Daylight T={T} dim={0.2} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.05 * smooth(k)}) rotate(${lerp(-0.9, -0.3, k)}deg)`, transformOrigin: '55% 60%' }}>
      <div style={{ position: 'absolute', left: 120, top: 138 }}><Sheet w={1680} h={1040} white>
        <div style={{ position: 'absolute', left: 60, top: 34 }}><Draw k="bank" s={210} p={clamp((t + 0.2) / 0.5)} fill={0.15 + 0.85 * g} /></div>
        <div style={{ position: 'absolute', left: 310, top: 30 }}><Hd s={92} c={INK} style={{ lineHeight: 1.25, whiteSpace: 'nowrap' }}>బ్యాంకుల్లో పెట్టుబడులు</Hd>
          <Rv p={on('date', 0.5)} dx={-20} dy={0} hold><Ui s={60} c={C.red} w={800} style={{ marginTop: 18 }}>2022 సెప్టెంబరు 30 నాటికి</Ui></Rv></div>
        <div style={{ position: 'absolute', left: 60, right: 60, top: 268, borderTop: `5px solid ${INK}` }}>
          {other(61, 560)}{other(62, 690)}
          <div style={{ position: 'relative', height: 236, borderBottom: `2px solid ${RULE}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 40px' }}>
            <div style={{ position: 'absolute', left: 0, top: 8, bottom: 8, width: `${100 * hl}%`, borderRadius: 8, background: 'linear-gradient(180deg,#FFE79A,#FFD35C)' }} />
            <Ui s={76} c={INK} w={800} style={{ position: 'relative', whiteSpace: 'nowrap' }}>పెట్టుబడులు</Ui>
            <div style={{ position: 'relative', whiteSpace: 'nowrap', opacity: clamp(n * 8), display: 'flex', alignItems: 'baseline', gap: 26 }}><Hd s={176} c={INK} style={{ lineHeight: 1.2 }}>₹{inr(Math.round(15938 * g))}</Hd><Hd s={92} c={INK} style={{ lineHeight: 1.2 }}>కోట్లు</Hd></div>
          </div>
          {other(63, 620)}{other(64, 480)}
        </div></Sheet></div>
      {HEAPS.map(([x, y, s], i) => <div key={i} style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, filter: 'drop-shadow(0 10px 8px rgba(40,20,4,0.5))', transform: `rotate(${i * 47}deg)` }}><PlainCoin d={s} /></div>)}
    </div>
  </>;
};
const gold: Scene = ({ t, d, T, on }) => {
  const n = on('n', 1.7), cam = handheld(camPath([{ t: 0, pos: [-0.3, 0.2, 0.62], look: [0.16, 0.07, 0], fov: 38 }, { t: d, pos: [0.16, 0.32, 0.66], look: [0.2, 0.09, 0], fov: 38 }], t), t, 0.2);
  return <>
    <Stage3D shadows {...DESK_STAGE} q={0.6} envRot={t * 9} cam={cam}><DeskTop t={T} era="modern" things={false} day={0.9} lamp={0.35} lampBody={false} lampAt={[-0.5, 0, 0.2]} beam={0.4} /><GoldBars n={3 + 12 * ss(0, 3.4, t)} max={15} sheen={ss(3.4, 4.6, t)} position={[-0.02, 0.001, 0]} rotation={[0, 0.35, 0]} /></Stage3D>
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(14,9,5,0) 45%, rgba(14,9,5,0.72) 66%, rgba(14,9,5,0.8) 100%)' }} />
    <Box x={1060} y={230} w={800}>
      <Chip s={48} p={1}>2022 సెప్టెంబరు 30 నాటికి</Chip>
      <Rv p={clamp(t / 0.5)} hold style={{ marginTop: 36 }}><Hd s={72} style={{ textShadow: shadow }}>బంగారం డిపాజిట్లు</Hd></Rv>
      <div style={{ opacity: clamp(n * 8), whiteSpace: 'nowrap' }}><Hd s={190} c={C.goldHi} style={{ lineHeight: 1.15, textShadow: shadow }}>{inr(Math.round(10258 * easeOut(n)))}</Hd><Hd s={96} style={{ lineHeight: 1.2, textShadow: shadow }}>కిలోలు</Hd></div>
    </Box>
  </>;
};
const flow: Scene = ({ t, d, T, on }) => {
  const a = clamp((t + 0.15) / 0.5), l1 = on('mint', 1.0, -0.6), m = on('mint', 0.6), l2 = on('dep', 1.0, -0.7), v = on('dep', 0.6), yr = on('dep', 1.6, 0.2), CW = 480, CY = 300, AY = 520;
  // three cards on the desk: the next ones lie blank until the gold reaches them
  const card = (cx: number, p: number, rot: number, pic: React.ReactNode, txt: React.ReactNode) => <div style={{ position: 'absolute', left: cx - CW / 2, top: CY, transform: `rotate(${rot}deg) translateY(${-10 * Math.sin(Math.PI * clamp(p))}px)` }}><Sheet w={CW} h={600} white><div style={{ position: 'absolute', inset: 0, borderRadius: 5, background: 'linear-gradient(168deg,#EBDCB9,#D3BE93)', opacity: 1 - clamp(p * 1.5) }} />
    <div style={{ position: 'absolute', inset: 18, border: `3px solid ${C.turmDeep}`, opacity: 0.25 + 0.55 * p, borderRadius: 4 }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 44, height: 350, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>{pic}</div>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 404, height: 170, display: 'flex', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}><Rv p={p} dy={16} hold><Hd s={62} c={INK} style={{ lineHeight: 1.25, whiteSpace: 'nowrap' }}>{txt}</Hd></Rv></div></Sheet></div>;
  const way = (x0: number, x1: number, p: number) => p <= 0 ? null : <g><path d={`M${x0} ${AY} Q${(x0 + x1) / 2} ${AY - 80} ${x1} ${AY}`} fill="none" stroke="#FFF3D2" strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray="1.001" strokeDashoffset={1 - smooth(p)} />
    {p >= 1 && <path d={`M${x1 - 32} ${AY - 34} L${x1 + 2} ${AY + 2} L${x1 - 42} ${AY + 10}`} fill="none" stroke="#FFF3D2" strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />}
    {p >= 1 && [0, 1].map((i) => { const u = (T * 0.45 + i / 2) % 1, w = 1 - u, x = w * w * x0 + 2 * w * u * (x0 + x1) / 2 + u * u * x1, y = w * w * AY + 2 * w * u * (AY - 80) + u * u * AY; return <g key={i} opacity={Math.sin(Math.PI * u)}><circle cx={x} cy={y} r={19} fill="#EDB948" stroke="#6E430F" strokeWidth={3} /><circle cx={x} cy={y} r={10} fill="none" stroke="#8E5F10" strokeWidth={2.4} /></g>; })}</g>;
  return <>
    <Daylight T={T} dim={0.2} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.025 * (t / d)})`, transformOrigin: '50% 58%' }}>
      <Box x={0} y={150} w={W} style={{ textAlign: 'center' }}><Rv p={a}><Hd s={86} c={C.goldHi} style={{ textShadow: shadow }}>హుండీలో వచ్చిన బంగారం</Hd></Rv></Box>
      {card(330, a, -1.1, <Draw k="hundi" s={330} p={a} />, 'హుండీ')}
      {card(960, m, 0.6, <Draw k="mint" s={330} p={m} />, 'ప్రభుత్వ టంకశాల')}
      {card(1590, v, -0.5, <div style={{ position: 'relative', width: 340, height: 340 }}><svg width={340} height={340} viewBox="-165 -165 330 330" style={{ position: 'absolute', left: 0, top: 0 }}>{Array.from({ length: 12 }, (_, i) => { const a0 = (i / 12) * 6.283 - 1.57 + 0.04, a1 = ((i + 1) / 12) * 6.283 - 1.57 - 0.04, q = clamp(yr * 12 - i); return <path key={i} d={`M${Math.cos(a0) * 146} ${Math.sin(a0) * 146} A146 146 0 0 1 ${Math.cos(a1) * 146} ${Math.sin(a1) * 146}`} fill="none" stroke={q > 0 ? '#D29A2C' : 'rgba(27,39,64,0.18)'} strokeWidth={22} opacity={v} />; })}</svg><div style={{ position: 'absolute', left: 74, top: 70 }}><Draw k="safe" s={192} p={v} /></div></div>, <>12 ఏళ్ల<br />డిపాజిట్ పథకం</>)}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>{way(584, 704, l1)}{way(1214, 1334, l2)}</svg>
    </div>
  </>;
};
const after: Scene = ({ t, d, T, on }) => (
  <>
    <Daylight T={T} dim={0.16} />
    <div style={{ position: 'absolute', left: 80, top: 236, transform: `rotate(${-2.4 + 0.5 * (t / d)}deg) scale(${0.96 + 0.03 * (t / d)})` }}><WhitePaper hl={1} /></div>
    <Paper x={900} y={210} w={960} p={clamp((t - 0.1) / 0.5)} from="R" pad="36px 48px 26px"><Ui s={48} c={C.red} w={800}>తర్వాతి మొత్తాలు</Ui>
      <Rv p={on('own', 0.5)} dy={16} hold><Bd s={62} c={INK} w={700} style={{ marginTop: 14 }}>దేవస్థానం సొంత ప్రకటన</Bd></Rv></Paper>
    <Box x={900} y={525}><Tag k="unk" p={on('nf', 0.4)} s={68} /></Box>
    <Box x={900} y={710}><Chip p={on('not', 0.5)} s={76} c={C.goldHi}>ప్రకటన లేదని కాదు</Chip></Box>
  </>
);

export const SCENES: Record<string, Scene> = { third, opening, total, sheets, income, spending, sums, search, ordinary, closed, two, leela, asked, cutting, letter, paper, bank, gold, flow, after };
const BUDT = 'దేవస్థానం ప్రకటన · 2026 ఫిబ్రవరి 28', BUD = 'బడ్జెట్ అంచనాలు 2026-27 · డెక్కన్ క్రానికల్, 2026 ఫిబ్రవరి 28', BUD2 = 'పద్దులు: డెక్కన్ క్రానికల్, 2026 ఫిబ్రవరి 28 · ది హన్స్ ఇండియా, 2026 మార్చి 1';
const RTI = 'డెక్కన్ క్రానికల్, 2014 డిసెంబరు 14 · సాక్షి పోస్ట్, 2014 డిసెంబరు 13', WP = 'దేవస్థానం శ్వేత పత్రం · 2022 నవంబరు 5';
export const META: Record<string, SceneMeta> = {
  third: {}, opening: { recon: true, src: BUDT }, total: { src: BUDT }, sheets: { src: BUD }, income: { src: BUD }, spending: { src: BUD, nofade: true }, sums: { src: BUD }, search: { src: BUD2 }, ordinary: { src: BUD, nofade: true },
  closed: { src: BUD2 }, two: { story: true }, leela: { story: true }, asked: { recon: true, nofade: true }, cutting: { src: RTI }, letter: { src: RTI }, paper: { src: WP }, bank: { src: WP }, gold: { recon: true, src: WP }, flow: { src: WP }, after: { src: WP },
};
