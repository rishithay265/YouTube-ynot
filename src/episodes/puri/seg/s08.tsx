import React, { useMemo } from 'react';
import * as THREE from 'three';
import { AbsoluteFill } from 'remotion';
import type { Scene, SceneMeta } from '../shell';
import { since } from '../shell';
import {
  Art, Ground, Box, Paper, Panel, Chip, Hd, Bd, Ui, En, Sub, Kicker, Rv, Tag, Stamp, Icon, QBoard, YearRibbon, Counter, Rule, Mark,
  C, FONT, W, H, DARK, clamp, lerp, smooth, easeOut, backOut, seeded, inr, light,
} from '../kit';
import { Stage3D, camPath, handheld, ss, mix, mat, Block, LampLight, Dust, Floor, Panel as Panel3, type Cam as Cam3 } from '../three/base';
import { Treasury, TREASURY, TREASURY_STAGE, TREASURY_CUT_STAGE } from '../three/sets';
import { Balance, Weight, WeightSet, GoldStack, SteelCupboard, VelvetTray, VelvetWrap, TRAY_Y, Necklace, Bangle, Armlet, EarOrnament } from '../three/props';

// Segment 08: paragraphs 69..78, the old counts (1926, the 1960s, 1978) and the jeweller from Tirupati.
type V3 = [number, number, number];

// ---------------------------------------------------------------- small parts of this segment
/** Where a 3D point lands on the 1920 x 1080 frame, so that a 2D label can be tied to it. */
const project = (cam: Cam3, p: V3): [number, number] => {
  const v = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
  const f = v(cam.look).sub(v(cam.pos)).normalize(), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
  const d = v(p).sub(v(cam.pos)), z = d.dot(f), k = H / 2 / Math.tan(((cam.fov ?? 40) * Math.PI) / 360);
  return [W / 2 + (d.dot(r) / z) * k, H / 2 - (d.dot(u) / z) * k];
};
/** A label standing over a 3D point: a chip, a thin gold line and a dot on the point. */
const Pin: React.FC<{ at: [number, number]; p: number; up?: number; dx?: number; children: React.ReactNode }> = ({ at, p, up = 120, dx = 0, children }) => p <= 0 ? null : (
  <>
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp(p * 2) }}>
      <line x1={at[0]} y1={at[1]} x2={at[0] + dx * easeOut(p)} y2={at[1] - up * easeOut(p)} stroke={C.goldHi} strokeWidth={4} />
      <circle cx={at[0]} cy={at[1]} r={9} fill={C.goldHi} stroke="#1B110A" strokeWidth={3} />
    </svg>
    <div style={{ position: 'absolute', left: at[0] + dx, top: at[1] - up, transform: 'translate(-50%,-100%)', opacity: clamp(p * 1.8 - 0.4), textAlign: 'center', whiteSpace: 'nowrap' }}>{children}</div>
  </>
);
/** Pen squiggle of a given width: writing that cannot be read. */
const squig = (x: number, y: number, w: number, seed: number) => {
  const r = seeded(seed); let d = `M${x} ${y}`; let cx = x;
  while (cx < x + w) { const s = 9 + r() * 9; d += ` q ${s * 0.3} ${-6 - r() * 9} ${s * 0.6} ${-1 + r() * 3} t ${s * 0.4} ${-1 + r() * 2}`; cx += s; if (r() < 0.14) { cx += 12; d += ` M${cx} ${y}`; } }
  return d;
};
/** An old open account book whose rows are written while p runs 0..1 (24 rows). */
const Ledger: React.FC<{ p: number; w: number }> = ({ p, w }) => {
  const rows = 11, n = p * rows * 2;
  const page = (x: number, k: number) => (
    <g key={k}>
      {[0, 1, 2].map((i) => <line key={i} x1={x + [64, 330, 420][i]} x2={x + [64, 330, 420][i]} y1={46} y2={610} stroke="rgba(179,38,30,0.45)" strokeWidth={2} />)}
      {Array.from({ length: rows }, (_, i) => {
        const y = 92 + i * 48, q = clamp(n - k * rows - i);
        return (
          <g key={i}>
            <line x1={x + 14} x2={x + 486} y1={y + 12} y2={y + 12} stroke="rgba(42,26,14,0.18)" strokeWidth={1.5} />
            {q > 0 && <g fill="none" stroke="#3a2414" strokeWidth={3.2} strokeLinecap="round">
              <clipPath id={`lg${k}-${i}`}><rect x={x} y={y - 34} width={500 * q} height={56} /></clipPath>
              <g clipPath={`url(#lg${k}-${i})`}><path d={squig(x + 24, y, 22, 300 + i + k * 40)} /><path d={squig(x + 80, y, 120 + ((i * 67 + k * 31) % 110), 11 + i + k * 40)} /><path d={squig(x + 346, y, 46, 91 + i + k * 40)} /><path d={squig(x + 434, y, 36, 171 + i + k * 40)} /></g>
            </g>}
          </g>
        );
      })}
    </g>
  );
  return (
    <svg width={w} height={w * 0.65} viewBox="0 0 1040 676" style={{ filter: 'drop-shadow(0 34px 50px rgba(0,0,0,0.6))', overflow: 'visible' }}>
      <defs>
        <linearGradient id="lgL" x1="0" x2="1"><stop offset="0" stopColor="#EBD9B2" /><stop offset="0.86" stopColor="#E6D2A6" /><stop offset="1" stopColor="#9C8357" /></linearGradient>
        <linearGradient id="lgR" x1="0" x2="1"><stop offset="0" stopColor="#A58B5D" /><stop offset="0.13" stopColor="#E9D7AE" /><stop offset="1" stopColor="#F1E2BF" /></linearGradient>
      </defs>
      <rect x={-6} y={6} width={1052} height={668} rx={14} fill="#5b2418" />
      <path d="M8 22 Q 260 2 520 26 V 656 Q 260 634 8 652 Z" fill="url(#lgL)" /><path d="M520 26 Q 780 2 1032 22 V 652 Q 780 634 520 656 Z" fill="url(#lgR)" />
      {page(8, 0)}{page(530, 1)}
    </svg>
  );
};
/** n gold dots in rows, one per item: the last ones are still arriving. */
const Dots: React.FC<{ n: number; c: string; cols?: number; cell?: number }> = ({ n, c, cols = 42, cell = 18 }) => {
  const k = Math.floor(n), r = cell * 0.34; let d = '';
  for (let i = 0; i < k; i++) { const x = (i % cols) * cell + cell / 2 - r, y = Math.floor(i / cols) * cell + cell / 2; d += `M${x} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`; }
  return <svg width={cols * cell} height={cell * 15} style={{ display: 'block' }}><path d={d} fill={c} /></svg>;
};
const Strike: React.FC<{ p: number; h?: number; children: React.ReactNode }> = ({ p, h = 12, children }) => (
  <span style={{ position: 'relative', display: 'inline-block' }}>{children}
    <span style={{ position: 'absolute', left: '-4%', top: '50%', width: `${108 * easeOut(p)}%`, height: h, background: C.red, borderRadius: h, transform: 'rotate(-4deg)', transformOrigin: '0 50%' }} /></span>
);
const bump = (p: number) => 1 + 0.12 * Math.sin(clamp(p) * Math.PI);

// ---------------------------------------------------------------- p69 the last question
const askCam = (t: number): Cam3 => handheld(camPath([
  { t: -1.2, pos: [1.35, 1.62, -0.55], look: [-0.45, 1.05, -4.1], fov: 46 },
  { t: 5.6, pos: [0.15, 1.22, -2.0], look: [-0.45, 1.0, -4.1], fov: 40 },
], t), t, 0.5);
const ask: Scene = ({ t, T, on }) => (
  <>
    <Stage3D shadows {...TREASURY_STAGE} q={0.6} cam={askCam(t)}>
      <Treasury t={T} repair={1} lamp={1} outerLamp={0.3} corridor={false} />
      {TREASURY.newInner.map((s, i) => <SteelCupboard key={i} locked position={s.pos} rotation={[0, (s.rot * Math.PI) / 180, 0]} seed={i + 1} />)}
    </Stage3D>
    <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(10,6,3,0.88) 0%, rgba(10,6,3,0.35) 55%, rgba(10,6,3,0.05) 100%)' }} />
    <Box x={0} y={330} w={W} style={{ textAlign: 'center' }}>
      <Rv p={on('last', 0.5)}><Ui s={54} c={C.goldHi} style={light}>చివరి ప్రశ్న</Ui></Rv>
      <Rv p={on('all', 0.5)}><Hd s={170} style={{ ...light, lineHeight: 1.3, transform: `scale(${1 + 0.02 * t})` }}>లోపల అన్నీ ఉన్నాయా?</Hd></Rv>
    </Box>
    <QBoard compact t={T} p={clamp((t - 0.3) / 0.6)} focus={2} rows={[{ s: 'bel' }, { s: 'off' }, { s: 'open' }, { s: 'none' }]} x={1364} y={930} />
  </>
);

// ---------------------------------------------------------------- p70 something to compare with
const need: Scene = ({ t, T, on }) => {
  const o = on('old', 0.6), dash = (T * 40) % 40;
  const sheet = (x: number, title: string, c: string, body: React.ReactNode, p: number, rot: number) => (
    <Paper x={x} y={250} w={640} h={600} p={p} rot={rot} pad="40px 48px" from="B"><Hd s={76} c={c}>{title}</Hd><Rule p={p} m={14} />{body}</Paper>
  );
  return (
    <>
      <Ground t={T} tone="desk" />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.012 * t})` }}>
        {sheet(200, 'నేటి లెక్క', C.rec, <svg width={540} height={380}>{Array.from({ length: 7 }, (_, i) => <g key={i} fill="none" stroke="#3a2414" strokeWidth={3.4} strokeLinecap="round"><path d={squig(8, 40 + i * 52, 210 + ((i * 53) % 90), 40 + i)} /><path d={squig(400, 40 + i * 52, 90, 60 + i)} /></g>)}</svg>, clamp(t / 0.5), -1.6)}
        <Box x={880} y={470} w={160} style={{ textAlign: 'center' }}><Rv p={clamp((t - 0.4) / 0.4)}><Hd s={130} c={C.goldHi} style={light}>=</Hd></Rv></Box>
        <Box x={1080} y={250} w={640} h={600} style={{ opacity: clamp(o * 1.5), transform: `rotate(1.4deg) scale(${0.94 + 0.06 * backOut(o)})` }}>
          <svg width={640} height={600} style={{ position: 'absolute' }}><rect x={4} y={4} width={632} height={592} rx={12} fill="rgba(24,14,8,0.55)" stroke={C.goldHi} strokeWidth={5} strokeDasharray="24 16" strokeDashoffset={-dash} /></svg>
          <div style={{ position: 'absolute', inset: 0, textAlign: 'center', paddingTop: 44 }}><Hd s={88} c={C.goldHi}>పాత లెక్క</Hd><Hd s={270} style={{ lineHeight: 1.25, transform: `scale(${1 + 0.04 * Math.sin(T * 4)})` }}>?</Hd></div>
        </Box>
      </AbsoluteFill>
    </>
  );
};

// ---------------------------------------------------------------- p71 the list of 1926
const y1926: Scene = ({ t, d, T, on }) => {
  const w = on('n837', 1.7);
  return (
    <>
      <Ground t={T} tone="teak" lx={0.35} ly={0.6} />
      <Box x={130} y={300 - 10 * (t / d)} style={{ transform: `rotate(-2deg) scale(${lerp(0.98, 1.05, t / d)})`, transformOrigin: '50% 60%', opacity: clamp(t / 0.4) }}><Ledger p={Math.max(0.12 * clamp(t / 3), 0.12 + 0.88 * w)} w={980} /></Box>
      <YearRibbon at={1926} from={2025} appear={t / 0.5} p={on('year', 1.4)} y={128} />
      <Box x={1210} y={330} w={650}>
        {on('year') <= 0 && <Rv p={clamp((t - 0.25) / 0.5)} style={{ marginTop: 90 }}><Hd s={100} c={C.goldHi} style={light}>ఒడిశా ప్రభుత్వ<br />పత్రిక ప్రకారం</Hd></Rv>}
        <Rv p={on('year', 0.5)}><Hd s={130} c={C.cream} style={light}>1926</Hd></Rv>
        {on('n837') > 0 && <div style={{ transform: `scale(${bump(on('n837', 1.9) * 1.0)})`, transformOrigin: '0 50%' }}><Counter to={837} p={on('n837', 1.5)} s={250} /></div>}
        <Rv p={on('n837', 0.5, 0.5)}><Hd s={78} style={light}>వస్తువుల జాబితా</Hd></Rv>
        <Tag k="rec" p={on('list', 0.4, 0.3)} s={40} style={{ marginTop: 18 }} />
      </Box>
    </>
  );
};
const LockBig: React.FC<{ p: number; s: number }> = ({ p, s }) => {     // the shackle snaps shut at p 0.6
  const up = (1 - smooth(clamp((p - 0.45) / 0.25))) * 14;
  return p <= 0 ? null : (
    <svg width={s} height={s * 1.15} viewBox="0 0 100 115" style={{ opacity: clamp(p * 3), transform: `translateY(${(1 - easeOut(clamp(p * 2))) * -40}px)`, filter: 'drop-shadow(0 8px 10px rgba(42,26,14,0.35))' }}>
      <path d={`M27 ${58 - up} V${36 - up} a23 23 0 0 1 46 0 V58`} fill="none" stroke="#5a4a3c" strokeWidth={11} />
      <rect x={12} y={52} width={76} height={56} rx={10} fill="#8d6420" /><rect x={12} y={52} width={76} height={26} rx={10} fill="#c18f3a" /><circle cx={50} cy={76} r={7.5} fill="#2A1A0E" /><path d="M50 78 l-5 18 h10 z" fill="#2A1A0E" />
    </svg>
  );
};
const room1926: Scene = ({ t, d, on }) => (
  <>
    <Art id="04_record_room" from={[0.36, 0.36, 1.36]} to={[0.4, 0.56, 1.27]} u={t / d} scrim="R" scrimK={0.7} />
    <Panel p={clamp(t / 0.5)} side="R" w={820} y={210} pad="44px 54px 40px">
      <Kicker s={36}>1926 జాబితా ఉన్న చోటు</Kicker>
      <Hd s={92} c={C.ink} style={{ lineHeight: 1.3 }}>పూరీ కలెక్టరేట్</Hd>
      <Rv p={on('room', 0.5, 0.4)}><Bd s={56}>రికార్డు గది</Bd></Rv>
      <Rule p={on('locks')} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 22, height: 170 }}>
        <LockBig p={on('locks', 0.7)} s={130} /><LockBig p={on('locks', 0.7, 0.4)} s={130} />
        <Rv p={on('locks', 0.4, 0.3)}><Hd s={96} c={C.red} style={{ marginLeft: 20 }}>2 తాళాలు</Hd></Rv>
      </div>
    </Panel>
    <Box x={1040} y={826}><Chip p={on('unseen', 0.35)} s={52} bg="rgba(86,104,122,0.96)">ఈ జాబితాను మేము చూడలేదు</Chip></Box>
  </>
);

// ---------------------------------------------------------------- p72 two attempts in the 1960s
const sixties: Scene = ({ t, T, on }) => {
  const a = on('n602', 1.7), b = on('n433', 1.5), s2 = on('second', 0.5), rep = on('report', 0.8), slide = smooth(on('report', 0.7, -0.5)), fly = smooth(on('report', 1.2, 0.2)), no = on('none', 0.4);
  const card = (x: number, p: number, dim: number, head: string, yr: string, n: number, to: number, c: string, foot: React.ReactNode) => (
    <Paper x={x} y={278} w={864} h={676} p={p} pad="26px 50px" from={x < 900 ? 'L' : 'R'} style={{ filter: dim ? `brightness(${1 - 0.22 * dim})` : undefined }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><div style={{ display: 'flex', alignItems: 'center', gap: 26 }}><Hd s={62} c={C.ink}>{head}</Hd><Tag k="rec" p={clamp(n / to * 3 - 2)} s={32} /></div><Ui s={40} c={C.inkSoft}>{yr}</Ui></div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 22, height: 156 }}>{n > 0 && <><Hd s={138} c={c} style={{ lineHeight: 1.25 }}>{Math.round(n)}</Hd><Bd s={46}>వస్తువులు {to === 602 ? 'సరిచూశారు' : 'మాత్రమే'}</Bd></>}</div>
      <Dots n={n} c={c} />
      <div style={{ position: 'absolute', left: 50, right: 40, bottom: 20, height: 92, display: 'flex', alignItems: 'center' }}>{foot}</div>
    </Paper>
  );
  return (
    <>
      <Ground t={T} tone="desk" />
      <YearRibbon at={1960} from={1926} appear={t / 0.4} p={on('year', 1.2)} y={128} />
      {on('first') <= 0 && <Box x={0} y={420} w={W} style={{ textAlign: 'center' }}>
        <Rv p={on('year', 0.5)}><Hd s={130} style={light}>1960ల్లో</Hd></Rv><Rv p={on('two', 0.5)}><Hd s={170} c={C.goldHi} style={{ ...light, lineHeight: 1.3 }}>2 ప్రయత్నాలు</Hd></Rv>
      </Box>}
      {card(lerp(528, 60, slide), on('first', 0.5), s2 * 0.8, 'మొదటిసారి', '1962–1964', 602 * easeOut(a), 602, C.rec, (
        <Rv p={rep} dx={-60} dy={0} style={{ display: 'flex', alignItems: 'center', gap: 20 }}><Icon k="doc" s={70} c={C.rec} /><Icon k="ok" s={50} c={C.rec} /><Bd s={46}>నివేదిక కమిటీ ముందుకు వచ్చింది</Bd></Rv>
      ))}
      {rep > 0 && s2 < 1 && <div style={{ opacity: clamp(1 - on('second', 0.3, -0.25)) }}>
        <Box x={1330} y={400} w={400} h={400} style={{ borderRadius: '50%', border: `6px solid ${C.gold}`, background: 'rgba(24,14,8,0.75)', boxSizing: 'border-box', textAlign: 'center', paddingTop: 220, opacity: clamp(rep * 2), boxShadow: `0 0 ${70 * clamp(fly * 4 - 3)}px rgba(255,217,138,0.6)` }}><Hd s={92} style={light}>కమిటీ</Hd></Box>
        <Box x={lerp(800, 1452, fly)} y={lerp(780, 440, fly) - 110 * Math.sin(fly * Math.PI)} w={156} h={190} style={{ transform: `rotate(${lerp(-14, 3, fly)}deg)`, background: C.paper, borderRadius: 6, boxShadow: '0 20px 34px rgba(0,0,0,0.55)', textAlign: 'center' }}><Ui s={40} w={800} c={C.red} style={{ marginTop: 14 }}>నివేదిక</Ui><svg width={130} height={90}>{[0, 1, 2].map((i) => <path key={i} d={squig(6, 24 + i * 28, 100, 820 + i)} fill="none" stroke="#3a2414" strokeWidth={3} />)}</svg></Box>
      </div>}
      {card(996, s2, 0, 'రెండోసారి', '1967', 433 * easeOut(b), 433, C.red, (
        <Rv p={no} dy={0} dx={40} style={{ display: 'flex', alignItems: 'center', gap: 20 }}><Icon k="x" s={62} c={C.red} /><Hd s={62} c={C.red}><Mark p={on('none', 0.7, 0.2)}>నివేదికే ఇవ్వలేదు</Mark></Hd></Rv>
      ))}
    </>
  );
};

// ---------------------------------------------------------------- p73 seventy-two days of 1978
const MONTHS: [string, number, number][] = [['మే', 31, 1], ['జూన్', 30, 4], ['జూలై', 31, 6]];   // 1 May 1978 was a Monday; Sunday first
const cal1978: Scene = (sp) => {
  const { t, T, on } = sp;
  const run = on('may', 0.3) > 0 ? 1 + 71 * smooth(clamp((sp.T - (sp.bt.cues.run ?? 0)) / Math.max(0.5, (sp.bt.cues.july ?? 1) + 1.0 - (sp.bt.cues.run ?? 0)))) : 0;
  const base = [0, 31, 61];                                      // day-of-count = base + date - 12
  return (
    <>
      <Ground t={T} tone="stone" lx={0.5} ly={0.2} />
      <Box x={70} y={118} w={1300}>
        <Rv p={clamp(t / 0.5)}><Ui s={52} c={C.goldHi} style={light}>చివరిసారి పూర్తయిన లెక్క</Ui></Rv>
        <Rv p={on('year', 0.5)}><Hd s={168} style={{ ...light, lineHeight: 1.12 }}>1978</Hd></Rv>
      </Box>
      <Box r={70} y={132} style={{ textAlign: 'right' }}>
        {run > 0 && <div style={{ display: 'flex', alignItems: 'baseline', gap: 24, transform: `scale(${1 + 0.1 * Math.sin(on('days', 0.6) * Math.PI)})`, transformOrigin: '100% 50%' }}><Hd s={190} c={C.goldHi} style={{ ...light, lineHeight: 1.15 }}>{Math.round(run)}</Hd><Hd s={88} style={light}>రోజులు</Hd></div>}
      </Box>
      <AbsoluteFill style={{ transform: `scale(${1 + 0.0022 * t})`, transformOrigin: '50% 75%' }}>
        {MONTHS.map(([name, len, off], m) => (
          <Paper key={name} x={70 + m * 604} y={378} w={572} h={568} p={clamp((t - 0.4 - m * 0.18) / 0.5)} rot={[-0.7, 0.4, -0.3][m]} pad="16px 30px">
            <Hd s={60} c={C.red} style={{ lineHeight: 1.3 }}>{name}</Hd>
            <div style={{ position: 'relative', height: 440 }}>
              {['ఆ', 'సో', 'మం', 'బు', 'గు', 'శు', 'శ'].map((x, i) => <div key={i} style={{ position: 'absolute', left: i * 73, width: 73, textAlign: 'center', fontFamily: FONT.ui, fontWeight: 700, fontSize: 28, color: C.inkSoft }}>{x}</div>)}
              {Array.from({ length: len }, (_, i) => {
                const c = off + i, k = base[m] + i + 1 - 12, inn = k >= 1 && k <= 72, f = inn ? clamp(run - k + 1) : 0, edge = k === 1 || k === 72;
                return (
                  <div key={i} style={{ position: 'absolute', left: (c % 7) * 73, top: 42 + Math.floor(c / 7) * 65, width: 73, height: 62, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {f > 0 && <div style={{ position: 'absolute', width: 58, height: 58, borderRadius: edge ? 12 : '50%', background: edge ? C.red : '#D99A2B', transform: `scale(${backOut(f) * (edge ? 1.14 : 1)})` }} />}
                    <span style={{ position: 'relative', fontFamily: FONT.ui, fontWeight: inn ? 800 : 500, fontSize: 36, lineHeight: 1, marginTop: 8, color: f > 0.5 ? '#fff' : inn ? C.ink : 'rgba(42,26,14,0.4)' }}>{i + 1}</span>
                  </div>
                );
              })}
            </div>
          </Paper>
        ))}
      </AbsoluteFill>
      <Box x={690} y={190} w={560} style={{ textAlign: 'center' }}><Tag k="rec" p={on('days', 0.4, 0.4)} s={36} style={{ marginBottom: 12 }} /><br /><Chip p={on('may', 0.4)} s={46}>మే 13{on('july') > 0 ? ' → జూలై 23' : ' నుంచి'}</Chip></Box>
    </>
  );
};

// ---------------------------------------------------------------- p74 the gold of 1978
const Table3: React.FC = () => (
  <>
    <Floor size={[3.2, 1.8]} mat="teak" position={[0, 0, 0.1]} receiveShadow />
    <Panel3 size={[6, 3]} mat="stone" position={[0, 1.0, -0.85]} receiveShadow />
  </>
);
const gold: Scene = (sp) => {
  const { t, T, on } = sp;
  const cam = handheld(camPath([
    { t: -1.2, pos: [0.36, 0.3, 0.6], look: [0.24, 0.03, 0.12], fov: 36 },
    { t: 2.4, pos: [0.26, 0.31, 0.74], look: [0.05, 0.1, 0.05], fov: 36 },
    { t: 9.5, pos: [-0.1, 0.42, 1.2], look: [-0.17, 0.255, 0], fov: 37 },
  ], t), t, 0.25);
  const sw = since(sp, 'weight'), fall = ss(0, 0.45, sw), s2 = Math.max(0, sw - 0.45);
  const tilt = sw < 0.45 ? -1 : -1 * Math.exp(-s2 * 1.5) * Math.cos(s2 * 4.2) + 0.03;
  return (
    <>
      <Stage3D cam={cam} shadows q={0.75} exposure={1.25} envRot={t * 8}>
        <LampLight pos={[0.62, 0.62, 0.62]} t={T} castShadow intensity={0.62} flame={false} />
        <Table3 />
        <Balance position={[0.12, 0, -0.08]} tilt={tilt} swing={2.2 * Math.sin(t * 2.6) * Math.exp(-Math.abs(sw) * 0.5)}
          left={<><Weight size={1.2} position={[-0.012, 0, 0]} /><Weight size={0.75} position={[0.026, 0, 0.016]} /></>}
          right={<group position={[0, 0.2 * (1 - fall), 0]} scale={fall > 0 ? 1 : 0.0001}><Armlet position={[0, 0, 0]} scale={0.92} rotation={[0, 0.3, 0]} /><Bangle position={[0.004, 0.022, 0.004]} scale={1.05} rotation={[0.16, 0.5, 0.12]} /><EarOrnament position={[0, 0.012, 0.004]} scale={0.9} hang={false} /></group>} />
        <VelvetTray color="yellow" position={[0.36, 0, 0.17]} rotation={[0, -0.22, 0]}>
          <Necklace position={[-0.09, TRAY_Y, -0.01]} strands={4} gem="#a3141c" /><Armlet position={[0.06, TRAY_Y, -0.07]} /><Armlet position={[0.15, TRAY_Y, -0.05]} rotation={[0, -0.4, 0]} gem="#a3141c" />
          <EarOrnament position={[0.05, TRAY_Y, 0.06]} /><EarOrnament position={[0.095, TRAY_Y, 0.065]} rotation={[0, -0.3, 0]} /><Bangle position={[0.155, TRAY_Y, 0.06]} />
        </VelvetTray>
        <WeightSet position={[-0.02, 0, 0.22]} rotation={[0, 0.25, 0]} />
        <VelvetWrap color="yellow" position={[0.38, 0, -0.26]} size={0.75} /><VelvetWrap color="yellow" position={[0.53, 0, -0.2]} size={0.6} seed={3} />
        <Dust t={T} centre={[0, 0.35, 0.05]} size={[1.4, 0.7, 0.8]} count={110} light={[0.6, 0.6, 0.5]} reach={0.9} mote={0.0025} />
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(12,7,3,0.86) 0%, rgba(12,7,3,0.55) 38%, rgba(12,7,3,0) 62%)' }} />
      <Box x={80} y={150} w={1000}>
        <Rv p={clamp((t - 0.3) / 0.5)}><Ui s={44} c={C.goldHi} style={light}>1978 లెక్క · శాసనసభకు చెప్పినది</Ui></Rv>
        <Rv p={on('items', 0.5)}><Hd s={70} style={{ ...light, marginTop: 14 }}>బంగారు వస్తువులు</Hd></Rv>
        {on('n454') > 0 && <Counter to={454} p={on('n454', 1.1)} s={210} />}
        {on('n12838') > 0 && <div style={{ marginTop: 6 }}><Rule p={on('weight', 0.6)} c="rgba(231,178,74,0.6)" m={8} /><Counter to={12838} p={on('n12838', 1.7)} s={210} unit="భరీలు" /></div>}
        <Tag k="rec" p={on('n12838', 0.4, 2.0)} s={40} style={{ marginTop: 14 }} />
      </Box>
    </>
  );
};
/** A gold disc of one bhari, turning slowly. */
const Disc: React.FC<{ s: number; T: number }> = ({ s, T }) => {
  const a = Math.sin(T * 0.9) * 0.45, sx = Math.cos(a), th = Math.sin(a) * s * 0.07;
  return (
    <div style={{ position: 'relative', width: s, height: s, filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.6))' }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', transform: `translateX(${-th}px) scaleX(${sx})`, background: '#7d5313' }} />
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', transform: `scaleX(${sx})`, background: `conic-gradient(from ${a * 200 + 30}deg, #c98f2b, #ffe9a8, #d79f39, #9c6a1a, #f4cf74, #b57d22, #ffe49a, #c98f2b)`, border: `${s * 0.035}px solid #e6b655`, boxSizing: 'border-box' }}>
        <svg viewBox="0 0 100 100" style={{ position: 'absolute', inset: 0 }}>{Array.from({ length: 48 }, (_, i) => <circle key={i} cx={50 + 44 * Math.cos((i * Math.PI) / 24)} cy={50 + 44 * Math.sin((i * Math.PI) / 24)} r={1.5} fill="#8d5f17" />)}<circle cx={50} cy={50} r={38} fill="none" stroke="#8d5f17" strokeWidth={1} /></svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT.head, fontSize: s * 0.24, color: '#5f3c0a', textShadow: '0 2px 0 rgba(255,240,190,0.7)', paddingTop: s * 0.05 }}>1 భరీ</div>
      </div>
    </div>
  );
};
const bhari: Scene = ({ t, T, on }) => {
  const so = on('so', 0.6), k = smooth(on('so', 0.5, -0.42));      // the coin shrinks first, then the card comes in under it
  return (
    <>
      <Ground t={T} tone="teak" lx={0.25} ly={0.45} />
      <Box x={lerp(170, 130, k)} y={lerp(260, 190, k)} style={{ transform: `scale(${(0.7 + 0.3 * backOut(clamp(t / 0.5))) * lerp(1, 0.72, k)})`, transformOrigin: '0 0' }}><Disc s={520} T={T} /></Box>
      <Box x={lerp(800, 620, k)} y={lerp(300, 190, k)} w={1100}>
        <Rv p={on('tola', 0.45)}><Hd s={120} style={light}>= 1 తులం</Hd></Rv>
        <Rv p={on('gram', 0.5)}><Hd s={158} c={C.goldHi} style={{ ...light, lineHeight: 1.3, whiteSpace: 'nowrap' }}>= 11.66 గ్రాములు</Hd></Rv>
      </Box>
      {so > 0 && <Paper x={130} y={600} w={1660} h={340} p={so} pad="34px 60px" rot={-0.5}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 270 }}>
          <div><Kicker s={38}>1978 లెక్క · బంగారం</Kicker><Hd s={84} c={C.ink}>12,838 భరీలు</Hd><div style={{ display: 'flex', alignItems: 'center', gap: 24 }}><Sub s={44}>× 11.66 గ్రా</Sub><Tag k="rec" p={on('kg', 0.4, 0.8)} s={34} /></div></div>
          <Hd s={130} c={C.inkSoft}>→</Hd>
          <div style={{ width: 760, visibility: on('kg') > 0 ? undefined : 'hidden' }}><Bd s={48}>సుమారు</Bd><div style={{ transform: `scale(${bump(on('kg', 0.8))})`, transformOrigin: '0 60%' }}><Counter to={150} from={0} p={on('kg', 0.8)} s={190} c={C.red} unit="కిలోలు" /></div></div>
        </div>
      </Paper>}
    </>
  );
};
const wrong128: Scene = ({ t, T, on }) => {
  const st = on('strike', 0.45), end = on('bharis', 0.5);
  return (
    <>
      <Ground t={T} tone="desk" />
      <Box x={lerp(500, 120, smooth(on('ten', 0.7, 0.9)))} y={150} w={860} h={600} style={{ opacity: clamp(t / 0.3), transform: `translateY(${(1 - easeOut(clamp(t / 0.6))) * -260}px) rotate(${lerp(-9, -2.6, easeOut(clamp(t / 0.6))) + 0.08 * t}deg)`, background: '#E4DFD2', boxShadow: '0 30px 60px rgba(0,0,0,0.55)', padding: '36px 48px', boxSizing: 'border-box' }}>
        <div style={{ borderTop: '6px double #3a342b', borderBottom: '3px solid #3a342b', padding: '12px 0 16px', textAlign: 'center' }}><Hd s={64} c="#2c2720">చాలా వార్తల్లో</Hd></div>
        <div style={{ textAlign: 'center', height: 216 }}><Rv p={on('n128', 0.4)}><Hd s={156} c="#2c2720" style={{ lineHeight: 1.45, whiteSpace: 'nowrap' }}><Strike p={st} h={16}>128 కిలోలు</Strike></Hd></Rv></div>
        <svg width={764} height={200} style={{ position: 'absolute', left: 48, top: 380 }}>{Array.from({ length: 10 }, (_, i) => <rect key={i} x={i % 2 ? 400 : 0} y={14 + Math.floor(i / 2) * 36} width={364 - (i > 7 ? 120 : 0)} height={13} fill="rgba(44,39,32,0.28)" />)}</svg>
        <Box x={48} y={386} w={764} style={{ background: '#E4DFD2' }}><Rv p={on('ten', 0.45)}><Bd s={54} c={C.red} style={{ textAlign: 'center', paddingTop: 26, paddingBottom: 26, borderTop: `3px solid ${C.red}` }}>1 భరీ = <b>10 గ్రా</b> అని లెక్కేస్తే</Bd></Rv></Box>
      </Box>
      <Paper x={1030} y={190} w={790} h={530} p={on('strike', 0.6, 0.5)} rot={1.4} from="R" pad="36px 52px">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><Hd s={64} c={C.rec}>అసలు బరువుతో</Hd><Tag k="rec" p={on('strike', 0.4, 1.0)} s={34} /></div><Rule />
        <Hd s={132} c={C.rec} style={{ lineHeight: 1.6, whiteSpace: 'nowrap', textAlign: 'center' }}>≈ 150 కిలోలు</Hd>
        <Bd s={54} style={{ borderTop: `3px solid ${C.rec}`, paddingTop: 20, textAlign: 'center' }}>1 భరీ = <b>11.66 గ్రా</b></Bd>
      </Paper>
      <Box x={0} y={800} w={W} style={{ textAlign: 'center' }}><Rv p={end}><Hd s={96} c={C.goldHi} style={light}>మేము చెప్పేది భరీల్లోనే: 12,838</Hd></Rv></Box>
    </>
  );
};

// ---------------------------------------------------------------- p75 the silver, and two answers that differ
const lathe = (pts: [number, number][], n = 60) => {
  const c = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.LatheGeometry(c.getPoints(n), 72);
};
const Vessel: React.FC<{ g: THREE.BufferGeometry; position: V3; rotation?: V3; scale?: number; rep?: [number, number] }> = ({ g, rep = [3, 2], ...r }) => <mesh geometry={g} material={mat('silver', { repeat: rep, rough: 0.72, env: 1.5 })} castShadow receiveShadow {...r} />;
const useVessels = () => useMemo(() => ({
  pot: lathe([[0, 0], [0.034, 0.001], [0.037, 0.006], [0.028, 0.014], [0.05, 0.034], [0.067, 0.066], [0.058, 0.098], [0.031, 0.118], [0.027, 0.128], [0.042, 0.141], [0.047, 0.146], [0.043, 0.1475], [0.026, 0.132], [0.02, 0.12]], 90),
  bowl: lathe([[0, 0], [0.025, 0.0005], [0.028, 0.005], [0.024, 0.01], [0.048, 0.024], [0.064, 0.05], [0.067, 0.058], [0.063, 0.057], [0.045, 0.028], [0.018, 0.015], [0, 0.014]]),
  plate: lathe([[0, 0], [0.1, 0], [0.118, 0.004], [0.124, 0.018], [0.129, 0.0195], [0.127, 0.022], [0.119, 0.02], [0.112, 0.006], [0.098, 0.003], [0, 0.003]]),
  lamp: lathe([[0, 0], [0.052, 0.001], [0.054, 0.008], [0.03, 0.018], [0.011, 0.03], [0.009, 0.06], [0.016, 0.07], [0.009, 0.08], [0.008, 0.15], [0.016, 0.16], [0.01, 0.17], [0.03, 0.182], [0.05, 0.196], [0.047, 0.198], [0.026, 0.188], [0.006, 0.187], [0.004, 0.21], [0.009, 0.219], [0, 0.23]], 110),
}), []);
const silver: Scene = ({ t, T, on }) => {
  const g = useVessels();
  const cam = handheld(camPath([
    { t: -1.5, pos: [-0.72, 0.17, 0.62], look: [-0.34, 0.08, -0.02], fov: 34 },
    { t: 7.5, pos: [0.02, 0.3, 0.92], look: [0.1, 0.09, -0.04], fov: 36 },
  ], t), t, 0.25);
  return (
    <>
      <Stage3D cam={cam} shadows q={0.7} exposure={1.3} envRot={40 + t * 14}>
        <LampLight pos={[-0.55, 0.6, 0.55]} t={T} castShadow intensity={0.5} color="#fff0dc" flame={false} />
        <Table3 />
        <Vessel g={g.pot} position={[-0.42, 0, 0.0]} scale={1.15} /><Vessel g={g.lamp} position={[-0.25, 0, -0.16]} scale={1.2} /><Vessel g={g.pot} position={[-0.1, 0, -0.14]} scale={0.9} /><Vessel g={g.bowl} position={[-0.3, 0, 0.09]} />
        <Vessel g={g.plate} position={[-0.08, 0, 0.1]} rep={[6, 1]} /><Vessel g={g.bowl} position={[-0.08, 0.004, 0.1]} scale={0.72} />
        <Vessel g={g.lamp} position={[-0.5, 0, -0.3]} scale={1.35} /><Vessel g={g.pot} position={[-0.6, 0, -0.12]} scale={0.8} />
        <Bangle metal="silver" position={[-0.3, 0, 0.22]} /><Bangle metal="silver" position={[-0.24, 0.0, 0.25]} rotation={[0, 0.7, 0]} scale={0.9} />
        <VelvetWrap color="white" position={[0.24, 0, 0.0]} size={0.8} /><VelvetWrap color="white" position={[0.36, 0, -0.1]} size={0.66} seed={4} />
        <Dust t={T} centre={[0, 0.3, 0]} size={[1.4, 0.6, 0.7]} count={90} light={[-0.5, 0.5, 0.4]} reach={0.8} mote={0.0025} />
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(270deg, rgba(10,8,7,0.9) 0%, rgba(10,8,7,0.62) 40%, rgba(10,8,7,0) 62%)' }} />
      <Box x={960} y={210} w={900} style={{ textAlign: 'right' }}>
        <Rv p={clamp((t - 0.1) / 0.45)}><Hd s={78} style={light}>వెండి వస్తువులు</Hd></Rv>
        {on('n293') > 0 && <div style={{ display: 'flex', justifyContent: 'flex-end' }}><Counter to={293} p={on('n293', 1.1)} s={220} c="#EEF1F4" /></div>}
        <Rule p={on('weight', 0.5)} c="rgba(238,241,244,0.5)" m={8} />
        {on('n22153') > 0 && <div style={{ display: 'flex', justifyContent: 'flex-end' }}><Counter to={22153} p={on('n22153', 1.6)} s={190} c="#EEF1F4" unit="భరీలు" /></div>}
        <Tag k="rec" p={on('n22153', 0.4, 1.7)} s={40} style={{ marginTop: 14 }} />
      </Box>
    </>
  );
};
const silverdiff: Scene = ({ t, T, on }) => {
  const df = on('diff', 0.5), why = on('why', 0.45);
  const card = (x: number, p: number, yr: string, a: string, b: string, c: string, rot: number) => (
    <Paper x={x} y={130} w={780} h={510} p={p} rot={rot} pad="34px 54px" from={x < 900 ? 'L' : 'R'}>
      <Kicker s={42}>శాసనసభ సమాధానం</Kicker><Hd s={72} c={C.ink}>{yr}</Hd><Rule m={12} />
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 20 }}><Hd s={104} c={c}>{a}</Hd><Bd s={48}>వస్తువులు</Bd></div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 20 }}><Hd s={104} c={c}>{b}</Hd><Bd s={48}>భరీలు</Bd></div>
    </Paper>
  );
  return (
    <>
      <Ground t={T} tone="stone" lx={0.5} ly={0.3} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.004 * t})` }}>
        {card(130, clamp((t + 0.1) / 0.45), '2018', '293', '22,153', C.ink, -1)}
        {card(1010, on('other', 0.5), '2019 నవంబరు', '236', '18,815', C.red, 1)}
        <Box x={885} y={310} w={150} style={{ textAlign: 'center' }}><div style={{ opacity: clamp(df * 2), transform: `scale(${backOut(df)})`, width: 150, height: 150, borderRadius: '50%', background: C.red, border: '5px solid #fff', boxSizing: 'border-box', boxShadow: '0 14px 34px rgba(0,0,0,0.5)', fontFamily: FONT.en, fontWeight: 700, fontSize: 110, color: '#fff', lineHeight: '146px' }}>≠</div></Box>
      </AbsoluteFill>
      <Box x={0} y={690} w={W} style={{ textAlign: 'center' }}>
        <Rv p={on('diff', 0.5, 0.6)}><Hd s={76} style={light}>తేడా: 57 వస్తువులు · 3,338 భరీలు</Hd></Rv>
        <Rv p={why} style={{ marginTop: 22, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 30 }}><Hd s={76} c={C.goldHi} style={light}>కారణం?</Hd><Tag k="unk" s={56} label="ఎవరూ చెప్పలేదు" /></Rv>
      </Box>
    </>
  );
};

// ---------------------------------------------------------------- p76 where the gold was
const IN1: V3 = [-0.5, 0, -2.45], F1: V3 = [-1.2, 0, 3.0], F2: V3 = [-0.75, 0, 1.55], DLY: V3 = [0.2, 0.12, 7.35], BS = 6.4;
const topOf = (p: V3, bars: number, per: number): V3 => [p[0], p[1] + Math.ceil(bars / per) * 0.02 * BS, p[2]];
const split: Scene = (sp) => {
  const { t, T, on } = sp;
  const cam = handheld(camPath([
    { t: -1.5, pos: [6.4, 14.4, 4.0], look: [0, 0.2, 0.4], fov: 38 },
    { t: 3.4, pos: [4.6, 8.4, -1.6], look: [-0.1, 0.8, -2.0], fov: 38 },
    { t: 8.8, pos: [5.0, 9.2, -0.9], look: [-0.1, 0.8, -1.5], fov: 38 },
    { t: 12.2, pos: [6.8, 13.0, 2.6], look: [0, 0.7, 2.1], fov: 40 },
    { t: 16, pos: [6.9, 13.2, 3.0], look: [0, 0.7, 2.25], fov: 40 },
  ], t), t, 0.6);
  const a = 44 * ss(0, 1.9, since(sp, 'gold')), b = 82 * ss(0, 1.6, since(sp, 'rest')), c = 3 * ss(0, 0.6, since(sp, 'daily'));
  const dAt = project(cam, topOf(DLY, 3, 3));
  const third = on('third', 0.5), hi = on('n4364', 0.5), fe = on('fest', 0.5), dl = on('daily', 0.5);
  return (
    <>
      <Stage3D shadows {...TREASURY_CUT_STAGE} q={0.65} cam={cam}>
        <Treasury t={T} cutaway="top" lamp={0} outerLamp={mix(0.35, 0.9, ss(-0.4, 0.8, since(sp, 'rest')))} diya={false} />
        {/* the inner lamp's light without its flame, which was a stray spark on the floor from above (same place and strength as lamp={1} in the cutaway) */}
        <LampLight pos={[TREASURY.lampSpot[0], 0.62, TREASURY.lampSpot[2]]} t={T} intensity={1.35 * 0.45} color="#ffca96" flame={false} distance={9} />
        <GoldStack n={a} per={4} scale={BS} position={IN1} rotation={[0, 0.3, 0]} />
        <GoldStack n={Math.min(41, b)} per={4} scale={BS} position={F1} rotation={[0, 0.3, 0]} seed={2} />
        <GoldStack n={Math.max(0, b - 41)} per={4} scale={BS} position={F2} rotation={[0, 0.3, 0]} seed={3} />
        {/* the daily-use store was a third place, neither of the two rooms: its gold stands outside the walls on its own plinth */}
        <Block size={[1.5, 0.58, 1.3]} mat="stoneBlock" r={0.02} position={[DLY[0], DLY[1] - 0.29, DLY[2]]} castShadow receiveShadow />
        <GoldStack n={c} per={3} scale={BS} position={DLY} rotation={[0, 0.3, 0]} seed={4} />
      </Stage3D>
      <Box x={70} y={130} w={900}>
        <Rv p={Math.min(on('wonder', 0.5), 1 - on('gold', 0.4))}><Hd s={104} c={C.goldHi} style={light}>బంగారం ఎక్కడ ఉంది?</Hd></Rv>
      </Box>
      <Pin at={project(cam, topOf(IN1, a, 4))} p={on('inner', 0.5)} up={64}>
        <div style={{ background: DARK, border: `2px solid ${C.gold}`, borderRadius: 16, padding: '14px 30px 4px', boxShadow: '0 14px 34px rgba(0,0,0,0.6)' }}>
          <Ui s={42} c={C.cream}>సీలు వేసిన లోపలి గది</Ui>
          {hi > 0 && <Hd s={92} c={C.goldHi} style={{ lineHeight: 1.3 }}>{inr(4364 * easeOut(on('n4364', 1.2)))} భరీలు</Hd>}
        </div>
      </Pin>
      <Pin at={project(cam, topOf(F1, 41, 4))} p={fe} up={70} dx={-60}>
        <div style={{ background: DARK, border: `2px solid ${C.gold}`, borderRadius: 16, padding: '12px 26px 2px' }}><Ui s={42} c={C.cream}>పండుగల నగలు</Ui><Hd s={72} c={C.goldHi} style={{ lineHeight: 1.3 }}>{inr(8175 * easeOut(on('fest', 0.9)))} <span style={{ fontSize: 50 }}>భరీలు</span></Hd></div>
      </Pin>
      <Pin at={dAt} p={dl} up={80} dx={Math.max(0, 262 - dAt[0])}>
        <div style={{ background: DARK, border: `2px solid ${C.gold}`, borderRadius: 16, padding: '12px 26px 2px' }}><Ui s={42} c={C.cream}>రోజూ వాడే నగలు</Ui><Hd s={72} c={C.goldHi} style={{ lineHeight: 1.3 }}>{inr(299 * easeOut(on('daily', 0.7)))} <span style={{ fontSize: 50 }}>భరీలు</span></Hd></div>
      </Pin>
      {/* the same gold as one bar: a third and the rest */}
      <Box x={1190} y={820} w={670} style={{ opacity: clamp(third * 1.6) }}>
        <Ui s={42} c={C.cream} style={{ ...light, textAlign: 'right' }}>లోపలి గదిలో: <b style={{ color: C.goldHi }}>సుమారు 1/3 వంతు</b></Ui>
        <div style={{ position: 'relative', height: 50, marginTop: 6, borderRadius: 10, overflow: 'hidden', background: 'rgba(255,246,226,0.2)', border: '2px solid rgba(255,246,226,0.7)' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${34 * easeOut(on('third', 0.9))}%`, background: `linear-gradient(180deg, ${C.goldHi}, #b57d22)` }} />
        </div>
      </Box>
      <Box x={64} y={888} style={{ display: 'flex', alignItems: 'center', gap: 20 }}><Chip p={on('gold', 0.5)} s={40}>పోలిక కోసం: 1 కడ్డీ = 100 భరీలు</Chip><Tag k="rec" p={on('third', 0.4, 0.5)} s={38} /></Box>
    </>
  );
};

// ---------------------------------------------------------------- p77 not weighed, never priced
const Pouch: React.FC<{ c: [string, string]; sway: number }> = ({ c, sway }) => (
  <svg width={150} height={190} viewBox="0 0 150 190" style={{ overflow: 'visible', filter: 'drop-shadow(0 14px 14px rgba(0,0,0,0.5))' }}>
    <path d="M42 62 C 4 86, 0 160, 30 176 C 56 186, 96 186, 120 176 C 150 160, 146 86, 108 62 Z" fill={c[0]} /><path d="M42 62 C 4 86, 0 160, 30 176 C 40 180, 48 181, 58 182 C 36 150, 40 96, 62 64 Z" fill={c[1]} opacity={0.55} />
    <path d="M44 60 C 30 40, 34 26, 26 16 C 48 26, 56 14, 74 20 C 92 12, 104 26, 124 16 C 116 28, 120 42, 106 60 Z" fill={c[0]} /><path d="M58 60 L52 26 M75 60 V24 M92 60 L98 26" stroke={c[1]} strokeWidth={4} opacity={0.6} />
    <path d="M40 61 Q75 72 110 61" stroke="#8f1d16" strokeWidth={8} fill="none" strokeLinecap="round" />
    <g transform={`rotate(${sway} 92 64)`}><path d="M92 64 V88" stroke="#8f1d16" strokeWidth={3} /><rect x={64} y={88} width={62} height={52} rx={6} fill="#F7ECD4" /><text x={95} y={129} textAnchor="middle" fontFamily={FONT.head} fontSize={42} fill={C.red}>?</text></g>
  </svg>
);
const unweighed: Scene = ({ t, T, on }) => {
  const outp = on('out', 0.7), rp = on('rupee', 0.5);
  const G: [string, string] = ['#D9A336', '#8a5c12'], S: [string, string] = ['#C9CCD0', '#73787f'];
  return (
    <>
      <Ground t={T} tone="desk" lx={0.7} ly={0.3} />
      <Paper x={70} y={124} w={840} h={826} p={clamp((t + 0.05) / 0.5)} rot={-0.8} from="L" pad="28px 44px">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><Hd s={66} c={C.ink}>1978 జాబితా</Hd><Tag k="rec" p={on('out', 0.4)} s={34} /></div>
        <div style={{ position: 'relative', height: 666, marginTop: 30 }}>
          {[0, 1, 2].map((i) => <div key={i} style={{ position: 'absolute', left: [0, 300, 530][i], width: [290, 220, 222][i], top: 0, textAlign: 'center', borderBottom: `4px solid ${C.red}`, whiteSpace: 'nowrap' }}><Ui s={44} w={800} c={i === 2 ? C.red : C.ink}>{['వస్తువు', 'బరువు', 'విలువ ₹'][i]}</Ui></div>)}
          <svg width={752} height={620} style={{ position: 'absolute', left: 0, top: 74 }}>
            {Array.from({ length: 11 }, (_, i) => <g key={i} fill="none" stroke="#3a2414" strokeWidth={3.4} strokeLinecap="round"><path d={squig(16, 40 + i * 52, 180 + ((i * 47) % 70), 500 + i)} /><path d={squig(350, 40 + i * 52, 110, 600 + i)} /><line x1={0} x2={752} y1={54 + i * 52} y2={54 + i * 52} stroke="rgba(42,26,14,0.2)" strokeWidth={1.5} /></g>)}
            <line x1={296} x2={296} y1={0} y2={610} stroke="rgba(179,38,30,0.4)" strokeWidth={2} /><line x1={526} x2={526} y1={0} y2={610} stroke="rgba(179,38,30,0.4)" strokeWidth={2} />
          </svg>
          {rp > 0 && <div style={{ position: 'absolute', left: 528, width: 226, top: 72, height: 594, borderRadius: 14, border: `7px solid ${C.red}`, boxSizing: 'border-box', background: 'rgba(255,205,70,0.28)', opacity: clamp(rp * 2), transform: `scale(${1.15 - 0.15 * easeOut(rp)})` }}>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 220, textAlign: 'center', opacity: on('blank', 0.3) }}><Hd s={84} c={C.red}>ఖాళీ</Hd></div></div>}
        </div>
      </Paper>
      <Box x={980} y={124} w={880}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 24 }}><Rv p={on('n14', 0.4)}><Hd s={170} c={C.goldHi} style={{ ...light, lineHeight: 1.15 }}>14</Hd></Rv><Rv p={on('n14', 0.4, 0.3)}><Hd s={78} style={light}>వస్తువులు</Hd></Rv></div>
      </Box>
      {Array.from({ length: 14 }, (_, i) => {
        const q = clamp((t - 0.1 - i * 0.07) / 0.4), col = i % 5, row = Math.floor(i / 5);
        return <Box key={i} x={990 + col * 172 + (row === 2 ? 86 : 0)} y={318 + row * 174} style={{ opacity: clamp(q * 2) , transform: `translateY(${(1 - backOut(q)) * -60}px) scale(0.84)`, transformOrigin: '50% 100%' }}><Pouch c={i < 8 ? G : S} sway={7 * Math.sin(T * 2 + i * 1.3)} /></Box>;
      })}
      <Box x={980} y={878}><Chip p={Math.min(on('noweigh', 0.4), 1 - on('rupee', 0.22, -0.22))} s={50}>{outp > 0 ? 'తూకం లేదు · జాబితాలో కలపలేదు' : 'తూకం వేయలేకపోయారు'}</Chip></Box>
      <Box x={980} y={878}><Chip p={rp} s={50} bg="rgba(179,38,30,0.95)">ఏ నగకూ రూపాయల్లో విలువ లేదు</Chip></Box>
    </>
  );
};
const crores: Scene = (sp) => {
  const { t, T, on } = sp;
  const stop = on('rec', 0.6), spin = since(sp, 'spin'), GL = ['?', '—', '?', '•', '?', '—'];
  const reel = (i: number) => {
    const halt = clamp((since(sp, 'rec') + 0.1 - i * 0.16) / 0.3), pos = halt >= 1 ? 0 : (T * (7 + i * 1.3) * (1 - 0.6 * halt)) % 6;
    return (
      <div key={i} style={{ position: 'relative', width: 200, height: 300, borderRadius: 20, overflow: 'hidden', background: 'linear-gradient(180deg,#b9a679 0%,#F7ECD4 30%,#F7ECD4 70%,#b9a679 100%)', border: `5px solid ${C.gold}`, boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
        {halt >= 1 ? <div style={{ position: 'absolute', inset: 0, textAlign: 'center', fontFamily: FONT.head, fontSize: 230, lineHeight: '312px', color: C.red }}>?</div>
          : [-1, 0, 1, 2].map((k) => <div key={k} style={{ position: 'absolute', left: 0, right: 0, top: (k - (pos % 1)) * 260 + 20, textAlign: 'center', fontFamily: FONT.head, fontSize: 200, lineHeight: '290px', color: C.ink, filter: 'blur(3px)', opacity: 0.75 }}>{GL[((Math.floor(pos) + k) % 6 + 6) % 6]}</div>)}
      </div>
    );
  };
  return (
    <>
      <Ground t={T} tone="night" lx={0.5} ly={0.4} />
      <Box x={0} y={140} w={W} style={{ textAlign: 'center' }}><Rv p={clamp(t / 0.45)}><Hd s={88} style={light}>రత్న భాండాగారం విలువ</Hd></Rv></Box>
      <Box x={0} y={340} w={W} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 26, transform: `scale(${1 + 0.008 * t})` }}>
        <Hd s={250} c={C.goldHi} style={{ ...light, lineHeight: 1, marginTop: 30 }}>₹</Hd>{[0, 1, 2, 3].map(reel)}
        <Rv p={clamp((spin - 0.3) / 0.4)} hold><Hd s={120} style={{ ...light, width: 500 }}>వేల కోట్లు</Hd></Rv>
      </Box>
      <Box x={0} y={716} w={W} style={{ textAlign: 'center' }}>
        {stop <= 0 ? <Chip p={on('said', 0.4)} s={56}>“ఇన్ని కోట్లు” అని ఎవరైనా చెబితే…</Chip>
          : <div style={{ paddingTop: 20 }}><Stamp p={on('sfx_stamp_2', 0.3, -0.35)} s={84} rot={-4} style={{ lineHeight: 1.6, padding: '14px 44px 12px' }}>మాకు ఏ రికార్డులోనూ కనిపించలేదు</Stamp></div>}
      </Box>
    </>
  );
};

// ---------------------------------------------------------------- p78 the jeweller from Tirupati
const magazine: Scene = ({ t, d, T, on }) => {
  const m = on('mag', 0.6), n = on('note', 0.5), y = on('noyear', 0.5);
  return (
    <>
      <Art id="08_palm_leaf" from={[0.6, 0.5, 1.12]} to={[0.5, 0.5, 1.25]} u={t / d} dim={0.45 + 0.17 * m} />
      <Box x={1010} y={300} w={840}><Rv p={Math.min(clamp((t - 0.2) / 0.5), 1 - on('mag', 0.35))}><Hd s={170} c={C.goldHi} style={{ ...light, lineHeight: 1.2 }}>1978 లెక్క</Hd><Hd s={84} style={light}>గురించి చెప్పే చోటే…</Hd></Rv></Box>
      {/* the open magazine: left page a cover, right page the paragraph */}
      <Box x={150} y={lerp(700, 150, easeOut(m))} w={640} h={790} style={{ opacity: clamp(m * 2), transform: `rotate(${lerp(-10, -2.5, easeOut(m)) + 0.1 * (t - 3)}deg)`, background: 'linear-gradient(160deg,#8C2A1C,#5e1710)', borderRadius: 6, boxShadow: '0 36px 70px rgba(0,0,0,0.65)', padding: 44, boxSizing: 'border-box' }}>
        <En s={96} c="#FFE9B8" style={{ fontStyle: 'normal', fontWeight: 700, lineHeight: 1 }}>Odisha<br />Review</En>
        <div style={{ height: 5, background: C.gold, margin: '26px 0' }} />
        <Hd s={56} c={C.cream}>ఒడిశా ప్రభుత్వ పత్రిక</Hd>
        <Ui s={44} c="#FFE9B8" style={{ marginTop: 6 }}>2022 జూన్–జూలై</Ui>
        <svg width={552} height={220} viewBox="0 0 552 220" style={{ position: 'absolute', left: 44, bottom: 40 }}><g fill="none" stroke={C.gold} strokeWidth={5} strokeLinejoin="round"><path d="M10 210 H542 M60 210 V150 H150 V210 M170 210 C 172 120, 200 60, 230 40 C 260 60, 288 120, 290 210 M310 210 V130 L370 92 L430 130 V210 M450 210 V160 L490 134 L530 160 V210" /><circle cx={230} cy={24} r={13} /></g></svg>
      </Box>
      <Paper x={880} y={180} w={940} h={720} p={n} rot={1} from="R" pad="44px 56px">
        <Kicker s={40}>పత్రిక రాసిన ఒక సంగతి</Kicker>
        <svg width={820} height={250}>{Array.from({ length: 5 }, (_, i) => <path key={i} d={squig(4, 36 + i * 48, i === 4 ? 420 : 780, 700 + i)} fill="none" stroke="#3a2414" strokeWidth={3.2} opacity={clamp(n * 6 - i)} />)}</svg>
        <Rule p={y} />
        <Rv p={y}><div style={{ display: 'flex', alignItems: 'center', gap: 26 }}><Hd s={96} c={C.ink}>సంవత్సరం:</Hd><Hd s={130} c={C.red} style={{ transform: `scale(${1 + 0.06 * Math.sin(T * 5)})` }}>?</Hd></div></Rv>
        <Tag k="unk" p={on('notsaid', 0.4)} s={48} label="పత్రిక రాయలేదు" />
      </Paper>
    </>
  );
};
const jeweller: Scene = ({ t, d, T, on }) => {
  const sun = on('sun', 1.6), stop = on('stop', 0.4), n = on('n26', 1.2);
  return (
    <>
      <Art id="14_jeweller" from={[0.5, 0.42, 1.06]} to={[0.66, 0.5, 1.3]} u={t / d} ease dim={0.62 * smooth(sun)} scrim="L" scrimK={0.65} />
      <AbsoluteFill style={{ background: `radial-gradient(900px 620px at 40% 0%, rgba(255,236,190,${0.16 * (1 - sun) * (1 + 0.15 * Math.sin(T * 1.7))}), rgba(0,0,0,0) 70%)` }} />
      <Box x={90} y={170} w={900}>
        <Rv p={Math.min(on('tpt', 0.5), 1 - on('n26', 0.3))}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, whiteSpace: 'nowrap' }}><Hd s={96} style={light}>తిరుపతి</Hd><svg width={250} height={60}><path d="M6 34 H236" stroke={C.goldHi} strokeWidth={6} strokeDasharray="16 12" strokeDashoffset={-T * 60} /><path d="M222 16 L244 34 L222 52" fill="none" stroke={C.goldHi} strokeWidth={6} /></svg><Hd s={96} c={C.goldHi} style={light}>పూరీ</Hd></div>
          <Rv p={on('expert', 0.5)}><Bd s={60} c={C.cream} style={light}>నగల నిపుణుడు</Bd><Bd s={48} c={C.cream} style={light}>అంచనా వేయడానికి పిలిపించారు</Bd></Rv>
        </Rv>
      </Box>
      {n > 0 && <Box x={90} y={150} w={800}><div style={{ display: 'flex', alignItems: 'baseline', gap: 26 }}><Counter to={26} p={n} s={300} /><Hd s={90} style={light}>నగలు</Hd></div></Box>}
      <Box x={90} y={560} w={960}>
        <Rv p={on('sun', 0.5)} style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
          <svg width={110} height={110} viewBox="0 0 100 100" style={{ flex: 'none', opacity: 1 - 0.55 * sun }}><circle cx={50} cy={50} r={20} fill={C.goldHi} />{Array.from({ length: 8 }, (_, i) => <line key={i} x1={50 + 29 * Math.cos((i * Math.PI) / 4)} y1={50 + 29 * Math.sin((i * Math.PI) / 4)} x2={50 + (44 - 12 * sun) * Math.cos((i * Math.PI) / 4)} y2={50 + (44 - 12 * sun) * Math.sin((i * Math.PI) / 4)} stroke={C.goldHi} strokeWidth={6} strokeLinecap="round" />)}</svg>
          <Hd s={78} style={light}>సూర్యకాంతి చాలడం లేదు</Hd>
        </Rv>
        <Rv p={stop} style={{ marginTop: 26 }}><Hd s={120} c={C.goldHi} style={light}>పని ఆపేశాడు</Hd></Rv>
        <Tag k="rec" p={on('stop', 0.4, 0.3)} s={38} style={{ marginTop: 8 }} />
      </Box>
    </>
  );
};

export const SCENES: Record<string, Scene> = { ask, need, y1926, room1926, sixties, cal1978, gold, bhari, wrong128, silver, silverdiff, split, unweighed, crores, magazine, jeweller };

const OR11 = 'ఆధారం: ఒడిశా ప్రభుత్వ పత్రిక Orissa Review, 2011 జూలై';
const OR22 = 'ఆధారం: ఒడిశా ప్రభుత్వ పత్రిక Odisha Review, 2022 జూన్–జూలై';
const ASM18 = 'ఆధారం: శాసనసభ సమాధానం (2018) · OdishaBytes, 2024 జూలై 9';
const SAMPLE = 'ఊహాచిత్రం · వస్తువులు నమూనా మాత్రమే';
export const META: Record<string, SceneMeta> = {
  ask: { recon: true },
  need: {},
  y1926: { src: OR11, label: 'ఊహాచిత్రం · అసలు జాబితా కాదు' },
  room1926: { src: OR11, label: 'ఊహాచిత్రం' },
  sixties: { src: OR11 },
  cal1978: { src: 'ఆధారం: శాసనసభ సమాధానం · OrissaPOST, 2018 ఏప్రిల్ 26' },
  gold: { src: ASM18, label: SAMPLE },
  bhari: { src: 'ఆధారం: న్యాయ శాఖ మంత్రి లిఖిత సమాధానం · OrissaPOST, 2019 నవంబరు 26', nofade: true },
  wrong128: { src: '128 కిలోల అంకె: The Statesman, 2018 ఏప్రిల్ 26 · భరీ బరువు: OrissaPOST, 2019 నవంబరు 26' },
  silver: { src: ASM18, label: SAMPLE },
  silverdiff: { src: 'ఆధారం: OdishaBytes, 2024 జూలై 9 · OrissaPOST, 2019 నవంబరు 26 · తేడా లెక్క మాది', nofade: true },
  split: { recon: true, src: OR22 },
  unweighed: { src: 'ఆధారం: శాసనసభ సమాధానాలు · OrissaPOST, 2019 నవంబరు 26 · The Statesman, 2018 ఏప్రిల్ 26', label: 'ఊహాచిత్రం' },
  crores: { src: 'ఆధారం: The Statesman, 2018 ఏప్రిల్ 26 (శాసనసభలో మంత్రి సమాధానం)' },
  magazine: { src: OR22, label: 'ఊహాచిత్రం · అసలు పత్రిక ముఖచిత్రం కాదు' },
  jeweller: { src: OR22, label: 'ఊహాచిత్రం' },
};
