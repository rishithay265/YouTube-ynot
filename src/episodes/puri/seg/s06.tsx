import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import type { Scene, SceneMeta, SP } from '../shell';
import { since } from '../shell';
import { Art, Bd, Box, C, Chip, Counter, DateStamp, FONT, Ground, Hd, Icon, Lower, Paper, QBoard, QIcon, Quote, Rv, Stamp, Tag, Ui, backOut, clamp, easeOut, lerp, light, seeded, shadow, smooth } from '../kit';
import type { QRow } from '../kit';
import { Stage3D, camPath, handheld, mix, ss, LampLight } from '../three/base';
import { Treasury, TREASURY, TREASURY_STAGE } from '../three/sets';
import { IronChest, LacSeal, Padlock, SteelCupboard, WoodChest, WoodCupboard, keyholeAt } from '../three/props';

// Segment 06: paragraphs 49..56. Were there snakes? 14 July, 18 July, what the chairman said about the jewels and the tunnel.
//   python3 research/puri/build.py --seg 06
//   research/puri/stills.sh src/episodes/puri/entries/s06.entry.tsx PuriSeg <outDir> <t1,t2,...> 0.5

// ---------------------------------------------------------------- small drawings
/** A carved naga stone, like those under temple trees: two bodies that cross twice, tapering to the tail, with plain flat hoods, cut into a slab with an arched top. A carved motif, not an animal. */
const NAGA = (() => {
  const n = 90, TAU = Math.PI * 2;
  const at = (sg: number, u: number) => { const a = (30 + 19 * u) * Math.sin(Math.PI / 2 + u * TAU) * sg; return [150 + a, 592 - u * 352]; }; // u 0 = tail, 1 = neck
  const body = (sg: number) => { // a ribbon that grows from 5 to 34 wide
    const L: string[] = [], R: string[] = [];
    for (let i = 0; i <= n; i++) { const u = i / n, [x, y] = at(sg, u), [x2, y2] = at(sg, u + 0.004), l = Math.hypot(x2 - x, y2 - y), w = 2.5 + 14.5 * Math.pow(u, 0.6), nx = (-(y2 - y) / l) * w, ny = ((x2 - x) / l) * w; L.push(`${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`); R.unshift(`${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}`); }
    return `M${L.concat(R).join(' L')} Z`;
  };
  const mid = (sg: number) => Array.from({ length: n + 1 }, (_, i) => { const [x, y] = at(sg, i / n); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join(' ');
  return { a: body(1), b: body(-1), ma: mid(1), mb: mid(-1), neck: [at(1, 1), at(-1, 1)] };
})();
const NagaStone: React.FC<{ p: number; h?: number }> = ({ p, h = 660 }) => {
  const slab = 'M22 640 V170 C22 80 78 26 150 14 C222 26 278 80 278 170 V640 Z';
  const cut = { fill: 'url(#s06naga)', stroke: '#33261a', strokeWidth: 5, strokeLinejoin: 'round' as const };
  // a plain raised hood: narrow at the neck, wide above, a flat rounded top
  const hood = (x: number, y: number, a: number) => <g transform={`translate(${x} ${y}) rotate(${a}) scale(0.88 1)`}>
    <path d="M-16 14 C-18 -12 -46 -40 -46 -78 C-46 -112 -26 -126 0 -126 C26 -126 46 -112 46 -78 C46 -40 18 -12 16 14 Z" {...cut} />
    <path d="M-20 -30 Q0 -20 20 -30 M-29 -50 Q0 -38 29 -50 M-33 -70 Q0 -58 33 -70" fill="none" stroke="#4a3826" strokeWidth={4} strokeLinecap="round" opacity={0.7} /></g>;
  return (
    <svg width={(h * 300) / 660} height={h} viewBox="0 0 300 660" style={{ display: 'block', overflow: 'visible', opacity: clamp(p * 2.2), filter: 'drop-shadow(0 26px 34px rgba(0,0,0,0.65))' }}>
      <defs>
        <linearGradient id="s06slab" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8d7a62" /><stop offset="0.55" stopColor="#5f5040" /><stop offset="1" stopColor="#3a3025" /></linearGradient>
        <linearGradient id="s06naga" gradientUnits="userSpaceOnUse" x1="60" y1="60" x2="250" y2="600"><stop offset="0" stopColor="#d9bd8c" /><stop offset="0.5" stopColor="#ad9068" /><stop offset="1" stopColor="#7c6548" /></linearGradient>
        <filter id="s06grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves={4} seed={4} /><feColorMatrix type="matrix" values="0 0 0 0 0.06  0 0 0 0 0.04  0 0 0 0 0.02  0 0 0 1.7 -0.72" /><feComposite in2="SourceGraphic" operator="in" /></filter>
      </defs>
      <path d="M4 640 H296 V658 H4 Z" fill="#4a3d2f" stroke="#1d140c" strokeWidth={3} />
      <path d={slab} fill="url(#s06slab)" stroke="#1d140c" strokeWidth={4} />
      <path d="M44 618 V174 C44 98 90 52 150 40 C210 52 256 98 256 174 V618 Z" fill="rgba(20,12,6,0.42)" stroke="rgba(255,230,185,0.28)" strokeWidth={3} />
      <g opacity={smooth((p - 0.25) / 0.6)}>
        <path d={NAGA.a} {...cut} /><path d={NAGA.ma} fill="none" stroke="rgba(255,240,205,0.35)" strokeWidth={3} />
        <path d={NAGA.b} {...cut} /><path d={NAGA.mb} fill="none" stroke="rgba(255,240,205,0.35)" strokeWidth={3} />
        {/* the upper crossing: the first body passes over the second */}
        <clipPath id="s06over"><rect x={0} y={282} width={300} height={96} /></clipPath><g clipPath="url(#s06over)"><path d={NAGA.a} {...cut} /><path d={NAGA.ma} fill="none" stroke="rgba(255,240,205,0.35)" strokeWidth={3} /></g>
        {hood(NAGA.neck[1][0], NAGA.neck[1][1], -3)}{hood(NAGA.neck[0][0], NAGA.neck[0][1], 3)}
      </g>
      <path d={slab} fill="#000" filter="url(#s06grain)" opacity={0.8} />
    </svg>
  );
};
const Person: React.FC<{ s?: number; c: string; style?: React.CSSProperties }> = ({ s = 60, c, style }) => (
  <svg width={s} height={s * 1.25} viewBox="0 0 40 50" style={{ display: 'block', ...style }}><circle cx={20} cy={13} r={9.5} fill={c} /><path d="M3 49 C3 33 10 26 20 26 C30 26 37 33 37 49 Z" fill={c} /></svg>
);
const Clock: React.FC<{ h: number; m: number; s?: number; face?: string }> = ({ h, m, s = 260, face = C.paper }) => (
  <svg width={s} height={s} viewBox="0 0 200 200" style={{ display: 'block', filter: 'drop-shadow(0 16px 30px rgba(0,0,0,0.6))' }}>
    <circle cx={100} cy={100} r={94} fill={face} stroke={C.gold} strokeWidth={9} />
    {Array.from({ length: 12 }, (_, i) => <path key={i} d={i % 3 ? 'M100 20 V30' : 'M100 18 V36'} stroke={C.ink} strokeWidth={i % 3 ? 4 : 7} transform={`rotate(${i * 30} 100 100)`} />)}
    <path d="M100 110 V56" stroke={C.ink} strokeWidth={10} strokeLinecap="round" transform={`rotate(${h * 30 + m * 0.5} 100 100)`} />
    <path d="M100 116 V32" stroke={C.red} strokeWidth={6} strokeLinecap="round" transform={`rotate(${m * 6} 100 100)`} />
    <circle cx={100} cy={100} r={8} fill={C.ink} />
  </svg>
);

const HOOK: QRow[] = [{ s: 'bel' }, { s: 'open' }, { s: 'open' }, { s: 'none' }];

// ---------------------------------------------------------------- p49
const title: Scene = ({ t, d, T, on }) => {
  const z = 1 + 0.05 * (t / d);
  return (
    <>
      <Ground t={T} tone="stone" lx={0.5} ly={0.4} />
      <AbsoluteFill style={{ transform: `scale(${z})` }}>
        <Box x={200} y={170}><NagaStone p={clamp(t / 0.7)} h={680} /></Box>
        <Box x={640} y={330} w={1200}>
          <Rv p={clamp((t - 0.05) / 0.4)}><Hd s={96} c={C.cream} style={light}>మరి</Hd></Rv>
          <Rv p={on('snakes', 0.4)} dy={40}><Hd s={250} c={C.goldHi} style={{ ...light, lineHeight: 1.2, whiteSpace: 'nowrap' }}>పాములు?</Hd></Rv>
        </Box>
      </AbsoluteFill>
      <QBoard compact p={clamp(t / 0.4)} focus={0} rows={HOOK} />
    </>
  );
};

// ---------------------------------------------------------------- p50
const ART_U = 18.2; // the painting moves without a break through both beats of p50
const waiting: Scene = ({ t, d, on }) => {
  // u: `said` goes on from 4.9 s into the move, so this beat must end exactly there or the painting hops at the cut
  const e = on('eleven', 1.1);
  const out = smooth(clamp((t - (d - 0.36)) / 0.32)); // panel and scrim leave, and the dim of `said` arrives, before the hard cut
  return (
    <>
      <Art id="03_snake_team" from={[0.4, 0.55, 1.06]} to={[0.76, 0.5, 1.33]} u={(t * 4.9) / d / ART_U} scrim="R" scrimK={0.75 * (1 - out)} dim={0.18 * out} />
      <Box x={1090} y={190} w={770} style={{ opacity: 1 - out }}>
        <Rv p={clamp(t / 0.5)}><Ui s={44} c={C.goldHi} style={light}>2024 జూలై 14</Ui></Rv>
        <Rv p={on('helpline')}><Hd s={92} style={{ ...light, whiteSpace: 'nowrap' }}>స్నేక్ హెల్ప్‌లైన్</Hd></Rv>
        {e > 0 && <div style={{ display: 'flex', alignItems: 'baseline', gap: 26, textShadow: shadow, marginTop: 6 }}><Counter to={11} p={e} s={230} /><Hd s={110} style={light}>మంది</Hd></div>}
        <div style={{ display: 'flex', gap: 12, marginTop: 4, height: 80 }}>
          {Array.from({ length: 11 }, (_, i) => { const q = clamp((e * 1.1 - i * 0.075) / 0.25); return <div key={i} style={{ opacity: q, transform: `translateY(${(1 - backOut(q)) * 30}px)`, filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.7))' }}><Person s={58} c={C.goldHi} /></div>; })}
        </div>
        <Rv p={on('ready')} style={{ marginTop: 34 }}><Chip s={52}>బయట సిద్ధంగా ఉన్నారు</Chip></Rv>
      </Box>
    </>
  );
};
const said: Scene = ({ t, on }) => {
  const second = on('nosnake', 0.7);
  return (
    <>
      <Art id="03_snake_team" from={[0.4, 0.55, 1.06]} to={[0.76, 0.5, 1.33]} u={(t + 4.9) / ART_U} dim={0.18 + 0.22 * smooth(t / 0.8)} />
      <Box x={0} y={0} style={{ transform: `translate(${-14 * smooth(second)}px, ${lerp(0, -6, t / 13)}px)` }}>
        <Quote p={clamp((t - 0.1) / 0.6)} x={880} y={175} w={960} s={56} rot={-0.6} from="R" text="మమ్మల్ని లోపలి గదిలోకి పిలవలేదు." hl="పిలవలేదు" mark={on('notcalled', 0.6)} who="బృందం నాయకుడు" date="2024 జూలై 14, ఆ రోజే" tag="rec" />
      </Box>
      <Box x={0} y={0} style={{ transform: `translateY(${lerp(6, -8, t / 13)}px)` }}>
        <Quote p={second} x={780} y={575} w={1060} s={60} rot={0.5} from="R" text="లోపల పాము లేదు, మా సేవల అవసరం రాలేదు." hl="అవసరం రాలేదు" mark={on('service', 0.6)} who="బృందంలో ఒకరు" date="2024 జూలై 18" tag="rec" />
      </Box>
      <Box x={780} y={488}><Chip p={on('four')} s={44} bg={C.red}>4 రోజుల తర్వాత</Chip></Box>
    </>
  );
};

// ---------------------------------------------------------------- p51: who was where
const stoneWall = (x: number, y: number, w: number, h: number, seed: number) => {
  const r = seeded(seed); const out: React.ReactNode[] = []; const vert = h > w; const len = vert ? h : w; let a = 0; let i = 0;
  while (a < len - 1) { let l = 46 + r() * 34; if (len - a - l < 26) l = len - a; const k = 0.72 + r() * 0.35;
    out.push(<rect key={i++} x={vert ? x : x + a} y={vert ? y + a : y} width={vert ? w - 2 : l - 2.5} height={vert ? l - 2.5 : h - 2} rx={3} fill={`rgb(${176 * k},${134 * k},${88 * k})`} />); a += l; }
  return <g key={`${x}-${y}`}>{out}</g>;
};
const plan: Scene = ({ t, d, T, on }) => {
  const go = on('room', 0.8), stop = on('stop', 0.35), lit = on('catchers', 0.5);
  const base = clamp((t - 0.15) / 0.7);
  const x0 = 730, y0 = 330, y1 = 880, th = 34, xm = 1200, xe = 1810, gy0 = 540, gy1 = 670;
  const route = 800 * easeOut(go);
  return (
    <>
      <Ground t={T} tone="night" lx={0.2} ly={0.6} />
      <Box x={90} y={128}><Rv p={clamp(t / 0.4)}><Hd s={84} c={C.goldHi} style={{ ...light, whiteSpace: 'nowrap' }}>ఒక చిన్న తేడా</Hd></Rv></Box>
      <Box r={70} y={150}><Chip p={on('date')} s={46}>2024 జూలై 14</Chip></Box>
      <AbsoluteFill style={{ opacity: base, transform: `scale(${lerp(0.985, 1.03, t / d)})`, transformOrigin: '55% 60%' }}>
        <svg width={1920} height={1080} style={{ position: 'absolute' }}>
          <defs>
            <radialGradient id="s06in"><stop offset="0" stopColor="#FFD98A" stopOpacity="0.5" /><stop offset="1" stopColor="#FFD98A" stopOpacity="0" /></radialGradient>
            <radialGradient id="s06day"><stop offset="0" stopColor="#FFE9BC" stopOpacity="0.28" /><stop offset="1" stopColor="#FFE9BC" stopOpacity="0" /></radialGradient>
          </defs>
          <ellipse cx={370} cy={580} rx={400} ry={310} fill="url(#s06day)" />
          <rect x={x0} y={y0} width={xe - x0} height={y1 - y0} fill="#2c1c10" />
          <rect x={xm} y={y0} width={xe - xm} height={y1 - y0} fill="#3a2513" />
          {Array.from({ length: 6 }, (_, j) => <g key={j} stroke="rgba(255,220,160,0.10)" strokeWidth={3}><path d={`M${x0} ${y0 + j * 92} H${xe}`} />{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${x0 + 60 + i * 140 + (j % 2) * 66} ${y0 + j * 92} V${Math.min(y1, y0 + j * 92 + 92)}`} />)}</g>)}
          <ellipse cx={1505} cy={605} rx={320} ry={250} fill="url(#s06in)" opacity={0.75 + 0.1 * Math.sin(T * 7) * Math.sin(T * 3.1)} />
          {stoneWall(x0 - th, y0 - th, xe - x0 + 2 * th, th, 4)}{stoneWall(x0 - th, y1, xe - x0 + 2 * th, th, 5)}{stoneWall(xe, y0, th, y1 - y0, 6)}
          {stoneWall(x0 - th, y0, th, gy0 - y0, 7)}{stoneWall(x0 - th, gy1, th, y1 - gy1, 8)}{stoneWall(xm - th / 2, y0, th, gy0 - y0, 9)}{stoneWall(xm - th / 2, gy1, th, y1 - gy1, 10)}
          {Array.from({ length: 7 }, (_, i) => <circle key={i} cx={xm} cy={gy0 + 10 + i * 18.5} r={5.5} fill={C.gold} />)}
          {/* the way that was not taken */}
          <path d={`M640 605 H${600 + route * 0.7}`} stroke={C.cream} strokeWidth={8} strokeDasharray="4 22" strokeLinecap="round" opacity={go > 0 ? 0.9 - 0.45 * stop : 0} />
        </svg>
        <div style={{ position: 'absolute', left: 140, top: 390, width: 440 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px 22px' }}>
            {Array.from({ length: 11 }, (_, i) => { const q = clamp((base * 1.7 - i * 0.06) / 0.4); const b = Math.sin(clamp(lit * 1.8 - i * 0.07) * Math.PI); return <div key={i} style={{ opacity: q, transform: `translateY(${(1 - easeOut(q)) * 24 - 16 * b}px)` }}><Person s={84} c={lit > 0 ? C.goldHi : 'rgba(255,217,138,0.6)'} /></div>; })}
          </div>
        </div>
        <Box x={96} y={768} w={600}><Rv p={lit}><Ui s={50} c={C.goldHi} w={800} style={light}>పాములు పట్టేవాళ్లు<br /><span style={{ color: C.cream }}>బయట ఉన్నారు</span></Ui></Rv></Box>
        <Box x={x0} y={y0 + 26} w={xm - x0 - 20} style={{ textAlign: 'center' }}><Ui s={46} c={C.cream} style={light}>బయటి గది</Ui></Box>
        <Box x={xm} y={y0 + 26} w={xe - xm} style={{ textAlign: 'center' }}><Ui s={46} c={C.goldHi} w={800} style={light}>లోపలి గది</Ui></Box>
        {stop > 0 && <Box x={xm - 62} y={543} style={{ opacity: clamp(stop * 2), transform: `scale(${2 - backOut(stop)})` }}><div style={{ width: 124, height: 124, borderRadius: 62, background: C.red, border: '5px solid #fff', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.6)' }}><Icon k="x" s={84} c="#fff" /></div></Box>}
        <Box x={xm + 90} y={660} w={xe - xm - 100} style={{ textAlign: 'center' }}><Rv p={on('stop', 0.4, 0.15)}><Hd s={78} style={{ ...light, whiteSpace: 'nowrap' }}>వెళ్లలేదు</Hd></Rv></Box>
      </AbsoluteFill>
    </>
  );
};
const row: Scene = ({ t, d, T, on }) => {
  const a = clamp(t / 0.45), n = on('none', 0.5), w = on('word', 0.3);
  return (
    <>
      <Ground t={T} tone="stone" lx={0.2} ly={0.4} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.03 * (t / d)})` }}>
        <Box x={96} y={190}><NagaStone p={clamp(t / 0.6)} h={640} /></Box>
        <Paper x={430} y={175} w={1390} h={660} p={a} from="R" pad="46px 60px">
          <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}><QIcon k="snake" s={96} c={C.red} w={5} /><Hd s={92} c={C.ink} style={{ whiteSpace: 'nowrap' }}>పాములు కాపలా ఉన్నాయా?</Hd></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 36, margin: '26px 0 30px' }}><Tag k="bel" s={54} label="భక్తుల నమ్మకం" p={clamp((t - 0.2) / 0.4)} /></div>
          <div style={{ height: 3, background: C.line, width: `${easeOut(n) * 100}%`, marginBottom: 26 }} />
          <Rv p={n} dy={20}><Ui s={46} c={C.red} w={800}>2024 జూలై 14</Ui><Bd s={86} w={900} style={{ whiteSpace: 'nowrap' }}>లోపల పాము కనిపించలేదు</Bd></Rv>
          <div style={{ position: 'absolute', right: 56, bottom: 44 }}><Stamp p={w} s={62} c={C.rec} rot={-4}>అధికారుల మాట</Stamp></div>
        </Paper>
      </AbsoluteFill>
      <QBoard compact p={clamp((t - 0.2) / 0.4)} focus={0} rows={HOOK} rp={[1 - 0.45 * Math.sin(on('word', 0.7) * Math.PI), 1, 1, 1]} />
    </>
  );
};

// ---------------------------------------------------------------- p52, p53 in the reconstructed room
const KIND = { woodCupboard: WoodCupboard, steelCupboard: SteelCupboard, woodChest: WoodChest, ironChest: IronChest };
const Seven: React.FC = () => <>{TREASURY.containers.map((s, i) => { const K = KIND[s.kind]; const rot: [number, number, number] = [0, (s.rot * Math.PI) / 180, 0];
  return s.kind === 'ironChest' ? <IronChest key={i} position={s.pos} rotation={rot} seed={i + 1} locks={1} /> : <K key={i} position={s.pos} rotation={rot} seed={i + 1} locked={i === 0} />; })}</>; // locks as in S05 (H30)

const shut: Scene = ({ t, on }) => {
  // low along the shut doors of the cupboards, then along the lids of the two wooden chests
  const cam = handheld(camPath([{ t: -1, pos: [-0.1, 1.0, -2.75], look: [-1.0, 1.05, -4.1], fov: 40 }, { t: 1.9, pos: [-0.45, 0.95, -2.35], look: [-1.55, 0.85, -3.9], fov: 42 }, { t: 4.2, pos: [-0.55, 0.92, -1.15], look: [-1.6, 0.42, -2.45], fov: 44 }, { t: 10, pos: [-0.35, 0.86, -0.75], look: [-1.42, 0.5, -2.3], fov: 44 }], t), t, 0.4);
  const away = 1 - on('once', 0.35);
  return (
    <>
      <Stage3D q={0.6} shadows {...TREASURY_STAGE} exposure={1.5} cam={cam}><Treasury t={t} outerLamp={0.4} corridor={false} /><Seven /><LampLight pos={[-0.4, 1.2, -1.9]} t={t} intensity={0.3} flame={false} halo={0} /></Stage3D>
      <Box x={0} y={0} w={1920} h={1080} style={{ background: 'linear-gradient(270deg, rgba(10,6,3,0.88) 0%, rgba(10,6,3,0.6) 38%, rgba(10,6,3,0) 62%)', opacity: 0.35 + 0.65 * on('once', 0.6) }} />
      <Box x={1010} y={600} w={850}>
        <div style={{ opacity: away }}>
          <div style={{ display: 'flex', gap: 24 }}><Chip p={on('cup')} s={54}>బీరువాలు</Chip><Chip p={on('chest')} s={54}>పెట్టెలు</Chip></div>
          <Rv p={on('not', 0.35)} style={{ marginTop: 14 }}><Hd s={128} c={C.goldHi} style={light}>తెరవలేదు</Hd></Rv>
        </div>
      </Box>
      <Quote p={on('once', 0.6)} x={960} y={250} w={890} s={54} from="R" text="తరలింపు ఒకేసారి పూర్తి చేయాలి, ఆ రోజు అది సాధ్యం కాదు" hl="ఒకేసారి పూర్తి చేయాలి" mark={on('once', 0.9, 0.5)} who="అధికారుల మాట" date="2024 జూలై 14" tag="rec" />
    </>
  );
};

const relock: Scene = (sp) => {
  const { t, on } = sp;
  const L = TREASURY.gateLocks, k = keyholeAt();
  const closing = 1 - ss(0, 0.7, since(sp, 'lock')), sl = since(sp, 'seal');
  const cam = handheld(camPath([{ t: -1, pos: [0.98, 1.42, 1.22], look: [0.63, 1.12, 0.35], fov: 33 }, { t: 3, pos: [0.74, 1.2, 0.98], look: [0.60, 1.0, 0.35] }, { t: 8, pos: [0.44, 1.12, 1.16], look: [0.63, 1.02, 0.35] }], t), t, 0.3);
  const press = ss(0, 0.22, sl);
  const mm = lerp(0, 20, easeOut(on('clock', 1.2)));
  return (
    <>
      <Stage3D q={0.7} shadows {...TREASURY_STAGE} exposure={1.25} envIntensity={0.9} envRot={t * 9} cam={cam}>
        <Treasury t={t} lamp={0.8} outerLamp={0.5} shadowFrom="none" corridor={false} dust={0.5} />
        <LampLight pos={[1.35, 1.75, 1.75]} t={t} intensity={0.75} castShadow />
        {L.slice(0, 2).map((p, i) => (
          <Padlock key={i} position={p} metal="brass" seed={i + 2} open={i === 1 ? closing : 0} seal={i === 0 || press >= 1} sway={(i === 1 ? 5 : 0) * Math.exp(-2 * Math.max(0, since(sp, 'lock') - 0.6)) * Math.sin(Math.max(0, since(sp, 'lock') - 0.6) * 9)} />
        ))}
        {sl > 0 && press < 1 && <LacSeal position={[L[1][0] + k[0], L[1][1] + k[1], L[1][2] + k[2] + 0.05 * (1 - press)]} r={0.0185} seed={3} />}
      </Stage3D>
      <Box x={0} y={0} w={1920} h={1080} style={{ background: 'linear-gradient(270deg, rgba(10,6,3,0.82) 0%, rgba(10,6,3,0.5) 34%, rgba(10,6,3,0) 56%)' }} />
      <Box x={1130} y={170} w={720}>
        <Rv p={on('lock')} dx={40} dy={0}><Hd s={100} style={{ ...light, whiteSpace: 'nowrap' }}>కొత్త తాళాలు</Hd></Rv>
        <Rv p={on('seal')} dx={40} dy={0}><Hd s={100} c={C.goldHi} style={light}>+ సీలు</Hd></Rv>
        <Rv p={on('clock', 0.5)} dy={40} style={{ display: 'flex', alignItems: 'center', gap: 40, marginTop: 50 }}>
          <Clock h={5} m={mm} s={270} />
          <div><Ui s={48} c={C.cream} style={light}>సాయంత్రం</Ui><Hd s={150} c={C.goldHi} style={{ ...light, lineHeight: 1.15 }}>5:20</Hd></div>
        </Rv>
        <Rv p={on('out')} style={{ marginTop: 40 }}><Chip s={48}>బృందం బయటికి వచ్చింది</Chip></Rv>
      </Box>
    </>
  );
};

const reopen: Scene = (sp) => {
  const { t, on } = sp;
  const o = since(sp, 'open');
  const at = t - o; // scene time of the "open" cue
  const X = at - 0.85, close = t < X; // X = the cut from the lock to the gate
  const L = TREASURY.gateLocks, k = keyholeAt(), un = t - 1.35; // the seal comes off, then the lock opens
  const cam = handheld(close
    ? camPath([{ t: -1, pos: [0.02, 1.2, 1.2], look: [0.33, 1.02, 0.4], fov: 27 }, { t: X + 1, pos: [0.1, 1.12, 1.08], look: [0.35, 1.0, 0.4], fov: 27 }], t)
    : camPath([
      { t: X - 1.2, pos: [-0.5, 1.58, 3.3], look: [-0.45, 1.1, 0], fov: 46 },
      { t: at + 0.4, pos: [-0.3, 1.54, 2.7], look: [-0.3, 1.1, 0], fov: 46 },
      { t: at + 1.7, pos: [0.0, 1.5, 1.4], look: [-0.05, 1.05, -2], fov: 50 },
      { t: at + 3.3, pos: [0.15, 1.52, -0.3], look: [-0.15, 0.95, -4], fov: 58 },
      { t: at + 7, pos: [0.12, 1.66, -0.18], look: [-0.05, 0.86, -3.8], fov: 60 }], t), t, 0.5);
  const dOut = 1 - ss(0, 0.6, o), light0 = ss(0.4, 2.1, o);
  const list: [string, string, number][] = [['3', 'చెక్క బీరువాలు', 0], ['1', 'స్టీల్ బీరువా', 0.15], ['2', 'చెక్క పెట్టెలు', 0.3], ['1', 'ఇనుప పెట్టె', 0.45]];
  return (
    <>
      <Stage3D q={0.62} shadows {...TREASURY_STAGE} exposure={1.5} cam={cam}>
        <Treasury t={t} gate={ss(-0.45, 1.5, o)} lamp={close ? 0 : light0} outerLamp={mix(0.95, 0.5, light0)} shadowFrom={light0 > 0 && !close ? 'inner' : 'none'} corridor={false} />
        {!close && <Seven />}
        {!close && light0 > 0 && <LampLight pos={[0.6, 1.5, -1.6]} t={t} intensity={0.5 * light0} flame={false} halo={0} />}
        {close && <LampLight pos={[-0.35, 1.5, 1.5]} t={t} seed={5} intensity={0.35} flame={false} castShadow />}
        {/* the new, sealed locks of 14 July, from close by; the gate is only seen after they are off */}
        {close && L.slice(0, 2).map((p, i) => <React.Fragment key={i}>
          <Padlock position={p} metal="brass" seed={i + 2} seal={un <= 0} open={ss(0.35 + i * 0.1, 1.5 + i * 0.1, un)} />
          {i === 1 && un > 0 && un < 0.7 && <LacSeal position={[p[0] + k[0], p[1] + k[1] - 4.9 * un * un, p[2] + k[2] + 0.1 * un]} rotation={[un * 4, 0, un * 2]} r={0.0185} seed={i + 2} />}
        </React.Fragment>)}
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(20deg, rgba(8,5,3,0.85) 8%, rgba(8,5,3,0) 55%)', opacity: dOut }} />
      <DateStamp p={on('date', 0.9)} date="2024 జూలై 18" day="గురువారం" time="ఉదయం 9:51" pt={on('time', 0.5)} y={590} s={98} o={dOut} />
      {on('seven') > 0 && (
        <Box x={0} y={650} w={1920} h={430} style={{ background: 'linear-gradient(0deg, rgba(8,5,3,0.9) 20%, rgba(8,5,3,0) 100%)', opacity: on('seven', 0.5) }} />
      )}
      <Box x={90} y={770} style={{ display: 'flex', alignItems: 'center', gap: 34 }}>
        <Rv p={on('seven', 0.35)}><Hd s={190} c={C.goldHi} style={{ ...light, lineHeight: 0.95, paddingTop: 20 }}>7</Hd></Rv>
        {list.map(([n, s, dl]) => <Rv key={s} p={on('seven', 0.35, 0.15 + dl)}><div style={{ background: 'rgba(24,14,8,0.86)', borderTop: `6px solid ${C.gold}`, borderRadius: 10, padding: '12px 26px 8px', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 16 }}><span style={{ fontFamily: FONT.head, fontSize: 84, lineHeight: 1.1, color: C.goldHi }}>{n}</span><Ui s={42} c={C.cream}>{s}</Ui></div></Rv>)}
      </Box>
    </>
  );
};

// ---------------------------------------------------------------- p53: in the same order
const Boxy: React.FC<{ kind: string; w: number; h: number; open: number }> = ({ kind, w, h, open }) => {
  const wood = kind !== 'steelCupboard' && kind !== 'ironChest'; const f = wood ? '#8a5228' : kind === 'ironChest' ? '#4a4744' : '#8f979c'; const dk = wood ? '#4d2a12' : '#2b2a2a'; const cup = kind.endsWith('Cupboard');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: 'block', overflow: 'visible' }}>
      <rect x={0} y={0} width={w} height={h} rx={6} fill={dk} stroke="#1d0f06" strokeWidth={4} />
      {cup ? [0.33, 0.66].map((k) => <path key={k} d={`M6 ${h * k} H${w - 6}`} stroke="rgba(255,220,160,0.35)" strokeWidth={5} />) : null}
      {cup ? [0, 1].map((s) => { const dw = (w / 2) * (1 - 0.8 * open); return <g key={s}><rect x={s ? w - dw : 0} y={0} width={dw} height={h} rx={4} fill={f} stroke="#1d0f06" strokeWidth={4} />{dw > 24 && <><rect x={(s ? w - dw : 0) + dw * 0.18} y={h * 0.07} width={dw * 0.64} height={h * 0.38} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={4} /><rect x={(s ? w - dw : 0) + dw * 0.18} y={h * 0.54} width={dw * 0.64} height={h * 0.38} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={4} /></>}</g>; })
        : <><rect x={0} y={h * 0.3} width={w} height={h * 0.7} rx={4} fill={f} stroke="#1d0f06" strokeWidth={4} />{[0.18, 0.78].map((k) => <rect key={k} x={w * k} y={h * 0.3} width={12} height={h * 0.7} fill={C.gold} opacity={0.75} />)}
          <path d={`M${-3 + 10 * open} ${-h * 0.34 * open} H${w + 3 - 10 * open} L${w + 3} ${h * (0.32 - 0.24 * open)} H-3 Z`} fill={f} stroke="#1d0f06" strokeWidth={4} strokeLinejoin="round" />{open > 0.3 && <rect x={6} y={h * 0.1} width={w - 12} height={h * 0.2} fill="#120a05" />}</>}
    </svg>
  );
};
const Bundle: React.FC<{ n: number; s?: number }> = ({ n, s = 92 }) => (
  <svg width={s} height={s} viewBox="0 0 100 100" style={{ display: 'block', overflow: 'visible', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.5))' }}>
    <path d="M50 24 C40 10 24 8 30 22 C10 34 4 58 12 78 C22 98 78 98 88 78 C96 58 90 34 70 22 C76 8 60 10 50 24 Z" fill="#E9D3A2" stroke="#6d4a20" strokeWidth={4} /><path d="M31 24 C42 32 58 32 69 24" stroke={C.red} strokeWidth={7} fill="none" strokeLinecap="round" />
    <text x={50} y={78} textAnchor="middle" fontFamily={FONT.head} fontSize={48} fill={C.redDeep}>{n}</text>
  </svg>
);
const order: Scene = (sp) => {
  const { t, d, T, on } = sp;
  const W7 = [130, 130, 130, 122, 150, 150, 142], Hh = [330, 330, 330, 344, 150, 150, 160]; let x = 96; const xs = W7.map((w) => { const v = x; x += w + 16; return v; });
  const base = 560, t0 = Math.max(0, t - 0.35), hrs = on('hours', 0.4);
  return (
    <>
      <Ground t={T} tone="desk" lx={0.75} ly={0.3} />
      <AbsoluteFill style={{ transform: `scale(${lerp(1, 1.025, t / d)})` }}>
        <Box x={96} y={128}><Rv p={clamp(t / 0.35)}><Ui s={50} c={C.goldHi} w={800} style={light}>లోపలి గది</Ui></Rv></Box>
        <Box x={1290} y={128} w={540}><Rv p={on('temp')}><Ui s={50} c={C.goldHi} w={800} style={{ ...light, whiteSpace: 'nowrap' }}>తాత్కాలిక గది</Ui></Rv></Box>
        <Box x={76} y={base} w={1130} h={14} style={{ background: 'linear-gradient(180deg,#7a5a36,#3c2814)', borderRadius: 5 }} />
        {W7.map((w, i) => <div key={i} style={{ position: 'absolute', left: xs[i], top: base - Hh[i] }}><Boxy kind={TREASURY.containers[i].kind} w={w} h={Hh[i]} open={smooth(clamp((t0 - i * 0.36) / 0.5))} /></div>)}
        {/* the temporary room: seven places in the same order */}
        <Box x={1290} y={210} w={530} h={364} style={{ border: `5px solid ${C.gold}`, borderRadius: 14, background: 'rgba(255,217,138,0.08)', opacity: clamp(t / 0.5) }} />
        {W7.map((w, i) => {
          const u = smooth(clamp((t0 - 0.35 - i * 0.36) / 1.0)); const ax = xs[i] + w / 2 - 46, ay = base - Hh[i] * 0.5 - 46; const c4 = i < 4; const bx = c4 ? 1322 + i * 120 : 1382 + (i - 4) * 120, by = c4 ? 252 : 420;
          const show = clamp((t0 - 0.2 - i * 0.36) / 0.2);
          return <div key={i} style={{ position: 'absolute', left: lerp(ax, bx, u), top: lerp(ay, by, u) - 150 * Math.sin(u * Math.PI) * (0.35 + 0.65 * (1 - i / 7)), opacity: show, transform: `rotate(${10 * Math.sin(u * Math.PI)}deg) scale(${0.8 + 0.2 * show})` }}><Bundle n={i + 1} /></div>;
        })}
        <Box x={96} y={640}><Rv p={on('same', 0.4)}><Hd s={104} style={{ ...light, whiteSpace: 'nowrap' }}>ఉన్న క్రమంలోనే</Hd></Rv></Box>
        <Box x={96} y={810}><Tag k="rec" s={44} p={on('temp', 0.4)} /></Box>
        {hrs > 0 && <Box x={990} y={640} style={{ display: 'flex', alignItems: 'center', gap: 44, opacity: clamp(hrs * 2), transform: `translateY(${(1 - easeOut(hrs)) * 40}px)` }}>
          <Clock h={Math.floor((591 + 420 * easeOut(on('hours', 1.3))) / 60)} m={(591 + 420 * easeOut(on('hours', 1.3))) % 60} s={250} />
          <Hd s={150} c={C.goldHi} style={{ ...light, whiteSpace: 'nowrap' }}>7 గంటలు</Hd>
        </Box>}
      </AbsoluteFill>
    </>
  );
};

// ---------------------------------------------------------------- p54
const Mic: React.FC<{ c: string; h?: number }> = ({ c, h = 420 }) => (
  <svg width={h * 0.34} height={h} viewBox="0 0 136 400" style={{ display: 'block', filter: 'drop-shadow(0 18px 24px rgba(0,0,0,0.6))' }}>
    <path d="M46 150 L56 400 H80 L90 150 Z" fill="#3a302a" /><rect x={34} y={118} width={68} height={52} rx={9} fill={c} stroke="rgba(255,255,255,0.35)" strokeWidth={3} />
    <ellipse cx={68} cy={64} rx={50} ry={60} fill="#5a504a" /><ellipse cx={52} cy={42} rx={18} ry={26} fill="rgba(255,255,255,0.25)" />
  </svg>
);
const ask: Scene = ({ t, d, T, on }) => {
  const a = on('ans', 0.6), q = on('q', 0.5);
  const out = clamp((t - (d - 0.4)) / 0.34), go: React.CSSProperties = out > 0 ? { opacity: 1 - out, transform: `translateY(${-70 * out * out}px)` } : {}; // the texts leave before the next scene fades in
  const mics: [number, number, string, number][] = [[130, -17, '#7a4a20', 0], [430, -9, '#41586b', 0.12], [1290, 9, '#6b2b24', 0.06], [1590, 17, '#3f5b3c', 0.18]];
  return (
    <>
      <Ground t={T} tone="teak" lx={0.5} ly={0.35} />
      {mics.map(([x, r, c, dl], i) => { const p = easeOut(clamp((t - dl) / 0.8)); return <Box key={i} x={x} y={620 + (1 - p) * 420 - 14 * Math.sin(T * 0.9 + i * 2) + 150 * smooth(a)} style={{ transform: `rotate(${-r + 1.5 * Math.sin(T * 0.7 + i)}deg)`, transformOrigin: '50% 100%' }}><Mic c={c} h={560} /></Box>; })}
      <AbsoluteFill style={go}><AbsoluteFill style={{ transform: `scale(${1 + 0.04 * (t / d)})` }}>
        <Paper x={260} y={190} w={1400} h={310} p={clamp(t / 0.45)} rot={-0.6} pad="40px 60px">
          <Ui s={46} c={C.red} w={800}>అడిగిన ప్రశ్న</Ui>
          <Rv p={Math.max(q, clamp((t - 0.25) / 0.5) * 0.999)} dy={16}><Hd s={112} c={C.ink} style={{ whiteSpace: 'nowrap' }}>లోపల ఏమేం నగలు చూశారు?</Hd></Rv>
        </Paper>
        <Box x={0} y={600} w={1920} style={{ textAlign: 'center' }}>{a > 0 && <div style={{ display: 'inline-block', transform: `translateY(${(1 - easeOut(a)) * 60}px)`, opacity: clamp(a * 2), background: C.red, borderRadius: 14, padding: '14px 60px 14px', boxShadow: '0 24px 50px rgba(0,0,0,0.6)' }}><Hd s={86} c="#fff" style={{ whiteSpace: 'nowrap', lineHeight: 1.4, marginTop: -4 }}>కమిటీ అధ్యక్షుడి జవాబు</Hd></div>}</Box>
      </AbsoluteFill></AbsoluteFill>
    </>
  );
};
const ink = { stroke: C.ink, strokeWidth: 5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const HomePic: React.FC<{ g: number }> = ({ g }) => (
  <svg width={790} height={352} viewBox="0 0 740 330">
    <path d="M20 318 H720" {...ink} /><path d="M110 150 L370 26 L630 150 Z" fill="#B8552F" {...ink} /><rect x={150} y={150} width={440} height={168} fill="#F3D9A4" {...ink} />
    {[0, 1, 2].map((i) => <path key={i} d={`M${200 + i * 26} ${124 - i * 14} H${540 - i * 26}`} stroke="rgba(0,0,0,0.25)" strokeWidth={4} />)}
    <rect x={184} y={186} width={84} height={132} fill="#7A4A20" {...ink} /><circle cx={252} cy={256} r={5} fill={C.gold} />
    <rect x={318} y={176} width={230} height={142} rx={4} fill="#5b3a1f" {...ink} />
    <rect x={372} y={184} width={122} height={134} fill="#A87038" {...ink} /><path d="M433 184 V318" {...ink} />
    <g transform="translate(433 256)"><circle r={34 + 10 * g} fill="rgba(255,217,138,0.5)" opacity={g} /><path d="M-11 -6 V-15 a11 11 0 0 1 22 0 V-6" fill="none" stroke={C.ink} strokeWidth={6} /><rect x={-17} y={-7} width={34} height={27} rx={4} fill={C.gold} stroke={C.ink} strokeWidth={4} /></g>
  </svg>
);
const TemplePic: React.FC<{ g: number; T: number }> = ({ g, T }) => (
  <svg width={790} height={352} viewBox="0 0 740 330">
    <path d="M20 318 H720" {...ink} />
    <path d="M430 318 V170 C432 110 452 70 476 52 H524 C548 70 568 110 570 170 V318 Z" fill="#E7C48A" {...ink} />
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M${436 + (i === 3 ? 12 : i * 1)} ${250 - i * 45} H${564 - (i === 3 ? 12 : i * 1)}`} stroke="rgba(42,26,14,0.35)" strokeWidth={4} />)}
    <path d="M470 52 C470 38 530 38 530 52 Z" fill="#C99A55" {...ink} />
    <circle cx={500} cy={22} r={13} fill="none" stroke={C.red} strokeWidth={5} /><path d="M500 9 V35 M487 22 H513" stroke={C.red} strokeWidth={3} />
    <path d={`M500 9 C 530 ${2 + 4 * Math.sin(T * 5)}, 550 ${14 + 5 * Math.sin(T * 5 + 1)}, 578 ${8 + 6 * Math.sin(T * 5 + 2)} L 510 20 Z`} fill={C.red} />
    <path d="M250 318 V210 L275 180 H405 L430 210 V318 Z" fill="#EACD98" {...ink} /><path d="M268 180 L292 150 H388 L412 180 Z M300 150 L318 126 H362 L380 150 Z" fill="#D8AE6C" {...ink} />
    <rect x={120} y={214} width={130} height={104} fill="#F0D7A6" {...ink} /><path d="M108 214 H262 L246 192 H124 Z" fill="#C99A55" {...ink} />
    <rect x={156} y={240} width={58} height={78} fill="#5b3a1f" {...ink} />
    <g transform="translate(185 282)"><circle r={34 + 10 * g} fill="rgba(255,205,90,0.6)" opacity={g} /><path d="M-11 -6 V-15 a11 11 0 0 1 22 0 V-6" fill="none" stroke={C.ink} strokeWidth={6} /><rect x={-17} y={-7} width={34} height={27} rx={4} fill={C.gold} stroke={C.ink} strokeWidth={4} /></g>
  </svg>
);
const home: Scene = ({ t, d, T, on }) => {
  const a = clamp(t / 0.5), b = on('lord', 0.6);
  return (
    <>
      <Ground t={T} tone="teak" lx={0.5} ly={0.2} />
      <Box x={0} y={0} w={1920} h={1080} style={{ transform: `translateY(${lerp(8, -8, t / d)}px) scale(${lerp(1, 1.015, t / d)})` }}>
        <Paper x={lerp(525, 70, smooth(on('nobody', 0.6, 0.75)))} y={140} w={870} h={655} p={a} from="L" rot={-0.7} pad="26px 40px">
          <div style={{ display: 'flex', justifyContent: 'center' }}><HomePic g={on('nobody', 0.6)} /></div>
          <Bd s={56} style={{ marginTop: 14, lineHeight: 1.55 }}>మన ఇంట్లోని విలువైన వస్తువుల వివరాలు <Mark2 p={on('nobody', 0.8)}>ఎవరూ బయటికి చెప్పరు.</Mark2></Bd>
        </Paper>
        <Paper x={980} y={140} w={870} h={655} p={b} from="R" rot={0.6} pad="26px 40px">
          <div style={{ display: 'flex', justifyContent: 'center' }}><TemplePic g={on('notright', 0.6)} T={T} /></div>
          <Bd s={56} style={{ marginTop: 14, lineHeight: 1.55 }}>స్వామి సంపద వివరాలూ బహిరంగంగా చెప్పడం <Mark2 p={on('notright', 0.6)}>సరికాదు.</Mark2></Bd>
        </Paper>
        <Box x={70} y={842} w={1780} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 30 }}><Rv p={clamp((t - 0.4) / 0.5)} style={{ display: 'flex', alignItems: 'center', gap: 34 }}><Ui s={50} c={C.cream} w={800} style={light}>కమిటీ అధ్యక్షుడు · 2024 జూలై 18</Ui><Tag k="rec" s={42} /></Rv></Box>
      </Box>
    </>
  );
};
const Mark2: React.FC<{ p: number; children: React.ReactNode }> = ({ p, children }) => <span style={{ backgroundImage: `linear-gradient(${C.marker}, ${C.marker})`, backgroundRepeat: 'no-repeat', backgroundSize: `${easeOut(p) * 100}% 62%`, backgroundPosition: '0 78%' }}>{children}</span>;

// ---------------------------------------------------------------- p55: a lamp sweeps the wall, the imagined arch fades
const WALL = (() => {
  const r = seeded(77); const out: { x: number; y: number; w: number; h: number; k: number; s: number }[] = []; let y = -10;
  while (y < 1090) { const h = 92 + r() * 30; let x = -r() * 160; while (x < 1930) { const w = 150 + r() * 170; out.push({ x, y, w, h, k: 0.74 + r() * 0.34, s: r() }); x += w; } y += h; }
  return out;
})();
const WallArt = React.memo(() => (
  <svg width={1920} height={1080} style={{ position: 'absolute' }}>
    <defs><filter id="s06rough" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves={4} seed={8} result="n" /><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.06  0 0 0 0 0.03  0 0 0 1.5 -0.62" /><feComposite in2="SourceGraphic" operator="in" /></filter></defs>
    <rect width={1920} height={1080} fill="#2a1b10" />
    {WALL.map((b, i) => <g key={i}><rect x={b.x + 3} y={b.y + 3} width={b.w - 6} height={b.h - 6} rx={9} fill={`rgb(${186 * b.k},${144 * b.k},${98 * b.k})`} /><path d={`M${b.x + 12} ${b.y + 6} H${b.x + b.w - 14}`} stroke="rgba(255,235,195,0.4)" strokeWidth={4} strokeLinecap="round" /><path d={`M${b.x + 10} ${b.y + b.h - 6} H${b.x + b.w - 10}`} stroke="rgba(30,15,5,0.4)" strokeWidth={5} strokeLinecap="round" /></g>)}
    <rect width={1920} height={1080} fill="#000" filter="url(#s06rough)" />
  </svg>
));
const tunnel: Scene = ({ t, d, T, on }) => {
  const none = on('none', 0.7), q = on('q', 0.7);
  const u = t / d; const lx = 470 + 250 * Math.sin(-1.2 + u * 5.2), ly = 560 + 90 * Math.cos(u * 6);
  const fl = 1 + 0.02 * Math.sin(T * 11) * Math.sin(T * 4.3);
  const arch = 1 - 0.93 * smooth(none);
  return (
    <>
      <AbsoluteFill style={{ transform: `scale(${lerp(1.02, 1.09, u)})`, transformOrigin: '25% 55%' }}>
        <WallArt />
        <svg width={1920} height={1080} style={{ position: 'absolute' }}>
          <defs><radialGradient id="s06hole" cx="0.5" cy="0.6"><stop offset="0" stopColor="#000" stopOpacity="0.85" /><stop offset="1" stopColor="#0b0604" stopOpacity="0.55" /></radialGradient></defs>
          <g opacity={arch * clamp(t / 0.6)}>
            <path d="M240 940 V560 a230 230 0 0 1 460 0 V940 Z" fill="url(#s06hole)" />
            {[0, 1, 2, 3].map((i) => { const k = 1 - i * 0.22; return <path key={i} d={`M${470 - 230 * k} ${940 - i * 34} V${560 + i * 34} a${230 * k} ${230 * k} 0 0 1 ${460 * k} 0 V${940 - i * 34}`} fill="none" stroke={C.goldHi} strokeOpacity={0.95 - i * 0.2} strokeWidth={8 - i * 1.4} strokeDasharray="26 18" strokeDashoffset={-T * 22} strokeLinecap="round" />; })}
          </g>
        </svg>
        <AbsoluteFill style={{ background: `radial-gradient(circle ${560 * fl}px at ${lx}px ${ly}px, rgba(255,190,90,0.16) 0%, rgba(20,10,4,0.28) 45%, rgba(8,4,2,0.9) 100%)` }} />
      </AbsoluteFill>
      <Box x={300} y={870} w={340} style={{ textAlign: 'center', opacity: 1 - none }}><Tag k="bel" s={46} p={on('about', 0.4)} /></Box>
      <Box x={860} y={270} w={1000} style={{ opacity: 1 - on('q', 0.25, -0.25) }}>
        <Rv p={on('about', 0.4)}><Hd s={190} c={C.goldHi} style={{ ...light, lineHeight: 1.2 }}>సొరంగం?</Hd></Rv>
        <Rv p={on('came', 0.4)} style={{ marginTop: 34 }}><Chip s={54}>బయటికి వచ్చాక ఆయన చెప్పిన మాట</Chip></Rv>
      </Box>
      <Quote p={q} x={850} y={300} w={1000} s={66} from="R" text="లోపలి గదిలో మాకు ఏ రహస్య సొరంగమూ కనిపించలేదు." hl="ఏ రహస్య సొరంగమూ కనిపించలేదు" mark={on('secret', 1.2)} who="కమిటీ అధ్యక్షుడు" date="2024 జూలై 18" tag="rec" />
    </>
  );
};

// ---------------------------------------------------------------- p55, p56: the wall of videos, then our own
const THUMB_C = ['#5b2417', '#203a4a', '#4a3a12', '#3a2450', '#1f4634', '#562b40'];
const THUMB_K = ['tunnel', 'snake', 'jewel', 'key'] as const;
const OURS = 7;
const Thumb: React.FC<{ i: number; grey: number }> = ({ i, grey }) => {
  const r = seeded(i + 31); const c = THUMB_C[Math.floor(r() * 6)], k = THUMB_K[(i * 3 + 1) % 4]; const ours = i === OURS;
  return (
    <div style={{ width: 440, height: 248, borderRadius: 16, overflow: 'hidden', position: 'relative', background: `linear-gradient(${120 + r() * 80}deg, ${c}, #120a06)`, border: '3px solid rgba(255,246,226,0.35)', boxSizing: 'border-box', filter: ours ? undefined : `grayscale(${grey}) brightness(${1 - 0.12 * grey})` }}>
      {ours ? <>
        <Img src={staticFile('puri/art/01_temple_dawn.jpg')} style={{ position: 'absolute', width: '118%', left: '-1%', top: '-6%' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(20,10,4,0.86), rgba(20,10,4,0) 78%)' }} />
        <Hd s={43} c={C.goldHi} style={{ position: 'absolute', left: 22, top: 44, lineHeight: 1.35 }}>పూరీ<br />రత్న భాండాగారం</Hd>
      </> : <>
        <div style={{ position: 'absolute', left: 26, top: 30, opacity: 0.85 }}><QIcon k={k} s={130} c={C.goldHi} w={4} /></div>
        {[0, 1].map((j) => <div key={j} style={{ position: 'absolute', left: 196, top: 60 + j * 46, width: 200 - j * 60 - r() * 30, height: 26, borderRadius: 6, background: 'rgba(255,246,226,0.6)' }} />)}
        <div style={{ position: 'absolute', right: 26, bottom: 22, width: 74, height: 52, borderRadius: 14, background: C.red, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width={26} height={28}><path d="M2 2 L24 14 L2 26 Z" fill="#fff" /></svg></div>
      </>}
    </div>
  );
};
const wallAt = (i: number, tt: number): [number, number] => { const col = i % 5, rw = Math.floor(i / 5); return [-120 + col * 470 + (rw % 2 ? -1 : 1) * tt * 14 + (rw % 2 ? 60 : -40), 60 + rw * 278 - 30]; };
const VideoWall: React.FC<{ tt: number; grey: number; hide?: boolean; children?: React.ReactNode }> = ({ tt, grey, hide }) => <>{Array.from({ length: 20 }, (_, i) => { if (hide && i === OURS) return null; const [x, y] = wallAt(i, tt); return <div key={i} style={{ position: 'absolute', left: x, top: y }}><Thumb i={i} grey={grey} /></div>; })}</>;

const request: Scene = ({ t, d, T, on }) => {
  const made = on('made', 0.8);
  const out = clamp((t - (d - 0.37)) / 0.33); // the card and the pills leave, so that the next scene starts from the bare wall
  const pill = (p: number, icon: React.ReactNode, s: string) => p <= 0 ? null : <div style={{ display: 'flex', alignItems: 'center', gap: 24, background: DARKER, border: `3px solid ${C.gold}`, borderRadius: 20, padding: '18px 40px 14px 28px', opacity: clamp(p * 2), transform: `translateY(${(1 - backOut(p)) * 40}px)`, boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}>{icon}<Hd s={72} style={{ whiteSpace: 'nowrap' }}>{s}</Hd></div>;
  return (
    <>
      <AbsoluteFill style={{ background: '#0d0805' }} />
      <VideoWall tt={t + REQ_LEN - d} grey={made} />
      <AbsoluteFill style={{ background: `rgba(10,6,3,${0.3 + 0.12 * made})` }} />
      <AbsoluteFill style={out > 0 ? { opacity: 1 - out, transform: `scale(${1 - 0.05 * out * out})`, transformOrigin: '50% 45%' } : undefined}>
      <Quote p={clamp((t - 0.05) / 0.6)} x={210} y={210} w={1500} s={60} rot={-0.4} text="రత్న భాండాగారం గురించి కల్పిత సమాచారం ప్రచారం చేయవద్దని మీడియాను, యూట్యూబర్లను కోరుతున్నాం." hl="కల్పిత సమాచారం ప్రచారం చేయవద్దని" mark={on('made', 1.5)} who="కమిటీ అధ్యక్షుడు" date="2024 జూలై 18" tag="rec" />
      <Box x={0} y={722} w={1920} style={{ display: 'flex', justifyContent: 'center', gap: 60, transform: `translateY(${4 * Math.sin(T * 1.2)}px)` }}>
        {pill(on('media', 0.45), <Icon k="news" s={92} c={C.goldHi} />, 'మీడియా')}
        {pill(on('yt', 0.45), <div style={{ width: 108, height: 76, borderRadius: 20, background: C.red, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width={36} height={38}><path d="M3 3 L33 19 L3 35 Z" fill="#fff" /></svg></div>, 'యూట్యూబర్లు')}
      </Box>
      </AbsoluteFill>
    </>
  );
};
const DARKER = 'rgba(20,11,6,0.95)';

const ours: Scene = (sp) => {
  const { t, on } = sp;
  const tt = t + REQ_LEN; const [x0, y0] = wallAt(OURS, tt);
  const z = smooth(clamp((t - 0.12) / 0.83)), lit = smooth(clamp(t / 0.3)), open = on('therefore', 0.6), sheet = easeOut(on('therefore', 0.7, 0.25)), k = lerp(1, 1.9, z), k2 = lerp(k, 1.62, smooth(open));
  const x = lerp(lerp(x0, 542, z), 90, smooth(open)), y = lerp(lerp(y0, 190, z), 215, smooth(open));
  const src: [string, 'doc' | 'book' | 'news', number][] = [['ఆలయ నిబంధనలు, 1960', 'book', on('therefore', 0.35, 0.85)], ['కోర్టు ఆదేశాలు', 'doc', on('main', 0.35)], ['శాసనసభ సమాధానాలు', 'doc', on('main', 0.35, 0.5)], ['పురావస్తు శాఖ ప్రకటనలు', 'doc', on('src', 0.35)], ['ఆనాటి వార్తలు', 'news', on('desc', 0.35)]];
  return (
    <>
      <AbsoluteFill style={{ background: '#0d0805' }} />
      <VideoWall tt={tt} grey={1} hide />
      <AbsoluteFill style={{ background: `rgba(10,6,3,${lerp(0.42, 0.8, z)})` }} />
      <div style={{ position: 'absolute', left: x, top: y, transform: `scale(${k2})`, transformOrigin: '0 0', borderRadius: 16, boxShadow: `0 20px 60px rgba(0,0,0,${0.7 * lit}), 0 0 ${40 * z}px rgba(255,205,110,0.4)` }}><Thumb i={OURS} grey={0} />{lit < 1 && <div style={{ position: 'absolute', inset: 0, borderRadius: 16, background: `rgba(10,6,3,${0.42 * (1 - lit)})` }} />}</div>
      <Box x={0} y={705} w={1920} style={{ textAlign: 'center', opacity: 1 - clamp(open * 3) }}><Rv p={on('us', 0.4)}><Hd s={92} style={{ ...light, whiteSpace: 'nowrap' }}>ఆ మాట మాకూ వర్తిస్తుంది</Hd></Rv></Box>
      <Box x={90} y={680} w={715}>
        <Rv p={on('therefore', 0.4, 0.7)}><Hd s={62} style={{ ...light, whiteSpace: 'nowrap' }}>ఆ మాట మాకూ వర్తిస్తుంది</Hd></Rv>
        <div style={{ display: 'flex', gap: 18, marginTop: 26 }}><Tag k="rec" s={34} p={on('main', 0.4)} /><Tag k="bel" s={34} p={on('src', 0.4)} /></div>
        <div style={{ marginTop: 18 }}><Tag k="unk" s={34} p={on('desc', 0.4)} /></div>
      </Box>
      {/* opaque from its first frame: it only slides */}
      {sheet > 0 && <Box x={0} y={0} style={{ transform: `translateY(${(1 - sheet) * 960}px)` }}><Paper x={880} y={150} w={970} h={790} p={1} pad="40px 56px">
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}><Hd s={82} c={C.ink}>ఆధారాలు</Hd><Ui s={44} c={C.red} w={800}>డిస్క్రిప్షన్‌లో</Ui></div>
        <div style={{ height: 4, background: C.ink, opacity: 0.7, margin: '4px 0 22px', width: `${sheet * 100}%` }} />
        {src.map(([s, ic, p]) => (
          <div key={s} style={{ height: 112, borderBottom: `2px solid ${C.line}`, display: 'flex', alignItems: 'center', gap: 26 }}>
            <Rv p={p} dy={0} dx={-30} style={{ display: 'flex', alignItems: 'center', gap: 26, width: '100%' }}>
              <Icon k={ic} s={64} c={C.red} />
              <div style={{ flex: 1 }}><Bd s={48} style={{ whiteSpace: 'nowrap', lineHeight: 1.35 }}>{s}</Bd><div style={{ height: 6, borderRadius: 3, background: '#2f6fae', width: `${easeOut(p) * 74}%`, opacity: 0.75 }} /></div>
              <Icon k="ok" s={58} c={C.rec} />
            </Rv>
          </div>
        ))}
      </Paper></Box>}
    </>
  );
};
const REQ_LEN = 6.8;

export const SCENES: Record<string, Scene> = { title, waiting, said, plan, row, shut, relock, reopen, order, ask, home, tunnel, request, ours };
const JUL14 = 'ఆధారం: Sambad English, PTI (OrissaPOST) · 2024 జూలై 14';
const JUL18 = 'ఆధారం: OdishaTV, PTI (Millennium Post) · 2024 జూలై 18';
export const META: Record<string, SceneMeta> = {
  title: {},
  waiting: { src: 'ఆధారం: OdishaBytes · 2024 జూలై 15' , label: 'ఊహాచిత్రం' },
  said: { src: 'ఆధారం: Sambad English · 2024 జూలై 14 · The Hans India · 2024 జూలై 19', label: 'ఊహాచిత్రం', nofade: true },
  plan: { src: JUL14, recon: true },
  row: { src: JUL14 },
  shut: { src: JUL14, recon: true },
  relock: { src: JUL14, recon: true },
  reopen: { src: JUL18, recon: true },
  order: { src: JUL18, recon: true },
  ask: { src: 'ఆధారం: PTI (Millennium Post) · 2024 జూలై 18' },
  home: { src: 'ఆధారం: PTI (Millennium Post) · 2024 జూలై 18' },
  tunnel: { src: 'ఆధారం: Sambad English · 2024 జూలై 18', recon: true },
  request: { src: 'ఆధారం: Sambad English · 2024 జూలై 18' },
  ours: { nofade: true },
};
