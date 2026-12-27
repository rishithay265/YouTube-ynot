import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import type { Scene, SceneMeta, SP } from '../shell';
import { since } from '../shell';
import {
  Art, Bd, Box, C, Chip, clamp, Counter, DateStamp, DocCard, easeOut, backOut, FONT, Ground, Hd, Icon, Kicker, lerp, light, Lower, Mark, Paper, QBoard, QIcon,
  Quote, Rv, seeded, shadow, smooth, Stamp, Tag, Ui, YearRibbon,
} from '../kit';
import { Stage3D, ss, clamp01, camPath, handheld, LampLight, Block, Panel as Panel3, Dust } from '../three/base';
import { Treasury, TREASURY, TREASURY_STAGE } from '../three/sets';
import { IronChest, IronPipe, Padlock, PaperStack, SearchLamp, SteelCupboard, WoodChest, WoodCupboard } from '../three/props';

// Segment 03 (paragraphs 18..30): 2018. The court order, the inspection, where the snake story came from, the missing keys.

// ───────────────────────────────────────────────────────────── small helpers
/** Seconds after the beat's start at which a cue is spoken. */
const at = (sp: SP, k: string) => sp.t - since(sp, k);
/** Slow push on the whole layer, so that motion-graphics frames never stand still. */
const Drift: React.FC<{ u: number; k?: number; children: React.ReactNode }> = ({ u, k = 0.022, children }) => (
  <AbsoluteFill style={{ transform: `translate(${Math.sin(u * 3) * 5}px, ${(0.5 - u) * 8}px) scale(${1 + k * (u - 0.5)})`, transformOrigin: '50% 50%' }}>{children}</AbsoluteFill>
);
const Svg: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', left: 0, top: 0, ...style }}>{children}</svg>
);
/** A lamp-coloured wall of dressed stone, painted once in code (courses, chipped joints, stains, grain) and kept as a picture. */
const stoneCache: Record<string, string> = {};
const stoneURL = (key: string, rowH: number, blockW: number, seed: number): string => {
  if (stoneCache[key]) return stoneCache[key];
  const w = 1920, h = 1080, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d')!, rnd = seeded(seed);
  g.fillStyle = '#2a190d'; g.fillRect(0, 0, w, h);
  for (let y = -rowH * 0.3, row = 0; y < h; y += rowH, row++) {
    for (let x = -blockW * (0.2 + 0.6 * rnd()); x < w;) {
      const bw = blockW * (0.65 + 0.75 * rnd()), l = 0.72 + 0.42 * rnd(), warm = rnd() * 14, j = 3;
      const col = (k: number) => `rgb(${Math.round((146 + warm) * l * k)},${Math.round(101 * l * k)},${Math.round((60 - warm * 0.5) * l * k)})`;
      const gr = g.createLinearGradient(0, y, 0, y + rowH); gr.addColorStop(0, col(1.16)); gr.addColorStop(0.12, col(1)); gr.addColorStop(0.86, col(0.92)); gr.addColorStop(1, col(0.6));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x + j + rnd() * 3, y + j);
      for (let q = 1; q <= 6; q++) g.lineTo(x + j + ((bw - 2 * j) * q) / 6 - (q === 6 ? rnd() * 5 : 0), y + j + rnd() * 2.6);
      g.lineTo(x + bw - j, y + rowH - j - rnd() * 3);
      for (let q = 5; q >= 0; q--) g.lineTo(x + j + ((bw - 2 * j) * q) / 6, y + rowH - j - rnd() * 2.6);
      g.closePath(); g.fill();
      g.save(); g.clip();
      for (let q = 0; q < 4; q++) { const cx = x + rnd() * bw, cy = y + rnd() * rowH, rr = 30 + rnd() * 90, b = g.createRadialGradient(cx, cy, 0, cx, cy, rr), d = rnd() < 0.6; b.addColorStop(0, d ? 'rgba(30,14,4,0.26)' : 'rgba(255,214,150,0.13)'); b.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = b; g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
      for (let q = 0; q < 9; q++) { const cx = x + rnd() * bw, cy = y + rnd() * rowH, s = 1 + rnd() * 4.5; g.fillStyle = 'rgba(24,11,3,0.55)'; g.beginPath(); g.ellipse(cx, cy, s * (1 + rnd()), s, rnd() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,222,170,0.16)'; g.fillRect(cx - s, cy + s, s * 2, 1.4); }
      g.restore(); x += bw;
    }
  }
  const im = g.getImageData(0, 0, w, h), a = im.data;
  for (let i = 0; i < a.length; i += 4) { const n = (rnd() - 0.5) * 24; a[i] += n; a[i + 1] += n * 0.9; a[i + 2] += n * 0.75; }
  g.putImageData(im, 0, 0);
  return (stoneCache[key] = cv.toDataURL('image/jpeg', 0.9));
};
const StoneWall: React.FC<{ k: string; row: number; block: number; seed: number; style?: React.CSSProperties }> = ({ k, row, block, seed, style }) => {
  const src = React.useMemo(() => stoneURL(k, row, block, seed), [k, row, block, seed]);
  return <Img src={src} style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, ...style }} />;
};
const big = (s: number, c: string = C.cream): React.CSSProperties => ({ fontFamily: FONT.head, fontSize: s, lineHeight: 1.25, color: c, textShadow: shadow, whiteSpace: 'nowrap' });
/** A calendar leaf: month on a red band, big day, small note. */
const Leaf: React.FC<{ p: number; x: number; y: number; m: string; d: string; note?: string; w?: number; rot?: number; hot?: number }> = ({ p, x, y, m, d, note, w = 330, rot = 0, hot = 0 }) => p <= 0 ? null : (
  <div style={{ position: 'absolute', left: x, top: y, width: w, opacity: clamp(p * 1.6), transform: `translateY(${(1 - backOut(p)) * 60}px) rotate(${rot}deg)`, borderRadius: 14, overflow: 'hidden',
    background: `linear-gradient(170deg, ${C.paper}, ${C.paper2})`, boxShadow: `0 26px 56px rgba(0,0,0,0.55), 0 0 ${60 * hot}px rgba(255,205,100,${0.8 * hot})` }}>
    <div style={{ background: C.red, color: '#fff', fontFamily: FONT.ui, fontWeight: 800, fontSize: w * 0.135, textAlign: 'center', padding: `${w * 0.045}px 0 ${w * 0.02}px`, lineHeight: 1.3 }}>{m}</div>
    <div style={{ fontFamily: FONT.head, fontSize: w * 0.56, color: C.ink, textAlign: 'center', lineHeight: 1.18, marginTop: w * 0.03 }}>{d}</div>
    {note && <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: w * 0.122, color: C.redDeep, textAlign: 'center', lineHeight: 1.3, padding: `0 ${w * 0.04}px ${w * 0.06}px` }}>{note}</div>}
  </div>
);

// ───────────────────────────────────────────────────────────── 3D: the grille with its three locks
const DEG = Math.PI / 180;
const KINDS = { woodCupboard: WoodCupboard, steelCupboard: SteelCupboard, woodChest: WoodChest, ironChest: IronChest };
const Containers: React.FC = () => <>{TREASURY.containers.map((s, i) => { const K = KINDS[s.kind]; return <K key={i} position={s.pos} rotation={[0, s.rot * DEG, 0]} seed={i + 1} />; })}</>;
/** Iron, brass, iron with the lac seal: the same three locks as in every other segment. */
const GateLocks: React.FC<{ t: number; sealOn?: number }> = ({ t, sealOn = 2 }) => <>{TREASURY.gateLocks.map((p, i) => <Padlock key={i} position={p} seed={i + 1} metal={i === 1 ? 'brass' : 'iron'} seal={i === sealOn} sway={0.5 * Math.sin(t * 1.1 + i)} />)}</>;

const shut33: Scene = (sp) => {
  const { t, on } = sp;
  const cam = handheld(camPath([
    { t: -1.5, pos: [-0.25, 1.5, 3.3], look: [-0.45, 1.12, 0], fov: 42 },
    { t: 5.5, pos: [0.1, 1.32, 1.95], look: [-0.28, 1.1, 0], fov: 42 },
  ], t), t, 0.5);
  return (
    <>
      <Stage3D cam={cam} q={0.6} shadows {...TREASURY_STAGE} exposure={2}>
        <Treasury t={t} lamp={0} outerLamp={lerp(0.95, 0.6, ss(0, 4, t))} shadowFrom="outer" corridor={false} />
        <GateLocks t={t} />
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(8,4,2,0.82) 0%, rgba(8,4,2,0.5) 34%, rgba(8,4,2,0) 58%)' }} />
      {on('y33') > 0 && <Box x={110} y={330}><div style={{ display: 'flex', alignItems: 'baseline', gap: 26 }}><Counter to={33} p={on('y33', 0.9)} s={300} /><div style={big(110, C.goldHi)}>ఏళ్లు</div></div></Box>}
      <Box x={112} y={690}><Rv p={on('shut', 0.4)}><div style={big(76)}>లోపలి గది మూసే ఉంది</div></Rv></Box>
    </>
  );
};

// p24: the search light through the bars, then the pipe
const grille: Scene = (sp) => {
  const { t, on } = sp;
  const tl = at(sp, 'light'), tp = at(sp, 'pipe'), tm = at(sp, 'measure');
  const cut = t >= tm - 0.05;
  const cam = handheld(cut ? camPath([
    { t: tm - 1, pos: [-0.95, 1.5, 1.35], look: [0.02, 1.14, -0.5], fov: 44 },
    { t: tp + 2.4, pos: [-0.72, 1.42, 1.18], look: [0.0, 1.1, -0.9], fov: 42 },
    { t: 14, pos: [-0.3, 1.4, 1.28], look: [0.0, 1.0, -1.9], fov: 44 },
  ], t) : camPath([
    { t: -1.2, pos: [-0.35, 1.5, 3.2], look: [0.02, 1.15, 0], fov: 46 },
    { t: tm + 1.2, pos: [-0.08, 1.42, 1.75], look: [-0.05, 1.05, -1.6], fov: 46 },
  ], t), t, 0.6);
  const a = Math.max(0, t - tl);
  const target: [number, number, number] = [lerp(-0.85, 0.75, 0.5 - 0.5 * Math.cos(a * 0.75)), 1.1 + 0.25 * Math.sin(a * 0.9), -4.0];
  const push = ss(tp - 0.2, tp + 3.2, t) * 0.92 + 0.08 * ss(tp + 4.4, tp + 6, t);
  return (
    <>
      <Stage3D cam={cam} q={0.6} shadows {...TREASURY_STAGE} exposure={1.4}>
        <Treasury t={t} lamp={0} outerLamp={0.42} shadowFrom="none" corridor={false} />
        <Containers />
        <GateLocks t={t} />
        <SearchLamp pos={[0.35, 2.12, 3.1]} target={target} on={ss(tl - 0.1, tl + 0.25, t)} angle={10} intensity={1.15} cone={cut ? 0 : 0.26} castShadow />{/* from the side the drawn beam only cuts a hard-edged patch into the doorway's stone */}
        <Dust t={t} centre={[0, 1.3, -1.8]} size={[3, 1.8, 2.8]} count={260} light={[target[0] * 0.4, 1.3, -1.6]} reach={1.7} mote={0.01} color="#dfe8ff" />
        {cut && <IronPipe position={[0.005, 1.22, 0.5]} length={3} travel={2.35} push={push} />}
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(8,4,2,0) 60%, rgba(8,4,2,0.75) 100%)' }} />
      <Lower p={Math.min(on('light', 0.5), 1 - on('measure', 0.25))} title="జాలీ గుండా సెర్చ్ లైట్" sub="లోపలికి వెళ్లకుండా, బయటి నుంచే" s={56} />
      <Lower p={Math.min(on('pipe', 0.5), 1 - on('rti', 0.25))} title="జాలీ సందులోంచి ఇనుప గొట్టం" sub="లోపలి గది కొలతల కోసం" s={56} />
      <Lower p={on('rti', 0.5, 0.25)} title="సమాచార హక్కు చట్టం కింద వచ్చిన రికార్డు" sub="అందులో ఇలా ఉందని వార్తలు చెప్పాయి" s={56} />
    </>
  );
};

// p27: the three locks of the inner door; one still carries its lac seal
const seal: Scene = (sp) => {
  const { t, on } = sp;
  const L = TREASURY.gateLocks, m = L[2]; const t3 = at(sp, 'three'), tk = at(sp, 'lac'), tpf = at(sp, 'proof');
  const cam = handheld(camPath([
    { t: -1.5, pos: [-0.75, 1.45, 2.45], look: [0.0, 1.08, 0.35], fov: 42 },
    { t: t3 + 0.45, pos: [-0.1, 1.2, 1.95], look: [0.12, 1.06, 0.35], fov: 42 },
    { t: tk + 1.0, pos: [m[0] - 0.16, m[1] - 0.02, 0.95], look: [m[0] - 0.07, m[1] - 0.09, m[2]], fov: 32 },
    { t: tpf + 0.4, pos: [m[0] - 0.1, m[1] + 0.0, 0.9], look: [m[0] - 0.09, m[1] - 0.09, m[2]], fov: 32 },
    { t: 15.5, pos: [m[0] + 0.12, m[1] + 0.06, 0.98], look: [m[0] - 0.13, m[1] - 0.09, m[2]], fov: 32 },
  ], t), t, 0.35);
  return (
    <>
      <Stage3D cam={cam} q={0.65} shadows {...TREASURY_STAGE} exposure={1.3} envIntensity={0.8}>
        <Treasury t={t} lamp={0} diya={false} outerLamp={0.6} shadowFrom="none" corridor={false} />
        <LampLight pos={[-0.35, 1.5, 1.45]} t={t} intensity={0.55} flame={false} castShadow distance={6} />
        <GateLocks t={t} />
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(8,4,2,0.72) 0%, rgba(8,4,2,0.42) 36%, rgba(8,4,2,0) 56%)' }} />
      <Box x={100} y={250} w={860} style={{ opacity: 1 - on('proof', 0.3) }}>
        <Rv p={clamp((t - 0.5) / 0.5)}><Kicker c={C.goldHi} s={44} style={light}>2018 జూన్ 5</Kicker></Rv>
        <Rv p={on('stmt', 0.5, -1.2)}><div style={{ ...big(64), whiteSpace: 'normal' }}>ఆలయ పాలనా యంత్రాంగం ప్రకటన</div></Rv>
        <Rv p={on('three', 0.45)} style={{ marginTop: 40 }}><div style={{ display: 'flex', alignItems: 'baseline', gap: 26 }}><span style={big(180, C.goldHi)}>3</span><span style={big(74)}>తాళాలు</span></div></Rv>
        <Rv p={on('lac', 0.45)}><Chip s={48} bg="rgba(150,28,20,0.94)">ఒకదాని లక్క ముద్ర అలాగే ఉంది</Chip></Rv>
      </Box>
      <Quote p={on('proof', 0.6)} x={76} y={300} w={960} s={56} text="నగలు భద్రంగా ఉన్నాయనడానికి అదే రుజువు" hl="అదే రుజువు" mark={on('proof', 0.8, 1.6)} who="ఆలయ పాలనా యంత్రాంగం" date="2018 జూన్ 5" from="L" />
    </>
  );
};

// p30: the tied report lands on the table
const report: Scene = (sp) => {
  const { t, on } = sp;
  const t0 = at(sp, 'nov');
  const cam = handheld(camPath([
    { t: -1, pos: [-0.62, 0.5, 0.92], look: [-0.2, 0.05, 0], fov: 36 },
    { t: 7.5, pos: [0.04, 0.34, 0.78], look: [-0.17, 0.05, 0], fov: 34 },
  ], t), t, 0.3);
  const f = clamp01((t - t0 + 0.75) / 0.8), y = 0.8 * (1 - f * f); // starts above the lamp, so its shadow slides in with it
  return (
    <>
      <Stage3D cam={cam} q={0.6} shadows exposure={1.15}>
        <LampLight pos={[0.42, 0.7, 0.35]} t={t} castShadow intensity={0.42} flame={false} />
        <Panel3 size={[5, 2.8]} mat="stone" position={[0, 0.8, -1.1]} receiveShadow />
        {[0, 1, 2, 3, 4, 5].map((i) => <Block key={i} size={[3, 0.04, 0.27]} mat="teak" r={0.004} seed={i + 2} position={[0, -0.02, (i - 2.6) * 0.274]} receiveShadow castShadow />)}
        {f > 0 && <PaperStack pages={324} position={[0.06, y, 0]} rotation={[0, 0.28 - 0.1 * (1 - f), 0]} />}
        <Dust t={t} light={[0.42, 0.7, 0.35]} centre={[0, 0.35, 0]} size={[1.4, 0.7, 0.6]} count={110} mote={0.004} reach={0.8} />
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(8,4,2,0.78) 0%, rgba(8,4,2,0.4) 36%, rgba(8,4,2,0) 58%)' }} />
      <Box x={100} y={210}>
        <Rv p={on('nov', 0.5, -0.9)}><Kicker c={C.goldHi} s={50} style={light}>2018 నవంబరు చివర్లో</Kicker></Rv>
        <Rv p={on('nov', 0.5, 0.5)}><div style={big(72)}>విచారణ కమిషన్ నివేదిక</div></Rv>
        {on('pages') > 0 && <div style={{ marginTop: 50 }}><Counter to={324} p={on('pages', 1.2)} s={250} unit="పేజీలు" /></div>}
      </Box>
      <Box x={102} y={800}><Tag k="rec" s={42} p={on('sfx_paper', 0.4)} /></Box>
    </>
  );
};

// ───────────────────────────────────────────────────────────── p18 the order
const order: Scene = ({ t, d, on }) => (
  <>
    <Art id="10_court" from={[0.44, 0.45, 1.04]} to={[0.52, 0.4, 1.2]} u={t / d} scrim="L" scrimK={0.72} />
    <YearRibbon at={2018} from={1985} appear={t / 0.5} p={on('year', 1.4)} y={128} />
    <DateStamp p={Math.min(on('date', 0.9), 1)} o={1 - on('court', 0.35, -0.3)} date="2018 మార్చి 22" x={110} y={440} s={140} />
    <Box x={114} y={690} style={{ opacity: 1 - on('court', 0.35, -0.3) }}><Rv p={on('case', 0.45)}><Chip s={52}>ఆలయ మరమ్మతుల కేసు విచారణలో</Chip></Rv></Box>
    <DocCard p={on('court', 0.6, -0.1)} x={80} y={300} w={1010} s={46} rot={-0.7} from="L" kicker="ఆలయ మరమ్మతుల కేసు · 2018 మార్చి 22" title="ఒడిశా హైకోర్టు ఆదేశం"
      lines={['రత్న భాండాగారం కట్టడం ఎలా ఉందో', 'చూసి చెప్పాలి', <span key="a">ఎవరికి: <b style={{ color: C.red }}>పురావస్తు శాఖ</b></span>]}
      lp={[on('look', 0.5), on('look', 0.5, 0.9), on('asi', 0.4)]} hl={0} hlP={on('look', 0.9, 0.5)}>
      <div style={{ position: 'absolute', right: 56, bottom: 36 }}><Stamp p={on('sfx_stamp', 0.3)} s={64}>ఆదేశం</Stamp></div>
    </DocCard>
  </>
);

// ───────────────────────────────────────────────────────────── p19 the towel rule
const Towel: React.FC<{ t: number }> = ({ t }) => {
  // a folded cotton gamchha over a wooden bar: the lower hem moves a little in the air
  const w = (i: number) => Math.sin(t * 1.5 + i * 0.9) * 6;
  const hem = `M40 40 H560 V300 Q 500 ${318 + w(0)}, 430 ${302 + w(1)} T 300 ${306 + w(2)} T 170 ${304 + w(3)} T 40 ${300 + w(4)} Z`;
  return (
    <svg width={600} height={350} viewBox="0 0 600 350" style={{ display: 'block' }}>
      <defs>
        <linearGradient id="tw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#e9dcc0" /><stop offset="0.22" stopColor="#fffaf0" /><stop offset="0.4" stopColor="#e6d7b8" /><stop offset="0.6" stopColor="#fdf6e6" /><stop offset="0.8" stopColor="#ddcba8" /><stop offset="1" stopColor="#f6ecd6" /></linearGradient>
        <clipPath id="twc"><path d={hem} /></clipPath>
      </defs>
      <path d={hem} transform="translate(8 12)" fill="rgba(60,30,10,0.28)" />
      <path d={hem} fill="url(#tw)" stroke="#a98f63" strokeWidth={2} />
      <g clipPath="url(#twc)">
        {Array.from({ length: 21 }, (_, i) => <path key={i} d={`M${40 + i * 26} 40 V340`} stroke="rgba(150,110,60,0.16)" strokeWidth={2} />)}
        {Array.from({ length: 18 }, (_, i) => <path key={i} d={`M40 ${58 + i * 16} H560`} stroke="rgba(150,110,60,0.13)" strokeWidth={2} />)}
        <path d="M40 232 H560" stroke="#b3261e" strokeWidth={16} /><path d="M40 254 H560 M40 212 H560" stroke="#b3261e" strokeWidth={4} />
      </g>
      <rect x={8} y={24} width={584} height={24} rx={12} fill="#6b4322" /><rect x={8} y={27} width={584} height={6} rx={3} fill="rgba(255,220,170,0.4)" />
      {Array.from({ length: 27 }, (_, i) => <path key={i} d={`M${48 + i * 19.4} ${302 + w(Math.floor(i / 6)) * 0.6} v20`} stroke="#c9b48a" strokeWidth={3} strokeLinecap="round" />)}
    </svg>
  );
};
const towel: Scene = ({ t, d, on }) => (
  <>
    <Art id="02_towel_team" from={[0.56, 0.52, 1.06]} to={[0.68, 0.5, 1.24]} u={t / d} scrim="L" scrimK={0.85} />
    <Box x={96} y={190}>
      <Rv p={clamp((t - 0.15) / 0.5)}><div style={big(108, C.goldHi)}>2018 ఏప్రిల్ 4</div></Rv>
      <Rv p={clamp((t - 0.95) / 0.45)}><div style={big(76)}>తనిఖీ రోజు</div></Rv>
      <Rv p={on('rank', 0.45)} style={{ marginTop: 26 }}><Chip s={48}>హోదా ఏదైనా, ఒకటే నియమం</Chip></Rv>
    </Box>
    <Paper x={96} y={600} w={940} p={on('towel', 0.55, -0.35)} from="L" pad={26} rot={-0.6}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
        <div style={{ flex: 'none', width: 400 }}><div style={{ width: 600, transform: 'scale(0.667)', transformOrigin: '0 0', height: 234 }}><Towel t={t} /></div></div>
        <div>
          <Hd s={62} c={C.ink} style={{ lineHeight: 1.4 }}>నూలు తువ్వాలు</Hd>
          <Hd s={62} c={C.red} style={{ lineHeight: 1.4 }}><Mark p={on('only', 0.6)}>మాత్రమే</Mark></Hd>
        </div>
      </div>
    </Paper>
  </>
);

const banned: Scene = ({ t, d, T, on }) => {
  const items: [string, string, React.ReactNode][] = [
    ['metal', 'లోహపు వస్తువు', <g key="m"><path d="M150 26 a38 38 0 0 0 -46 50 L34 146 a16 16 0 0 0 24 24 L128 100 a38 38 0 0 0 48 -48 L152 74 L132 70 L128 50 Z" /><circle cx={47} cy={158} r={3} /></g>],
    ['camera', 'కెమెరా', <g key="c"><rect x={20} y={60} width={160} height={104} rx={14} /><path d="M66 60 l12 -22 h44 l12 22" /><circle cx={100} cy={112} r={32} /><circle cx={100} cy={112} r={14} /><path d="M154 80 h8" /></g>],
    ['phone', 'ఫోన్', <g key="p"><rect x={56} y={16} width={88} height={168} rx={16} /><path d="M56 46 H144 M56 148 H144 M92 166 h16" /></g>],
  ];
  const x = on('sfx_tick', 0.45);
  return (
    <>
      <Ground t={T} tone="stone" lx={0.5} />
      <Drift u={t / d}>
        <Box x={0} y={150} w={1920} style={{ textAlign: 'center' }}><Rv p={t / 0.4}><div style={big(76, C.goldHi)}>ఇవేవీ లోపలికి తీసుకెళ్లకూడదు</div></Rv></Box>
        {items.map(([k, label, g], i) => {
          const p = on(k, 0.4);
          return p > 0 && (
            <div key={k} style={{ position: 'absolute', left: 200 + i * 530, top: 330, width: 460, height: 520, borderRadius: 26, background: `linear-gradient(165deg, ${C.paper}, ${C.paper2})`, boxShadow: '0 30px 70px rgba(0,0,0,0.55)', opacity: clamp(p * 1.6), transform: `translateY(${(1 - backOut(p)) * 90}px) rotate(${(i - 1) * 1.1 + Math.sin(T * 0.7 + i) * 0.4}deg)` }}>
              <svg width={330} height={330} viewBox="0 0 200 200" style={{ position: 'absolute', left: 65, top: 40, opacity: 1 - 0.45 * x }}><g fill="none" stroke={C.ink} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round">{g}</g></svg>
              {x > 0 && <svg width={380} height={380} viewBox="0 0 200 200" style={{ position: 'absolute', left: 40, top: 15 }}><g fill="none" stroke={C.red} strokeWidth={13} strokeLinecap="round"><circle cx={100} cy={100} r={88} strokeDasharray={553} strokeDashoffset={553 * (1 - easeOut(x))} transform="rotate(-90 100 100)" /><path d="M39 39 L161 161" strokeDasharray={173} strokeDashoffset={173 * (1 - easeOut(clamp(x * 2 - 1)))} /></g></svg>}
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 22, textAlign: 'center', fontFamily: FONT.ui, fontWeight: 800, fontSize: 56, lineHeight: 1.4, color: C.ink }}>{label}</div>
            </div>
          );
        })}
      </Drift>
    </>
  );
};

/** A small figure seen from behind. kind 'towel': bare back, cotton cloth; 'shirt': shirt and trousers. step: walking phase. */
const Man: React.FC<{ x: number; y: number; s?: number; kind?: 'towel' | 'shirt'; step?: number; walk?: number; seed?: number; o?: number; shirt?: [string, string] }> = ({ x, y, s = 1, shirt = ['#8d8259', '#7d7350'], kind = 'towel', step = 0, walk = 0, seed = 0, o = 1 }) => {
  const a = Math.sin(step) * walk, skin = ['#a86f45', '#8f5a36', '#b57b50', '#9a643d'][seed % 4], cloth = ['#f3e8d0', '#efe0c2', '#fbf3e2'][seed % 3];
  return (
    <g transform={`translate(${x} ${y - Math.abs(a) * 4 * s}) scale(${s})`} opacity={o}>
      <ellipse cx={0} cy={2 + Math.abs(a) * 4} rx={34} ry={7} fill="rgba(0,0,0,0.4)" />
      {/* legs */}
      <g stroke={kind === 'towel' ? skin : '#4b4030'} strokeWidth={13} strokeLinecap="round"><path d={`M-10 -70 L${-11 + a * 13} ${-6 - Math.max(0, a) * 7}`} /><path d={`M10 -70 L${11 - a * 13} ${-6 - Math.max(0, -a) * 7}`} /></g>
      {/* arms */}
      <g stroke={kind === 'towel' ? skin : shirt[1]} strokeWidth={10} strokeLinecap="round" fill="none"><path d={`M-25 -146 Q -36 -118 ${-31 - a * 9} -92`} /><path d={`M25 -146 Q 36 -118 ${31 - a * 9} -92`} /></g>
      {/* back */}
      <path d="M-28 -150 Q 0 -166 28 -150 L22 -88 H-22 Z" fill={kind === 'towel' ? skin : shirt[0]} />
      {kind === 'towel' ? <><path d="M0 -150 V-96" stroke="rgba(50,20,5,0.35)" strokeWidth={3} /><path d={`M-24 -98 H24 L${28 + a * 4} -36 Q 0 -28 ${-28 + a * 4} -36 Z`} fill={cloth} /><path d={`M${-27 + a * 4} -46 Q 0 -38 ${27 + a * 4} -46`} stroke="#b3261e" strokeWidth={4} fill="none" /><path d="M-24 -96 H24" stroke="#d6c39a" strokeWidth={5} /></>
        : <><path d="M-22 -92 H22 L20 -56 H-20 Z" fill="#4b4030" /><path d="M-22 -91 H22" stroke="#2c2417" strokeWidth={6} /></>}
      {kind === 'towel' && <path d={`M-14 -92 L${-17 + a * 3} -40 M2 -94 L${1 + a * 4} -36 M15 -92 L${19 + a * 4} -40`} stroke="rgba(120,84,44,0.45)" strokeWidth={3} fill="none" />}
      <path d="M-28 -150 Q 0 -166 28 -150 L22 -88 H-22 Z" fill="url(#mshade)" />{kind === 'towel' && <path d={`M-24 -98 H24 L${28 + a * 4} -36 Q 0 -28 ${-28 + a * 4} -36 Z`} fill="url(#mshade)" />}
      <rect x={-7} y={-172} width={14} height={18} fill={skin} /><ellipse cx={-17.5} cy={-181} rx={3.4} ry={5.5} fill={skin} /><ellipse cx={17.5} cy={-181} rx={3.4} ry={5.5} fill={skin} />
      <ellipse cx={0} cy={-186} rx={18} ry={21} fill="#1c130d" /><path d="M-12 -170 Q 0 -160 12 -170 L10 -166 Q 0 -158 -10 -166 Z" fill={skin} />
    </g>
  );
};

const seventeen: Scene = (sp) => {
  const { t, d, on } = sp;
  const ts = since(sp, 'sixteen'), floor = 850, doorX = 1650, spK = on('sp', 0.6);
  const tall = Array.from({ length: 16 }, (_, i) => 0.92 + 0.13 * seeded(i * 7 + 3)());
  const men = Array.from({ length: 16 }, (_, i) => {
    const x0 = 590 + i * 56, delay = 0.15 + (15 - i) * 0.1, k = clamp((ts - delay) / 1), dist = Math.max(0, ts - delay) * 330 * smooth(k), x = Math.min(x0 + dist, doorX + 10);
    const inn = clamp((x - (doorX - 70)) / 80);
    return { i, x, inn, moving: ts > delay && inn < 1 ? 1 : 0, step: dist / 29 };
  });
  return (
    <>
      <StoneWall k="hall" row={104} block={250} seed={11} />
      <div style={{ position: 'absolute', left: -300, top: 850, width: 2520, height: 230, overflow: 'hidden', perspective: 420, perspectiveOrigin: '50% 0%' }}><StoneWall k="hall" row={104} block={250} seed={11} style={{ width: 2520, height: 900, transformOrigin: '50% 0%', transform: 'rotateX(62deg)', filter: 'brightness(0.8)' }} /></div>
      <AbsoluteFill style={{ background: `radial-gradient(620px 520px at ${doorX}px 640px, rgba(255,176,84,0.34), rgba(255,150,60,0) 100%), linear-gradient(180deg, rgba(14,7,3,0.86) 0%, rgba(14,7,3,0.5) 45%, rgba(14,7,3,0.18) 70%, rgba(14,7,3,0.3) 78.6%, rgba(10,5,2,0.5) 79%, rgba(10,5,2,0.86) 100%)` }} />
      <Svg>
        <defs>
          <linearGradient id="mshade" x1="0" x2="1"><stop offset="0" stopColor="rgba(20,8,2,0.55)" /><stop offset="0.5" stopColor="rgba(20,8,2,0.12)" /><stop offset="0.85" stopColor="rgba(255,196,120,0.16)" /><stop offset="1" stopColor="rgba(255,196,120,0.3)" /></linearGradient>
          <linearGradient id="pil" x1="0" x2="1"><stop offset="0" stopColor="#4e3119" /><stop offset="0.35" stopColor="#b88650" /><stop offset="1" stopColor="#553519" /></linearGradient>
          <radialGradient id="drk" cx="0.5" cy="0.4"><stop offset="0" stopColor="#3b2210" /><stop offset="1" stopColor="#070403" /></radialGradient>
          <radialGradient id="lp" cx="0.5" cy="0.5"><stop offset="0" stopColor="rgba(255,190,90,0.6)" /><stop offset="1" stopColor="rgba(255,160,60,0)" /></radialGradient>
        </defs>
        {/* the dance hall: two pillars and a beam */}
        <rect x={0} y={414} width={420} height={36} fill="#a87a48" /><rect x={0} y={414} width={420} height={8} fill="#c08d55" />
        {[40, 330].map((x) => <g key={x}><rect x={x} y={450} width={54} height={400} fill="url(#pil)" /><rect x={x - 14} y={450} width={82} height={26} fill="#a87a48" /><rect x={x - 14} y={822} width={82} height={28} fill="#a87a48" />{[540, 640, 740].map((y) => <rect key={y} x={x - 5} y={y} width={64} height={11} fill="rgba(50,26,10,0.5)" />)}</g>)}
        {/* the way into the treasury */}
        <rect x={doorX - 130} y={470} width={260} height={380} fill="#8a6038" /><rect x={doorX - 150} y={446} width={300} height={34} fill="#a87a48" /><rect x={doorX - 94} y={510} width={188} height={340} fill="url(#drk)" />
        {[doorX - 172, doorX + 172].map((x, i) => <g key={x}><circle cx={x} cy={590} r={130 + 7 * Math.sin(t * 7 + i)} fill="url(#lp)" /><path d={`M${x} ${598} q -11 -14 0 ${-34 - 3 * Math.sin(t * 9 + i * 2)} q 11 20 0 34`} fill="#ffd98a" /><path d={`M${x - 24} 600 q 24 22 48 0 z`} fill="#4b2c14" /></g>)}
        <path d="M0 850 H1920" stroke="#1a0d05" strokeWidth={7} opacity={0.6} />
        <g style={{ filter: `brightness(${1 - 0.45 * spK * (1 - on('sixteen', 0.4))})` }}>
        {men.map((m) => {
          const arr = clamp((t - 0.1 - m.i * 0.045) / 0.3);
          return arr > 0 && m.inn < 1 && <Man key={m.i} x={m.x} y={floor + 34 - 20 * m.inn} s={(tall[m.i] - 0.16 * m.inn) * (0.8 + 0.2 * backOut(arr))} step={m.step} walk={m.moving} seed={m.i} o={(1 - m.inn) * clamp(arr * 2)} />;
        })}
        </g>
        {/* the one who stays */}
        {spK > 0 && <ellipse cx={210} cy={floor + 36} rx={92 * easeOut(spK)} ry={18 * easeOut(spK)} fill="rgba(255,205,100,0.35)" stroke={C.goldHi} strokeWidth={4} />}
        <Man x={210} y={floor + 34} s={1.12 * (0.8 + 0.2 * backOut(clamp((t - 0.1) / 0.3)))} kind="shirt" />
      </Svg>
      <Box x={90} y={150} style={{ display: 'flex', alignItems: 'baseline', gap: 26, opacity: 1 - on('sp', 0.3) }}><Rv p={on('n17', 0.4)}><span style={{ ...big(210, C.goldHi), lineHeight: 1.1 }}>17</span><span style={{ ...big(90), marginLeft: 26 }}>మంది బృందం</span></Rv></Box>
      <Box x={90} y={150} style={{ opacity: 1 - on('sixteen', 0.3) }}>
        <Rv p={on('sp', 0.5, 0.15)}><div style={big(84, C.goldHi)}>పూరీ జిల్లా ఎస్పీ</div></Rv>
        <Rv p={on('nowear', 0.4)} style={{ marginTop: 34 }}><Chip s={50}>తువ్వాలు కట్టుకోలేదు</Chip></Rv>
      </Box>
      <Box r={70} y={320} style={{ opacity: 1 - on('sixteen', 0.3) }}><Rv p={on('notsent', 0.4)}><Chip s={50} bg="rgba(150,28,20,0.94)">లోపలికి పంపలేదు</Chip></Rv></Box>
      <Box x={60} y={540}><Rv p={on('stay', 0.45)}><Chip s={42}>1 · నాట్య మండపంలోనే</Chip></Rv></Box>
      <Box x={90} y={150} style={{ display: 'flex', alignItems: 'baseline', gap: 26 }}><Rv p={on('sixteen', 0.45, 0.2)}><span style={{ ...big(210, C.goldHi), lineHeight: 1.1 }}>16</span><span style={{ ...big(90), marginLeft: 26 }}>మంది లోపలికి</span></Rv></Box>
      <Box r={90} y={170} style={{ textAlign: 'right' }}><Rv p={on('time', 0.5)}><Kicker c={C.goldHi} s={46} style={light}>మధ్యాహ్నం</Kicker><div style={{ ...big(170), lineHeight: 1.1 }}>2:25</div></Rv></Box>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at ${lerp(30, 62, t / d)}% 55%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.45) 100%)` }} />
    </>
  );
};

// ───────────────────────────────────────────────────────────── p20 the snake team and the wire story
const outside: Scene = ({ t, d, on }) => (
  <>
    <Art id="03_snake_team" from={[0.45, 0.5, 1.06]} to={[0.33, 0.5, 1.22]} u={t / d} scrim="B" scrimK={0.75} />
    <Lower p={on('team', 0.5)} title="పాములు పట్టే నిపుణులు" sub="ఆ రోజు కూడా బయట సిద్ధంగా · 2018 ఏప్రిల్ 4" s={62} />
  </>
);
/** Grey bars standing for lines of print that we do not invent. */
const Greek: React.FC<{ n: number; w: number; p: number; h?: number; gap?: number; seed?: number }> = ({ n, w, p, h = 13, gap = 17, seed = 1 }) => {
  const r = seeded(seed);
  return <div>{Array.from({ length: n }, (_, i) => { const k = i === n - 1 ? 0.55 : 0.88 + r() * 0.12; return <div key={i} style={{ height: h, width: w * k * easeOut(clamp(p * n - i)), background: 'rgba(42,26,14,0.2)', borderRadius: 4, marginBottom: gap }} />; })}</div>;
};
const wire: Scene = ({ t, d, T, on }) => (
  <>
    <Ground t={T} tone="desk" lx={0.7} />
    <Drift u={t / d} k={0.03}>
      <Leaf p={t / 0.45} x={120} y={300} m="2018 ఏప్రిల్" d="3" note="ముందు రోజు" rot={-2} hot={on('before', 0.5)} w={360} />
      <Svg><path d="M505 520 H560" stroke={C.gold} strokeWidth={8} strokeLinecap="round" opacity={on('before', 0.3)} /></Svg>
      <Leaf p={clamp((t - 0.2) / 0.45)} x={590} y={360} m="2018 ఏప్రిల్" d="4" note="తనిఖీ" w={270} rot={1.5} />
      <Paper x={960} y={210} w={860} h={660} p={on('sfx_paper', 0.6)} from="R" rot={1.2} pad="44px 56px">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `4px solid ${C.ink}`, paddingBottom: 10 }}>
          <Ui s={46} w={800} c={C.red}>వార్తా సంస్థ కథనం</Ui><Icon k="news" s={70} c={C.ink} />
        </div>
        <Rv p={on('wrote', 0.5)} style={{ marginTop: 26 }}><Hd s={66} c={C.ink} style={{ lineHeight: 1.4 }}>నిపుణులు ఎందుకు సిద్ధంగా ఉన్నారు?</Hd></Rv>
        <div style={{ marginTop: 30 }}><Greek n={8} w={740} p={on('sfx_paper', 2.4, 0.3)} /></div>
      </Paper>
    </Drift>
  </>
);

const Diya2D: React.FC<{ x: number; y: number; s?: number; t: number; lit: number; seed?: number }> = ({ x, y, s = 1, t, lit, seed = 0 }) => {
  const f = 1 + 0.09 * Math.sin(t * 11 + seed) + 0.06 * Math.sin(t * 17.3 + seed * 2), k = lit * f, lean = Math.sin(t * 3.1 + seed) * 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={-46} r={230 * Math.max(0.01, k)} fill="url(#dg)" />
      {lit > 0.03 && <><path d={`M-15 -14 Q -22 -44 ${lean} ${-34 - 66 * k} Q 22 -44 15 -14 Q 0 -2 -15 -14`} fill="#ffb347" /><path d={`M-7 -14 Q -11 -32 ${lean * 0.6} ${-26 - 34 * k} Q 11 -32 7 -14 Z`} fill="#fff3c9" /></>}
      <path d="M-62 -10 Q 0 -26 62 -10 Q 52 40 0 40 Q -52 40 -62 -10" fill="#8a4a24" /><path d="M-62 -10 Q 0 6 62 -10 Q 0 -26 -62 -10" fill="#4a2410" /><path d="M-40 12 Q 0 30 40 12" stroke="rgba(255,190,120,0.4)" strokeWidth={4} fill="none" />
    </g>
  );
};
const story84: Scene = (sp) => {
  const { t, d, on } = sp;
  const th = since(sp, 'hiss'), stop = on('stop', 1.1), L = on('lamp', 0.8), dim = 1 - 0.8 * stop;
  return (
    <>
      <AbsoluteFill style={{ background: '#120b07' }} />
      <AbsoluteFill style={{ transform: `scale(${1.03 + 0.05 * (t / d)})`, transformOrigin: '72% 55%' }}>
        <StoneWall k="old" row={118} block={300} seed={29} style={{ opacity: 0.3 + 0.7 * L * dim }} />
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(10,5,2,0.82) 0%, rgba(10,5,2,0.42) 60%, rgba(10,5,2,0.2) 83.3%, rgba(12,6,2,0.88) 83.4%, rgba(8,4,1,0.96) 100%)' }} />
        <Svg>
          <defs><linearGradient id="jm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a2f18" /><stop offset="1" stopColor="#a3713f" /></linearGradient><linearGradient id="ln2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a6036" /><stop offset="1" stopColor="#4c3018" /></linearGradient><radialGradient id="dg"><stop offset="0" stopColor="rgba(255,180,80,0.75)" /><stop offset="0.4" stopColor="rgba(255,150,50,0.25)" /><stop offset="1" stopColor="rgba(255,140,40,0)" /></radialGradient></defs>
          <rect x={1130} y={196} width={540} height={704} fill="url(#jm)" opacity={0.4 + 0.6 * L * dim} /><rect x={1100} y={166} width={600} height={48} fill="url(#ln2)" opacity={0.4 + 0.6 * L * dim} />
          {[0, 1, 2].map((q) => <rect key={q} x={1146 + q * 14} y={212 + q * 13} width={508 - q * 28} height={688 - q * 13} fill="none" stroke={q % 2 ? 'rgba(255,214,150,0.22)' : 'rgba(20,8,2,0.5)'} strokeWidth={4} opacity={0.4 + 0.6 * L * dim} />)}
          <rect x={1194} y={256} width={412} height={644} fill="#050302" />
          {/* sound: calm rings coming out of the dark */}
          {th > 0 && [0, 1, 2, 3].map((i) => { const k = ((th * 0.5 + i / 4) % 1), a = Math.sin(k * Math.PI) * clamp(th * 2) * (1 - stop * 0.8); return <path key={i} d={`M${1400 - 330 * k - 20} ${560 - 210 * k} Q ${1400 - 470 * k - 40} 560 ${1400 - 330 * k - 20} ${560 + 210 * k} M${1400 + 330 * k + 20} ${560 - 210 * k} Q ${1400 + 470 * k + 40} 560 ${1400 + 330 * k + 20} ${560 + 210 * k}`} stroke={C.goldHi} strokeWidth={9} strokeLinecap="round" fill="none" opacity={a * 0.85} />; })}
          <Diya2D x={1060} y={900} t={t} lit={L * dim} s={1.1} /><Diya2D x={1740} y={900} t={t} lit={clamp(L * 1.3 - 0.3) * dim} s={1.1} seed={2} /><Diya2D x={1400} y={930} t={t} lit={clamp(L * 1.6 - 0.6) * dim} s={0.9} seed={4} />
        </Svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(8,4,2,0.85) 0%, rgba(8,4,2,0.55) 40%, rgba(8,4,2,0) 58%)' }} />
      <Box x={96} y={170} w={900}>
        <Rv p={on('y84', 0.5)}><div style={{ ...big(210, C.goldHi), lineHeight: 1.1 }}>1984</div></Rv>
        <Rv p={on('lamp', 0.45)} style={{ marginTop: 18 }}><div style={big(66)}>నూనె దీపాలతోనే తనిఖీ జరిగింద<span style={{ color: C.goldHi }}>ట</span></div></Rv>
        <Rv p={on('hiss', 0.45)}><div style={big(66)}>లోపల బుస శబ్దమ<span style={{ color: C.goldHi }}>ట</span></div></Rv>
        <Rv p={on('stop', 0.45)}><div style={big(66)}>తనిఖీ ఆపేశార<span style={{ color: C.goldHi }}>ట</span></div></Rv>
      </Box>
      <Box x={96} y={850} style={{ display: 'flex', gap: 24, alignItems: 'center' }}><Tag k="bel" s={46} p={on('hiss', 0.4, 0.5)} /><Chip s={42} p={on('stop', 0.4, 0.4)}>వార్తా సంస్థ రాసిన కథ</Chip></Box>
    </>
  );
};

// ───────────────────────────────────────────────────────────── p21 the first print we found
const tendays: Scene = ({ t, d, T, on }) => {
  const p = on('ten', 1.1), a = easeOut(p);
  return (
    <>
      <Ground t={T} tone="teak" lx={0.3} />
      <Drift u={t / d} k={0.03}>
        <Box x={0} y={150} w={1920} style={{ textAlign: 'center' }}><Rv p={clamp((t - 0.2) / 0.5)}><div style={big(76)}>పాముల కథ అచ్చులో <span style={{ color: C.goldHi }}>మొదట ఎక్కడ?</span></div></Rv></Box>
        <Leaf p={clamp((t - 0.6) / 0.45)} x={1330} y={390} m="2018 ఏప్రిల్" d="3" note="వార్తా సంస్థ" w={370} rot={1.5} />
        <Svg><path d="M1290 420 C 1140 270, 780 270, 640 400" fill="none" stroke={C.goldHi} strokeWidth={9} strokeLinecap="round" strokeDasharray={760} strokeDashoffset={760 * (1 - a)} />{p > 0.9 && <path d="M650 356 L632 408 L688 404" fill="none" stroke={C.goldHi} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />}</Svg>
        <Box x={760} y={400} w={400} style={{ textAlign: 'center' }}><Rv p={on('ten', 0.5, 0.2)}><div style={{ ...big(200, C.goldHi), lineHeight: 1.05 }}>10</div><div style={big(60)}>రోజుల ముందు</div></Rv></Box>
        <Leaf p={on('ten', 0.5, 0.7)} x={220} y={390} m="2018 మార్చి" d="24" note="ఒడిశా వార్తా సైట్" w={370} rot={-1.5} hot={on('site', 0.6)} />
        <Box x={0} y={868} w={1920} style={{ textAlign: 'center' }}><Chip s={42} p={on('ten', 0.45, 1.3)}>మాకు కనిపించిన మొదటి అచ్చు ఇదే</Chip></Box>
      </Drift>
    </>
  );
};
const doors: Scene = (sp) => {
  const { t, d, T, on } = sp;
  const op = [on('two', 0.8), on('two', 0.8, 0.55)], snd = since(sp, 'sound'), back = on('back', 0.9);
  const door = (x: number, k: number, dark: string, n: number) => (
    <g key={x} transform={`translate(${x} 0)`}>
      <rect x={-34} y={352} width={288} height={400} fill="url(#djm)" /><rect x={-50} y={330} width={320} height={34} fill="url(#dln)" /><path d="M-34 752 V364 H254 V752" fill="none" stroke="rgba(20,8,2,0.55)" strokeWidth={4} /><rect x={-14} y={370} width={248} height={382} fill="none" stroke="rgba(255,214,150,0.25)" strokeWidth={3} />
      <rect x={0} y={384} width={220} height={368} fill={dark} />
      {[0, 1].map((s) => { const w = 110 * (1 - 0.8 * easeOut(k)), lx = s ? 220 - w : 0; return (
        <g key={s}>
          <rect x={lx} y={384} width={w} height={368} fill="url(#dwd)" stroke="#1c0e05" strokeWidth={4} />
          {[0.25, 0.5, 0.75].map((q) => <path key={q} d={`M${lx + w * q} 386 V750`} stroke="rgba(25,11,3,0.55)" strokeWidth={3} />)}
          {[418, 560, 702].map((y) => <g key={y}><rect x={lx} y={y} width={w} height={15} fill="#2f2a26" /><rect x={lx} y={y} width={w} height={3} fill="rgba(255,225,180,0.3)" />{[0.2, 0.8].map((q) => <circle key={q} cx={lx + w * q} cy={y + 8} r={Math.min(4, w / 8)} fill="#85796c" />)}</g>)}
          <rect x={lx} y={384} width={w} height={368} fill={`rgba(10,4,1,${0.1 + 0.4 * easeOut(k)})`} />
        </g>); })}
      <ellipse cx={110} cy={756} rx={170} ry={9} fill={`rgba(8,4,1,${0.4 + 0.05 * n})`} />
    </g>
  );
  return (
    <>
      <Ground t={T} tone="desk" lx={0.5} ly={0.2} />
      <Drift u={t / d}>
        <Paper x={90} y={140} w={1740} h={800} p={t / 0.5} pad={0} from="B">
          <div style={{ height: 74, background: '#d9c6a0', borderRadius: '10px 10px 0 0', display: 'flex', alignItems: 'center', gap: 14, padding: '0 26px' }}>
            {['#b3261e', '#e7b24a', '#1f6b4a'].map((c) => <span key={c} style={{ width: 20, height: 20, borderRadius: '50%', background: c }} />)}
            <div style={{ marginLeft: 20, flex: 1, height: 46, borderRadius: 23, background: C.paper, padding: '4px 26px', fontFamily: FONT.ui, fontWeight: 700, fontSize: 32, color: C.ink, lineHeight: 1.45 }}>ఒడిశా వార్తా సైట్ · 2018 మార్చి 24</div>
          </div>
        </Paper>
        {/* the picture on the page: a stone wall in lamplight, two doors */}
        <div style={{ position: 'absolute', left: 130, top: 244, width: 1000, height: 576, overflow: 'hidden', borderRadius: 6, border: `6px solid ${C.ink}`, boxSizing: 'border-box', opacity: clamp((t - 0.2) / 0.4) }}>
          <StoneWall k="old" row={118} block={300} seed={29} style={{ left: -120, top: -180 }} />
          <AbsoluteFill style={{ background: 'radial-gradient(520px 430px at 40% 52%, rgba(255,178,86,0.3), rgba(255,150,60,0) 100%), linear-gradient(180deg, rgba(12,6,2,0.8) 0%, rgba(12,6,2,0.42) 45%, rgba(12,6,2,0.25) 88%, rgba(24,12,5,0.94) 88.2%, rgba(12,6,2,0.98) 100%)' }} />
        </div>
        <Svg style={{ opacity: clamp((t - 0.2) / 0.4) }}>
          <defs><linearGradient id="djm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a3a1e" /><stop offset="1" stopColor="#a3713f" /></linearGradient><linearGradient id="dln" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a87a48" /><stop offset="1" stopColor="#5a3a1e" /></linearGradient><linearGradient id="dwd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4c2a12" /><stop offset="0.6" stopColor="#8a5428" /><stop offset="1" stopColor="#5b3416" /></linearGradient><linearGradient id="mshade" x1="0" x2="1"><stop offset="0" stopColor="rgba(20,8,2,0.35)" /><stop offset="0.6" stopColor="rgba(20,8,2,0)" /><stop offset="1" stopColor="rgba(255,230,190,0.2)" /></linearGradient></defs>
          {door(440, op[0], '#1a0d05', 0)}{door(800, op[1], '#050302', 1)}
          {/* the sound starts in the dark gap of the second door */}
          {snd > 0 && [0, 1, 2].map((i) => { const k = (snd * 0.55 + i / 3) % 1, w = 14 + 118 * k, v = 26 + 96 * k; return <path key={i} d={`M${910 - w} ${560 - v} Q ${910 - w - 0.5 * v} 560 ${910 - w} ${560 + v} M${910 + w} ${560 - v} Q ${910 + w + 0.5 * v} 560 ${910 + w} ${560 + v}`} fill="none" stroke={C.goldHi} strokeWidth={8} strokeLinecap="round" opacity={0.9 * Math.sin(k * Math.PI) * clamp(snd * 2)} />; })}
          {[0, 1, 2].map((i) => { const x = 196 + i * 62 + 90 * smooth((t - 0.6) / 1.4) - 90 * smooth(back); return <Man key={i} x={x} y={780} s={1.05} kind="shirt" shirt={[['#5f7f95', '#526f83'], ['#b9ad97', '#a59980'], ['#a0633f', '#8b5434']][i] as [string, string]} seed={i} step={t * 8} walk={(t > 0.6 && t < 2) || (back > 0 && back < 1) ? 1 : 0} />; })}
        </Svg>
        <Box x={130} y={838}><Tag k="bel" s={42} p={on('sound', 0.4, 0.5)} /></Box>
        <Box x={1180} y={270} w={610}>
          <Rv p={on('two', 0.4)}><Bd s={50} w={700}>2 తలుపులు తెరిచారట</Bd></Rv>
          <Rv p={on('sound', 0.4)} style={{ marginTop: 12 }}><Bd s={50} w={700}>పాముల శబ్దం విన్నారట</Bd></Rv>
          <Rv p={on('back', 0.4)} style={{ marginTop: 12 }}><Bd s={50} w={700}>అక్కడే ఆగిపోయారట</Bd></Rv>
          <div style={{ height: 40 }} />
          {([['sfx_tick', 'సాక్షి పేరు లేదు'], ['sfx_tick_2', 'రికార్డు పేరు లేదు']] as const).map(([k, s]) => <Rv key={k} p={on(k, 0.35)} style={{ marginBottom: 18 }}><div style={{ display: 'flex', alignItems: 'center', gap: 20, background: 'rgba(179,38,30,0.12)', borderLeft: `10px solid ${C.red}`, padding: '14px 22px 6px' }}><Icon k="x" s={54} c={C.red} /><Hd s={58} c={C.redDeep} style={{ lineHeight: 1.4 }}>{s}</Hd></div></Rv>)}
        </Box>
      </Drift>
    </>
  );
};

// ───────────────────────────────────────────────────────────── p22 what we searched, what the magazine says
const search: Scene = (sp) => {
  const { t, d, T, on } = sp;
  const X0 = 170, X1 = 1500, y = 560, yr = (v: number) => lerp(X0, X1, (v - 1984) / (2018 - 1984));
  const k = smooth((t - at(sp, 'lens')) / 3.4), lx = lerp(X1 + 60, X0 + 40, k), found = clamp((t - at(sp, 'lens')) / 0.5), lensO = Math.min(clamp((t - at(sp, 'lens')) / 0.25), clamp((at(sp, 'lens') + 3.4 - t) / 0.3));
  const hz = on('odia', 0.6);
  return (
    <>
      <Ground t={T} tone="teak" lx={0.6} />
      <Drift u={t / d}>
        <Box x={110} y={150}><Rv p={clamp((t - 0.1) / 0.5)}><div style={big(72)}>అచ్చులో ఈ కథ కోసం <span style={{ color: C.goldHi }}>మా వెతుకులాట</span></div></Rv></Box>
        <Svg>
          <defs><pattern id="ht" width={22} height={22} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={22} height={22} fill="rgba(86,104,122,0.4)" /><rect width={9} height={22} fill="rgba(190,205,220,0.5)" /></pattern><clipPath id="ln"><circle cx={lx} cy={y - 60} r={118} /></clipPath></defs>
          <path d={`M${X0} ${y} H${lerp(X0, 1790, easeOut(t / 0.9))}`} stroke="rgba(255,246,226,0.55)" strokeWidth={6} />
          {Array.from({ length: 35 }, (_, i) => <path key={i} d={`M${yr(1984 + i)} ${y} v${i % 5 === 1 ? 26 : 14}`} stroke="rgba(255,246,226,0.5)" strokeWidth={4} opacity={clamp(t * 3 - i * 0.05)} />)}
          {/* newspapers of the time: not searched */}
          {hz > 0 && <rect x={yr(1984) - 40} y={y - 150} width={250 * easeOut(hz)} height={150} rx={12} fill="url(#ht)" stroke="#a9b9c9" strokeWidth={4} strokeDasharray="14 10" />}
          {/* the first print */}
          <g transform={`translate(${yr(2018)} ${y}) scale(${backOut(found)})`}><path d="M0 0 V-170" stroke={C.goldHi} strokeWidth={8} /><path d="M0 -170 H190 L160 -130 L190 -90 H0 Z" fill={C.red} /><circle r={15} fill={C.goldHi} /></g>
          {/* the lens */}
          {k > 0 && k < 1 && <g opacity={lensO}><circle cx={lx} cy={y - 60} r={118} fill="rgba(255,236,190,0.13)" stroke={C.goldHi} strokeWidth={13} /><path d={`M${lx + 84} ${y + 24} l86 86`} stroke="#8a5a2c" strokeWidth={30} strokeLinecap="round" /><path d={`M${lx - 78} ${y - 100} q 24 -56 78 -60`} stroke="rgba(255,255,255,0.5)" strokeWidth={8} fill="none" strokeLinecap="round" /></g>}
        </Svg>
        {[1985, 1990, 1995, 2000, 2005, 2010].map((v) => <Box key={v} x={yr(v) - 60} y={y + 34} w={120} style={{ textAlign: 'center' }}><Ui s={40} w={700} c="rgba(255,246,226,0.75)" style={{ opacity: clamp(t * 2 - 0.4) }}>{v}</Ui></Box>)}
        <Box x={yr(2018) + 14} y={y - 162} w={190}><div style={{ opacity: clamp((t - at(sp, 'lens') - 0.25) / 0.25), fontFamily: FONT.ui, fontWeight: 800, fontSize: 40, color: '#fff', lineHeight: 1.5 }}>మొదటిది</div></Box>
        <Box x={yr(2018) - 120} y={y + 34} w={420} style={{ textAlign: 'center' }}><Rv p={found}><Ui s={46} w={800} c={C.goldHi}>2018 మార్చి</Ui></Rv></Box>
        <Box x={620} y={y - 165} w={800} style={{ textAlign: 'center' }}><Rv p={on('none', 0.4)}><div style={big(66, C.goldHi)}>ఎక్కడా కనిపించలేదు</div></Rv></Box>
        <Paper x={110} y={690} w={1130} p={on('odia', 0.5, 0.2)} pad="26px 40px 16px" from="B"><div style={{ display: 'flex', alignItems: 'center', gap: 28 }}><Icon k="news" s={84} c={C.unk} /><div><Bd s={48} w={700}>ఆనాటి ఒడియా పత్రికలు</Bd><Rv p={on('notsearched', 0.4)} hold><Bd s={48} w={900} c={C.red}>మేము వెతకలేదు</Bd></Rv></div></div></Paper>
        <Box x={1290} y={735}><Rv p={on('cant', 0.4, -0.5)}><Stamp low p={on('cant', 0.35, -0.5)} s={58} c={C.unk} rot={-4}>తేల్చి చెప్పలేం</Stamp></Rv></Box>
      </Drift>
    </>
  );
};
const Jewel: React.FC<{ k: number; x: number; y: number; s?: number; r?: number }> = ({ k, x, y, s = 1, r = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} fill="none" stroke="#8a5a10" strokeWidth={3}>
    {k === 0 && <><circle r={44} stroke="#e7b24a" strokeWidth={15} /><circle r={52} /><circle r={36} />{Array.from({ length: 10 }, (_, i) => <circle key={i} cx={44 * Math.cos(i * 0.628)} cy={44 * Math.sin(i * 0.628)} r={4.5} fill="#b3261e" stroke="none" />)}</>}
    {k === 1 && <><path d="M-64 -40 Q -56 48 0 56 Q 56 48 64 -40" stroke="#e7b24a" strokeWidth={13} strokeDasharray="2 15" strokeLinecap="round" /><path d="M-64 -40 Q -56 48 0 56 Q 56 48 64 -40" /><path d="M0 52 l20 26 l-20 28 l-20 -28 z" fill="#1f6b4a" stroke="#e7b24a" strokeWidth={6} /></>}
    {k === 2 && <><circle cy={-28} r={15} fill="#e7b24a" /><path d="M-30 22 Q 0 -40 30 22 Z" fill="#e7b24a" />{[-22, 0, 22].map((q) => <circle key={q} cx={q} cy={34} r={7} fill="#fff6e2" />)}</>}
  </g>
);
const magazine: Scene = ({ t, d, T, on }) => {
  const out = on('out', 1.1), arr = clamp((t - 0.1) / 0.6), turn = smooth(on('sfx_paper', 0.9)), pic = on('sfx_paper', 0.4, 0.75);
  return (
    <>
      <Ground t={T} tone="desk" lx={0.25} />
      <Drift u={t / d}>
        <Box x={110} y={140}><Rv p={(t + 0.1) / 0.4}><div style={{ ...big(150, C.goldHi), lineHeight: 1.1 }}>1984</div></Rv></Box>
        <Box x={560} y={186}><Rv p={on('sfx_paper', 0.45)}><div style={big(68)}>ఒడిశా ప్రభుత్వ పత్రిక <span style={{ color: C.goldHi }}>వేరేగా</span> రాసింది</div></Rv></Box>
        {arr > 0 && <div style={{ position: 'absolute', left: 130, top: 370, transform: `translateY(${(1 - easeOut(arr)) * 70}px) rotate(-1deg)`, opacity: clamp(arr * 1.5), perspective: 5200, perspectiveOrigin: '50% 50%' }}>
          {/* an open magazine: left page a picture frame, right page the statement */}
          <div style={{ width: 1660, height: 560, display: 'flex', borderRadius: 10, overflow: 'hidden', boxShadow: '0 34px 70px rgba(0,0,0,0.6)' }}>
            <div style={{ flex: 1, background: `linear-gradient(90deg, ${C.paper} 0%, ${C.paper} 82%, #cdb88e 100%)` }} />
            <div style={{ flex: 1, background: `linear-gradient(270deg, ${C.paper} 0%, ${C.paper} 82%, #cdb88e 100%)` }} />
          </div>
          <svg width={1660} height={560} style={{ position: 'absolute', left: 0, top: 0 }}>
            <g opacity={pic}><rect x={60} y={60} width={300} height={400} rx={10} fill="#3b2412" /><rect x={84} y={90} width={252} height={370} fill="#0a0603" /><path d={`M84 90 h${70} v370 h-70 z M336 90 h-70 v370 h70 z`} fill="#7a4a24" stroke="#2c170a" strokeWidth={4} /></g>
            {[0, 1, 2].map((i) => { const q = easeOut(clamp(out * 1.5 - i * 0.25)); return <g key={i} opacity={on('repair', 0.4)}><Jewel k={i} x={lerp(210, 470 + i * 122, q)} y={lerp(300, 240 + (i % 2) * 110, q) - Math.sin(q * Math.PI) * 60} s={lerp(0.62, 1.02, q)} r={Math.sin(t * 1.4 + i) * 5} /></g>; })}
          </svg>
          {/* the page with grey print turns over on the words "government magazine" */}
          {turn < 1 && <div style={{ position: 'absolute', left: 60, top: 60, opacity: 1 - clamp(turn * 1.2 - 0.2) }}><Greek n={13} w={680} p={1} seed={4} /></div>}
          {turn < 1 && <div style={{ position: 'absolute', left: 830, top: 0, width: 830, height: 560, transformOrigin: '0 50%', transform: `rotateY(${-180 * turn}deg)`, background: `linear-gradient(270deg, ${C.paper} 0%, ${C.paper} 82%, #cdb88e 100%)`, boxShadow: `0 0 ${50 * Math.sin(turn * Math.PI)}px rgba(40,20,5,0.45)`, filter: `brightness(${1 - 0.22 * Math.sin(turn * Math.PI)})` }}>
            {turn < 0.5 && <div style={{ position: 'absolute', left: 90, top: 60 }}><Greek n={13} w={660} p={1} seed={9} /></div>}
          </div>}
          <div style={{ position: 'absolute', left: 60, top: 480, width: 740 }}><Rv p={on('out', 0.4)}><Ui s={44} w={800} c={C.redDeep}>కొన్ని నగలు బయటికి</Ui></Rv></div>
          <div style={{ position: 'absolute', left: 890, top: 60, width: 720 }}>
            <Rv p={on('repair', 0.45)}><Bd s={54} w={700} style={{ lineHeight: 1.5 }}><Mark p={on('repair', 0.7, 0.3)}>మరమ్మతు కోసం</Mark> కొన్ని నగలు బయటికి తీశారు</Bd></Rv>
            <Rv p={on('only', 0.4)} style={{ marginTop: 16 }}><Tag k="rec" s={42} p={on('only', 0.4)} /></Rv>
            <Rv p={on('nosnake', 0.4)} style={{ marginTop: 34 }}><div style={{ display: 'flex', alignItems: 'center', gap: 18, borderTop: `3px solid ${C.line}`, paddingTop: 26 }}><Icon k="x" s={60} c={C.red} /><Hd s={60} c={C.redDeep} style={{ lineHeight: 1.4 }}>పాముల ప్రస్తావన లేదు</Hd></div></Rv>
          </div>
        </div>}
      </Drift>
    </>
  );
};

// ───────────────────────────────────────────────────────────── p23 the knot joins the story
/** A calm carved serpent-knot motif (a closed interlace with a small hood at the top), drawn as relief in stone. */
const knotPath = (() => { const pts: string[] = []; for (let i = 0; i <= 240; i++) { const a = (i / 240) * Math.PI * 2; const r = 150 + 62 * Math.cos(4 * a * 1.25 * 2); pts.push(`${(r * Math.cos(a * 3 + Math.PI / 2)).toFixed(1)} ${(-r * Math.sin(a * 3 + Math.PI / 2)).toFixed(1)}`); } return `M${pts.join(' L')}`; })();
const knot: Scene = ({ t, d, T, on }) => {
  const p = on('knot', 2), rot = (t / d) * 7;
  return (
    <>
      <Ground t={T} tone="stone" lx={0.24} ly={0.5} />
      <Drift u={t / d}>
        <Svg>
          <defs><radialGradient id="md"><stop offset="0" stopColor="#8d8174" /><stop offset="0.75" stopColor="#6a5f54" /><stop offset="1" stopColor="#3f3832" /></radialGradient></defs>
          <g transform="translate(480 540)">
            <circle r={352} cy={14} fill="rgba(0,0,0,0.5)" /><circle r={344} fill="url(#md)" /><circle r={318} fill="none" stroke="rgba(30,22,16,0.7)" strokeWidth={9} /><circle r={312} fill="none" stroke="rgba(255,235,200,0.22)" strokeWidth={4} />
            {Array.from({ length: 40 }, (_, i) => <circle key={i} r={7} cx={331 * Math.cos(i * 0.157)} cy={331 * Math.sin(i * 0.157)} fill="rgba(30,22,16,0.55)" />)}
            <g transform={`rotate(${rot})`} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1}>
              <path d={knotPath} transform="translate(5 9)" stroke="rgba(18,11,6,0.8)" strokeWidth={34} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - smooth(p)} />
              <path d={knotPath} stroke="#b9a88f" strokeWidth={27} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - smooth(p)} />
              <path d={knotPath} transform="translate(-3 -4)" stroke="rgba(255,240,212,0.55)" strokeWidth={6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - smooth(p)} />
            </g>
            <g opacity={clamp(p * 1.5 - 0.2)}><circle r={62} fill="#5a5047" stroke="rgba(255,235,200,0.4)" strokeWidth={5} /></g>
          </g>
        </Svg>
        <Box x={418} y={478}><QIcon k="snake" s={124} c="#ffe0a0" w={4} /></Box>
        <Box x={940} y={160} w={900}>
          <Rv p={clamp((t - 0.1) / 0.5)}><div style={{ ...big(130, C.goldHi), lineHeight: 1.15 }}>2024</div></Rv>
          <Rv p={on('site', 0.45)}><div style={big(58)}>ఒక తెలుగు వార్తా సైట్</div></Rv>
          <Rv p={on('knot', 0.45)} style={{ marginTop: 14 }}><div style={big(72)}>అదే కథ <span style={{ color: C.goldHi }}>+ నాగబంధం</span></div></Rv>
          <Rv p={on('noproof', 0.45)} style={{ marginTop: 24 }}><Chip s={50}>ఆధారం ఎవరూ చూపలేదు</Chip></Rv>
        </Box>
        <Box x={940} y={672} style={{ display: 'flex', gap: 34, alignItems: 'center' }}>
          <Tag k="bel" s={84} p={on('bel', 0.4)} />
          <div style={{ position: 'relative' }}><Tag k="rec" label="రికార్డు" s={84} p={on('sfx_stamp', 0.3, -0.35)} style={{ background: '#6d7378' }} />
            <svg width={420} height={150} style={{ position: 'absolute', left: -10, top: -8, overflow: 'visible' }}><path d="M4 142 L396 26" stroke={C.red} strokeWidth={17} strokeLinecap="round" strokeDasharray={400} strokeDashoffset={400 * (1 - on('sfx_stamp', 0.3))} opacity={on('sfx_stamp') > 0 ? 1 : 0} /></svg></div>
        </Box>
        <QBoard compact x={1840} y={950} p={on('bel', 0.5)} focus={0} rows={[{ s: 'bel' }, { s: 'open' }, { s: 'open' }, { s: 'none' }]} />
      </Drift>
    </>
  );
};

// ───────────────────────────────────────────────────────────── p24 three hours, a few minutes
const threehours: Scene = (sp) => {
  const { t, d, T, on } = sp;
  const X0 = 210, X1 = 1710, y = 390, hx = (h: number) => lerp(X0, X1, (h - 14) / 3), given = on('three', 1.1), few = on('few', 0.6), nn = on('notin', 0.5);
  const goIn = smooth((t - at(sp, 'few') + 0.4) / 0.9), goOut = smooth((t - at(sp, 'out')) / 0.9), walk = goIn - goOut;
  return (
    <>
      <Ground t={T} tone="desk" lx={0.5} ly={0.2} />
      <Drift u={t / d}>
        <Box x={110} y={150}><Rv p={on('back', 0.5)}><div style={big(76, C.goldHi)}>2018 ఏప్రిల్ 4</div></Rv></Box>
        <Box r={110} y={150}><Rv p={on('three', 0.45)}><div style={big(66)}>ఇచ్చిన సమయం: <span style={{ color: C.goldHi }}>3 గంటలు</span></div></Rv></Box>
        <Svg>
          <rect x={X0} y={y} width={(X1 - X0)} height={96} rx={16} fill="rgba(255,246,226,0.1)" stroke="rgba(255,246,226,0.35)" strokeWidth={3} />
          <rect x={X0} y={y} width={(X1 - X0) * easeOut(given)} height={96} rx={16} fill="rgba(231,178,74,0.42)" />
          {[14, 15, 16, 17].map((h) => <path key={h} d={`M${hx(h)} ${y - 26} V${y + 4} M${hx(h)} ${y + 92} V${y + 118}`} stroke={C.cream} strokeWidth={5} opacity={clamp(t * 2)} />)}
          {few > 0 && <g><rect x={hx(14.42) - 9} y={y - 24} width={30} height={144} rx={8} fill="#ff5a3c" /><circle cx={hx(14.42) + 6} cy={y + 48} r={90 + 14 * Math.sin(t * 5)} fill="none" stroke="#ff8a5c" strokeWidth={5} opacity={0.6 * few} /></g>}
        </Svg>
        {['మ. 2', 'మ. 3', 'మ. 4', 'సా. 5'].map((h, i) => <Box key={h} x={hx(14 + i) - 90} y={y + 118} w={180} style={{ textAlign: 'center' }}><Ui s={44} w={800} c={C.cream}>{h}</Ui></Box>)}
        <Box x={hx(14.42) + 130} y={y - 4}><Rv p={few} dx={-20} dy={0}><div style={{ ...big(76), lineHeight: 1.45 }}>కొద్ది నిమిషాల్లోనే బయటికి</div></Rv></Box>
        {/* a plan: they stopped at the grille */}
        <Svg>
          <g opacity={clamp((t - 1) / 0.6)}>
            <rect x={X0} y={640} width={X1 - X0} height={270} rx={6} fill="rgba(20,12,7,0.75)" stroke="#a87a48" strokeWidth={16} />
            <rect x={X0 - 10} y={706} width={22} height={138} fill="#24150b" />
            <rect x={1020} y={640} width={X1 - 1020} height={270} fill={`rgba(4,2,1,${0.55 + 0.35 * nn})`} />
            <path d="M1020 640 V910" stroke="#a87a48" strokeWidth={16} />
            <path d="M1020 700 V850" stroke="#24150b" strokeWidth={18} />
            {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M1010 ${704 + i * 18} h20`} stroke={nn > 0 ? '#ff8a5c' : '#d8cdbb'} strokeWidth={5} />)}
            {Array.from({ length: 16 }, (_, i) => { const r = Math.floor(i / 4), c = i % 4, tx = 700 + c * 78, ty = 692 + r * 54, sx = 60 - c * 30; return walk > 0.02 && <circle key={i} cx={lerp(sx, tx, walk)} cy={lerp(775, ty, walk)} r={14} fill={C.goldHi} opacity={clamp(walk * 3)} />; })}
          </g>
        </Svg>
        <Box x={X0 + 40} y={662}><Ui s={44} w={800} c={C.cream} style={{ opacity: clamp((t - 1.2) / 0.5) }}>బయటి గది</Ui></Box>
        <Box x={1080} y={662}><Ui s={44} w={800} c={C.cream} style={{ opacity: clamp((t - 1.2) / 0.5) }}>లోపలి గది</Ui></Box>
        <Box x={1080} y={760}><Rv p={nn}><div style={{ display: 'flex', gap: 18, alignItems: 'center' }}><Icon k="x" s={70} c="#ff6a4a" /><div style={big(66)}>వెళ్లలేదు</div></div></Rv></Box>
      </Drift>
    </>
  );
};

/** The view through a grille, drawn: bars in front of a dark room where a pale beam wanders. */
const Bars: React.FC<{ t: number; u: number }> = ({ t, u }) => (
  <>
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, #0a0705 0%, #1c130c 70%, #0d0805 100%)' }} />
    <AbsoluteFill style={{ background: `radial-gradient(520px 420px at ${50 + 26 * Math.sin(t * 0.55)}% ${48 + 8 * Math.cos(t * 0.7)}%, rgba(222,232,255,0.42) 0%, rgba(180,195,225,0.14) 45%, rgba(0,0,0,0) 75%)` }} />
    <Svg style={{ transform: `scale(${1.02 + 0.06 * u}) translateX(${-30 * u}px)` }}>
      <defs><linearGradient id="br" x1="0" x2="1"><stop offset="0" stopColor="#0d0a08" /><stop offset="0.4" stopColor="#5b5047" /><stop offset="1" stopColor="#120d0a" /></linearGradient></defs>
      {Array.from({ length: 13 }, (_, i) => <rect key={i} x={-10 + i * 162} y={-40} width={30} height={1180} fill="url(#br)" />)}
      {[250, 800].map((y) => <g key={y}><rect x={-40} y={y} width={2000} height={48} fill="#2b241f" /><rect x={-40} y={y} width={2000} height={7} fill="#75685b" />{Array.from({ length: 13 }, (_, i) => <circle key={i} cx={5 + i * 162} cy={y + 24} r={11} fill="#80736a" />)}</g>)}
    </Svg>
  </>
);
const noneed: Scene = ({ t, d, on }) => (
  <>
    <Bars t={t} u={t / d} />
    <Quote p={t / 0.6} x={230} y={300} w={1460} s={64} text="లోపలికి వెళ్లాల్సిన అవసరం రాలేదు, జాలీలోంచే గది స్థితి కనిపించింది" hl="అవసరం రాలేదు" mark={on('need', 0.8)} who="అధికారులు, అదే రోజు" date="2018 ఏప్రిల్ 4" />
    <Box x={0} y={800} w={1920} style={{ textAlign: 'center' }}><Tag k="rec" s={46} p={on('who', 0.4)} /></Box>
  </>
);

// ───────────────────────────────────────────────────────────── p25 the empty hook
const KeyDraw: React.FC<{ x: number; y: number; r: number; c?: string; s?: number; o?: number; ghost?: boolean }> = ({ x, y, r, c = '#c9a04a', s = 1, o = 1, ghost }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <g transform="translate(5 7)" stroke="rgba(0,0,0,0.4)" strokeWidth={15}><circle cy={42} r={32} /><path d="M0 74 V212 M0 176 h32 M0 206 h25" /></g>
    {!ghost && <g stroke="#2a1c0c" strokeWidth={20}><circle cy={42} r={32} /><path d="M0 74 V212 M0 176 h32 M0 206 h25" /></g>}
    <g stroke={c} strokeWidth={15}><circle cy={42} r={32} /><path d="M0 74 V212 M0 176 h32 M0 206 h25" /></g>{!ghost && <><path d="M4 82 V210 M4 181 h28 M4 211 h21 M24 64 A 32 32 0 0 1 -20 67" stroke="rgba(30,16,4,0.42)" strokeWidth={5} /><path d="M-4 80 V204 M-31 34 A 32 32 0 0 1 10 12" stroke="rgba(255,250,228,0.8)" strokeWidth={3.5} /><circle cy={84} r={10} fill={c} stroke="#2a1c0c" strokeWidth={3} /></>}
  </g>
);
const hooks: Scene = ({ t, d, on }) => {
  const u = t / d, k = on('key', 0.6), no = on('gone', 0.4, -0.4);
  const z = 0.94 + 0.04 * u + 0.05 * smooth(k);
  return (
    <>
      <AbsoluteFill style={{ background: '#22160d' }} />
      <AbsoluteFill style={{ transform: `translateY(-26px) scale(${z})`, transformOrigin: '50% 50%' }}>
        <Svg>
          <defs><linearGradient id="wd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7a4d28" /><stop offset="1" stopColor="#4a2c14" /></linearGradient><linearGradient id="bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f4a3c" /><stop offset="1" stopColor="#1b2d25" /></linearGradient></defs>
          <rect x={230} y={250} width={1460} height={620} rx={18} fill="rgba(0,0,0,0.5)" transform="translate(10 24)" />
          <rect x={230} y={250} width={1460} height={620} rx={18} fill="url(#wd)" /><rect x={282} y={302} width={1356} height={516} fill="url(#bk)" stroke="#2a180b" strokeWidth={8} />
          {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M232 ${270 + i * 52} q 24 ${10 + (i % 3) * 8} 48 2 M1640 ${280 + i * 50} q 24 ${8 + (i % 4) * 6} 48 0`} stroke="rgba(30,15,5,0.35)" strokeWidth={3} fill="none" />)}
          {[0, 1, 2, 3, 4].map((i) => { const x = 430 + i * 265, mid = i === 2; return (
            <g key={i} opacity={mid ? 1 : 1 - 0.3 * k}>
              <rect x={x - 112} y={332} width={224} height={74} rx={6} fill={mid ? C.goldHi : '#e8d9b6'} />
              <circle cx={x} cy={452} r={17} fill="#c9a04a" /><path d={`M${x} 452 v26 q 0 20 22 14`} stroke="#c9a04a" strokeWidth={10} fill="none" strokeLinecap="round" />
              {!mid && <KeyDraw x={x} y={462} r={3.2 * Math.sin(t * 1.7 + i * 1.3)} s={1.12} />}
              {mid && <g opacity={0.75}><KeyDraw x={x} y={462} r={0} s={1.12} c="rgba(0,0,0,0.28)" o={0.6} ghost /><ellipse cx={x} cy={610} rx={118} ry={168} fill="none" stroke="#ff7a50" strokeWidth={8} strokeDasharray="900" strokeDashoffset={900 * (1 - easeOut(no))} opacity={no > 0 ? 1 : 0} /></g>}
            </g>); })}
        </Svg>
        <Box x={848} y={340} w={224} style={{ textAlign: 'center' }}><Ui s={42} w={800} c={C.ink} style={{ lineHeight: 1.55 }}>లోపలి గది</Ui></Box>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(1000px 620px at 50% 52%, rgba(0,0,0,0) 40%, rgba(8,4,2,${0.25 + 0.3 * k}) 100%)` }} />
      <Box x={0} y={122} w={1920} style={{ textAlign: 'center' }}><Rv p={on('two', 0.45)}><Chip s={52}>2 నెలల తర్వాత · 2018 జూన్</Chip></Rv></Box>
      <Box x={0} y={858} w={1920} style={{ textAlign: 'center' }}><Rv p={no}><div style={{ ...big(76) }}>తాళం చెవులు ట్రెజరీలో <span style={{ color: '#ff9a70' }}>లేవు</span></div></Rv></Box>
    </>
  );
};

const reasons: Scene = ({ t, d, T, on }) => {
  const card = (p: number, x: number, date: string, who: React.ReactNode, txt: React.ReactNode, c: string, from: 'L' | 'R', ic: 'lock' | 'key') => (
    <Paper x={x} y={270} w={830} h={560} p={p} from={from} pad="0" rot={from === 'L' ? -0.7 : 0.7}>
      <div style={{ background: c, color: '#fff', borderRadius: '10px 10px 0 0', padding: '18px 40px 6px', fontFamily: FONT.head, fontSize: 60, lineHeight: 1.4 }}>{date}</div>
      <div style={{ padding: '30px 44px' }}><Bd s={58} w={700} style={{ lineHeight: 1.5 }}>{txt}</Bd></div>
      <div style={{ position: 'absolute', left: 44, bottom: 24 }}><Ui s={42} w={800} c={C.red}>{who}</Ui></div>
      <div style={{ position: 'absolute', right: 40, bottom: 30, opacity: 0.8 }}><Icon k={ic} s={110} c={c} /></div>
    </Paper>
  );
  return (
    <>
      <Ground t={T} tone="night" lx={0.5} />
      <Drift u={t / d}>
        <Box x={0} y={140} w={1920} style={{ textAlign: 'center' }}><Rv p={t / 0.4}><div style={big(72, C.goldHi)}>బయటి నుంచే ఎందుకు చూశారు?</div></Rv></Box>
        {card(clamp((t - 0.05) / 0.5), 100, '2018 ఏప్రిల్ 4', 'అధికారులు', 'లోపలికి వెళ్లాల్సిన అవసరం రాలేదు', C.unk, 'L', 'lock')}
        {card(on('nokey', 0.5, 0.7), 990, '2018 జూన్ 4', <Mark p={on('agency', 0.6)}>ఒక వార్తా సంస్థ</Mark>, <><Mark p={on('nokey', 0.8, 1.2)}>చెవులు అందుబాటులో లేకపోవడం వల్లే</Mark> బయటి నుంచి చూసినట్టు కనిపిస్తోంది</>, C.redDeep, 'R', 'key')}
      </Drift>
    </>
  );
};

const evening: Scene = (sp) => {
  const { t, d, on } = sp;
  const k = smooth((t - at(sp, 'eve') + 1.2) / 2.6), sx = lerp(1420, 1620, k), sy = lerp(230, 505, k * k);
  const mix3 = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k))).join(',')})`;
  const lamp = on('meet', 0.6) * (1 + 0.015 * Math.sin(t * 8)), WX = 1090, WY = 130, WW = 700, WH = 470; // the window
  return (
    <>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${mix3([92, 72, 52], [44, 29, 20])} 0%, ${mix3([128, 100, 72], [70, 45, 28])} 100%)` }} />
      <AbsoluteFill style={{ transform: `scale(${1.02 + 0.04 * (t / d)})`, transformOrigin: '75% 60%' }}>
        <Svg>
          <defs>
            <radialGradient id="sn"><stop offset="0" stopColor="rgba(255,225,150,0.95)" /><stop offset="0.25" stopColor="rgba(255,190,100,0.45)" /><stop offset="1" stopColor="rgba(255,170,80,0)" /></radialGradient>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix3([126, 164, 196], [40, 34, 70])} /><stop offset="0.7" stopColor={mix3([232, 214, 170], [200, 96, 54])} /><stop offset="1" stopColor={mix3([240, 226, 190], [236, 146, 74])} /></linearGradient>
            <linearGradient id="frm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8a5a30" /><stop offset="1" stopColor="#4a2b14" /></linearGradient>
            <linearGradient id="ttop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7d4c25" /><stop offset="1" stopColor="#b57a42" /></linearGradient>
            <linearGradient id="chr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a4822" /><stop offset="1" stopColor="#3f220e" /></linearGradient>
            <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgba(255,214,140,0.42)" /><stop offset="1" stopColor="rgba(255,196,110,0.06)" /></linearGradient>
            <radialGradient id="pool"><stop offset="0" stopColor="rgba(255,214,140,0.6)" /><stop offset="1" stopColor="rgba(255,190,100,0)" /></radialGradient>
            <clipPath id="wclip"><rect x={WX} y={WY} width={WW} height={WH} /></clipPath>
          </defs>
          {/* wood panelling and floor */}
          <rect x={-60} y={690} width={2040} height={210} fill={mix3([92, 58, 32], [54, 31, 16])} /><rect x={-60} y={684} width={2040} height={14} fill="rgba(255,214,150,0.22)" />
          {Array.from({ length: 15 }, (_, i) => <rect key={i} x={-40 + i * 140} y={720} width={118} height={150} fill="rgba(20,9,3,0.22)" stroke="rgba(255,214,150,0.1)" strokeWidth={3} />)}
          <rect x={-60} y={896} width={2040} height={240} fill="#1f120a" /><rect x={-60} y={890} width={2040} height={8} fill="#120904" />
          {/* evening through the window */}
          <g clipPath="url(#wclip)">
            <rect x={WX} y={WY} width={WW} height={WH} fill="url(#sky)" />
            <circle cx={sx} cy={sy} r={230} fill="url(#sn)" /><circle cx={sx} cy={sy} r={46} fill={k > 0.5 ? '#ffb05c' : '#fff0c0'} />
            <g fill={mix3([120, 104, 92], [46, 26, 32])}>
              <path d="M1210 600 V500 C 1212 420, 1226 360, 1250 322 H1290 C 1314 360, 1328 420, 1330 500 V600 Z M1238 324 q 32 -22 64 0 z M1267 306 V276 h6 V306 Z M1326 600 V540 H1336 V520 H1346 V501 H1357 V483 H1368 V466 H1392 V483 H1403 V501 H1414 V520 H1424 V540 H1434 V600 Z M1374 466 q 6 -20 12 0 z" />
              <path d="M1080 600 V556 H1210 V600 Z M1424 600 V566 H1530 V544 H1610 V572 H1690 V552 H1800 V600 Z" />
            </g>
            <path d={`M1270 276 q 16 ${-6 + 3 * Math.sin(t * 5)} 34 2 l-34 12 z`} fill="#b3261e" />
          </g>
          <rect x={WX} y={WY} width={WW} height={WH} fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth={14} />
          <rect x={WX - 14} y={WY - 14} width={WW + 28} height={WH + 28} fill="none" stroke="url(#frm)" strokeWidth={28} />
          <path d={`M${WX + WW / 3} ${WY} V${WY + WH} M${WX + (2 * WW) / 3} ${WY} V${WY + WH} M${WX} ${WY + 130} H${WX + WW}`} stroke="#5f3a1c" strokeWidth={15} /><path d={`M${WX + WW / 3 - 5} ${WY} V${WY + WH} M${WX + (2 * WW) / 3 - 5} ${WY} V${WY + WH} M${WX} ${WY + 125} H${WX + WW}`} stroke="rgba(255,214,150,0.3)" strokeWidth={3} />
          <rect x={WX - 46} y={WY + WH + 26} width={WW + 92} height={26} rx={4} fill="#8a5a30" /><rect x={WX - 46} y={WY + WH + 26} width={WW + 92} height={5} fill="rgba(255,226,170,0.45)" /><rect x={WX - 30} y={WY + WH + 52} width={WW + 60} height={14} fill="rgba(0,0,0,0.3)" />
          {/* the meeting: a long table, empty chairs behind it, a lamp above */}
          {Array.from({ length: 7 }, (_, i) => <g key={i} transform={`translate(${1098 + i * 100} 0)`}><path d="M2 846 V712 q 0 -16 16 -18 q 21 -6 42 0 q 16 2 16 18 V846 Z" fill="url(#chr)" stroke="#1f0f05" strokeWidth={4} /><path d="M20 716 V840 M39 712 V840 M58 716 V840" stroke="rgba(20,8,2,0.6)" strokeWidth={9} /><path d="M10 706 q 29 -12 58 0" stroke={`rgba(255,214,150,${0.25 + 0.4 * lamp})`} strokeWidth={4} fill="none" /></g>)}
          <ellipse cx={1445} cy={1010} rx={520} ry={40} fill="rgba(0,0,0,0.55)" />
          <path d="M1060 930 h30 v84 h-30 z M1800 930 h30 v84 h-30 z" fill="#3a200e" />
          <path d="M1076 836 H1814 L1880 896 H1010 Z" fill="url(#ttop)" /><path d="M1010 896 H1880 V934 H1010 Z" fill="#5b3417" /><path d="M1010 896 H1880" stroke="rgba(255,222,170,0.5)" strokeWidth={4} />
          {Array.from({ length: 7 }, (_, i) => { const x = lerp(1125, 1765, i / 6), l = (x - 1445) * 0.05; return <path key={i} d={`M${x - 24} 846 h48 l${l + 5} 26 h-58 z`} fill={C.paper} stroke="rgba(60,35,10,0.5)" strokeWidth={2} />; })}
          <g opacity={lamp}><path d="M1392 636 H1498 L1830 890 H1060 Z" fill="url(#cone)" /><ellipse cx={1445} cy={866} rx={420} ry={60} fill="url(#pool)" /><circle cx={1445} cy={640} r={120} fill="url(#pool)" /></g>
          <path d="M1445 -40 V590" stroke="#1a0d05" strokeWidth={6} /><path d="M1420 588 H1470 L1506 640 H1384 Z" fill="#3d5a48" stroke="#16241c" strokeWidth={4} /><ellipse cx={1445} cy={641} rx={58} ry={9} fill={lamp > 0.3 ? '#ffe6ac' : '#6d6350'} />
        </Svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(14,7,3,0.8) 0%, rgba(14,7,3,0.5) 40%, rgba(14,7,3,0) 62%)' }} />
      <Box x={100} y={150}><Rv p={on('eve', 0.45)}><div style={big(80, C.goldHi)}>ఏప్రిల్ 4, అదే సాయంత్రం</div></Rv><Rv p={on('meet', 0.45)}><div style={big(62)}>ఆలయ కమిటీ సమావేశం</div></Rv></Box>
      <Paper x={100} y={430} w={900} p={on('notfound', 0.5)} from="L" rot={-0.6} pad="36px 48px 26px">
        <Hd s={66} c={C.ink} style={{ lineHeight: 1.45 }}><Mark p={on('notfound', 0.8, 0.4)}>వెతికినా చెవులు దొరకలేదు</Mark></Hd>
        <Rv p={on('coll', 0.4)} style={{ marginTop: 14 }}><Ui s={46} w={800} c={C.red}>కలెక్టర్ చెప్పినట్టు</Ui></Rv>
      </Paper>
      <Box x={100} y={760}><Rv p={on('later', 0.4)}><Chip s={44}>తర్వాత వచ్చిన వార్తల్లో · 2018 నవంబరు</Chip></Rv></Box>
    </>
  );
};

// ───────────────────────────────────────────────────────────── p26 the inquiry
const inquiry: Scene = (sp) => {
  const { t, d, T, on } = sp;
  const h = since(sp, 'sfx_stamp');
  // the head is left of the pivot, so a positive turn lifts it: rest on the block (0), lift, fall to 0 at the stroke, one small rebound; never below 0
  const sw = h < -0.16 ? 33 * smooth((h + 0.95) / 0.7) : h < 0 ? 33 * (1 - Math.pow((h + 0.16) / 0.16, 2)) : h < 0.3 ? 5 * Math.sin((Math.PI * h) / 0.3) : 0, hit = clamp(h / 0.5);
  return (
    <>
      <Ground t={T} tone="desk" lx={0.75} ly={0.5} />
      <Drift u={t / d} k={0.035}>
        <Box x={110} y={150}><Rv p={on('date', 0.45)}><div style={{ ...big(130, C.goldHi), lineHeight: 1.15 }}>2018 జూన్ 4</div></Rv></Box>
        <DocCard p={on('order', 0.55, -1.2)} x={110} y={360} w={1020} s={50} kicker="ఒడిశా రాష్ట్ర ప్రభుత్వం" title="న్యాయ విచారణకు ఆదేశం" lines={['విషయం: కనిపించని తాళం చెవులు', 'విచారణ: విశ్రాంత హైకోర్టు న్యాయమూర్తి']} lp={[on('sfx_stamp', 0.4), on('judge', 0.45)]} hl={1} hlP={on('judge', 0.9, 0.5)} />
        <Svg>
          <defs><linearGradient id="gv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c98a4c" /><stop offset="0.5" stopColor="#8a4f22" /><stop offset="1" stopColor="#4a260e" /></linearGradient></defs>
          <ellipse cx={1440} cy={850} rx={250} ry={34} fill="rgba(0,0,0,0.45)" />
          <path d="M1240 790 h400 v26 q 0 30 -30 30 h-340 q -30 0 -30 -30 z" fill="url(#gv)" /><rect x={1240} y={786} width={400} height={12} rx={6} fill="#e0a866" />
          {h > 0 && hit < 1 && [0, 1, 2, 3, 4].map((i) => { const a = (-160 + i * 35) * Math.PI / 180, r0 = 200 + 60 * hit, r1 = r0 + 60 * (1 - hit); return <path key={i} d={`M${1440 + r0 * Math.cos(a)} ${790 + 0.6 * r0 * Math.sin(a)} L${1440 + r1 * Math.cos(a)} ${790 + 0.6 * r1 * Math.sin(a)}`} stroke={C.goldHi} strokeWidth={9} strokeLinecap="round" opacity={1 - hit} />; })}
          <g transform={`rotate(${sw} 1790 700)`}>
            <rect x={1440} y={668} width={380} height={30} rx={15} fill="url(#gv)" />
            <rect x={1376} y={580} width={128} height={206} rx={18} fill="url(#gv)" /><rect x={1366} y={606} width={148} height={26} rx={10} fill="#e0a866" /><rect x={1366} y={742} width={148} height={26} rx={10} fill="#e0a866" /><rect x={1392} y={590} width={12} height={196} fill="rgba(255,235,200,0.35)" />
          </g>
        </Svg>
      </Drift>
    </>
  );
};

// ───────────────────────────────────────────────────────────── p28 the envelope
const found: Scene = ({ t, d, on }) => (
  <>
    <Art id="04_record_room" from={[0.5, 0.5, 1.02]} to={[0.76, 0.72, 1.34]} u={smooth(t / d)} scrim="L" scrimK={0.85} />
    <Box x={96} y={230}>
      <Rv p={on('date', 0.45)}><div style={{ ...big(124, C.goldHi), lineHeight: 1.2 }}>2018 జూన్ 13</div></Rv>
      <Rv p={on('room', 0.45)}><div style={big(68)}>జిల్లా రికార్డు గదిలో</div></Rv>
      <Rv p={on('env', 0.45)}><div style={big(68)}>సీలు వేసిన ఒక కవరు</div></Rv>
      <Rv p={on('coll', 0.4)} style={{ marginTop: 34 }}><Chip s={48}>కలెక్టర్ ప్రకటన</Chip></Rv>
    </Box>
  </>
);
const label: Scene = ({ t, d, T, on }) => {
  const words = ['రత్న భండార్', 'డూప్లికేట్', 'తాళం చెవులు'], w = on('sfx_draw', 2.2);
  return (
    <>
      <Ground t={T} tone="desk" lx={0.6} ly={0.35} />
      <AbsoluteFill style={{ transform: `rotate(${-3 + 1.6 * (t / d)}deg) scale(${1 + 0.05 * (t / d)})`, transformOrigin: '50% 50%' }}>
        <Svg>
          <defs><linearGradient id="ev" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d3a870" /><stop offset="1" stopColor="#a77a45" /></linearGradient><radialGradient id="lac" cx="0.38" cy="0.32"><stop offset="0" stopColor="#ef6a55" /><stop offset="0.45" stopColor="#b3261e" /><stop offset="1" stopColor="#5f0f0a" /></radialGradient></defs>
          <rect x={310} y={250} width={1300} height={620} rx={12} fill="rgba(0,0,0,0.5)" transform="translate(12 26)" /><rect x={310} y={250} width={1300} height={620} rx={12} fill="url(#ev)" />
          <path d="M310 256 L960 560 L1610 256" fill="rgba(255,235,195,0.16)" stroke="rgba(70,38,12,0.45)" strokeWidth={5} /><path d="M310 868 L800 486 M1610 868 L1120 486" stroke="rgba(70,38,12,0.28)" strokeWidth={4} fill="none" />
          {Array.from({ length: 26 }, (_, i) => <path key={i} d={`M${330 + (i * 197) % 1240} ${280 + (i * 83) % 570} l${20 + (i * 13) % 40} ${(i % 5) - 2}`} stroke="rgba(80,45,15,0.18)" strokeWidth={3} />)}
          <path d="M960 262 V400" stroke="#efe3c4" strokeWidth={6} />
          <path d="M898 356 q 8 -44 58 -46 q 60 -6 68 44 q 14 54 -40 70 q -66 14 -86 -68" fill="url(#lac)" /><circle cx={962} cy={364} r={34} fill="none" stroke="rgba(60,8,4,0.55)" strokeWidth={6} /><circle cx={962} cy={364} r={19} fill="none" stroke="rgba(60,8,4,0.4)" strokeWidth={5} /><circle cx={962} cy={364} r={6} fill="rgba(60,8,4,0.4)" />
        </Svg>
        <div style={{ position: 'absolute', left: 500, top: 486, width: 920, height: 310, background: C.paper, boxShadow: '0 8px 20px rgba(60,30,8,0.4)', transform: 'rotate(0.8deg)', textAlign: 'center', paddingTop: 34, boxSizing: 'border-box' }}>
          <div style={{ position: 'absolute', inset: 14, border: `4px solid ${C.red}` }} />
          <div style={{ fontFamily: FONT.head, fontSize: 88, lineHeight: 1.4, color: C.ink }}>{words.map((x, i) => <React.Fragment key={x}><span style={{ opacity: clamp(w * 3 - i) }}>{x}{i === 0 ? <br /> : ' '}</span></React.Fragment>)}</div>
        </div>
      </AbsoluteFill>
      <Box x={0} y={136} w={1920} style={{ textAlign: 'center' }}><Rv p={t / 0.4}><div style={big(62)}>కవరు మీద ఇలా రాసి ఉందట</div></Rv></Box>
      <Box x={0} y={878} w={1920} style={{ textAlign: 'center' }}><Chip s={44} p={on('news', 0.4)}>వార్తలు చెప్పిన మాట</Chip></Box>
    </>
  );
};
/** A small picture: someone seen from behind at an open door, lamplight inside. */
const Room85: React.FC<{ t: number }> = ({ t }) => (
  <svg width={230} height={226} viewBox="0 0 230 226" style={{ display: 'block', flex: 'none', borderRadius: 8 }}>
    <defs><radialGradient id="r85" cx="0.5" cy="0.62" r="0.6"><stop offset="0" stopColor="#ffc866" /><stop offset="0.45" stopColor="#a65f22" /><stop offset="1" stopColor="#1e0f06" /></radialGradient><linearGradient id="mshade" x1="0" x2="1"><stop offset="0" stopColor="rgba(20,8,2,0.45)" /><stop offset="0.5" stopColor="rgba(20,8,2,0.1)" /><stop offset="1" stopColor="rgba(255,196,120,0.3)" /></linearGradient></defs>
    <rect width={230} height={226} fill="#6e4a2a" />
    {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M0 ${i * 40 + 6} H230 M${30 + (i % 2) * 44} ${i * 40 + 6} v40 M${186 - (i % 2) * 24} ${i * 40 + 6} v40`} stroke="rgba(30,14,4,0.45)" strokeWidth={3} />)}
    <rect x={44} y={18} width={142} height={186} fill="#9a6d3e" /><rect x={58} y={32} width={114} height={172} fill="url(#r85)" opacity={0.93 + 0.07 * Math.sin(t * 7)} />
    <path d="M58 32 L80 44 V204 H58 Z M172 32 L150 44 V204 H172 Z" fill="#4a2a14" stroke="#1e0f06" strokeWidth={2} />
    <rect y={204} width={230} height={22} fill="#2c190c" />
    <Man x={115} y={210} s={0.72} kind="shirt" />
  </svg>
);
const voices: Scene = (sp) => {
  const { t, d, T, on } = sp;
  const a = on('one', 0.6), b = on('two', 0.7), both = on('both', 0.8), none = on('none', 0.5), nd = on('nodup', 0.35, -0.2);
  const s1 = since(sp, 'two') - 0.4; // the beam leans to the first card, and comes level when the second is hung
  const tilt = -2.6 * easeOut(a) * (s1 < 0 ? 1 : Math.exp(-s1 * 1.5) * Math.cos(s1 * 4.2)), r = (tilt * Math.PI) / 180, cx = 960, cy = 206, arm = 470;
  const end = (s: number) => [cx + s * arm * Math.cos(r), cy + s * arm * Math.sin(r)];
  const [lx, ly] = end(-1), [rx, ry] = end(1);
  const card = (p: number, x: number, y: number, kids: React.ReactNode) => p > 0 && (
    <div style={{ position: 'absolute', left: x - 415, top: y + 74, width: 830, height: 490, boxSizing: 'border-box', borderRadius: 10, background: `linear-gradient(165deg, ${C.paper}, ${C.paper2})`, boxShadow: `0 26px 60px rgba(0,0,0,0.5), 0 0 ${40 * Math.sin(both * Math.PI)}px rgba(255,217,138,0.9)`, padding: '40px 50px', opacity: clamp(p * 1.6), transform: `translateY(${(1 - easeOut(p)) * 60}px) rotate(${Math.sin(T * 0.8 + x) * 0.35}deg)`, transformOrigin: '50% -70px' }}>{kids}</div>
  );
  return (
    <>
      <Art id="04_record_room" from={[0.4, 0.45, 1.2]} to={[0.3, 0.5, 1.32]} u={t / d} dim={0.66} />
      <Svg>
        <path d={`M960 110 V${cy}`} stroke="#7a5626" strokeWidth={16} />
        {([[a, lx, ly], [b, rx, ry]] as const).map(([p, x, y], i) => p > 0 && <path key={i} d={`M${x} ${y} L${x - 230} ${y + 78 + (1 - easeOut(p)) * 60} M${x} ${y} L${x + 230} ${y + 78 + (1 - easeOut(p)) * 60}`} stroke="#d6b26a" strokeWidth={5} opacity={clamp(p * 2)} />)}
        <path d={`M${lx} ${ly} L${rx} ${ry}`} stroke="#5a3b14" strokeWidth={24} strokeLinecap="round" /><path d={`M${lx} ${ly - 3} L${rx} ${ry - 3}`} stroke="#e7b24a" strokeWidth={13} strokeLinecap="round" /><circle cx={cx} cy={cy} r={26} fill="#e7b24a" stroke="#5a3b14" strokeWidth={6} />
      </Svg>
      {card(a, lx, ly, <>
        <Ui s={50} w={800} c={C.red}>కలెక్టర్</Ui>
        <Ui s={42} w={700} c={C.inkSoft}>కవరు దొరికాక · 2018 జూన్</Ui>
        <div style={{ height: 4, background: C.line, margin: '14px 0 34px' }} />
        <Hd s={72} c={C.ink} style={{ lineHeight: 1.45, paddingTop: 52 }}><Mark p={on('one', 0.9, 0.3)}>“ఇది స్వామి మహిమ”</Mark></Hd>
      </>)}
      {card(b, rx, ry, <>
        <Ui s={50} w={800} c={C.red}>1985లో అక్కడే ఉన్న వ్యక్తి</Ui>
        <Ui s={42} w={700} c={C.inkSoft}>2018 జూన్‌లో చెప్పిన మాట</Ui>
        <div style={{ height: 4, background: C.line, margin: '14px 0 34px' }} />
        {nd < 1 && <div style={{ position: 'absolute', left: 50, top: 214, display: 'flex', alignItems: 'center', gap: 34, opacity: clamp((b - 0.45) * 2.4) * (1 - nd), transform: `translateX(${-40 * easeOut(nd)}px)` }}><Room85 t={T} /><Ui s={43} w={800} c={C.ink} style={{ lineHeight: 1.5 }}>లోపలి గది తెరిచినప్పుడు<br />అక్కడే ఉన్నారు</Ui></div>}
        <Rv p={on('nodup', 0.5, 0.1)}><Hd s={72} c={C.ink} style={{ lineHeight: 1.45 }}>తనకు తెలిసినంతలో<br /><Mark p={on('nodup', 0.9, 0.9)}>డూప్లికేట్ చెవులే లేవు</Mark></Hd></Rv>
      </>)}
      <Box x={0} y={832} w={1920} style={{ textAlign: 'center', opacity: 1 - on('none', 0.25, -0.27) }}><Chip s={48} p={both}>రెండూ ఆనాటి వార్తల్లో ఉన్నట్టే</Chip></Box>
      <Box x={0} y={824} w={1920} style={{ textAlign: 'center' }}><Rv p={none}><div style={big(74, C.goldHi)}>మేము ఏ నిర్ణయానికీ రావడం లేదు</div></Rv></Box>
    </>
  );
};

// ───────────────────────────────────────────────────────────── p29 the teaser
const teaser: Scene = (sp) => {
  const { t, d, T, on } = sp;
  // the key comes up to the keyhole, tries twice, draws back, and waits: it never turns
  const push = (a: number, d2: number) => { const q = clamp((t - a) / d2); return Math.sin(Math.PI * q) ** 2; };
  const kx = lerp(430, 1160, smooth((t - 0.1) / 2.3)) + 24 * push(2.5, 0.9) - 34 * smooth((t - 3.1) / 0.7) + 30 * smooth((t - 4) / 0.8) + 24 * push(4.9, 0.9) - 70 * smooth((t - 5.6) / 1.4);
  const jig = 1.3 * (push(2.5, 0.9) + push(4.9, 0.9)) * Math.sin(t * 15) + 0.8 * Math.sin(t * 1.4);
  return (
    <>
      <Ground t={T} tone="night" lx={0.72} ly={0.45} dust={60} />
      <Drift u={t / d} k={0.05}>
        <Svg>
          <defs><radialGradient id="pl" cx="0.4" cy="0.35"><stop offset="0" stopColor="#b98a3e" /><stop offset="1" stopColor="#4f3410" /></radialGradient><radialGradient id="gl"><stop offset="0" stopColor="rgba(255,205,110,0.5)" /><stop offset="1" stopColor="rgba(255,205,110,0)" /></radialGradient></defs>
          <circle cx={1420} cy={470} r={420} fill="url(#gl)" opacity={0.5 + 0.5 * on('work', 0.8)} />
          <circle cx={1420} cy={470} r={215} fill="rgba(0,0,0,0.5)" transform="translate(10 18)" /><circle cx={1420} cy={470} r={210} fill="url(#pl)" stroke="#2c1c08" strokeWidth={8} /><circle cx={1420} cy={470} r={172} fill="none" stroke="rgba(40,24,6,0.6)" strokeWidth={5} />
          {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={1420 + 190 * Math.cos(i * 0.785)} cy={470 + 190 * Math.sin(i * 0.785)} r={10} fill="#e0b566" stroke="#2c1c08" strokeWidth={3} />)}
          <circle cx={1420} cy={440} r={42} fill="#050302" /><path d="M1398 460 L1382 570 H1458 L1442 460 Z" fill="#050302" />
          <g transform={`translate(${kx} 470) rotate(${-90 + jig})`}><g transform="translate(0 -230)"><KeyDraw x={0} y={0} r={0} s={1.9} c="#cfd4d8" /></g></g>
        </Svg>
        <Box x={110} y={160}><Rv p={on('work', 0.45)}><div style={big(92, C.goldHi)}>ఈ చెవులు పని చేస్తాయా?</div></Rv></Box>
        <Box x={110} y={690}><Rv p={on('six', 0.45)}><div style={big(76)}>జవాబు: <span style={{ color: C.goldHi }}>6 ఏళ్ల తర్వాత</span></div></Rv></Box>
      </Drift>
      <YearRibbon at={2024} from={2018} appear={on('six', 0.5, -0.4)} p={on('six', 1.7, 0.2)} y={836} />
    </>
  );
};

// ───────────────────────────────────────────────────────────── p30 cost, and not made public
const cost: Scene = ({ t, d, T, on }) => (
  <>
    <Ground t={T} tone="desk" lx={0.4} ly={0.45} />
    <Drift u={t / d} k={0.05}>
      <Paper x={260} y={210} w={1400} h={640} p={t / 0.4} rot={-0.8} pad="50px 90px">
        {Array.from({ length: 7 }, (_, i) => <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: 150 + i * 70, height: 2, background: 'rgba(40,80,120,0.2)' }} />)}
        <div style={{ position: 'absolute', left: 60, top: 0, bottom: 0, width: 3, background: 'rgba(179,38,30,0.5)' }} />
        <Ui s={56} w={800} c={C.red}>విచారణ ఖర్చు</Ui>
        <div style={{ marginTop: 60, display: 'flex', alignItems: 'baseline', gap: 24, visibility: on('cost') > 0 ? 'visible' : 'hidden' }}><Counter to={22} p={on('cost', 0.8)} s={270} c={C.red} pre="₹" /><Hd s={130} c={C.ink}>లక్షలకు పైగా</Hd></div>
        <Rv p={on('spent', 0.35)} style={{ marginTop: 26 }}><Ui s={48} w={700} c={C.inkSoft}>శాసనసభకు చెప్పిన లెక్క: ₹22,27,918</Ui></Rv>
      </Paper>
    </Drift>
  </>
);
const ReportCover: React.FC<{ s?: number }> = () => (
  <svg width={520} height={660} viewBox="0 0 520 660" style={{ display: 'block' }}>
    {[5, 4, 3, 2, 1].map((i) => <rect key={i} x={20 + i * 5} y={16 + i * 5} width={460} height={610} rx={5} fill={i % 2 ? '#e9dab8' : '#f7ecd4'} stroke="rgba(60,35,10,0.35)" strokeWidth={2} />)}
    <rect x={20} y={16} width={460} height={610} rx={6} fill="#5a3a24" /><rect x={34} y={30} width={432} height={582} rx={4} fill="none" stroke="rgba(231,178,74,0.55)" strokeWidth={3} />
    <rect x={90} y={96} width={320} height={210} rx={4} fill={C.paper} />
    <path d="M250 16 V626 M20 440 H480" stroke="#b3261e" strokeWidth={22} /><path d="M244 16 V626 M20 434 H480" stroke="rgba(255,180,160,0.35)" strokeWidth={4} />
    <path d="M250 440 q -90 -70 -100 -10 q 10 46 100 10 q 90 -70 100 -10 q -10 46 -100 10" fill="none" stroke="#c9372d" strokeWidth={15} /><circle cx={250} cy={440} r={20} fill="#8e1d16" />
  </svg>
);
const unpublished: Scene = ({ t, d, T, on }) => {
  const mv = smooth(on('y24', 0.9)), q = on('later', 0.5);
  return (
    <>
      <Ground t={T} tone="teak" lx={0.5} ly={0.4} />
      <Drift u={t / d} k={0.04}>
        <div style={{ position: 'absolute', left: 700, top: 180, transform: `scale(${1.02 - 0.02 * mv}) rotate(${-1.5 + 1.5 * (t / d)}deg)`, filter: 'drop-shadow(0 30px 40px rgba(0,0,0,0.6))' }}><ReportCover /><div style={{ position: 'absolute', left: 90, top: 96, width: 320, height: 210, paddingTop: 28, boxSizing: 'border-box', borderRadius: 4, background: C.paper, boxShadow: '0 4px 12px rgba(0,0,0,0.4)', textAlign: 'center' }}><Hd s={62} c={C.ink} style={{ lineHeight: 1.35 }}>నివేదిక</Hd><Ui s={44} w={800} c={C.red}>324 పేజీలు</Ui></div></div>
        <Box x={90} y={230} w={560} style={{ textAlign: 'center' }}><Rv p={on('rep', 0.4)}><div style={{ ...big(190, C.goldHi), lineHeight: 1.1 }}>2018</div></Rv><div style={{ marginTop: 60 }}><Stamp p={on('sfx_stamp', 0.3)} s={72}>బయటికి రాలేదు</Stamp></div></Box>
        <Box x={1270} y={230} w={560} style={{ textAlign: 'center' }}><Rv p={on('y24', 0.4)}><div style={{ ...big(190, C.goldHi), lineHeight: 1.1 }}>2024</div></Rv><div style={{ height: 60, margin: '14px 0 30px' }}><Rv p={on('opened', 0.35)}><Ui s={42} w={800} c={C.cream}>లోపలి గది తెరిచాక కూడా</Ui></Rv></div><Stamp p={on('sfx_stamp_2', 0.3)} s={72} rot={5}>బయటికి రాలేదు</Stamp></Box>
        <Box x={0} y={858} w={1920} style={{ textAlign: 'center' }}><Rv p={q}><Chip s={52}>ఆ తర్వాత ఏమైంది? చివర్లో చెబుతాం</Chip></Rv></Box>
      </Drift>
    </>
  );
};

export const SCENES: Record<string, Scene> = {
  shut33, order, towel, banned, seventeen, outside, wire, story84, tendays, doors, search, magazine, knot, threehours, grille, noneed, hooks, reasons, evening, inquiry, seal, found, label, voices, teaser, report, cost, unpublished,
};

const PTI3 = 'ఆధారం: PTI (Business Standard), 2018 ఏప్రిల్ 3', PTI4 = 'ఆధారం: PTI (Business Standard), 2018 ఏప్రిల్ 4', SAM4 = 'ఆధారం: Sambad English, 2018 ఏప్రిల్ 4', SAM24 = 'ఆధారం: Sambad English, 2018 మార్చి 24';
export const META: Record<string, SceneMeta> = {
  shut33: { recon: true, src: 'ఆధారం: శాసనసభ సమాధానం (OrissaPOST, 2019 నవంబర్ 26): చివరిసారి తెరిచింది 1985 జూలై 14' },
  order: { src: 'ఆధారం: OdishaBytes, 2018 మార్చి 26 (కోర్టు ఉత్తర్వు ప్రతిని మేము చూడలేదు)' },
  towel: { src: PTI3, label: 'ఊహాచిత్రం' }, banned: { src: PTI3 }, seventeen: { src: SAM4, label: 'ఊహాచిత్రం' },
  outside: { src: PTI4, label: 'ఊహాచిత్రం' }, wire: { src: PTI3 }, story84: { src: PTI3, label: 'ఊహాచిత్రం' },
  tendays: { src: SAM24 }, doors: { src: SAM24 },
  search: { src: 'మొదటి అచ్చు: Sambad English, 2018 మార్చి 24 · మా వెతుకులాట: 2026 డిసెంబర్ వరకు' },
  magazine: { src: 'ఆధారం: Odisha Review (ఒడిశా ప్రభుత్వ పత్రిక), 2022 జూన్-జూలై' },
  knot: { src: 'ఆధారం: 10TV Telugu, 2024 జూలై 13' },
  threehours: { recon: true, src: PTI4 },
  grille: { recon: true, src: 'ఆధారం: Sambad English, 2018 ఏప్రిల్ 4 · OdishaTV, 2021 ఆగస్టు 26 (రికార్డు ప్రతిని మేము చూడలేదు)' },
  noneed: { recon: true, src: SAM4 },
  hooks: { label: 'ఊహాచిత్రం', src: 'ఆధారం: PTI (Deccan Herald), 2018 జూన్ 4' },
  reasons: { src: 'ఆధారం: Sambad English, 2018 ఏప్రిల్ 4 · PTI (Deccan Herald), 2018 జూన్ 4' },
  evening: { label: 'ఊహాచిత్రం', src: 'ఆధారం: OrissaPOST, 2018 నవంబర్ 30 (సమావేశం మినిట్స్ మేము చూడలేదు)' },
  inquiry: { src: 'ఆధారం: PTI (Deccan Herald), 2018 జూన్ 4' },
  seal: { recon: true, src: 'ఆధారం: OrissaPOST, 2018 జూన్ 5 · OdishaBytes, 2018 జూన్ 6' },
  found: { label: 'ఊహాచిత్రం', src: 'ఆధారం: OrissaPOST, 2018 జూన్ 13' }, label: { label: 'ఊహాచిత్రం', src: 'ఆధారం: OrissaPOST, 2018 జూన్ 13' },
  voices: { src: 'ఆధారం: PTI (The Tribune), 2018 జూన్ 15 · The Statesman, 2018 జూన్ 16' },
  teaser: {},
  report: { src: 'ఆధారం: OrissaPOST, 2018 నవంబర్ 30', label: 'ఊహాచిత్రం' },
  cost: { src: 'ఆధారం: శాసనసభకు రాతపూర్వక సమాధానం (PTI, OrissaPOST), 2019 జూలై 15' },
  unpublished: { src: 'ఆధారం: OrissaPOST, 2018 నవంబర్ 30 · OdishaTV, 2026 ఏప్రిల్ 23' },
};
