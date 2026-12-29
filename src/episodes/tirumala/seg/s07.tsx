import React from 'react';
import type { Scene, SceneMeta } from '../shell';
import { since } from '../shell';
import { Art, Bd, Box, C, Chip, Chk, Counter, FONT, Ground, H, Hd, Mark, OldSheet, Paper, PlainCoin, Quote, Rv, Stamp, Tag, Ui, Volume, W, YearRibbon, backOut, clamp, easeOut, lerp, light, seeded, shadow, smooth } from '../kit';
import { Dust, Stage3D, camPath, clamp01, handheld, mix, ss, type Cam as Cam3, type CamKey } from '../three/base';
import { DESK_STAGE, DeskTop, HALL_STAGE, PILLARED_HALL, PillaredHall } from '../three/sets';
import { Diya, Gong, JewelBundle, Ledger, MoneyBag, OldHundi, ringDown } from '../three/props';

// Segment 07, paragraphs 46..51: the hundi's own history. 1821, the 1803 report and its two seals, the vessel and gongs of 1881,
// the jewels of 1953, the forecast of 1831, and who ran the temple.
type V3 = [number, number, number];
type P2 = [number, number];
const HALL = PILLARED_HALL;
/** Solid masonry behind the end wall of the hall: without it the bright sky shows through the open joints as white lines. */
const WallBack = () => <mesh position={[0, 1.8, -8.3]}><planeGeometry args={[12, 6]} /><meshBasicMaterial color="#0b0705" /></mesh>;
const DEG = Math.PI / 180;

/** Where a point of the 3D shot lands on the 1920 x 1080 frame, so that 2D labels can follow it. */
const project = (cam: Cam3, p: V3): P2 => {
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
  const f = unit(sub(cam.look as V3, cam.pos as V3)), r = unit([-f[2], 0, f[0]]);
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = sub(p, cam.pos as V3), z = Math.max(0.01, dot(d, f)), k = H / 2 / Math.tan(((cam.fov ?? 40) * DEG) / 2) / z;
  return [W / 2 + dot(d, r) * k, H / 2 - dot(d, u) * k];
};

/** Where a point of a painting (fractions) lands on the frame under the camera [fx, fy, zoom]: the same sums as Art. */
const artAt = (c: V3, p: P2): P2 => {
  const z = Math.max(1, c[2]);
  return [clamp(W / 2 - c[0] * W * z, W - W * z, 0) + p[0] * W * z, clamp(H / 2 - c[1] * H * z, H - H * z, 0) + p[1] * H * z];
};
const camMix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/** A label tied by a thread to a place in the picture. */
const Pin: React.FC<{ p: number; at: P2; to: P2; s?: number; c?: string; o?: number; children: React.ReactNode }> = ({ p, at, to, s = 46, c = C.cream, o = 1, children }) => {
  if (p <= 0 || o <= 0) return null;
  const e = easeOut(clamp(p * 1.4));
  const x = lerp(at[0], to[0], e), y = lerp(at[1], to[1], e);
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o }}>
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
        <line x1={at[0]} y1={at[1]} x2={x} y2={y} stroke="rgba(20,10,4,0.7)" strokeWidth={8} strokeLinecap="round" />
        <line x1={at[0]} y1={at[1]} x2={x} y2={y} stroke={C.goldHi} strokeWidth={3.5} strokeLinecap="round" />
        <circle cx={at[0]} cy={at[1]} r={9 * backOut(clamp(p * 2))} fill={C.goldHi} stroke="rgba(20,10,4,0.8)" strokeWidth={4} />
      </svg>
      <div style={{ position: 'absolute', left: to[0], top: to[1], transform: 'translate(0, -50%)', whiteSpace: 'nowrap' }}><Chip p={clamp(p * 1.7 - 0.7)} s={s} c={c}>{children}</Chip></div>
    </div>
  );
};

/** Motes of dust in a light, over a painting: slow, sparse. */
const Motes: React.FC<{ T: number; n?: number; seed?: number; x0?: number; x1?: number; o?: number }> = ({ T, n = 34, seed = 5, x0 = 0, x1 = W, o = 1 }) => {
  const m = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, () => [r(), r(), r(), r(), r()]); }, [n, seed]);
  return <>{m.map((q, i) => {
    const y = ((q[1] - T * (0.008 + q[2] * 0.014)) % 1 + 1) % 1, s = 3 + q[2] * 5;
    return <div key={i} style={{ position: 'absolute', left: lerp(x0, x1, q[0]) + 26 * Math.sin(T * 0.35 + q[3] * 6.3), top: y * H, width: s, height: s, borderRadius: '50%', background: 'rgba(255,232,178,0.9)', filter: 'blur(0.8px)', opacity: o * (0.18 + 0.5 * q[4]) * (0.6 + 0.4 * Math.sin(T * 1.1 + q[3] * 6.3)) }} />;
  })}</>;
};

// ── p46-A: a dark shape, a question ──────────────────────────────────────────────────────────────────────────────────
const begin: Scene = ({ t, on }) => {
  const cam = handheld(camPath([{ t: -1.2, pos: [1.7, 1.5, 3.5], look: [-0.75, 1.02, 0], fov: 40 }, { t: 6, pos: [0.1, 1.25, 2.9], look: [-0.62, 1.0, 0], fov: 38 }], t), t, 0.4);
  return <>
    <Stage3D shadows {...HALL_STAGE} q={0.6} cam={cam} exposure={1.0}>
      <WallBack /><PillaredHall t={t} hook={false} seat={false} lamps={0.1} day={0} rim={1} haze={0.75} shadow="none" />
      <OldHundi hook={HALL.hook[1]} position={HALL.hundi} sway={0.6 * Math.sin(t * 1.1)} glint={clamp01((t - 1.2) / 3)} />
    </Stage3D>
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(10,6,3,0.72) 0%, rgba(10,6,3,0.42) 38%, rgba(10,6,3,0) 62%)' }} />
    <Box x={110} y={360} w={900}>
      <Rv p={clamp((t - 0.35) / 0.6)}><Hd s={150} c={C.goldHi} style={light}>హుండీ</Hd></Rv>
      <Rv p={on('when', 0.5)} hold><Hd s={84} style={light}>ఎప్పుడు మొదలైంది?</Hd></Rv>
      <div style={{ marginTop: 40, display: 'flex', alignItems: 'center', gap: 30 }}>
        <Chip p={on('none', 0.45)} s={56} style={{ whiteSpace: 'nowrap' }}>“ఎవరూ తేల్చలేదు.”</Chip>
        <Tag k="unk" p={on('none', 0.4, 0.35)} s={40} />
      </div>
    </Box>
  </>;
};

// ── p46-B: a website's date, and what that day really was ────────────────────────────────────────────────────────────
const website: Scene = ({ t, T, on }) => {
  const flip = smooth(on('flip', 0.85)), back = flip > 0.5, ang = back ? (1 - flip) * -180 : flip * 180;
  const stamp = on('sfx_stamp', 0.3), hit = Math.sin(clamp(stamp) * Math.PI) * 7;
  const face: React.CSSProperties = { position: 'absolute', inset: 0, borderRadius: 18, overflow: 'hidden', boxShadow: '0 34px 80px rgba(0,0,0,0.6)' };
  const row = [['58%', 0], ['82%', 1], ['70%', 2]] as const;
  const words = clamp((t - 1.15) / 0.35); // the card comes in blank, its words when the narrator turns to it
  return <>
    <Ground t={T} tone="desk" lx={0.6} ly={0.35} />
    <YearRibbon at={1821} from={2026} appear={t / 0.5} p={clamp((t - 0.35) / 1.5)} y={136} />
    <div style={{ position: 'absolute', left: 290, top: 300, width: 1340, height: 640, perspective: 2400, transform: `translateY(${hit}px)` }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - easeOut((t - 0.3) / 0.7)) * 120}px) rotateY(${ang}deg) rotate(${0.5 * Math.sin(T * 0.4)}deg) scale(${1 + 0.0035 * t - 0.05 * Math.sin(flip * Math.PI)})`, opacity: clamp((t - 0.3) / 0.35) }}>
        {!back ? (
          <div style={{ ...face, background: '#f4f1ea' }}>
            <div style={{ height: 84, background: '#cfc9bd', display: 'flex', alignItems: 'center', gap: 18, padding: '0 30px' }}>
              {[0, 1, 2].map((i) => <div key={i} style={{ width: 24, height: 24, borderRadius: 12, background: '#a39b8c' }} />)}
              <div style={{ flex: 1, height: 46, borderRadius: 23, background: '#f8f6f1', marginLeft: 20, display: 'flex', alignItems: 'center', padding: '0 24px', gap: 12 }}>
                <div style={{ width: 20, height: 20, border: '4px solid #a39b8c', borderRadius: '50%' }} /><div style={{ width: 330, height: 10, borderRadius: 5, background: '#c9c3b6' }} />
              </div>
            </div>
            <div style={{ padding: '34px 64px', opacity: words }}>
              <Ui s={56} c={C.red} w={800}><Mark p={on('site', 0.8)}>ఒక ప్రైవేటు వెబ్ సైట్ మాట</Mark></Ui>
              <div style={{ position: 'relative', height: 200, marginTop: 6 }}>
                <Rv p={on('sfx_paper', 0.5)} hold><Hd s={142} c={C.ink}>1821 జూలై 25</Hd></Rv>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 26, marginTop: 22 }}>
                <Ui s={50} c={C.inkSoft} w={700}>ఆధారం:</Ui>
                <div style={{ position: 'relative', width: 640, height: 78 }}>
                  <div style={{ position: 'absolute', left: 0, right: 0, bottom: 8, borderBottom: `5px dotted ${C.inkSoft}`, opacity: 0.55 }} />
                  {on('nosrc') <= 0 && <div style={{ position: 'absolute', left: 4, top: 12, width: 5, height: 50, background: C.ink, opacity: Math.sin(T * 7) > 0 ? 0.8 : 0.1 }} />}
                  <Rv p={on('nosrc', 0.45)} dy={10} hold><Bd s={56} w={900} c={C.ink}>చూపలేదు</Bd></Rv>
                </div>
              </div>
              <div style={{ marginTop: 34 }}>{row.map(([w, i]) => <div key={i} style={{ width: w, height: 12, borderRadius: 6, background: '#d9d4c8', marginBottom: 18 }} />)}</div>
            </div>
            <div style={{ position: 'absolute', right: 66, top: 330 }}><Stamp p={stamp} s={104} rot={-8}>సరి కాదు</Stamp></div>
          </div>
        ) : (
          <div style={{ ...face, background: `linear-gradient(170deg, ${C.paper} 0%, ${C.paper2} 100%)`, border: `10px solid ${C.gold}`, boxSizing: 'border-box' }}>
            <div style={{ position: 'absolute', left: 80, top: 78, transform: `rotate(${-3 + 0.5 * Math.sin(T * 0.7)}deg) scale(${0.9 + 0.1 * backOut(on('book', 0.6))})`, transformOrigin: '50% 60%', filter: 'drop-shadow(0 20px 24px rgba(60,30,10,0.35))' }}><Volume b={{ year: '1821', lang: 'నిబంధనల', kind: 'పుస్తకం' }} w={330} c={C.hillDeep} /></div>
            <div style={{ position: 'absolute', left: 500, right: 40, top: 66 }}>
              <Ui s={48} c={C.red} w={800}>1821 జూలై 25</Ui>
              <Hd s={74} c={C.ink} style={{ lineHeight: 1.35 }}>ఆ రోజున ఆమోదం పొందింది</Hd>
              <div style={{ height: 4, background: C.red, margin: '22px 0 26px', width: `${100 * easeOut(on('flip', 0.7, 0.7))}%` }} />
              <Rv p={on('book', 0.55)} hold><Bd s={70} w={900} c={C.ink} style={{ lineHeight: 1.5 }}><Mark p={on('book', 1.0, 0.5)}>ఆలయ నిర్వహణ</Mark><br />నిబంధనల పుస్తకం</Bd></Rv>
            </div>
          </div>
        )}
      </div>
    </div>
  </>;
};

// ── p46-C: the vessel was there before ───────────────────────────────────────────────────────────────────────────────
const hall1803: Scene = (sp) => {
  const { t, d, T, on } = sp;
  const a: V3 = [0.46, 0.5, 1.16], b: V3 = [0.6, 0.6, 1.22], cam = camMix(a, b, smooth(t / d));
  const mouth = artAt(cam, [0.752, 0.71]), rim = artAt(cam, [0.655, 0.74]), g = since(sp, 'gifts') + 0.9;
  return <>
    <Art id="10_old_hundi_hall" from={a} to={b} u={t / d} ease scrim="L" scrimK={0.62} />
    {/* the sun shafts breathe */}
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
      <defs><linearGradient id="s7beam" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffdf9c" stopOpacity="0.5" /><stop offset="1" stopColor="#ffdf9c" stopOpacity="0" /></linearGradient></defs>
      {[0, 1, 2].map((i) => { const p = artAt(cam, [0.97, 0.2 + i * 0.11]), q = artAt(cam, [0.62, 0.62 + i * 0.1]); return <polygon key={i} points={`${p[0]},${p[1]} ${p[0]},${p[1] + 70} ${q[0]},${q[1] + 120} ${q[0]},${q[1]}`} fill="url(#s7beam)" opacity={0.35 + 0.25 * Math.sin(T * 0.6 + i * 1.7)} />; })}
    </svg>
    <Motes T={T} x0={artAt(cam, [0.55, 0])[0]} x1={W} n={30} />
    {/* small offerings, a glimmer each, falling in at the mouth of the cloth */}
    {g > 0 && Array.from({ length: 9 }, (_, i) => { const u = (g - i * 0.42) / 0.8; if (u <= 0 || u >= 1) return null; const x = mouth[0] + 34 * Math.sin(i * 2.4), y = mouth[1] - 40 + 70 * u * u;
      return <div key={i} style={{ position: 'absolute', left: x - 8, top: y - 8, width: 16, height: 16, borderRadius: 8, background: 'radial-gradient(circle, #fff7d2, #f0b43c)', boxShadow: '0 0 22px rgba(255,210,110,0.95)', opacity: Math.sin(u * Math.PI), transform: `scaleX(${0.35 + 0.65 * Math.abs(Math.cos(u * 9 + i))})` }} />; })}
    <YearRibbon at={1803} from={1821} appear={1} p={on('year', 1.3)} y={136} />
    <Box x={110} y={400}><Rv p={Math.min(clamp((t - 0.25) / 0.5), 1 - on('q1', 0.35, -0.35))}><Hd s={82} style={light}>హుండీ అంతకు ముందే ఉంది</Hd><div style={{ marginTop: 26 }}><Chip p={on('year', 0.5, 0.9)} s={52} c={C.goldHi}>1803 నాటి ఇంకో నివేదికలో</Chip></div></Rv></Box>
    <Quote p={on('q1', 0.6)} x={80} y={330} w={985} s={49} text="రంగమండపంలో ఒక కొప్పెర కట్టి ఉంది, యాత్రికులు అందులో కానుకలు వేస్తారు" hl="కానుకలు వేస్తారు" mark={on('gifts', 0.7)} who="1803 నాటి ఇంకో నివేదిక" tag="rec" from="L" rot={-0.4} />
    <Box x={120} y={800}><Chip p={on('book', 0.5)} s={44}>దేవస్థానం చరిత్ర గ్రంథంలో చదివాం</Chip></Box>
    <Pin p={on('vessel', 0.7)} o={1} at={rim} to={[rim[0] + 30, rim[1] - 150]} s={48} c={C.goldHi}>కొప్పెర</Pin>
  </>;
};

// ── p47: the bag, tied and sealed twice; and past it, the closed book ─────────────────────────────────────────────────
const BAG: V3 = [-0.2, 0.002, 0.03], BOOK: V3 = [0.36, 0.002, -0.02], LAMP: V3 = [0.66, 0.002, -0.05];
const BAG_LEN = 11.11;
const DESK_KEYS: CamKey[] = [
  { t: -1.2, pos: [-0.48, 0.46, 0.74], look: [-0.06, 0.1, 0.0], fov: 36 },
  { t: 4.4, pos: [-0.12, 0.33, 0.62], look: [-0.09, 0.115, 0.03], fov: 34 },
  { t: 7.4, pos: [-0.1, 0.27, 0.43], look: [-0.105, 0.135, 0.06], fov: 32 },
  { t: 10.6, pos: [-0.06, 0.225, 0.4], look: [-0.105, 0.115, 0.08], fov: 32 },
  { t: 12.4, pos: [0.05, 0.33, 0.6], look: [0.1, 0.07, 0.02], fov: 36 },
  { t: 15.4, pos: [0.36, 0.36, 0.68], look: [0.4, 0.1, -0.02], fov: 38 },
  { t: 19.5, pos: [0.44, 0.3, 0.6], look: [0.42, 0.095, -0.02], fov: 37 },
];
const deskCam = (k: number) => handheld(camPath(DESK_KEYS, k), k, 0.12);
const Desk47: React.FC<{ k: number; s1: number; s2: number; dusk?: number }> = ({ k, s1, s2 }) => (
  <Stage3D shadows {...DESK_STAGE} q={0.7} cam={deskCam(k)} envRot={k * 2}>
    <DeskTop t={k} things={false} day={0.62} lamp={0.45} lampBody={false} lampAt={[-0.52, 0, -0.2]} beam={0.35} />
    <MoneyBag position={BAG} tie={clamp01((k - 0.9) / 3.6)} seal1={s1} seal2={s2} />
    <Ledger position={BOOK} rotation={[0, -0.12, 0]} />
    <Diya t={k} lit={0} light={0} position={LAMP} rotation={[0, -0.6, 0]} />
    <pointLight position={[-0.42, 0.42, 0.42]} color="#ffcf90" intensity={0.3} distance={1.3} decay={1.8} />
    <pointLight position={[0.62, 0.42, 0.36]} color="#ffd9a4" intensity={0.26 * ss(10.5, 14, k)} distance={1.3} decay={1.8} />
  </Stage3D>
);
const bag: Scene = (sp) => {
  const { t, on } = sp, cam = deskCam(t);
  const s1 = clamp01((since(sp, 'sfx_stamp_2') + 1.0) / 2.1), s2 = clamp01((since(sp, 'sfx_stamp_3') + 1.0) / 2.1);
  const a = project(cam, [BAG[0] + 0.022, 0.169, BAG[2] + 0.04]), b = project(cam, [BAG[0] + 0.018, 0.106, BAG[2] + 0.125]);
  const close = 1 - on('one', 0.4, -0.2);
  return <>
    <Desk47 k={t} s1={s1} s2={s2} />
    <Box x={1080} y={210}><Tag k="rec" p={clamp((t - 0.5) / 0.4)} s={42} /></Box>
    <Box x={1080} y={320} w={780} style={{ opacity: close }}>
      <Rv p={clamp((t - 0.3) / 0.5)}><Ui s={50} c={C.goldHi} w={700} style={{ textShadow: shadow }}>ఆ 1803 నివేదికలోనే</Ui></Rv>
      <Rv p={on('bag', 0.5)} hold><Hd s={96} style={light}>డబ్బు సంచికి</Hd></Rv>
      <Rv p={on('two', 0.5)} hold><Hd s={96} c={C.goldHi} style={light}>రెండు ముద్రలు</Hd></Rv>
    </Box>
    <Pin p={on('sfx_stamp_2', 0.7, -0.1)} at={a} to={[1090, 400]} s={52}>జీయరు గారి <span style={{ color: C.goldHi }}>హనుమంత ముద్ర</span></Pin>
    <Pin p={on('sfx_stamp_3', 0.7, -0.1)} at={b} to={[1090, 640]} s={52}>ప్రభుత్వం వారి <span style={{ color: C.goldHi }}>శ్రీనివాస ముద్ర</span></Pin>
  </>;
};
const onward: Scene = ({ t, on }) => {
  const k = t + BAG_LEN;
  return <>
    <Desk47 k={k} s1={1} s2={1} />
    <Box x={0} y={130} w={W} style={{ textAlign: 'center' }}>
      <Rv p={on('read', 0.55)} hold><Hd s={100} style={light}>లెక్క చదివే సంగతి</Hd></Rv>
      <Rv p={Math.min(on('read', 0.5, 0.9), 1 - on('today', 0.3, -0.2))} hold><Ui s={50} c={C.goldHi} w={700} style={{ textShadow: shadow }}>ఇదే నివేదికలో ఉంది</Ui></Rv>
    </Box>
    <Box x={0} y={270} w={W} style={{ textAlign: 'center' }}><Chip p={on('today', 0.5)} s={62} c={C.goldHi}>ముందు, ఈనాటి లెక్కలు</Chip></Box>
  </>;
};

// ── p48: the hundi of 1881, the set piece ─────────────────────────────────────────────────────────────────────────────
const CUT1 = 6.2, CUT2 = 9.72;
const manualCam = (t: number): Cam3 => handheld(
  t < CUT1 ? camPath([{ t: -1.5, pos: [-1.7, 1.55, 4.7], look: [0, 1.15, 0], fov: 42 }, { t: 3.6, pos: [-0.35, 1.2, 3.1], look: [0.0, 0.95, 0], fov: 41 }, { t: 7.2, pos: [0.85, 1.12, 1.55], look: [0.12, 0.56, 0], fov: 38 }], t)
    : t < CUT2 ? camPath([{ t: 5.6, pos: [0.75, 2.0, 1.75], look: [0.32, 2.75, 0], fov: 42 }, { t: 6.9, pos: [0.78, 1.95, 1.75], look: [0.3, 2.45, 0], fov: 42 }, { t: 9.6, pos: [0.72, 1.5, 1.6], look: [0.3, 0.82, 0.0], fov: 42 }], t)
      : camPath([{ t: 8.9, pos: [-0.7, 1.12, 3.25], look: [-0.16, 0.58, -0.2], fov: 43 }, { t: 13.2, pos: [-0.36, 1.08, 2.95], look: [-0.1, 0.57, -0.2], fov: 43 }, { t: 15.2, pos: [0.32, 1.08, 2.95], look: [0.1, 0.57, -0.2], fov: 43 }, { t: 19.5, pos: [0.0, 1.12, 3.3], look: [0, 0.58, -0.2], fov: 43 }], t), t, 0.3);
/** The name a gong is said to speak: rings of light and the word in the middle of them. */
const Sound: React.FC<{ s: number; at: P2; children: string }> = ({ s, at, children }) => {
  if (s <= 0) return null;
  const e = easeOut(clamp(s / 0.7));
  return <>
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
      {[0, 1, 2, 3].map((i) => { const u = (s - i * 0.42) / 2.4; return u > 0 && u < 1 ? <circle key={i} cx={at[0]} cy={at[1]} r={110 + 360 * easeOut(u)} fill="none" stroke="#ffcf70" strokeWidth={lerp(12, 1.5, u)} opacity={(1 - u) * 0.8} /> : null; })}
    </svg>
    <div style={{ position: 'absolute', left: at[0] - 400 + (at[0] < W / 2 ? 34 : 0), top: at[1] - 312, width: 800, textAlign: 'center', fontFamily: FONT.head, fontSize: 128, lineHeight: 1.3, color: C.goldHi, opacity: clamp(s / 0.35), transform: `translateY(${(1 - e) * 60}px) scale(${0.72 + 0.28 * e})`, textShadow: `0 3px 6px rgba(15,7,2,0.95), 0 0 26px rgba(15,7,2,0.95), 0 0 60px rgba(15,7,2,0.8), ${shadow}, 0 0 90px rgba(255,190,80,${0.35 + 0.5 * Math.exp(-s)})` }}>{children}</div>
  </>;
};
const manual: Scene = (sp) => {
  const { t, on } = sp, cam = manualCam(t), g1 = since(sp, 'sfx_gong'), g2 = since(sp, 'sfx_gong_2');
  const L = HALL.gongLeft, R = HALL.gongRight, pl = project(cam, [L[0], 0.72, L[2]]), pr = project(cam, [R[0], 0.72, R[2]]);
  const s1 = t < CUT1, s2 = t >= CUT1 && t < CUT2, s3 = t >= CUT2;
  return <>
    <Stage3D shadows {...HALL_STAGE} q={0.65} cam={cam} exposure={1.3} envRot={-15 + t * 4}>
      <WallBack /><PillaredHall t={t} hook={false} seat={false} lamps={0.85} day={0.75} haze={0.5} mirror={false} />
      <OldHundi hook={HALL.hook[1]} position={HALL.hundi} sway={0.5 * Math.sin(t * 1.3) + ringDown(t - 6, 0.8)} glint={clamp01((t - 4.4) / 1.8)} />
      <Gong position={L} rotation={[0, 0.3, 0]} swing={clamp01((g1 + 1.25) / 5)} /><Gong position={R} rotation={[0, -0.3, 0]} swing={clamp01((g2 + 1.25) / 5)} />
      <pointLight position={[1.1, 1.9, 1.9]} color="#ffd6a0" intensity={2.4} distance={6} decay={1.7} />
      <pointLight position={[-1.3, 1.5, 1.3]} color="#ffc584" intensity={1.3 * (s3 ? 1 : 0.4)} distance={4} decay={1.7} />
    </Stage3D>
    {s1 && <YearRibbon at={1881} from={1803} appear={Math.min(t / 0.5, (4.1 - t) / 0.4)} p={clamp((t - 0.35) / 1.4)} y={136} />}
    {s1 && <Pin p={on('brass', 0.6)} at={project(cam, [-0.33, 0.36, 0.2])} to={[110, 850]} s={60} c={C.goldHi}>ఇత్తడి పాత్ర</Pin>}
    {s2 && <Pin p={on('roof', 0.6)} at={project(cam, [mix(0.02, 0.23, ss(7.0, 8.6, t)), mix(2.9, 1.44, ss(7.0, 8.6, t)), 0.04])} to={[1080, 176]} s={48}>పైకప్పు నుంచి వేలాడే సంచి</Pin>}
    {s2 && <Pin p={on('open', 0.6, 0.45)} at={project(cam, [0.17, 0.68, 0.14])} to={[1080, 278]} s={48} c={C.goldHi}>అడుగు తెరిచి ఉంది</Pin>}
    <Box x={90} y={130}><Tag k="rec" p={clamp((t - 4.15) / 0.4)} s={38} /></Box>
    {s3 && <Box x={0} y={864} w={W} style={{ textAlign: 'center' }}><Chip p={Math.min(on('pair', 0.5), 1 - on('sfx_gong', 0.3, -0.35))} s={52} c={C.goldHi}>పక్కనే రెండు గంటలు</Chip></Box>}
    {s3 && <Sound s={g1} at={pl}>గోవింద</Sound>}
    {s3 && <Sound s={g2} at={pr}>నారాయణ</Sound>}
    {s3 && <Box x={0} y={870} w={W} style={{ textAlign: 'center' }}><Chip p={on('told', 0.45)} s={48}>అని పలుకుతుందని చెప్పేవారట</Chip></Box>}
  </>;
};

// ── p49-A: the jewels, quiet ──────────────────────────────────────────────────────────────────────────────────────────
const FLAMES: P2[] = [[0.103, 0.35], [0.186, 0.4], [0.304, 0.335], [0.331, 0.33], [0.068, 0.65], [0.454, 0.395], [0.535, 0.28]];
const jewels: Scene = ({ t, d, T, on }) => {
  const a: V3 = [0.52, 0.44, 1.04], b: V3 = [0.42, 0.41, 1.3], cam = camMix(a, b, smooth((t + 0.8) / (d + 1.6)));
  const bundle = artAt(cam, [0.52, 0.41]);
  return <>
    <Art id="11_jewel_bundle" from={cam} to={cam} scrim="L" scrimK={0.64} dim={0.04} vig={0.45} />
    {FLAMES.map((f, i) => { const p = artAt(cam, f), k = 0.75 + 0.25 * Math.sin(T * 7.3 + i * 2.1) * Math.sin(T * 3.1 + i); return <div key={i} style={{ position: 'absolute', left: p[0] - 150, top: p[1] - 150, width: 300, height: 300, background: 'radial-gradient(circle, rgba(255,150,50,0.5), rgba(255,120,30,0.16) 40%, rgba(255,110,20,0) 70%)', mixBlendMode: 'screen', opacity: k }} />; })}
    <div style={{ position: 'absolute', left: bundle[0] - 330, top: bundle[1] - 330, width: 660, height: 660, background: 'radial-gradient(circle, rgba(255,214,120,0.5), rgba(255,200,100,0) 66%)', mixBlendMode: 'screen', opacity: on('l1', 2.5) * (0.6 + 0.12 * Math.sin(T * 1.4)) }} />
    <Motes T={T} n={24} seed={8} o={0.8} />
    <Box x={110} y={320} w={900}>
      <Rv p={on('women', 0.5)} hold><div style={{ marginBottom: 34 }}><Tag k="rec" p={on('women', 0.5)} s={40} /></div></Rv>
      <Rv p={on('l1', 0.9)} dy={14} hold><Hd s={88} style={light}>“ఎంతో ఇష్టంగా వేసుకున్న</Hd></Rv>
      <Rv p={on('l2', 0.9)} dy={14} hold><Hd s={88} c={C.goldHi} style={{ ...light, marginTop: 12 }}>విలువైన నగలన్నీ తీసి”</Hd></Rv>
    </Box>
  </>;
};

// ── p49-B: the bundle falls into the dark mouth ───────────────────────────────────────────────────────────────────────
const drop: Scene = (sp) => {
  const { t, on } = sp, f = clamp01((t + 0.35) / 4.3), y = 1.9 - 1.55 * Math.pow(f, 2.1); // one slow, unbroken fall
  const cam = handheld(camPath([{ t: -1, pos: [0.52, 2.22, 1.2], look: [0.0, 1.8, 0], fov: 40 }, { t: 2.6, pos: [0.3, 2.16, 0.6], look: [0, 1.28, 0], fov: 38 }, { t: 7, pos: [0.2, 2.02, 0.42], look: [0, 1.0, 0], fov: 36 }], t), t, 0.25);
  return <>
    <Stage3D shadows {...HALL_STAGE} q={0.65} cam={cam} exposure={1.25}>
      <WallBack /><PillaredHall t={t} hook={false} seat={false} lamps={0.5} day={0.15} haze={0.3} shadow="none" mirror={false} />
      <OldHundi hook={HALL.hook[1]} position={HALL.hundi} sway={ringDown(since(sp, 'into') - 0.55, 0.9)} />
      {f < 1 && <JewelBundle position={[0.0, y - 0.06, 0.03]} rotation={[0.25 * Math.sin(f * 4), 0.4 + f * 1.6, 0.2 * Math.sin(f * 5)]} scale={1.15} />}
      {/* a small greenish-gold light that travels with the bundle, so that the cloth reads as turmeric yellow and not orange */}
      {f < 1 && <pointLight position={[0.05, y + 0.24, 0.12]} color="#ffec90" intensity={0.28 * (1 - ss(0.7, 1, f))} distance={0.42} decay={1.4} />}
      <pointLight position={[0.55, 2.3, 0.75]} color="#fff0c8" intensity={1.25} distance={3} decay={1.8} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.002} />
      <pointLight position={[0, 0.5, 0]} color="#ffb65a" intensity={0.9 * ss(2.6, 4.6, t)} distance={1.6} decay={1.6} />
      <Dust t={t} light={[0.4, 2.1, 0.5]} centre={[0, 1.6, 0]} size={[1.4, 1.2, 1.4]} count={90} mote={0.007} />
    </Stage3D>
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,6,3,0) 58%, rgba(10,6,3,0.72) 84%)', opacity: on('heart', 0.8, -0.3) }} />
    <Box x={90} y={130}><Tag k="rec" p={on('heart', 0.5)} s={38} /></Box>
    <Box x={0} y={790} w={W} style={{ textAlign: 'center' }}><Rv p={on('heart', 1.0)} dy={12} hold><Hd s={92} style={light}>“ఒక్కోసారి మనసు కదిలిపోతుంది”</Hd></Rv></Box>
  </>;
};

// ── p50: a forecast in fading ink, and what came ──────────────────────────────────────────────────────────────────────
const Strokes: React.FC<{ n: number; w: number; seed: number; o: number; gap?: number; c?: string }> = ({ n, w, seed, o, gap = 34, c = '#5a3a1c' }) => {
  const L = React.useMemo(() => { const r = seeded(seed); return Array.from({ length: n }, (_, i) => { const out: P2[] = []; let x = i === 0 ? 40 : 0; const end = i === n - 1 ? w * 0.62 : w; while (x < end - 30) { const l = Math.min(26 + r() * 92, end - x); out.push([x, l]); x += l + 14; } return out; }); }, [n, w, seed]);
  return <svg width={w} height={n * gap} style={{ display: 'block', opacity: o }}>{L.map((ln, i) => ln.map(([x, l], j) => <rect key={`${i}-${j}`} x={x} y={i * gap + 10} width={l} height={9} rx={4.5} fill={c} opacity={0.42 + 0.2 * ((i * 7 + j * 3) % 3) / 2} />))}</svg>;
};
type PageP = { t: number; T: number; head: number; q1: number; less: number; q2: number; gone: number };
const Page1831: React.FC<PageP> = ({ t, T, head, q1, less, q2, gone }) => {
  const ink = (a: number) => `rgba(52,30,14,${a})`, a1 = 1 - 0.42 * less - 0.14 * gone, a2 = 0.92 - 0.44 * gone;
  const fl = React.useMemo(() => { const r = seeded(33); return Array.from({ length: 70 }, () => [r(), r(), r(), r()]); }, []);
  return (
    <div style={{ position: 'absolute', left: 220, top: 136, width: 1480, height: 810, transform: `rotate(${-0.5 + 0.03 * t}deg) scale(${1 + 0.004 * t})` }}>
      <OldSheet w={1480} h={810} seed={7} />
      <div style={{ position: 'absolute', left: 110, top: 56, right: 110 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 40 }}>
          <Hd s={128} c={C.maroon} style={{ lineHeight: 1.15 }}>1831</Hd>
          <Rv p={head} dx={-20} dy={0} hold><Ui s={58} c={C.ink} w={700}>ఒక రచయిత ఇలా రాశాడు</Ui></Rv>
        </div>
        <div style={{ height: 4, background: C.maroon, opacity: 0.6, margin: '6px 0 26px', width: `${100 * easeOut(clamp(t / 0.9))}%` }} />
        <Strokes n={2} w={1240} seed={4} o={0.75 - 0.4 * less - 0.2 * gone} />
        <div style={{ height: 118, marginTop: 14 }}><Rv p={q1} hold dy={14}><Bd s={70} w={900} c={ink(a1)} style={{ whiteSpace: 'nowrap' }}>“తిరుపతి ఆదాయం క్రమంగా తగ్గుతోంది.”</Bd></Rv></div>
        <Strokes n={2} w={1240} seed={9} o={0.7 - 0.38 * less - 0.2 * gone} />
        <div style={{ height: 118, marginTop: 14 }}><Rv p={q2} hold dy={14}><Bd s={70} w={900} c={ink(a2)} style={{ whiteSpace: 'nowrap' }}>“దానంతట అదే అంతరించిపోతుంది”</Bd></Rv></div>
        <Strokes n={2} w={1240} seed={14} o={0.6 - 0.32 * less - 0.2 * gone} />
      </div>
      {gone > 0 && fl.map((q, i) => { const u = clamp((gone * 1.35 - q[2] * 0.35)); return u > 0 && u < 1 ? <div key={i} style={{ position: 'absolute', left: 120 + q[0] * 1050 + 70 * u + 14 * Math.sin(T * 2 + q[3] * 6), top: 590 + q[1] * 70 - 190 * u * (0.4 + q[3]), width: 5 + q[2] * 5, height: 5 + q[2] * 5, borderRadius: '40%', background: '#4a2d16', opacity: 0.55 * Math.sin(u * Math.PI) }} /> : null; })}
    </div>
  );
};
/** The tag on the page and the dusk that gathers round it. */
const PageLight: React.FC<{ q: number; g: number }> = ({ q, g }) => <>
  <Box x={1330} y={196}><Tag k="rec" p={q} s={42} /></Box>
  <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 45% 50%, rgba(20,10,4,0) 40%, rgba(20,10,4,${0.25 + 0.4 * g}) 100%)` }} />
</>;
const decline: Scene = (sp) => {
  const { t, T, on } = sp;
  return <>
    <Ground t={T} tone="desk" lx={0.35} ly={0.3} />
    <Page1831 t={t} T={T} head={on('who', 0.5)} q1={on('q1', 0.6)} less={smooth(on('less', 1.6))} q2={on('gone', 0.6)} gone={smooth(on('gone', 1.7, 0.4))} />
    <PageLight q={on('q1', 0.4)} g={smooth(on('gone', 2.0))} />
  </>;
};

const COINS = (() => { const r = seeded(61); return Array.from({ length: 34 }, (_, i) => ({ x: i % 2 ? 1585 + r() * 270 : 10 + r() * 250, d: 46 + r() * 56, v: 300 + r() * 180, ph: r() * 1500, sp: 2 + r() * 3 })); })();
const HEAP = (() => { const r = seeded(17); const out: { x: number; y: number; d: number; r: number }[] = []; for (let row = 0; row < 7; row++) { const n = 27 - row * 3; for (let i = 0; i < n; i++) out.push({ x: 960 + (i - (n - 1) / 2) * 76 + (r() - 0.5) * 34, y: 1092 - row * 27 + (r() - 0.5) * 12, d: 96 + r() * 16, r: (r() - 0.5) * 24 }); } return out; })();
const y2022: Scene = (sp) => {
  const { t, T, on } = sp, lift = smooth(clamp((t - 0.1) / 1.25)), n = on('about', 0.5), fall = Math.max(0, t - 0.4);
  return <>
    <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(1300px 900px at 50% ${50 + 3 * Math.sin(T * 0.5)}%, #fff0c4 0%, #f3cd74 42%, #c78a2c 78%, #86500f 100%)` }} />
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, opacity: 0.15 }}>{Array.from({ length: 18 }, (_, i) => { const a = i * 20 * DEG + T * 0.03, b = a + 6 * DEG; return <polygon key={i} points={`960,560 ${960 + 1500 * Math.cos(a)},${560 + 1500 * Math.sin(a)} ${960 + 1500 * Math.cos(b)},${560 + 1500 * Math.sin(b)}`} fill="#fff7da" />; })}</svg>
    {COINS.map((c, i) => { const y = ((c.ph + fall * c.v) % 1500) - 200, k = clamp(fall * 1.5 - c.ph / 3000); return <div key={i} style={{ position: 'absolute', left: c.x, top: y, opacity: k, transform: `rotate(${20 * Math.sin(T * c.sp * 0.6 + i)}deg) scaleX(${0.25 + 0.75 * Math.abs(Math.cos(T * c.sp + i))})`, filter: 'drop-shadow(0 8px 10px rgba(90,45,5,0.35))' }}><PlainCoin d={c.d} /></div>; })}
    <div style={{ position: 'absolute', inset: 0, transform: `translateY(${lerp(230, 0, easeOut(clamp((t - 0.6) / 6)))}px)` }}>
      {HEAP.map((c, i) => <div key={i} style={{ position: 'absolute', left: c.x - c.d / 2, top: c.y - c.d / 2, transform: `rotate(${c.r}deg) scaleY(0.42)`, filter: 'drop-shadow(0 10px 5px rgba(80,38,4,0.55))' }}><PlainCoin d={c.d} /></div>)}
    </div>
    <YearRibbon at={2022} from={1953} appear={on('year', 0.5, -0.25)} p={on('year', 1.4)} y={136} />
    <Box x={0} y={420} w={W} style={{ textAlign: 'center' }}><Rv p={Math.min(clamp((t - 0.35) / 0.4), 1 - on('gifts', 0.35, -0.2))}><Hd s={132} c={C.maroonDeep}>కానీ అలా జరగలేదు</Hd></Rv></Box>
    <Box x={0} y={300} w={W} style={{ textAlign: 'center' }}>
      <Rv p={on('gifts', 0.5)} hold><Hd s={76} c={C.maroonDeep}>2022 · హుండీ కానుకలు</Hd></Rv>
      {n > 0 && <div style={{ marginTop: 34, opacity: clamp(n * 2), transform: `scale(${0.92 + 0.08 * backOut(n)})` }}>
        <span style={{ fontFamily: FONT.head, fontSize: 84, color: C.maroonDeep, marginRight: 34 }}>సుమారు</span>
        {/* no amount is shown before the count begins; it starts at four digits, so the line keeps its place */}
        <span style={{ opacity: on('sfx_coin', 0.2) }}><span style={{ fontFamily: FONT.head, fontSize: 190, color: C.maroonDeep, marginRight: 12 }}>₹</span><Counter from={1000} to={1450} p={on('sfx_coin', 1.2)} s={226} c={C.maroonDeep} />
          <span style={{ fontFamily: FONT.head, fontSize: 110, color: C.maroonDeep, marginLeft: 34 }}>కోట్లు</span></span>
      </div>}
    </Box>
    {lift < 1 && <div style={{ position: 'absolute', inset: 0, perspective: 2200 }}><div style={{ position: 'absolute', inset: 0, transformOrigin: '50% 0', transform: `translateY(${-1150 * lift}px) rotateX(${38 * Math.sin(lift * Math.PI * 0.8)}deg)` }}>
      <Ground t={T} tone="desk" lx={0.35} ly={0.3} />
      <Page1831 t={8.8 + t} T={T} head={1} q1={1} less={1} q2={1} gone={1} /><PageLight q={1} g={1} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: -60, height: 60, background: 'linear-gradient(180deg, rgba(60,28,4,0.6), rgba(60,28,4,0))' }} />
    </div></div>}
  </>;
};

// ── p51-A: whose hands held the keys ──────────────────────────────────────────────────────────────────────────────────
/** A ring of old keys, seen flat. w = width. */
const KeyRing: React.FC<{ w: number; swing: number }> = ({ w, swing }) => (
  <svg width={w} height={w * 1.35} viewBox="-100 -60 200 270" style={{ overflow: 'visible', filter: 'drop-shadow(0 16px 14px rgba(0,0,0,0.55))' }}>
    <defs>
      <linearGradient id="s7k" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8a5a1c" /><stop offset="0.4" stopColor="#ffe3a0" /><stop offset="0.65" stopColor="#d79f3c" /><stop offset="1" stopColor="#6e430f" /></linearGradient>
      <linearGradient id="s7r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0c0" /><stop offset="0.5" stopColor="#c98f30" /><stop offset="1" stopColor="#6e430f" /></linearGradient>
    </defs>
    {[-46, 40, -24, 21, -2].map((a, i) => (
      <g key={i} transform={`rotate(${a + swing * (1 + 0.25 * ((i * 3) % 4))}) translate(0 48)`}>
        <circle cy={14} r={19} fill="none" stroke="url(#s7k)" strokeWidth={9} />
        <rect x={-5} y={32} width={10} height={104 - (i % 3) * 12} rx={3} fill="url(#s7k)" />
        <rect x={-8.5} y={34} width={17} height={8} rx={3} fill="url(#s7k)" />
        <path d={`M4 ${108 - (i % 3) * 12} h18 v9 h-6 v6 h6 v10 h-18 z`} fill="#c58d31" stroke="#6e430f" strokeWidth={1.5} />
      </g>
    ))}
    <circle r={48} fill="none" stroke="#3d2408" strokeWidth={13} /><circle r={48} fill="none" stroke="url(#s7r)" strokeWidth={9} />
  </svg>
);
const STEPS = [{ x: 110, y: 800 }, { x: 690, y: 725 }, { x: 1270, y: 650 }];
const SW = 560;
const Stone: React.FC<{ i: number; lit: number }> = ({ i, lit }) => {
  const specks = React.useMemo(() => { const r = seeded(40 + i); return Array.from({ length: 90 }, () => [r() * SW, r() * 480, 1 + r() * 3.5, r()]); }, [i]);
  const h = H - STEPS[i].y + 10;
  return (
    <div style={{ position: 'absolute', left: STEPS[i].x, top: STEPS[i].y, width: SW, height: h, filter: `brightness(${0.62 + 0.34 * lit})` }}>
      <svg width={SW} height={h} style={{ position: 'absolute', overflow: 'visible' }}>
        <defs><linearGradient id={`s7s${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a58a68" /><stop offset="0.4" stopColor="#80694e" /><stop offset="1" stopColor="#4a3a2a" /></linearGradient><linearGradient id="s7top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b59a78" /><stop offset="1" stopColor="#e0c8a2" /></linearGradient></defs>
        <polygon points={`26,-44 ${SW - 4},-44 ${SW},0 0,0`} fill="url(#s7top)" />
        <filter id={`s7n${i}`} x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.022 0.034" numOctaves={5} seed={i * 7 + 3} /><feDiffuseLighting surfaceScale={5} lightingColor="#f0cfa0"><feDistantLight azimuth={240} elevation={48} /></feDiffuseLighting></filter>
        <rect width={SW} height={h} fill={`url(#s7s${i})`} /><rect width={SW} height={h} filter={`url(#s7n${i})`} style={{ mixBlendMode: 'soft-light' }} opacity={0.95} /><polygon points={`26,-44 ${SW - 4},-44 ${SW},0 0,0`} filter={`url(#s7n${i})`} opacity={0.35} style={{ mixBlendMode: 'multiply' }} />
        {/* a sunk panel cut into the face */}
        <path d={`M34 ${h + 10} V24 H${SW - 34} V${h + 10}`} fill="rgba(20,10,4,0.34)" stroke="rgba(20,10,4,0.55)" strokeWidth={5} /><path d={`M39 ${h + 10} V29 H${SW - 29}`} fill="none" stroke="rgba(255,226,180,0.28)" strokeWidth={3} />
        <rect width={SW} height={16} fill="#c5b69f" />
        {specks.map((s, k) => <circle key={k} cx={s[0]} cy={26 + s[1]} r={s[2]} fill={s[3] > 0.5 ? '#2a241f' : '#b7a893'} opacity={0.28} />)}
        <path d={`M0 0 V${h} M${SW} 0 V${h}`} stroke="rgba(0,0,0,0.55)" strokeWidth={4} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(420px 300px at 50% 0%, rgba(255,205,120,${0.42 * lit}), rgba(255,200,110,0) 75%)` }} />
    </div>
  );
};
const ran: Scene = (sp) => {
  const { t, d, T, on } = sp, m1 = smooth(on('that', 1.1, 0.15)), m2 = smooth(on('ninety', 1.2)), pos = m1 + m2;
  const i = Math.min(1, Math.floor(pos)), f = pos - i, cx = (k: number) => STEPS[k].x + SW / 2, x = lerp(cx(i), cx(i + 1), f), y = lerp(STEPS[i].y, STEPS[i + 1].y, f) - 330 - (i ? 50 : 85) * Math.sin(f * Math.PI);
  const land = (c: string, dl: number) => { const s = since(sp, c) - dl; return s > 0 ? ringDown(s, 16, 0.9, 0.9) : 0; };
  const sw = 26 * Math.sin(f * Math.PI) + land('that', 1.25) + land('ninety', 1.2) + 1.6 * Math.sin(T * 1.7) + ringDown(t - 0.5, 14, 0.9, 0.9);
  const words = 1 - clamp((t - (d - 0.42)) / 0.3); // the words leave before the law page fades in
  const lit = (k: number) => clamp(1 - Math.abs(pos - k)) * 0.75 + (pos >= k ? 0.25 : 0);
  const Face: React.FC<{ k: number; p: number; a: string; b: string; c?: string }> = ({ k, p, a, b, c }) => (
    <div style={{ position: 'absolute', left: STEPS[k].x, top: STEPS[k].y + 36, width: SW, textAlign: 'center', opacity: words }}>
      <Rv p={p} hold dy={16}><Ui s={50} w={800} c={C.goldHi} style={{ textShadow: shadow, lineHeight: 1.25 }}>{a}</Ui><Hd s={62} style={{ ...light, lineHeight: 1.28, whiteSpace: 'nowrap' }}>{b}</Hd>{c && <Hd s={62} style={{ ...light, lineHeight: 1.28 }}>{c}</Hd>}</Rv>
    </div>);
  return <>
    <Art id="20_town_gopuram" from={[0.5, 0.42, 1.06]} to={[0.53, 0.44, 1.16]} u={t / d} vig={0.5} />
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(64,24,6,0.66) 0%, rgba(120,50,8,0.38) 45%, rgba(40,16,4,0.68) 100%)' }} />
    <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(520px 620px at ${x}px ${y + 150}px, rgba(255,205,120,0.3), rgba(255,200,110,0) 75%)` }} />
    {[0, 1, 2].map((k) => <Stone key={k} i={k} lit={lit(k)} />)}
    <YearRibbon at={m2 > 0 ? 1933 : 1843} from={m2 > 0 ? 1843 : 2022} appear={t / 0.5} p={m2 > 0 ? on('ninety', 1.3) : clamp((t - 0.35) / 1.5)} y={136} />
    <div style={{ position: 'absolute', left: x - 115, top: y + 20 + (1 - easeOut(clamp(t / 0.7))) * -160, opacity: clamp(t / 0.4) }}><KeyRing w={230} swing={sw} /></div>
    <Face k={0} p={on('co', 0.5, -0.5)} a="1843 వరకు" b="కంపెనీ ప్రభుత్వం" />
    <Face k={1} p={on('math', 0.5)} a="1843" b="హాథీరాంజీ మఠం" c="మహంతు" />
    <Face k={2} p={on('ninety', 0.5)} a="90 ఏళ్ల తర్వాత" b="" />
    <Box x={STEPS[2].x} y={STEPS[2].y + 106} w={SW} style={{ textAlign: 'center', opacity: words }}><Rv p={on('comm', 0.5)} hold dy={16}><Hd s={72} style={light}>ఒక కమిటీ</Hd></Rv></Box>
    <Box x={120} y={300} style={{ opacity: words }}><Tag k="rec" p={on('co', 0.4)} s={42} /></Box>
  </>;
};

// ── p51-B, C: the Act, and the light that reads it to its last line ───────────────────────────────────────────────────
const LawPage: React.FC<{ T: number; name: number; line: number; part: number; scroll: number; beam: number }> = ({ T, name, line, part, scroll, beam }) => (
  <div style={{ position: 'absolute', left: 0, top: 268, width: 1090, height: H - 268, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 110, top: 24 - scroll, width: 900, height: 1560, background: `linear-gradient(178deg, #fbf3df, ${C.paper2})`, boxShadow: '0 26px 60px rgba(0,0,0,0.6)', padding: '40px 64px', boxSizing: 'border-box' }}>
      <div style={{ textAlign: 'center' }}><Hd s={78} c={C.ink} style={{ lineHeight: 1.25 }}>1987 నాటి చట్టం</Hd><div style={{ width: 420, height: 4, background: C.ink, margin: '20px auto 12px', opacity: 0.7 }} /></div>
      <Strokes n={3} w={770} seed={21} o={0.6} c="#3a2c20" />
      <div style={{ position: 'relative', margin: '12px -26px 14px', padding: '14px 26px 8px', borderRadius: 12, background: `rgba(255,214,110,${0.24 * Math.max(name, line)})`, minHeight: 206, boxSizing: 'border-box' }}>
        <div style={{ position: 'absolute', left: 26, top: 24, opacity: 1 - clamp(line * 2) }}><Strokes n={5} w={770} seed={24} o={0.6} c="#3a2c20" /></div>
        {name > 0 && line < 0.5 && <div style={{ position: 'absolute', left: 250, top: 64, background: '#fbe6ac', padding: '4px 26px 0', borderRadius: 10, opacity: clamp(name * 2) * (1 - clamp(line * 2)), transform: `scale(${0.8 + 0.2 * backOut(name)})`, boxShadow: '0 0 40px rgba(255,200,80,0.9)' }}><Hd s={70} c={C.maroon}>హుండీ</Hd></div>}
        <Rv p={line} hold dy={14}><Bd s={52} w={900} c={C.ink} style={{ lineHeight: 1.55 }}><Mark p={clamp(line * 1.2 - 0.2)}>హుండీల్లో వేసిన కానుకలు</Mark><br /><Mark p={part}>దేవస్థానం నిధుల్లో భాగం</Mark></Bd></Rv>
      </div>
      <Strokes n={30} w={770} seed={27} o={0.6} c="#3a2c20" />
    </div>
    {beam > 0 && <div style={{ position: 'absolute', left: 110, top: lerp(90, 600, beam) + 5 * Math.sin(T * 2), width: 900, height: 150, opacity: clamp(beam * 9 - 0.18), background: 'linear-gradient(180deg, rgba(255,205,90,0), rgba(255,205,90,0.8) 50%, rgba(255,205,90,0))', mixBlendMode: 'multiply' }} />}
  </div>
);
const Row: React.FC<{ y: number; p: number; name: string; a: number; children: React.ReactNode }> = ({ y, p, name, a, children }) => (
  <Paper x={1100} y={y} w={760} p={p} from="R" pad="26px 40px 22px" rot={0.3}>
    <Hd s={66} c={C.ink} style={{ lineHeight: 1.3 }}>{name}</Hd>
    <div style={{ height: 3, background: C.line, margin: '6px 0 14px' }} />
    <Rv p={a} hold dy={12}>{children}</Rv>
  </Paper>
);
/** The ring of keys on its tray, laid behind the right half of the law scenes. u runs on from one scene to the next. */
const KeysBehind: React.FC<{ T: number; u: number }> = ({ T, u }) => <>
  <Art id="19_keys_tray" from={[0.52, 0.54, 1.1]} to={[0.56, 0.46, 1.2]} u={u} vig={0.45} />
  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(18,9,4,0.86) 0%, rgba(18,9,4,0.7) 48%, rgba(18,9,4,0.44) 75%, rgba(18,9,4,0.42) 100%)' }} />
  <Motes T={T} n={22} seed={12} x0={1000} o={0.7} />
</>;
const act: Scene = ({ t, T, on }) => <>
  <KeysBehind T={T} u={t / 13.4} />
  <div style={{ opacity: clamp(t / 0.4), transform: `translateY(${(1 - easeOut(clamp(t / 0.7))) * 160}px)`, position: 'absolute', inset: 0 }}><LawPage T={T} name={on('name', 0.45)} line={on('line', 0.6)} part={on('part', 0.8)} scroll={3 * t} beam={0} /></div>
  <YearRibbon at={1987} from={1933} appear={1} p={on('act', 1.4, -0.3)} y={136} />
  <div style={{ position: 'absolute', left: 990, top: 240, width: 1000, height: 420, background: 'radial-gradient(closest-side, rgba(14,7,3,0.72), rgba(14,7,3,0.55) 55%, rgba(14,7,3,0))', opacity: Math.min(clamp((t - 0.3) / 0.5), 1 - on('name', 0.3, -0.35)) }} />
  <Box x={1100} y={330} w={760}><Rv p={Math.min(clamp((t - 0.3) / 0.5), 1 - on('name', 0.3, -0.35))}><Hd s={72} style={light}>ఇప్పుడు దేవస్థానం</Hd><Rv p={on('act', 0.5)} hold><Hd s={72} c={C.goldHi} style={light}>ఈ చట్టం కింద నడుస్తోంది</Hd></Rv></Rv></Box>
  <Row y={330} p={on('name', 0.5)} name="హుండీ పేరు" a={on('yes', 0.4)}><Chk p={on('yes', 0.5)} ok s={62}>చట్టంలో ఉంది</Chk></Row>
</>;
const search: Scene = ({ t, d, T, on }) => {
  const k = smooth(clamp(t / 2.6)), out = clamp((t - (d - 0.36)) / 0.29); // page and cards leave before the board of segment 08 fades in
  return <>
    <KeysBehind T={T} u={(t + 9.83) / 13.4} />
    <div style={{ position: 'absolute', inset: 0, opacity: out > 0 ? 1 - out : undefined }}>
    <LawPage T={T} name={1} line={1} part={1} scroll={30 + 620 * k} beam={clamp(0.02 + 0.98 * (t / d))} />
    <YearRibbon at={1987} y={136} />
    <Row y={330} p={1} name="హుండీ పేరు" a={1}><Chk p={1} ok s={62}>చట్టంలో ఉంది</Chk></Row>
    <Row y={650} p={clamp((t - 0.1) / 0.45)} name="కుబేరుడి పేరు" a={on('we', 0.45)}><Bd s={50} w={700} c={C.ink} style={{ lineHeight: 1.5 }}>మేము వెతికిన చట్ట పాఠంలో<br />కనిపించలేదు</Bd></Row>
    <Box x={1430} y={620}><Tag k="unk" p={on('none', 0.35)} s={42} /></Box>
    </div>
  </>;
};

export const SCENES: Record<string, Scene> = { begin, website, hall1803, bag, onward, manual, jewels, drop, decline, y2022, ran, act, search };
const R1803B = '1803 నాటి ఇంకో నివేదిక · ది తిరుమల టెంపుల్ (దేవస్థానం, 1981), పేజీలు 537-538';
const HT1 = 'హిస్టరీ ఆఫ్ తిరుపతి, సంపుటి 1 · దేవస్థానం, 1953';
const ACT = 'ఆంధ్రప్రదేశ్ చట్టం 30, 1987 · సెక్షన్ 111';
export const META: Record<string, SceneMeta> = {
  begin: { recon: true },
  website: { src: 'హిస్టరీ ఆఫ్ తిరుపతి, సంపుటి 2 · దేవస్థానం, 1954' },
  hall1803: { recon: true, src: R1803B },
  bag: { recon: true, src: R1803B },
  onward: { recon: true, src: R1803B, nofade: true },
  manual: { recon: true, src: 'ఉత్తర ఆర్కాటు జిల్లా మాన్యువల్, 1881, పేజీ 151' },
  jewels: { recon: true, src: HT1 },
  drop: { recon: true, src: HT1 },
  decline: { src: '1831 నాటి వ్యాసం · ది తిరుమల టెంపుల్ (దేవస్థానం, 1981), పేజీ 483' },
  y2022: { src: 'డెక్కన్ క్రానికల్ · 2023 జనవరి 1', nofade: true },
  ran: { recon: true, src: 'గెజిటీర్ ఆఫ్ సదరన్ ఇండియా, 1855 · హిస్టరీ ఆఫ్ తిరుపతి, సంపుటి 1, 1953' },
  act: { recon: true, src: ACT },
  search: { recon: true, src: ACT, nofade: true },
};
