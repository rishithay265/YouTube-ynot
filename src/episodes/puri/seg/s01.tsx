import React from 'react';
import { AbsoluteFill } from 'remotion';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import type { Scene, SceneMeta, SP } from '../shell';
import { since } from '../shell';
import {
  Art, Box, C, Chip, DARK, DateStamp, FONT, Ground, Hd, Bd, Ui, Icon, Lower, Paper, QBoard, QIcon, Rv, Stamp, Tag,
  backOut, clamp, easeOut, lerp, light, shadow, smooth,
} from '../kit';
import { Stage3D, LampLight, SearchLight, Dust, Ball, Block, Cyl, Panel as Panel3, boxGeo, camPath, handheld, ss, mix, type Cam as Cam3, type V3 } from '../three/base';
import { Treasury, TREASURY, TREASURY_STAGE } from '../three/sets';
import { Padlock, Key, KeyPair, keyholeAt, Register, WoodCupboard, SteelCupboard, WoodChest, IronChest, BOX } from '../three/props';

// Segment 01: paragraphs 0..8, the hook. 14 July 2024, three locks and two keys, four questions, how we work.
//   python3 research/puri/build.py --seg 01
//   research/puri/stills.sh src/episodes/puri/entries/s01.entry.tsx PuriSeg <outDir> <t1,t2,...> 0.5

const RAD = Math.PI / 180;
/** Beat-relative second of a cue (so that 3D moves follow the narration). */
const at = (sp: SP, k: string, fallback = 0) => { const c = sp.bt.cues[k]; return c === undefined ? fallback : c - sp.bt.s; };
const Scrim: React.FC<{ side: 'L' | 'R' | 'T' | 'B'; k?: number; w?: number }> = ({ side, k = 0.8, w = 60 }) => (
  <AbsoluteFill style={{ background: `linear-gradient(${{ L: 90, R: 270, T: 180, B: 0 }[side]}deg, rgba(8,4,2,${k}) 0%, rgba(8,4,2,${k * 0.7}) ${w * 0.45}%, rgba(8,4,2,0) ${w}%)` }} />
);

// ════════════════════════════════════════════════════════════════ p0  the opening day: one take from the passage to the inner gate
// The people are only shadows on the wall: shapes that are not drawn themselves but do cast a shadow. No faces, no likeness.
const HEAD: [number, number][] = [[0, 1.68], [0.05, 1.667], [0.082, 1.61], [0.08, 1.54], [0.056, 1.485], [0.058, 1.45]];
const FOOT: [number, number][] = [[0.205, 0.2], [0.142, 0.185], [0.122, 0.09], [0.15, 0.02], [0.15, 0], [0.045, 0], [0.052, 0.09], [0.04, 0.175], [0, 0.165]];
// arms rest against the body; from the waist down it is one piece of cloth (a dhoti), only the ankles and feet are apart
const BARE: [number, number][] = [...HEAD, [0.12, 1.415], [0.19, 1.385], [0.222, 1.33], [0.236, 1.2], [0.228, 1.04], [0.236, 0.88], [0.226, 0.79], [0.212, 0.775], [0.236, 0.66], [0.25, 0.5], [0.236, 0.33], ...FOOT];
const SCARF: [number, number][] = [...HEAD, [0.1, 1.45], [0.19, 1.418], [0.238, 1.35], [0.262, 1.2], [0.27, 1.0], [0.286, 0.84], [0.272, 0.822], [0.262, 0.838], [0.248, 0.818], [0.226, 0.835], [0.232, 0.68], [0.25, 0.5], [0.236, 0.33], ...FOOT];
const personShape = () => {
  const s = new THREE.Shape(); s.moveTo(...BARE[0]);
  BARE.slice(1).forEach(([x, y]) => s.lineTo(x, y));
  [...SCARF].reverse().slice(1, -1).forEach(([x, y]) => s.lineTo(-x, y));
  return s;
};
// each person is placed by where the shadow of the head should fall on the gate wall (wx, metres), for a torch at (TX, 4.4)
const TX = 0.12;
const PEOPLE = ([
  [-1.0, 1.2, 1.0, 0], [-1.47, 0.95, 1.05, 0.35], [-1.95, 1.3, 0.93, 0.7], [-2.42, 1.0, 1.02, 0.95], [-3.0, 2.1, 0.97, 1.25], [-3.65, 2.3, 1.03, 1.5],
  [1.0, 1.1, 1.04, 0.15], [1.48, 1.35, 0.93, 0.5], [1.96, 0.95, 1.02, 0.8], [2.43, 1.25, 0.96, 1.1], [3.05, 2.1, 1.0, 1.35],
] as [number, number, number, number][]).map(([wx, z, h, d]) => ({ x: TX + (wx - TX) * (4.4 - z) / 4.0, z, h, d }));
const ShadowPeople: React.FC<{ t: number; from: number }> = ({ t, from }) => {
  const geo = React.useMemo(() => new THREE.ShapeGeometry(personShape(), 4), []);
  const m = React.useMemo(() => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), []);
  return (
    <>
      {PEOPLE.map((q, i) => {
        const w = ss(from + q.d * 0.7, from + q.d * 0.7 + 2.2, t); const walk = Math.sin(w * Math.PI); // still at both ends
        const side = Math.sign(q.x);
        const x = q.x + side * (1 - w) * 2.4 + 0.012 * Math.sin(t * 0.8 + i * 2.1);
        return <mesh key={i} geometry={geo} material={m} castShadow position={[x, 0.02 * walk * Math.abs(Math.sin(t * 5 + i)), q.z]} rotation={[0, 0, 0.012 * Math.sin(t * 0.7 + i)]} scale={[q.h * (i % 2 ? 1 : -1), q.h, 1]} />;
      })}
    </>
  );
};

const open: Scene = (sp) => {
  const { t, on } = sp;
  const tt = at(sp, 'time', 4.7), tp = at(sp, 'people', 9.2), tf = at(sp, 'front', 12.8), to = at(sp, 'own', 16);
  const cam = handheld(camPath([
    { t: -1.5, pos: [-0.42, 1.42, 9.9], look: [0.05, 1.2, 5.2], fov: 42 },
    { t: tt, pos: [-0.2, 1.46, 7.55], look: [0, 1.18, 4.4], fov: 42 },
    { t: tp - 0.6, pos: [-0.06, 1.5, 5.0], look: [0, 1.25, 0.4], fov: 46 },
    { t: tp + 2, pos: [0.0, 1.5, 3.85], look: [0, 1.3, 0.3], fov: 48 },
    { t: tf, pos: [0.0, 1.45, 3.2], look: [0.05, 1.22, 0.3], fov: 45 },
    { t: to + 0.6, pos: [-0.06, 1.22, 2.12], look: [0.12, 1.1, 0.35], fov: 42 },
    { t: 21, pos: [-0.02, 1.16, 1.8], look: [0.14, 1.08, 0.35], fov: 42 },
  ], t), t, 0.8);
  const lz = Math.max(cam.pos[2] + 0.95, 4.15);
  const inside = ss(tt + 1.5, tp - 0.3, t);                                        // in the passage the torch is held high at the side, then low behind the group
  const torch: V3 = [mix(-0.75, TX, inside) + 0.02 * Math.sin(t * 1.7), mix(2.15, 1.2, inside) + 0.015 * Math.sin(t * 2.3), lz];
  const power = mix(mix(0.17, 0.5, inside), 0.3, ss(tf, to, t));
  const gone = clamp((t - (tp - 1.5)) / 0.8);
  const out = clamp((t - (tf - 0.3)) / 0.4);
  return (
    <>
      <Stage3D cam={cam} q={0.6} shadows {...TREASURY_STAGE} exposure={1.25} envIntensity={0.42}>
        <Treasury t={t} outerDoor={ss(tt - 0.4, tt + 3.0, t)} gate={0} lamp={0.75} outerLamp={0.22} corridorLamp={0.62 * (1 - ss(tp - 1, tp, t))} shadowFrom="none" corridor={cam.pos[2] > 4.6} dust={0.8} />
        <SearchLight pos={torch} target={[0.05, 1.2, 0]} angle={46} penumbra={0.9} intensity={power * (1 + 0.06 * Math.sin(t * 9) * Math.sin(t * 5.3))} color="#ffbd7c" cone={0} castShadow />
        <ShadowPeople t={t} from={tp - 1.1} />
        {TREASURY.gateLocks.map((p, i) => <Padlock key={i} position={p} metal={i === 1 ? 'brass' : 'iron'} seal={i === 2} seed={i + 1} />)}
      </Stage3D>
      <Scrim side="B" k={0.72 * (1 - gone * 0.4)} w={55} />
      <DateStamp p={clamp((t - 0.35) / 1.3)} date="2024 జూలై 14" day="ఆదివారం" time="మధ్యాహ్నం 1:28" pt={on('time', 0.5)} x={110} y={600} s={148} o={1 - gone} />
      <Box x={110} y={690}>
        <div style={{ opacity: 1 - out }}>
          <Rv p={on('people', 0.5)}><Hd s={128} c={C.cream} style={{ ...light, lineHeight: 1.2 }}><span style={{ color: C.goldHi }}>10</span> మందికి పైగా</Hd></Rv>
          <div style={{ display: 'flex', gap: 22, marginTop: 26 }}>
            <Chip p={on('dhoti')} s={44}>ధోవతులు కట్టుకుని</Chip>
            <Chip p={on('bare')} s={44}>చెప్పులు లేకుండా</Chip>
          </div>
        </div>
      </Box>
      <Box x={110} y={648}>
        <Rv p={on('front', 0.5, 0.05)} dy={34}><Hd s={112} style={{ ...light, lineHeight: 1.25, whiteSpace: 'nowrap' }}>రత్న భాండాగారం</Hd></Rv>
        <Rv p={on('own', 0.5, -0.1)} dy={24}><Hd s={78} c={C.goldHi} style={{ ...light, lineHeight: 1.3, whiteSpace: 'nowrap', marginTop: 14 }}>జగన్నాథ స్వామి ఖజానా</Hd></Rv>
      </Box>
    </>
  );
};

// ════════════════════════════════════════════════════════════════ p1  the two teams outside
const TorchIcon: React.FC<{ s?: number; on: number }> = ({ s = 150, on }) => (
  <svg width={s} height={s} viewBox="0 0 120 120">
    <defs><linearGradient id="s01beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffe9b0" stopOpacity={0.95} /><stop offset="1" stopColor="#ffe9b0" stopOpacity={0} /></linearGradient></defs>
    <path d="M56 46 L120 14 V106 L56 74 Z" fill="url(#s01beam)" opacity={on} />
    <rect x={4} y={50} width={34} height={20} rx={5} fill="#5b646c" stroke={C.cream} strokeWidth={3} /><path d="M38 50 L54 40 V80 L38 70 Z" fill="#8a949c" stroke={C.cream} strokeWidth={3} strokeLinejoin="round" />
    <rect x={15} y={45} width={12} height={6} rx={2} fill={C.gold} />
  </svg>
);
const CutterIcon: React.FC<{ s?: number; bite: number }> = ({ s = 150, bite }) => {
  const a = 13 * (1 - bite) + 11;
  const arm = (sg: number) => (
    <g transform={`rotate(${sg * a} 60 44)`}>
      <path d={`M60 44 L${60 + sg * 9} 112`} stroke={C.red} strokeWidth={10} strokeLinecap="round" /><path d={`M60 44 L${60 + sg * 5} 78`} stroke={C.cream} strokeWidth={7} strokeLinecap="round" />
      <path d={`M60 48 L${60 - sg * 13} 30 Q${60 - sg * 15} 14 ${60 - sg * 2} 8 L${60 - sg * 1} 34 Z`} fill="#aeb7bd" stroke={C.cream} strokeWidth={2.5} strokeLinejoin="round" />
    </g>
  );
  return <svg width={s} height={s} viewBox="0 0 120 120">{arm(-1)}{arm(1)}<circle cx={60} cy={44} r={6} fill={C.gold} stroke={C.cream} strokeWidth={2} /></svg>;
};
const teams: Scene = (sp) => {
  const { t, d, on } = sp; const f = at(sp, 'force', 3.2);
  const a = smooth(clamp(t / (f + 0.3))), b = smooth(clamp((t - f + 0.35) / 0.6)), c = clamp((t - f) / (d - f));
  const cam: [number, number, number] = [mix(0.42, 0.36, a), mix(0.5, 0.54, a), mix(1.12, 1.27, a)];
  const wall: [number, number, number] = [0.755 - 0.015 * c, 0.46, 2.05 - 0.07 * c];                       // the empty stone wall beside the men, out of focus: no people under the second name
  const gear = (k: string, icon: React.ReactNode, label: string, x: number) => (
    <Box x={x} y={200}>
      <Rv p={on(k)} dy={50}>
        <div style={{ width: 800, height: 470, boxSizing: 'border-box', background: DARK, border: '2px solid rgba(231,178,74,0.7)', borderRadius: 24, paddingTop: 34, boxShadow: '0 24px 60px rgba(0,0,0,0.55)', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', height: 270 }}>{icon}</div><Hd s={100} style={{ whiteSpace: 'nowrap', lineHeight: 1.25, marginTop: 6 }}>{label}</Hd>
        </div>
      </Rv>
    </Box>
  );
  const sweep = since(sp, 'torch');
  return (
    <>
      <Art id="03_snake_team" from={cam} to={cam} u={0} dim={0.08} scrim="B" scrimK={0.7} />
      {b > 0 && <AbsoluteFill style={{ opacity: b }}><AbsoluteFill style={{ filter: 'blur(5px)', transform: 'scale(1.02)' }}><Art id="03_snake_team" from={wall} to={wall} u={0} dim={0.42} scrim="B" scrimK={0.75} /></AbsoluteFill></AbsoluteFill>}
      {sweep > 0 && <AbsoluteFill style={{ mixBlendMode: 'screen', opacity: clamp(sweep * 3) * 0.75, background: `radial-gradient(420px 330px at ${lerp(420, 1500, smooth(sweep / 2.6))}px ${520 + 60 * Math.sin(sweep * 1.8)}px, rgba(255,226,160,0.85) 0%, rgba(255,214,140,0.35) 45%, rgba(255,214,140,0) 100%)` }} />}
      <Lower p={Math.min(on('snake', 0.6), 1 - clamp((t - f + 0.3) / 0.3))} title="పాములు పట్టే బృందం" sub="బయట సిద్ధంగా ఉంది" s={72} y={925} />
      <Lower p={on('force', 0.6)} title="విపత్తు సహాయక దళం" sub="ఇదీ బయట సిద్ధంగా ఉంది" s={72} y={925} />
      {gear('torch', <TorchIcon s={270} on={clamp(sweep * 4)} />, 'టార్చిలైట్లు', 140)}
      {gear('cutter', <CutterIcon s={270} bite={clamp(Math.abs(Math.sin(Math.max(0, since(sp, 'cutter')) * 3.4)))} />, 'కట్టర్లు', 980)}
    </>
  );
};

// ════════════════════════════════════════════════════════════════ p2  three locks, two keys, none fits
const KH = keyholeAt();
const GL = TREASURY.gateLocks;
/** A cord from above the frame that carries the key ring, so that the ring hangs from something. Pivot 0.3 m above `at`. */
const HungKeys: React.FC<{ at: V3; sway: number }> = ({ at: [x, y, z], sway }) => (
  <group position={[x, y + 0.3, z]} rotation={[0, 0, sway * 0.12 * RAD]}>
    <Cyl radius={0.0011} height={0.3} mat="velvetRed" seg={8} position={[0, -0.151, 0]} castShadow />
    <Ball radius={0.0026} mat="velvetRed" seg={12} position={[0, -0.297, 0.0005]} castShadow />
    <KeyPair position={[0, -0.3, 0]} sway={sway * 0.88} />
  </group>
);
const locks: Scene = (sp) => {
  const { t, on } = sp;
  const ta = at(sp, 'admin', 3.3), tr = at(sp, 'try', 6.2), tn = at(sp, 'none', 7);
  const shot = t < ta - 0.1 ? 0 : t < tr - 0.6 ? 1 : 2;
  let cam: Cam3; let lamp: V3 = [-0.25, 1.75, 1.15]; let li = 0.5;
  if (shot === 0) {
    cam = camPath([{ t: -0.6, pos: [0.2, 1.46, 0.78], look: [0.42, 1.41, 0.4], fov: 34 }, { t: at(sp, 'three', 2) - 0.25, pos: [-0.2, 1.14, 1.82], look: [0.12, 1.05, 0.39], fov: 45 }, { t: ta + 2, pos: [-0.12, 1.1, 1.6], look: [0.14, 1.045, 0.39], fov: 46 }], t);
    lamp = [-0.35, 1.7, 1.5]; li = 0.75;
  } else if (shot === 1) {
    cam = camPath([{ t: ta - 1.2, pos: [0.12, 1.31, 1.72], look: [0.085, 1.27, 1.4], fov: 32 }, { t: tr + 1, pos: [0.02, 1.28, 1.66], look: [0.07, 1.27, 1.4], fov: 30 }], t);
    lamp = [-0.3, 1.5, 1.85]; li = 0.35;
  } else {
    const L = (i: number, dx: number, dz: number, dy = 0): { pos: V3; look: V3 } => ({ pos: [GL[i][0] + dx, GL[i][1] - 0.1 + dy, GL[i][2] + dz], look: [GL[i][0] - 0.07, GL[i][1] - 0.13, GL[i][2] + 0.02] });
    cam = camPath([
      { t: tr - 1.6, ...L(0, -0.27, 0.3, 0.03), fov: 34 }, { t: tr + 0.36, ...L(0, -0.24, 0.27, 0.02) },
      { t: tr + 0.78, pos: [GL[0][0] - 0.42, 1.24, GL[0][2] + 0.52], look: [GL[0][0] - 0.1, 1.19, GL[0][2] + 0.02] },   // back a little, so that both locks are in view on the way down
      { t: tr + 1.18, ...L(1, -0.25, 0.28, 0.02) }, { t: tn + 1.0, ...L(1, -0.27, 0.31, 0.01) },
      { t: sp.d + 0.5, pos: [-0.12, 1.14, 1.05], look: [0.28, 1.04, 0.39], fov: 38 },
    ], t);
    lamp = [-0.1, cam.look[1] + 0.35, 1.0]; li = 0.3;
  }
  cam = handheld(cam, t, 0.25);
  const drop = Math.max(0, t - (tn + 1.0));                                        // the second key slips out and falls
  // each key stops with its tip in the hole and cannot go further (0.92 = about 40% of its length), then comes back out
  const k1 = 0.92 * ss(tr - 0.75, tr - 0.2, t) * (1 - ss(tr + 0.3, tr + 0.58, t)), k2 = 0.92 * ss(tr + 0.8, tr + 1.25, t) * (1 - ss(tn + 0.8, tn + 1.05, t));
  const wr = (a: number, b: number) => ss(a, a + 0.12, t) * (1 - ss(b - 0.12, b, t));
  const stat = (k: string, n: string, lab: string, c: string, delay = 0) => {
    const p = on(k, 0.4, delay);
    return (
      <div style={{ height: 262, opacity: clamp(p * 1.8), transform: `translateX(${(1 - easeOut(p)) * -50}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 34 }}>
          <div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: 250, lineHeight: 1.02, height: 230, width: 165, color: c, textShadow: shadow, transform: `scale(${0.7 + 0.3 * backOut(p)})`, transformOrigin: '30% 60%' }}>{n}</div>
          <Hd s={74} style={{ ...light, whiteSpace: 'nowrap', marginTop: -34 }}>{lab}</Hd>
        </div>
      </div>
    );
  };
  return (
    <>
      <Stage3D cam={cam} q={0.72} shadows {...TREASURY_STAGE} exposure={1.3} envIntensity={0.75} envRot={-20 + t * 6}>
        <Treasury t={t} lamp={0.55} outerLamp={0.25} corridor={false} shadowFrom="none" dust={0} />
        <LampLight pos={lamp} t={t} intensity={li} flame={false} halo={0} castShadow />
        {GL.map((p, i) => <Padlock key={i} position={p} metal={i === 1 ? 'brass' : 'iron'} seal={i === 2} seed={i + 1} sway={shot === 2 ? (i === 0 ? 1.4 * k1 * Math.sin(t * 13) : i === 1 ? 1.4 * k2 * Math.sin(t * 12) : 0) : 0.3 * Math.sin(t + i)} />)}
        {shot === 1 && <HungKeys at={[0.085, 1.312, 1.4]} sway={11 * Math.sin((t - ta) * 5.2) * Math.exp(-(t - ta) * 0.7)} />}
        {shot === 2 && <Key size="small" position={[GL[0][0] + KH[0], GL[0][1] + KH[1], GL[0][2] + KH[2]]} insert={k1} sag={10 * k1} jiggle={wr(tr - 0.25, tr + 0.35)} t={t} gap={0.09} />}
        {shot === 2 && <Key size="small" position={[GL[1][0] + KH[0], GL[1][1] + KH[1] - 4.9 * drop * drop, GL[1][2] + KH[2] + 0.12 * drop]} rotation={[drop * 5, drop * 2, 0]} insert={k2} sag={10 * k2} jiggle={wr(tr + 1.2, tn + 0.82)} t={t + 3} gap={0.09} />}
        <Dust t={t} light={lamp} centre={[0.2, 1.2, 0.75]} size={[1.2, 1, 0.4]} count={70} mote={0.003} reach={0.9} />
      </Stage3D>
      <Scrim side="L" k={0.85} w={58} />
      <Box x={110} y={140}>
        {stat('three', '3', 'తాళాలు', C.cream)}
        {stat('two', '2', 'తాళం చెవులు', C.goldHi, 0.25)}
        {stat('none', '0', 'సరిపోయినవి', '#FF7A62', 0.64)}
      </Box>
    </>
  );
};

// ════════════════════════════════════════════════════════════════ p3  three sayings, over the dark room
const wardrobe = () => TREASURY.containers.map((s, i) => {
  const K = { woodCupboard: WoodCupboard, steelCupboard: SteelCupboard, woodChest: WoodChest, ironChest: IronChest }[s.kind];
  return <K key={i} position={s.pos} rotation={[0, s.rot * RAD, 0]} seed={i + 1} locked={i === 6} />;
});
const DashFrame: React.FC<{ o: number }> = ({ o }) => {
  const m = React.useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffdc8c', transparent: true, depthWrite: false, toneMapped: false }), []);
  m.opacity = o;
  if (o <= 0) return null;
  const items: { p: V3; r: number }[] = [];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) items.push({ p: [-0.75 + i * 0.3, 0.012, s * 0.45], r: 0 });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) items.push({ p: [s * 0.9, 0.012, -0.3 + i * 0.2], r: Math.PI / 2 });
  return <>{items.map((q, i) => <mesh key={i} position={q.p} rotation={[-Math.PI / 2, 0, q.r]} material={m}><planeGeometry args={[q.r ? 0.13 : 0.2, 0.04]} /></mesh>)}</>;
};
const sayings: Scene = (sp) => {
  const { t, on } = sp; const tu = at(sp, 'under', 4), ti = at(sp, 'inside', 7);
  const cam = handheld(camPath([
    { t: -1, pos: [1.5, 1.6, -0.8], look: [-1.3, 1.25, -4], fov: 52 },
    { t: tu - 0.1, pos: [0.95, 1.6, -0.75], look: [-0.7, 1.0, -3.6], fov: 50 },
    { t: tu + 1.1, pos: [0.75, 1.75, -0.8], look: [-0.25, -0.35, -2.7], fov: 48 },
    { t: ti - 0.1, pos: [0.5, 1.7, -1.0], look: [-0.15, -0.3, -2.7], fov: 48 },
    { t: ti + 1.2, pos: [0.35, 1.45, -1.55], look: [1.95, -0.12, -2.7], fov: 46 },
    { t: 12, pos: [0.5, 1.4, -1.75], look: [1.98, -0.1, -2.65], fov: 42 },
  ], t), t, 0.8);
  const card = (k: string, icon: 'snake' | 'tunnel' | 'jewel', l1: string, l2: string, tagCue: string, tag: string | undefined, i: number) => {
    const p = on(k, 0.5); if (p <= 0) return null;
    return (
      <Paper x={64 + i * 604} y={602 + 5 * Math.sin(t * 0.9 + i * 1.7)} w={584} h={344} p={p} rot={[-1, 0.5, -0.5][i]} pad="26px 32px">
        <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
          <QIcon k={icon} s={122} c={C.redDeep} w={4} />
          <div><Hd s={62} c={C.ink} style={{ lineHeight: 1.22, whiteSpace: 'nowrap' }}>{l1}</Hd><Hd s={62} c={C.ink} style={{ lineHeight: 1.22, whiteSpace: 'nowrap' }}>{l2}</Hd></div>
        </div>
        <div style={{ position: 'absolute', left: 34, bottom: 24 }}><Tag k="bel" s={44} label={tag} p={on(tagCue)} /></div>
      </Paper>
    );
  };
  return (
    <>
      <Stage3D cam={cam} q={0.55} shadows {...TREASURY_STAGE} exposure={1.15}>
        <Treasury t={t} lamp={0.85} corridor={false} outerLamp={0} gate={0} />
        {wardrobe()}
        <LampLight pos={[0.75, 1.15, -1.75]} t={t} intensity={0.5 * ss(ti - 0.1, ti + 1.2, t)} flame={false} halo={0} />
        <group position={[0.12, 0, -2.85]}><DashFrame o={on('tunnel', 0.7) * (1 - on('inside', 0.5)) * (0.65 + 0.25 * Math.sin(t * 4))} /></group>
      </Stage3D>
      <Scrim side="B" k={0.75} w={62} />
      {card('snake', 'snake', 'పాములు కాపలా', 'కాస్తాయి', 'bel', undefined, 0)}
      {card('tunnel', 'tunnel', 'కింద రహస్య', 'సొరంగం ఉంది', 'said1', 'అంటారు', 1)}
      {card('jewel', 'jewel', 'లోపలి నగలు', 'మాయమయ్యాయి', 'said2', 'అంటారు', 2)}
    </>
  );
};

// ════════════════════════════════════════════════════════════════ p4  the four-question board
/** The small date line and the colour bar of a board row in its first state, laid out exactly as in QBoard: they fade out when the row changes. */
const OldNote: React.FC<{ row: number; o: number; children: string }> = ({ row, o, children }) => (
  <Box x={212} y={298 + row * 150 + Math.max(0, row - 1) * 1.5} w={1100} h={150} style={{ opacity: o }}>
    <div style={{ position: 'absolute', left: 0, top: row ? 1.5 : 0, width: 12, height: 150, background: C.bel, borderTopLeftRadius: row ? 0 : 20 }} />
    <div style={{ position: 'absolute', left: 232, top: row ? 1.5 : 0, height: 150, display: 'flex', alignItems: 'center' }}>
      <div>
        <div style={{ fontFamily: FONT.head, fontSize: 62 * 0.8, lineHeight: 1.3, whiteSpace: 'nowrap', marginTop: 2, visibility: 'hidden' }}>ప్ర</div>
        <div style={{ fontFamily: FONT.ui, fontWeight: 500, fontSize: 29, color: 'rgba(255,246,226,0.8)', lineHeight: 1.3, whiteSpace: 'nowrap', marginTop: 15 }}>{children}</div>
      </div>
    </div>
  </Box>
);
const board: Scene = (sp) => {
  const { t, d, T, on } = sp; const four = on('fourth', 0.6);
  const row4 = clamp((four - 0.25) / 0.65);                                         // the fourth row comes in once its cover hides the question
  const oldNotes = on('both') > 0 ? 1 - on('both', 0.25) : 0, lit3 = four > 0 ? 1 - smooth(on('fourth', 0.3)) : 0;
  const third = on('third'), oldNote3 = third > 0 ? 1 - on('third', 0.25) : 0, lit12 = third > 0 ? 1 - smooth(on('third', 0.3)) : 0;
  // the old heading fades out before the new one fades in, in the same place
  const head = <><span style={{ position: 'absolute', opacity: 1 - clamp(four / 0.35) }}>మూడు మాటలు</span><span style={{ opacity: clamp((four - 0.35) / 0.45) }}>నాలుగు ప్రశ్నలు</span></>;
  const row3: React.ComponentProps<typeof QBoard>['rows'][number] = { s: 'count', from: 'bel', fromText: 'అంటారు', note: 'జనం అంటున్న మాట', p: on('third', 0.9) };
  const rows12: React.ComponentProps<typeof QBoard>['rows'] = [
    { s: 'off', from: 'bel', note: 'భక్తుల నమ్మకం', p: on('both', 0.9) },
    { s: 'off', from: 'bel', fromText: 'అంటారు', note: 'జనం అంటున్న మాట', p: on('both', 0.9, 0.35) },
  ];
  const z = 1 + 0.025 * (t / d) + 0.02 * smooth(four);
  return (
    <>
      <Ground t={T} tone="teak" lx={0.3 + 0.3 * (t / d)} ly={0.25} dust={46} />
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: '50% 60%' }}>
        <QBoard t={T} y={176} p={clamp(t / 0.6)} title={head as unknown as string}
          rp={[clamp((t - 0.2) / 0.5), clamp((t - 0.45) / 0.5), clamp((t - 0.7) / 0.5), row4]}
          focus={four > 0 ? 3 : on('third') > 0 ? 2 : undefined}
          rows={on('both') > 0 ? [
            ...rows12,
            on('third') > 0 ? row3 : { s: 'bel', text: 'అంటారు', note: 'తేదీలు: 1978 · 2026' },
            { s: 'none', from: 'open', p: on('none', 0.9) },
          ] : [
            { s: 'bel', note: 'తేదీలు: 2018 · 2024', p: on('dates', 0.8, -0.5) },
            { s: 'bel', text: 'అంటారు', note: 'తేదీలు: 2024 · 2025', p: on('dates', 0.8, -0.25) },
            { s: 'bel', text: 'అంటారు', note: 'తేదీలు: 1978 · 2026', p: on('dates', 0.8) },
            { s: 'open' },
          ]} />
        {oldNotes > 0 && <><OldNote row={0} o={oldNotes}>తేదీలు: 2018 · 2024</OldNote><OldNote row={1} o={oldNotes}>తేదీలు: 2024 · 2025</OldNote></>}
        {/* the first two rows, still lit, fade to their dim state when the third one takes over */}
        {lit12 > 0 && <AbsoluteFill style={{ opacity: lit12, clipPath: 'inset(298px 208px 480.5px 208px)' }}><QBoard t={T} y={176} title=" " rows={[...rows12, { s: 'open' }, { s: 'open' }]} /></AbsoluteFill>}
        {oldNote3 > 0 && <OldNote row={2} o={oldNote3}>తేదీలు: 1978 · 2026</OldNote>}
        {/* the third row, still lit, fades to its dim state */}
        {lit3 > 0 && <AbsoluteFill style={{ opacity: lit3, clipPath: 'inset(599px 208px 329px 208px)' }}><QBoard t={T} y={176} title=" " focus={2} rows={[{ s: 'off' }, { s: 'off' }, row3, { s: 'open' }]} /></AbsoluteFill>}
        {/* the question itself stays covered until the key close-up asks it */}
        {four > 0 && <Box x={432} y={776} w={670} h={96} style={{ opacity: clamp(four * 4), transform: `translateX(${(1 - easeOut(row4)) * -40}px)`, boxSizing: 'border-box', borderRadius: 16, background: '#3a2616', border: '3px dashed rgba(231,178,74,0.6)', display: 'flex', alignItems: 'center', paddingLeft: 34 }}><Hd s={58} c={C.goldHi} style={{ marginTop: 12, whiteSpace: 'nowrap' }}>నాలుగో ప్రశ్న</Hd></Box>}
        <Box x={1130} y={196}><Stamp low p={Math.min(on('dates', 0.3), 1 - four * 1.5)} s={56} rot={-4} c={C.rec}>తేదీలతో సరిచూద్దాం</Stamp></Box>
      </AbsoluteFill>
    </>
  );
};
const where: Scene = (sp) => {
  const { t, d, on } = sp;
  const cam = handheld(camPath([{ t: -1, pos: [0.04, 1.27, 0.34], look: [-0.04, 1.262, 0], fov: 30 }, { t: d + 1.2, pos: [-0.02, 1.262, 0.255], look: [-0.043, 1.262, 0], fov: 30 }], t), t, 0.25);
  return (
    <>
      <Stage3D cam={cam} q={0.65} shadows exposure={1.15} envIntensity={0.8} envRot={t * 14}>
        <LampLight pos={[-0.3, 1.45, 0.42]} t={t} intensity={0.24} flame={false} halo={0} castShadow />
        <Panel3 size={[3, 2]} mat="stoneBlock" position={[0, 1.2, -0.3]} receiveShadow />
        <HungKeys at={[0.02, 1.3, 0]} sway={13 * Math.sin(t * 3.4 + 0.6) * Math.exp(-t * 0.25)} />
      </Stage3D>
      <Scrim side="L" k={0.8} w={62} />
      <Box x={110} y={360}>
        <Rv p={clamp(t / 0.4)}><Hd s={128} style={{ ...light, whiteSpace: 'nowrap' }}>ఆ తాళం చెవులు</Hd></Rv>
        <Rv p={on('q', 0.35)}><Hd s={200} c={C.goldHi} style={{ ...light, lineHeight: 1.2, whiteSpace: 'nowrap' }}>ఏమయ్యాయి?</Hd></Rv>
      </Box>
    </>
  );
};

// ════════════════════════════════════════════════════════════════ p5  our sources
const SRC5: { k: string; ic: 'book' | 'doc' | 'news' | 'lock' | 'lamp'; a: string; b: string; sub: string; n?: string; slot?: number }[] = [
  { k: 's1', ic: 'book', a: 'ఆలయ', b: 'నిబంధనలు', sub: '1960' },
  { k: 's2', ic: 'doc', a: 'కోర్టు', b: 'ఆదేశాలు', sub: 'ఒడిశా హైకోర్టు', n: 'n2', slot: 1 },
  { k: 's3', ic: 'doc', a: 'శాసనసభ', b: 'సమాధానాలు', sub: 'ఒడిశా శాసనసభ', n: 'n3', slot: 0 },
  { k: 's4', ic: 'doc', a: 'పురావస్తు శాఖ', b: 'ప్రకటనలు', sub: 'కేంద్ర పురావస్తు శాఖ', n: 'n4', slot: 2 },
  { k: 's5', ic: 'news', a: 'ఆనాటి', b: 'వార్తలు', sub: 'పత్రికలు, వార్తా సంస్థలు' },
];
const sources: Scene = (sp) => {
  const { t, d, on } = sp;
  const h = on('these', 0.8); const g = smooth(h);
  const head = on('s1', 0.5);
  return (
    <>
      <Art id="04_record_room" from={[0.42, 0.5, 1.06]} to={[0.6, 0.55, 1.28]} u={t / d} dim={0.5 + 0.12 * g} vig={0.5} />
      {head < 1 && (
        <Box x={0} y={330} w={1920} style={{ textAlign: 'center', opacity: 1 - head * 1.4, transform: `translateY(${-head * 60}px)` }}>
          <Rv p={clamp((t - 0.2) / 0.5)}><Hd s={70} style={light}>ఈ వీడియోలో</Hd></Rv>
          <Rv p={on('guess', 0.35)}>
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <Hd s={230} c={C.goldHi} style={{ ...light, lineHeight: 1.25 }}>ఊహలు</Hd>
              <div style={{ position: 'absolute', left: -30, top: '50%', height: 20, borderRadius: 10, width: `calc(${easeOut(on('no', 0.4)) * 100}% + ${60 * on('no', 0.4)}px)`, background: C.red, transform: 'rotate(-5deg)', opacity: on('no', 0.1) }} />
            </div>
          </Rv>
        </Box>
      )}
      <Box x={0} y={lerp(150, 128, g)} w={1920} style={{ textAlign: 'center' }}>
        <Rv p={on('s1', 0.5)}><Hd s={92} style={{ ...light, lineHeight: 1.25, opacity: h > 0.5 ? clamp((h - 0.5) / 0.3) : 1 - clamp((h - 0.22) / 0.26) }}>{h > 0.5 ? 'ఈ మూడింటిని ఇలా చదివాం' : <>మా <span style={{ color: C.goldHi }}>ఆధారాలు</span></>}</Hd></Rv>
      </Box>
      {/* the newspaper page the three were read in */}
      {g > 0 && (
        <Paper x={250} y={300} w={1420} h={640} p={h} pad="26px 46px" rot={0.4}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22, borderBottom: `4px double ${C.ink}`, paddingBottom: 6 }}><Icon k="news" s={56} /><Hd s={54} c={C.ink} style={{ marginTop: 8 }}>వార్తా పత్రిక</Hd>
            <div style={{ flex: 1 }}>{[0, 1].map((i) => <div key={i} style={{ height: 7, margin: '9px 0', background: 'rgba(42,26,14,0.22)', width: i ? '70%' : '100%' }} />)}</div></div>
          <div style={{ position: 'absolute', left: 46, right: 46, bottom: 30 }}>{[0, 1, 2].map((i) => <div key={i} style={{ height: 8, margin: '12px 0', background: 'rgba(42,26,14,0.18)', width: `${[100, 94, 58][i]}%` }} />)}</div>
        </Paper>
      )}
      {SRC5.map((c, i) => {
        const p = on(c.k, 0.55); if (p <= 0) return null;
        const keep = c.slot !== undefined; const m = keep ? smooth(clamp(on(c.n!, 0.7, -0.05))) : g;
        if (!keep && g >= 1) return null;
        const x0 = 72 + i * 358, y0 = 372 + (i % 2) * 34 + 6 * Math.sin(t * 0.8 + i);
        const waitY = keep ? y0 + g * (690 - (i % 2) * 34 + 60) : y0 + g * 800;                       // leave the frame, come back into the page one by one
        const inPage = keep && g > 0; const sx = 308 + (c.slot ?? 0) * 446;
        const x = inPage && m > 0 ? sx : x0, y = inPage && m > 0 ? lerp(980, 436, easeOut(m)) : waitY;
        const lit = keep ? on('press', 0.6) : 0;
        return (
          <div key={c.k} style={{ position: 'absolute', left: x, top: y, width: inPage && m > 0 ? 412 : 344, height: inPage && m > 0 ? 350 : 440, transform: `translateY(${(1 - easeOut(p)) * -260}px) rotate(${(inPage && m > 0 ? [-0.8, 0.6, -0.4][c.slot ?? 0] : [-1.6, 1, -0.7, 1.4, -1][i]) + (1 - easeOut(p)) * 8}deg)`, opacity: clamp(p * 2) }}>
            <Paper x={0} y={0} w={inPage && m > 0 ? 412 : 344} h={inPage && m > 0 ? 350 : 440} pad="26px 24px" style={inPage && m > 0 ? { background: '#fffaf0', boxShadow: `0 10px 26px rgba(0,0,0,0.35), 0 0 0 ${5 * lit}px ${C.gold}` } : undefined}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ height: inPage && m > 0 ? 84 : 128, display: 'flex', justifyContent: 'center', alignItems: 'center' }}><Icon k={c.ic} s={inPage && m > 0 ? 80 : 112} c={C.red} /></div>
                {inPage && m > 0 && c.k === 's2' ? <Hd s={50} c={C.ink} style={{ lineHeight: 1.25 }}>కొన్ని కోర్టు</Hd> : <Hd s={50} c={C.ink} style={{ lineHeight: 1.25, whiteSpace: 'nowrap' }}>{c.a}</Hd>}
                <Hd s={50} c={C.ink} style={{ lineHeight: 1.25, whiteSpace: 'nowrap' }}>{c.k === 's4' && inPage ? 'ప్రకటన' : c.b}</Hd>
                <Ui s={32} c={C.inkSoft} w={500} style={{ marginTop: 20, whiteSpace: 'nowrap' }}>{c.sub}</Ui>
              </div>
            </Paper>
          </div>
        );
      })}
      <Box x={0} y={806} w={1920} style={{ textAlign: 'center' }}><Stamp low p={on('press', 0.35, 0.25)} s={66} rot={-3}>పత్రికల్లో వచ్చిన రూపంలోనే చదివాం</Stamp></Box>
    </>
  );
};

// the three claim tags, each with an example from this film
const tags: Scene = (sp) => {
  const { t, d, T, on } = sp; const sep = smooth(on('sep', 0.7));
  const col = (i: number, k: 'bel' | 'rec' | 'unk', c: string, ic: React.ReactNode, q: string[], ) => {
    const p = on(k, 0.45); const gap = lerp(12, 44, sep); const w = 552; const x = 960 - (w * 3 + gap * 2) / 2 + i * (w + gap);
    return (
      <Box key={k} x={x} y={296} w={w} h={590} style={{ opacity: clamp(p * 1.7), transform: `translateY(${(1 - easeOut(p)) * 70 + 5 * Math.sin(T * 0.9 + i)}px)`, borderRadius: 20, overflow: 'hidden', background: `linear-gradient(180deg, ${C.paper}, ${C.paper2})`, boxShadow: '0 30px 70px rgba(0,0,0,0.55)' }}>
        <div style={{ height: 20, background: c }} />
        <div style={{ padding: '34px 26px', textAlign: 'center' }}>
          <Tag k={k} s={50} p={p} style={{ transformOrigin: '50% 50%' }} />
          <div style={{ display: 'flex', justifyContent: 'center', margin: '42px 0 24px' }}>{ic}</div>
          {q.map((s) => <Hd key={s} s={54} c={C.ink} style={{ lineHeight: 1.3, whiteSpace: 'nowrap' }}>{s}</Hd>)}
        </div>
      </Box>
    );
  };
  return (
    <>
      <Ground t={T} tone="desk" lx={0.7} ly={0.2} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.02 * (t / d)})` }}>
        <Box x={0} y={140} w={1920} style={{ textAlign: 'center' }}><Rv p={clamp(t / 0.4)}><Hd s={88} style={light}>ప్రతి మాటకూ ఒక గుర్తు</Hd></Rv></Box>
        {col(0, 'bel', C.bel, <QIcon k="snake" s={140} c={C.bel} w={4} />, ['పాములు', 'కాపలా కాస్తాయి'])}
        {col(1, 'rec', C.rec, <Icon k="lock" s={140} c={C.rec} />, ['2024 జూలై 14న', '3 తాళాలు'])}
        {col(2, 'unk', C.unk, <QIcon k="key" s={140} c={C.unk} w={4} />, ['తాళం చెవులు', 'ఏమయ్యాయి?'])}
      </AbsoluteFill>
    </>
  );
};

const unseen: Scene = (sp) => {
  const { t, d, on } = sp; const e = clamp(t / 0.55);
  return (
    <>
      <Art id="04_record_room" from={[0.66, 0.6, 1.2]} to={[0.72, 0.66, 1.33]} u={t / d} dim={0.28} scrim="L" />
      <Paper x={110} y={140} w={860} h={800} p={e} rot={-1.4 + 0.5 * (t / d)} from="L" pad="50px 60px">
        <Hd s={74} c={C.ink} style={{ lineHeight: 1.3 }}>మేము చూడలేకపోయిన పత్రం</Hd>
        <div style={{ marginTop: 26 }}>{[100, 92, 97, 60].map((w, i) => <div key={i} style={{ height: 38, width: `${w * easeOut(clamp((t - 0.35 - i * 0.12) / 0.5))}%`, borderBottom: '5px dashed rgba(42,26,14,0.32)', marginBottom: 26 }} />)}</div>
        <div style={{ position: 'absolute', left: 60, bottom: 74 }}><Stamp p={on('say', 0.3)} s={84} rot={-5}>మేము చూడలేదు</Stamp></div>
      </Paper>
      <Box x={1060} y={170}><Rv p={on('say', 0.45, 0.2)}><Hd s={96} style={{ lineHeight: 1.3, whiteSpace: 'nowrap', background: DARK, border: '1.5px solid rgba(231,178,74,0.6)', borderRadius: 22, padding: '18px 44px 0' }}>ఆ మాటా <span style={{ color: C.goldHi }}>చెబుతాం</span></Hd></Rv></Box>
    </>
  );
};

// ════════════════════════════════════════════════════════════════ p6  the room is our own model: built up from the reports' descriptions
const EdgeBox: React.FC<{ size: V3; o: number }> = ({ size, o }) => {
  const g = React.useMemo(() => new THREE.EdgesGeometry(boxGeo(size[0], size[1], size[2])), [size]);
  const m = React.useMemo(() => new THREE.LineBasicMaterial({ color: '#ffcf70', transparent: true, toneMapped: false }), []);
  m.opacity = o;
  return o <= 0 ? null : <lineSegments geometry={g} material={m} position={[0, size[1] / 2 + 0.01, 0]} />;
};
/** Shows its children only below height `h` (metres): the piece is built up in place, inside its wire frame. The shared materials
 *  are copied (with their shader patch) because the cut belongs to this piece alone. */
const BuildUp: React.FC<{ h: number; children: React.ReactNode }> = ({ h, children }) => {
  const g = React.useRef<THREE.Group>(null); const gl = useThree((q) => q.gl);
  const plane = React.useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), []);
  plane.constant = h;
  React.useLayoutEffect(() => {
    gl.localClippingEnabled = true;
    const seen = new Map<THREE.Material, THREE.Material>();
    const cut = (m: THREE.Material) => {
      if (m.clippingPlanes?.includes(plane)) return m;
      let c = seen.get(m);
      if (!c) { c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.clippingPlanes = [plane]; c.clipShadows = true; seen.set(m, c); }
      return c;
    };
    g.current?.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) q.material = Array.isArray(q.material) ? q.material.map(cut) : cut(q.material); });
  }, [gl, plane]);
  return <group ref={g} visible={h > 0}>{children}</group>;
};
const model: Scene = (sp) => {
  const { t, on } = sp;
  const tn = at(sp, 'news', 3.5), tm = at(sp, 'made', 5.5);
  const cam = handheld(camPath([
    { t: -1.5, pos: [2.0, 1.9, -0.75], look: [-0.9, 0.95, -4], fov: 60 },
    { t: 5, pos: [0.95, 1.75, -0.72], look: [-0.35, 0.85, -4], fov: 60 },
    { t: 11, pos: [-0.55, 1.6, -0.7], look: [0.25, 0.8, -4], fov: 58 },
  ], t), t, 0.7);
  const order = [0, 1, 2, 3, 4, 5, 6];
  const big = Math.min(on('sample', 0.4), 1); const fly = smooth(on('real', 0.6, 0.75));
  const names: [string, string, number][] = [['3', 'చెక్క బీరువాలు', 0], ['1', 'ఉక్కు బీరువా', 3], ['2', 'చెక్క పెట్టెలు', 4], ['1', 'ఇనుప పెట్టె', 6]];
  const drop = (i: number) => tn - 0.1 + i * ((tm - 0.1 - tn) / 7);
  return (
    <>
      <Stage3D cam={cam} q={0.6} shadows {...TREASURY_STAGE} exposure={1.4}>
        <Treasury t={t} lamp={1} corridor={false} outerLamp={0} />
        {order.map((i) => {
          const s = TREASURY.containers[i]; const K = { woodCupboard: WoodCupboard, steelCupboard: SteelCupboard, woodChest: WoodChest, ironChest: IronChest }[s.kind];
          const f = drop(i), size = BOX[s.kind], u = ss(f, f + 0.75, t);
          return (
            <group key={i} position={s.pos} rotation={[0, s.rot * RAD, 0]}>
              <EdgeBox size={size} o={ss(0.9 + i * 0.25, 1.3 + i * 0.25, t) * (1 - ss(f + 0.65, f + 1.1, t))} />
              <BuildUp h={u * (size[1] + 0.06)}><K seed={i + 1} /></BuildUp>
              {u > 0 && u < 1 && <group position={[0, u * size[1], 0]}><EdgeBox size={[size[0], 0.004, size[2]]} o={0.9} /></group>}
            </group>
          );
        })}
      </Stage3D>
      <Scrim side="B" k={0.6 * (1 - big)} w={40} />
      {/* what the reports describe */}
      <Box x={90} y={822} style={{ display: 'flex', gap: 20, opacity: 1 - clamp(big * 1.5) }}>
        {names.map(([n, s, i]) => <Chip key={s} p={clamp((t - drop(i) - 0.2) / 0.4)} s={48} hold><span style={{ color: C.goldHi, fontFamily: FONT.head, fontSize: 60, marginRight: 14 }}>{n}</span>{s}</Chip>)}
      </Box>
      <Box x={90} y={730}><Rv p={Math.min(on('news', 0.5), 1 - big)}><Ui s={50} c={C.cream} style={light}>వార్తల్లోని వర్ణనలను బట్టి</Ui></Rv></Box>
      {big > 0 && fly < 1 && (
        <>
          <AbsoluteFill style={{ background: 'rgba(10,5,2,0.45)', opacity: big * (1 - fly) }} />
          <div style={{ position: 'absolute', left: lerp(960, 1688, fly), top: lerp(540, 62, fly), transform: `translate(-50%,-50%) scale(${(0.8 + 0.2 * backOut(big)) * lerp(1, 0.17, fly)})`, opacity: clamp(big * 2) * (1 - clamp((fly - 0.85) / 0.15)), background: 'rgba(24,14,8,0.92)', border: `5px solid ${C.gold}`, borderRadius: 60, padding: '44px 90px 30px', textAlign: 'center' }}>
            <Hd s={150} c={C.goldHi} style={{ lineHeight: 1.3, whiteSpace: 'nowrap' }}>నమూనా చిత్రం</Hd>
            <Rv p={on('real', 0.35)} hold><Hd s={92} style={{ lineHeight: 1.3, whiteSpace: 'nowrap' }}>నిజమైన ఫోటో కాదు</Hd></Rv>
          </div>
        </>
      )}
    </>
  );
};

// ════════════════════════════════════════════════════════════════ p7  the map (coast: Natural Earth 1:10m, simplified; 118 px per degree of latitude)
const PURI: [number, number] = [1335, 188];
const PLACES: { k: string; n: string; sub: string; p: [number, number]; lx: number; ly: number; a: 'start' | 'end' }[] = [
  { k: 'raj', n: 'రాజమహేంద్రవరం', sub: 'గజపతి పాలనలో', p: [880, 519], lx: 30, ly: 12, a: 'start' },
  { k: 'kon', n: 'కొండవీడు', sub: 'గజపతి పాలనలో', p: [706, 607], lx: 28, ly: 112, a: 'start' },
  { k: 'sri', n: 'శ్రీశైలం', sub: 'గజపతి కానుకలు', p: [550, 629], lx: -30, ly: 26, a: 'end' },
  { k: 'tir', n: 'తిరుపతి', sub: 'నగల నిపుణుడు', p: [612, 917], lx: -30, ly: 6, a: 'end' },
  { k: 'hyd', n: 'హైదరాబాద్', sub: 'రాడార్ పరీక్ష నిపుణులు', p: [507, 473], lx: -30, ly: 0, a: 'end' },
];
const map: Scene = (sp) => {
  const { t, d, T, on } = sp; const u = smooth(t / d);
  const s = lerp(0.92, 0.97, u); const ox = 110 - 40 * u, oy = 12 - 26 * u;
  const pin = (x: number, y: number, p: number, c: string, r = 11) => p <= 0 ? null : (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r + 34 * ((T * 0.7 + x * 0.01) % 1)} fill="none" stroke={c} strokeWidth={3} opacity={(1 - ((T * 0.7 + x * 0.01) % 1)) * 0.7 * p} />
      <g transform={`translate(0 ${(1 - backOut(p)) * -60})`} opacity={clamp(p * 2)}><path d="M0 0 C-7 -15 -20 -23 -20 -38 a20 20 0 0 1 40 0 C20 -23 7 -15 0 0 Z" fill={c} stroke="#fff6e2" strokeWidth={3} /><circle cy={-38} r={7} fill="#fff6e2" /></g>
    </g>
  );
  return (
    <AbsoluteFill style={{ background: '#17384a' }}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080">
        <defs>
          <linearGradient id="s01land" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ecd9ae" /><stop offset="1" stopColor="#d9bd84" /></linearGradient>
          <radialGradient id="s01sea" cx="0.75" cy="0.7" r="0.8"><stop offset="0" stopColor="#2b6476" /><stop offset="1" stopColor="#143444" /></radialGradient>
          <filter id="s01paper" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.018" numOctaves={4} seed={7} /><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.22  0 0 0 0 0.08  0 0 0 0.55 -0.12" /></filter>
        </defs>
        <rect width={1920} height={1080} fill="url(#s01sea)" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${980 + i * 45} ${520 + i * 80} q40 -16 80 0 t80 0 t80 0`} transform={`translate(${14 * Math.sin(T * 0.6 + i)} 0)`} fill="none" stroke="rgba(200,235,240,0.16)" strokeWidth={4} strokeLinecap="round" />)}
        <g transform={`translate(${ox} ${oy}) scale(${s})`}>
          {[46, 30, 15].map((w, i) => <path key={w} d={COAST} fill="none" stroke={`rgba(150,215,225,${[0.07, 0.1, 0.16][i]})`} strokeWidth={w} strokeLinejoin="round" />)}
          <path d={COAST} fill="url(#s01land)" stroke="#6d4a20" strokeWidth={3} strokeLinejoin="round" />
          {PLACES.map(({ k, p: [x, y] }) => {
            const q = on(k, 0.9, 0.1); if (q <= 0) return null;
            const mx = (x + PURI[0]) / 2 + 30, my = (y + PURI[1]) / 2 - 110;
            return <path key={k} d={`M${x} ${y} Q${mx} ${my} ${PURI[0]} ${PURI[1]}`} pathLength={100} fill="none" stroke={C.red} strokeWidth={4.5} strokeDasharray={`${easeOut(q) * 100} 200`} opacity={0.75} strokeLinecap="round" />;
          })}
          {pin(PURI[0], PURI[1], clamp((t - 0.4) / 0.5), C.gold, 14)}
          {PLACES.map((q) => <React.Fragment key={q.k}>{pin(q.p[0], q.p[1], on(q.k, 0.45), C.red)}</React.Fragment>)}
        </g>
        <rect width={1920} height={1080} filter="url(#s01paper)" opacity={0.35} />
      </svg>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 45% 50%, rgba(0,0,0,0) 55%, rgba(10,6,3,0.6) 100%)' }} />
      <Box x={1420} y={760}><Ui s={48} c="rgba(214,240,244,0.6)" w={500}>బంగాళాఖాతం</Ui></Box>
      <Box x={PURI[0] * s + ox + 40} y={PURI[1] * s + oy - 44}><Rv p={clamp((t - 0.5) / 0.5)} dx={-20} dy={0}><Hd s={86} c={C.goldHi} style={light}>పూరీ</Hd></Rv></Box>
      {PLACES.map((q) => {
        const p = on(q.k, 0.45); if (p <= 0) return null;
        const X = q.p[0] * s + ox + q.lx, Y = q.p[1] * s + oy + q.ly;
        return (
          <div key={q.k} style={{ position: 'absolute', top: Y - 62, ...(q.a === 'start' ? { left: X } : { right: 1920 - X }) }}>
            <Rv p={p} dx={q.a === 'start' ? -24 : 24} dy={0}><Hd s={60} c="#fff" style={{ background: 'rgba(126,23,16,0.94)', borderRadius: 12, padding: '1px 24px 9px', lineHeight: 1.3, whiteSpace: 'nowrap', boxShadow: '0 10px 26px rgba(0,0,0,0.45)', width: 'fit-content', marginLeft: q.a === 'end' ? 'auto' : 0 }}>{q.n}</Hd></Rv>
            {q.sub && <Rv p={on(q.k, 0.4, 0.3)} dy={-10}><Ui s={40} style={{ background: 'rgba(24,14,8,0.86)', color: C.goldHi, borderRadius: 10, padding: '6px 20px 0', whiteSpace: 'nowrap', width: 'fit-content', marginTop: 6, marginLeft: q.a === 'end' ? 'auto' : 0 }}>{q.sub}</Ui></Rv>}
          </div>
        );
      })}
      <Box x={1160} y={880}><Rv p={on('names', 0.5)}><Hd s={64} style={{ ...light, whiteSpace: 'nowrap' }}>తెలుగువాళ్లకు తెలిసిన పేర్లు</Hd></Rv></Box>
    </AbsoluteFill>
  );
};

// ════════════════════════════════════════════════════════════════ p8  bridge: the rule book and the lock on a desk
/** The Register drops its three loose pages in one frame, while they are still curled. This lets them sink flat into the left
 *  page first (u 0..1), so that nothing is seen when they go. Seen from behind, those pages lie in their own shadow: `lift` brings
 *  them up to the brightness of the page below, on a copy of the material (the right page uses the same one). Its last child is the hinge: the cover half, then the loose pages. */
const LIFT = 0.62;
const PagesSettle: React.FC<{ open: number; u: number; lift: number; children: React.ReactNode }> = ({ open, u, lift, children }) => {
  const g = React.useRef<THREE.Group>(null); const o = ss(0, 1, open);
  const own = React.useRef<THREE.MeshStandardMaterial | null>(null);
  React.useLayoutEffect(() => {
    const hinge = g.current?.children[0]?.children.slice(-1)[0];
    hinge?.children.slice(1).forEach((leaf) => {
      const page = leaf.children[0] as THREE.Mesh | undefined; if (!page) return;
      if (lift > 0 || own.current) {
        const m = page.material as THREE.MeshStandardMaterial;
        if (!own.current) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.emissive.set('#ffc484'); c.emissiveMap = m.map; own.current = c; }
        own.current.emissiveIntensity = LIFT * lift; page.material = own.current;
      }
      page.rotation.z = (o * Math.PI - leaf.rotation.z) * u; page.scale.y = mix(1, -0.05, u); page.position.y = 0.003 * u;
    });
  });
  return <group ref={g}>{children}</group>;
};
const bridge: Scene = (sp) => {
  const { t, d, on } = sp; const tr = at(sp, 'rule', 4.8); const open = ss(tr - 0.5, tr + 1.7, t);
  const cam = handheld(camPath([
    { t: -1.2, pos: [0.34, 0.27, 0.5], look: [0.05, 0.03, 0.03], fov: 34 },
    { t: tr - 0.6, pos: [0.12, 0.33, 0.6], look: [-0.05, 0.09, 0.02], fov: 42 },
    { t: d + 1, pos: [-0.14, 0.44, 0.62], look: [-0.13, 0.105, 0.0], fov: 45 },
  ], t), t, 0.3);
  return (
    <>
      <Stage3D cam={cam} q={0.65} shadows exposure={1.15} envIntensity={0.75} envRot={t * 6}>
        <LampLight pos={[0.34, 0.42, -0.02]} t={t} intensity={0.3} flame={false} halo={0} castShadow />
        <Panel3 size={[4, 2]} mat="plaster" position={[0, 0.8, -0.9]} receiveShadow />
        <Block size={[2.6, 0.05, 1.4]} mat="teak" r={0.006} position={[0, -0.0251, 0]} receiveShadow />
        <PagesSettle open={open} u={ss(tr + 0.9, tr + 1.42, t)} lift={ss(tr + 0.6, tr + 1.1, t)}><Register position={[-0.12, 0, -0.04]} rotation={[0, 0.12, 0]} open={open} /></PagesSettle>
        <Padlock hold="body" position={[0.17, 0.0265, 0.11]} rotation={[-Math.PI / 2, 0, -0.35]} />
        <Key at="centre" size="small" position={[0.05, 0.004, 0.2]} rotation={[0, -0.6, Math.PI / 2]} />
        <Key at="centre" size="small" position={[0.085, 0.004, 0.215]} rotation={[0, 0.25, Math.PI / 2]} />
      </Stage3D>
      <Scrim side="T" k={0.75} w={60} />
      <Box x={0} y={140} w={1920} style={{ textAlign: 'center' }}>
        <Rv p={on('first', 0.45)}><Hd s={104} style={{ ...light, lineHeight: 1.28, whiteSpace: 'nowrap' }}><span style={{ color: C.goldHi }}>ముందు:</span> ఈ ఖజానా ఎలాంటిది?</Hd></Rv>
        <Rv p={on('rule', 0.45)}><Hd s={104} style={{ ...light, lineHeight: 1.28, whiteSpace: 'nowrap' }}>దాని తాళాల నిబంధన ఏమిటి?</Hd></Rv>
      </Box>
    </>
  );
};

export const SCENES: Record<string, Scene> = { open, teams, locks, sayings, board, where, sources, tags, unseen, model, map, bridge };
export const META: Record<string, SceneMeta> = {
  open: { recon: true, src: 'ఆధారం: PTI, 2024 జూలై 14 · Deccan Chronicle, 2024 జూలై 14' },
  teams: { label: 'ఊహాచిత్రం', src: 'ఆధారం: OdishaBytes, 2024 జూలై 15' },
  locks: { recon: true, src: 'ఆధారం: PTI, 2024 జూలై 15' },
  sayings: { recon: true, src: 'ఆధారం: PTI, 2024 జూలై 14, 19 (భక్తులు, స్థానికుల నమ్మకాలు)' },
  board: {},
  where: { label: 'ఊహాచిత్రం' },
  sources: { label: 'చిత్రలేఖనం' },
  tags: {},
  unseen: { label: 'ఊహాచిత్రం' },
  model: { recon: true, src: 'వర్ణనల ఆధారం: OdishaTV, 2024 జూలై 18 (కమిటీ అధ్యక్షుడి మాటలు)' },
  map: { src: 'ఆధారం: ఆర్. సుబ్రహ్మణ్యం (1957) · ఒడిశా రివ్యూ (2022) · The Hans India, 2024 సెప్టెంబరు 25' },
  bridge: { label: 'ఊహాచిత్రం' },
};

// Natural Earth land, 1:10m (public domain), cut to 72-92 E, 11-24 N and simplified.
const COAST = 'M-226,-307 2031,-307 2031,3 2026,-7 2031,-12 2031,-29 2029,-36 2027,-34 2026,-37 2030,-47 2020,-46 2026,-57 2022,-55 2016,-87 2013,-85 2010,-92 2013,-100 2010,-107 2017,-110 2021,-121 2017,-114 2008,-106 2012,-100 2007,-99 2002,-119 1995,-134 1980,-153 1971,-161 1974,-178 1965,-160 1957,-162 1959,-159 1951,-158 1956,-156 1954,-153 1939,-157 1941,-153 1937,-152 1948,-146 1941,-135 1928,-135 1920,-151 1923,-140 1912,-140 1895,-158 1886,-182 1877,-196 1881,-220 1880,-227 1874,-229 1873,-242 1877,-246 1886,-248 1886,-252 1882,-254 1884,-249 1874,-247 1872,-255 1876,-260 1867,-255 1859,-258 1871,-252 1868,-234 1834,-244 1854,-227 1870,-224 1874,-218 1870,-198 1869,-202 1856,-195 1866,-177 1859,-175 1852,-165 1853,-161 1848,-161 1858,-159 1861,-155 1863,-143 1857,-139 1855,-129 1859,-139 1869,-137 1875,-113 1871,-99 1855,-80 1849,-83 1853,-94 1850,-105 1852,-92 1840,-69 1837,-56 1828,-48 1816,-51 1820,-63 1813,-54 1808,-55 1811,-67 1824,-84 1830,-85 1832,-94 1829,-86 1822,-84 1811,-70 1805,-71 1814,-90 1804,-76 1802,-68 1796,-77 1792,-103 1807,-129 1797,-117 1791,-120 1792,-111 1787,-102 1791,-82 1783,-80 1788,-75 1792,-57 1781,-51 1773,-51 1767,-53 1766,-62 1763,-55 1772,-45 1768,-41 1760,-42 1759,-35 1752,-49 1761,-84 1757,-95 1763,-110 1755,-95 1758,-84 1753,-69 1753,-81 1746,-106 1746,-83 1748,-87 1751,-80 1748,-74 1752,-66 1745,-54 1745,-45 1739,-37 1734,-42 1736,-59 1732,-68 1733,-58 1727,-48 1725,-50 1724,-35 1726,-33 1716,-30 1714,-49 1710,-46 1704,-49 1703,-71 1698,-87 1700,-64 1694,-60 1686,-64 1685,-69 1682,-67 1694,-53 1702,-26 1696,-28 1693,-24 1680,-30 1677,-43 1674,-36 1677,-28 1671,-26 1671,-34 1668,-29 1669,-20 1662,-19 1657,-35 1661,-65 1666,-73 1660,-79 1666,-86 1658,-80 1662,-75 1658,-64 1651,-64 1652,-84 1657,-93 1654,-95 1644,-53 1644,-43 1650,-45 1651,-41 1649,-35 1647,-36 1644,-19 1640,-21 1641,-16 1638,-15 1635,-18 1640,-30 1637,-40 1640,-47 1636,-65 1631,-26 1624,-24 1624,-35 1620,-34 1617,-38 1619,-30 1615,-25 1613,-43 1609,-47 1614,-20 1609,-18 1600,-31 1603,-46 1596,-66 1605,-80 1602,-91 1589,-99 1581,-99 1573,-120 1569,-121 1576,-100 1581,-95 1595,-92 1598,-81 1585,-73 1578,-54 1561,-39 1546,-30 1490,-18 1474,-9 1458,9 1449,27 1449,37 1463,70 1462,73 1453,73 1465,76 1467,81 1460,83 1466,86 1472,83 1439,107 1435,122 1443,119 1444,114 1446,116 1432,131 1439,128 1410,143 1407,154 1398,163 1402,165 1399,167 1385,157 1378,157 1371,148 1373,157 1396,169 1384,176 1296,205 1289,200 1306,195 1306,180 1291,177 1272,191 1257,213 1258,217 1253,221 1255,227 1268,218 1263,215 1269,211 1269,206 1276,207 1285,202 1287,207 1284,211 1274,212 1279,215 1306,202 1262,227 1218,269 1212,266 1212,275 1216,272 1212,280 1176,326 1166,336 1156,339 1159,342 1168,336 1145,357 1141,366 1103,385 1085,396 1069,413 1067,410 1067,417 1054,435 1049,438 1043,435 1049,441 1040,444 1043,449 1004,471 984,478 956,495 945,506 931,528 933,535 938,537 944,536 942,524 944,530 941,557 938,565 934,564 937,569 910,585 876,599 856,597 853,593 837,597 836,592 819,598 807,641 790,655 791,663 780,655 778,634 776,635 778,650 768,671 765,651 753,648 721,661 709,673 701,697 687,719 683,744 689,789 697,802 693,806 699,807 697,833 692,843 682,849 692,846 694,870 705,897 702,909 712,939 693,905 692,918 688,909 683,918 691,932 707,936 712,942 714,940 716,953 705,1019 697,1046 688,1066 671,1083 678,1081 661,1107 653,1136 649,1159 657,1182 649,1183 641,1192 650,1185 658,1187 660,1227 210,1227 196,1183 188,1173 182,1170 170,1141 148,1117 158,1119 157,1112 152,1115 147,1113 145,1108 150,1108 147,1104 143,1108 144,1113 135,1107 129,1080 125,1083 108,1046 93,1010 97,1012 106,1006 92,1008 88,981 78,946 77,936 80,942 75,917 83,914 78,907 75,913 69,893 56,870 48,845 49,842 57,844 47,838 40,814 44,819 48,817 40,806 38,811 34,811 33,804 38,801 31,801 29,788 25,786 22,789 11,780 13,775 18,776 27,770 23,767 13,773 4,764 4,756 -10,746 -4,737 -12,715 -24,707 -11,707 -4,711 -8,706 -23,702 -21,697 -14,695 -15,692 -24,697 -28,695 -30,685 -18,677 -31,682 -34,670 -40,668 -45,651 -57,638 -55,634 -62,630 -58,615 -62,618 -62,624 -64,611 -72,594 -69,590 -78,576 -78,571 -70,576 -77,566 -71,565 -78,561 -79,541 -82,534 -80,521 -84,515 -82,510 -92,483 -85,486 -94,473 -92,463 -99,454 -90,450 -99,445 -99,432 -112,400 -108,393 -112,397 -114,393 -117,378 -121,375 -120,367 -116,372 -107,374 -106,379 -105,369 -113,368 -123,359 -125,349 -123,339 -119,338 -111,346 -117,336 -123,335 -129,321 -129,308 -121,304 -113,315 -111,305 -115,303 -115,298 -119,300 -124,296 -120,289 -115,289 -118,287 -106,281 -114,283 -117,264 -120,279 -125,284 -126,280 -128,282 -133,295 -135,288 -139,289 -133,277 -133,263 -137,264 -132,253 -138,259 -137,246 -116,249 -110,259 -107,258 -114,248 -124,247 -131,242 -135,244 -140,238 -141,226 -126,220 -136,221 -142,215 -140,222 -144,220 -148,198 -144,200 -143,191 -149,195 -152,183 -140,140 -141,132 -126,102 -124,79 -119,76 -122,68 -126,70 -124,63 -131,67 -128,59 -131,55 -125,49 -132,50 -139,44 -130,42 -134,32 -142,33 -147,38 -145,28 -149,29 -150,35 -156,35 -143,24 -153,15 -156,17 -159,7 -153,4 -162,2 -141,-6 -142,-10 -160,-2 -156,-10 -133,-29 -125,-28 -98,-42 -121,-34 -165,-32 -162,-53 -156,-62 -148,-64 -143,-69 -155,-67 -164,-60 -169,-68 -165,-89 -156,-96 -141,-90 -134,-98 -124,-96 -122,-99 -123,-104 -140,-100 -161,-105 -173,-98 -173,-102 -181,-101 -181,-114 -189,-102 -195,-102 -199,-106 -209,-104 -204,-100 -199,-105 -199,-99 -191,-98 -191,-80 -197,-72 -206,-68 -215,-72 -211,-69 -217,-68 -214,-64 -222,-64 -208,-62 -207,-52 -219,-59 -214,-51 -226,-54 -226,-46 -207,-46 -192,-27 -201,-5 -214,10 -214,23 -226,31 -226,-307ZM1868,-146 1872,-161 1879,-164 1892,-132 1902,-122 1899,-89 1880,-70 1878,-73 1882,-83 1876,-74 1874,-76 1882,-104 1882,-123 1879,-135 1869,-142 1868,-146ZM1919,-85 1925,-93 1929,-117 1938,-109 1939,-98 1928,-83 1919,-85Z';
