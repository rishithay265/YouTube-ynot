import React from 'react';
import { AbsoluteFill } from 'remotion';
import type { Scene, SceneMeta, SP } from '../shell';
import {
  Art, Bd, Box, C, Chip, Counter, FONT, Ground, H, Hd, Icon, Mark, Paper, QBoard, QIcon, Rv, Stamp, Tag, Ui, W,
  backOut, clamp, easeOut, lerp, light, seeded, smooth, type QRow,
} from '../kit';
import { Block, ContactShadow, Dust, LampLight, Panel as Panel3, SearchLight, Stage3D, camPath, handheld, mix, ss, type V3 } from '../three/base';
import { JV_DOOR, JV_DOOR_STAGE, JayaVijayaDoor, TREASURY, TREASURY_STAGE, Treasury } from '../three/sets';
import { IronChest, Padlock, PaperStack, SteelCupboard, TriChest, WoodChest, WoodCupboard } from '../three/props';

// Segment 10, paragraphs 91..99: the four questions are answered one by one, then the close.
//   python3 research/puri/build.py --seg 10
//   research/puri/stills.sh src/episodes/puri/entries/s10.entry.tsx PuriSeg <outDir> <t1,t2,...> 0.5

const RAD = Math.PI / 180;
/** seconds after the beat's start at which a cue is spoken */
const at = (sp: SP, k: string, fb: number) => (sp.bt.cues[k] === undefined ? fb : sp.bt.cues[k] - sp.bt.s);
const Full: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <svg viewBox="0 0 1920 1080" width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, ...style }}>{children}</svg>
);
const Shade: React.FC<{ g: string }> = ({ g }) => <AbsoluteFill style={{ background: g }} />;
const D = 'rgba(12,7,4,';

// the four answers as the film leaves them, in the narrator's words
const R1: QRow = { s: 'bel' };
const R2: QRow = { s: 'off', text: 'దాగిన ఖాళీలు లేవు', note: 'పురావస్తు శాఖ మాట' };
const R3: QRow = { s: 'count' };
const R4: QRow = { s: 'none' };
const OPEN: QRow = { s: 'open' };

// ════════════════════════════════════════════════════════════════ p91  the board comes back
const recap: Scene = ({ t, T, on }) => {
  const f = on('sfx_swoosh', 0.25, 0.75);
  // the plain board and the board with row 1 lit, cross-faded: 'plus-lighter' in its own group makes the sum an exact blend
  const board = (focus?: number) => <QBoard t={T} title="మొదట్లో అడిగిన ప్రశ్నలు" p={clamp((t + 0.15) / 0.5)} rp={[0, 0.16, 0.32, 0.48].map((k) => clamp((t - 0.15 - k) / 0.4))} rows={[OPEN, OPEN, OPEN, OPEN]} focus={focus} />;
  return (
  <>
    <Ground t={T} tone="teak" lx={0.5} ly={0.2} />
    <AbsoluteFill style={{ transform: `scale(${1 + 0.018 * t})` }}>
      {f <= 0 ? board() : f >= 1 ? board(0) : (
        <AbsoluteFill style={{ isolation: 'isolate' }}>
          <AbsoluteFill style={{ opacity: 1 - f }}>{board()}</AbsoluteFill>
          <AbsoluteFill style={{ opacity: f, mixBlendMode: 'plus-lighter' }}>{board(0)}</AbsoluteFill>
        </AbsoluteFill>)}
    </AbsoluteFill>
  </>
  );
};

// ════════════════════════════════════════════════════════════════ p92  snakes
const AMP = 50, PER = 236;
const strand = (sgn: number) => {
  let s = ''; for (let x = -80; x <= 716; x += 12) { const k = AMP * clamp((730 - x) / 120) * sgn; s += `${s ? 'L' : 'M'}${x} ${(345 + k * Math.sin((x / PER) * 2 * Math.PI)).toFixed(1)} `; }
  return s;
};
const SA = `${strand(1)} C770 345 850 372 868 300 C874 272 868 252 864 232`, SB = strand(-1);
const Serpent: React.FC<{ d: string; hood?: boolean }> = ({ d, hood }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke="#0d0906" strokeWidth={54} transform="translate(5 9)" opacity={0.85} />
    <path d={d} stroke="#5b4630" strokeWidth={48} />
    <path d={d} stroke="#8d7150" strokeWidth={36} transform="translate(-1 -4)" />
    <path d={d} stroke="#5b4630" strokeWidth={30} strokeDasharray="3 13" transform="translate(-1 -4)" strokeLinecap="butt" opacity={0.75} />
    <path d={d} stroke="#d9b98a" strokeWidth={6} transform="translate(-4 -15)" opacity={0.5} />
    {hood && (
      <g transform="translate(862 236)">
        <path d="M0 62 C-26 42 -70 8 -62 -42 C-56 -76 -28 -92 0 -92 C28 -92 56 -76 62 -42 C70 8 26 42 0 62 z" fill="#0d0906" transform="translate(5 9)" opacity={0.85} />
        <path d="M0 62 C-26 42 -70 8 -62 -42 C-56 -76 -28 -92 0 -92 C28 -92 56 -76 62 -42 C70 8 26 42 0 62 z" fill="#8d7150" stroke="#5b4630" strokeWidth={6} />
        <path d="M-46 -40 C-42 -64 -22 -78 0 -78" stroke="#d9b98a" strokeWidth={6} opacity={0.7} />
        {/* hood bands only: no eyes or mouth, so the carving never reads as a face */}
        {[-56, -38, -20, -2, 16, 34].map((y, i) => { const w = 40 - Math.abs(i - 1.5) * 7; return <path key={y} d={`M${-w} ${y} Q0 ${y - 7} ${w} ${y}`} stroke="#5b4630" strokeWidth={5} />; })}
      </g>
    )}
  </g>
);
const snakeQ: Scene = ({ t, d, T, on }) => {
  const z = 1.03 + 0.03 * (t / d);
  const half = (
    <>
      <Serpent d={SB} /><Serpent d={SA} hood />
      <g clipPath="url(#s10weave)"><Serpent d={SB} /></g>
    </>
  );
  return (
    <>
      <Ground t={T} tone="stone" lx={0.5} ly={0.25} />
      <Full style={{ transform: `scale(${z})`, transformOrigin: '50% 30%' }}>
        <defs>
          <clipPath id="s10weave">{[0, 1, 2, 3].map((i) => <rect key={i} x={i * PER - PER / 4} y={200} width={PER / 2} height={300} />)}</clipPath>
          <linearGradient id="s10lintel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6a5642" /><stop offset="0.12" stopColor="#4a3b2c" /><stop offset="0.9" stopColor="#33281d" /><stop offset="1" stopColor="#1a130d" /></linearGradient>
          <radialGradient id="s10sweep" cx={0.5} cy={0.5} r={0.5}><stop offset="0" stopColor="#ffd98a" stopOpacity={0.42} /><stop offset="1" stopColor="#ffd98a" stopOpacity={0} /></radialGradient>
        </defs>
        <rect x={-60} y={118} width={2040} height={344} fill="url(#s10lintel)" /><path d="M-60 134 H1980 M-60 446 H1980" stroke="#a08058" strokeWidth={4} opacity={0.5} />
        <g>{half}</g><g transform="translate(1920 0) scale(-1 1)">{half}</g>
        <ellipse cx={lerp(200, 1500, smooth(t / d))} cy={290} rx={520} ry={230} fill="url(#s10sweep)" />
      </Full>
      <Box x={0} y={520} w={W} style={{ textAlign: 'center' }}><Rv p={clamp((t + 0.05) / 0.4)}><Hd s={150} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.3 }}>పాములు కాపలా ఉన్నాయా?</Hd></Rv></Box>
      <Box x={0} y={770} w={W} style={{ textAlign: 'center' }}><Tag k="bel" s={84} label="భక్తుల నమ్మకం" p={on('bel', 0.4)} style={{ transformOrigin: '50% 50%' }} /></Box>
    </>
  );
};

/** a small drawn newspaper; blank = an empty dashed frame */
const News: React.FC<{ x: number; y: number; w: number; blank?: boolean; o?: number; k?: number }> = ({ x, y, w, blank, o = 1, k = 1 }) => {
  const h = w * 1.28;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} opacity={o}>
      {blank ? <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill="rgba(255,246,226,0.07)" stroke="rgba(255,217,138,0.75)" strokeWidth={4} strokeDasharray="14 11" />
        : (
          <>
            <rect x={-w / 2 + 8} y={-h / 2 + 12} width={w} height={h} fill="rgba(0,0,0,0.45)" />
            <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={C.paper} />
            <rect x={-w / 2 + 18} y={-h / 2 + 20} width={w - 36} height={h * 0.11} fill={C.ink} />
            <rect x={-w / 2 + 18} y={-h / 2 + 20 + h * 0.15} width={w - 36} height={h * 0.07} fill={C.red} />
            <rect x={-w / 2 + 18} y={-h / 2 + 20 + h * 0.27} width={(w - 50) * 0.5} height={h * 0.3} fill="rgba(42,26,14,0.3)" />
            {Array.from({ length: 9 }, (_, i) => <rect key={i} x={i < 4 ? 8 : -w / 2 + 18} y={-h / 2 + 20 + h * (0.27 + i * 0.075) + (i > 3 ? 6 : 0)} width={i < 4 ? w / 2 - 26 : (w - 36) * (i === 8 ? 0.6 : 1)} height={h * 0.028} fill="rgba(42,26,14,0.42)" />)}
          </>
        )}
    </g>
  );
};
const print: Scene = (sp) => {
  const { t, d, T, on } = sp;
  const Y = 640, X0 = 280, X1 = 1580, y18 = on('y18', 0.5), none = on('none', 0.3), tb = at(sp, 'blank', 5.5), tn = at(sp, 'none', 6.9);
  const scan = smooth(clamp((t - tb) / (tn - tb + 0.2)));
  const mx = lerp(1330, 560, scan) + (none >= 1 ? 26 * Math.sin((t - tn) * 1.4) : 0);
  const hiss = t - at(sp, 'hiss', 1.9);
  return (
    <>
      <Ground t={T} tone="desk" lx={0.2 + 0.5 * (t / d)} ly={0.35} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.025 * (t / d)})` }}>
        <Full>
          <path d={`M${X0} ${Y} H${lerp(X0, X1, easeOut(clamp((t - 0.3) / 1.3)))}`} stroke={C.gold} strokeWidth={6} strokeLinecap="round" />
          <circle cx={X0} cy={Y} r={18 * backOut(clamp(t / 0.4))} fill={C.goldHi} />
          <circle cx={X1} cy={Y} r={18 * backOut(y18)} fill={C.goldHi} />
          {/* the hiss, as ripples of sound */}
          {hiss > 0 && [0, 1, 2, 3].map((i) => { const q = ((hiss * 0.55 + i * 0.25) % 1), o = Math.sin(q * Math.PI) * clamp(hiss * 2) * (1 - 0.75 * on('y18', 0.6)); return <path key={i} d={`M${660 + q * 330} ${330 - 60 - q * 70} q${54 + q * 40} ${60 + q * 70} 0 ${2 * (60 + q * 70)}`} stroke="#ffcf8a" strokeWidth={9} fill="none" strokeLinecap="round" opacity={o} />; })}
          {[0, 1, 2, 3, 4].map((i) => { const q = backOut(on('blank', 0.3, (4 - i) * 0.12)), x = 560 + i * 176; return q <= 0 ? null : (
            <g key={i}><News x={x} y={440} w={138} blank k={q} />
              {none > 0 && <path d={`M${x - 34} 406 L${x + 34} 474 M${x + 34} 406 L${x - 34} 474`} stroke="#FF7A62" strokeWidth={11} strokeLinecap="round" opacity={on('none', 0.2, i * 0.06)} />}</g>); })}
          {y18 > 0 && <News x={X1 + 20} y={400} w={260} k={backOut(y18)} />}
          {on('blank', 0.3) > 0 && (
            <g transform={`translate(${mx} ${452 + 12 * Math.sin(t * 2)})`} opacity={on('blank', 0.3)}>
              <circle r={92} fill="rgba(255,240,200,0.10)" stroke="#caa04a" strokeWidth={15} /><path d="M66 66 L150 156" stroke="#6b4320" strokeWidth={28} strokeLinecap="round" /><path d="M-56 -36 A66 66 0 0 1 -10 -66" stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.6} />
            </g>
          )}
        </Full>
        <Box x={X0 - 190} y={Y + 24} w={480}><Rv p={clamp(t / 0.4)}><Hd s={124} c={C.goldHi} style={{ ...light, lineHeight: 1.2 }}>1984</Hd></Rv></Box>
        <Box x={X1 - 200} y={Y + 24} w={400} style={{ textAlign: 'center' }}><Rv p={y18}><Hd s={124} c={C.goldHi} style={{ ...light, lineHeight: 1.2 }}>2018</Hd></Rv></Box>
        <Paper x={90} y={250} w={lerp(560, 370, easeOut(on('blank', 0.4)))} h={lerp(270, 220, easeOut(on('blank', 0.4)))} p={on('hiss', 0.45, -0.2)} rot={-1.4} pad="30px 34px" from="L" style={{ overflow: 'hidden' }}>
          <Bd s={lerp(62, 42, easeOut(on('blank', 0.4)))} w={700} style={{ lineHeight: 1.45 }}>“బుస శబ్దం<br />వినిపించింది”</Bd>
        </Paper>
        <Box x={110} y={lerp(496, 446, easeOut(on('blank', 0.4)))}><Tag k="bel" s={46} label="కథ" p={on('story', 0.4)} /></Box>
      </AbsoluteFill>
      <Box x={0} y={796} w={W} style={{ textAlign: 'center' }}><Rv p={Math.min(on('y18', 0.4), 1 - on('none', 0.2, -0.2))}><Hd s={78} c={C.cream} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.3 }}>మాకు దొరికిన మొదటి అచ్చు</Hd></Rv></Box>
      <Box x={0} y={906} w={W} style={{ textAlign: 'center' }}><Rv p={on('blank', 0.5, 0.3)} dy={0}><Ui s={40} c={C.cream} style={light}>ఆనాటి ఒడియా పత్రికలను మేము వెతకలేదు</Ui></Rv></Box>
      <Box x={0} y={796} w={W} style={{ textAlign: 'center' }}>
        <Rv p={on('none', 0.4)}><Hd s={70} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.3 }}>2018 కంటే ముందు అచ్చులో <span style={{ color: '#FF9A80' }}>ఆధారం దొరకలేదు</span></Hd></Rv>
      </Box>
    </>
  );
};

const KIND = { woodCupboard: WoodCupboard, steelCupboard: SteelCupboard, woodChest: WoodChest, ironChest: IronChest };
const noSnake: Scene = (sp) => {
  const { t, d, on } = sp;
  const u = smooth(t / d);
  const cam = handheld(camPath([{ t: -1, pos: [1.35, 1.65, -0.7], look: [-0.5, 0.9, -4], fov: 58 }, { t: d + 0.6, pos: [0.35, 1.5, -1.15], look: [-0.35, 0.7, -4], fov: 55 }], t), t, 0.7);
  const target: V3 = [lerp(0.9, -1.9, u), 0.55 + 0.3 * Math.sin(t * 1.9), -4.0];
  return (
    <>
      <Stage3D cam={cam} q={0.6} shadows {...TREASURY_STAGE} exposure={1.5} envIntensity={0.42}>
        <Treasury t={t} lamp={0.16} outerLamp={0} corridor={false} shadowFrom="none" dust={0.5} />
        <SearchLight pos={[0.95, 1.85, -0.75]} target={target} angle={15} intensity={mix(0.3, 0.8, ss(0.2, 1.6, t))} cone={0.3} castShadow />
        {TREASURY.containers.map((s, i) => { const K = KIND[s.kind]; return <K key={i} position={s.pos} rotation={[0, s.rot * RAD, 0]} seed={i + 1} />; })}
      </Stage3D>
      <Shade g={`linear-gradient(0deg, ${D}0.9) 0%, ${D}0.35) 34%, ${D}0) 55%)`} />
      <Box x={90} y={128}><Rv p={on('y24', 0.4)}><Hd s={150} c={C.goldHi} style={{ ...light, lineHeight: 1.2 }}>2024</Hd></Rv></Box>
      <Box x={90} y={690}>
        <Rv p={on('none', 0.45, -0.7)}><Hd s={124} style={{ ...light, lineHeight: 1.25, whiteSpace: 'nowrap' }}>లోపల పాము కనిపించలేదు</Hd></Rv>
      </Box>
      <Box x={92} y={872}><Tag k="rec" s={48} label="అధికారుల మాట" p={on('said', 0.35)} /></Box>
      <QBoard compact p={on('none', 0.5)} focus={0} rows={[{ s: 'bel', from: 'open', p: on('said', 0.7) }, OPEN, OPEN, OPEN]} />
    </>
  );
};

// ════════════════════════════════════════════════════════════════ p93  tunnel, hidden room: a drawn cut through the building
const FL = 650, CE = 352, IX0 = 700, IX1 = 1200, OX0 = 330, OX1 = 1300;   // floor, ceiling, inner walls, outer walls
const TUN = `M1090 ${FL + 8} C1090 860 1010 880 860 880 H-60 M960 ${FL + 8} C960 770 930 780 840 780 H-60`;
const Blocks: React.FC<{ x: number; y: number; w: number; h: number; seed: number }> = React.memo(({ x, y, w, h, seed }) => {
  const r = seeded(seed), out: React.ReactNode[] = []; let yy = y, n = 0;
  while (yy < y + h - 4) {
    const rh = Math.min(50, y + h - yy); let xx = x - (n % 2 ? 40 : 0);
    while (xx < x + w) { const bw = 78 + r() * 44, a = Math.max(x, xx), b = Math.min(x + w, xx + bw), s = r(); if (b - a > 5) out.push(<rect key={`${n}-${xx | 0}`} x={a + 1.5} y={yy + 1.5} width={b - a - 3} height={rh - 3} rx={5} fill={['#a98a63', '#9b7d58', '#b5966e', '#92744f'][Math.floor(s * 4)]} />); xx += bw; }
    yy += rh; n++;
  }
  return <g><rect x={x} y={y} width={w} height={h} fill="#4c3823" />{out}</g>;
});
const DOTS = (() => {                         // laser points on the inside of the room: [x, y, angle from the scanner]
  const r = seeded(91), out: [number, number, number][] = [], cx = 950, cy = 520;
  for (let i = 0; i < 230; i++) {
    const s = r() * (2 * (FL - CE) + 2 * (IX1 - IX0)); const h = FL - CE, w = IX1 - IX0; let x: number, y: number;
    if (s < h) { x = IX0 + r() * 6; y = CE + s; } else if (s < h + w) { x = IX0 + s - h; y = CE + r() * 6; } else if (s < 2 * h + w) { x = IX1 - r() * 6; y = CE + s - h - w; } else { x = IX0 + s - 2 * h - w; y = FL - r() * 6; }
    out.push([x, y, (Math.atan2(y - cy, x - cx) / (2 * Math.PI) + 1.25) % 1]);
  }
  return out;
})();
const section: Scene = (sp) => {
  const { t, d, T, on } = sp;
  const eye = Math.min(on('eye', 0.4), 1 - on('laser', 0.3, -0.2)), tl = t - at(sp, 'laser', 6.3), las = clamp(tl / 0.3) * (1 - on('radar', 0.3, 0.6)), sweep = clamp(tl / 1.5);
  const tr = t - at(sp, 'radar', 7), rad = clamp(tr / 0.3) * (1 - on('none', 0.4, 0.9)), cart = lerp(IX0 + 40, IX1 - 60, smooth(clamp(tr / 3.2)));
  const none = on('none', 0.9), ghost = 1 - 0.9 * smooth(none);
  const cam = camPath([{ t: -1, pos: [900, 560, 1.0], look: [0, 0, 0] }, { t: 2.4, pos: [870, 560, 1.1], look: [0, 0, 0] }, { t: 6, pos: [960, 545, 1.045], look: [0, 0, 0] }, { t: d + 1, pos: [960, 540, 1.0], look: [0, 0, 0] }], t).pos;
  const look = Math.sin(t * 1.7) * 42;
  const pulse = 0.75 + 0.25 * Math.sin(T * 4);
  return (
    <>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, #2a2230 0%, #54382c 40%, #7a5234 60%)' }} />
      <AbsoluteFill style={{ transform: `translate(${W / 2 - cam[0]}px, ${H / 2 - cam[1] + 26}px) scale(${cam[2]})`, transformOrigin: `${cam[0]}px ${cam[1]}px` }}>
        <Full style={{ overflow: 'visible' }}>
          <defs>
            <linearGradient id="s10soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5e4127" /><stop offset="0.35" stopColor="#48301c" /><stop offset="1" stopColor="#22150c" /></linearGradient>
            <radialGradient id="s10room" cx={0.5} cy={0.6} r={0.7}><stop offset="0" stopColor="#7b5a34" /><stop offset="1" stopColor="#2a1c10" /></radialGradient>
          </defs>
          <rect x={-200} y={FL + 40} width={2400} height={700} fill="url(#s10soil)" />
          {Array.from({ length: 60 }, (_, i) => { const r = seeded(i + 5); return <ellipse key={i} cx={-100 + r() * 2150} cy={FL + 70 + r() * 380} rx={8 + r() * 20} ry={5 + r() * 9} fill="#7a5a3a" opacity={0.35 + r() * 0.3} />; })}
          <rect x={IX0} y={CE} width={IX1 - IX0} height={FL - CE} fill="url(#s10room)" />
          <Blocks x={OX0} y={CE - 60} w={IX0 - OX0} h={FL - CE + 100} seed={3} /><Blocks x={IX1} y={CE - 60} w={OX1 - IX1} h={FL - CE + 100} seed={8} />
          <Blocks x={IX0} y={CE - 60} w={IX1 - IX0} h={60} seed={12} /><Blocks x={-200} y={FL} w={2400} h={44} seed={21} />
          <path d={`M${OX0 - 26} ${CE - 60} H${OX1 + 26} L${OX1 - 60} ${CE - 100} H${OX0 + 60} z`} fill="#8a6d49" stroke="#4c3823" strokeWidth={4} />
          {/* the two things people ask about: only outlines */}
          <g opacity={ghost * smooth(on('tun', 0.8))}><path d={TUN} fill="none" stroke="#FFD98A" strokeWidth={8} strokeDasharray="26 18" strokeDashoffset={-T * 22} opacity={pulse} /></g>
          <g opacity={ghost * smooth(on('room', 0.6))}><rect x={430} y={436} width={180} height={FL - 440} rx={6} fill="rgba(20,12,6,0.62)" stroke="#FFD98A" strokeWidth={8} strokeDasharray="22 16" strokeDashoffset={-T * 22} opacity={pulse} /></g>
          {/* 1: the committee looks */}
          {eye > 0 && <g transform={`translate(950 500) scale(${1.5 * backOut(eye)})`} opacity={eye}>
            <path d={`M0 0 L${-150 + look} 100 L${40 + look} 100 z`} fill="rgba(255,230,160,0.28)" />
            <path d="M-62 0 Q0 -52 62 0 Q0 52 -62 0 z" fill="#FFF6E2" stroke="#2A1A0E" strokeWidth={6} /><circle cx={look * 0.4} cy={0} r={20} fill="#6b4320" /><circle cx={look * 0.4} cy={0} r={9} fill="#120a05" /></g>}
          {/* 2: laser points gather on the walls */}
          {tl > 0 && <g>
            {DOTS.map(([x, y, a], i) => a < sweep ? <circle key={i} cx={x} cy={y} r={4} fill="#ff6a4d" opacity={0.95 - 0.35 * on('radar', 0.6)} /> : null)}
            {las > 0 && <g opacity={las}><path d={`M950 520 L${950 + 900 * Math.cos((sweep - 0.25) * 2 * Math.PI)} ${520 + 900 * Math.sin((sweep - 0.25) * 2 * Math.PI)}`} stroke="#ff5a3c" strokeWidth={5} clipPath="url(#s10in)" /><path d={`M950 536 L910 ${FL} M950 536 L990 ${FL} M950 536 V${FL}`} stroke="#1b1b1b" strokeWidth={8} strokeLinecap="round" /><rect x={924} y={490} width={52} height={54} rx={10} fill="#e9e4da" stroke="#1b1b1b" strokeWidth={5} /><circle cx={950} cy={516} r={11} fill="#ff5a3c" /></g>}
            <clipPath id="s10in"><rect x={IX0} y={CE} width={IX1 - IX0} height={FL - CE} /></clipPath></g>}
          {/* 3: radar goes down */}
          {rad > 0 && <g opacity={rad} transform={`translate(${cart} ${FL})`}>
            {[0, 1, 2, 3].map((i) => { const q = (tr * 0.7 + i * 0.25) % 1, R = 40 + q * 270; return <path key={i} d={`M${-R * 0.64} ${R * 0.77} A${R} ${R} 0 0 0 ${R * 0.64} ${R * 0.77}`} fill="none" stroke="#8fd3ff" strokeWidth={8} strokeLinecap="round" opacity={(1 - q) * 0.95} />; })}
            <path d="M-34 -36 L-104 -150" stroke="#2b2b2b" strokeWidth={9} strokeLinecap="round" /><rect x={-48} y={-52} width={96} height={40} rx={8} fill="#E7B24A" stroke="#2b1b0c" strokeWidth={5} /><circle cx={-28} cy={-10} r={12} fill="#2b2b2b" /><circle cx={28} cy={-10} r={12} fill="#2b2b2b" /></g>}
        </Full>
        <Box x={110} y={798}><Rv p={Math.min(on('tun', 0.4, 0.3), 1 - on('none', 0.5))}><Hd s={62} c={C.goldHi} style={{ ...light, lineHeight: 1 }}>సొరంగం?</Hd></Rv></Box>
        <Box x={400} y={498} w={240} style={{ textAlign: 'center' }}><Rv p={Math.min(on('room', 0.4, 0.2), 1 - on('none', 0.5))}><Hd s={48} c={C.goldHi} style={{ ...light, lineHeight: 1.25 }}>దాగిన<br />గది?</Hd></Rv></Box>
      </AbsoluteFill>
      <Shade g={`linear-gradient(180deg, ${D}0.85) 0%, ${D}0.5) 20%, ${D}0) 32%)`} />
      <Box x={90} y={108}><Rv p={clamp((t + 0.05) / 0.4)}><Hd s={88} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.3 }}>రహస్య సొరంగం, దాగిన గది ఉన్నాయా?</Hd></Rv></Box>
      <Paper x={1330} y={290} w={534} p={on('eye', 0.5)} from="R" rot={0.8} pad="24px 32px 20px">
        <Ui s={40} c={C.inkSoft}>కంటితో చూసిన కమిటీ</Ui>
        <Rv hold p={on('unseen', 0.4)}><Hd s={62} c={C.ink} style={{ lineHeight: 1.3 }}>సొరంగం కనిపించలేదు</Hd></Rv>
      </Paper>
      <Paper x={1330} y={600} w={534} p={on('laser', 0.5)} from="R" rot={-0.8} pad="24px 32px 20px">
        <Ui s={40} c={C.inkSoft}>లేజర్ స్కాన్, రాడార్ తర్వాత</Ui>
        {on('asi', 0.1) <= 0 && <div style={{ position: 'absolute', left: 32, right: 32, top: 124, height: 22, borderRadius: 11, background: 'rgba(42,26,14,0.14)', overflow: 'hidden' }}><div style={{ width: `${100 * clamp((t - at(sp, 'laser', 6.3)) / 2)}%`, height: '100%', background: C.gold }} /></div>}
        <Rv hold p={on('asi', 0.4)}><Bd s={48} c={C.rec} w={900}>పురావస్తు శాఖ</Bd></Rv>
        <Rv hold p={on('none', 0.4, -0.4)}><Hd s={62} c={C.ink} style={{ lineHeight: 1.3 }}><Mark p={on('none', 0.8, 0.2)}>దాగిన ఖాళీలు లేవు</Mark></Hd></Rv>
      </Paper>
    </>
  );
};

/** the survey report: closed, taped, not public */
const survey: Scene = ({ t, d, T, on }) => {
  const r = seeded(4);
  return (
    <>
      <Ground t={T} tone="night" lx={0.35} ly={0.4} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.05 * (t / d)})` }}>
        {[2, 1, 0].map((i) => (
          <Paper key={i} x={170 + i * 9} y={150 + i * 9} w={560} h={690} p={clamp((t + 0.1) / 0.35)} rot={-3 + i * 1.4} from="L" pad="60px 50px">
            {i === 0 && <><Hd s={78} c={C.ink} style={{ textAlign: 'center', lineHeight: 1.3 }}>సర్వే<br />నివేదిక</Hd>
              <div style={{ marginTop: 40 }}>{Array.from({ length: 8 }, (_, k) => <div key={k} style={{ height: 13, borderRadius: 6, background: 'rgba(42,26,14,0.26)', width: `${62 + r() * 38}%`, marginBottom: 19 }} />)}</div></>}
          </Paper>
        ))}
        <div style={{ position: 'absolute', left: 130, top: 610, width: 660 * easeOut(on('shut', 0.35, -0.4)), height: 74, background: `linear-gradient(180deg, ${C.red}, ${C.redDeep})`, transform: 'rotate(-3deg)', boxShadow: '0 12px 26px rgba(0,0,0,0.5)' }} />
        {on('shut', 0.35, -0.3) > 0 && <div style={{ position: 'absolute', left: 398, top: 588, width: 116, height: 116, borderRadius: '50%', background: C.paper, border: `8px solid ${C.redDeep}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${backOut(on('shut', 0.35, -0.3))})` }}><Icon k="lock" s={66} c={C.redDeep} /></div>}
      </AbsoluteFill>
      <Box x={880} y={300} w={980}>
        <Rv p={on('rep', 0.4)}><Hd s={104} style={{ ...light, whiteSpace: 'nowrap' }}>సర్వే నివేదిక మాత్రం</Hd></Rv>
        <div style={{ marginTop: 40, height: 220 }}><Stamp p={on('shut', 0.3)} s={118} rot={-4}>బహిరంగం కాలేదు</Stamp></div>
      </Box>
      <QBoard compact p={clamp((t + 0.1) / 0.4)} focus={1} rows={[{ s: 'bel' }, { s: 'off', from: 'open', p: on('shut', 0.7, 0.1) }, OPEN, OPEN]} />
    </>
  );
};

// ════════════════════════════════════════════════════════════════ p94  the jewels
const Orn: React.FC<{ k: number; c: string }> = ({ k, c }) => {
  const st = { fill: 'none', stroke: c, strokeWidth: 5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg width={118} height={118} viewBox="0 0 100 100">
      {k === 0 && <g {...st}><path d="M16 74 L10 34 L32 54 L50 22 L68 54 L90 34 L84 74 z" /><path d="M16 84 H84" /><circle cx={50} cy={62} r={5} /></g>}
      {k === 1 && <g {...st}><path d="M14 16 C14 58 32 72 50 74 C68 72 86 58 86 16" strokeDasharray="1 11" strokeWidth={9} /><path d="M50 74 L38 84 L50 96 L62 84 z" /></g>}
      {k === 2 && <g {...st}><ellipse cx={50} cy={50} rx={38} ry={34} /><ellipse cx={50} cy={50} rx={26} ry={22} />{[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={50 + 32 * Math.cos(a * RAD)} cy={50 + 28 * Math.sin(a * RAD)} r={2} />)}</g>}
      {k === 3 && <g {...st}><path d="M50 10 a9 9 0 1 1 -1 0" /><path d="M26 56 a24 24 0 0 1 48 0 z" /><path d="M30 62 v12 M43 62 v20 M57 62 v20 M70 62 v12" /><path d="M50 28 v6" /></g>}
      {k === 4 && <g {...st}><circle cx={50} cy={62} r={28} /><path d="M50 34 L36 20 L42 8 H58 L64 20 z" /></g>}
      {k === 5 && <g {...st}><path d="M8 46 Q50 66 92 46 L88 66 Q50 86 12 66 z" /><path d="M50 58 l-8 9 8 10 8 -10 z" /><path d="M24 56 v13 M76 56 v13" /></g>}
    </svg>
  );
};
const match: Scene = (sp) => {
  const { t, d, T, on } = sp; const tc = at(sp, 'count', 1.8), N = 24, DONE = 17, not = on('not', 0.4);
  return (
    <>
      <Ground t={T} tone="desk" lx={0.6 - 0.3 * (t / d)} ly={0.25} />
      <Box x={90} y={116}><Rv p={clamp((t + 0.05) / 0.4)}><Hd s={104} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.3 }}>నగలు మాయమయ్యాయా?</Hd></Rv></Box>
      <AbsoluteFill style={{ transform: `scale(${1 + 0.02 * (t / d)})`, transformOrigin: '50% 60%' }}>
        <div style={{ position: 'absolute', left: 90, top: 276, width: 1740, height: 546, borderRadius: 18, background: 'linear-gradient(160deg, #5a3a1e, #38220f)', border: '3px solid rgba(231,178,74,0.55)', boxShadow: '0 30px 70px rgba(0,0,0,0.55), 0 0 40px rgba(0,0,0,0.6) inset', opacity: clamp(t / 0.35) }} />
        {Array.from({ length: N }, (_, i) => {
          const col = i % 8, row = Math.floor(i / 8), a = backOut(clamp((t - 0.1 - i * 0.025) / 0.35)), done = i < DONE, q = done ? clamp((t - tc - i * 0.075) / 0.25) : 0, ok = done ? on('ok', 0.3, i * 0.03) : 0;
          return (
            <div key={i} style={{ position: 'absolute', left: 118 + col * 213, top: 302 + row * 168, width: 193, height: 156, borderRadius: 12, transform: `scale(${a * (1 + 0.08 * Math.sin(q * Math.PI))})`, boxSizing: 'border-box',
              background: q > 0 ? `rgba(247,236,212,${0.95 * q})` : 'rgba(20,12,6,0.45)', border: q > 0 ? `3px solid ${C.gold}` : `4px dashed rgba(255,217,138,${not > 0 ? 0.55 + 0.45 * Math.sin(T * 6) : 0.4})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Orn k={(i * 5 + row) % 6} c={q > 0.5 ? '#9a6210' : 'rgba(255,217,138,0.6)'} />
              {ok > 0 && <div style={{ position: 'absolute', right: -8, top: -10, width: 54, height: 54, borderRadius: '50%', background: C.rec, border: '3px solid #fff', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${backOut(ok)})` }}><Icon k="ok" s={36} c="#fff" /></div>}
            </div>
          );
        })}
      </AbsoluteFill>
      <Box x={90} y={846} style={{ display: 'flex', alignItems: 'center', gap: 30 }}>
        <Rv p={on('ok', 0.4)}><Hd s={64} style={{ ...light, whiteSpace: 'nowrap' }}>లెక్కించినవి సరిపోతున్నాయి</Hd></Rv>
        <Tag k="rec" s={44} label="అధికారుల మాట" p={on('said', 0.35)} />
      </Box>
      <Box r={90} y={846}><Rv p={not} dx={40} dy={0}><Hd s={64} c={C.goldHi} style={{ ...light, whiteSpace: 'nowrap' }}>లెక్క పూర్తి కాలేదు</Hd></Rv></Box>
    </>
  );
};

const CH: { pos: V3; rot: number; s: number }[] = [{ pos: [-1.12, 0.006, -3.35], rot: 52, s: 0.78 }, { pos: [0.12, 0.006, -3.55], rot: 44, s: 0.88 }, { pos: [1.35, 0.006, -3.25], rot: 38, s: 0.7 }];
const chests: Scene = ({ t, d, T, on }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-1.3, 0.8, -0.9], look: [0.1, 0.4, -3.5], fov: 46 }, { t: d + 1, pos: [0.6, 1.25, -1.15], look: [0.1, 0.28, -3.5], fov: 46 }], t), t, 0.6);
  return (
    <>
      <Stage3D shadows {...TREASURY_STAGE} exposure={1.6} envIntensity={0.75} q={0.6} cam={cam}>
        <Treasury t={T} repair={1} lamp={1} outerLamp={0.35} corridor={false} diya={false} />
        <LampLight pos={[-0.9, 1.45, -1.9]} t={T} intensity={0.75} flame={false} halo={0} />
        {CH.map((q, i) => <group key={i}><TriChest locked position={q.pos} rotation={[0, q.rot * RAD, 0]} scale={q.s} seed={i + 1} /><ContactShadow pos={[q.pos[0], 0.012, q.pos[2]]} size={[1.5 * q.s, 1.1 * q.s]} rot={q.rot} opacity={0.55} /></group>)}
      </Stage3D>
      <Shade g={`linear-gradient(0deg, ${D}0.85) 0%, ${D}0.1) 36%, ${D}0) 60%, ${D}0.6) 100%)`} />
      <Box x={90} y={124}><Rv p={clamp((t + 0.05) / 0.35)}><Hd s={150} c={C.goldHi} style={{ ...light, lineHeight: 1.25 }}>3 పాత పెట్టెలు</Hd></Rv></Box>
      <Box x={90} y={790}><Rv p={on('open', 0.35, -0.2)}><Hd s={104} style={{ ...light, lineHeight: 1.3 }}>ఇంకా తెరవాల్సి ఉంది</Hd></Rv></Box>
    </>
  );
};

const confid: Scene = ({ t, d, T, on }) => {
  const inn = smooth(on('shut', 0.7, -0.5)), lock = on('shut', 0.35, 0.15);
  return (
    <>
      <Ground t={T} tone="teak" lx={0.65} ly={0.35} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.035 * (t / d)})` }}>
        <div style={{ position: 'absolute', left: 1010, top: 170, width: 780, height: 700 }}>
          <div style={{ position: 'absolute', left: 30, top: 170, width: 720, height: 520, borderRadius: '18px 18px 14px 14px', background: 'linear-gradient(180deg, #7a4d22, #4d2f14)' }} />
          <div style={{ position: 'absolute', left: 30, top: 132, width: 270, height: 60, borderRadius: '16px 16px 0 0', background: '#7a4d22' }} />
          <Paper x={110} y={lerp(-30, 300, inn)} w={560} h={400} p={clamp((t + 0.1) / 0.3)} rot={lerp(-3, 0, inn)} pad="34px 40px">
            <Hd s={76} c={C.ink} style={{ textAlign: 'center' }}>తుది నివేదిక</Hd>
            {[92, 80, 96, 60].map((w, i) => <div key={i} style={{ height: 13, borderRadius: 6, background: 'rgba(42,26,14,0.24)', width: `${w}%`, marginTop: 20 }} />)}
          </Paper>
          <div style={{ position: 'absolute', left: 0, top: 330, width: 780, height: 370, borderRadius: 18, background: 'linear-gradient(180deg, #b07a3a, #7d4f20)', boxShadow: '0 -14px 34px rgba(0,0,0,0.45), 0 30px 60px rgba(0,0,0,0.5)', border: '2px solid rgba(255,217,138,0.35)', boxSizing: 'border-box' }} />
          {lock > 0 && <div style={{ position: 'absolute', left: 290, top: 390, width: 200, height: 200, borderRadius: '50%', background: C.redDeep, border: `8px solid ${C.goldHi}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${2 - backOut(lock)})`, opacity: clamp(lock * 2), boxShadow: '0 14px 34px rgba(0,0,0,0.5)' }}><Icon k="lock" s={116} c={C.goldHi} /></div>}
        </div>
      </AbsoluteFill>
      <Box x={90} y={300} w={900}>
        <Rv p={clamp((t + 0.05) / 0.35)}><Hd s={100} style={{ ...light, lineHeight: 1.3 }}>తుది నివేదిక</Hd></Rv>
        <Rv p={on('shut', 0.4)}><Hd s={150} c={C.goldHi} style={{ ...light, lineHeight: 1.3 }}>గోప్యంగానే</Hd></Rv>
        <Rv p={on('who', 0.4)} style={{ marginTop: 26, display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'flex-start' }}><Chip s={48}>న్యాయ శాఖ మంత్రి · 2026 సెప్టెంబరు</Chip></Rv>
      </Box>
    </>
  );
};
const noFinal: Scene = ({ t, d, T, on }) => (
  <>
    <Ground t={T} tone="teak" lx={0.5} ly={0.6} />
    <AbsoluteFill style={{ transform: `scale(${1 + 0.02 * (t / d)})`, transformOrigin: '50% 50%' }}>
      <QBoard t={T} title={null} y={128} p={clamp((t + 0.15) / 0.4)} focus={2} rows={[R1, R2, { ...R3, p: on('so', 0.8, 0.45) }, OPEN]} />
    </AbsoluteFill>
    <Box x={0} y={772} w={W} style={{ textAlign: 'center' }}><Rv p={on('no', 0.4)}><Hd s={112} c={C.goldHi} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.35 }}>తుది జవాబు మా దగ్గర లేదు</Hd></Rv></Box>
  </>
);

// ════════════════════════════════════════════════════════════════ p95  the keys
const GL = TREASURY.gateLocks;
const keysQ: Scene = (sp) => {
  const { t, d, on } = sp;
  const cam = handheld(camPath([
    { t: -1, pos: [-0.3, 1.02, 1.55], look: [-0.06, 1.21, 0.4], fov: 42 },
    { t: d + 1, pos: [0.06, 1.24, 1.62], look: [0.0, 1.19, 0.4], fov: 42 },
  ], t), t, 0.35);
  return (
    <>
      <Stage3D cam={cam} q={0.72} shadows {...TREASURY_STAGE} exposure={1.3} envIntensity={0.75} envRot={-20 + t * 9}>
        <Treasury t={t} lamp={0.5} outerLamp={0.25} corridor={false} shadowFrom="none" dust={0} />
        <LampLight pos={[mix(-0.6, 0.0, ss(0, d, t)), 1.62, 1.35]} t={t} intensity={0.62} flame={false} halo={0} castShadow />
        {GL.map((p, i) => <Padlock key={i} position={p} metal={i === 1 ? 'brass' : 'iron'} seal={i === 2} seed={i + 1} sway={0.4 * Math.sin(t * 1.1 + i)} />)}
        <Dust t={t} light={[-0.2, 1.4, 1.1]} centre={[0.2, 1.1, 0.7]} size={[1.2, 1, 0.4]} count={70} mote={0.003} reach={0.9} />
      </Stage3D>
      <Shade g={`linear-gradient(90deg, ${D}0.86) 0%, ${D}0.6) 34%, ${D}0) 58%)`} />
      <Box x={90} y={270}>
        <Rv p={clamp((t + 0.05) / 0.4)} dx={-50} dy={0}><Hd s={134} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.28 }}>తాళం చెవులు</Hd></Rv>
        <Rv p={on('what', 0.4)} dx={-50} dy={0}><Hd s={134} c={C.goldHi} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.28 }}>ఏమయ్యాయి?</Hd></Rv>
        <div style={{ marginTop: 46 }}><Tag k="unk" s={62} label="బహిరంగ జవాబు లేదు" p={on('none', 0.4)} /></div>
      </Box>
    </>
  );
};
const report: Scene = (sp) => {
  const { t, d, on } = sp; const ti = at(sp, 'in', 4.3);
  const cam = handheld(camPath([
    { t: -1.2, pos: [0.42, 0.34, 0.56], look: [-0.16, 0.02, 0], fov: 36 },
    { t: ti - 0.3, pos: [0.02, 0.3, 0.62], look: [-0.17, 0.035, 0], fov: 35 },
    { t: d + 1, pos: [-0.12, 0.2, 0.52], look: [-0.13, 0.04, 0], fov: 35 },
  ], t), t, 0.3);
  const inn = on('in', 0.4), a = 1 - on('in', 0.25, -0.25);
  return (
    <>
      <Stage3D cam={cam} q={0.65} shadows exposure={1.1} envIntensity={0.75} envRot={t * 6}>
        <LampLight pos={[0.36, 0.44, 0.02]} t={t} intensity={0.3} flame={false} halo={0} castShadow />
        <Panel3 size={[4, 2]} mat="plaster" position={[0, 0.8, -0.95]} receiveShadow />
        <Block size={[2.6, 0.05, 1.4]} mat="teak" r={0.006} position={[0, -0.0251, 0]} receiveShadow />
        <PaperStack pages={324} rotation={[0, 0.32, 0]} />
        <Dust t={t} light={[0.3, 0.35, 0.05]} centre={[0, 0.2, 0.05]} size={[0.8, 0.3, 0.3]} count={60} mote={0.0016} reach={0.4} />
      </Stage3D>
      <Shade g={`linear-gradient(90deg, ${D}0.88) 0%, ${D}0.62) 34%, ${D}0) 60%)`} />
      {a > 0 && on('n324', 0.1) > 0 && <Box x={90} y={250} style={{ opacity: a }}>
        <Counter to={324} p={on('n324', 1.1)} s={300} />
        <Rv p={on('pages', 0.4)}><Hd s={92} style={{ ...light, lineHeight: 1.3 }}>పేజీల<br />విచారణ నివేదిక</Hd></Rv>
      </Box>}
      {inn > 0 && <Box x={90} y={230}>
        <Rv p={inn}><Hd s={96} style={{ ...light, lineHeight: 1.3 }}>అందులో జవాబు</Hd></Rv>
        <div style={{ display: 'flex', gap: 46, marginTop: 24 }}>
          {([['yes', 'ఉందా?'], ['no', 'లేదా?']] as const).map(([k, s], i) => <Rv key={k} p={on(k, 0.35)}><Hd s={150} c={C.goldHi} style={{ ...light, lineHeight: 1.35, whiteSpace: 'nowrap', transform: `translateY(${8 * Math.sin(t * 2.4 + i * Math.PI)}px)` }}>{s}</Hd></Rv>)}
        </div>
        <div style={{ marginTop: 44 }}><Tag k="unk" s={60} label="బయటివాళ్లకు తెలియదు" p={on('out', 0.4)} /></div>
      </Box>}
    </>
  );
};
const court: Scene = ({ t, d, on }) => {
  const go = smooth(on('before', 1.3)), x = lerp(210, 640, go);
  return (
    <>
      <Art id="10_court" from={[0.5, 0.5, 1.06]} to={[0.42, 0.42, 1.2]} u={t / d} scrim="L" />
      <Box x={90} y={124}><Rv p={clamp((t + 0.05) / 0.4)}><Hd s={128} c={C.goldHi} style={{ ...light, lineHeight: 1.25 }}>2026 ఫిబ్రవరి</Hd></Rv></Box>
      <Paper x={90} y={326} w={920} p={on('hc', 0.5)} from="L" rot={-0.8} pad="34px 46px 26px">
        <Ui s={46} c={C.red} w={800}>హైకోర్టు ఆదేశం</Ui>
        <Bd s={62} style={{ lineHeight: 1.45, marginTop: 4 }}>నివేదికను <Mark p={on('before', 0.7)}>శాసనసభ ముందు</Mark> పెట్టాలి</Bd>
      </Paper>
      <Box x={90} y={700} w={920} h={240} style={{ opacity: on('hc', 0.4, 0.5), borderRadius: 18, background: 'rgba(24,14,8,0.86)', border: '1.5px solid rgba(231,178,74,0.6)' }}>
        <svg width={920} height={240} viewBox="0 0 920 240">
          <path d="M210 92 H700" stroke="rgba(255,246,226,0.35)" strokeWidth={6} strokeDasharray="4 18" strokeLinecap="round" />
          <path d={`M210 92 H${x}`} stroke={C.gold} strokeWidth={7} strokeLinecap="round" />
          <g transform="translate(130 92)" stroke={C.goldHi} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M-52 40 H52 M-44 -14 H44 L0 -46 z M-34 -14 V32 M-12 -14 V32 M12 -14 V32 M34 -14 V32" /></g>
          <g transform="translate(784 92)" stroke={C.goldHi} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M-62 40 H62 M-54 32 V4 H54 V32 M-34 4 A34 34 0 0 1 34 4 M0 -30 V-52 M-24 32 V16 M0 32 V16 M24 32 V16" /></g>
          <g transform={`translate(${x} ${92 - 10 * Math.sin(go * Math.PI)}) rotate(${-6 + 12 * go})`}><rect x={-30} y={-40} width={60} height={78} rx={4} fill={C.paper} stroke={C.red} strokeWidth={5} /><path d="M-16 -20 H16 M-16 -4 H16 M-16 12 H8" stroke="rgba(42,26,14,0.55)" strokeWidth={5} /></g>
        </svg>
        <Box x={0} y={156} w={260} style={{ textAlign: 'center' }}><Ui s={44} c={C.cream}>హైకోర్టు</Ui></Box>
        <Box x={654} y={156} w={260} style={{ textAlign: 'center' }}><Ui s={44} c={C.cream}>శాసనసభ</Ui></Box>
      </Box>
      <Box x={1060} y={870}><Tag k="rec" s={48} p={on('order', 0.4)} /></Box>
    </>
  );
};
const site: Scene = ({ t, d, T, on }) => {
  const cur = smooth(clamp((t - 0.2) / 1.0));
  return (
    <>
      <Ground t={T} tone="desk" lx={0.7} ly={0.3} />
      <Box x={280} y={132} w={1360} h={800} style={{ borderRadius: 20, overflow: 'hidden', background: C.paper, boxShadow: '0 34px 90px rgba(0,0,0,0.6)', transform: `perspective(2200px) rotateY(${lerp(-7, 3, t / d)}deg) translateY(${(1 - easeOut(clamp((t + 0.1) / 0.45))) * 70}px) scale(${1 + 0.02 * (t / d)})`, opacity: clamp((t + 0.1) / 0.25) }}>
        <div style={{ height: 76, background: C.teak, display: 'flex', alignItems: 'center', gap: 16, padding: '0 28px' }}>
          {['#b3261e', '#e7b24a', '#1f6b4a'].map((c) => <span key={c} style={{ width: 22, height: 22, borderRadius: '50%', background: c }} />)}
          <div style={{ flex: 1, height: 44, borderRadius: 22, background: 'rgba(255,246,226,0.14)', marginLeft: 20 }} />
        </div>
        <Box x={60} y={118} w={1240}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 90 }}>
            <Rv hold p={on('site', 0.4)}><Ui s={52} c={C.red} w={800}>ఒక వార్తా సైట్</Ui></Rv>
            <Rv hold p={on('apr', 0.4)}><Hd s={72} c={C.ink}>2026 ఏప్రిల్</Hd></Rv>
          </div>
          <div style={{ height: 3, background: C.line, margin: '10px 0 22px' }} />
          <Bd s={74} w={900} style={{ lineHeight: 1.4, whiteSpace: 'nowrap' }}>నివేదికను సభలో <Mark p={on('soon', 0.8, 0.4)}>త్వరలో</Mark> పెడతారని వార్త</Bd>
          <div style={{ display: 'flex', gap: 44, marginTop: 34 }}>
            <div style={{ width: 420, height: 270, borderRadius: 10, background: 'linear-gradient(150deg, #5a3a20, #24150b)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><QIcon k="key" s={170} c={C.gold} /></div>
            <div style={{ flex: 1, paddingTop: 10 }}>{[100, 94, 98, 88, 96, 54].map((w, i) => <div key={i} style={{ height: 17, borderRadius: 8, background: 'rgba(42,26,14,0.2)', width: `${w}%`, marginBottom: 27 }} />)}</div>
          </div>
        </Box>
      </Box>
      <Full><g transform={`translate(${lerp(1500, 1340, cur)} ${lerp(860, 476, cur)}) scale(2.2)`}><path d="M0 0 L0 26 L7 20 L12 31 L17 29 L12 18 L21 18 z" fill="#fff" stroke="#1B110A" strokeWidth={2} strokeLinejoin="round" /></g></Full>
    </>
  );
};
const MONTHS = ['ఏప్రిల్', 'మే', 'జూన్', 'జూలై', 'ఆగస్టు', 'సెప్టెంబరు', 'అక్టోబరు', 'నవంబరు', 'డిసెంబరు'];
const waiting: Scene = (sp) => {
  const { t, d, T, on } = sp; const m = clamp((t - 0.1) / 1.7) * 8.99, ho = on('house', 0.45, -0.3);
  const seats: React.ReactNode[] = [];
  for (let r = 0; r < 4; r++) { const n = 15 + r * 4, R = 330 + r * 88; for (let i = 0; i < n; i++) { const a = Math.PI * (0.06 + (0.88 * i) / (n - 1)); seats.push(<g key={`${r}-${i}`} transform={`translate(${960 - R * 1.32 * Math.cos(a)} ${930 - R * 0.68 * Math.sin(a)})`}><rect x={-21} y={-17} width={42} height={34} rx={9} fill="#6b4320" stroke="#2a1a0e" strokeWidth={3} /><rect x={-21} y={-17} width={42} height={12} rx={6} fill="#a8741a" /></g>); } }
  return (
    <>
      <Ground t={T} tone="teak" lx={0.5} ly={0.85} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.045 * (t / d)})`, transformOrigin: '50% 84%' }}>
        <Full>
          <defs><radialGradient id="s10spot"><stop offset="0" stopColor="#ffdf9c" stopOpacity={0.55} /><stop offset="1" stopColor="#ffdf9c" stopOpacity={0} /></radialGradient></defs>
          {seats}
          <ellipse cx={960} cy={860} rx={330} ry={150} fill="url(#s10spot)" />
          <path d="M800 850 h320 l44 86 h-408 z" fill="#8a5a2b" stroke="#2a1a0e" strokeWidth={5} /><path d="M756 936 h408 v26 h-408 z" fill="#5a3818" />
          <g transform={`translate(960 ${800 + 5 * Math.sin(T * 2)})`} opacity={on('dec', 0.5)}><rect x={-62} y={-84} width={124} height={158} rx={8} fill="rgba(27,17,10,0.75)" stroke={C.goldHi} strokeWidth={6} strokeDasharray="16 12" strokeDashoffset={-T * 18} /><text x={0} y={30} textAnchor="middle" fontFamily={FONT.ui} fontWeight={800} fontSize={104} fill={C.goldHi}>?</text></g>
        </Full>
      </AbsoluteFill>
      <Shade g={`linear-gradient(180deg, ${D}0.9) 0%, ${D}0.75) 34%, ${D}0) 56%)`} />
      <div style={{ position: 'absolute', left: 80, right: 80, top: 128, display: 'flex', gap: 10 }}>
        {MONTHS.map((n, i) => { const lit = m >= i, now = Math.floor(m) === i; return <div key={n} style={{ flex: i < 4 ? 0.8 : 1.15, height: 76, borderRadius: 14, textAlign: 'center', fontFamily: FONT.ui, fontWeight: 800, fontSize: 36, lineHeight: '84px', whiteSpace: 'nowrap', color: now ? C.teak : lit ? C.cream : 'rgba(255,246,226,0.4)', background: now ? C.goldHi : lit ? '#56687A' : 'rgba(24,14,8,0.8)', border: '2px solid rgba(231,178,74,0.5)', transform: `scale(${now ? 1.08 : 1})` }}>{n}</div>; })}
      </div>
      <Box x={0} y={214} w={W} style={{ textAlign: 'center' }}>
        <Rv p={on('end', 0.35, -0.1)}><Hd s={84} c={C.goldHi} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.3 }}>2026 డిసెంబరు చివరి నాటికి</Hd></Rv>
        <Rv p={ho}><Hd s={84} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.3 }}>నివేదిక సభ ముందుకు వచ్చిందా?</Hd></Rv>
      </Box>
    </>
  );
};
const resolved: Scene = ({ t, d, T, on }) => (
  <>
    <Ground t={T} tone="teak" lx={0.5} ly={0.3} />
    <AbsoluteFill style={{ transform: `scale(${1 + 0.02 * (t / d)})` }}>
      <QBoard t={T} title={null} y={128} p={clamp((t + 0.2) / 0.35)} rows={[R1, R2, R3, { ...R4, p: clamp((t - 0.15) / 0.7) }]} />
    </AbsoluteFill>
    <Box x={0} y={772} w={W} style={{ textAlign: 'center' }}><Rv p={on('none', 0.35)}><Hd s={104} c={C.goldHi} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.35 }}>ఏ వార్తా మాకు కనిపించలేదు</Hd></Rv></Box>
  </>
);

// ════════════════════════════════════════════════════════════════ p96  the list in stone
const king: Scene = ({ t, d, on }) => (
  <>
    <Art id="06_gajapati" from={[0.6, 0.62, 1.24]} to={[0.6, 0.6, 1.17]} u={t / d} ease scrim="R" scrimK={0.9} />
    <Box x={1130} y={150} w={740}>
      <Rv p={clamp((t + 0.05) / 0.5)}><Hd s={150} c={C.goldHi} style={{ ...light, lineHeight: 1.22, whiteSpace: 'nowrap' }}>560 ఏళ్ల</Hd><Hd s={104} style={{ ...light, lineHeight: 1.25 }}>క్రితం</Hd></Rv>
      <Rv p={on('who', 0.5)} style={{ marginTop: 34 }}><Bd s={60} c={C.cream} style={light}>కపిలేంద్ర దేవుడు</Bd></Rv>
      <Rv p={on('list', 0.4, -1.0)}><Bd s={60} c={C.goldHi} style={light}>సమర్పించిన నగల జాబితా</Bd></Rv>
    </Box>
  </>
);
const door: Scene = (sp) => {
  const { t, d, on } = sp;                                  // the walk of a pilgrim, up to the doorway
  const cam = handheld(camPath([
    { t: -1.2, pos: [0.75, 1.58, 5.9], look: [0.15, 1.8, 0], fov: 42 },
    { t: 1.9, pos: [0.15, 1.56, 3.5], look: [-0.5, 1.75, 0], fov: 41 },
    { t: d + 1, pos: [-0.5, 1.6, 1.72], look: [-1.12, 1.62, 0.1], fov: 40 }], t), t, 0.9);
  cam.pos = [cam.pos[0], cam.pos[1] + 0.012 * Math.sin(t * 7), cam.pos[2]];
  const k = t - at(sp, 'stone', 2.6) + 0.5;
  return (
    <>
      <Stage3D shadows {...JV_DOOR_STAGE} exposure={1.55} envIntensity={0.5} q={0.62} cam={cam}>
        <JayaVijayaDoor t={t} light={0} worn={0.7} glowRow={k > 0 ? Math.min(20, 8 + Math.floor(k * 5)) : -1} glow={0.55 + 0.45 * Math.abs(Math.sin(k * 5 * Math.PI))} />
        {/* our own lights: low along the wall, so that the letters stand out and the polished jamb throws no glare into the lens */}
        <LampLight pos={[-3.0, 2.3, 1.2]} t={t} color="#ffb469" intensity={1.6} castShadow flame={false} halo={0} distance={14} />
        <pointLight position={[2.9, 3.4, 2.6]} color="#cfd9ea" intensity={8} distance={12} decay={2} />
        <Dust t={t} centre={[-0.4, 1.6, 1.0]} size={[3.0, 2.2, 1.2]} light={[JV_DOOR.leftJamb[0] - 0.6, 2.3, 1.5]} count={150} />
      </Stage3D>
      <Shade g={`linear-gradient(270deg, ${D}0.82) 0%, ${D}0.5) 36%, ${D}0) 60%)`} />
      <Box x={1040} y={270} w={820}>
        <Rv p={clamp(t / 0.5)}><Hd s={82} style={{ ...light, lineHeight: 1.35 }}>ప్రతి యాత్రికుడూ<br />నడిచే ద్వారం పక్కన</Hd></Rv>
        <Rv p={on('stone', 0.5)} style={{ marginTop: 26 }}><Hd s={168} c={C.goldHi} style={{ ...light, lineHeight: 1.3, whiteSpace: 'nowrap' }}>రాతి మీద</Hd></Rv>
      </Box>
    </>
  );
};

// ════════════════════════════════════════════════════════════════ p97  respect, and ask
const respect: Scene = ({ t, d, on }) => (
  <>
    <Art id="09_rath" from={[0.46, 0.1, 1.24]} to={[0.53, 0.1, 1.18]} u={t / d} scrim="T" scrimK={0.95} />
    <Shade g={`linear-gradient(180deg, ${D}0.6) 0%, ${D}0.68) 38%, ${D}0) 56%)`} />
    <Box x={0} y={122} w={W} style={{ textAlign: 'center' }}>
      <Rv hold p={clamp((t - 0.1) / 0.5)}><Hd s={72} style={{ ...light, lineHeight: 1.3, whiteSpace: 'nowrap' }}>పూరీ ఖజానాను పాములు కాస్తాయి</Hd></Rv>
      <div style={{ height: 78, marginTop: 2 }}><Tag k="bel" s={52} label="భక్తుల నమ్మకం" p={on('bel', 0.4)} style={{ transformOrigin: '50% 50%' }} /></div>
      <Rv hold p={on('resp', 0.5, -0.3)} style={{ marginTop: 4 }}><Hd s={106} c={C.goldHi} style={{ ...light, lineHeight: 1.35, whiteSpace: 'nowrap' }}>ఆ నమ్మకాన్ని గౌరవిద్దాం</Hd></Rv>
    </Box>
  </>
);
const Bubble: React.FC<{ p: number; me?: boolean; y: number; children: React.ReactNode }> = ({ p, me, y, children }) => p <= 0 ? null : (
  <div style={{ position: 'absolute', top: y, [me ? 'right' : 'left']: 26, maxWidth: 550, whiteSpace: 'nowrap', borderRadius: me ? '26px 26px 6px 26px' : '26px 26px 26px 6px', background: me ? '#1F6B4A' : C.paper, color: me ? '#fff' : C.ink, fontFamily: FONT.ui, fontWeight: 700, fontSize: 42, lineHeight: 1.4, padding: '18px 28px 10px',
    boxShadow: '0 8px 22px rgba(0,0,0,0.35)', transform: `scale(${0.6 + 0.4 * backOut(p)})`, transformOrigin: me ? '100% 100%' : '0% 100%', opacity: clamp(p * 2) }}>{children}</div>
);
const ask: Scene = (sp) => {
  const { t, d, T, on } = sp; const up = 330 * smooth(on('tun', 0.6, -0.1));
  const typing = Math.min(on('event', 0.2, 1.0), 1 - on('year', 0.1));
  const big = (k: string, icon: 'snake' | 'tunnel', s: string, y: number) => { const p = on(k, 0.45); return p <= 0 ? null : (
    <Box x={880} y={y} style={{ display: 'flex', alignItems: 'center', gap: 40, opacity: clamp(p * 1.6), transform: `translateX(${(1 - easeOut(p)) * 70}px)` }}>
      <div style={{ width: 132, height: 132, borderRadius: '50%', border: `4px solid ${C.gold}`, background: 'rgba(24,14,8,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box' }}><QIcon k={icon} s={80} c={C.gold} /></div>
      <Hd s={136} c={C.goldHi} style={{ ...light, whiteSpace: 'nowrap', lineHeight: 1.3 }}>{s}</Hd>
    </Box>); };
  return (
    <>
      <Ground t={T} tone="desk" lx={0.3 + 0.4 * (t / d)} ly={0.3} />
      <Box x={120} y={124} w={640} h={830} style={{ borderRadius: 54, background: '#120c08', padding: 16, boxSizing: 'border-box', boxShadow: '0 40px 90px rgba(0,0,0,0.6), 0 0 0 2px rgba(231,178,74,0.4)', transform: `translateY(${(1 - easeOut(clamp((t + 0.1) / 0.5))) * 90 + 5 * Math.sin(T * 0.9)}px) rotate(${lerp(-2.2, -0.6, t / d)}deg)`, opacity: clamp((t + 0.1) / 0.3) }}>
        <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 40, overflow: 'hidden', background: 'linear-gradient(180deg, #6d5334, #4a3520)' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: -up }}>
            <Bubble p={on('msg', 0.35, -0.3)} y={130}>పూరీ ఖజానాలో పాములు!<br />{on('event', 0.3) > 0 && <Rv p={on('event', 0.3)} dy={8}><span style={{ color: C.red }}>నిజంగా జరిగింది…</span></Rv>}</Bubble>
            {typing > 0 && <div style={{ position: 'absolute', right: 26, top: 340, borderRadius: 30, background: '#1F6B4A', padding: '20px 28px', display: 'flex', gap: 12 }}>{[0, 1, 2].map((i) => <span key={i} style={{ width: 18, height: 18, borderRadius: '50%', background: '#fff', opacity: 0.35 + 0.65 * clamp(Math.sin(t * 8 - i) * 0.5 + 0.5) }} />)}</div>}
            <Bubble p={on('year', 0.35)} me y={340}>ఏ సంవత్సరం?</Bubble>
            <Bubble p={on('who', 0.35)} me y={448}>ఎవరు చూశారు?</Bubble>
            <Bubble p={on('tun', 0.35, 0.2)} y={620}>దాని కింద సొరంగం ఉంది!</Bubble>
            <Bubble p={on('survey', 0.35)} me y={840}>ఏ సర్వే?</Bubble>
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 96, background: C.redDeep, display: 'flex', alignItems: 'center', gap: 20, padding: '0 30px' }}>
            <div style={{ width: 58, height: 58, borderRadius: '50%', background: C.gold }} /><div style={{ width: 230, height: 20, borderRadius: 10, background: 'rgba(255,246,226,0.55)' }} />
          </div>
        </div>
      </Box>
      <Box x={880} y={134}>
        <Rv p={Math.min(on('event', 0.5), 1 - on('year', 0.25, -0.15))}><Hd s={104} style={{ ...light, lineHeight: 1.35 }}>“నిజంగా జరిగింది”<br />అని ఎవరైనా చెబితే</Hd></Rv>
        <Rv p={on('polite', 0.45)}><Hd s={96} style={{ ...light, lineHeight: 1.35, whiteSpace: 'nowrap' }}>మర్యాదగా అడగండి</Hd></Rv>
      </Box>
      {big('year', 'snake', 'ఏ సంవత్సరం?', 316)}{big('who', 'snake', 'ఎవరు చూశారు?', 530)}{big('survey', 'tunnel', 'ఏ సర్వే?', 744)}
    </>
  );
};

// ════════════════════════════════════════════════════════════════ p98  what we promise
const AI = 'చిత్రాలు ఊహాచిత్రాలు · చిత్రాలు, గళం AI సాయంతో రూపొందించినవి';
const AiLine: React.FC<{ p: number }> = ({ p }) => <Box x={0} y={900} w={W} style={{ textAlign: 'center' }}><Rv p={p} dy={0}><Ui s={40} c="rgba(255,246,226,0.9)" w={500} style={{ ...light, whiteSpace: 'nowrap' }}>{AI}</Ui></Rv></Box>;
const promise: Scene = (sp) => {
  const { t, T, on } = sp; const h = on('here', 0.45, -0.3), f = smooth(on('here', 0.8, -0.8));
  const card = (k: string, y: number, title: string, sub: string, icon: 'jewel' | 'key', rot: number) => (
    <Paper x={90} y={y + 5 * Math.sin(T + y)} w={860} h={256} p={on(k, 0.45)} from="L" rot={rot} pad="30px 40px">
      <div style={{ display: 'flex', alignItems: 'center', gap: 36, height: '100%' }}><QIcon k={icon} s={124} c={C.red} /><div><Hd s={68} c={C.ink} style={{ lineHeight: 1.3, whiteSpace: 'nowrap' }}>{title}</Hd><Hd s={72} c={C.red} style={{ lineHeight: 1.3, whiteSpace: 'nowrap' }}>{sub}</Hd></div></div>
    </Paper>
  );
  return (
    <>
      <Ground t={T} tone="desk" lx={0.7} ly={0.4} />
      <Full>
        {[[300, 0], [650, 1]].map(([y, i]) => <path key={i} d={`M950 ${y} C1050 ${y} 1050 475 1150 475`} fill="none" stroke={C.gold} strokeWidth={9} strokeLinecap="round" pathLength={100} strokeDasharray={`${100 * f} 200`} opacity={f > 0 ? 1 : 0} />)}
      </Full>
      {card('count', 170, 'లెక్క', 'పూర్తయ్యాక', 'jewel', -0.8)}
      {card('rep', 520, 'తాళం చెవుల నివేదిక', 'బయటికి వచ్చాక', 'key', 0.7)}
      <Box x={1140} y={250} w={700} h={450} style={{ borderRadius: 34, background: 'linear-gradient(160deg, #3a2413, #1B110A)', border: `5px solid ${h > 0 ? C.goldHi : 'rgba(231,178,74,0.4)'}`, boxSizing: 'border-box', boxShadow: `0 30px 70px rgba(0,0,0,0.55), 0 0 ${60 * h}px rgba(255,200,90,0.5)`, transform: `scale(${(0.94 + 0.06 * backOut(h)) * easeOut(clamp((t - 0.2) / 0.5))})`, textAlign: 'center' }}>
        <div style={{ width: 170, height: 170, borderRadius: '50%', background: h > 0 ? C.red : 'rgba(255,246,226,0.14)', margin: '50px auto 0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div style={{ width: 0, height: 0, borderLeft: '66px solid #FFF6E2', borderTop: '42px solid transparent', borderBottom: '42px solid transparent', marginLeft: 18 }} /></div>
        <Rv hold p={h}><Hd s={78} c={C.goldHi} style={{ lineHeight: 1.3, marginTop: 20, whiteSpace: 'nowrap' }}>ఇదే చానల్‌లో చెబుతాం</Hd></Rv>
      </Box>
      <AiLine p={clamp((t - 1) / 0.6)} />
    </>
  );
};
const fix: Scene = (sp) => {
  const { t, d, T, on } = sp; const txt = 'ఇక్కడ ఒక తప్పు ఉంది';
  const seg = [...new Intl.Segmenter('te', { granularity: 'grapheme' }).segment(txt)].map((s) => s.segment);
  const n = Math.round(clamp((t - at(sp, 'wrong', 0.5)) / 1.3) * seg.length), fx = on('fix', 0.5), line = clamp((t - at(sp, 'fix', 2.5) + 0.25) / 0.4);
  return (
    <>
      <Ground t={T} tone="desk" lx={0.4} ly={0.4} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.03 * (t / d)})` }}>
        <Box x={260} y={170} w={1400} h={300} style={{ borderRadius: 34, background: C.paper, boxShadow: '0 30px 70px rgba(0,0,0,0.5)', padding: '40px 50px', boxSizing: 'border-box', display: 'flex', gap: 40 }}>
          <div style={{ width: 120, height: 120, flex: 'none', borderRadius: '50%', background: C.gold, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width={76} height={76} viewBox="0 0 64 64" fill={C.teak}><circle cx={32} cy={20} r={13} /><path d="M8 60 C8 42 20 37 32 37 C44 37 56 42 56 60 z" /></svg></div>
          <div style={{ flex: 1 }}>
            <Ui s={44} c={C.inkSoft}>కామెంట్</Ui>
            <Bd s={78} w={700} style={{ lineHeight: 1.5, borderBottom: `3px solid ${C.line}`, whiteSpace: 'nowrap' }}>{seg.slice(0, n).join('')}<span style={{ display: 'inline-block', width: 5, height: 66, background: C.red, verticalAlign: '-10px', marginLeft: 6, opacity: Math.sin(t * 9) > -0.2 ? 1 : 0 }} /></Bd>
          </div>
        </Box>
        <Full><path d="M772 398 C830 412 900 388 972 402" fill="none" stroke={C.red} strokeWidth={13} strokeLinecap="round" pathLength={100} strokeDasharray={`${100 * line} 200`} opacity={line > 0 ? 1 : 0} /></Full>
      </AbsoluteFill>
      <Box x={0} y={560} w={W} style={{ textAlign: 'center' }}>
        <Rv p={Math.min(on('tell', 0.4), 1 - on('fix', 0.2, -0.2))}><Hd s={108} style={{ ...light, lineHeight: 1.3, whiteSpace: 'nowrap' }}>కామెంట్లలో చెప్పండి</Hd></Rv>
      </Box>
      <Box x={0} y={520} w={W} style={{ textAlign: 'center' }}><Rv p={fx}><Hd s={230} c={C.goldHi} style={{ ...light, lineHeight: 1.3, whiteSpace: 'nowrap', transform: `scale(${0.85 + 0.15 * backOut(fx)})` }}>సరిచేస్తాం</Hd></Rv></Box>
      <AiLine p={1} />
    </>
  );
};

// ════════════════════════════════════════════════════════════════ p99  జై జగన్నాథ్
const BIRDS = (() => { const r = seeded(33); return Array.from({ length: 7 }, () => [r() * 700, r() * 190, 0.7 + r() * 0.8, r() * 6] as const); })();
const jai: Scene = ({ t, d, T, on }) => {
  const u = easeOut(clamp(t / (d + 1.5))), j = on('jai', 1.0), sw = clamp((t - 1.2) / 2.2);
  return (
    <>
      <Art id="01_temple_dawn" from={[0.5, 0.78, 1.32]} to={[0.5, 0.33, 1.16]} u={u} scrim="L" scrimK={0.72} dim={0.1} />
      <Shade g={`radial-gradient(900px 620px at 72% ${lerp(60, 34, u)}%, rgba(255,205,110,${0.16 + 0.05 * Math.sin(t * 1.1)}) 0%, rgba(255,205,110,0) 70%)`} />
      <Full>{BIRDS.map(([x, y, s, ph], i) => { const w = 9 * Math.sin(t * 7 + ph); return <path key={i} d={`M-16 ${-w} Q-7 ${-7 - w * 0.4} 0 0 Q7 ${-7 - w * 0.4} 16 ${-w}`} transform={`translate(${60 + x + t * (26 + 8 * s)} ${250 + y - t * 12}) scale(${s})`} fill="none" stroke="#2A1A0E" strokeWidth={3.4} strokeLinecap="round" opacity={0.75} />; })}</Full>
      <Box x={90} y={360} w={1180}>
        <Rv p={j} dy={18}>
          <div style={{ position: 'relative', fontFamily: FONT.head, fontSize: 196, lineHeight: 1.35, whiteSpace: 'nowrap', color: C.goldHi, textShadow: '0 0 60px rgba(255,190,70,0.55), 0 5px 24px rgba(20,8,0,0.95), 0 2px 3px rgba(20,8,0,0.9)' }}>జై జగన్నాథ్
            <div style={{ position: 'absolute', left: 0, top: 0, color: 'transparent', textShadow: 'none', backgroundImage: 'linear-gradient(100deg, rgba(255,255,255,0) 40%, rgba(255,255,255,0.95) 50%, rgba(255,255,255,0) 60%)', backgroundSize: '260% 100%', backgroundPosition: `${lerp(120, -20, sw)}% 0`, WebkitBackgroundClip: 'text', backgroundClip: 'text', opacity: sw > 0 && sw < 1 ? 1 : 0 }}>జై జగన్నాథ్</div>
          </div>
        </Rv>
        <div style={{ height: 5, width: 760 * easeOut(clamp((t - 2.2) / 1.2)), background: `linear-gradient(90deg, ${C.goldHi}, rgba(255,217,138,0))`, marginTop: 8 }} />
        <Rv p={clamp((t - 2.7) / 0.9)} dy={12} style={{ marginTop: 26 }}><Ui s={50} c={C.cream} style={{ ...light, whiteSpace: 'nowrap' }}>పూరీ రత్న భాండాగారం · TheGodmanFiles</Ui></Rv>
      </Box>
    </>
  );
};

export const SCENES: Record<string, Scene> = {
  recap, snakeQ, print, noSnake, section, survey, match, chests, confid, noFinal, keysQ, report, court, site, waiting, resolved, king, door, respect, ask, promise, fix, jai,
};

const ASI = 'ఆధారం: Sambad English · 2024 జూలై 18 | పురావస్తు శాఖ ప్రకటన, PTI (OrissaPOST) · 2025 జూలై 29';
const JASB = 'ఆధారం: M.M. చక్రవర్తి, Journal of the Asiatic Society of Bengal, 1893';
export const META: Record<string, SceneMeta> = {
  recap: {}, snakeQ: { src: 'ఆధారం: PTI (OrissaPOST), 2024 జూలై 14', label: 'ఊహాచిత్రం' },
  print: { src: 'మొదటి అచ్చు: Sambad English, 2018 మార్చి 24 · మా వెతుకులాట: 2026 డిసెంబరు వరకు' },
  noSnake: { recon: true, src: 'ఆధారం: PTI (OrissaPOST), 2024 జూలై 14' },
  section: { recon: true, src: ASI }, survey: { src: ASI, label: 'నమూనా పత్రం' },
  match: { src: 'ఆధారం: PTI (OrissaPOST), 2026 డిసెంబరు 15', label: 'నమూనా పట్టిక' },
  chests: { recon: true, src: 'ఆధారం: New Indian Express, 2026 నవంబరు 28' },
  confid: { src: 'ఆధారం: OrissaPOST, 2026 సెప్టెంబరు 11', label: 'నమూనా పత్రం' },
  noFinal: {},
  keysQ: { recon: true, src: 'ఆధారం: PTI (OrissaPOST), 2024 జూలై 15' },
  report: { src: 'ఆధారం: OrissaPOST, 2018 నవంబరు 30', label: 'ఊహాచిత్రం' },
  court: { src: 'ఆధారం: The Statesman, 2026 ఫిబ్రవరి 12', label: 'ఊహాచిత్రం' },
  site: { src: 'ఆధారం: OdishaTV, 2026 ఏప్రిల్ 23', label: 'నమూనా పేజీ' },
  waiting: { src: 'మా వెతుకులాట: 2026 డిసెంబరు 26 వరకు', label: 'ఊహాచిత్రం' }, resolved: { src: 'మా వెతుకులాట: 2026 డిసెంబరు 26 వరకు' },
  king: { src: JASB, label: 'ఊహాచిత్రం' }, door: { src: JASB, label: 'నమూనా చిత్రం · అసలు అక్షరాలు కావు' },
  respect: { label: 'ఊహాచిత్రం' }, ask: {}, promise: {}, fix: {}, jai: { chrome: false },
};
