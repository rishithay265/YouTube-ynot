import React from 'react';
import { Stage3D, camPath, clamp01, handheld, mix, ss, type Cam } from './base';
import { CANAL, CANAL_STAGE, CanalFields, DESK, DESK_STAGE, DeskTop, HALL_STAGE, PILLARED_HALL, PillaredHall, TREE_TANK, TreeTank, canalZ, treeTankStage } from './sets';
import { Diya, GoldCoin, Gong, KeyBunch, Ledger, MoneyBag, OldHundi, PalmLeafDeed, WeddingGoods, ringDown } from './props';

// Sets and props together, as the shots of SEGMENTS.md need them. Every position here was looked at in a still: copy from it.
// Gallery names start with "x-" (G-x-hundi-dark, ...). API and notes: research/tirumala/build-notes/KIT.md, "Sets and props together".

const go = (a: Cam, b: Cam, t: number, d = 7) => handheld(camPath([{ t: 0, ...a }, { t: d, ...b }], t), t, 0.4);
type Shot = React.FC<{ t: number }>;
const H = PILLARED_HALL;
export const GALLERY_COMBOS: Record<string, Shot> = {
  // p46-A: a dark shape against cold light
  'x-hundi-dark': ({ t }) => <Stage3D shadows {...HALL_STAGE} cam={go({ pos: [1.5, 1.35, 3.3], look: [0, 1.15, 0], fov: 42 }, { pos: [0.5, 1.3, 3.5], look: [0, 1.2, 0], fov: 40 }, t)}><PillaredHall t={t} hook={false} lamps={0.12} day={0} rim={1} haze={0.7} shadow="none" /><OldHundi hook={H.hook[1]} position={H.hundi} sway={0.5 * Math.sin(t)} /></Stage3D>,
  // p48-A: full light, down the cloth, then the two gongs
  'x-hundi-full': ({ t }) => <Stage3D shadows {...HALL_STAGE} cam={go({ pos: [0.75, 2.3, 2.3], look: [0, 1.9, 0], fov: 40 }, { pos: [0.2, 1.25, 3.7], look: [0, 0.95, -0.2], fov: 42 }, t, 5)}><PillaredHall t={t} hook={false} lamps={0.8} day={0.7} haze={0.5} /><OldHundi hook={H.hook[1]} position={H.hundi} sway={ringDown(t - 1, 1.2)} /><Gong position={H.gongLeft} rotation={[0, 0.3, 0]} swing={clamp01((t - 3) / 5)} /><Gong position={H.gongRight} rotation={[0, -0.3, 0]} swing={0} /></Stage3D>,
  // p65-B: low desk in front of the seat, open ledger, one lamp
  'x-reading': ({ t }) => { const [x, , z] = H.reader; return <Stage3D shadows {...HALL_STAGE} cam={go({ pos: [0.75, 1.0, -2.2], look: [0, 0.42, -3.7], fov: 36 }, { pos: [0.45, 0.85, -2.5], look: [0, 0.38, -3.65], fov: 34 }, t)}><PillaredHall t={t} day={0} lamps={0.35} haze={0.5} shadow="lamp" />
    <mesh position={[x, 0.15, z]} castShadow receiveShadow><boxGeometry args={[0.95, 0.3, 0.5]} /><meshStandardMaterial color="#4a2a16" roughness={0.6} /></mesh><mesh position={[x, 0.31, z]} castShadow receiveShadow><boxGeometry args={[1.03, 0.025, 0.56]} /><meshStandardMaterial color="#5c3620" roughness={0.5} /></mesh>
    <Ledger open={1} write={1} ribbon position={[x + 0.02, 0.323, z + 0.02]} /><Diya t={t} position={[x + 0.4, 0.323, z - 0.12]} /><pointLight position={[x + 0.36, 0.62, z + 0.02]} color="#ffb765" intensity={0.55} distance={3} decay={1.8} /></Stage3D>; },
  // p4-D: four things on one desk, left to right
  'x-desk-four': ({ t }) => { const u = ss(0, 8, t), x = mix(-0.62, 0.58, u), k = (a: number) => Math.exp(-(((x - a) / 0.26) ** 2)); return <Stage3D shadows {...DESK_STAGE} cam={handheld({ pos: [x + 0.06, 0.42, 0.86], look: [x, 0.05, 0.0], fov: 40 }, t, 0.3)}><DeskTop t={t} things={false} day={0.5} lamp={0.5} lampBody={false} lampAt={[0.78, 0, -0.18]} />
    <WeddingGoods n={8} scale={0.2} position={[-0.6, 0.002, 0.03]} glow={0.6} /><PalmLeafDeed position={[-0.12, 0.002, 0.13]} stylus={0} /><group position={[0.16, 0, -0.27]} scale={0.3}><OldHundi hook={1.62} /></group><Ledger open={ss(4.5, 6.5, t)} write={1} position={[0.56, 0.002, 0.09]} scale={0.8} /><Diya t={t} position={[0.8, 0.002, -0.16]} />
    {([[-0.6, 0.05], [-0.12, 0.13], [0.16, -0.2], [0.5, 0.09]] as const).map(([a, z]) => <pointLight key={a} position={[a, 0.42, z + 0.16]} color="#ffd59a" intensity={0.42 * k(a)} distance={1.1} decay={1.8} />)}</Stage3D>; },
  // p56-B: the ledger and the deed side by side in the same light
  'x-desk-two': ({ t }) => <Stage3D shadows {...DESK_STAGE} cam={go({ pos: [-0.2, 0.55, 0.78], look: [-0.16, 0, 0.05], fov: 42 }, { pos: [0.2, 0.55, 0.78], look: [0.14, 0, 0.05], fov: 42 }, t)}><DeskTop t={t} things={false} day={0.6} lamp={0.5} /><Ledger open={1} write={1} position={[-0.22, 0.002, 0.08]} scale={0.8} /><PalmLeafDeed position={[0.33, 0.002, 0.1]} rotation={[0, 0.06, 0]} /></Stage3D>,
  // p0-A: near darkness, the deed by one lamp
  'x-desk-deed': ({ t }) => <Stage3D shadows {...DESK_STAGE} cam={go({ pos: [0.12, 0.34, 0.6], look: [0.12, 0, 0.06], fov: 36 }, { pos: [0.16, 0.2, 0.42], look: [0.16, 0, 0.08], fov: 36 }, t)}><DeskTop t={t} things={false} day={0} lamp={1} shadow="lamp" lampAt={[0.44, 0, -0.1]} /><PalmLeafDeed write={ss(0, 7, t)} position={[0.2, 0.002, 0.1]} /></Stage3D>,
  // p47-A, B: the bag, and beyond it the closed ledger
  'x-desk-bag': ({ t }) => <Stage3D shadows {...DESK_STAGE} cam={go({ pos: [-0.25, 0.42, 0.72], look: [-0.2, 0.1, 0.02], fov: 36 }, { pos: [0.25, 0.4, 0.72], look: [0.22, 0.05, 0], fov: 38 }, t)}><DeskTop t={t} things={false} day={0.6} lamp={0.4} /><MoneyBag position={[-0.2, 0.002, 0.03]} tie={1} seal1={1} seal2={clamp01(t / 3)} /><Ledger position={[0.36, 0.002, -0.02]} rotation={[0, -0.12, 0]} /></Stage3D>,
  // p52-B: clean daylight, blank spread
  'x-desk-budget': ({ t }) => <Stage3D shadows {...DESK_STAGE} cam={go({ pos: [-0.06, 0.62, 0.74], look: [0, 0, 0.04], fov: 42 }, { pos: [0.08, 0.5, 0.64], look: [0.02, 0, 0.05], fov: 42 }, t)}><DeskTop t={t} era="modern" things={false} day={1} beam={0.3} /><Ledger open={ss(0.5, 3.5, t)} blank position={[0.12, 0.002, 0.06]} /></Stage3D>,
  // the deed and a lamp on the tree's platform
  'x-tree-deed': ({ t }) => <Stage3D shadows {...treeTankStage('night')} cam={go({ pos: [-14.05, 2.0, 0.95], look: [-15.12, 1.05, 0.78], fov: 32 }, { pos: [-14.25, 1.8, 0.9], look: [-15.14, 1.05, 0.8], fov: 30 }, t)}><TreeTank t={t} time="night" glow={0.6} mirror={false} /><PalmLeafDeed position={TREE_TANK.platformTop} rotation={[0, Math.PI / 2, 0]} /><Diya t={t} position={[-15.3, TREE_TANK.platformTop[1], 0.5]} /></Stage3D>,
  // p0-F: up the trunk at night and into the leaves
  'x-tree-rise': ({ t }) => <Stage3D shadows {...treeTankStage('night')} cam={go({ pos: [-12.4, 1.5, 1.6], look: [-17.0, 2.0, 0], fov: 46 }, { pos: [-13.4, 2.4, 1.9], look: [-17.0, 8.6, 0], fov: 50 }, t, 3.4)}><TreeTank t={t} time="night" glow={0.75} /></Stage3D>,
  // p38-A: an unstruck gold disc
  'x-coin-blank': ({ t }) => <Stage3D shadows {...DESK_STAGE} cam={handheld({ pos: [0, 0.09, 0.2], look: [0, 0.012, 0.06], fov: 26 }, t, 0.1)}><DeskTop t={t} things={false} day={0.12} lamp={1} shadow="lamp" lampBody={false} lampAt={[-0.16, 0, -0.02]} beam={0} /><GoldCoin kind="blank" position={[-0.024, 0.001, 0.06]} tilt={72} spin={-16 + 5 * t} /><GoldCoin kind="tanka" position={[0.03, 0.001, 0.07]} /></Stage3D>,
  // the key tray on the hall's side step; it needs its own small light
  'x-hall-keys': ({ t }) => <Stage3D shadows {...HALL_STAGE} cam={go({ pos: [2.5, 1.0, -0.4], look: [3.6, 0.5, -1.3], fov: 34 }, { pos: [2.7, 0.9, -0.6], look: [3.6, 0.5, -1.3], fov: 32 }, t)}><PillaredHall t={t} day={0.1} lamps={0.9} haze={0.4} shadow="lamp" /><KeyBunch position={H.step} rotation={[0, -Math.PI / 2 + 0.5, 0]} /><pointLight position={[H.step[0] - 0.45, H.step[1] + 0.6, H.step[2] + 0.4]} color="#ffcf90" intensity={1.6} distance={2.5} decay={1.8} /></Stage3D>,
  // p44-B, second half: a dry stretch further along the same canal, where the water arrives
  'x-canal-dry': ({ t }) => { const f = mix(0.3, 0.44, ss(0, 7, t)), q = CANAL.front(0.4); return <Stage3D shadows {...CANAL_STAGE} cam={go({ pos: [q[0] + 6.5, 3.6, canalZ(q[0] + 6.5) + 5.6], look: [q[0] - 1, -0.2, canalZ(q[0] - 1)], fov: 40 }, { pos: [q[0] + 7.5, 3.2, canalZ(q[0] + 7.5) + 5.2], look: [q[0] + 1, -0.2, canalZ(q[0] + 1)], fov: 40 }, t)}><CanalFields t={t} dig={1} flow={f} /></Stage3D>; },
};
