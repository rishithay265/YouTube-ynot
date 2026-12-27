import React from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Scene, SceneMeta } from '../shell';
import { since } from '../shell';
import { Art, Bd, Box, C, Chip, Compare, DateStamp, DocCard, FONT, Ground, H, Hd, Lower, Mark, Paper, Quote, Rv, Stamp, Tag, Ui, W, YearRibbon, backOut, clamp, easeOut, lerp, shadow, smooth } from '../kit';
import { Block, ContactShadow, Copies, Cyl, Dust, Floor, LampLight, Panel as Panel3, Stage3D, camPath, handheld, mat, mix, rng, ss, type Cam as Cam3 } from '../three/base';
import { TREASURY, TREASURY_STAGE, Treasury } from '../three/sets';
import { ClothBundle, Diya, IronChest, Key, KeyPair, NewTeakChest, Padlock, SteelCupboard, TRAY_Y, VelvetTray, WoodChest, WoodCupboard, keyholeAt, lockLength, type PadlockProps } from '../three/props';

// Segment 05, paragraphs 41..48: 2024, the day the inner room was opened, and the keys that did not fit.
type V3 = [number, number, number];
const DEG = Math.PI / 180;

/** Where a point of the 3D shot lands on the 1920 x 1080 frame, so that 2D labels can follow it. */
const project = (cam: Cam3, p: V3): [number, number] => {
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
  const f = unit(sub(cam.look as V3, cam.pos as V3)), r = unit([-f[2], 0, f[0]]);
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = sub(p, cam.pos as V3), z = dot(d, f), k = H / 2 / Math.tan(((cam.fov ?? 40) * DEG) / 2) / z;
  return [W / 2 + dot(d, r) * k, H / 2 - dot(d, u) * k];
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const GOLD_LINE = 'rgba(231,178,74,0.7)';

// ── small 2D parts ───────────────────────────────────────────────────────────────────────────────────────────────────
/** A short stretch of the years 2018..2024 with a marker (the film's ribbon has no 2023). */
const Years: React.FC<{ v: number; appear?: number }> = ({ v, appear = 1 }) => {
  const w = 1500, x0 = 100, step = (w - 200) / 6, px = (y: number) => x0 + (y - 2018) * step;
  return (
    <div style={{ position: 'absolute', left: 210, top: 136, width: w, height: 112, borderRadius: 18, background: 'rgba(24,14,8,0.94)', border: `1.5px solid ${GOLD_LINE}`, boxShadow: '0 14px 36px rgba(0,0,0,0.5)', opacity: clamp(appear * 1.5), transform: `translateY(${(1 - easeOut(appear)) * -30}px)` }}>
      <div style={{ position: 'absolute', left: x0, top: 82, width: w - 200, height: 3, background: 'rgba(255,246,226,0.28)' }} />
      <div style={{ position: 'absolute', left: x0, top: 82, width: px(v) - x0, height: 3, background: C.gold }} />
      {[2018, 2019, 2020, 2021, 2022, 2023, 2024].map((y) => {
        const k = smooth(clamp(1 - Math.abs(y - v))), big = y === 2018 || y >= 2023;
        return <React.Fragment key={y}>
          <div style={{ position: 'absolute', left: px(y) - 90, top: 12 - 5 * k, width: 180, textAlign: 'center', fontFamily: FONT.ui, fontWeight: 800, fontSize: lerp(big ? 34 : 27, 52, k), lineHeight: 1.2, color: k > 0.5 ? C.goldHi : `rgba(255,246,226,${big ? 0.85 : 0.42})` }}>{y}</div>
          <div style={{ position: 'absolute', left: px(y) - 1.5, top: 75, width: 3, height: 17, background: y <= v ? C.gold : 'rgba(255,246,226,0.45)' }} />
        </React.Fragment>;
      })}
      <div style={{ position: 'absolute', left: px(v) - 13, top: 70.5, width: 26, height: 26, background: C.goldHi, transform: 'rotate(45deg)', borderRadius: 4, boxShadow: '0 0 22px rgba(255,205,100,0.95), 0 0 0 4px rgba(24,14,8,0.9)' }} />
    </div>
  );
};
/** A label that points at a place of a 3D shot. */
const Pin: React.FC<{ p: number; at: [number, number]; to: [number, number]; s?: number; c?: string; anchor?: 'l' | 'r' | 'c'; children: React.ReactNode }> = ({ p, at, to, s = 42, c = C.cream, anchor = 'l', children }) => {
  if (p <= 0) return null;
  const e = easeOut(p);
  return <>
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
      <line x1={at[0]} y1={at[1]} x2={lerp(at[0], to[0], e)} y2={lerp(at[1], to[1], e)} stroke="rgba(20,10,4,0.75)" strokeWidth={9} strokeLinecap="round" />
      <line x1={at[0]} y1={at[1]} x2={lerp(at[0], to[0], e)} y2={lerp(at[1], to[1], e)} stroke={C.goldHi} strokeWidth={4} strokeLinecap="round" />
      <circle cx={at[0]} cy={at[1]} r={10 * backOut(p)} fill={C.goldHi} stroke="rgba(20,10,4,0.8)" strokeWidth={4} />
    </svg>
    <div style={{ position: 'absolute', left: to[0], top: to[1], transform: `translate(${anchor === 'l' ? '0' : anchor === 'r' ? '-100%' : '-50%'}, -50%)`, whiteSpace: 'nowrap' }}><Chip p={clamp(p * 1.6 - 0.6)} s={s} c={c}>{children}</Chip></div>
  </>;
};
/** A counter tile for the lock and key numbers. */
const Tile: React.FC<{ p: number; n: string; label: string; c?: string }> = ({ p, n, label, c = C.goldHi }) => p <= 0 ? null : (
  <div style={{ display: 'flex', alignItems: 'center', gap: 28, height: 168, width: 520, boxSizing: 'border-box', padding: '0 34px', borderRadius: 18, background: 'rgba(24,14,8,0.86)', border: `2px solid ${GOLD_LINE}`, borderLeft: `12px solid ${c}`, boxShadow: '0 16px 40px rgba(0,0,0,0.55)', opacity: clamp(p * 1.8), transform: `translateX(${(1 - easeOut(p)) * -60}px)` }}>
    <div style={{ width: 100, textAlign: 'center', fontFamily: FONT.ui, fontWeight: 800, fontSize: 142, lineHeight: '168px', color: c, transform: `scale(${backOut(p)})`, marginTop: 34 }}>{n}</div>
    <div style={{ fontFamily: FONT.head, fontSize: 56, lineHeight: 1.3, color: C.cream, whiteSpace: 'nowrap', marginTop: -20 }}>{label}</div>
  </div>
);
const Cross: React.FC<{ p: number; at: [number, number]; s?: number }> = ({ p, at, s = 110 }) => p <= 0 ? null : (
  <svg width={s} height={s} viewBox="0 0 100 100" style={{ position: 'absolute', left: at[0] - s / 2, top: at[1] - s / 2, filter: 'drop-shadow(0 5px 10px rgba(0,0,0,0.75))' }}>
    <circle cx={50} cy={50} r={44 * backOut(clamp(p * 1.5))} fill={C.red} stroke={C.cream} strokeWidth={5} />
    <path d="M32 32 L68 68" stroke={C.cream} strokeWidth={11} strokeLinecap="round" strokeDasharray={60} strokeDashoffset={60 * (1 - clamp(p * 2 - 0.5))} />
    <path d="M68 32 L32 68" stroke={C.cream} strokeWidth={11} strokeLinecap="round" strokeDasharray={60} strokeDashoffset={60 * (1 - clamp(p * 2 - 1))} />
  </svg>
);

// ── p41 the court order, the committees ──────────────────────────────────────────────────────────────────────────────
const order: Scene = ({ t, d, on }) => (
  <>
    <Art id="10_court" from={[0.47, 0.5, 1.08]} to={[0.42, 0.42, 1.26]} u={t / d} ease dim={0.04 + 0.2 * on('sfx_paper')} />
    <Years appear={t / 0.6} v={lerp(2018, 2023, smooth(on('five', 1.7)))} />
    <DocCard p={on('sfx_paper', 0.6)} x={860} y={330} w={990} s={50} rot={-0.6 + 0.05 * t} from="R" kicker="2023 సెప్టెంబరు 29" title="ఒడిశా హైకోర్టు ఆదేశం" lines={['నగల లెక్కను పర్యవేక్షించడానికి', 'ఉన్నత స్థాయి కమిటీ వేయండి']} lp={[on('ask'), on('hl')]} hl={1} hlP={on('hl', 0.8, 0.3)}>
      <div style={{ position: 'absolute', right: 44, top: 40 }}><Stamp low p={on('sfx_stamp', 0.3)} s={46}>రాష్ట్ర ప్రభుత్వానికి</Stamp></div>
    </DocCard>
  </>
);

/** The committee table from above. Chairs only: nobody is drawn. */
const TableTop: React.FC<{ p: number; n: number; seats: number; t: number }> = ({ p, n, seats, t }) => (
  <svg width={860} height={600} viewBox="-430 -300 860 600" style={{ overflow: 'visible', opacity: clamp(p * 1.6), transform: `scale(${0.86 + 0.14 * easeOut(p)}) rotate(${-1.5 + 0.25 * t}deg)` }}>
    <defs>
      <radialGradient id="s5wood" cx="0.4" cy="0.3" r="0.9"><stop offset="0" stopColor="#a5673a" /><stop offset="1" stopColor="#5a3018" /></radialGradient>
      <linearGradient id="s5seat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffdf95" /><stop offset="1" stopColor="#c98a2e" /></linearGradient>
      <linearGradient id="s5chair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e4513e" /><stop offset="1" stopColor="#8f1b14" /></linearGradient>
    </defs>
    <ellipse cx={8} cy={20} rx={292} ry={158} fill="rgba(0,0,0,0.45)" />
    <ellipse rx={285} ry={150} fill="url(#s5wood)" stroke="#e7b24a" strokeWidth={4} />
    {[0.86, 0.66, 0.44].map((k) => <ellipse key={k} rx={285 * k} ry={150 * k} fill="none" stroke="rgba(40,18,6,0.28)" strokeWidth={3} />)}
    {Array.from({ length: seats }, (_, i) => {
      const a = -Math.PI / 2 + (i / seats) * Math.PI * 2, q = clamp(n - i), x = Math.cos(a) * 368, y = Math.sin(a) * 232, r = i === 0 ? 47 : 36;
      return <g key={i} transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * backOut(q)})`} opacity={0.18 + 0.82 * q}>
        <ellipse cx={3} cy={9} rx={r} ry={r} fill="rgba(0,0,0,0.4)" />
        <path d={`M ${-r} 0 A ${r} ${r} 0 1 1 ${r} 0 V ${r * 0.62} Q ${r} ${r} ${r * 0.62} ${r} H ${-r * 0.62} Q ${-r} ${r} ${-r} ${r * 0.62} Z`} transform={`rotate(${(a * 180) / Math.PI + 90})`} fill={i === 0 ? 'url(#s5chair)' : 'url(#s5seat)'} stroke="#2a1609" strokeWidth={3} />
        <circle r={r * 0.52} fill="rgba(40,18,6,0.28)" />
      </g>;
    })}
    <g opacity={1 - clamp(n - 1)}><rect x={-46} y={-32} width={92} height={64} rx={4} fill="#f7ecd2" transform="rotate(-7)" />{[-14, 0, 14].map((y) => <path key={y} d={`M-30 ${y} H${y === 14 ? 6 : 30}`} transform="rotate(-7)" stroke="#8a6c4a" strokeWidth={4} />)}</g>
  </svg>
);
const committee: Scene = ({ t, T, on }) => {
  const r = smooth(on('replace', 0.8)), n = 1 * on('head', 0.4) + 15 * on('sixteen', 1.5);
  return <>
    <Ground t={T} tone="teak" lx={0.7} ly={0.5} />
    <Years v={lerp(2023, 2024.5 - 0.5, smooth(on('y2024', 1.1)))} />
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `translate(${-40 * r}px, ${-30 * r}px) scale(${1 - 0.18 * r})`, transformOrigin: '8% 38%', opacity: 1 - 0.45 * r, filter: `grayscale(${r * 0.8})` }}>
      <Paper x={150} y={lerp(390, 330, r)} w={lerp(1090, 860, r)} p={clamp((t - 0.1) / 0.6)} pad="40px 50px" rot={-0.8}>
        <Ui s={36} c={C.red} w={800}>మొదటి కమిటీ</Ui>
        <Hd s={lerp(84, 64, r)} c={C.ink} style={{ marginBottom: 14 }}>అధ్యక్షత</Hd>
        <Rv p={on('first')} dy={16} hold><Bd s={lerp(60, 48, r)} w={700}>విశ్రాంత <Mark p={on('first', 0.7, 0.3)}>సుప్రీంకోర్టు</Mark> న్యాయమూర్తి</Bd></Rv>
      </Paper>
    </div>
    {r < 1 && <Box x={1370} y={400} style={{ opacity: clamp((t - 0.5) / 0.6) * (1 - r), transform: `translateY(${8 * Math.sin(T * 0.8)}px)` }}>
      <svg width={380} height={420} viewBox="0 0 380 420"><g fill="none" stroke={C.gold} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round"><path d="M190 40 V350 M110 370 H270 M70 95 H310" /><path d={`M70 95 L20 ${230} H120 Z M310 95 L260 230 H360 Z`} /><path d="M20 230 Q70 285 120 230 M260 230 Q310 285 360 230" fill="rgba(231,178,74,0.25)" /><circle cx={190} cy={40} r={14} fill={C.gold} /></g></svg>
    </Box>}
    {r > 0 && <>
      <Box x={990} y={300}><TableTop p={r} n={n} seats={16} t={t} /></Box>
      <Paper x={110} y={600} w={860} p={on('head', 0.5)} from="L" pad="30px 44px" rot={0.5}>
        <Ui s={36} c={C.red} w={800}>కొత్త కమిటీ · 2024 జూలై</Ui>
        <Bd s={46} w={700}>అధ్యక్షత: విశ్రాంత <Mark p={on('head', 0.7, 0.4)}>హైకోర్టు</Mark> న్యాయమూర్తి</Bd>
      </Paper>
      {on('sixteen') > 0 && <Box x={990} y={500} w={860} style={{ textAlign: 'center' }}><span style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: 150, lineHeight: 1.1, color: C.cream, textShadow: shadow }}>{Math.max(1, Math.round(n))}</span><span style={{ fontFamily: FONT.head, fontSize: 60, color: C.goldHi, textShadow: shadow, marginLeft: 18 }}>సభ్యులు</span></Box>}
    </>}
  </>;
};

// ── p42 the date ─────────────────────────────────────────────────────────────────────────────────────────────────────
const WD = ['సో', 'మం', 'బు', 'గు', 'శు', 'శ', 'ఆ'];
const calendar: Scene = ({ t, d, on }) => {
  const cw = 122, ch = 96, band = smooth(on('gundicha', 2.6)), ring = on('sfx_draw', 0.7), pos = (n: number) => [((n - 1) % 7) * cw, Math.floor((n - 1) / 7) * ch];
  const cell = (n: number) => { const [x, y] = pos(n), hit = n === 7 ? on('seven', 0.4) : 0, inB = n >= 7 && n <= 14 ? clamp(band * 9 - (n - 7)) : 0;
    return <React.Fragment key={n}>
      {inB > 0 && <div style={{ position: 'absolute', left: x + 3, top: y + 6, width: (cw - 6) * inB, height: ch - 12, background: 'rgba(231,178,74,0.36)', borderRadius: 8 }} />}
      {hit > 0 && <div style={{ position: 'absolute', left: x + 10, top: y + 7, width: cw - 20, height: ch - 14, borderRadius: 14, background: C.red, transform: `scale(${backOut(hit)})` }} />}
      <div style={{ position: 'absolute', left: x, top: y, width: cw, height: ch, textAlign: 'center', fontFamily: FONT.ui, fontWeight: 800, fontSize: n === 14 ? 50 + 16 * smooth(ring) : 50, lineHeight: `${ch + 12}px`, color: hit > 0.4 ? '#fff' : n % 7 === 0 ? C.red : C.ink }}>{n}</div>
    </React.Fragment>; };
  return <>
    <div style={{ position: 'absolute', left: -290, top: 0, width: W, height: H, overflow: 'hidden' }}><Art id="09_rath" from={[0.57, 0.49, 1.12]} to={[0.58, 0.53, 1.2]} u={t / d} vig={0} /></div>
    <div style={{ position: 'absolute', left: W - 290, top: 0, width: W, height: H, overflow: 'hidden', transform: 'scaleX(-1)' }}><Art id="09_rath" from={[0.57, 0.49, 1.12]} to={[0.58, 0.53, 1.2]} u={t / d} vig={0} /></div>
    <Paper x={930} y={124} w={934} h={736} p={clamp((t - 0.35) / 0.6)} pad="24px 40px" from="R" rot={0.4}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: `4px solid ${C.red}` }}><Hd s={72} c={C.ink}>జూలై</Hd><Ui s={60} c={C.red} w={800}>2024</Ui></div>
      <div style={{ position: 'relative', height: 48, marginTop: 14 }}>{WD.map((x, i) => <div key={x} style={{ position: 'absolute', left: i * cw, width: cw, textAlign: 'center', fontFamily: FONT.ui, fontWeight: 700, fontSize: 36, lineHeight: '48px', color: i === 6 ? C.red : C.inkSoft }}>{x}</div>)}</div>
      <div style={{ position: 'relative', height: ch * 5, marginTop: 6 }}>
        {Array.from({ length: 31 }, (_, i) => cell(i + 1))}
        {ring > 0 && <svg width={260} height={200} viewBox="0 0 260 200" style={{ position: 'absolute', left: pos(14)[0] + cw / 2 - 130, top: pos(14)[1] + ch / 2 - 101, overflow: 'visible' }}><path transform="translate(26 17) scale(0.8)" d="M190 48 C 130 22, 58 46, 56 100 C 54 156, 126 172, 176 150 C 222 128, 218 66, 160 42" fill="none" stroke={C.red} strokeWidth={9} strokeLinecap="round" strokeDasharray={470} strokeDashoffset={470 * (1 - smooth(ring))} /></svg>}
      </div>
    </Paper>
    <Lower p={Math.min(on('seven', 0.6), 1 - on('away', 0.3))} title="జూలై 7 · రథయాత్ర" y={930} />
    <Lower p={Math.min(on('away', 0.6, 0.15), 1 - on('sfx_draw', 0.3))} title="ఆ వారం స్వాములు గుండిచా ఆలయంలో" y={930} s={44} />
    <Lower p={on('sfx_draw', 0.6, 0.3)} title="కమిటీ ఎంచుకున్న రోజు: జూలై 14" y={930} />
  </>;
};

const DatePad: React.FC<{ year: number; reel?: number; glow?: number; tone?: string }> = ({ year, glow = 0, tone = C.red }) => {
  const f = year - Math.floor(year), y0 = Math.floor(year);
  return <div style={{ position: 'relative', width: 620, height: 500, borderRadius: 14, background: `linear-gradient(180deg, ${C.paper}, ${C.paper2})`, boxShadow: `0 30px 70px rgba(0,0,0,0.6), 0 0 ${80 * glow}px rgba(255,205,100,${0.85 * glow})`, overflow: 'hidden' }}>
    <div style={{ position: 'relative', height: 150, background: tone, overflow: 'hidden' }}>
      {[0, 1].map((k) => <div key={k} style={{ position: 'absolute', left: 0, width: '100%', top: (k - f) * -150, height: 150, textAlign: 'center', fontFamily: FONT.ui, fontWeight: 800, fontSize: 124, lineHeight: '172px', color: '#fff' }}>{y0 + k}</div>)}
    </div>
    {[90, 510].map((x) => <div key={x} style={{ position: 'absolute', left: x, top: -14, width: 22, height: 52, borderRadius: 11, background: 'linear-gradient(90deg,#8d8a84,#f3f0e8,#77746e)' }} />)}
    <div style={{ textAlign: 'center', fontFamily: FONT.head, fontSize: 96, lineHeight: 1.25, color: C.ink, marginTop: 14 }}>జూలై</div>
    <div style={{ textAlign: 'center', fontFamily: FONT.ui, fontWeight: 800, fontSize: 210, lineHeight: 1, color: C.red, marginTop: 6 }}>14</div>
  </div>;
};
const sameDate: Scene = ({ t, T, on }) => {
  const b = smooth(on('back', 1.7)), g = on('same', 0.5), up = smooth(on('q1', 0.6, -0.25)), lastOut = 1 - on('q1', 0.22, -0.3);
  const cx = lerp(650, 1060, b), lx = lerp(650, 240, b), ty = lerp(190, 140, up), sc = lerp(1, 0.86, up), bob = 4 * Math.sin(T * 0.9);
  return <>
    <Ground t={T} tone="night" lx={0.5} ly={0.35} />
    {b > 0 && <div style={{ position: 'absolute', left: lx, top: ty - bob, transform: `rotate(${-1.6 * b}deg) scale(${sc})`, transformOrigin: '50% 0' }}><DatePad year={lerp(2024, 1985, b)} glow={g} tone="#6b4526" /></div>}
    <div style={{ position: 'absolute', left: cx, top: ty + bob, transform: `rotate(${1.2 * b}deg) scale(${(0.94 + 0.06 * easeOut(t / 0.6)) * sc})`, transformOrigin: '50% 0', opacity: clamp(t / 0.3) }}><DatePad year={2024} glow={g} /></div>
    {b > 0.6 && <Box x={760} y={lerp(700, 584, up)} w={400} style={{ textAlign: 'center', opacity: clamp((b - 0.6) * 4), zIndex: 2 }}><Chip s={66} c={C.goldHi} style={{ fontFamily: FONT.head, padding: '10px 34px 4px' }}>39 ఏళ్ల క్రితం</Chip></Box>}
    {lastOut > 0 && <Box x={0} y={830} w={W} style={{ textAlign: 'center', opacity: lastOut }}><Chip p={on('last')} s={48}>లోపలి గది చివరిసారి తెరిచిన రోజు</Chip></Box>}
    {up > 0 && <Box x={0} y={710} w={W} style={{ display: 'flex', justifyContent: 'center', gap: 50 }}>
      <Chip p={on('q1', 0.4, 0.25)} s={52} hold>కావాలని ఎంచుకున్నదా?</Chip><Chip p={on('q2', 0.5)} s={52} hold>అనుకోకుండా కలిసి వచ్చిందా?</Chip></Box>}
    <Box x={0} y={850} w={W} style={{ textAlign: 'center' }}><div style={{ display: 'inline-block' }}><Tag k="unk" label="మాకు తెలియదు" p={on('unk', 0.25)} s={50} /></div></Box>
  </>;
};

// ── p43 the preparation ──────────────────────────────────────────────────────────────────────────────────────────────
const leaf: Scene = ({ t, d, T, on }) => {
  const v = (i: number) => backOut(clamp(on('veg', 1.0) * 2.4 - i * 0.28));
  const heap = (x: number, y: number, rx: number, ry: number, a: string, b: string, i: number, seed: number) => {
    const r = rng(seed);
    return <g key={i} transform={`translate(${x} ${y}) scale(${v(i)})`}><ellipse cx={5} cy={12} rx={rx * 1.04} ry={ry * 0.98} fill="rgba(10,30,8,0.38)" /><ellipse rx={rx} ry={ry} fill={`url(#${a})`} />
      {Array.from({ length: 80 }, (_, k) => { const q = Math.sqrt(r()) * 0.92, z = r() * 6.28; return <ellipse key={k} cx={Math.cos(z) * rx * q} cy={Math.sin(z) * ry * q} rx={rx * 0.055} ry={rx * 0.022} fill={b} opacity={0.35 + r() * 0.5} transform={`rotate(${r() * 180} ${Math.cos(z) * rx * q} ${Math.sin(z) * ry * q})`} />; })}</g>;
  };
  return <>
    <Ground t={T} tone="desk" lx={0.7} ly={0.3} />
    <Box x={760} y={140} style={{ transform: `scale(${1 + 0.05 * (t / d)}) rotate(${-5 + 1.6 * (t / d)}deg)`, opacity: clamp(t / 0.4) }}>
      <svg width={1120} height={800} viewBox="0 0 1120 800" style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id="s5leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8fc25a" /><stop offset="0.5" stopColor="#4e8f35" /><stop offset="1" stopColor="#27601f" /></linearGradient>
          {[['s5rice', '#fffdf4', '#dccfae'], ['s5dal', '#f5c34a', '#c07a14'], ['s5greens', '#6b9a3a', '#274d16'], ['s5pump', '#f08a3c', '#a84312'], ['s5chut', '#f4efe2', '#bcb394']].map(([id, a, b]) => <radialGradient key={id} id={id} cx="0.38" cy="0.3" r="0.8"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></radialGradient>)}
        </defs>
        <path d="M30 420 C 130 130, 520 70, 860 170 C 1010 215, 1080 310, 1100 410 C 1060 560, 880 680, 600 700 C 300 715, 90 610, 30 420 Z" fill="rgba(0,0,0,0.45)" transform="translate(16 26)" />
        <path d="M30 420 C 130 130, 520 70, 860 170 C 1010 215, 1080 310, 1100 410 C 1060 560, 880 680, 600 700 C 300 715, 90 610, 30 420 Z" fill="url(#s5leaf)" stroke="#c9dd8c" strokeWidth={4} />
        <clipPath id="s5lc"><path d="M30 420 C 130 130, 520 70, 860 170 C 1010 215, 1080 310, 1100 410 C 1060 560, 880 680, 600 700 C 300 715, 90 610, 30 420 Z" /></clipPath>
        <g clipPath="url(#s5lc)">{Array.from({ length: 22 }, (_, i) => { const x = 110 + i * 43; return <path key={i} d={`M${x} 418 C ${x + 30} 330, ${x + 60} 260, ${x + 95} ${190 + Math.abs(i - 9) * 9} M${x} 424 C ${x + 30} 500, ${x + 60} 570, ${x + 85} ${655 - Math.abs(i - 9) * 9}`} fill="none" stroke="rgba(214,236,150,0.32)" strokeWidth={3} />; })}</g>
        <path d="M20 420 Q 560 408 1104 412" stroke="#d6ea9b" strokeWidth={11} fill="none" />
        {heap(560, 520, 190, 118, 's5rice', '#ffffff', 0, 3)}{heap(330, 300, 98, 66, 's5dal', '#ffe08a', 1, 5)}{heap(570, 262, 98, 66, 's5greens', '#a9cc6a', 2, 7)}{heap(800, 296, 96, 64, 's5pump', '#ffbb7a', 3, 9)}{heap(860, 500, 72, 50, 's5chut', '#ffffff', 4, 11)}
      </svg>
    </Box>
    <Box x={110} y={330} w={760}>
      <Rv p={clamp((t - 0.1) / 0.5)}><Ui s={46} c={C.goldHi} w={700} style={{ textShadow: shadow }}>లోపలికి వెళ్లే సభ్యులు</Ui></Rv>
      <Rv p={on('veg', 0.5)} hold><Hd s={124} style={{ textShadow: shadow }}>శాకాహారం</Hd></Rv>
      <div style={{ marginTop: 34 }}><Chip p={on('days')} s={50}>కొన్ని రోజులపాటు</Chip></div>
    </Box>
  </>;
};

/** A Kalinga style spire drawn with a few lines. x, y = middle of its foot. */
const Spire: React.FC<{ x: number; y: number; s: number; lit: number; flag?: boolean; T: number }> = ({ x, y, s, lit, flag, T }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={0} rx={150} ry={20} fill="rgba(60,30,10,0.35)" />
    <g stroke="#4a2612" strokeWidth={4} strokeLinejoin="round">
      <path d="M-128 0 V-88 L-116 -104 L-104 -112 L-92 -140 L-20 -140 V0 Z" fill="#c98f58" />
      <path d="M-74 0 C-74 -140, -66 -262, -36 -322 L36 -322 C66 -262, 74 -140, 74 0 Z" fill="#dba56a" />
      <path d="M-46 -4 C-46 -140, -38 -252, -22 -318 M46 -4 C46 -140, 38 -252, 22 -318 M-15 -4 V-320 M15 -4 V-320" fill="none" stroke="#94592c" strokeWidth={3} />
      {[-40, -80, -120, -160, -200, -240, -280].map((v) => <path key={v} d={`M${-73 - v * -0.04 + 11} ${v} H${73 + v * 0.04 + 1}`} stroke="rgba(110,60,26,0.5)" strokeWidth={2.5} />)}
      <ellipse cx={0} cy={-334} rx={48} ry={17} fill="#c98f58" /><path d="M-15 -348 Q0 -384 15 -348 Z" fill="#c98f58" /><path d="M0 -368 V-410" />
      <path d="M-26 0 V-56 A26 30 0 0 1 26 -56 V0 Z" fill={lit > 0 ? '#ffce6b' : '#3a1c0c'} />
    </g>
    {flag !== false && <path d={`M0 -408 Q 26 ${-418 + 5 * Math.sin(T * 3)} 58 ${-398 + 8 * Math.sin(T * 3 + 1)} L0 -384 Z`} fill={C.red} />}
    {lit > 0 && <circle cx={0} cy={-34} r={70} fill="rgba(255,190,80,0.35)" opacity={lit * (0.8 + 0.2 * Math.sin(T * 9))} />}
  </g>
);
const lokanath: Scene = ({ t, d, T, on }) => {
  // the painting is the Jagannath side; the smaller Lokanath temple stands on a card, and the garland travels from one to the other
  const r = smooth(on('puja', 0.95, -0.4)), a: [number, number] = [560, 640], b: [number, number] = [1235, 690], m0: [number, number] = [900, 900];
  const gp = [0, 1].map((k) => { const m = 1 - r; return m * m * a[k] + 2 * m * r * m0[k] + r * r * b[k]; });
  const way = `M${a[0]} ${a[1]} Q ${lerp(a[0], m0[0], r)} ${lerp(a[1], m0[1], r)} ${gp[0]} ${gp[1]}`; // only the part already travelled
  return <>
    <Art id="01_temple_dawn" from={[0.5, 0.5, 1.0]} to={[0.52, 0.52, 1.05]} u={t / d} scrim="L" scrimK={0.35} />
    <Paper x={130} y={300} w={560} h={520} p={clamp((t - 0.1) / 0.5)} from="L" rot={-1} pad="0">
      <svg width={560} height={420} viewBox="0 0 560 420" style={{ position: 'absolute', left: 0, top: 0 }}>
        <circle cx={280} cy={190} r={150} fill="#f8d79a" opacity={0.75} /><path d="M0 380 Q 280 352 560 380 V420 H0 Z" fill="#c29a5e" />
        <Spire x={290} y={384} s={0.86} lit={on('lok', 0.5)} T={T} />
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 416, textAlign: 'center' }}><Hd s={58} c={C.ink}>లోకనాథ ఆలయం</Hd></div>
    </Paper>
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
      {r > 0 && <g><path d={way} fill="none" stroke="rgba(255,246,226,0.9)" strokeWidth={20} strokeLinecap="round" /><path d={way} fill="none" stroke={C.red} strokeWidth={8} strokeLinecap="round" strokeDasharray="4 24" /></g>}
      {r > 0 && <g transform={`translate(${gp[0]} ${gp[1]}) scale(${1.1 * backOut(clamp(r * 6))})`}><circle r={58} fill="#fff6df" stroke={C.red} strokeWidth={6} />{Array.from({ length: 14 }, (_, i) => { const z = (i / 14) * 6.283 + T * 0.4; return <circle key={i} cx={Math.cos(z) * 34} cy={Math.sin(z) * 34} r={10} fill={i % 3 ? '#f08a1e' : '#ffd23e'} stroke="#a94c0a" strokeWidth={1.5} />; })}</g>}
    </svg>
    <Box x={1080} y={800} w={560} style={{ textAlign: 'center' }}><Chip p={clamp((t - 0.3) / 0.4)} s={48}>జగన్నాథ ఆలయం</Chip></Box>
    <Box x={130} y={160}><Chip p={on('puja')} s={54} c={C.goldHi}>సేవకులు పూజ చేశారు</Chip></Box>
  </>;
};

// A marigold: many small ruffled petals on a ball, merged once.
const flowerGeo = (() => { let g: THREE.BufferGeometry | null = null; return () => g ?? (g = (() => {
  const r = rng(12), parts: THREE.BufferGeometry[] = [], N = 74, up = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, a = i * 2.39996, q = Math.sqrt(1 - y * y), dir = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q);
    const s = new THREE.SphereGeometry(0.0062, 6, 5); s.scale(1.05, 0.55, 0.95 + r() * 0.35);
    s.applyQuaternion(new THREE.Quaternion().setFromAxisAngle(up, r() * 6.28)); s.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir)); s.translate(dir.x * 0.0125, dir.y * 0.0105, dir.z * 0.0125);
    const k = 0.72 + r() * 0.4, col = new Float32Array(s.attributes.position.count * 3).fill(k); s.setAttribute('color', new THREE.BufferAttribute(col, 3)); parts.push(s);
  }
  return mergeGeometries(parts);
})()); })();
const petalMat = (() => { const m: Record<string, THREE.Material> = {}; return (c: string) => m[c] ?? (m[c] = new THREE.MeshStandardMaterial({ color: c, vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.8 })); })();
const garlandAt = (() => { type It = { p: V3; r: V3; s: number }; let v: It[][] | null = null; return () => v ?? (v = (() => {
  const c = new THREE.CatmullRomCurve3([[0, 0, -0.105], [0.09, 0, -0.085], [0.125, 0, 0], [0.085, 0, 0.08], [0.02, 0, 0.13], [-0.02, 0, 0.13], [-0.085, 0, 0.08], [-0.125, 0, 0], [-0.09, 0, -0.085]].map((q) => new THREE.Vector3(...q)), true);
  const r = rng(5), n = 38, out: It[][] = [[], [], []];
  for (let i = 0; i < n; i++) { const q = c.getPointAt(i / n); out[i % 6 === 3 ? 2 : i % 2].push({ p: [q.x + (r() - 0.5) * 0.004, 0.016 + r() * 0.003, q.z + (r() - 0.5) * 0.004], r: [r() * 6, r() * 6, r() * 6], s: i % 6 === 3 ? 0.78 : 0.95 + r() * 0.18 }); }
  for (let i = 0; i < 9; i++) out[i % 2].push({ p: [(r() - 0.5) * 0.02, 0.015 + (i > 5 ? 0.02 : 0), 0.158 + (i % 6) * 0.011], r: [r() * 6, r() * 6, r() * 6], s: 0.8 }); // the tassel
  return out;
})()); })();
const garland: Scene = ({ t, d, on }) => {
  const cam = handheld(camPath([{ t: -1.2, pos: [-0.34, 0.42, 0.5], look: [-0.1, 0.0, 0.05], fov: 40 }, { t: d + 1, pos: [0.08, 0.28, 0.54], look: [-0.1, 0.01, 0.05] }], t), t, 0.2), G = garlandAt();
  const y = 0.012 + 0.13 * Math.pow(1 - clamp((t - 0.05) / 0.9), 2), r = rng(8), land = clamp((t - 0.95) / 0.35), sq = 1 - 0.05 * Math.sin(land * Math.PI);
  return <>
    <Stage3D cam={cam} shadows exposure={0.95} q={0.68}>
      <LampLight pos={[-0.42, 0.5, 0.05]} t={t} castShadow intensity={0.2} flame={false} color="#ffd6a4" />
      <Panel3 size={[4, 2]} mat="stone" position={[0, 0.6, -0.75]} receiveShadow />
      <Block size={[2.2, 0.04, 1.2]} mat="teak" r={0.004} position={[0, -0.02, 0]} receiveShadow />
      <Cyl radius={[0.2, 0.17]} height={0.01} mat="brass" seg={64} position={[0, 0.005, 0.03]} castShadow receiveShadow />
      <mesh position={[0, 0.012, 0.03]} rotation={[-Math.PI / 2, 0, 0]} material={mat('brass', { repeat: [8, 1] })} castShadow receiveShadow><torusGeometry args={[0.2, 0.0055, 12, 72]} /></mesh>
      <group position={[0, y, 0]} scale={[1, sq, 1]}>
        {G.map((it, i) => <Copies key={i} geometry={flowerGeo()} material={petalMat(['#e2540a', '#f59a0c', '#efe6cf'][i])} items={it} castShadow receiveShadow />)}
      </group>
      <Copies geometry={flowerGeo()} material={petalMat('#e2540a')} items={Array.from({ length: 14 }, () => { const a = r() * 6.28, q = 0.24 + r() * 0.16; return { p: [Math.cos(a) * q, 0.004, 0.03 + Math.sin(a) * q * 0.7] as V3, r: [r() * 6, r() * 6, 0] as V3, s: 0.28 + r() * 0.14 }; })} castShadow receiveShadow />
      <Diya t={t} lit={1} light={0.03} position={[0.27, 0, -0.1]} rotation={[0, -0.4, 0]} />
      <Diya t={t + 3} lit={1} light={0.02} seed={3} position={[-0.29, 0, 0.14]} rotation={[0, 0.7, 0]} />
      <Dust t={t} light={[0.27, 0.06, -0.1]} centre={[0, 0.2, -0.1]} size={[1.2, 0.5, 0.5]} count={60} mote={0.003} reach={0.4} />
    </Stage3D>
    <Lower p={clamp((t - 0.3) / 0.6)} title="ఆజ్ఞా మాల" sub="లోకనాథ ఆలయం నుంచి" y={330} s={62} />
    <Box x={90} y={800} style={{ display: 'flex', gap: 26, alignItems: 'center' }}><Chip p={on('means')} s={50}>స్వామి అనుమతిగా భావిస్తారు</Chip><Tag k="bel" p={on('means', 0.45, 0.4)} s={42} /></Box>
  </>;
};

// ── p44 the outer room ───────────────────────────────────────────────────────────────────────────────────────────────
const DL = TREASURY.doorLocks, GL = TREASURY.gateLocks, kh = keyholeAt();
const echo: Scene = ({ t, d }) => (
  <>
    <Stage3D {...TREASURY_STAGE} shadows q={0.6} cam={handheld(camPath([{ t: -1, pos: [-0.35, 1.6, 9.7], look: [0, 1.2, 5.2], fov: 42 }, { t: d + 1, pos: [-0.1, 1.32, 6.9], look: [0, 1.14, 5.2], fov: 40 }], t), t, 0.8)}>
      <Treasury t={t} lamp={0} outerLamp={0} corridorLamp={0.85} shadowFrom="corridor" />
      {DL.map((p, i) => <Padlock key={i} position={p} seed={i + 1} metal={i === 1 ? 'brass' : 'iron'} />)}
      <Dust t={t} light={TREASURY.corridorLampAt} centre={[0, 1.5, 7.2]} size={[2, 2, 3]} count={180} />
    </Stage3D>
    <Box x={0} y={150} w={W} style={{ textAlign: 'center' }}><div style={{ opacity: clamp(t / 0.4) }}><Chip p={1} s={56}>ఈ వీడియో మొదలైన క్షణం</Chip></div></Box>
  </>
);
const outerOpen: Scene = (sp) => {
  const { t, d, on } = sp, o = ss(0, 1.5, since(sp, 'open') + 0.85);
  return <>
    <Stage3D {...TREASURY_STAGE} exposure={1.6} shadows q={0.6} cam={handheld(camPath([{ t: -0.8, pos: [0.95, 1.35, 1.3], look: [0.5, 1.25, 5.2], fov: 46 }, { t: d + 0.8, pos: [0.55, 1.4, 2.1], look: [0.55, 1.2, 5.4], fov: 46 }], t), t, 0.7)}>
      <Treasury t={t} lamp={0} outerLamp={0.3} corridorLamp={0.2 + 1.1 * o} outerDoor={o} shadowFrom="corridor" dust={0} />
      <LampLight pos={[0.1, 1.9, 6.7]} t={t} intensity={2.6 * o} flame={false} color="#ffdcae" distance={7} />
      <Dust t={t} light={[0, 1.4, 5]} centre={[0, 1.4, 4]} size={[2.4, 2.4, 2]} count={320} mote={0.016} reach={2} opacity={o} />
    </Stage3D>
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(8,5,3,0.8) 0%, rgba(8,5,3,0.55) 34%, rgba(8,5,3,0) 52%)', opacity: on('time', 0.6) }} />
    <Lower p={Math.min(clamp((t - 0.2) / 0.5), 1 - on('time', 0.3))} title="మొదట: బయటి గది" y={930} s={64} />
    <DateStamp p={on('time', 0.9, 0.15)} date="మధ్యాహ్నం 1:28" x={110} y={600} s={132} time="బయటి గది తెరిచారు" pt={on('open', 0.35, -0.7)} />
    <div style={{ position: 'absolute', inset: 0, background: '#050302', opacity: smooth((t - d + 0.3) / 0.28) }} />
  </>;
};
const HOLD = ['గజపతి మహారాజు', 'ఆలయ పాలనా యంత్రాంగం', 'భండార్ మేకాప్ సేవకుడు'];
// how a door lock opens here: the body drops, then swings LEG_TURN degrees round the shackle's left leg, its front toward the camera
const LEG = 0.035, LEG_TURN = 48;
const openFor = (lift: number, swing: number) => { // the Padlock's own open value that gives this drop and this part of the swing
  const y = (swing * LEG_TURN) / 118;
  return swing <= 0 ? 0.38 * lift : 0.38 + 0.62 * (0.5 - Math.sin(Math.asin(1 - 2 * y) / 3));
};
const holders: Scene = (sp) => {
  const { t, d, on } = sp, cam = camPath([{ t: -1, pos: [0.9, 1.3, 6.55], look: [0.1, 1.05, 5.34], fov: 50 }, { t: d + 1, pos: [0.62, 1.2, 6.5], look: [0.13, 1.045, 5.34], fov: 50 }], t);
  const w = since(sp, 'sfx_tick'), swing = (i: number) => ss(0.36, 0.94, w - i * 0.09);
  return <>
    <Stage3D {...TREASURY_STAGE} exposure={1.25} shadows q={0.68} cam={cam}>
      <Treasury t={t} lamp={0} outerLamp={0} corridorLamp={0.5} shadowFrom="corridor" />
      <LampLight pos={[-0.75, 1.6, 6.5]} t={t} intensity={0.55} flame={false} color="#ffd9ab" distance={5} />
      {/* low and close to the locks, with a short reach: it lights the keys and the lock fronts, not the stone beside the door */}
      <LampLight pos={[0.25, 0.85, 6.05]} t={t} seed={7} intensity={0.21} flame={false} color="#ffe2bd" distance={1.25} />
      {DL.map((p, i) => { const k = on(`k${i + 1}`, 1.1), tr = ss(0, 0.3, w - i * 0.09), sw = swing(i), op = openFor(ss(0.2, 0.4, w - i * 0.09), sw);
        return <React.Fragment key={i}>
          <group position={p} scale={[-1, 1, 1]}><Padlock seed={i + 1} metal={i === 1 ? 'brass' : 'iron'} open={op} /></group>
          {/* the key stays in its lock and goes with it */}
          {k > 0 && <group position={add(p, [-LEG, -0.027 * ss(0, 0.45, op), 0])} rotation={[0, sw * LEG_TURN * DEG, 0]}><Key size="large" metal={i === 1 ? 'steel' : 'brass'} position={add(kh, [LEG, 0, 0])} insert={smooth(clamp(k * 1.05))} turn={tr} gap={0.3} /></group>}
        </React.Fragment>; })}
    </Stage3D>
    {DL.map((p, i) => { const a = swing(i) * LEG_TURN * DEG, at = project(cam, add(p, [-LEG + (0.06 + LEG) * Math.cos(a) + 0.02 * Math.sin(a), -0.1 - 0.025 * clamp(a * 4), 0.02 * Math.cos(a) - (0.06 + LEG) * Math.sin(a)])); return <Pin key={i} p={on(`k${i + 1}`, 0.7)} at={at} to={[1010, Math.min(project(cam, add(p, [0.06, -0.1, 0.02]))[1], 905)]} s={48}>{HOLD[i]}</Pin>; })}
    {/* out of the dark: this is the moment before the door opened */}
    <div style={{ position: 'absolute', inset: 0, background: '#050302', opacity: 1 - smooth((t - 0.1) / 0.55) }} />
    <Box x={110} y={150}><Chip p={clamp(t / 0.25)} s={56} c={C.goldHi}>తెరిచే ముందు</Chip></Box>
    <Box x={110} y={262}><Chip p={clamp((t - 0.35) / 0.35)} s={50}>3 తాళాలు · 3 చెవులు</Chip></Box>
    <Box x={110} y={820} style={{ display: 'flex', alignItems: 'center', gap: 24 }}><Chip p={on('sfx_tick', 0.4, 0.4)} s={46} bg="rgba(22,84,56,0.95)">మూడూ సరిగ్గా పని చేశాయి</Chip></Box>
  </>;
};
const strongRoom: Scene = (sp) => {
  const { t, d, on } = sp, m = since(sp, 'inside'), r = smooth(on('strong', 1.3)), shut = (i: number) => 1 - ss(0.1 + i * 0.55, 1.9 + i * 0.55, m);
  return <>
    <Stage3D shadows exposure={1.25} q={0.6} fog={['#050302', 4, 11]} cam={handheld(camPath([{ t: -1, pos: [-1.7, 2.05, 2.75], look: [-0.15, 0.42, -0.5], fov: 43 }, { t: d + 1, pos: [1.1, 1.3, 2.7], look: [0.15, 0.5, -0.4], fov: 40 }], t), t, 0.6)}>
      <LampLight pos={[1.5, 2.0, 1.2]} t={t} castShadow intensity={1.35} flame={false} />
      <LampLight pos={[-2.1, 1.7, -0.5]} t={t} seed={3} intensity={0.5} flame={1.3} />
      <Panel3 size={[16, 4]} mat="stone" seed={3} position={[0, 2, -1.35]} receiveShadow />
      <Floor size={[16, 7]} mat="stoneFloor" seed={2} position={[0, 0, 1.6]} receiveShadow />
      {[[-1.55, -0.62, 0.12], [0, -0.7, -0.04], [1.55, -0.6, -0.14]].map(([x, z, a], i) => <NewTeakChest key={i} seed={i + 1} full open={shut(i)} locked={shut(i) <= 0.001} position={[x, 0, z]} rotation={[0, a, 0]} />)}
      {/* tied bundles filling each chest up to near its rim: the ornaments are only ever shown wrapped */}
      {[[-1.55, -0.62, 0.12], [0, -0.7, -0.04], [1.55, -0.6, -0.14]].map(([x, z, a], i) => shut(i) > 0.01 && <group key={i} position={[x, 0, z]} rotation={[0, a, 0]}>
        {Array.from({ length: 10 }, (_, k) => <ClothBundle key={k} seed={1 + ((k + i) % 4)} size={1.1} tint={['#c9a24a', '#b8a284', '#a8493a', '#d8cbb0'][(k * 3 + i) % 4]} position={[-0.5 + (k % 5) * 0.25, 0.35 + 0.012 * ((k * 7) % 3), k < 5 ? -0.14 : 0.13]} rotation={[0, k * 1.3 + i, 0]} />)}
      </group>)}
      <Dust t={t} light={[1.3, 1.5, 0.8]} centre={[0, 1.2, 0]} size={[4.5, 2, 2]} count={200} />
    </Stage3D>
    <Box x={110} y={150} style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
      <Chip p={clamp(t / 0.4)} s={50}>బయటి గది నగలు</Chip>
      <svg width={230} height={60} style={{ overflow: 'visible' }}><path d="M0 30 H205" stroke={C.goldHi} strokeWidth={9} strokeDasharray={210} strokeDashoffset={210 * (1 - r)} strokeLinecap="round" />{r > 0.9 && <path d="M186 10 L212 30 L186 50" fill="none" stroke={C.goldHi} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />}</svg>
      <Chip p={on('strong', 0.5, 0.3)} s={50} c={C.goldHi}>తాత్కాలిక స్ట్రాంగ్ రూము</Chip>
    </Box>
    <Lower p={Math.min(on('inside', 0.5), 1)} title="ఆలయం లోపలే" sub="నగలను ఇక్కడికి తరలించారు" y={930} s={58} />
    <Box x={1390} y={740}><Stamp p={on('sfx_stamp', 0.3)} s={96} c="#ff5a46">సీలు వేశారు</Stamp></Box>
  </>;
};

// ── p45 the inner gate ───────────────────────────────────────────────────────────────────────────────────────────────
const LOCKLOOK: { metal: 'iron' | 'brass'; seal: boolean }[] = [{ metal: 'iron', seal: false }, { metal: 'brass', seal: false }, { metal: 'iron', seal: true }]; // only one of the three was sealed (H17)
const tryKeys: Scene = (sp) => {
  const { t, d, on, bt } = sp, c = (k: string) => bt.cues[k] - bt.s, no = c('none');
  // three shots: the gate · the two keys on their tray · the locks from close by, one after the other, and back to all three
  const A = c('keys') - 0.1, B = c('six') + 0.3, T1 = B + 0.2, T2 = B + 2.5, T3 = T2 + 1.6;
  const near = (i: number, k: number): { pos: V3; look: V3; fov: number } => ({ pos: [0.965 - 0.03 * k, GL[i][1] - 0.02, 0.86 - 0.03 * k], look: [0.42, GL[i][1] - 0.085, 0.45], fov: 27 });
  const cam = t < A
    ? camPath([{ t: -1, pos: [0.1, 1.4, 3.1], look: [0.12, 1.12, 0.33], fov: 38 }, { t: A + 1, pos: [0.42, 1.36, 2.3], look: [0.2, 1.12, 0.33], fov: 38 }], t)
    : camPath([{ t: B - 1, ...near(0, 0) }, { t: T2 - 0.5, ...near(0, 1) }, { t: T2 + 0.1, ...near(1, 0) }, { t: T3 - 0.45, ...near(1, 1) }, { t: T3 + 0.15, ...near(2, 0) }, { t: no - 0.35, ...near(2, 1) },
      { t: no + 0.55, pos: [1.12, 1.16, 1.85], look: [0.1, 1.08, 0.38], fov: 42 }, { t: d + 1, pos: [1.16, 1.16, 1.98], look: [0.08, 1.08, 0.38], fov: 42 }], t);
  const trayCam = camPath([{ t: A - 1, pos: [-0.17, 0.3, 0.27], look: [0.01, 0.0, -0.005], fov: 18 }, { t: B + 1, pos: [0.06, 0.25, 0.25], look: [0.01, 0.0, -0.005], fov: 17 }], t);
  // key 1: lock 1, then lock 3 · key 2: lock 2, then lock 1. Each is pushed in, wriggled, drawn out.
  const seq: { l: number; a: number; b: number }[][] = [[{ l: 0, a: T1, b: T2 - 0.45 }, { l: 2, a: T3, b: d + 9 }], [{ l: 1, a: T2 - 0.1, b: T3 - 0.4 }, { l: 0, a: T3, b: d + 9 }]];
  const key = (s: { l: number; a: number; b: number }[], i: number) => s.map((q, j) => t > q.a && t < q.b ? <Key key={`${i}${j}`} size="small" metal={i ? 'brass' : 'steel'} position={add(GL[q.l], kh)} t={t + i} gap={0.1}
    insert={ss(q.a, q.a + 0.55, t) * (1 - ss(q.b - 0.4, q.b, t))} sag={10 * ss(q.a + 0.35, q.a + 0.6, t)} jiggle={ss(q.a + 0.55, q.a + 0.75, t) * (1 - ss(Math.min(q.b - 0.6, no), Math.min(q.b - 0.4, no + 0.3), t))} turn={0.12 * Math.sin(t * 9) * ss(q.a + 0.55, q.a + 0.75, t) * (t < no ? 1 : 0)} /> : null);
  const ly = mix(mix(GL[0][1], GL[1][1], ss(T2 - 0.5, T2 + 0.1, t)), GL[2][1], ss(T3 - 0.45, T3 + 0.15, t));
  return <>
    {t >= A && t < B ? <Stage3D cam={handheld(trayCam, t, 0.15)} shadows exposure={1.15} q={0.7}>
      <LampLight pos={[-0.36, 0.42, -0.1]} t={t} castShadow intensity={0.13} flame={false} color="#ffd9ab" />
      <LampLight pos={[0.4, 0.3, 0.3]} t={t} seed={4} intensity={0.05} flame={false} />
      <Block size={[2, 0.04, 1.2]} mat="teak" r={0.004} position={[0, -0.02, 0]} receiveShadow />
      <Panel3 size={[3, 1.4]} mat="stone" position={[0, 0.5, -0.7]} receiveShadow />
      <VelvetTray color="white"><KeyPair position={[0.005, TRAY_Y + 0.008, -0.035]} rotation={[-Math.PI / 2, 0, 0.35]} spread={44} /></VelvetTray>
    </Stage3D> : <Stage3D {...TREASURY_STAGE} exposure={1.35} envIntensity={t < A ? 0.5 : mix(1.15, 0.5, ss(no - 0.35, no + 0.55, t))} shadows q={0.68} cam={cam}>
      <Treasury t={t} lamp={0} outerLamp={1} shadowFrom="outer" corridor={false} />
      <LampLight pos={[0.0, 1.55, 1.5]} t={t} seed={5} intensity={0.5} flame={false} distance={4} />
      {/* a small light that goes with the keyhole */}
      {t >= B && <LampLight pos={[0.5, ly + 0.12, 1.0]} t={t} seed={6} intensity={0.13 * (1 - ss(no - 0.35, no + 0.55, t))} flame={false} distance={1.2} color="#ffe2bd" />}
      {GL.map((p, i) => <Padlock key={i} position={p} seed={i + 1} metal={LOCKLOOK[i].metal} seal={LOCKLOOK[i].seal && t < A} sway={0.8 * Math.sin(t * 7 + i) * ss(T1 + 0.5, T1 + 0.8, t) * (1 - ss(no, no + 0.6, t))} />)}
      {t >= B && seq.map(key)}
    </Stage3D>}
    <Lower p={Math.min(clamp((t - 0.2) / 0.5), 1 - on('keys', 0.25, -0.35))} title="తర్వాత: లోపలి గది" y={930} s={64} />
    <Lower p={Math.min(on('keys', 0.5, 0.2), 1 - on('three', 0.3, -0.4))} title="జిల్లా యంత్రాంగం దగ్గరి 2 చెవులు" sub="6 ఏళ్ల తర్వాత ఆ తాళాలకు పెట్టి చూశారు" y={930} s={54} />
    <Box x={90} y={230} style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
      <Tile p={on('three')} n="3" label="తాళాలు" /><Tile p={on('two')} n="2" label="చెవులు" /><Tile p={on('none')} n="0" label="సరిపోయినవి" c="#ff6a55" />
    </Box>
    {GL.map((p, i) => <Cross key={i} p={on('none', 0.35, 0.35 + i * 0.05)} at={project(cam, add(p, [0.13, -0.1, 0.05]))} s={104} />)}
  </>;
};
const papers: Scene = ({ t, d, T, on }) => (
  <>
    <Ground t={T} tone="desk" />
    {[[70, 180, -7, 0.9], [1330, 150, 6, 0.8]].map(([x, y, r, o], i) => <div key={i} style={{ position: 'absolute', left: x, top: y + 8 * (t / d), width: 520, height: 720, background: '#d9cdb4', transform: `rotate(${r + 0.4 * t}deg)`, opacity: o, boxShadow: '0 20px 50px rgba(0,0,0,0.5)', padding: 34, boxSizing: 'border-box' }}>{Array.from({ length: 17 }, (_, k) => <div key={k} style={{ height: k === 0 ? 34 : 13, width: `${k % 5 === 4 ? 58 : 96}%`, background: 'rgba(60,45,30,0.32)', marginBottom: 20 }} />)}</div>)}
    <div style={{ position: 'absolute', left: 340, top: 165, width: 1240, height: 740, background: 'linear-gradient(180deg,#f6eeda,#e9dcbf)', boxShadow: '0 40px 90px rgba(0,0,0,0.65)', transform: `rotate(${-1.6 + 0.25 * t}deg) scale(${0.9 + 0.1 * easeOut(clamp(t / 0.45)) + 0.02 * (t / d)})`, opacity: clamp(t / 0.2), boxSizing: 'border-box', padding: '34px 60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: `5px double ${C.ink}`, paddingBottom: 8 }}><Ui s={42} w={800} c={C.ink}>PTI వార్తా సంస్థ</Ui><Ui s={42} w={700} c={C.red}>2024 జూలై 15</Ui></div>
      <Bd s={62} w={900} style={{ lineHeight: 1.5, marginTop: 34 }}>జిల్లా యంత్రాంగం దగ్గర ఉన్న రెండు <span style={{ position: 'relative', whiteSpace: 'nowrap', color: C.red }}>‘డూప్లికేట్’ చెవులతో<svg viewBox="0 0 400 100" preserveAspectRatio="none" style={{ position: 'absolute', left: -20, top: -12, width: 'calc(100% + 40px)', height: 'calc(100% + 18px)', overflow: 'visible' }}><path d="M330 12 C 200 -8, 20 4, 8 50 C 0 98, 180 102, 300 92 C 410 82, 410 22, 270 8" fill="none" stroke={C.red} strokeWidth={6} vectorEffect="non-scaling-stroke" strokeDasharray={1000} strokeDashoffset={1000 * (1 - smooth(on('dup', 0.7)))} /></svg></span> ఒక్క తాళమూ తెరుచుకోలేదు</Bd>
      <div style={{ display: 'flex', gap: 40, marginTop: 40 }}>{[0, 1, 2].map((c) => <div key={c} style={{ flex: 1 }}>{Array.from({ length: 6 }, (_, k) => <div key={k} style={{ height: 11, width: `${k === 5 ? 55 : 98}%`, background: 'rgba(60,45,30,0.26)', marginBottom: 16 }} />)}</div>)}</div>
    </div>
  </>
);
/** One half of a cut Padlock: 0 = the shackle that stays on its bar, 1 = the body that falls (so the body can slide its own way). */
const PadHalf: React.FC<PadlockProps & { half: 0 | 1 }> = ({ half, ...p }) => {
  const g = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => { g.current?.children[0]?.children.forEach((c, i) => { c.visible = i === half; }); });
  return <group ref={g}><Padlock {...p} /></group>;
};
const cutLocks: Scene = (sp) => {
  const { t, d, on } = sp, c0 = 0.4, at = [c0 + 1.2, c0 + 0.6, c0], dur = 1.7; // the lowest first, so nothing falls on a lock that still hangs
  const slide = [-0.46, -0.21, 0.0], free = 0.14 * dur; // where each body comes to rest, side by side on the floor
  const fl = at.map((a) => clamp(1 - Math.abs(t - a - 0.2) / 0.16)), flash = Math.max(...fl), fy = GL[fl.indexOf(flash)][1];
  const jolt = at.reduce((m, a) => { const q = t - a - 0.72; return m + (q > 0 ? Math.exp(-q * 9) * Math.sin(q * 60) : 0); }, 0);
  const cam = camPath([{ t: -1, pos: [1.0, 1.16, 1.95], look: [0.24, 1.04, 0.4], fov: 34 }, { t: at[1] + 0.1, pos: [1.0, 1.12, 1.85], look: [0.24, 0.98, 0.42], fov: 34 }, { t: at[0] + 0.75, pos: [0.9, 0.84, 1.8], look: [0.07, 0.17, 0.52], fov: 32 }, { t: d + 0.5, pos: [0.8, 0.74, 1.62], look: [0.08, 0.1, 0.52], fov: 29 }], t);
  return <>
    <Stage3D {...TREASURY_STAGE} exposure={1.35} shadows q={0.6} cam={{ ...cam, roll: 0.35 * jolt }}>
      <Treasury t={t} lamp={0} outerLamp={0.9} shadowFrom="outer" corridor={false} />
      <LampLight pos={[0.0, 1.55, 1.6]} t={t} seed={5} intensity={0.5} flame={false} distance={4} />
      <LampLight pos={[0.05, 0.7, 1.35]} t={t} seed={8} intensity={0.26} flame={false} distance={2.2} />
      <pointLight position={[0.3, fy - 0.02, 0.56]} intensity={0.8 * flash} color="#ffb45a" distance={0.9} />
      {GL.map((p, i) => {
        const cut = clamp((t - at[i]) / dur), q = t - at[i] - free, look = { seed: i + 1, metal: LOCKLOOK[i].metal, cutDur: dur, cut, drop: p[1] - lockLength() };
        return cut <= 0 ? <Padlock key={i} position={p} {...look} /> : <React.Fragment key={i}>
          <PadHalf half={0} position={p} {...look} /><PadHalf half={1} position={[p[0] + slide[i] * easeOut(q / 0.95), p[1], p[2]]} {...look} />
        </React.Fragment>;
      })}
    </Stage3D>
    <Box x={100} y={250}><Chip p={clamp((t - 0.1) / 0.4)} s={56}>మేజిస్ట్రేట్ ఎదుట</Chip></Box>
    <Box x={100} y={380}><Rv p={on('cut', 0.35)}><Hd s={104} style={{ textShadow: shadow, lineHeight: 1.25 }}>3 తాళాలనూ<br /><span style={{ color: C.goldHi }}>కోసి తీశారు</span></Hd></Rv></Box>
  </>;
};

// ── p46 how small, and the promise ───────────────────────────────────────────────────────────────────────────────────
const sizes: Scene = ({ t, d, on }) => {
  const cam = camPath([{ t: -1, pos: [-0.22, 0.4, 0.4], look: [0.02, 0.01, 0.02], fov: 33 }, { t: d + 1, pos: [0.13, 0.3, 0.38], look: [0.035, 0.012, 0.03], fov: 31 }], t);
  const L: V3 = [-0.06, 0.05, 0.02], sm = on('small', 0.6);
  // one line to the outer side of each key's head, so that no line crosses a key
  const K = [[project(cam, [0.0745, 0.004, 0.0755]), [1120, 300]], [project(cam, [0.1385, 0.004, 0.058]), [1500, 300]]];
  return <>
    <Stage3D cam={cam} shadows exposure={1.25} q={0.75}>
      <LampLight pos={[-0.34, 0.46, 0.3]} t={t} castShadow intensity={0.3} flame={false} />
      <Panel3 size={[3, 1.4]} mat="stone" position={[0, 0.5, -0.7]} receiveShadow />
      <Block size={[2, 0.04, 1.1]} mat="teak" r={0.004} position={[0, -0.0201, 0]} receiveShadow castShadow />
      <Padlock hold="body" position={[-0.06, 0.0265, 0.04]} rotation={[-Math.PI / 2, 0, 0.14]} />
      <Key at="centre" size="small" position={[0.085, 0.003, 0.06]} rotation={[0, -0.3, Math.PI / 2]} />
      <Key at="centre" size="small" metal="brass" position={[0.125, 0.003, 0.045]} rotation={[0, 0.25, Math.PI / 2]} />
      <Dust t={t} light={[-0.2, 0.2, 0.1]} centre={[0, 0.2, -0.2]} size={[1, 0.4, 0.3]} count={50} mote={0.003} reach={0.5} />
    </Stage3D>
    <Pin p={clamp((t - 0.3) / 0.6)} at={project(cam, L)} to={[330, 300]} s={54} anchor="c">తాళం</Pin>
    {sm > 0 && <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>{K.map(([a, b], i) => <g key={i} strokeLinecap="round">
      {['rgba(20,10,4,0.75)', C.goldHi].map((c, j) => <line key={j} x1={a[0]} y1={a[1]} x2={lerp(a[0], b[0], easeOut(sm))} y2={lerp(a[1], b[1], easeOut(sm))} stroke={c} strokeWidth={j ? 4 : 9} />)}
      <circle cx={a[0]} cy={a[1]} r={8 * backOut(sm)} fill={C.goldHi} stroke="rgba(20,10,4,0.8)" strokeWidth={4} /></g>)}</svg>}
    <div style={{ position: 'absolute', left: 1310, top: 300, transform: 'translate(-50%, -50%)', whiteSpace: 'nowrap' }}><Chip p={clamp(sm * 1.6 - 0.6)} s={54} c={C.goldHi}>చెవులు: చాలా చిన్నవి</Chip></div>
    <Lower p={on('who', 0.5)} title="న్యాయ శాఖ మంత్రి మాట" sub="2024 జూలై 15 · తెరిచిన మరుసటి రోజు" y={930} s={56} tag="rec" />
  </>;
};
const MON = ['జనవరి', 'ఫిబ్రవరి', 'మార్చి', 'ఏప్రిల్', 'మే', 'జూన్', 'జూలై', 'ఆగస్టు', 'సెప్టెంబరు', 'అక్టోబరు', 'నవంబరు', 'డిసెంబరు'];
const inquiry: Scene = ({ t, T, on }) => {
  const o = smooth(on('result', 0.9)), k = 6 + 29 * smooth(on('result', 1.35)), m = Math.round(k);
  return <>
    <Ground t={T} tone="desk" lx={0.35} ly={0.3} />
    <Box x={130} y={190} w={800} h={690} style={{ perspective: 2200, transform: `translateY(${(1 - easeOut(clamp(t / 0.5))) * 70}px) rotate(${-1.2 + 0.12 * t}deg)`, opacity: clamp(t / 0.35) }}>
      <div style={{ position: 'absolute', left: 0, top: -44, width: 330, height: 80, background: '#b88544', borderRadius: '18px 18px 0 0' }} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(160deg,#c89552,#a87234)', borderRadius: 10, boxShadow: '0 34px 80px rgba(0,0,0,0.6)' }} />
      <div style={{ position: 'absolute', left: 34, top: 28, right: 34, bottom: 34, background: C.paper, boxShadow: '0 4px 16px rgba(0,0,0,0.3)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
        <div style={{ width: 560, height: 300, border: `6px dashed ${C.inkSoft}`, borderRadius: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.75 }}><Hd s={92} c={C.inkSoft}>ఫలితం: ?</Hd></div>
      </div>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '0 50%', transform: `rotateY(${-158 * o}deg)`, background: 'linear-gradient(160deg,#dcae6c,#bd8743)', borderRadius: 10, backfaceVisibility: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.35)', padding: 60, boxSizing: 'border-box' }}>
        <Ui s={44} w={800} c={C.redDeep}>విచారణ</Ui>
        <Hd s={86} c={C.ink} style={{ lineHeight: 1.35 }}>ఆ చెవులు ఎందుకు సరిపోలేదు?</Hd>
        <div style={{ position: 'absolute', right: 60, bottom: 70 }}><Stamp low p={on('sfx_paper', 0.3)} s={84}>విచారిస్తాం</Stamp></div>
      </div>
    </Box>
    <Box x={1030} y={230} w={800}>
      <Rv p={on('sfx_paper', 0.5)}><Ui s={44} c={C.goldHi} w={700}>2024 జూలై 15</Ui><Bd s={54} c={C.cream} w={700} style={{ lineHeight: 1.4 }}>విచారిస్తామని రాష్ట్ర ప్రభుత్వం చెప్పింది</Bd></Rv>
      {o > 0 && <div style={{ marginTop: 50, opacity: clamp(o * 2) }}>
        <Ui s={40} c="rgba(255,246,226,0.75)" w={600}>వార్తల్లో వెతికాం</Ui>
        <div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: 84, lineHeight: 1.25, color: C.goldHi, whiteSpace: 'nowrap' }}>{2024 + Math.floor(m / 12)} {MON[m % 12]}</div>
        <div style={{ height: 14, width: 740, borderRadius: 7, background: 'rgba(255,246,226,0.18)', marginTop: 10 }}><div style={{ height: 14, width: `${((k - 6) / 29) * 100}%`, borderRadius: 7, background: C.gold }} /></div>
      </div>}
      <Rv p={on('none', 0.4)} style={{ marginTop: 44 }}><Hd s={64}>ఫలితం కనిపించలేదు</Hd><div style={{ marginTop: 22 }}><Tag k="unk" label="మాకు తెలియదు" s={46} p={on('none', 0.4, 0.3)} /></div></Rv>
    </Box>
  </>;
};

// ── p47 the minister, 2026 ───────────────────────────────────────────────────────────────────────────────────────────
const minister: Scene = ({ t, T, on }) => {
  const q = on('q', 0.6), br = on('link', 0.5), sh = br > 0 && br < 1 ? 10 * Math.sin(br * 30) * (1 - br) : 0;
  return <>
    <Ground t={T} tone="stone" lx={0.75} ly={0.5} />
    <YearRibbon at={2026} from={2024} appear={t / 0.5} p={on('year', 1.3)} y={136} />
    <DateStamp o={1 - on('q', 0.27, -0.17)} p={on('year', 1.0, 0.3)} date="2026 ఏప్రిల్ 23" time="న్యాయ శాఖ మంత్రి ఇంకో మాట" pt={on('said', 0.4)} x={150} y={430} s={170} />
    <Quote p={q} x={90} y={340} w={1060} s={56} text="డూప్లికేట్ అని చూపించిన ఆ చెవులు పూర్తిగా తప్పుడు చెవులు. వాటికి ఏ తాళంతోనూ సంబంధం లేదు." hl="పూర్తిగా తప్పుడు చెవులు" mark={on('sfx_stamp', 0.7)} who="న్యాయ శాఖ మంత్రి" date="2026 ఏప్రిల్ 23" rot={-0.5} from="L" />
    {q > 0 && <Box x={1230} y={330} w={620} h={600} style={{ opacity: clamp(q * 1.6) }}>
      <svg width={620} height={600} viewBox="0 0 620 600" style={{ overflow: 'visible' }}>
        <defs><linearGradient id="s5lk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8c8378" /><stop offset="0.5" stopColor="#4e473f" /><stop offset="1" stopColor="#2a2521" /></linearGradient><linearGradient id="s5ky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe6a3" /><stop offset="1" stopColor="#b57a24" /></linearGradient></defs>
        <g transform={`translate(${150 - 26 * smooth(br) + sh} ${250 + 5 * Math.sin(T)})`}><path d="M-72 -40 V-120 A72 78 0 0 1 72 -120 V-40" fill="none" stroke="#a29a8d" strokeWidth={30} /><path d="M-118 -50 H118 V60 C118 140, 60 172, 0 190 C-60 172, -118 140, -118 60 Z" fill="url(#s5lk)" stroke="#171310" strokeWidth={5} /><circle r={36} cy={46} fill="#c8993e" stroke="#171310" strokeWidth={4} /><path d="M0 34 a11 11 0 1 0 0.1 0 M-6 48 L-11 74 H11 L6 48 Z" fill="#120d09" /></g>
        <path d={`M285 270 H${lerp(410, 325, smooth(br))}`} stroke={C.goldHi} strokeWidth={9} strokeDasharray="18 16" opacity={0.9} />{br > 0 && <path d={`M${lerp(410, 380, smooth(br))} 270 H410`} stroke={C.goldHi} strokeWidth={9} strokeDasharray="18 16" />}
        {[0, 1].map((i) => <g key={i} transform={`translate(${480 + i * 70 + 26 * smooth(br) - sh} ${270 + 6 * Math.sin(T * 1.2 + i)}) rotate(${i ? 14 : -10})`} fill="url(#s5ky)" stroke="#5a3a10" strokeWidth={3}><path d="M-7 -10 H7 V92 H28 V78 H18 V66 H28 V52 H7 Z" /><path d="M0 -76 a34 34 0 1 0 0.1 0 M0 -56 a14 14 0 1 1 -0.1 0" fillRule="evenodd" /></g>)}
      </svg>
      <Cross p={br} at={[348, 270]} s={120} />
      <Box x={10} y={478} w={600} style={{ textAlign: 'center' }}><Stamp p={on('sfx_stamp', 0.3)} s={74} c="#ff5a46" rot={-4}>మంత్రి మాట</Stamp></Box>
    </Box>}
  </>;
};
const onlyWord: Scene = ({ t, T, on }) => (
  <>
    <Ground t={T} tone="stone" lx={0.35} ly={0.4} />
    <Compare p={clamp(t / 0.6)} x={160} y={270 + 4 * Math.sin(T)} h={520} lh="మంత్రి మాట" rh="నిర్ధారించే విచారణ నివేదిక" lc={C.red} rc={C.inkSoft} pl={clamp((t - 0.2) / 0.5)} pr={on('report', 0.5)}
      l={<><div style={{ display: 'flex', gap: 30, alignItems: 'center' }}><svg width={150} height={140} viewBox="0 0 150 140" style={{ flex: 'none' }}><path d="M12 14 H138 V96 H70 L38 128 V96 H12 Z" fill="none" stroke={C.red} strokeWidth={8} strokeLinejoin="round" /><path d="M38 42 H112 M38 66 H92" stroke={C.red} strokeWidth={8} strokeLinecap="round" /></svg><Bd s={58} w={800} style={{ lineHeight: 1.35 }}>“తప్పుడు చెవులు”</Bd></div><Bd s={46} style={{ marginTop: 34 }}>2026 ఏప్రిల్ 23న చెప్పారు</Bd></>}
      r={<div style={{ display: 'flex', gap: 36, alignItems: 'center' }}>
        <svg width={230} height={290} viewBox="0 0 230 290"><path d="M10 10 H160 L220 70 V280 H10 Z M160 10 V70 H220" fill="none" stroke={C.inkSoft} strokeWidth={6} strokeDasharray="18 14" strokeDashoffset={-t * 14} /><text x={115} y={200} textAnchor="middle" fontFamily={FONT.ui} fontWeight={800} fontSize={130} fill={C.inkSoft} opacity={0.6}>?</text></svg>
        <div><Rv p={on('none', 0.4)} hold><Bd s={58} w={800} c={C.red} style={{ lineHeight: 1.35 }}>మాకు కనిపించలేదు</Bd></Rv><div style={{ marginTop: 26 }}><Tag k="unk" label="మాకు తెలియదు" s={42} p={on('none', 0.4, 0.35)} /></div></div>
      </div>} />
  </>
);

// ── p48 the room ─────────────────────────────────────────────────────────────────────────────────────────────────────
const KIND = { woodCupboard: WoodCupboard, steelCupboard: SteelCupboard, woodChest: WoodChest, ironChest: IronChest };
/** The seven containers with the locks as the chairman described them: one wooden cupboard locked, the iron chest half locked, the two wooden chests without locks. */
const Seven: React.FC = () => <>{TREASURY.containers.map((s, i) => {
  const P = KIND[s.kind], rot: V3 = [0, s.rot * DEG, 0];
  return s.kind === 'ironChest' ? <IronChest key={i} position={s.pos} rotation={rot} seed={i + 1} locks={1} /> : <P key={i} position={s.pos} rotation={rot} seed={i + 1} locked={i === 0} />;
})}</>;
const lamp: Scene = (sp) => {
  const { t, d, on } = sp, l = since(sp, 'lit') + 0.25, lit = clamp(ss(0, 0.5, l) * 0.35 + ss(0.5, 2.2, l) * 0.65), g = ss(0.25, 2.3, t);
  return <>
    <Stage3D {...TREASURY_STAGE} exposure={1.4} envIntensity={0.25 + 0.25 * lit} shadows q={0.62} cam={handheld(camPath([{ t: -0.8, pos: [-0.45, 1.5, 2.9], look: [0.05, 1.15, 0], fov: 46 }, { t: 2.8, pos: [0.0, 1.42, 1.5], look: [0.2, 0.8, -2.2], fov: 46 }, { t: 6.4, pos: [0.25, 1.4, 0.0], look: [-0.05, 0.85, -3.4], fov: 52 }, { t: d + 1, pos: [0.75, 1.5, -0.75], look: [-0.45, 0.9, -3.7], fov: 56 }], t), t, 0.7)}>
      <Treasury t={t} gate={g} lamp={lit} outerLamp={0.75 * (1 - 0.75 * lit)} corridor={false} stones={1} shadowFrom="inner" />
      <Seven />
    </Stage3D>
    {/* gone just before the quote card starts in the same place */}
    <Lower p={Math.min(on('lit', 0.5), 1 - on('first', 0.3, -0.3))} title="మట్టి ప్రమిద వెలిగించారు" y={930} s={62} />
    <Quote p={on('first', 0.6)} x={90} y={620} w={1130} s={56} text="మొదట కనిపించినవి కొన్ని చిన్న విగ్రహాలు." who="కమిటీ అధ్యక్షుడు" date="టీవీ ఇంటర్వ్యూ · 2024 జూలై" tag="rec" from="L" />
  </>;
};
const unlocked: Scene = (sp) => {
  const { t, d, on } = sp, S = TREASURY.containers;
  const cam = camPath([{ t: -1, pos: [1.35, 1.75, -0.7], look: [-0.9, 0.85, -3.3], fov: 58 }, { t: d * 0.55, pos: [1.1, 1.65, -1.0], look: [-0.95, 0.85, -3.3], fov: 56 }, { t: d + 1, pos: [0.55, 1.6, -0.65], look: [-0.45, 0.9, -3.6], fov: 60 }], t);
  const lab = (i: number, y: number, z = 0): [number, number] => project(cam, add(S[i].pos as V3, i >= 4 ? [0.3, y, z] : [0, y, 0.27]));
  const a = lab(4, 0.42), c1 = lab(1, 1.05), c2 = lab(2, 1.05);
  return <>
    <Stage3D {...TREASURY_STAGE} exposure={1.45} shadows q={0.62} cam={cam}>
      <Treasury t={t} gate={1} lamp={1} outerLamp={0.15} corridor={false} stones={1} /><Seven />
    </Stage3D>
    <Box x={0} y={130} w={W} style={{ textAlign: 'center' }}><Chip p={on('state', 0.5)} s={56}>“గది ఉండాల్సిన స్థితిలో కనిపించలేదు”</Chip></Box>
    <Pin p={on('chests', 0.6)} at={a} to={[330, 850]} s={48} anchor="c" c={C.goldHi}>తాళాలు లేని పెట్టెలు</Pin>
    {[c1, c2].map((c, i) => <Pin key={i} p={on('cup', 0.6, i * 0.12)} at={c} to={[1270, 310]} s={48} anchor="c" c={C.goldHi}>తాళం సరిగా లేని బీరువాలు</Pin>)}
    <Lower p={on('wow', 0.5)} title="“చూసి ఆశ్చర్యపోయాం”" sub="కమిటీ అధ్యక్షుడు · టీవీ ఇంటర్వ్యూ, 2024 జూలై" x={860} y={930} s={56} tag="rec" />
  </>;
};

export const SCENES: Record<string, Scene> = { order, committee, calendar, sameDate, leaf, lokanath, garland, echo, outerOpen, holders, strongRoom, tryKeys, papers, cutLocks, sizes, inquiry, minister, onlyWord, lamp, unlocked };

const DAY = 'ఆధారం: PTI (OrissaPOST), 2024 జూలై 14';
export const META: Record<string, SceneMeta> = {
  order: { src: 'ఆధారం: ఒడిశా హైకోర్టు తీర్పు, 2023 సెప్టెంబరు 29 (W.P.(C) PIL 20481/2023)', label: 'ఊహాచిత్రం' },
  committee: { src: 'ఆధారం: PTI (OrissaPOST), 2024 జూలై 5 · Sambad English, 2024 జూలై 4' },
  calendar: { src: DAY, label: 'ఊహాచిత్రం' },
  sameDate: { src: 'ఆధారం: 2019 నవంబరు శాసనసభ సమాధానం (OrissaPOST, 2019 నవంబరు 26) · PTI, 2024 జూలై 14' },
  leaf: { src: 'ఆధారం: Deccan Chronicle, 2024 జూలై 14', label: 'ఊహాచిత్రం' },
  lokanath: { src: 'ఆధారం: OdishaBytes, 2024 జూలై 14', label: 'ఊహాచిత్రం' },
  garland: { src: 'ఆధారం: OdishaBytes, 2024 జూలై 14', label: 'ఊహాచిత్రం' },
  echo: { recon: true, src: DAY },
  outerOpen: { recon: true, src: DAY, nofade: true },
  holders: { recon: true, src: 'ఆధారం: OrissaPOST, 2018 జూన్ 5 (చెవులు ఎవరి దగ్గర) · PTI, 2024 జూలై 14', nofade: true },
  strongRoom: { recon: true, src: DAY },
  tryKeys: { recon: true, src: 'ఆధారం: PTI (OrissaPOST), 2024 జూలై 15' },
  papers: { src: 'ఆధారం: PTI (OrissaPOST), 2024 జూలై 15' },
  cutLocks: { recon: true, src: 'ఆధారం: Sambad English, 2024 జూలై 14' },
  sizes: { recon: true, src: 'ఆధారం: OdishaBytes, 2024 జూలై 15' },
  inquiry: { src: 'ఆధారం: PTI (OrissaPOST), 2024 జూలై 15' },
  minister: { src: 'ఆధారం: OdishaTV, 2026 ఏప్రిల్ 23' },
  onlyWord: { src: 'ఆధారం: OdishaTV, 2026 ఏప్రిల్ 23' },
  lamp: { recon: true, src: 'ఆధారం: OdishaTV, 2024 జూలై 25, 26' },
  unlocked: { recon: true, src: 'ఆధారం: OdishaTV, 2024 జూలై 25, 26' },
};
