import React, { useMemo } from 'react';
import * as THREE from 'three';
import { AbsoluteFill } from 'remotion';
import type { Scene, SceneMeta } from '../shell';
import {
  Art, Ground, Box, Paper, Chip, Hd, Bd, Ui, Rv, Tag, Stamp, Icon, QIcon, QBoard, YearRibbon, DateStamp, Counter, Quote, Rule, Mark,
  C, W, H, clamp, lerp, smooth, easeOut, backOut, seeded, light,
} from '../kit';
import { Stage3D, camPath, handheld, ss, mix, LampLight, Dust, Floor, Panel as Panel3, Block, ContactShadow, type Cam as Cam3 } from '../three/base';
import { Treasury, TREASURY, TREASURY_STAGE } from '../three/sets';
import { SteelCupboard, TriChest, VelvetTray, VelvetWrap, TRAY_Y, Necklace, Bangle, Armlet, EarOrnament } from '../three/props';

// Segment 09: paragraphs 79..90, the count of 2026: who counts and how, the results so far, the three unopened chests.
type V3 = [number, number, number];

// ---------------------------------------------------------------- small parts of this segment
/** Where a 3D point lands on the 1920 x 1080 frame, so that a 2D label can be tied to it. */
const project = (cam: Cam3, p: V3): [number, number] => {
  const v = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
  const f = v(cam.look).sub(v(cam.pos)).normalize(), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
  const d = v(p).sub(v(cam.pos)), z = d.dot(f), k = H / 2 / Math.tan(((cam.fov ?? 40) * Math.PI) / 360);
  return [W / 2 + (d.dot(r) / z) * k, H / 2 - (d.dot(u) / z) * k];
};
/** A label standing over a 3D point: a thin gold line, a dot on the point, the label at the end of the line. */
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
const INK = '#3a2414';
/** Blend of two '#rrggbb' colours. */
const blend = (a: string, b: string, u: number) => `rgb(${[1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), u))).join(',')})`;
const pop = (p: number) => 1 + 0.1 * Math.sin(clamp(p) * Math.PI);
const Full: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0, ...style }}>{children}</svg>;
const G2: React.FC = () => (
  <defs>
    <linearGradient id="g9" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stopColor="#FFE9A8" /><stop offset="0.45" stopColor="#E0A93C" /><stop offset="1" stopColor="#96621A" /></linearGradient>
    <linearGradient id="w9" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a5c34" /><stop offset="1" stopColor="#4f3019" /></linearGradient>
    <linearGradient id="p9" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={C.paper} /><stop offset="1" stopColor={C.paper2} /></linearGradient>
  </defs>
);
/** A drawn necklace: beads on a loop with a gem at the bottom. Fits a 200 x 220 box around (0, 0). */
const NecklaceArt: React.FC<{ glow?: number; dashed?: boolean; o?: number }> = ({ dashed, o = 1 }) => {
  const n = 34, pt = (i: number, rx = 82, ry = 96) => { const a = Math.PI * (-0.38 + (1.76 * i) / (n - 1)) ; return [rx * Math.cos(a), ry * Math.sin(a)]; };
  return dashed ? (
    <g opacity={o} fill="none" stroke={C.goldHi} strokeWidth={4} strokeDasharray="10 9" strokeLinecap="round"><path d={Array.from({ length: n }, (_, i) => `${i ? 'L' : 'M'}${pt(i).join(' ')}`).join('')} /><path d="M0 92 l22 24 l-22 30 l-22 -30 z" /></g>
  ) : (
    <g opacity={o}>
      {Array.from({ length: n }, (_, i) => { const [x, y] = pt(i), s = 5 + 4.5 * clamp(y / 96); return <circle key={i} cx={x} cy={y} r={s} fill="url(#g9)" stroke="#7a4e12" strokeWidth={1.4} />; })}
      {[-3, -2, -1, 1, 2, 3].map((k) => <ellipse key={k} cx={k * 19} cy={112 - Math.abs(k) * 7} rx={6} ry={13} fill="url(#g9)" stroke="#7a4e12" strokeWidth={1.4} transform={`rotate(${-k * 9} ${k * 19} ${112 - Math.abs(k) * 7})`} />)}
      <path d="M0 90 l24 26 l-24 34 l-24 -34 z" fill="url(#g9)" stroke="#7a4e12" strokeWidth={2} /><path d="M0 100 l14 17 l-14 21 l-14 -21 z" fill="#B3261E" /><path d="M0 100 l14 17 h-28 z" fill="#E86A5C" />
    </g>
  );
};

// ---------------------------------------------------------------- p79 25 March 2026
const start: Scene = ({ t, d, on }) => (
  <>
    <Art id="01_temple_dawn" from={[0.456, 0.5, 1.1]} to={[0.45, 0.38, 1.17]} u={t / d} ease scrim="L" scrimK={0.95} />
    <DateStamp p={on('date', 1.1)} date="2026 మార్చి 25" day="బుధవారం" x={100} y={210} s={130} />
    {on('years') > 0 && <Box x={100} y={530} style={{ display: 'flex', alignItems: 'baseline', gap: 26, opacity: clamp(on('years', 0.3) * 1.4) }}>
      <Counter from={0} to={48} p={on('years', 0.9)} s={190} /><Hd s={92} style={light}>ఏళ్ల తర్వాత</Hd></Box>}
    <Box x={102} y={752}><Tag k="rec" p={on('go', 0.4, 0.3)} s={36} /></Box>
    <Box x={1060} y={600}><Stamp p={on('sfx_stamp', 0.3)} s={86}>లెక్క మొదలైంది</Stamp></Box>
    <YearRibbon at={2026} from={1978} appear={t / 0.5} p={clamp((t - 0.6) / 3)} y={846} />
  </>
);

// ---------------------------------------------------------------- p80 the team of ten
type RoleK = 'loupe' | 'hammer' | 'bank' | 'seva' | 'com';
const Role: React.FC<{ k: RoleK; s: number; c?: string }> = ({ k, s, c = '#5b2418' }) => {
  const st = { fill: 'none', stroke: c, strokeWidth: 4.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg width={s} height={s} viewBox="0 0 64 64" style={{ display: 'block' }}>
      {k === 'loupe' && <g {...st}><circle cx={26} cy={26} r={17} /><path d="M39 39 L56 56" strokeWidth={7} /><path d="M17 23 l5 -6 h8 l5 6 l-9 13 z M17 23 h18" strokeWidth={3} /></g>}
      {k === 'hammer' && <g {...st}><path d="M12 50 h40 M18 50 c4 -4 4 -8 0 -12 h-8 v-6 h36 c-1 7 -6 8 -8 9 c-1 4 1 7 4 9" /><path d="M24 24 L40 8" /><path d="M34 6 l10 9 l-5 6 l-10 -9 z" fill={c} /></g>}
      {k === 'bank' && <g {...st}><path d="M8 24 L32 9 L56 24 z M12 52 h40 M16 28 v20 M27 28 v20 M37 28 v20 M48 28 v20" /></g>}
      {k === 'seva' && <g {...st}><path d="M32 6 c6 8 6 13 0 17 c-6 -4 -6 -9 0 -17 z" fill={c} /><path d="M10 30 h44 c0 11 -9 16 -22 16 s-22 -5 -22 -16 z M32 46 v9 M20 57 h24" /></g>}
      {k === 'com' && <g {...st}><path d="M14 6 h26 l10 10 v24 M14 6 v50 h20 M22 20 h16 M22 30 h20 M22 40 h9" /><circle cx={46} cy={49} r={9} fill={c} /><path d="M42 49 l3 3 l5 -6" stroke={C.paper} strokeWidth={3} /></g>}
    </svg>
  );
};
const TEAM: { cue: string; k: RoleK; n: number; label: string; up?: boolean }[] = [
  { cue: 'gem', k: 'loupe', n: 2, label: 'రత్న నిపుణులు' }, { cue: 'smith', k: 'hammer', n: 1, label: 'ఆలయ స్వర్ణకారుడు', up: true },
  { cue: 'bank', k: 'bank', n: 1, label: 'బ్యాంకు అధికారి' }, { cue: 'seva', k: 'seva', n: 4, label: 'సేవకులు', up: true }, { cue: 'com', k: 'com', n: 2, label: 'కమిటీ సభ్యులు' },
];
const team: Scene = ({ t, d, T, on }) => {
  let i0 = 0; const Y = 610, X = (i: number) => 150 + i * 180;
  return (
    <>
      <Ground t={T} tone="teak" lx={0.5} ly={0.55} />
      <Box x={0} y={112} w={W} style={{ textAlign: 'center' }}><Rv p={on('ten', 0.5)}><Hd s={128} c={C.goldHi} style={{ ...light, lineHeight: 1.25 }}>10 మంది బృందం</Hd></Rv></Box>
      <AbsoluteFill style={{ transform: `scale(${lerp(0.965, 1.0, t / d)})` }}>
        {TEAM.map((g) => {
          const a = i0; i0 += g.n; const x1 = X(a) - 74, x2 = X(a + g.n - 1) + 74, q = on(g.cue, 0.5, 0.25), yb = g.up ? Y - 104 : Y + 104, s = g.up ? -1 : 1;
          return (
            <React.Fragment key={g.cue}>
              {Array.from({ length: g.n }, (_, j) => {
                const i = a + j, p = on(g.cue, 0.45, j * 0.11), ph = clamp((t - 0.7 - i * 0.05) / 0.35), bob = 5 * Math.sin(T * 1.4 + i * 0.9);
                return (
                  <React.Fragment key={j}>
                    <Box x={X(i) - 76} y={Y - 76} w={152} h={152} style={{ borderRadius: '50%', border: '3px dashed rgba(231,178,74,0.6)', boxSizing: 'border-box', opacity: ph * (1 - p) }} />
                    {p > 0 && <Box x={X(i) - 78} y={Y - 78 + bob} w={156} h={156} style={{ borderRadius: '50%', boxSizing: 'border-box', border: `7px solid ${C.gold}`, background: `radial-gradient(circle at 35% 28%, #fffaf0, ${C.paper2})`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      boxShadow: `0 18px 34px rgba(0,0,0,0.55), 0 0 ${46 * (1 - p)}px ${C.goldHi}`, opacity: clamp(p * 2), transform: `scale(${0.4 + 0.6 * backOut(p)})` }}><Role k={g.k} s={92} /></Box>}
                  </React.Fragment>
                );
              })}
              {q > 0 && <Full style={{ opacity: clamp(q * 2) }}><path d={`M${lerp((x1 + x2) / 2, x1, easeOut(q))} ${yb} v${s * 14} H${lerp((x1 + x2) / 2, x2, easeOut(q))} v${-s * 14} M${(x1 + x2) / 2} ${yb + s * 14} v${s * 34}`} fill="none" stroke={C.goldHi} strokeWidth={4} /></Full>}
              <Box x={(x1 + x2) / 2 - 320} y={g.up ? undefined : yb + 62} b={g.up ? H - yb + 58 : undefined} w={640} style={{ textAlign: 'center' }}><Rv p={q} dy={s * -16}><Hd s={56} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.3 }}>{g.label}{g.n > 1 && <span style={{ color: C.goldHi }}> · {g.n}</span>}</Hd></Rv></Box>
            </React.Fragment>
          );
        })}
      </AbsoluteFill>
      <Box x={0} y={880} w={W} style={{ display: 'flex', justifyContent: 'center' }}><Tag k="rec" p={on('com', 0.4, 0.6)} s={40} /></Box>
    </>
  );
};

// ---------------------------------------------------------------- p80 one counting day: the journey of the keys
const KeyShape: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s})`} fill="none" stroke="#FFE3A0" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round"><circle cx={-34} cy={0} r={19} /><path d="M-15 0 H46 M28 0 v17 M43 0 v14" /></g>
);
const day: Scene = ({ t, T, on }) => {
  const go = smooth(on('keys', 1.5, -0.1)), ret = smooth(on('back', 1.25, 0.05)), eve = smooth(on('eve', 0.9)), op = smooth(on('open', 0.7)) * (1 - smooth(on('eve', 0.6, 0.15))), seal = on('seal', 0.35);
  const L = 420, R = 1500, CY = 560, rx = (R - L) / 2, cx = (L + R) / 2, ry = 235;
  const at = (u: number, up: boolean): [number, number] => { const a = Math.PI * (1 - u); return [cx + rx * Math.cos(a), CY - (up ? 1 : -1) * ry * Math.sin(a)]; };
  const key = ret > 0 ? at(1 - ret, false) : at(go, true), hide = ret > 0 ? 1 : go >= 1 ? 1 - on('open', 0.3) : 1;
  const arc = (up: boolean) => `M${L} ${CY} A${rx} ${ry} 0 0 ${up ? 1 : 0} ${R} ${CY}`, len = 2600;
  const sunX = lerp(560, 1360, clamp((t - 0.2) / 6.2)), sunY = 330 - 170 * Math.sin(Math.PI * clamp((t + 0.6) / 7.6));
  const step = on('back') > 0 ? 3 : on('eve') > 0 ? 2 : on('mag') > 0 ? 1 : 0;
  const cap = ['చెవులు ట్రెజరీ నుంచి', 'మేజిస్ట్రేట్ ఎదుట తెరుస్తారు', 'సాయంత్రం మళ్లీ సీలు', 'చెవులు మళ్లీ ట్రెజరీకి'][step], cp = [clamp((t - 0.4) / 0.4), on('mag', 0.4), on('eve', 0.4), on('back', 0.4)][step];
  return (
    <>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, #7fa9bb 0%, #d8c79a 58%, #8a6238 58.2%, #4a2f19 100%)' }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, #1d2140 0%, #7a3a34 45%, #b8672d 58%, #3c2414 58.2%, #1b110a 100%)', opacity: eve }} />
      <Full>
        <G2 />
        <circle cx={sunX} cy={sunY + 260 * eve} r={54} fill={blend('#FFF1C2', '#FF9E4A', eve)} style={{ filter: `drop-shadow(0 0 40px ${blend('#FFF1C2', '#FF9E4A', eve)})` }} />
        <rect x={0} y={627} width={W} height={H - 627} fill={blend('#8a6238', '#3c2414', eve)} opacity={0.999} />
        <rect x={0} y={627} width={W} height={H - 627} fill="#1b110a" opacity={0.35 + 0.35 * eve} />
        {([true, false] as const).map((up) => { const u = up ? go : ret; return (
          <g key={String(up)} fill="none"><path d={arc(up)} stroke="rgba(27,17,10,0.55)" strokeWidth={16} /><path d={arc(up)} stroke="rgba(255,246,226,0.55)" strokeWidth={5} strokeDasharray="16 14" />
            <path d={up ? arc(up) : `M${R} ${CY} A${rx} ${ry} 0 0 1 ${L} ${CY}`} stroke={C.goldHi} strokeWidth={9} pathLength={len} strokeDasharray={len} strokeDashoffset={len * (1 - u)} opacity={u > 0 ? 1 : 0} /></g>); })}
      </Full>
      {/* the treasury: a strong box in an office */}
      <Box x={110} y={320} w={440} h={500}>
        <svg width={440} height={500} viewBox="0 0 440 500" style={{ overflow: 'visible', filter: 'drop-shadow(0 24px 30px rgba(0,0,0,0.5))' }}>
          <G2 /><path d="M-6 96 L220 0 L446 96 z" fill="#a4553a" /><rect x={14} y={96} width={412} height={384} fill="#e3c998" /><rect x={-2} y={470} width={444} height={26} fill="#8d6a45" />
          {[40, 350].map((x) => <rect key={x} x={x} y={106} width={50} height={364} fill="#f3e2bd" stroke="#b18f5d" strokeWidth={3} />)}
          <rect x={112} y={150} width={216} height={316} rx={8} fill="#3d4246" stroke="#22262a" strokeWidth={8} /><rect x={130} y={170} width={180} height={276} fill="#555c61" />
          <circle cx={220} cy={308} r={42} fill="#3d4246" stroke="#c9a14a" strokeWidth={8} /><g transform={`rotate(${(go + ret) * 220} 220 308)`}>{[0, 60, 120].map((a) => <path key={a} d="M178 308 H262" transform={`rotate(${a} 220 308)`} stroke="#c9a14a" strokeWidth={7} />)}</g>
        </svg>
      </Box>
      {/* the door of the inner room */}
      <Box x={1370} y={300} w={440} h={520}>
        <svg width={440} height={520} viewBox="0 0 440 520" style={{ overflow: 'visible', filter: 'drop-shadow(0 24px 30px rgba(0,0,0,0.5))' }}>
          <G2 /><rect x={0} y={0} width={440} height={516} fill="#9a7a58" />{Array.from({ length: 7 }, (_, i) => <path key={i} d={`M0 ${i * 74} H440 M${(i % 2 ? 60 : 24)} ${i * 74} v74 M${(i % 2 ? 400 : 380)} ${i * 74} v74`} stroke="rgba(50,28,12,0.45)" strokeWidth={4} />)}
          <rect x={78} y={56} width={284} height={460} fill="#120a05" stroke="#5a3c22" strokeWidth={16} /><ellipse cx={220} cy={410} rx={110} ry={130} fill="#ffb347" opacity={0.6 * op * (0.9 + 0.1 * Math.sin(T * 9))} style={{ filter: 'blur(26px)' }} />
          {[0, 1].map((k) => <g key={k} transform={`translate(${k ? 356 : 84} 62) scale(${(k ? -1 : 1) * lerp(1, 0.22, op)} 1)`}><rect width={136} height={448} fill="url(#w9)" stroke="#2c190c" strokeWidth={5} />{[0, 1, 2, 3].map((i) => <rect key={i} x={20} y={20 + i * 106} width={96} height={88} fill="none" stroke="#2c190c" strokeWidth={4} />)}{[0, 1, 2].map((i) => <circle key={i} cx={122} cy={120 + i * 106} r={6} fill="#c9a14a" />)}</g>)}
          {seal > 0 && <g transform={`translate(220 270) scale(${2.2 - 1.2 * easeOut(seal)})`} opacity={clamp(seal * 2)}><path d="M-90 -50 L90 50 M-90 50 L90 -50" stroke="#e9dcc0" strokeWidth={9} /><circle r={48} fill="#9c1f17" /><circle r={34} fill="none" stroke="#d6574b" strokeWidth={5} /><path d="M-16 0 l11 12 l22 -25" fill="none" stroke="#ffd2c8" strokeWidth={7} /></g>}
        </svg>
      </Box>
      <Full><g transform={`translate(${key[0]} ${key[1] + 6 * Math.sin(T * 5)}) rotate(${10 * Math.sin(T * 4)})`} opacity={hide}><circle r={72} fill="rgba(40,22,10,0.92)" stroke={C.gold} strokeWidth={6} /><KeyShape s={0.95} /></g></Full>
      <Box x={330 - 220} y={838} w={440} style={{ textAlign: 'center' }}><Hd s={64} style={light}>ట్రెజరీ</Hd></Box><Box x={1370} y={838} w={440} style={{ textAlign: 'center' }}><Hd s={64} style={light}>లోపలి గది</Hd></Box>
      <Box x={0} y={880} w={W} style={{ display: 'flex', justifyContent: 'center' }}><Tag k="rec" p={on('keys', 0.4, 0.6)} s={40} /></Box>
      <Box x={560} y={478} w={800} style={{ textAlign: 'center' }}><div key={step} style={{ opacity: clamp(cp * 1.6), transform: `translateY(${(1 - easeOut(cp)) * 24}px)` }}><Hd s={84} style={{ ...light, lineHeight: 1.3, padding: '0 20px' }}>{cap}</Hd></div></Box>
    </>
  );
};

// ---------------------------------------------------------------- p81 the four steps on the table
const test: Scene = (sp) => {
  const { t, d, on } = sp;
  const Z = 1.24, key: [number, number][] = [[0.6, 0.4], [0.62, 0.36], [0.6, 0.58], [0.62, 0.62], [0.62, 0.45]];   // camera points
  const spot: [number, number][] = [[0.7, 0.35], [0.7, 0.29], [0.56, 0.68], [0.7, 0.68], [0.72, 0.33]];             // what the light falls on
  const w = [0, smooth(on('stones', 0.9, -0.3)), smooth(on('smith', 1)), smooth(on('weigh', 0.9, -0.2)), smooth(on('photo', 0.7, -0.2))];
  const walk = (a: [number, number][]) => { let p = a[0]; for (let i = 1; i < 5; i++) p = [lerp(p[0], a[i][0], w[i]), lerp(p[1], a[i][1], w[i])]; return p; };
  const c = walk(key), s = walk(spot), z = Z + 0.05 * (t / d) - 0.06 * w[4];
  const ox = clamp(W / 2 - c[0] * W * z, W - W * z, 0), oy = clamp(H / 2 - c[1] * H * z, H - H * z, 0), sx = s[0] * W * z + ox, sy = s[1] * H * z + oy;
  const flash = on('sfx_tick', 0.4), slip = on('smith', 0.6, 0.8), ink = on('slip', 1.1), fr = on('photo', 0.4);
  const step = (cue: string, n: number, txt: string, dl = 0) => { const p = on(cue, 0.45, dl), later = [on('smith'), on('weigh'), on('photo'), 0][n - 1]; return (
    <Rv p={p} dx={-40} dy={0} style={{ display: 'flex', alignItems: 'center', gap: 26, height: 150 }}>
      <div style={{ flex: 'none', width: 92, height: 92, borderRadius: '50%', background: later > 0.5 ? C.rec : C.red, border: '4px solid #fff', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{later > 0.5 ? <Icon k="ok" s={52} c="#fff" /> : <Hd s={58} style={{ lineHeight: 1, marginTop: 14 }}>{n}</Hd>}</div>
      <Hd s={66} c={later > 0.5 ? 'rgba(255,246,226,0.78)' : C.cream} style={{ ...light, lineHeight: 1.2, whiteSpace: 'nowrap' }}>{txt}</Hd></Rv>); };
  return (
    <>
      <Art id="13_count_table" from={[c[0], c[1], z]} vig={0} />
      <AbsoluteFill style={{ background: `radial-gradient(${lerp(560, 900, w[4])}px ${lerp(460, 700, w[4])}px at ${sx}px ${sy}px, rgba(18,10,5,0) 45%, rgba(18,10,5,0.62) 100%)` }} />
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(18,10,5,0.92) 0%, rgba(18,10,5,0.8) 24%, rgba(18,10,5,0) 44%)' }} />
      {slip > 0 && on('weigh') < 1 && <div style={{ opacity: 1 - on('weigh', 0.3) }}><Paper x={1180} y={600} w={600} h={300} p={slip} rot={-3} pad="26px 40px" from="R">
        <Ui s={42} c={C.red} w={800}>నగ సంప్రదాయ పేరు</Ui>
        <svg width={520} height={160} style={{ overflow: 'visible' }}><clipPath id="s9ink"><rect x={-10} y={0} width={530 * ink} height={160} /></clipPath><g clipPath="url(#s9ink)" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round"><path d={squig(6, 62, 440, 5)} /><path d={squig(6, 128, 270, 9)} /></g>
          {ink > 0 && ink < 1 && <g transform={`translate(${Math.min(500, 6 + 500 * ink)} ${58 + 8 * Math.sin(t * 30)}) rotate(32)`}><path d="M0 0 L10 -26 V-190 H-10 V-26 z" fill="#5b2418" /><path d="M0 0 L6 -18 H-6 z" fill="#d9a441" /></g>}</svg>
      </Paper></div>}
      {fr > 0 && <Full style={{ opacity: clamp(fr * 2) }}><g transform={`translate(1290 440) scale(${1.12 - 0.12 * easeOut(fr)})`} fill="none" stroke="#fff" strokeWidth={9}>{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => <path key={i} d={`M${a * 480} ${b * 210} v${b * 90} h${-a * 90}`} />)}<circle r={26} strokeWidth={5} /></g></Full>}
      <AbsoluteFill style={{ background: '#fff', opacity: flash > 0 ? 0.85 * Math.pow(1 - flash, 2) : 0 }} />
      <Box x={76} y={190} w={760}>{step('stones', 1, 'రాళ్ల పరీక్ష')}{step('smith', 2, 'పేరు చీటీ మీద', 0.3)}{step('weigh', 3, 'తూకం')}{step('photo', 4, 'ఫోటో')}</Box>
      <Box x={84} y={830}><Tag k="rec" p={on('stones', 0.4, 0.5)} s={40} /></Box>
    </>
  );
};

// ---------------------------------------------------------------- p81 yellow, white and red velvet (3D)
const TRX = [-0.5, 0, 0.5];
const Gather: React.FC<{ k: number; color: 'yellow' | 'white' | 'red'; seed: number }> = ({ k, color, seed }) => k <= 0 ? null : (   // the cloth is drawn up around the piece and tied
  <group position={[0, TRAY_Y * 0.6, 0]} scale={[mix(1.55, 1, k), mix(0.04, 1, k), mix(1.25, 1, k)]}><VelvetWrap color={color} size={1.05} seed={seed} /></group>
);
const velvet: Scene = ({ t, T, on }) => {
  const cam = handheld(camPath([{ t: -1.5, pos: [-0.95, 0.42, 0.72], look: [-0.5, 0.05, 0], fov: 36 }, { t: 3.2, pos: [-0.05, 0.7, 1.24], look: [0.0, 0.06, 0], fov: 36 }, { t: 8, pos: [0.4, 0.56, 1.16], look: [0.1, 0.08, 0], fov: 36 }], t), t, 0.2);
  const g = [on('silver', 0.9, 0.5), on('red', 0.8, -0.35), on('wrap', 0.75, -0.25)].map((p) => ss(0, 1, p));
  const lab: [string, string, string, string, string][] = [['బంగారం', 'పసుపు', 'yellow', '#C98A17', '#fff'], ['వెండి', 'తెలుపు', 'white', '#F4EFE2', C.ink], ['ఇతర వస్తువులు', 'ఎరుపు', 'red', C.red, '#fff']];
  const tray = (i: number, color: 'yellow' | 'white' | 'red', kids: React.ReactNode) => (
    <group position={[TRX[i], 0, 0]} rotation={[0, [0.1, 0, -0.1][i], 0]}>
      <VelvetTray color={color}>{g[i] < 0.6 && <group position={[0, TRAY_Y * 0.65 * ss(0.03, 0.36, g[i]), 0]} scale={[1 - 0.45 * ss(0, 0.5, g[i]), 1 - 0.65 * ss(0.03, 0.36, g[i]), 1 - 0.45 * ss(0, 0.5, g[i])]}>{kids}</group>}</VelvetTray><Gather k={g[i]} color={color} seed={i + 1} />
    </group>
  );
  return (
    <>
      <Stage3D cam={cam} shadows q={0.7} exposure={1.25} envRot={t * 9}>
        <LampLight pos={[-0.75 + 0.35 * ss(0, 1, on('silver', 1.1, -0.3)) + 0.4 * ss(0, 1, on('other', 1.2, -0.3)), 0.85, 0.75]} t={T} castShadow intensity={0.95} flame={false} />
        <Floor size={[3.4, 2.2]} mat="teak" position={[0, 0, 0]} receiveShadow /><Panel3 size={[7, 3.4]} mat="stone" position={[0, 1.0, -1.1]} receiveShadow />
        {tray(0, 'yellow', <><Necklace position={[-0.06, TRAY_Y, 0]} strands={4} gem="#a3141c" /><Armlet position={[0.12, TRAY_Y, -0.06]} /><Bangle position={[0.12, TRAY_Y, 0.06]} /></>)}
        {tray(1, 'white', <><Necklace metal="silver" position={[-0.07, TRAY_Y, 0]} strands={3} /><Bangle metal="silver" position={[0.1, TRAY_Y, -0.05]} /><Bangle metal="silver" position={[0.115, TRAY_Y, 0.05]} /></>)}
        {tray(2, 'red', <><EarOrnament position={[-0.1, TRAY_Y, -0.02]} scale={1.5} /><EarOrnament position={[0.0, TRAY_Y, -0.02]} scale={1.5} rotation={[0, -0.2, 0]} /><Armlet position={[0.12, TRAY_Y, 0]} gem="#14603a" scale={1.15} /></>)}
        <Dust t={T} centre={[0, 0.4, 0]} size={[2, 0.8, 1]} count={110} light={[-0.7, 0.8, 0.7]} reach={1.1} mote={0.003} />
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(10,6,3,0.85) 0%, rgba(10,6,3,0) 36%)' }} />
      <Box x={90} y={140}><Tag k="rec" p={on('yellow', 0.4, 0.4)} s={44} /></Box>
      {lab.map((l, i) => { const a = project(cam, [TRX[i], 0, 0.16]), p = [on('yellow', 0.4, -0.5), on('silver', 0.4), on('other', 0.4)][i], q = on(l[2], 0.4); return p <= 0 ? null : (
        <Box key={i} x={clamp(a[0], 330, 1590) - 280} y={760} w={560} style={{ textAlign: 'center' }}><Rv p={p}><Hd s={72} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.3 }}>{l[0]}</Hd></Rv>
          <div style={{ height: 90 }}>{q > 0 && <Hd s={58} c={l[4]} style={{ display: 'inline-block', background: l[3], borderRadius: 14, padding: '10px 38px 0', lineHeight: 1.35, boxShadow: '0 10px 24px rgba(0,0,0,0.5)', transform: `scale(${0.6 + 0.4 * backOut(q)})`, opacity: clamp(q * 2) }}>{l[1]}</Hd>}</div></Box>); })}
    </>
  );
};

// ---------------------------------------------------------------- p81 about an hour for one piece
const hour: Scene = ({ t, d, T, on }) => {
  const q = on('hour', 1.9, -0.5), u = smooth(q), R = 330, a = u * 2 * Math.PI, big = u > 0.5 ? 1 : 0;
  return (
    <>
      <Ground t={T} tone="desk" lx={0.3} ly={0.5} />
      <Full style={{ transform: `scale(${1 + 0.03 * (t / d)})`, transformOrigin: '540px 540px' }}>
        <G2 /><g transform="translate(540 545)">
          <circle r={R + 62} fill="#5b3a1e" stroke="#2c190c" strokeWidth={6} /><circle r={R + 40} fill="url(#g9)" /><circle r={R + 22} fill="url(#p9)" />
          {u > 0 && <path d={`M0 0 L0 ${-R} A${R} ${R} 0 ${big} 1 ${R * Math.sin(Math.min(a, 6.2831))} ${-R * Math.cos(Math.min(a, 6.2831))} z`} fill="rgba(231,178,74,0.55)" />}
          {Array.from({ length: 60 }, (_, i) => <line key={i} x1={0} x2={0} y1={-R - 8} y2={-R + (i % 5 ? 10 : 30)} stroke={C.ink} strokeWidth={i % 5 ? 4 : 10} transform={`rotate(${i * 6})`} />)}
          <circle r={176} fill="#fffaf0" stroke={C.gold} strokeWidth={6} /><g transform={`translate(0 -22) rotate(${3 * Math.sin(T * 1.3)}) scale(1.12)`}><NecklaceArt /></g>
          <g transform={`rotate(${(a * 180) / Math.PI})`}><path d={`M-9 -178 L-5 ${-R - 6} H5 L9 -178 z`} fill={C.red} /><circle cy={-R - 2} r={14} fill={C.red} /></g>
        </g>
      </Full>
      <Box x={1030} y={230} w={830}>
        <Rv p={on('one', 0.4)}><Hd s={150} style={light}>1 నగకు</Hd></Rv>
        <Rv p={on('hour', 0.45)}><Hd s={104} c={C.cream} style={{ ...light, lineHeight: 1.2 }}>సుమారు</Hd><Hd s={210} c={C.goldHi} style={{ ...light, lineHeight: 1.2, whiteSpace: 'nowrap' }}>1 గంట</Hd></Rv>
        <Rv p={on('who', 0.4)} style={{ marginTop: 26 }}><Ui s={46} c={C.cream} style={light}>ముఖ్య పాలనాధికారి · 2026 డిసెంబరు 15</Ui><Tag k="rec" s={38} style={{ marginTop: 16 }} /></Rv>
      </Box>
    </>
  );
};

// ---------------------------------------------------------------- p82 what is finished so far
const sofar: Scene = ({ t, T, on }) => {
  const mv = smooth(on('daily', 0.7, -0.3));
  const card = (i: number, cue: string, title: string, ic: React.ReactNode, done: boolean) => {
    const p = done ? on(cue, 0.5) : on('april', 0.5, -0.2), f = done ? smooth(on('april', 1.3, i * 0.25)) : 0;
    return (
      <Paper key={i} x={90 + i * 590} y={360} w={560} h={570} p={p} rot={[-0.8, 0.5, 0.2][i]} pad="34px 40px" style={{ textAlign: 'center', filter: done ? undefined : 'saturate(0.35) brightness(0.72)' }}>
        <div style={{ display: 'flex', justifyContent: 'center', height: 150 }}>{ic}</div>
        <Hd s={68} c={C.ink} style={{ whiteSpace: 'nowrap' }}>{title}</Hd>
        <div style={{ margin: '14px 0 20px', height: 30, borderRadius: 15, background: 'rgba(42,26,14,0.16)', overflow: 'hidden' }}><div style={{ width: `${f * 100}%`, height: 30, background: C.rec, borderRadius: 15 }} /></div>
        {done ? <><Rv p={on('april', 0.4)}><Bd s={44}>ఏప్రిల్ రెండో వారం</Bd></Rv><Stamp p={on('done', 0.3, i * 0.2)} s={62} c={C.rec} rot={-4}>ముగిసింది</Stamp></> : <Bd s={44} style={{ marginTop: 20 }}>ఇంకా ఉంది</Bd>}
      </Paper>
    );
  };
  return (
    <>
      <Ground t={T} tone="teak" lx={0.5} ly={0.3} />
      <Box x={0} y={lerp(380, 130, mv)} w={W} style={{ textAlign: 'center' }}><Rv p={clamp((t - 0.15) / 0.45)}><Hd s={lerp(170, 110, mv)} style={{ ...light, lineHeight: 1.3 }}>ఇప్పటివరకు <span style={{ color: C.goldHi, opacity: on('what', 0.3) }}>ఫలితం ఏమిటి?</span></Hd></Rv></Box>
      <Box x={1540} y={176}><Tag k="rec" p={on('april', 0.4, 0.5)} s={40} /></Box>
      {card(0, 'daily', 'రోజూ వాడే నగలు', <QIcon k="jewel" s={150} c={C.red} />, true)}{card(1, 'outer', 'బయటి గది', <svg width={130} height={150} viewBox="0 0 56 64" fill="none" stroke={C.red} strokeWidth={4.4} strokeLinejoin="round"><path d="M6 58 V10 h44 v48 M2 58 h52 M14 58 V18 h14 v40 M42 58 V18 h-14" /><circle cx={24} cy={38} r={1.6} fill={C.red} /><circle cx={32} cy={38} r={1.6} fill={C.red} /></svg>, true)}{card(2, 'april', 'లోపలి గది', <Icon k="lock" s={140} c={C.ink} />, false)}
    </>
  );
};

// ---------------------------------------------------------------- p82 one news site's figures
const site: Scene = ({ t, d, T, on }) => {
  const a = on('n147', 0.9), b = on('n118', 0.9), why = on('why', 0.6), U = 5.9;
  const row = (y: number, p: number, label: string, n: number, c: string, lp = p, track = 0) => (
    <Box x={70} y={y} w={1400}><Rv p={lp}><Bd s={48}>{label}</Bd></Rv>
      {track > 0 && <div style={{ position: 'absolute', left: 0, top: 91, width: 147 * U * easeOut(track), height: 58, boxSizing: 'border-box', border: '4px dashed rgba(42,26,14,0.38)', borderRadius: 6, opacity: 1 - clamp(p * 2.5) }} />}
      {p > 0 && <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 26, height: 96 }}><div style={{ width: n * U * easeOut(p), height: 58, background: c, borderRadius: 6 }} /><Rv p={p} dy={0}><Hd s={82} c={C.ink} style={{ lineHeight: 1.2, marginTop: 10 }}>{n}</Hd></Rv></div>}</Box>
  );
  return (
    <>
      <Ground t={T} tone="night" lx={0.6} ly={0.3} />
      <Box x={0} y={0} w={W} h={H} style={{ transform: `scale(${0.98 + 0.012 * (t / d) + 0.06 * smooth(on('n147', 4.4)) - 0.045 * smooth(on('n118', 1.4))})`, transformOrigin: '620px 500px' }}>
        <Paper x={200} y={130} w={1520} h={810} p={clamp((t - 0.1) / 0.6)} pad={0} style={{ overflow: 'hidden', background: '#FBF6EA' }}>
          <div style={{ height: 66, background: '#D9D2C2', display: 'flex', alignItems: 'center', gap: 16, paddingLeft: 30 }}>{['#c65b4e', '#d9a441', '#5f9a6a'].map((c) => <span key={c} style={{ width: 22, height: 22, borderRadius: 11, background: c }} />)}<div style={{ marginLeft: 20, width: 900, height: 38, borderRadius: 19, background: '#fff' }} /></div>
          <Rv p={clamp((t - 0.35) / 0.45)} style={{ position: 'absolute', left: 70, right: 70, top: 92, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: `4px solid ${C.ink}`, paddingBottom: 4 }}><Ui s={74} w={800} c={C.ink} style={{ lineHeight: 1.2, opacity: on('site', 0.4, -0.3) }}>OdishaBytes</Ui><Ui s={52} c={C.red} w={800}>2026 ఏప్రిల్ 12</Ui></Rv>
          <Box x={70} y={204} w={1380}><Rv p={on('site', 0.5, 0.9)}><Hd s={66} c={C.ink}>బయటి గది · ఆ సైట్ రాసిన అంకె</Hd></Rv></Box>
          {on('n147', 0.25, -0.25) < 1 && <svg width={1380} height={420} style={{ position: 'absolute', left: 70, top: 330, opacity: 1 - on('n147', 0.25, -0.25) }}>{Array.from({ length: 7 }, (_, i) => <rect key={i} x={0} y={14 + i * 54} width={(i === 6 ? 700 : 1380 - ((i * 97) % 160)) * clamp((t - 0.6) / 0.5 - i * 0.35)} height={18} fill="rgba(42,26,14,0.2)" rx={9} />)}</svg>}
          {row(304, a, 'ఈసారి లెక్కకు వచ్చిన నగలు', 147, '#B98A34')}{row(474, b, '1978 జాబితాలో అక్కడ ఉన్నవి', 118, '#6d5a44', on('n147', 0.5, 2.0), on('n147', 0.8, 2.3))}
          {why > 0 && <><Box x={70 + 118 * U} y={395} w={29 * U} h={58} style={{ background: `repeating-linear-gradient(45deg, ${C.unk} 0 12px, #8fa0b0 12px 24px)`, backgroundPositionX: T * 14, borderRadius: 6, opacity: clamp(why * 2) }} />
            <svg width={1520} height={810} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp(why * 2) }}><path d={`M${70 + 118 * U} 462 V${lerp(462, 550, easeOut(why))} M${70 + 147 * U} 462 V${lerp(462, 550, easeOut(why))}`} stroke={C.unk} strokeWidth={4} strokeDasharray="10 8" /></svg></>}
          <Box x={70} y={682} w={1380} style={{ display: 'flex', alignItems: 'center', gap: 34 }}><Rv p={why} dy={16}><Hd s={72} c={C.ink}>ఎక్కువ ఎందుకు?</Hd></Rv><Tag k="unk" p={on('not', 0.4)} s={50} label="ఆ వార్తలో లేదు" /></Box>
        </Paper>
      </Box>
    </>
  );
};

// ---------------------------------------------------------------- p83 every item against its serial number
const match: Scene = ({ t, d, T, on }) => {
  const run = clamp((t - 1.2) / 11) * 9, zoom = on('serial', 0.8);
  const list = (x: number, title: string, side: 0 | 1) => (
    <Box x={x} y={200} w={350} h={740} style={{ background: `linear-gradient(160deg, ${C.paper}, ${C.paper2})`, borderRadius: 10, overflow: 'hidden', boxShadow: '0 26px 50px rgba(0,0,0,0.5)', opacity: clamp(t / 0.4), transform: `translateX(${(1 - easeOut(clamp(t / 0.6))) * (side ? 60 : -60)}px)` }}>
      <svg width={350} height={740} style={{ position: 'absolute' }}>{Array.from({ length: 16 }, (_, i) => { const y = 180 + (i - run + 2.2) * 104; return y < 60 || y > 840 ? null : (
        <g key={i}><line x1={20} x2={330} y1={y + 34} y2={y + 34} stroke="rgba(42,26,14,0.2)" strokeWidth={2} /><text x={side ? 300 : 26} y={y + 16} textAnchor={side ? 'end' : 'start'} fontFamily="'Anek Telugu'" fontWeight={800} fontSize={46} fill={lerp(0, 1, zoom) > 0.5 ? C.red : C.ink}>{i + 1}</text><path d={squig(side ? 40 : 104, y + 10, 150 + ((i * 47) % 60), (side ? 60 : 20) + i)} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" /></g>); })}</svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 112, background: side ? C.rec : '#6d4a2a', textAlign: 'center', paddingTop: 16 }}><Hd s={58} style={{ whiteSpace: 'nowrap' }}>{title}</Hd></div>
    </Box>
  );
  return (
    <>
      <Ground t={T} tone="desk" lx={0.25} ly={0.5} />
      {list(70, '1978 జాబితా', 0)}{list(610, '2026 లెక్క', 1)}
      <Full>{Array.from({ length: 16 }, (_, i) => { const y = 200 + 180 + (i - run + 2.2) * 104, q = clamp((run - i + 1.6) / 0.35), o = clamp((y - 320) / 60) * clamp((930 - y) / 60) * clamp((t - 1) / 0.5); return y < 310 || y > 930 || q <= 0 ? null : (
        <g key={i} opacity={o}><line x1={424} x2={lerp(424, 606, q)} y1={y} y2={y} stroke={C.goldHi} strokeWidth={6} /><g transform={`translate(515 ${y}) scale(${backOut(q)})`}><circle r={30} fill={C.rec} stroke="#fff" strokeWidth={4} /><path d="M-13 1 l9 10 l18 -21" fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" /></g></g>); })}</Full>
      <div style={{ transform: `translateY(${-6 * (t / d)}px)` }}>
        <Quote p={on('said', 0.6)} text="ప్రతి వస్తువునూ 1978 జాబితాలోని వరుస సంఖ్యతో సరిచూశాం. ఒక్క తేడా కూడా బయటపడలేదు." hl="ఒక్క తేడా కూడా బయటపడలేదు." mark={on('none', 1)} who="ఆలయ ముఖ్య పాలనాధికారి" date="2026 ఏప్రిల్ 20" tag="rec" x={1010} y={190} w={850} s={54} from="R" />
      </div>
      <Box x={1010} y={776} w={850}><Rv p={on('extra', 0.45)}><div style={{ background: 'rgba(70,86,102,0.97)', border: '2px solid rgba(255,255,255,0.8)', borderRadius: 14, padding: '18px 34px 8px' }}><Hd s={52} style={{ lineHeight: 1.35 }}>ఎక్కువ వచ్చిన నగల సంగతి<br />ఆ వార్తలో లేదు</Hd></div></Rv></Box>
    </>
  );
};
const rad = (deg: number) => (deg * Math.PI) / 180;
const inner: Scene = ({ t, T, on }) => {
  const cam = handheld(camPath([{ t: -1.2, pos: [0.12, 1.45, 1.3], look: [-0.2, 1.05, -3.6], fov: 46 }, { t: 3.2, pos: [-0.1, 1.4, -0.75], look: [-0.6, 1.0, -4.1], fov: 46 }, { t: 7.5, pos: [0.35, 1.3, -1.7], look: [-0.1, 1.02, -4.1], fov: 46 }], t), t, 0.5);
  return (
    <>
      <Stage3D shadows {...TREASURY_STAGE} q={0.6} cam={cam}>
        <Treasury t={T} repair={1} gate={1} lamp={1} outerLamp={0.3} corridor={false} />
        {TREASURY.newInner.map((s, i) => <SteelCupboard key={i} position={s.pos} rotation={[0, rad(s.rot), 0]} seed={i + 1} locked={i !== 1} open={i === 1 ? 0.75 * ss(1.5, 5, t) : 0} />)}
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(10,6,3,0.86) 0%, rgba(10,6,3,0.2) 60%, rgba(10,6,3,0) 100%)' }} />
      <Box x={90} y={150}><Rv p={clamp((t - 0.1) / 0.4)}><Hd s={120} style={light}>లోపలి గది</Hd></Rv><Rv p={on('aug', 0.4)}><Hd s={76} c={C.goldHi} style={light}>ఆగస్టు చివర్లో</Hd></Rv></Box>
      <Quote p={on('same', 0.6)} text="వస్తువులు పూర్తిగా సరిపోతున్నాయి." hl="పూర్తిగా" mark={on('mark', 0.6)} who="ఆలయ ముఖ్య పాలనాధికారి" date="2026 ఆగస్టు 31" tag="rec" x={360} y={620} w={1200} s={66} />
    </>
  );
};

// ---------------------------------------------------------------- p84 the ivory (3D)
/** A cut piece of tusk lying along X: gently curved, both ends sawn flat, faint rings on the cut faces. L length, a / b radii (m). */
const Ivory: React.FC<{ L: number; a: number; b: number; seed: number; position: V3; rotation?: V3 }> = ({ L, a, b, seed, ...rest }) => {
  const [side, cap] = useMemo(() => {
    const cv = (w: number, h: number, f: (g: CanvasRenderingContext2D, r: () => number) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!, seeded(seed * 13 + w)); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x; };
    const s = cv(1024, 512, (g, r) => {
      g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 70; i++) { const x = r() * 1024, y = r() * 512, R = 30 + r() * 150, k = g.createRadialGradient(x, y, 0, x, y, R), c = r() < 0.6 ? '176,140,92' : '255,248,230'; k.addColorStop(0, `rgba(${c},${0.08 + r() * 0.16})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(0, 0, 1024, 512); }
      for (let i = 0; i < 420; i++) { g.strokeStyle = r() < 0.65 ? `rgba(96,60,26,${0.06 + r() * 0.2})` : `rgba(255,246,222,${0.06 + r() * 0.16})`; g.lineWidth = 0.7 + r() * 1.2; const x = r() * 1024, y = r() * 512, l = 50 + r() * 300; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (r() - 0.5) * 8, x + l, y + (r() - 0.5) * 8); g.stroke(); }
      for (let i = 0; i < 16; i++) { let x = r() * 900, y = r() * 512; g.strokeStyle = `rgba(52,28,10,${0.4 + r() * 0.4})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 12; k++) { x += 8 + r() * 14; y += (r() - 0.5) * 5; g.lineTo(x, y); } g.stroke(); }
    });
    const e = cv(512, 512, (g, r) => {
      g.fillStyle = '#f3ead2'; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(120,78,36,${0.08 + r() * 0.2})`; g.lineWidth = 1 + r() * 3; g.beginPath(); g.ellipse(256 + r() * 8, 256 + r() * 8, 14 + i * 9.4, 13 + i * 9.4, 0, 0, 7); g.stroke(); }
      for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(150,110,60,${0.05 + r() * 0.12})`; g.lineWidth = 1; g.beginPath(); g.moveTo(0, r() * 512); g.lineTo(512, r() * 512); g.stroke(); }
      const k = g.createRadialGradient(256, 256, 4, 256, 256, 60); k.addColorStop(0, 'rgba(50,26,10,0.95)'); k.addColorStop(0.5, 'rgba(70,40,18,0.8)'); k.addColorStop(1, 'rgba(120,80,40,0)'); g.fillStyle = k; g.fillRect(0, 0, 512, 512);
    });
    return [new THREE.MeshStandardMaterial({ map: s, roughness: 0.42, envMapIntensity: 0.8 }), new THREE.MeshStandardMaterial({ map: e, roughness: 0.6, envMapIntensity: 0.5, side: THREE.DoubleSide })];
  }, [seed]);
  const g = useMemo(() => {
    const A = 48, B = 36, pos: number[] = [], uv: number[] = [], idx: number[] = [], bend = L * L * 0.28;
    const c = (u: number) => new THREE.Vector3((u - 0.5) * L, 0, bend * (1 - (2 * u - 1) ** 2)), tan = (u: number) => new THREE.Vector3(L, 0, -4 * bend * (2 * u - 1)).normalize();
    const ends: { p: V3; ry: number; r: number }[] = [];
    for (let i = 0; i <= A; i++) { const u = i / A, q = c(u), n = tan(u), sd = new THREE.Vector3(-n.z, 0, n.x), edge = 1 - 0.05 * Math.pow(Math.abs(2 * u - 1), 40), R = mix(a, b, Math.pow(u, 1.15)) * edge * (1 + 0.012 * Math.sin(u * 21 + seed));
      if (i === 0 || i === A) ends.push({ p: [q.x, mix(a, b, u), q.z], ry: Math.atan2(n.x, n.z), r: R });
      for (let j = 0; j <= B; j++) { const w = (j / B) * Math.PI * 2, k = R * (1 + 0.02 * Math.sin(w * 3 + seed + u * 2)); pos.push(q.x + sd.x * Math.cos(w) * k * 1.06, mix(a, b, u) + Math.sin(w) * k, q.z + sd.z * Math.cos(w) * k * 1.06); uv.push(u, j / B); } }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const m = i * (B + 1) + j, n = m + B + 1; idx.push(m, m + 1, n, m + 1, n + 1, n); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    return { geo, ends };
  }, [L, a, b, seed]);
  return (
    <group {...rest}><mesh geometry={g.geo} castShadow receiveShadow><primitive object={side} attach="material" side={THREE.DoubleSide} /></mesh>
      {g.ends.map((e, i) => <mesh key={i} position={e.p} rotation={[0, e.ry + (i ? 0 : Math.PI), 0]} scale={[1.06, 1, 1]} receiveShadow><circleGeometry args={[e.r, 40]} /><primitive object={cap} attach="material" /></mesh>)}</group>
  );
};
const IV: { kg: number; L: number; a: number; b: number; x: number; z: number; ry: number }[] = [
  { kg: 14, L: 0.62, a: 0.082, b: 0.066, x: -0.52, z: 0.12, ry: 0.42 }, { kg: 12, L: 0.6, a: 0.076, b: 0.06, x: 0.2, z: -0.2, ry: 0.3 }, { kg: 8, L: 0.54, a: 0.064, b: 0.048, x: 0.62, z: 0.17, ry: 0.36 }, { kg: 6, L: 0.52, a: 0.056, b: 0.038, x: 1.18, z: -0.14, ry: 0.28 },
];
const tusk: Scene = ({ t, T, on }) => {
  const cam = handheld(camPath([{ t: -1.2, pos: [1.9, 0.62, 1.4], look: [0.75, 0.12, 0], fov: 38 }, { t: 4.6, pos: [0.3, 1.0, 2.35], look: [0.3, 0.17, 0], fov: 38 }, { t: 9, pos: [-0.72, 0.55, 1.36], look: [-0.3, 0.24, 0.02], fov: 38 }], t), t, 0.35);
  const big = on('big', 0.5);
  return (
    <>
      <Stage3D cam={cam} shadows q={0.7} exposure={1.3} envIntensity={0.7} fog={['#050302', 4, 10]}>
        <LampLight pos={[-1.1, 1.15, 1.0]} t={T} castShadow intensity={1.25} flame={false} />
        <Floor size={[7, 5]} mat="stoneFloor" receiveShadow /><Panel3 size={[7, 3.4]} mat="stone" position={[0, 1.7, -1.5]} receiveShadow />
        <Block size={[2.75, 0.012, 1.1]} mat="velvetRed" r={0.004} position={[0.32, 0.006, 0]} receiveShadow />
        {IV.map((v, i) => <Ivory key={i} L={v.L} a={v.a} b={v.b} seed={i + 2} position={[v.x, 0.012, v.z]} rotation={[0, v.ry, 0]} />)}
        <Dust t={T} centre={[0, 0.6, 0.1]} size={[3, 1.2, 1.6]} count={160} light={[-1.0, 1.1, 0.9]} reach={1.4} mote={0.005} />
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,6,3,0.72) 0%, rgba(10,6,3,0) 45%)' }} />
      <Box x={90} y={130}><Rv p={on('ivory', 0.45)}><Hd s={104} style={{ ...light, lineHeight: 1.2 }}>ఏనుగు దంతపు ముక్కలు</Hd></Rv></Box>
      {on('four') > 0 && <Box x={90} y={262}><Hd s={150} c={C.goldHi} style={{ ...light, lineHeight: 1.2, opacity: clamp(on('four') * 2), transform: `scale(${0.6 + 0.4 * backOut(on('four', 0.5))})`, transformOrigin: '0 60%' }}>4</Hd></Box>}
      {IV.map((v, i) => { const a = project(cam, [v.x, v.a * 1.25, v.z]), p = i ? Math.min(on('four', 0.4, 0.5 + i * 0.22), 1 - clamp(big * 2)) : on('n14', 0.45); return <Pin key={i} at={a} p={p} up={i ? 96 : 128} dx={i ? 0 : 70}>{i ? <Hd s={56} style={light}>{v.kg} కిలోలు</Hd> : <div style={{ background: 'rgba(24,14,8,0.9)', border: `3px solid ${C.gold}`, borderRadius: 16, padding: '14px 34px 0', marginBottom: 6 }}><Hd s={96} c={C.goldHi} style={{ lineHeight: 1.3 }}>14 కిలోలు</Hd></div>}</Pin>; })}
      <Box x={220} y={312}><Tag k="rec" p={on('four', 0.4, 1.2)} s={40} /></Box>
    </>
  );
};
const TuskIcon: React.FC<{ s: number; c?: string }> = ({ s, c = '#cdb27a' }) => <svg width={s} height={s * 0.42} viewBox="0 0 100 42" style={{ flex: 'none' }}><path d="M4 8 C 26 30, 62 34, 95 14 L 93 28 C 62 48, 22 44, 2 24 z" fill={c} stroke="#6d4a2a" strokeWidth={3} strokeLinejoin="round" /></svg>;
const newold: Scene = ({ t, T, on }) => {
  const b = smooth(on('but', 0.7)), l = on('list', 0.7);
  return (
    <>
      <Ground t={T} tone="desk" lx={0.6} ly={0.35} />
      <Box x={lerp(410, 90, b)} y={lerp(250, 200, b)} w={1100} h={560} style={{ transform: `rotate(${lerp(-2.4, -5, b) + 0.12 * t}deg) scale(${lerp(1, 0.68, b)})`, transformOrigin: '0 50%', background: '#E4DFD2', padding: '36px 54px', boxSizing: 'border-box', boxShadow: '0 30px 60px rgba(0,0,0,0.55)', opacity: clamp(t / 0.3), filter: `brightness(${1 - 0.25 * b})` }}>
        <div style={{ borderTop: '6px double #3a342b', borderBottom: '3px solid #3a342b', padding: '12px 0 0', textAlign: 'center', height: 100, boxSizing: 'border-box' }}><Rv p={on('news', 0.4)}><Hd s={58} c="#2c2720">కొన్ని వార్తలు</Hd></Rv></div>
        <Rv p={clamp((t - 0.15) / 0.4)}><Hd s={124} c="#2c2720" style={{ textAlign: 'center', whiteSpace: 'nowrap', lineHeight: 1.5 }}>“కొత్తగా దొరికాయి”</Hd></Rv>
        <svg width={990} height={190}>{Array.from({ length: 10 }, (_, i) => <rect key={i} x={i % 2 ? 515 : 0} y={14 + Math.floor(i / 2) * 36} width={475 - (i > 7 ? 160 : 0)} height={13} fill="rgba(44,39,32,0.28)" />)}</svg>
      </Box>
      <Paper x={840} y={180} w={980} h={740} p={on('but', 0.6, 0.15)} rot={1.2} from="R" pad="36px 56px">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><Hd s={84} c={C.red}>1978 జాబితా</Hd><Icon k="book" s={92} c={C.red} /></div><Rule m={8} />
        <svg width={860} height={112}>{[0, 1].map((i) => <path key={i} d={squig(4, 40 + i * 54, 700 - i * 160, 300 + i)} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />)}</svg>
        <div style={{ height: 150, borderRadius: 12, background: `rgba(255,205,70,${0.62 * easeOut(l)})`, display: 'flex', alignItems: 'center', gap: 18, padding: '0 24px', margin: '0 -24px', transform: `scale(${pop(l)})` }}>{[1, 0.92, 0.82, 0.74].map((s, i) => <Rv key={i} p={on('list', 0.4, i * 0.12)} dy={-30}><TuskIcon s={92 * s} /></Rv>)}<Rv p={on('list', 0.4, 0.4)} dy={0}><Hd s={56} c={C.ink} style={{ whiteSpace: 'nowrap', marginLeft: 12 }}>అందులోనూ ఉన్నాయి</Hd></Rv></div>
        <svg width={860} height={70}><path d={squig(4, 46, 560, 340)} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" /></svg>
        <Rule p={on('chair')} m={10} /><Rv p={on('chair', 0.4)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><div><Hd s={62} c={C.ink} style={{ lineHeight: 1.3 }}>కమిటీ అధ్యక్షుడు</Hd><Ui s={42} c={C.inkSoft}>2026 డిసెంబరు</Ui></div><Tag k="rec" s={40} /></Rv>
      </Paper>
    </>
  );
};

// ---------------------------------------------------------------- p85 the three old chests (3D)
const CH: { pos: V3; rot: number; s: number }[] = [{ pos: [-1.12, 0.006, -3.35], rot: 52, s: 0.78 }, { pos: [0.12, 0.006, -3.55], rot: 44, s: 0.88 }, { pos: [1.35, 0.006, -3.25], rot: 38, s: 0.7 }];
const chestPt = (c: (typeof CH)[number], p: V3): V3 => { const a = rad(c.rot), x = p[0] * c.s, z = p[2] * c.s; return [c.pos[0] + x * Math.cos(a) + z * Math.sin(a), c.pos[1] + p[1] * c.s, c.pos[2] - x * Math.sin(a) + z * Math.cos(a)]; };
const chests: Scene = ({ t, T, on }) => {
  const cam = handheld(camPath([{ t: -1.5, pos: [1.55, 1.55, -0.62], look: [0.2, 0.5, -3.6], fov: 50 }, { t: 2.8, pos: [0.2, 1.25, -0.95], look: [0.12, 0.42, -3.5], fov: 48 }, { t: 5.6, pos: [-1.05, 0.95, -1.35], look: [0.3, 0.36, -3.45], fov: 42 }, { t: 9, pos: [-0.7, 1.5, -1.25], look: [0.35, 0.32, -3.45], fov: 42 }, { t: 14.5, pos: [0.35, 1.45, -0.7], look: [0.1, 0.45, -3.5], fov: 48 }], t), t, 0.5);
  const c = CH[1], tri = on('tri', 1.1), triO = tri * (1 - on('top', 0.4));
  const P = ([[-0.66, 0.03, 0.42], [-0.66, 0.77, 0], [-0.66, 0.03, -0.42]] as V3[]).map((p) => project(cam, chestPt(c, p)));
  const top = on('top', 0.6), ridge = project(cam, chestPt(c, [0, 0.78, 0])), bob = 14 * Math.sin(T * 4);
  const facts: [string, string][] = [['tri', 'త్రిభుజాకారం'], ['heavy', 'బరువైనవి'], ['top', 'పై నుంచి మాత్రమే తెరుచుకుంటాయి'], ['notin', '1978 జాబితాలో లేవు']];
  const cur = facts.reduce((k, f, i) => (on(f[0], 0.01) > 0 ? i : k), -1);
  return (
    <>
      <Stage3D shadows {...TREASURY_STAGE} exposure={1.6} envIntensity={0.75} q={0.75} cam={cam}>
        <Treasury t={T} repair={1} lamp={1} outerLamp={0.35} corridor={false} diya={false} />
        <LampLight pos={[-0.9, 1.45, -1.9]} t={T} intensity={0.75} flame={false} halo={0} />
        {CH.map((q, i) => <group key={i}><TriChest locked position={q.pos} rotation={[0, rad(q.rot), 0]} scale={q.s} seed={i + 1} /><ContactShadow pos={[q.pos[0], 0.012, q.pos[2]]} size={[1.5 * q.s, 1.1 * q.s]} rot={q.rot} opacity={0.55} /></group>)}
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(10,6,3,0.88) 0%, rgba(10,6,3,0.1) 40%, rgba(10,6,3,0) 60%, rgba(10,6,3,0.6) 100%)' }} />
      {triO > 0 && <Full style={{ opacity: clamp(triO * 3) }}><path d={`M${P[0]} L${P[1]} L${P[2]} z`} fill={`rgba(255,217,138,${0.16 * tri})`} stroke={C.goldHi} strokeWidth={9} strokeLinejoin="round" pathLength={100} strokeDasharray={100} strokeDashoffset={100 * (1 - smooth(tri))} style={{ filter: 'drop-shadow(0 0 14px rgba(255,200,90,0.9))' }} /></Full>}
      {top > 0 && on('notin') < 1 && <Full style={{ opacity: clamp(top * 2) * (1 - on('notin', 0.4)) }}><g transform={`translate(${ridge[0]} ${ridge[1] - 26 - bob})`} fill={C.goldHi} stroke="#1B110A" strokeWidth={5}><path d="M-22 -170 H22 V-62 H54 L0 0 L-54 -62 H-22 z" /></g></Full>}
      <Box x={90} y={132}><Rv p={Math.min(on('three', 0.45), 1 - on('top', 0.35, -0.2))}><Hd s={104} style={{ ...light, lineHeight: 1.2 }}>ఇంకా తెరవనివి: <span style={{ color: C.goldHi }}>3 పాత పెట్టెలు</span></Hd></Rv></Box>
      {cur >= 0 && <Box x={90} y={770}><div key={cur} style={{ opacity: clamp(on(facts[cur][0], 0.4) * 1.6), transform: `translateY(${(1 - easeOut(on(facts[cur][0], 0.4))) * 26}px)` }}><Hd s={112} c={cur === 3 ? C.goldHi : C.cream} style={{ ...light, lineHeight: 1.25, whiteSpace: 'nowrap' }}>{facts[cur][1]}</Hd></div></Box>}
      {on('three') > 0 && <Box x={1690} y={800} style={{ display: 'flex', gap: 14 }}>{facts.map((f) => <span key={f[0]} style={{ width: 26, height: 26, transform: 'rotate(45deg)', background: on(f[0]) > 0 ? C.goldHi : 'rgba(255,246,226,0.25)', borderRadius: 4 }} />)}</Box>}
      <Box x={90} y={140}><Tag k="rec" p={on('chair', 0.4)} s={44} /></Box>
      <Box r={60} y={862}><Chip p={on('chair', 0.4, -0.3)} s={42}>కమిటీ అధ్యక్షుడు · 2026 నవంబరు</Chip></Box>
    </>
  );
};

// ---------------------------------------------------------------- p85 two statements that do not fit together
const puzzle: Scene = ({ t, T, on }) => {
  const aug = on('aug', 0.6), near = smooth(on('two', 0.8)), f = on('fit', 1.6), jam = f > 0 ? Math.abs(Math.sin(f * Math.PI * 3)) * (1 - f) : 0, gap = lerp(120, 42, near) - 100 * jam, un = on('unclear', 0.4);
  const LW = 800, LH = 560, Y = 210;
  const piece = (left: boolean) => left
    ? `M14 14 H${LW - 14} V190 h24 a88 88 0 1 1 0 180 h-24 V${LH - 14} H14 z`
    : `M14 14 H${LW - 14} V${LH - 14} H14 V390 h110 v-60 l-50 -50 l50 -50 v-60 H14 z`;
  const face = (left: boolean, p: number, x: number, kick: string, when: string, body: React.ReactNode) => (
    <Box x={x} y={Y} w={LW} h={LH} style={{ opacity: clamp(p * 1.6), transform: `translateX(${(1 - easeOut(p)) * (left ? -90 : 90)}px) rotate(${(left ? -0.8 : 0.8) + 0.5 * Math.sin(T * 0.8 + (left ? 0 : 2))}deg)` }}>
      <svg width={LW + 160} height={LH} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', filter: 'drop-shadow(0 26px 34px rgba(0,0,0,0.55))' }}><G2 /><path d={piece(left)} fill="url(#p9)" stroke={left ? C.red : '#8a6a2a'} strokeWidth={9} strokeLinejoin="round" /></svg>
      <div style={{ position: 'absolute', left: left ? 60 : 165, right: left ? 60 : 44, top: 44 }}><Ui s={44} w={800} c={left ? C.red : '#8a6010'}>{when}</Ui><Ui s={44} c={C.inkSoft}>{kick}</Ui><div style={{ marginTop: 26 }}>{body}</div></div>
    </Box>
  );
  return (
    <>
      <Ground t={T} tone="stone" lx={0.5} ly={0.4} />
      {face(true, clamp((t + 0.1) / 0.5), 90 - gap / 2 + 40, 'కమిటీ అధ్యక్షుడు', 'నవంబరు', <Hd s={98} c={C.ink} style={{ lineHeight: 1.35 }}>1978 జాబితాలో<br />లేవు</Hd>)}
      {face(false, aug, 990 + gap / 2 + 10, 'అధికారులు', 'ఆగస్టు', <><Hd s={74} c={C.ink} style={{ lineHeight: 1.35 }}>గది లోపల</Hd><Rv p={on('big', 0.4)}><Hd s={74} c={C.ink} style={{ lineHeight: 1.35, whiteSpace: 'nowrap' }}><Mark p={on('big', 0.8)}>లెక్కించలేనంత పెద్దవి</Mark></Hd></Rv></>)}
      {jam > 0.02 && <Full>{[-1, 1].flatMap((s) => [-1, 0, 1].map((k) => [s, k])).map(([s, k]) => <line key={`${s}${k}`} x1={965 + 9 * k} y1={490 + s * 116} x2={965 + (12 + 14 * jam) * k} y2={490 + s * (140 + 70 * jam - 16 * Math.abs(k))} stroke={C.red} strokeWidth={7} strokeLinecap="round" opacity={clamp(jam * 1.6)} />)}</Full>}
      <Box x={0} y={806} w={W} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 40 }}>
        {/* the tag holds its place from the start; the question stands in the middle and slides left just before the tag comes */}
        <div style={{ transform: `translateX(${296 * (1 - smooth(on('unclear', 0.45, -0.45)))}px)` }}><Rv p={on('fit', 0.4)}><Hd s={86} style={light}>ఎలా సరిపోతాయి?</Hd></Rv></div>
        <div style={{ opacity: un > 0 ? 1 : 0 }}><Tag k="unk" p={un > 0 ? un : 1} s={54} label="వార్తల్లో స్పష్టత లేదు" /></div></Box>
    </>
  );
};

// ---------------------------------------------------------------- p86 one man's guess
const guess: Scene = ({ t, d, T, on }) => {
  const y = on('years', 1.6), bes = on('besha', 0.9), who = on('who', 0.4), one = on('one', 0.4), mv = smooth(on('years', 0.7, -0.2));
  const float = 8 * Math.sin(T * 1.1);
  return (
    <>
      <Ground t={T} tone="stone" lx={0.3} ly={0.55} />
      <Full style={{ transform: `translateX(${lerp(420, 0, mv)}px) scale(${1 + 0.03 * (t / d)})`, transformOrigin: '520px 640px' }}>
        <G2 />
        <defs><radialGradient id="gl9"><stop offset="0" stopColor="rgba(255,217,138,0.5)" /><stop offset="1" stopColor="rgba(255,217,138,0)" /></radialGradient></defs>
        <ellipse cx={540} cy={680} rx={430} ry={330} fill="url(#gl9)" opacity={0.5 + 0.3 * bes + 0.1 * Math.sin(T * 2)} />
        <path d="M130 880 L540 330 L950 880 z" fill="url(#w9)" stroke="#6b4a2c" strokeWidth={26} strokeLinejoin="round" /><path d="M130 880 L540 330 L950 880 z" fill="rgba(16,9,4,0.45)" stroke="#8d8478" strokeWidth={9} strokeLinejoin="round" />{[610, 700, 790].map((q) => <path key={q} d={`M${540 - (q - 330) * 0.745} ${q} H${540 + (q - 330) * 0.745}`} stroke="rgba(0,0,0,0.4)" strokeWidth={4} />)}<path d="M392 528 H688" stroke="#8d8478" strokeWidth={14} /><path d="M190 894 h90 v34 h-90 z M800 894 h90 v34 h-90 z" fill="#4f3019" />
        <circle cx={540} cy={548} r={24} fill="#2a1a0e" stroke="#8d8478" strokeWidth={8} />
        {bes > 0 && <g opacity={bes}><g transform={`translate(540 ${705 + float})`}><NecklaceArt dashed /></g><g fill="none" stroke={C.goldHi} strokeWidth={4} strokeDasharray="10 9"><circle cx={342} cy={800 - float} r={44} /><circle cx={342} cy={800 - float} r={30} /><circle cx={738} cy={800 - float} r={44} /><circle cx={738} cy={800 - float} r={30} /></g></g>}
        {bes < 1 && <text x={540} y={830} textAnchor="middle" fontFamily="'Ramabhadra'" fontSize={270} fill={C.goldHi} opacity={Math.min(on('what', 0.4), 1 - on('besha', 0.35))}>?</text>}
      </Full>
      <Box x={0} y={140} w={W} style={{ textAlign: 'center', opacity: 1 - smooth(on('years', 0.35, -0.35)) }}><Rv p={clamp((t - 0.1) / 0.4)}><Hd s={150} style={light}>వాటిలో ఏముంది?</Hd></Rv></Box>
      <Box x={1000} y={130} w={860}>
        {y > 0 && <div style={{ opacity: clamp(on('years', 0.3)) }}><Hd s={78} c={C.goldHi} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.3 }}>121 ఏళ్ల క్రితం</Hd><Ui s={46} c={C.cream} style={{ ...light, position: 'relative', top: 18 }}>చివరిసారి జరిగిన</Ui></div>}
        <Rv p={bes}><Hd s={124} style={{ ...light, lineHeight: 1.3 }}>రఘునాథ బేష</Hd></Rv>
      </Box>
      <Paper x={1000} y={500} w={840} h={262} p={who} from="R" rot={0.6} pad="34px 48px"><Hd s={78} c={C.ink} style={{ lineHeight: 1.3 }}>“ఆ నగలు ఉండొచ్చు”</Hd><Rule m={12} /><Ui s={42} c={C.red} w={800} style={{ whiteSpace: 'nowrap' }}>ఒక సీనియర్ సేవకుడు · 2026 నవంబరు</Ui></Paper>
      <Box x={1000} y={806} style={{ display: 'flex', alignItems: 'center', gap: 34 }}><Tag k="bel" p={one} s={50} label="ఒక్కరి అంచనా" /><Stamp low p={on('not', 0.3)} s={58} rot={-4}>నిర్ధారణ కాదు</Stamp></Box>
    </>
  );
};

// ---------------------------------------------------------------- p87 how far the work has come
const progress: Scene = ({ t, d, T, on }) => {
  const n = on('days', 1.6) * 21, p70 = smooth(on('pct', 1.0)) * 70, p75 = smooth(on('p75', 0.7)) * 5, R = 330, N = 100;
  const bead = (i: number): [number, number, number] => { const a = Math.PI * (0.5 + 0.18 + (1.64 * i) / (N - 1)) + Math.PI * 0; return [R * Math.cos(a), R * Math.sin(a), 9]; };
  return (
    <>
      <Ground t={T} tone="teak" lx={0.7} ly={0.5} />
      <Box x={80} y={130} w={820}>
        <Rv p={clamp((t - 0.1) / 0.4)}><Ui s={56} c={C.goldHi} style={light}>డిసెంబరు మధ్య నాటికి</Ui></Rv>
        {n > 0 && <div style={{ display: 'flex', alignItems: 'baseline', gap: 24, height: 210 }}><Hd s={180} style={{ ...light, lineHeight: 1.2 }}>{Math.round(n)}</Hd><Hd s={82} style={light}>రోజుల పని</Hd></div>}
      </Box>
      {Array.from({ length: 21 }, (_, i) => { const q = clamp(n - i), e = clamp((t - 0.3 - i * 0.03) / 0.3); return (
        <Box key={i} x={84 + (i % 7) * 116} y={440 + Math.floor(i / 7) * 128} w={102} h={112} style={{ borderRadius: 12, boxSizing: 'border-box', border: '3px dashed rgba(231,178,74,0.4)', opacity: e }}>
          {q > 0 && <div style={{ position: 'absolute', inset: -3, borderRadius: 12, background: `linear-gradient(160deg, ${C.paper}, ${C.paper2})`, transform: `scale(${0.6 + 0.4 * backOut(q)})`, opacity: clamp(q * 2), boxShadow: '0 10px 18px rgba(0,0,0,0.4)', overflow: 'hidden' }}><div style={{ height: 24, background: C.red }} /><div style={{ display: 'flex', justifyContent: 'center', marginTop: 12 }}><Icon k="ok" s={58} c={C.rec} /></div></div>}</Box>); })}
      <Full style={{ transform: `scale(${1 + 0.025 * (t / d)}) rotate(${0.6 * Math.sin(T * 0.9)}deg)`, transformOrigin: '1400px 200px' }}><G2 /><g transform="translate(1400 545)" opacity={clamp(t / 0.6)}>
        {Array.from({ length: N }, (_, i) => { const [x, y] = bead(i), f = clamp(p70 - i), h = i >= 70 && i < 75 ? clamp(p75 - (i - 70)) : 0; return <g key={i} transform={`translate(${x} ${y})`}><circle r={8} fill="rgba(255,246,226,0.12)" stroke="rgba(255,246,226,0.4)" strokeWidth={2} />{f > 0 && <circle r={12.5 * backOut(f)} fill="url(#g9)" stroke="#7a4e12" strokeWidth={1.5} />}{h > 0 && <circle r={12.5 * h} fill="#FFF0BE" stroke={C.gold} strokeWidth={3} opacity={0.55 + 0.45 * Math.sin(T * 5)} />}</g>; })}
        <g transform={`translate(0 ${R + 18})`}><path d="M0 -40 l34 36 l-34 46 l-34 -46 z" fill="rgba(255,246,226,0.1)" stroke="rgba(255,246,226,0.5)" strokeWidth={4} strokeDasharray="8 7" /></g>
      </g></Full>
      <Box x={1080} y={350} w={640} style={{ textAlign: 'center' }}>
        {on('pct') > 0 && <><Hd s={122} c={C.goldHi} style={{ ...light, lineHeight: 1.15, whiteSpace: 'nowrap' }}>70{p75 > 0 ? '–75' : ''}%</Hd><Rv p={on('p75', 0.4, 0.5)}><Hd s={72} style={light}>పూర్తయింది</Hd></Rv></>}
        <Rv p={on('who', 0.4)}><Ui s={44} c={C.cream} style={light}>న్యాయ శాఖ మంత్రి</Ui><Ui s={40} c={C.cream} style={light}>2026 డిసెంబరు 14</Ui><Tag k="rec" s={36} style={{ marginTop: 12 }} /></Rv>
      </Box>
    </>
  );
};
const postponed: Scene = ({ t, T, on }) => {
  const now = smooth(on('now', 0.7)), un = on('unfinished', 0.5), off = on('off', 0.3), shake = off > 0 && off < 1 ? Math.sin(off * 30) * 6 * (1 - off) : 0;
  return (
    <>
      <Ground t={T} tone="desk" lx={0.5} ly={0.4} />
      <div style={{ opacity: 1 - 0.0 * now, transform: `translate(${lerp(0, -40, now)}px, ${shake}px) scale(${lerp(1, 0.8, now)})`, transformOrigin: '80px 540px' }}>
        <Box x={150} y={176} w={640} h={740} style={{ transform: `rotate(${-2 + 0.1 * t}deg) translateY(${(1 - backOut(clamp(t / 0.6))) * -300}px)`, opacity: clamp(t / 0.3), background: `linear-gradient(170deg, #fffaf0, ${C.paper2})`, borderRadius: 14, boxShadow: '0 34px 60px rgba(0,0,0,0.55)', textAlign: 'center', overflow: 'hidden' }}>
          <div style={{ background: C.red, height: 190, paddingTop: 40, boxSizing: 'border-box' }}><Hd s={104} style={{ lineHeight: 1.2 }}>డిసెంబరు</Hd></div>
          <Hd s={360} c={C.ink} style={{ lineHeight: 1.25 }}>18</Hd>
        </Box>
        <Box x={210} y={600}><Stamp p={off} s={150} rot={-13}>వాయిదా</Stamp></Box>
      </div>
      <Box x={900} y={300} w={960} style={{ opacity: 1 - on('now', 0.25) }}>
        <Rv p={clamp((t - 0.7) / 0.4)}><Hd s={96} style={light}>జరగాల్సిన లెక్క</Hd></Rv>
        <Rv p={on('ill', 0.45)} style={{ marginTop: 40 }}><Ui s={52} c={C.goldHi} style={light}>కారణం</Ui><Hd s={88} style={{ ...light, whiteSpace: 'nowrap' }}>బృందంలో అనారోగ్యం</Hd><Tag k="rec" s={40} style={{ marginTop: 14 }} /></Rv>
      </Box>
      <Box x={760} y={300} w={1100}>
        <Rv p={on('now', 0.45, 0.45)}><Hd s={70} c={C.goldHi} style={light}>ఈ వీడియో సిద్ధం చేసే నాటికి</Hd></Rv>
        <Rv p={un}><Hd s={158} style={{ ...light, lineHeight: 1.35, whiteSpace: 'nowrap', transform: `scale(${pop(un)})`, transformOrigin: '0 50%' }}>లెక్క పూర్తి కాలేదు</Hd></Rv>
      </Box>
      <QBoard compact t={T} p={on('now', 0.5, 0.6)} focus={2} rows={[{ s: 'bel' }, { s: 'off' }, { s: 'count', from: 'open', p: on('unfinished', 1, 0.3) }, { s: 'none' }]} />
    </>
  );
};

// ---------------------------------------------------------------- p88 no rupee value, no public report
const rupee: Scene = ({ t, d, T, on }) => {
  const no = on('no', 0.4), sw = 7 * Math.sin(T * 2.2) * Math.exp(-t * 0.3);
  return (
    <>
      <Ground t={T} tone="teak" lx={0.35} ly={0.4} />
      <Full style={{ transform: `scale(${1 + 0.05 * (t / d)})`, transformOrigin: '560px 500px' }}><G2 /><g transform="translate(450 470) scale(2.75)"><NecklaceArt /></g>
        <g transform={`translate(700 750) rotate(${-10 + sw} 0 0)`} opacity={clamp(on('rs', 0.3) * 2)}><path d="M-18 5 Q-50 -10 -72 -52" stroke="#8d1f1a" strokeWidth={6} fill="none" /><path d="M0 -70 H330 V80 H0 L-60 5 z" fill="url(#p9)" stroke="#8a6a2a" strokeWidth={5} /><circle cx={-18} cy={5} r={13} fill="#2a1a0e" /><text x={165} y={52} textAnchor="middle" fontFamily="'Ramabhadra','Anek Telugu'" fontSize={130} fill={C.ink}>₹ ?</text>
          {no > 0 && <path d="M20 66 L316 -58" stroke={C.red} strokeWidth={16} strokeLinecap="round" pathLength={100} strokeDasharray={100} strokeDashoffset={100 * (1 - easeOut(no))} />}</g></Full>
      <Box x={1100} y={300} w={764}>
        <Rv p={clamp((t - 0.1) / 0.35)}><Hd s={96} c={C.goldHi} style={light}>ఈసారి కూడా</Hd></Rv>
        <Rv p={on('rs', 0.35)}><Hd s={104} style={{ ...light, whiteSpace: 'nowrap' }}>రూపాయల్లో విలువ</Hd></Rv>
        <Rv p={no}><Hd s={128} c="#FF9A86" style={light}>కట్టడం లేదు</Hd></Rv><Tag k="rec" p={on('no', 0.4, 0.4)} s={40} style={{ marginTop: 12 }} />
      </Box>
    </>
  );
};
const closed: Scene = ({ t, d, T, on }) => {
  const shut = smooth(on('no', 1.0, 0.1)), tie = on('no', 0.5, 1.0), who = on('sept', 0.4);
  return (
    <>
      <Ground t={T} tone="stone" lx={0.35} ly={0.5} />
      {/* rows of readers (heads from behind, no faces) */}
      <Full style={{ opacity: on('public', 0.5) * lerp(1, 0.75, shut) }}>{Array.from({ length: 13 }, (_, i) => { const x = 40 + i * 154, y = 990 + 12 * Math.sin(i * 2.1) + 3 * Math.sin(T * 1.3 + i); return <g key={i} fill={['#2b1a10', '#38220f', '#241812'][i % 3]}><circle cx={x} cy={y - 72} r={44} /><path d={`M${x - 88} ${H + 10} q4 -118 88 -118 q84 0 88 118 z`} /></g>; })}</Full>
      <Full style={{ transform: `translateY(-20px) scale(${1 + 0.03 * (t / d)})`, transformOrigin: '560px 480px' }}><G2 />
        <clipPath id="rep9"><rect x={200} y={0} width={720} height={846} /></clipPath><g clipPath="url(#rep9)"><g transform={`translate(560 ${lerp(430, 830, shut)}) rotate(${-2 + 0.6 * Math.sin(T)})`} opacity={clamp(t / 0.3)}><rect x={-215} y={-290} width={430} height={560} rx={8} fill="url(#p9)" stroke="rgba(90,60,20,0.5)" strokeWidth={3} /><text textAnchor="middle" y={-190} fontFamily="'Ramabhadra'" fontSize={62} fill={C.red}>తుది నివేదిక</text>{Array.from({ length: 6 }, (_, i) => <path key={i} d={squig(-170, -110 + i * 58, 320 - (i % 3) * 50, 500 + i)} fill="none" stroke={INK} strokeWidth={4} />)}</g></g>
        <g><path d="M250 480 H870 V850 H250 z" fill="#9b7042" /><path d="M250 480 L560 700 L870 480 V850 H250 z" fill="#b98a55" stroke="#6d4a26" strokeWidth={5} opacity={1} /><path d="M250 850 L520 650 M870 850 L600 650" stroke="#6d4a26" strokeWidth={4} />
          {shut > 0.98 && <path d="M250 480 H870 L560 706 z" fill="#c79a63" stroke="#6d4a26" strokeWidth={5} />}
          {tie > 0 && <g transform={`translate(560 690) scale(${2 - easeOut(tie)})`} opacity={clamp(tie * 2)}><circle r={50} fill="#9c1f17" /><circle r={36} fill="none" stroke="#d6574b" strokeWidth={5} /></g>}</g>
      </Full>
      <Box x={1000} y={180} w={864}>
        <Rv p={clamp((t - 0.1) / 0.35)}><Hd s={128} style={light}>తుది నివేదిక</Hd></Rv>
        <Rv p={on('public', 0.4)}><Hd s={88} style={light}>ప్రజల ముందు</Hd></Rv><Rv p={on('no', 0.4)}><Hd s={134} c={C.goldHi} style={{ ...light, lineHeight: 1.3 }}>పెట్టరు</Hd></Rv>
        <Rv p={who} style={{ marginTop: 48 }}><Ui s={48} c={C.cream} style={{ ...light, whiteSpace: 'nowrap' }}>న్యాయ శాఖ మంత్రి · 2026 సెప్టెంబరు</Ui><Tag k="rec" s={40} style={{ marginTop: 12 }} /></Rv>
      </Box>
    </>
  );
};

// ---------------------------------------------------------------- p89 two views among the servitors
const views: Scene = ({ t, d, T, on }) => {
  const b = smooth(on('b', 0.6, -0.2));
  const card = (left: boolean, p: number, lit: number, text: string, hl: string, m: number) => { const [u, v] = text.split(hl); return (
    <Paper x={left ? 80 : 980} y={330} w={860} h={560} p={p} from={left ? 'L' : 'R'} pad="50px 60px" style={{ transform: `translateX(${(1 - easeOut(p)) * (left ? -90 : 90)}px) translateY(${-14 * lit + 4 * Math.sin(T * 0.9 + (left ? 0 : 2))}px) rotate(${left ? -1 : 1}deg) scale(${lerp(0.96, 1, lit)})`, filter: `brightness(${lerp(0.72, 1, lit)})` }}>
      <div style={{ position: 'absolute', left: 40, top: -6, fontFamily: "'Ramabhadra'", fontSize: 200, lineHeight: 1, color: 'rgba(179,38,30,0.2)' }}>“</div>
      <div style={{ height: 305, display: 'flex', alignItems: 'center' }}><Bd s={68} w={900} style={{ lineHeight: 1.45 }}>{u}<Mark p={m}>{hl}</Mark>{v}</Bd></div><Rule p={p} m={14} /><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div><Ui s={48} w={800} c={C.red} style={{ lineHeight: 1.25 }}>{left ? 'ఒక సేవకుడు' : 'మరో సేవకుడు'}</Ui><Ui s={42} c={C.inkSoft} style={{ lineHeight: 1.25 }}>2026 సెప్టెంబరు</Ui></div><Tag k="rec" s={34} /></div>
    </Paper>); };
  return (
    <>
      <Art id="01_temple_dawn" from={[0.62, 0.5, 1.12]} to={[0.5, 0.42, 1.2]} u={t / d} dim={0.64} />
      <Box x={0} y={130} w={W} style={{ textAlign: 'center' }}><Rv p={clamp((t - 0.3) / 0.4)}><Hd s={118} style={light}>సేవకుల్లోనే <span style={{ color: C.goldHi, opacity: on('two', 0.3) }}>2 అభిప్రాయాలు</span></Hd></Rv></Box>
      {on('a') <= 0 && [0, 1].map((i) => <Box key={i} x={i ? 980 : 80} y={330} w={860} h={560} style={{ borderRadius: 12, border: '4px dashed rgba(255,217,138,0.6)', boxSizing: 'border-box', opacity: on('two', 0.4, i * 0.2), display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Hd s={240} c="rgba(255,217,138,0.75)">{i ? '2' : '1'}</Hd></Box>)}
      {card(true, on('a', 0.5), 1 - b * (1 - smooth(on('bmark', 0.6, 0.6))), 'నివేదిక బయటపెట్టకపోతే లెక్క చేసి లాభమేంటి?', 'లాభమేంటి?', on('amark', 0.5))}{card(false, on('b', 0.5), 1, 'నగలన్నీ పాత జాబితాతో సరిపోతున్నాయి.', 'సరిపోతున్నాయి.', on('bmark', 0.6))}
    </>
  );
};

// ---------------------------------------------------------------- p90 what we cannot say
const unsure: Scene = ({ t, T, on }) => {
  const so = smooth(on('so', 0.8)), a = on('a', 0.5), b = on('b', 0.5);
  const target = a > 0 ? -6 * easeOut(a) * (1 - smooth(on('b', 0.9))) : 0, tilt = target + 0.7 * Math.sin(T * 1.6), PX = 960, PY = 330, L = 520, ang = rad(tilt);
  const end = (s: number): [number, number] => [PX + s * L * Math.cos(ang), PY + s * L * Math.sin(ang)];
  const sheet = (x: number, cue: string, title: string) => { const p = on(cue, 0.45); return (
    <Box x={x} y={230} w={560} h={620} style={{ opacity: clamp(p * 1.6), transform: `translateY(${(1 - easeOut(p)) * 50}px) rotate(${x < 900 ? -1.5 : 1.5}deg)`, border: '6px dashed rgba(255,217,138,0.75)', borderRadius: 16, boxSizing: 'border-box', background: 'rgba(24,14,8,0.5)', textAlign: 'center', paddingTop: 60 }}><Hd s={92} c={C.goldHi} style={light}>{title}</Hd><Hd s={230} c="rgba(255,246,226,0.35)" style={{ lineHeight: 1.3 }}>?</Hd></Box>); };
  return (
    <>
      <Ground t={T} tone="night" lx={0.5} ly={0.35} />
      {so < 1 && <div style={{ opacity: 1 - so, transform: `scale(${1 - 0.06 * so})` }}>{sheet(330, 'old', 'పాత జాబితా')}{sheet(1030, 'new', 'కొత్త నివేదిక')}<Box x={0} y={690} w={W} style={{ textAlign: 'center' }}><Chip p={on('unseen', 0.4)} s={84} bg="rgba(70,86,102,0.98)">మేము చూడలేదు</Chip></Box></div>}
      {so > 0 && <div style={{ opacity: so }}>
        <Full><G2 /><path d={`M${PX - 16} ${PY} L${PX - 26} 900 H${PX + 26} L${PX + 16} ${PY} z`} fill="url(#g9)" /><path d={`M${PX - 190} 940 q190 -90 380 0 z`} fill="url(#g9)" />
          <g transform={`rotate(${tilt} ${PX} ${PY})`}><rect x={PX - L - 14} y={PY - 13} width={2 * L + 28} height={26} rx={13} fill="url(#g9)" stroke="#7a4e12" strokeWidth={3} /></g><circle cx={PX} cy={PY} r={34} fill="url(#g9)" stroke="#7a4e12" strokeWidth={4} />
          {[-1, 1].map((s) => { const [x, y] = end(s); return <g key={s}><path d={`M${x} ${y} L${x - 270} ${y + 300} M${x} ${y} L${x + 270} ${y + 300}`} stroke="#caa04a" strokeWidth={5} /><path d={`M${x - 320} ${y + 298} h640 q-60 92 -320 92 q-260 0 -320 -92 z`} fill="url(#g9)" stroke="#7a4e12" strokeWidth={4} /></g>; })}</Full>
        {([[-1, a, 'ఏమీ పోలేదు', 'ax'], [1, b, 'పోయింది', 'bx']] as [number, number, string, string][]).map(([s, p, txt, cue]) => { const [x, y] = end(s); return (
          <Box key={cue} x={x - 330} y={y + 168 - (1 - easeOut(p)) * 160} w={660} style={{ textAlign: 'center', opacity: clamp(p * 1.6) }}><Hd s={88} style={{ ...light, lineHeight: 1.45, whiteSpace: 'nowrap' }}>{txt}</Hd></Box>); })}
        {([[-1, 'ax'], [1, 'bx']] as [number, string][]).map(([s, cue]) => <Box key={cue} x={PX + s * L - 300} y={800} w={600} style={{ textAlign: 'center' }}><Rv p={on(cue, 0.35)}><Hd s={104} c={C.goldHi} style={light}>చెప్పలేం</Hd></Rv></Box>)}
      </div>}
    </>
  );
};

export const SCENES: Record<string, Scene> = { start, team, day, test, velvet, hour, sofar, site, match, inner, tusk, newold, chests, puzzle, guess, progress, postponed, rupee, closed, views, unsure };

const PTI15 = 'ఆధారం: PTI · OrissaPOST, 2026 డిసెంబరు 15';
const NIE25 = 'ఆధారం: New Indian Express, 2026 మార్చి 25';
export const META: Record<string, SceneMeta> = {
  start: { src: NIE25, label: 'ఊహాచిత్రం' },
  team: { src: 'బృందం జాబితా: Sambad English, 2026 ఫిబ్రవరి 24' },
  day: { src: 'ఆధారం: PTI · OrissaPOST, 2026 ఏప్రిల్ 13', label: 'ఊహాచిత్రం' },
  test: { src: 'ఆధారం: New Indian Express, 2026 మార్చి 25 · OdishaBytes, 2026 ఏప్రిల్ 9', label: 'ఊహాచిత్రం · నగలు నమూనా మాత్రమే' },
  velvet: { src: NIE25, recon: true },
  hour: { src: PTI15 },
  sofar: { src: 'ఆధారం: OdishaBytes, 2026 ఏప్రిల్ 12, 20' },
  site: { src: 'ఈ అంకెలు రాసినది: OdishaBytes, 2026 ఏప్రిల్ 12', label: 'నమూనా పేజీ' },
  match: { src: 'ఆధారం: OdishaBytes, 2026 ఏప్రిల్ 20', label: 'నమూనా · అసలు జాబితా కాదు' },
  inner: { src: 'ఆధారం: OmmCom News, 2026 ఆగస్టు 31', recon: true },
  tusk: { src: 'ఆధారం: OrissaPOST, 2026 డిసెంబరు 15', recon: true },
  newold: { src: 'ఆధారం: Sambad English · OrissaPOST, 2026 డిసెంబరు 15', label: 'నమూనా పత్రాలు' },
  chests: { src: 'ఆధారం: New Indian Express, 2026 నవంబరు 28', recon: true },
  puzzle: { src: 'ఆధారం: New Indian Express, 2026 నవంబరు 28 · OmmCom News, 2026 ఆగస్టు 31' },
  guess: { src: 'ఆధారం: New Indian Express, 2026 నవంబరు 28', label: 'ఊహాచిత్రం' },
  progress: { src: 'ఆధారం: OrissaPOST, 2026 డిసెంబరు 14, 15' },
  postponed: { src: 'ఆధారం: OdishaBytes, 2026 డిసెంబరు 17' },
  rupee: { src: PTI15 },
  closed: { src: 'ఆధారం: OrissaPOST, 2026 సెప్టెంబరు 11', label: 'ఊహాచిత్రం' },
  views: { src: 'ఆధారం: OrissaPOST, 2026 సెప్టెంబరు 14' },
  unsure: {},
};
