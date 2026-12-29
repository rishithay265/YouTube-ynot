import React from 'react';
import * as THREE from 'three';
import type { Scene, SceneMeta } from '../shell';
import { since } from '../shell';
import { Art, Bd, Box, C, Chip, Counter, FONT, Ground, H, Hd, LoanPaper, PlainCoin, Rv, Tag, Ui, Volume, W, YearRibbon, backOut, clamp, easeOut, lerp, light, seeded, smooth } from '../kit';
import { Block, LampLight, Stage3D, camPath, clamp01, handheld, mat, mix, ss, type Cam as Cam3 } from '../three/base';
import { CANAL, CANAL_STAGE, CanalFields, HALL_STAGE, PILLARED_HALL, PillaredHall, canalZ } from '../three/sets';
import { CoinPour } from '../three/props';

// Segment 06, paragraphs 41..45: the stones. Samavai's gift, Krishnadevaraya's gold, the temple that dug canals.

type V3 = [number, number, number];
const fl = (t: number, k = 0) => 0.82 + 0.1 * Math.sin(t * 9.1 + k * 2.3) + 0.06 * Math.sin(t * 15.7 + k * 5.1) + 0.04 * Math.sin(t * 4.3 + k);

// ── layers that ride on a painting ───────────────────────────────────────────────────────────────────────────────────
type Move = { from: V3; to: V3; u: number; ease?: boolean };
/** Holds things at the painting's own positions (1920 x 1080 pixels at zoom 1): the same camera as <Art>. */
const OnArt: React.FC<Move & { children: React.ReactNode }> = ({ from, to, u, ease, children }) => {
  const k = ease ? smooth(u) : clamp(u), z = Math.max(1, lerp(from[2], to[2], k));
  const x = clamp(W / 2 - lerp(from[0], to[0], k) * W * z, W - W * z, 0), y = clamp(H / 2 - lerp(from[1], to[1], k) * H * z, H - H * z, 0);
  return <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${x}px, ${y}px) scale(${z})` }}>{children}</div>;
};
/** A soft light added to the painting. x, y are fractions of the painting. */
const Halo: React.FC<{ x: number; y: number; r: number; ry?: number; o: number; c?: string }> = ({ x, y, r, ry = r, o, c = '255,190,96' }) => (
  <div style={{ position: 'absolute', left: x * W - r, top: y * H - ry, width: r * 2, height: ry * 2, mixBlendMode: 'screen', opacity: clamp(o), background: `radial-gradient(closest-side, rgba(${c},0.85) 0%, rgba(${c},0.32) 38%, rgba(${c},0) 100%)` }} />
);
/** Slow petals, only in the bands you name (fractions of the frame's width). */
const Petals: React.FC<{ t: number; n?: number; bands: [number, number][]; o?: number }> = ({ t, n = 9, bands, o = 1 }) => {
  const ps = React.useMemo(() => { const r = seeded(613); return Array.from({ length: n }, () => ({ x: r(), y: r(), s: 15 + 15 * r(), v: 0.045 + 0.035 * r(), a: r() * 360, w: 20 + 40 * r(), h: r() })); }, [n]);
  return <>{ps.map((p, i) => {
    const b = bands[i % bands.length], y = ((p.y + t * p.v) % 1.2) - 0.1, x = lerp(b[0], b[1], p.x) * W + 34 * Math.sin(t * 0.7 + p.a);
    return <div key={i} style={{ position: 'absolute', left: x, top: y * H, width: p.s, height: p.s * 0.68, borderRadius: '70% 30% 70% 30%', opacity: o * 0.85, background: p.h > 0.5 ? 'linear-gradient(120deg,#ffd06a,#e88a1a)' : 'linear-gradient(120deg,#fff6e4,#e9c9a6)', transform: `rotate(${p.a + p.w * t}deg) scaleY(${0.75 + 0.25 * Math.sin(t * 1.3 + p.a)})`, filter: p.s > 25 ? 'blur(1.6px)' : undefined, boxShadow: '0 3px 8px rgba(0,0,0,0.3)' }} />;
  })}</>;
};

// ── p41 to the stones ────────────────────────────────────────────────────────────────────────────────────────────────
const FILL = 3.6;
const stones: Scene = (sp) => {
  const { t, d, on } = sp, k = ss(0, d - 1.6, t);
  const cam = handheld(camPath([{ t: -1.5, pos: [-0.3, 1.62, 4.4], look: [-3.6, 1.55, -0.4], fov: 46 }, { t: d + 0.6, ...PILLARED_HALL.cams.wall }], t), t, 0.4);
  return <>
    <Stage3D shadows {...HALL_STAGE} q={0.6} cam={cam}>
      <PillaredHall t={t} day={0} lamps={0.18} haze={0.55} shadow="carry" carryFlame={false} carryK={0.8 + 0.35 * on('there', 1.2)} carry={[mix(-1.2, -3.15, ss(0, d * 0.62, t)), 1.5 + 0.02 * Math.sin(t * 4.2), mix(3.2, -0.6, k)]} />
      {/* a weak fill that travels with the eye and rises before the carried lamp has passed the pillar, so its front does not go black at once; it sinks again as the eye comes close */}
      <pointLight position={[cam.pos[0] + 0.25, cam.pos[1] + 0.35, cam.pos[2]]} color="#ffc27c" intensity={FILL * ss(1, 3.8, t) * mix(1, 0.15, ss(4.1, 6.2, t)) * (1 - ss(6, 9, t))} distance={5} decay={2} />
    </Stage3D>
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 520, background: 'linear-gradient(0deg, rgba(10,6,3,0.82), rgba(10,6,3,0))' }} />
    <Box x={90} y={560}><Rv p={on('stones', 0.7)} dy={20}><Hd s={lerp(120, 76, smooth(on('gift', 0.7)))} c={C.goldHi} style={light}>రాతి శాసనాలు</Hd></Rv></Box>
    <Box x={90} y={712}>
      <Rv p={on('gift', 0.6)} dy={22}><Hd s={70} style={light}>“భక్తులు ఇచ్చిన ధనాన్ని</Hd></Rv>
      <Rv p={on('ask', 0.6)} dy={22}><Hd s={70} style={light}>ఆలయం ఏం చేసేది?”</Hd></Rv>
    </Box>
  </>;
};

// ── p42 Samavai ──────────────────────────────────────────────────────────────────────────────────────────────────────
const firstDonor: Scene = ({ t, d, T, on }) => {
  const m: Move = { from: [0.58, 0.66, 1.12], to: [0.5, 0.5, 1.02], u: t / d, ease: true };
  return <>
    <Art id="13_inscription_wall" {...m} scrim="L" scrimK={0.9} dim={0.12} />
    <OnArt {...m}><div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(1150px 640px at 80% 24%, rgba(16,9,4,0.84) 0%, rgba(16,9,4,0.7) 48%, rgba(16,9,4,0) 100%)' }} /><Halo x={0.614} y={0.618} r={330} o={0.6 * fl(T)} /><Halo x={0.614} y={0.612} r={70} o={0.7 * fl(T, 2)} c="255,226,150" /></OnArt>
    <Box x={90} y={380}>
      <Rv p={on('first', 0.6)}><Ui s={46} w={700} c={C.cream} style={light}>పేరు తెలిసిన తొలి దాతల్లో ఒకరు</Ui></Rv>
      <Rv p={on('name', 0.8, 0.35)} dy={34}><Hd s={210} c={C.goldHi} style={light}>సామవై</Hd></Rv>
    </Box>
    <Box x={90} b={170}><Tag k="rec" s={38} p={on('name', 0.5, 0.8)} /></Box>
  </>;
};
const samavai: Scene = ({ t, d, T, on }) => {
  const m: Move = { from: [0.5, 0.5, 1.04], to: [0.55, 0.37, 1.27], u: (t + 0.2) / (d + 0.2), ease: true };
  const br = 0.5 + 0.5 * Math.sin(T * 1.5);
  return <>
    <Art id="30_samavai_gift" {...m} vig={0.45} />
    <OnArt {...m}>
      <Halo x={0.51} y={0.31} r={300} ry={400} o={0.2 + 0.16 * br + 0.14 * on('silver', 1.4)} c="255,214,140" />
      <Halo x={0.643} y={0.757} r={200} o={0.42 * fl(T, 1)} /><Halo x={0.524} y={0.875} r={150} o={0.38 * fl(T, 3)} /><Halo x={0.577} y={0.85} r={140} o={0.38 * fl(T, 5)} />
    </OnArt>
    <Petals t={T} n={8} bands={[[0.93, 0.99], [0.0, 0.03], [0.93, 0.99]]} o={0.9} />
    <Box x={1345} y={300} w={520}>
      <Rv p={on('silver', 0.7)}><Hd s={66} style={light}>ఒక వెండి విగ్రహం<br />సమర్పించారు</Hd></Rv>
      <Rv p={on('today', 0.7)} style={{ marginTop: 46 }}><div style={{ width: 90, height: 4, background: C.gold, marginBottom: 26 }} /><Hd s={62} c={C.goldHi} style={light}>ఈనాటికీ పూజలు</Hd></Rv>
      <Rv p={on('bhoga', 0.7)} style={{ marginTop: 24 }}><Ui s={46} w={700} c={C.cream} style={light}>భోగ శ్రీనివాస మూర్తి</Ui></Rv>
      <div style={{ marginTop: 34 }}><Tag k="rec" s={36} p={on('silver', 0.5, 0.6)} /></div>
    </Box>
  </>;
};
const YR = [966, 1491, 1514, 1803, 1821, 1843, 1881, 1933, 1953, 1987, 2014, 2022, 2026];
/** the year under the ribbon's marker, so that the large number and the ribbon agree */
const yearAt = (i: number) => { const a = Math.min(11, Math.max(0, Math.floor(i))); return Math.round(lerp(YR[a], YR[a + 1], clamp(i - a))); };
/** Stone doorways, one inside another: the camera walks back through them. */
const year966: Scene = (sp) => {
  const { t, T, on } = sp, go = smooth(on('sfx_draw', 1.9)), run = go * 9 + t * 0.12, e = clamp((t - 0.36) / 0.35); // the silver Lord fades to plain darkness first: nothing is drawn over Him
  return <>
    <Ground t={T} tone="stone" lx={0.5} ly={0.42} />
    <svg width={W} height={H} viewBox="-960 -430 1920 1080" style={{ position: 'absolute', left: 0, top: 0, opacity: e }}>
      <defs><radialGradient id="s6deep"><stop offset="0" stopColor="#ffcf7c" stopOpacity="0.55" /><stop offset="1" stopColor="#ffb04a" stopOpacity="0" /></radialGradient>
        <linearGradient id="s6door" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b3a68e" /><stop offset="0.5" stopColor="#7d7363" /><stop offset="1" stopColor="#37322b" /></linearGradient></defs>
      {Array.from({ length: 9 }, (_, i) => ({ i, z: (((i - run) % 9) + 9) % 9 })).sort((a, b) => b.z - a.z).map(({ i, z }) => {
        const s = 2.9 / (0.5 + z * 0.62), o = clamp((9 - z) / 2.5) * clamp(z / 0.35), a = 330, h = 250, b = 64;
        return <g key={i} transform={`scale(${s})`} opacity={o}>
          <path d={`M${-a - b} ${h + 500} V${-h - b} H${a + b} V${h + 500} H${a} V${-h} H${-a} V${h + 500} Z`} fill="url(#s6door)" stroke="#1b1712" strokeWidth={3} />
          <path d={`M${-a - 14} ${h + 500} V${-h - 14} H${a + 14} V${h + 500} M${-a - 50} ${h + 500} V${-h - 50} H${a + 50} V${h + 500}`} fill="none" stroke="rgba(255,226,170,0.4)" strokeWidth={2.5} />
          {Array.from({ length: 13 }, (_, j) => <g key={j} transform={`translate(${-324 + j * 54} ${-h - 32})`}><circle r={12} fill="#4a4236" /><circle r={8} fill="#a39781" /><circle r={3} fill="#4a4236" /></g>)}
          {[-1, 1].flatMap((sd) => Array.from({ length: 9 }, (_, j) => <path key={`${sd}${j}`} transform={`translate(${sd * (a + 32)} ${-h + 40 + j * 70})`} d="M0 -22 L11 0 L0 22 L-11 0 Z" fill="#9b8f79" stroke="#3b342a" strokeWidth={3} />))}
          <rect x={-a - b} y={-h - b} width={(a + b) * 2} height={h * 2 + b + 500} fill="#14100c" opacity={clamp(z / 13)} />
        </g>;
      })}
      <circle r={430} fill="url(#s6deep)" opacity={0.5 + 0.12 * Math.sin(T * 1.7) + 0.35 * go} />
    </svg>
    <div style={{ position: 'absolute', inset: 0, opacity: e, background: 'radial-gradient(720px 330px at 50% 41%, rgba(16,10,5,0.78), rgba(16,10,5,0) 100%)' }} />
    <Box x={0} y={215} w={W} style={{ textAlign: 'center', opacity: e }}>
      <div style={{ height: 110 }}><Rv p={on('about', 0.5)} dy={14}><Hd s={78} style={light}>సుమారు</Hd></Rv></div>
      <div style={{ fontFamily: FONT.head, fontSize: 300, lineHeight: 1.12, color: C.goldHi, textShadow: '0 8px 40px rgba(0,0,0,0.7)', transform: `scale(${0.96 + 0.04 * smooth(t / 4)})` }}>{yearAt(12 - 12 * go)}</div>
    </Box>
    <YearRibbon at={966} from={2026} appear={clamp((t - 0.36) / 0.5)} p={on('sfx_draw', 1.9)} y={800} />
  </>;
};

const Diamond: React.FC<{ s: number }> = ({ s }) => (
  <svg width={s} height={s} viewBox="0 0 100 100" style={{ display: 'block', overflow: 'visible', filter: 'drop-shadow(0 5px 6px rgba(0,0,0,0.6))' }}>
    <path d="M24 20 H76 L96 44 L50 92 L4 44 Z" fill="#cfe6f4" stroke="#33485a" strokeWidth={3} strokeLinejoin="round" />
    <path d="M24 20 L34 44 L50 20 L66 44 L76 20 L96 44 H4 Z" fill="#f6fcff" stroke="#7d9bb0" strokeWidth={2} strokeLinejoin="round" />
    <path d="M34 44 L50 92 L66 44 Z" fill="#9dc3dc" /><path d="M4 44 L50 92 L34 44 Z" fill="#e2f2fb" /><path d="M66 44 L50 92 L96 44 Z" fill="#6f9ab8" />
  </svg>
);
const Pearl: React.FC<{ s: number }> = ({ s }) => <div style={{ width: s, height: s, borderRadius: '50%', background: 'radial-gradient(circle at 34% 28%, #fff 0%, #fbf3e6 26%, #dccdb8 62%, #8d7a68 100%)', boxShadow: '0 7px 10px rgba(0,0,0,0.55), inset -5px -7px 12px rgba(214,150,140,0.35)' }} />;
/** A row of things that drop into their hollows, `n` = how many have come. A gleam `g` 0..1 runs along. */
const Drop: React.FC<{ total: number; per: number; n: number; w: number; g: number; k?: number; children: React.ReactNode }> = ({ total, per, n, w, g, k = 0.4, children }) => (
  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${per}, ${w}px)`, rowGap: 14 }}>
    {Array.from({ length: total }, (_, i) => { const q = clamp(n - i), gl = clamp(1 - Math.abs(g * (per + 4) - 2 - (i % per)) / 1.6); return (
      <div key={i} style={{ position: 'relative', width: w, height: w - 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'absolute', width: w * 0.62, height: w * 0.62, borderRadius: '50%', background: 'rgba(20,12,6,0.32)', boxShadow: 'inset 0 4px 7px rgba(0,0,0,0.5), 0 2px 0 rgba(255,240,210,0.16)' }} />
        {q > 0 && <div style={{ position: 'relative', opacity: clamp(q * 3), transform: `translateY(${-150 * (1 - q) * (1 - q)}px) scale(${1 + 0.18 * gl})`, filter: gl > 0.02 ? `brightness(${1 + k * gl})` : undefined }}>{children}</div>}
      </div>); })}
  </div>
);
/** The account as the stone keeps it: a slab, not a crown. */
const jewels: Scene = (sp) => {
  const { t, d, T, on } = sp, nd = 23 * on('dia', 1.15) + 0.001, np = 16 * on('pearl', 1.05) + 0.001, st = on('stone', 1), g = clamp(since(sp, 'stone') / 1.5);
  const specks = React.useMemo(() => { const r = seeded(77); return Array.from({ length: 260 }, () => ({ x: r() * 1640, y: r() * 740, r: 1 + r() * 3.4, d: r() > 0.5 })); }, []);
  return <>
    <Ground t={T} tone="stone" lx={0.25 + 0.05 * t} ly={0.3} />
    <div style={{ position: 'absolute', left: 140, top: 208, width: 1640, height: 740, transform: `translateY(${(1 - easeOut(t / 0.6)) * 60}px) rotate(-0.5deg) scale(${1 + 0.018 * (t / d)})`, opacity: clamp(t / 0.35), borderRadius: '22px 34px 18px 28px', background: 'linear-gradient(118deg, #a89a84 0%, #8a7d69 40%, #65594a 100%)', boxShadow: '0 34px 70px rgba(0,0,0,0.65), inset 0 3px 0 rgba(255,240,212,0.45), inset 0 -10px 24px rgba(0,0,0,0.45)', overflow: 'hidden' }}>
      <svg width={1640} height={740} style={{ position: 'absolute', inset: 0 }}>{specks.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={s.d ? 'rgba(30,20,10,0.24)' : 'rgba(255,244,220,0.22)'} />)}
        <path d="M0 372 H1640" stroke="rgba(30,18,8,0.55)" strokeWidth={5} /><path d="M0 376 H1640" stroke="rgba(255,240,210,0.3)" strokeWidth={2} />
        <path d="M1500 0 L1470 60 L1492 118 L1462 170" fill="none" stroke="rgba(30,18,8,0.45)" strokeWidth={3} /></svg>
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(105deg, rgba(255,214,140,0) ${st * 130 - 40}%, rgba(255,222,156,0.42) ${st * 130 - 20}%, rgba(255,214,140,0) ${st * 130}%)` }} />
      {([[0, 'dia', nd, 23, 'వజ్రాలు'], [372, 'pearl', np, 16, 'పెద్ద ముత్యాలు']] as const).map(([y, k, n, tot, cap]) => (
        <div key={k} style={{ position: 'absolute', left: 60, top: y + 32, width: 1540, height: 310, display: 'flex', alignItems: 'center', gap: 40 }}>
          <div style={{ width: 430, opacity: on(k, 0.3) }}>
            <div style={{ fontFamily: FONT.head, fontSize: 176, lineHeight: 1.05, color: '#2a190c', textShadow: '0 2px 0 rgba(255,240,210,0.4)' }}>{Math.min(tot, Math.floor(n))}</div>
            <div style={{ fontFamily: FONT.head, fontSize: 60, lineHeight: 1.3, color: '#2a190c', textShadow: '0 2px 0 rgba(255,240,210,0.35)', whiteSpace: 'nowrap' }}>{cap}</div>
          </div>
          {k === 'dia' ? <Drop total={23} per={12} n={n} w={86} g={g}><Diamond s={66} /></Drop> : <Drop total={16} per={8} n={n} w={118} g={clamp(g * 1.2 - 0.2)} k={0.1}><Pearl s={88} /></Drop>}
        </div>))}
    </div>
    <Box x={150} y={124}><Tag k="rec" s={36} p={on('dia', 0.5, 0.3)} /></Box>
    <Box x={0} y={0} w={W}><div style={{ position: 'absolute', right: 150, top: 112 }}><Chip p={st} s={42}>శాసనమే లెక్క రాసింది</Chip></div></Box>
  </>;
};
/** Land given for the worship, and the sun and the moon passing over it again and again. */
const SKY = 285, landCam = (u: number): Cam3 => ({ pos: [mix(-3.4, -1.2, u), mix(2.5, 3.1, u), 16.4], look: [mix(0.6, 2.2, u), mix(4.2, 4.5, u), -20], fov: 46 });
const land: Scene = ({ t, d, T, on }) => {
  const a = -0.5 + t * 0.7 + 1.1 * Math.pow(clamp((t - 2.3) / (d - 2.3)), 1.5) * (d - 2.3), day = smooth(0.5 + 1.1 * Math.sin(a + 1.15)), g = on('land', 1.4), cam = landCam(t / d);
  const at = (q: number): V3 => [cam.pos[0] + 14 - 178 * Math.cos(q), cam.pos[1] + 2 + 100 * Math.sin(q), cam.pos[2] - SKY];
  const sun = at(a + 1.15), moon = at(a + 1.15 + Math.PI);
  const px = (p: V3) => { const c = new THREE.PerspectiveCamera(cam.fov, W / H, 0.1, 900); c.position.set(...cam.pos); c.lookAt(...cam.look); c.updateMatrixWorld(); const v = new THREE.Vector3(...p).project(c); return [(v.x + 1) * W / 2, (1 - v.y) * H / 2]; };
  const [sx, sy] = px(sun), [mx, my] = px(moon), low = 1 - clamp(Math.sin(a + 1.15) * 1.6), dusk = clamp(1 - Math.abs(Math.sin(a + 1.15)) * 2.2);
  const stars = React.useMemo(() => { const r = seeded(5); return Array.from({ length: 90 }, () => [r() * W, r() * 600, 1 + r() * 2.4, r() * 6]); }, []);
  const night = 1 - day, up = clamp(Math.sin(a + 1.15 + Math.PI) * 6 + 0.6), tint = (k: number) => `rgb(${[34, 46, 98].map((v, i) => Math.round(lerp(lerp(v, 255, day), [255, 255, 250][i], k * up))).join(',')})`;
  return <>
    <Stage3D shadows {...CANAL_STAGE} q={0.6} cam={cam}><CanalFields t={t + 9} dig={1} flow={1} grow={0.6 + 0.4 * g} wind={0.7} />
      <mesh position={sun}><circleGeometry args={[13, 48]} /><meshBasicMaterial color="#fff2b8" fog={false} toneMapped={false} /></mesh>
      {night > 0.02 && <><mesh position={moon}><circleGeometry args={[14, 48]} /><meshBasicMaterial color="#ffffff" fog={false} toneMapped={false} transparent opacity={night} /></mesh>
        {([[-4, 3, 2.6], [4.5, -4, 3.3], [1.6, 7, 1.6], [-6, -5.5, 1.8]] as const).map(([x, y, q], i) => <mesh key={i} position={[moon[0] + x, moon[1] + y, moon[2] + 2]}><circleGeometry args={[q, 24]} /><meshBasicMaterial color="#d9dbe2" fog={false} toneMapped={false} transparent opacity={night} /></mesh>)}</>}
    </Stage3D>
    <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(255,150,60,0) 10%, rgba(255,138,58,${0.55 * dusk}) 58%, rgba(255,150,70,${0.25 * dusk}) 100%)`, mixBlendMode: 'soft-light' }} />
    <div style={{ position: 'absolute', left: sx - 460, top: sy - 460, width: 920, height: 920, mixBlendMode: 'screen', opacity: clamp(day * 1.3) * clamp((760 - sy) / 160), background: `radial-gradient(closest-side, rgba(255,236,170,0.9) 0%, rgba(255,${Math.round(lerp(205, 160, low))},100,0.42) 22%, rgba(255,190,90,0) 100%)` }} />
    <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at ${mx}px ${my}px, ${tint(1)} 0px, ${tint(1)} 77px, ${tint(0.42)} 88px, ${tint(0.16)} 180px, ${tint(0)} 380px)`, mixBlendMode: 'multiply' }} />
    <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: 'linear-gradient(180deg, #000 14%, transparent 34%)', maskImage: 'linear-gradient(180deg, #000 14%, transparent 34%)', opacity: 1 - day }}>
      <svg width={W} height={H}>
        {stars.map(([x, y, r, p], i) => Math.hypot(x - mx, y - my) > 90 && <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.5 + 0.4 * Math.sin(T * 2 + p)} />)}</svg></div>
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 560, opacity: 0.6 + 0.4 * on('sun', 0.8), background: 'linear-gradient(0deg, rgba(14,9,4,0.88) 0%, rgba(14,9,4,0.66) 48%, rgba(14,9,4,0) 100%)' }} />
    <Box x={0} y={694} w={W} style={{ textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 24 }}><Rv p={t / 0.6}><Chip s={50}>పూజ ఖర్చు కోసం భూమి</Chip></Rv><Tag k="rec" s={36} p={on('land', 0.5)} /></div>
      <Rv p={on('sun', 0.8)} dy={30} style={{ marginTop: 14 }}><Hd s={112} c={C.goldHi} style={{ ...light, whiteSpace: 'nowrap' }}>“సూర్యచంద్రులు ఉన్నంత కాలం”</Hd></Rv>
    </Box>
  </>;
};

// ── p43 Krishnadevaraya ──────────────────────────────────────────────────────────────────────────────────────────────
const Lamp2D: React.FC<{ x: number; y: number; q: number; T: number; i: number }> = ({ x, y, q, T, i }) => {
  const f = fl(T, i);
  return <g transform={`translate(${x} ${y})`}>
    <circle cx={34} cy={-62} r={150 * f} fill="url(#s6lamp)" opacity={0.85 * q} /><ellipse cx={4} cy={3} rx={46} ry={8} fill="rgba(0,0,0,0.5)" />
    <path d="M-44 -30 Q-36 0 0 0 Q36 0 48 -34 Q20 -22 -44 -30 Z" fill="#b7692f" stroke="#3a1c0a" strokeWidth={3} /><path d="M-44 -30 Q0 -20 48 -34 Q14 -42 -44 -30 Z" fill="#e29a4e" stroke="#3a1c0a" strokeWidth={2} />
    <g transform={`translate(34 -36) scale(${q * (0.94 + 0.1 * (f - 0.8))} ${q * (0.8 + 0.3 * f)}) skewX(${4 * Math.sin(T * 3 + i)})`}><path d="M0 0 Q-17 -20 0 -62 Q17 -20 0 0 Z" fill="#ffb938" /><path d="M0 -3 Q-8 -16 0 -40 Q8 -16 0 -3 Z" fill="#fff3c4" /></g>
  </g>;
};
/** The painted flight of steps at night; where its seven lamps stand (pixels of the 2560 px painting) and how large each is. */
const STEPS: V3[] = [[1772, 1352, 1.05], [2098, 1268, 0.95], [1882, 1176, 0.84], [2140, 1098, 0.74], [2034, 1012, 0.63], [2192, 918, 0.53], [2142, 822, 0.45]];
const visits: Scene = ({ t, d, T, on }) => {
  const q = on('seven', 1.6) * 7, m: Move = { from: [0.61, 0.612, 1.36], to: [0.6, 0.55, 1.2], u: (t + 0.5) / (d + 0.5) };
  return <>
    <div style={{ position: 'absolute', inset: 0, filter: 'saturate(0.62) brightness(0.8)' }}><Art id="01_hills_dawn" {...m} vig={0.2} /></div>
    <div style={{ position: 'absolute', inset: 0, mixBlendMode: 'multiply', background: 'linear-gradient(180deg, #2c3f80 0%, #42558f 42%, #5a679c 100%)' }} />
    <OnArt {...m}><svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <defs><radialGradient id="s6lamp"><stop offset="0" stopColor="#ffc766" stopOpacity="0.75" /><stop offset="0.35" stopColor="#ff9d3a" stopOpacity="0.25" /><stop offset="1" stopColor="#ff8a20" stopOpacity="0" /></radialGradient></defs>
      {STEPS.map(([x, y, s], i) => { const l = clamp(q - i), f = fl(T, i); return <g key={i} transform={`translate(${x * 0.75} ${y * 0.75}) scale(${s * 0.8})`} style={{ mixBlendMode: 'screen' }}><ellipse cy={16} rx={290 * (0.9 + 0.1 * f)} ry={104} fill="url(#s6lamp)" opacity={l * f} /><ellipse cy={16} rx={150} ry={46} fill="url(#s6lamp)" opacity={l * f} /></g>; })}
      {STEPS.map((_, k) => 6 - k).map((i) => <g key={i} transform={`translate(${STEPS[i][0] * 0.75} ${STEPS[i][1] * 0.75}) scale(${STEPS[i][2] * 0.8})`} filter={q > i ? undefined : 'brightness(0.45)'}><Lamp2D x={0} y={0} q={backOut(clamp(q - i))} T={T} i={i} /></g>)}
    </svg></OnArt>
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(6,8,20,0.82) 0%, rgba(6,8,20,0.6) 32%, rgba(6,8,20,0) 58%)' }} />
    <Box x={90} y={190}>
      <Rv p={t / 0.6}><Hd s={92} style={light}>శ్రీకృష్ణదేవరాయలు</Hd></Rv>
      <Rv p={on('seven', 0.6)} dy={30}><div style={{ display: 'flex', alignItems: 'baseline', gap: 30 }}><span style={{ fontFamily: FONT.head, fontSize: 270, lineHeight: 1.1, color: C.goldHi, ...light }}>7</span><Bd s={112} w={900} c={C.goldHi} style={light}>సార్లు</Bd></div></Rv>
      <Rv p={on('who', 0.5)} style={{ marginTop: 18 }}><Ui s={44} w={700} c={C.cream} style={light}>శాసన పరిశోధకుడి లెక్క</Ui></Rv>
      <div style={{ marginTop: 22 }}><Tag k="rec" s={36} p={on('who', 0.5, 0.4)} /></div>
    </Box>
  </>;
};
/** Gold that really falls, drawn over the painted stream. */
const GoldRain: React.FC<{ t: number }> = ({ t }) => {
  const cs = React.useMemo(() => { const r = seeded(144); return Array.from({ length: 74 }, () => ({ x: r(), p: r(), v: 0.8 + r() * 0.35, s: 14 + r() * 7, w: 3 + r() * 5, a: r() * 180, k: r() })); }, []);
  return <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
    <defs><linearGradient id="s6coin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffeaa0" /><stop offset="0.5" stopColor="#efb93c" /><stop offset="1" stopColor="#b57a18" /></linearGradient></defs>
    {cs.map((c, i) => { const f = (c.p + t * c.v) % 1, y = 575 + 40 * f + 560 * f * f, x = 1105 + c.x * 310 + (c.x - 0.5) * 170 * f, o = clamp(f * 9) * clamp((1 - f) * 4);
      return i < 50 ? <ellipse key={i} cx={x} cy={y} rx={c.s} ry={Math.max(3, c.s * Math.abs(Math.cos(c.w * t + c.a)))} transform={`rotate(${c.a + 60 * t} ${x} ${y})`} fill="url(#s6coin)" stroke="#5a390c" strokeWidth={2.4} opacity={o} />
        : <circle key={i} cx={x + (c.k - 0.5) * 260} cy={y} r={2 + c.k * 4} fill="#ffe9a4" opacity={o * (0.5 + 0.5 * Math.sin(t * 11 + c.a))} />; })}
  </svg>;
};
const goldShower: Scene = ({ t, d, T, on }) => {
  const m: Move = { from: [0.55, 0.36, 1.32], to: [0.53, 0.64, 1.2], u: t / d, ease: true };
  return <>
    <Art id="14_gold_shower" {...m} scrim="L" scrimK={0.75} />
    <OnArt {...m}><Halo x={0.65} y={0.92} r={480} ry={250} o={0.3 + 0.1 * Math.sin(T * 2.1)} /><Halo x={0.175} y={0.29} r={150} o={0.4 * fl(T, 1)} /><Halo x={0.225} y={0.18} r={110} o={0.35 * fl(T, 4)} /><Halo x={0.132} y={0.85} r={120} o={0.4 * fl(T, 6)} /><GoldRain t={T} /></OnArt>
    <YearRibbon at={1514} from={966} appear={Math.min(t / 0.5, 1 - on('sfx_coin', 0.5))} p={clamp((t - 0.15) / 1.4)} y={136} />
    <Box x={90} y={300}>
      <Rv p={on('won', 0.6)}><Ui s={48} w={700} c={C.cream} style={light}>1514 · ఉదయగిరి గెలిచి వస్తూ</Ui></Rv>
      {on('sfx_coin') > 0 && <div style={{ marginTop: 14 }}><Counter to={30000} p={on('sfx_coin', 1.1)} s={190} c={C.goldHi} /></div>}
      <Rv p={on('sfx_coin', 0.6, 0.3)}><Hd s={84} style={light}>బంగారు వరహాలు</Hd></Rv>
      <Rv p={on('bath', 0.6)} style={{ marginTop: 22 }}><Ui s={48} w={700} c={C.goldHi} style={light}>స్వామికి అభిషేకం</Ui></Rv>
    </Box>
    <Box x={90} b={150}><Tag k="rec" s={36} p={on('bath', 0.5, 0.4)} /></Box>
  </>;
};
/** One small square of beaten gold leaf: large creases with rounded backs, a wavy edge, smooth all over (shared vertices, smooth normals). */
const LEAF = 0.105;
const leafGeo = (k: number) => {
  const n = 110, g = new THREE.PlaneGeometry(LEAF, LEAF, n, n), p = g.attributes.position as THREE.BufferAttribute, r = seeded(90 + k), hf = LEAF / 2;
  const cr = Array.from({ length: 9 }, () => { const a = r() * 6.2832; return [Math.cos(a), Math.sin(a), (r() - 0.5) * LEAF, 0.0009 + 0.0015 * r(), 0.002 + 0.0026 * r()]; });
  const rip = Array.from({ length: 9 }, () => { const a = r() * 6.2832, f = 120 + 230 * r(); return [Math.cos(a) * f, Math.sin(a) * f, r() * 6.2832]; });
  for (let i = 0; i < p.count; i++) {
    const x0 = p.getX(i), y0 = p.getY(i), ex = Math.abs(x0) / hf, ey = Math.abs(y0) / hf, e = Math.max(ex, ey);
    const wob = (q: number, s: number) => 0.0011 * Math.sin(q * 130 + k * 2 + s) + 0.0007 * Math.sin(q * 310 + k * 5 + s * 3) + 0.0004 * Math.sin(q * 790 + k + s * 7); // the torn edge, drawn in from the straight one
    const x = x0 + Math.sign(x0) * Math.pow(ex, 6) * (wob(y0, x0 > 0 ? 1 : 4) - 0.0012), y = y0 + Math.sign(y0) * Math.pow(ey, 6) * (wob(x0, y0 > 0 ? 2 : 5) - 0.0012);
    let z = 0.0003 + 0.0006 * (0.5 + 0.5 * Math.sin(x * 74 + k * 2 + 1.7 * Math.sin(y * 61 + k)));
    for (const [c, q, o, w, s] of cr) { const v = (x * c + y * q - o + 0.002 * Math.sin((x * q - y * c) * 95 + o * 400)) / s; z += w * Math.exp(1 - Math.sqrt(1 + 3 * v * v)); } // a fold with a narrow, rounded back
    for (const [fx, fy, ph] of rip) z += 0.00007 * Math.sin(x * fx + y * fy + ph + 1.5 * Math.sin(x * 90 - y * 70 + ph));
    p.setXYZ(i, x, y, z + 0.003 * Math.pow(Math.max(0, e - 0.78) / 0.22, 2) * (0.5 + 0.5 * Math.sin(x * 88 + y * 71 + k * 2)));
  }
  g.computeVertexNormals(); return g;
};
/** x, z, turn, lift, geometry */
const LEAVES = [[-0.005, 0.075, 0.12, 0, 0], [0.098, 0.052, -0.2, 0.0012, 1], [0.03, -0.028, 0.5, 0.0024, 2], [0.14, -0.05, 0.16, 0.0008, 3], [-0.085, -0.02, -0.32, 0.001, 1], [0.06, -0.128, -0.1, 0.0016, 0], [-0.045, -0.115, 0.3, 0.0004, 3], [0.185, 0.03, 0.42, 0.0004, 2], [0.165, -0.15, -0.36, 0.001, 1]];
const gilding: Scene = ({ t, d, on }) => {
  const geo = React.useMemo(() => [0, 1, 2, 3].map(leafGeo), []), leaf = React.useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffd062', metalness: 1, roughness: 0.3, side: THREE.DoubleSide, envMapIntensity: 1.7, emissive: '#7a4600', emissiveIntensity: 0.22 }), []), L = d + 1.8;
  const cam = handheld(camPath([{ t: -1, pos: [-0.24, 0.27, 0.3], look: [-0.06, 0.03, 0], fov: 38 }, { t: d + 1, pos: [0.03, 0.2, 0.25], look: [-0.07, 0.01, 0] }], t), t, 0.12);
  return <>
    <Stage3D cam={cam} shadows exposure={1.45} q={0.7} envIntensity={2.1} envRot={20 + t * 16}>
      <LampLight pos={[0.3, 0.42, 0.24]} t={t} castShadow intensity={0.24} color="#ffe2b8" flame={false} />
      <pointLight position={[-0.34, 0.075, -0.2]} color="#fff0cf" intensity={0.16} distance={1.6} /><pointLight position={[0.02, 0.4, 0.34]} color="#ffe6b4" intensity={0.12} distance={2} />
      <Block size={[2, 0.04, 1.4]} mat={mat('velvetRed', { tint: '#8a3430' })} tile={[0.3, 0.3]} position={[0, -0.021, -0.2]} receiveShadow />
      {LEAVES.map(([x, z, a, y, k], i) => <mesh key={i} geometry={geo[k]} material={leaf} rotation={[-Math.PI / 2, 0, a]} position={[x, 0.0006 + y, z]} receiveShadow castShadow />)}
      <CoinPour kind="varaha" u={clamp01((t + 1) / L)} fall={0.42 / L} count={330} from={[0.09, 0.36, 0.05]} to={[0.045, 0.005, 0.0]} />
    </Stage3D>
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(10,6,3,0.9) 0%, rgba(10,6,3,0.72) 36%, rgba(10,6,3,0) 64%)' }} />
    <Box x={90} y={250}>
      <Rv p={(t - 0.35) / 0.5}><Hd s={150} c={C.goldHi} style={light}>1517</Hd></Rv>
      <Rv p={on('gild', 0.6)}><Hd s={68} style={light}>విమానానికి బంగారు పూత</Hd></Rv>
      <Rv p={on('more', 0.6)} style={{ marginTop: 26 }}><Hd s={84} c={C.goldHi} style={light}>మరో 30,000 వరహాలు</Hd></Rv>
      <div style={{ marginTop: 26 }}><Tag k="rec" s={36} p={on('more', 0.5, 0.4)} /></div>
    </Box>
  </>;
};

// ── p44 the gifts put to work ────────────────────────────────────────────────────────────────────────────────────────
/** Coins that run along a path, `n` of them; `g` 0..1 how far the front has come. */
const Run: React.FC<{ pts: [number, number][]; n: number; g: number; t: number; s: number; spread?: number }> = ({ pts, n, g, t, s, spread = 0 }) => {
  const at = (u: number): [number, number] => { const [a, b, c, e] = pts, v = 1 - u; return [0, 1].map((k) => v * v * v * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c[k] + u * u * u * e[k]) as [number, number]; };
  return <>{Array.from({ length: n }, (_, i) => { const u = (i / n + t * 0.22) % 1; if (u > g) return null; const [x, y] = at(u); return <div key={i} style={{ position: 'absolute', left: x - s / 2 + spread * Math.sin(i * 2.4), top: y - s / 2, opacity: clamp(u * 12) * clamp((1 - u) * 12) }}><PlainCoin d={s} /></div>; })}</>;
};
const THIN: [number, number][] = [[1006, 396], [950, 500], [1070, 590], [1004, 740]], WIDE: [number, number][] = [[1398, 396], [1400, 520], [1590, 590], [1560, 800]];
const path = (p: [number, number][]) => `M${p[0]} C${p[1]} ${p[2]} ${p[3]}`;
const report: Scene = (sp) => {
  const { t, d, T, on } = sp;
  const bk = on('sfx_paper', 0.8), few = on('few', 1.1), heap = React.useMemo(() => { const r = seeded(8); return Array.from({ length: 34 }, (_, i) => { const row = i < 15 ? 0 : i < 26 ? 1 : 2; const n = [15, 11, 8][row], j = i - [0, 15, 26][row]; return { x: (j - (n - 1) / 2) * 23 + (r() - 0.5) * 9, y: -row * 25 + (r() - 0.5) * 8, a: r() * 60, o: r() }; }); }, []);
  const wait = 0.45 + 0.35 * Math.sin(T * 2.2), s = since(sp, 'sfx_paper'), pg = easeOut(clamp((s - 0.7) / 0.9)), read = clamp((s - 1.5) / 3.1), fw = on('few', 0.6);
  const hollows = React.useMemo(() => { const r = seeded(44); return Array.from({ length: 34 }, (_, i) => { const u = 0.08 + (i / 34) * 0.86, v = 1 - u, at = (k: number) => v * v * v * WIDE[0][k] + 3 * v * v * u * WIDE[1][k] + 3 * v * u * u * WIDE[2][k] + u * u * u * WIDE[3][k]; return { x: at(0) + ((i % 3) - 1) * 38 + (r() - 0.5) * 16, y: at(1) + (r() - 0.5) * 14, u }; }); }, []);
  const clods = React.useMemo(() => { const r = seeded(71); return Array.from({ length: 330 }, () => { const a = r() * 6.2832, q = Math.sqrt(r()); return { x: 1290 + Math.cos(a) * q * 500, y: Math.max(425 + r() * 60, 560 + 25 + Math.sin(a) * q * 330), r: 2 + r() * 6, d: r() > 0.45 }; }); }, []);
  const rowW = React.useMemo(() => { const r = seeded(19); return Array.from({ length: 13 }, (_, i) => (i % 5 === 4 ? 0.5 : 0.82) + 0.16 * r()); }, []);
  /** a channel dug in earth: banks, bed, the shadow of the near bank */
  const dug = (p: string, w: number) => <><path d={p} fill="none" stroke="rgba(0,0,0,0.4)" strokeWidth={w + 58} strokeLinecap="round" transform="translate(6 12)" /><path d={p} fill="none" stroke="#7d5430" strokeWidth={w + 46} strokeLinecap="round" /><path d={p} fill="none" stroke="#a87846" strokeWidth={w + 30} strokeLinecap="round" transform="translate(-3 -4)" /><path d={p} fill="none" stroke="#3a2413" strokeWidth={w + 6} strokeLinecap="round" /><path d={p} fill="none" stroke="#5a3a20" strokeWidth={w - 12} strokeLinecap="round" transform="translate(4 6)" /><path d={p} fill="none" stroke="#694729" strokeWidth={w - 12} strokeLinecap="butt" strokeDasharray="3 17 9 26 2 11" opacity={0.6} transform="translate(4 6)" /><path d={p} fill="none" stroke="#c0905a" strokeWidth={w + 38} strokeDasharray="5 23 11 37 3 14" opacity={0.28} /><path d={p} fill="none" stroke="#5a3a20" strokeWidth={w - 16} strokeLinecap="butt" transform="translate(4 6)" opacity={0.82} /></>;
  return <>
    <Ground t={T} tone="teak" lx={0.62} ly={0.3} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.02 * (t / d)})`, transformOrigin: '60% 40%' }}>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs><linearGradient id="s6brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe2a0" /><stop offset="0.4" stopColor="#d09a3e" /><stop offset="1" stopColor="#6e4615" /></linearGradient></defs>
        <linearGradient id="s6end" gradientUnits="userSpaceOnUse" x1="0" y1="330" x2="0" y2="800"><stop offset="0" stopColor="#fff" /><stop offset="0.72" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient><linearGradient id="s6end2" gradientUnits="userSpaceOnUse" x1="0" y1="330" x2="0" y2="735"><stop offset="0" stopColor="#fff" /><stop offset="0.84" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient>
        <mask id="s6mw" maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}><rect y={404} width={W} height={H} fill="url(#s6end)" /></mask><mask id="s6mt" maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}><rect y={404} width={W} height={H} fill="url(#s6end2)" /></mask>
        <radialGradient id="s6land" gradientUnits="userSpaceOnUse" cx="1290" cy="560" r="620" gradientTransform="translate(0 190) scale(1 0.66)"><stop offset="0" stopColor="#a8784a" /><stop offset="0.55" stopColor="#85592f" /><stop offset="0.8" stopColor="#5a3a1e" stopOpacity="0.75" /><stop offset="1" stopColor="#3a2412" stopOpacity="0" /></radialGradient>
        <g opacity={clamp(t / 0.5)}><rect x={620} y={404} width={1300} height={620} fill="url(#s6land)" mask="url(#s6top)" />{clods.map((c, i) => <ellipse key={i} cx={c.x} cy={c.y} rx={c.r} ry={c.r * 0.5} fill={c.d ? 'rgba(40,22,8,0.34)' : 'rgba(236,196,140,0.26)'} />)}</g>
        <mask id="s6top" maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}><linearGradient id="s6topg" x1="0" y1="0" x2="0" y2="1"><stop offset="0.36" stopColor="#000" /><stop offset="0.42" stopColor="#fff" /></linearGradient><rect width={W} height={H} fill="url(#s6topg)" /></mask>
        <g mask="url(#s6mt)" opacity={clamp(bk * 1.4)}>{dug(path(THIN), 46)}</g>
        <g mask="url(#s6mw)" opacity={clamp(bk * 1.4)}>{dug(path(WIDE), 138)}
          {hollows.map((h, i) => { const l = clamp(1 - Math.abs(((T * 0.35) % 1.5) - 0.2 - h.u) / 0.16); return <g key={i} transform={`translate(${h.x + 4} ${h.y + 6})`}><ellipse rx={17} ry={11} fill="rgba(22,12,5,0.62)" /><path d="M-16 3 A17 11 0 0 0 16 3" fill="none" stroke={`rgba(255,214,130,${0.22 + 0.68 * l})`} strokeWidth={2.4} /></g>; })}</g>
      </svg>
      {heap.map((c, i) => { const q = clamp((t - 0.25 - i * 0.045) / 0.5); return q > 0 && <div key={i} style={{ position: 'absolute', left: 1200 + c.x - 27, top: 322 + c.y - 27 - 300 * (1 - q) * (1 - q), transform: `rotate(${c.a}deg)`, opacity: clamp(q * 3) }}><PlainCoin d={54} /></div>; })}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}><ellipse cx={1200} cy={428} rx={170} ry={16} fill="rgba(0,0,0,0.45)" /><path d="M1034 372 L986 358 Q972 380 982 408 L1026 412 L1064 414 Z" fill="url(#s6brass)" stroke="#3a2208" strokeWidth={4} /><path d="M1348 376 L1428 352 Q1470 372 1466 410 L1336 416 Z" fill="url(#s6brass)" stroke="#3a2208" strokeWidth={4} /><path d="M960 338 Q1200 366 1440 338 Q1400 424 1290 430 H1110 Q1000 424 960 338 Z" fill="url(#s6brass)" stroke="#3a2208" strokeWidth={4} /><path d="M966 344 Q1200 372 1434 344" fill="none" stroke="#fff0c4" strokeWidth={4} opacity={0.7} /></svg>
      <Run pts={THIN} n={11} g={few} t={t} s={34} />
    </div>
    <Box x={960} y={136} w={480} style={{ textAlign: 'center' }}><Rv p={on('sfx_paper', 0.6, 0.3)}><Hd s={54} style={light}>భక్తులు ఇచ్చిన ధనం</Hd></Rv></Box>
    <Box x={90} y={330} style={{ opacity: 1 - on('sfx_paper', 0.35) }}><Rv p={(t - 0.3) / 0.6}><Hd s={92} style={light}>“భక్తులు ఇచ్చిన ధనం<br /><span style={{ color: C.goldHi }}>సంగతి ఏమిటి?”</span></Hd></Rv></Box>
    {pg > 0 && <div style={{ position: 'absolute', left: lerp(210, 540, pg), top: 268, width: 330, height: 482, transform: `rotate(${lerp(-2, 1.4, pg)}deg)`, background: `linear-gradient(160deg, ${C.paper}, ${C.paper2})`, borderRadius: 5, boxShadow: '0 22px 44px rgba(0,0,0,0.55)', padding: '40px 34px', boxSizing: 'border-box' }}>
      <div style={{ height: 13, width: '52%', margin: '0 auto 28px', borderRadius: 6, background: C.maroon, opacity: 0.8 }} />
      {rowW.map((w, i) => { const l = clamp(1 - Math.abs(read * 15 - 1.5 - i) / 1.1) * (1 - fw), hit = i === 6 || i === 7 ? fw : 0; return <div key={i} style={{ position: 'relative', height: 11, width: `${w * 100}%`, marginBottom: i % 5 === 4 ? 30 : 15.5 }}><div style={{ position: 'absolute', left: -10, right: -10, top: -7, bottom: -7, borderRadius: 5, background: `rgba(255,196,62,${0.75 * Math.max(l, hit)})` }} /><div style={{ position: 'absolute', inset: 0, borderRadius: 5, background: `rgba(42,26,14,${0.42 + 0.4 * Math.max(l, hit)})` }} /></div>; })}</div>}
    <Box x={140} y={250} style={{ opacity: clamp(bk * 2), transform: `translateX(${(1 - easeOut(bk)) * -140}px) rotate(${-2 + 0.25 * t}deg)` }}><Volume b={{ year: '1930', lang: 'శాసనాల', kind: 'నివేదిక' }} w={400} c="#5d3a24" /></Box>
    <Box x={676} y={764} w={650}><Rv p={on('few', 0.6)}><div style={{ textAlign: 'center', background: 'rgba(24,14,8,0.86)', border: '2px solid rgba(231,178,74,0.6)', borderRadius: 18, padding: '24px 26px 10px' }}><Bd s={45} w={900} c={C.cream}>“కొద్ది సందర్భాల్లో మాత్రమే<br /><span style={{ color: C.goldHi, opacity: 0.35 + 0.65 * on('lent', 0.5) }}>వడ్డీకి ఇచ్చారు”</span></Bd></div></Rv></Box>
    <Box x={1460} y={772} w={200} style={{ textAlign: 'center', opacity: bk }}><div style={{ fontFamily: FONT.head, fontSize: 150, lineHeight: 1.1, color: C.goldHi, opacity: 0.55 + 0.45 * wait }}>?</div></Box>
    <Box x={215} b={150}><Tag k="rec" s={36} p={on('sfx_paper', 0.5, 0.5)} /></Box>
  </>;
};
const canal: Scene = (sp) => {
  const { t } = sp, a = since(sp, 'fresh'), b = since(sp, 'old'), c = since(sp, 'crop'), i = c >= 0 ? 3 : b >= 0 ? 2 : a >= 0 ? 1 : 0;
  let cam: Cam3, dig = 1, flow = 0, grow = 0;
  if (i === 0) { cam = camPath([{ t: -1, pos: [-1, 2.3, -1.4], look: [14, 1.2, -22], fov: 44 }, { t: 4, pos: [3.4, 1.7, -3.2], look: [15.5, 1.5, -22], fov: 40 }], t); dig = 0; }
  else if (i === 1) { flow = 0.2 + 0.085 * a; const q = CANAL.front(flow); cam = { pos: [q[0] + 5.6, 2.5, canalZ(q[0] + 5.6) - 2.2], look: [q[0] - 1.6, -0.35, canalZ(q[0] - 1.6)], fov: 42 }; }
  else if (i === 2) { flow = 0.31 + 0.075 * b; const q = CANAL.front(0.4); cam = camPath([{ t: -0.8, pos: [q[0] + 6.2, 4.0, canalZ(q[0] + 6.2) + 5.8], look: [q[0] - 1, -0.2, canalZ(q[0] - 1)], fov: 40 }, { t: 2.8, pos: [q[0] + 7.6, 3.0, canalZ(q[0] + 7.6) + 5.0], look: [q[0] + 1, -0.2, canalZ(q[0] + 1)], fov: 40 }], b); }
  else { flow = 1; grow = 0.12 + 0.88 * clamp01(c / 2.7); cam = camPath([{ t: -1, ...CANAL.cams.high }, { t: 4.2, ...CANAL.cams.highEnd }], c); }
  const cap = ['ఆలయ గ్రామాల్లో పెట్టుబడి', 'కొత్త కాలువలు', 'పాతవి బాగు చేయించారు', 'స్వామికి నైవేద్యాలు'][i], p = [sp.on('village', 0.5), a / 0.35, b / 0.35, sp.on('food', 0.5)][i];
  return <>
    <Stage3D shadows {...CANAL_STAGE} q={0.6} cam={handheld(cam, t, 0.35)}><CanalFields t={t + 4} dig={dig} flow={flow} grow={grow} /></Stage3D>
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 360, background: 'linear-gradient(0deg, rgba(14,9,4,0.78), rgba(14,9,4,0))' }} />
    <Box x={90} y={810}><Rv key={i} p={clamp(p)} dy={22}><Bd s={82} w={900} c={C.cream} style={light}>{cap}</Bd></Rv></Box>
    <Box r={90} y={850}><Tag k="rec" s={36} p={clamp((t - 0.6) / 0.5)} /></Box>
  </>;
};
/** The historian's worked example as a field of 100 squares: the money goes into all, the extra crop fills twelve. */
const EXTRA = [12, 17, 24, 35, 38, 41, 53, 56, 62, 69, 74, 87];
const sum: Scene = ({ t, d, T, on }) => {
  const cap = on('cap', 1.2), y = on('yield', 1.3), pc = on('sfx_tick', 0.7), S = 72;
  const line = (p: number, n: React.ReactNode, w: string, c: string, s = 104) => <Rv p={p} dy={26}><div style={{ marginBottom: 20 }}><div style={{ display: 'flex', alignItems: 'baseline', gap: 22, fontFamily: FONT.head, color: c, fontSize: s, lineHeight: 1.16 }}>{n}</div><Ui s={50} w={700} c={C.cream}>{w}</Ui></div></Rv>;
  return <>
    <Ground t={T} tone="hill" lx={0.3} ly={0.4} />
    <div style={{ position: 'absolute', left: 170, top: 176, width: 10 * S + 40, height: 10 * S + 40, opacity: clamp(t / 0.4), transform: `perspective(2200px) rotateX(${20 - 6 * smooth(t / d)}deg) rotateZ(${-3 + 3 * smooth(t / d)}deg) scale(${0.97 + 0.03 * t / d})`, transformOrigin: '50% 60%', background: '#7a5430', borderRadius: 16, boxShadow: '0 40px 70px rgba(0,0,0,0.55), inset 0 0 0 6px #4e3318' }}>
      {Array.from({ length: 100 }, (_, i) => { const cx = i % 10, cy = Math.floor(i / 10), o = clamp((t - 0.2 - (cx + cy) * 0.06) / 0.4), q = clamp(cap * 26 - (cx + cy) - (i * 7 % 10) * 0.5), k = EXTRA.indexOf(i), g = k < 0 ? 0 : clamp(y * 14 - k), gl = k < 0 ? 0 : pc;
        return <div key={i} style={{ position: 'absolute', left: 20 + cx * S + 3, top: 20 + cy * S + 3, width: S - 6, height: S - 6, borderRadius: 7, filter: `brightness(${1 + 0.55 * clamp(1 - Math.abs(t * 7 - 6 - cx - cy) / 3) * (1 - q)})`, opacity: o * (k < 0 ? 1 - 0.45 * pc : 1), background: g > 0 ? `rgb(${lerp(92, 58, g)},${lerp(60, 104, g)},${lerp(32, 40, g)})` : 'repeating-linear-gradient(0deg,#5c3c20 0px,#6a4727 9px,#4c3019 14px)', boxShadow: gl > 0 ? `0 0 ${22 * gl}px ${5 * gl}px rgba(255,214,110,0.75), inset 0 0 0 3px #ffd66e` : 'inset 0 3px 5px rgba(0,0,0,0.4)' }}>
          {q > 0 && <div style={{ position: 'absolute', left: 15, top: 15 - 90 * (1 - q) * (1 - q), opacity: clamp(q * 3) * (1 - 0.7 * g) }}><PlainCoin d={36} /></div>}
          {g > 0 && <svg width={66} height={96} viewBox="0 0 66 96" style={{ position: 'absolute', left: 0, top: -34, transform: `scale(${easeOut(g)}) rotate(${2.5 * Math.sin(T * 2 + k)}deg)`, transformOrigin: '50% 100%' }}>{[-22, -11, 0, 11, 22].map((a) => <g key={a} transform={`rotate(${a} 33 94)`}><path d="M33 94 V22" stroke="#9cc63e" strokeWidth={5} strokeLinecap="round" /><path d="M33 34 Q24 20 33 4 Q42 20 33 34 Z" fill="#ffd24e" stroke="#b97f14" strokeWidth={2} /></g>)}</svg>}
        </div>; })}
    </div>
    <Box x={1060} y={150} w={800}>
      <Rv p={t / 0.6}><div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 34 }}><Chip s={39} style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>చరిత్రకారుడి ఉదాహరణ</Chip><Tag k="rec" s={36} p={on('eg', 0.5)} /></div></Rv>
      {line(on('cap', 0.5), <>1,500 <span style={{ fontSize: 72 }}>పణాలు</span></>, 'పెట్టుబడి', C.goldHi)}
      {line(on('yield', 0.5), <>180 <span style={{ fontSize: 72 }}>పణాలు</span></>, 'అదనపు దిగుబడి', '#bfe070')}
      {line(on('sfx_tick', 0.5), <>12 <span style={{ fontSize: 100 }}>శాతం</span></>, '', C.goldHi, 190)}
    </Box>
  </>;
};

// ── p45 the comparison ───────────────────────────────────────────────────────────────────────────────────────────────
const StoryHalf: React.FC<{ t: number; T: number; p: number; hl: number }> = ({ t, T, p, hl }) => <>
  <Ground t={T} tone="teak" lx={0.25} ly={0.45} />
  <LoanPaper w={760} x={110} y={240} p={p} hl={hl > 0 ? 'who' : undefined} rot={-0.8 + 0.06 * t} />
</>;
const StoryLine: React.FC<{ p: number }> = ({ p }) => <Box x={90} y={118}><Chip p={p} s={46}><span style={{ color: C.goldHi }}>కథలో:</span> అప్పు తీసుకున్నవారు</Chip></Box>;
const inStory: Scene = ({ t, T, on }) => <><StoryHalf t={t} T={T} p={t / 0.5} hl={on('who')} /><StoryLine p={on('who', 0.4)} /></>;
/** the middle of the painted canal, far to near, in a 1280 x 714 copy of painting 15 */
const BED = [[1050, 330], [900, 368], [760, 405], [570, 468], [420, 527], [270, 600], [40, 690]];
const inStone: Scene = ({ t, d, T, on }) => {
  const k = smooth(t / 3.7), at: V3 = [lerp(0.4, 0.5, k), lerp(0.66, 0.386, k), 1.3 + 0.006 * t], m: Move = { from: at, to: at, u: 0 }, w = smooth(t / 1.3), off = 2.5;
  const gl = React.useMemo(() => { const r = seeded(15); return Array.from({ length: 44 }, () => [r(), r() - 0.5, r() * 6, r()]); }, []);
  return <>
    {w < 1 && <StoryHalf t={t + off} T={T} p={1} hl={1} />}
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', clipPath: `inset(0 0 0 ${(1 - w) * 100}%)` }}>
      <Art id="15_canal_fields" {...m} vig={0.25} />
      <OnArt {...m}><svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>{gl.map(([a, b, p, k], i) => { const u = (a + T * 0.03) % 1, j = Math.min(5, Math.floor(u * 6)), v = u * 6 - j, x = 1.5 * lerp(BED[j][0], BED[j + 1][0], v), y = 1.5 * lerp(BED[j][1], BED[j + 1][1], v), s = lerp(0.15, 1, u * u); return <ellipse key={i} cx={x} cy={y + b * 34 * s} rx={26 * s * (0.5 + k)} ry={2.6 * s} transform={`rotate(-20 ${x} ${y})`} fill="#fff" opacity={0.75 * clamp(Math.sin(T * 2.4 + p))} />; })}</svg></OnArt>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 480, background: 'linear-gradient(180deg, rgba(255,250,236,0.75), rgba(255,250,236,0))' }} />
    </div>
    <StoryLine p={1} />
    <Box x={820} y={118}><Chip p={clamp((t - 0.9) / 0.5)} s={46}><span style={{ color: C.goldHi }}>రాతి శాసనాల్లో:</span> పెట్టుబడి పెట్టిన ఆలయం</Chip></Box>
    <Box x={0} y={222} w={W} style={{ textAlign: 'center' }}><Rv p={on('water', 0.8)}><Bd s={76} w={900} c={C.hillDeep} style={{ textShadow: '0 0 26px rgba(255,250,236,0.95), 0 0 8px rgba(255,250,236,0.9)' }}>“ఊళ్లకు నీళ్లు ఇచ్చింది.”</Bd></Rv></Box>
    <Box r={90} b={140}><Chip p={on('ours', 0.6)} s={42}>ఈ పోలిక మాది</Chip></Box>
  </>;
};

/** The join beside the silver Lord: down to one plain dark colour, then up from it, so that no wall and no letters show through Him. */
const DARK6 = '#120b06';
const dip = (S: Scene, i: number, o: number): Scene => (sp) => {
  const a = i > 0 ? 1 - smooth(sp.t / i) : 0, b = o > 0 ? smooth((sp.t - sp.d + o + 0.04) / o) : 0;
  return <><S {...sp} />{a > 0 && <div style={{ position: 'absolute', inset: 0, background: DARK6, opacity: a }} />}{b > 0 && <div style={{ position: 'absolute', inset: 0, background: DARK6, opacity: b }} />}</>;
};
const TI1 = 'తిరుమల తిరుపతి దేవస్థానం శాసనాలు, సంపుటి 1, 1931', RI30 = 'దేవస్థానం శాసనాల నివేదిక, 1930';
export const SCENES: Record<string, Scene> = { stones, firstDonor: dip(firstDonor, 0, 0.35), samavai: dip(samavai, 0.4, 0.35), year966: dip(year966, 0.35, 0), jewels, land, visits, goldShower, gilding, report, canal, sum, inStory, inStone };
export const META: Record<string, SceneMeta> = {
  stones: { recon: true },
  firstDonor: { recon: true, src: TI1 },
  samavai: { recon: true, src: TI1, nofade: true },
  year966: { src: 'హిస్టరీ ఆఫ్ తిరుపతి, సంపుటి 1, 1953 · 966: చరిత్రకారుల లెక్క', nofade: true },
  jewels: { src: TI1 },
  land: { recon: true, src: TI1 },
  visits: { recon: true, src: RI30 },
  goldShower: { recon: true, src: RI30 },
  gilding: { recon: true, src: RI30 },
  report: { src: RI30 },
  canal: { recon: true, src: RI30 },
  sum: { src: 'హిస్టరీ ఆఫ్ తిరుపతి, సంపుటి 2 · దేవస్థానం, 1954' },
  inStory: { story: true },
  inStone: { recon: true, src: RI30, nofade: true },
};
