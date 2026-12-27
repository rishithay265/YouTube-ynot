import React from 'react';
import { AbsoluteFill } from 'remotion';
import type { Scene, SceneMeta } from '../shell';
import { Art, Bd, Box, C, Chip, DateStamp, DocCard, FONT, Ground, H, Hd, Icon, Kicker, Mark, Paper, Rv, Stamp, Tag, Ui, W, YearRibbon, backOut, clamp, easeOut, lerp, light, shadow, smooth } from '../kit';
import { Block, Dust, LampLight, Panel as Panel3, Stage3D, camPath, handheld, ss } from '../three/base';
import type { Cam as Cam3 } from '../three/base';
import { TEMPLE_STAGE, TREASURY, TREASURY_CUT_STAGE, TREASURY_STAGE, TempleComplex, Treasury } from '../three/sets';
import { Armlet, Bangle, EarOrnament, IronChest, Necklace, Padlock, SteelCupboard, TRAY_Y, VelvetTray, VelvetWrap, WoodChest, WoodCupboard, lockLength } from '../three/props';

// Segment 02, paragraphs 9..17: what the treasury is · the 1960 rules on keys · 14 July 1985.
type V3 = [number, number, number];

// ---------------------------------------------------------------- helpers
/** Where a 3D point lands on the 1920×1080 frame for a camera without roll: [x, y, pixels per metre there]. */
const proj = (c: Cam3, p: readonly number[]): V3 => {
  const sub = (a: readonly number[], b: readonly number[]): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cr = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const f = nm(sub(c.look, c.pos)), r = nm(cr(f, [0, 1, 0])), u = cr(r, f), d = sub(p, c.pos);
  const k = H / 2 / Math.tan(((c.fov ?? 40) * Math.PI) / 360) / Math.max(0.01, dot(d, f));
  return [W / 2 + dot(d, r) * k, H / 2 - dot(d, u) * k, k];
};
/** A label tied to a 3D point: a dot on the point, a line that grows, and a pill at its end. */
const Pin: React.FC<{ p: number; at: V3; dx: number; dy: number; s?: number; hot?: boolean; children: React.ReactNode }> = ({ p, at, dx, dy, s = 46, hot, children }) => {
  if (p <= 0) return null;
  const e = easeOut(clamp(p * 1.6)), x = at[0], y = at[1];
  return (
    <>
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.8))' }}>
        <line x1={x} y1={y} x2={x + dx * e} y2={y + dy * e} stroke={hot ? C.goldHi : C.cream} strokeWidth={5} />
        <circle cx={x} cy={y} r={11 * backOut(clamp(p * 2))} fill={C.red} stroke={C.cream} strokeWidth={4} />
      </svg>
      <div style={{ position: 'absolute', left: x + dx, top: y + dy, transform: 'translate(-50%,-50%)', whiteSpace: 'nowrap' }}>
        <Chip p={clamp(p * 1.6 - 0.6)} s={s} bg={hot ? 'rgba(126,23,16,0.94)' : undefined}>{children}</Chip>
      </div>
    </>
  );
};
/** A slow push on a whole motion-graphics layout, so that no card ever stands still. */
const Drift: React.FC<{ u: number; k?: number; dx?: number; ox?: string; children: React.ReactNode }> = ({ u, k = 0.03, dx = 0, ox = '50% 50%', children }) => (
  <AbsoluteFill style={{ transform: `translateX(${dx * u}px) scale(${1 + k * u})`, transformOrigin: ox }}>{children}</AbsoluteFill>
);
const out = (p: number) => 1 - smooth(p);

/** Drawn padlock, 120 × 178 units, `s` = its width in px. open 0..1 lifts and turns the shackle. */
const Lock2: React.FC<{ s?: number; open?: number; brass?: boolean; id: string; style?: React.CSSProperties }> = ({ s = 120, open = 0, brass, id, style }) => {
  const o = backOut(open), body = brass ? ['#F3CE77', '#B07B26', '#6B4512'] : ['#8d8177', '#4c433c', '#211b17'];
  return (
    <svg width={s} height={(s * 200) / 120} viewBox="0 -22 120 200" style={{ display: 'block', overflow: 'visible', filter: 'drop-shadow(0 10px 12px rgba(0,0,0,0.5))', ...style }}>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={body[0]} /><stop offset="0.5" stopColor={body[1]} /><stop offset="1" stopColor={body[2]} /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" x2="1"><stop offset="0" stopColor="#5b524b" /><stop offset="0.45" stopColor="#d9cfc2" /><stop offset="1" stopColor="#4a423c" /></linearGradient>
      </defs>
      <g transform={`translate(0 ${-16 * o}) rotate(${26 * clamp(open * 1.6 - 0.6)} 88 74)`}><path d="M32 82 V44 a28 28 0 0 1 56 0 V82" fill="none" stroke={`url(#${id}s)`} strokeWidth={14} /></g>
      <path d="M8 76 Q8 66 18 66 H102 Q112 66 112 76 V118 Q112 168 60 176 Q8 168 8 118 Z" fill={`url(#${id}b)`} stroke="rgba(0,0,0,0.55)" strokeWidth={2.5} />
      <path d="M17 77 H103 V117 Q103 158 60 166 Q17 158 17 117 Z" fill="none" stroke="rgba(255,240,210,0.28)" strokeWidth={2.5} />
      <circle cx={60} cy={112} r={21} fill={brass ? '#4c433c' : '#D9A441'} stroke="rgba(0,0,0,0.5)" strokeWidth={2} />
      <path d="M60 101 a7 7 0 0 1 4 12.6 L67 126 H53 L56 113.6 A7 7 0 0 1 60 101 Z" fill="#120b07" />
    </svg>
  );
};
/** Drawn key, lying along x, its tip at the right. `s` = length in px. */
const Key2: React.FC<{ s?: number; id: string; steel?: boolean; style?: React.CSSProperties }> = ({ s = 170, id, steel, style }) => (
  <svg width={s} height={s * 0.4} viewBox="0 0 170 68" style={{ display: 'block', overflow: 'visible', filter: 'drop-shadow(0 8px 8px rgba(0,0,0,0.55))', ...style }}>
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={steel ? '#f4f0e8' : '#FFE6A6'} /><stop offset="0.5" stopColor={steel ? '#a9a49b' : '#D59B36'} /><stop offset="1" stopColor={steel ? '#5a554e' : '#7a4d13'} /></linearGradient></defs>
    <path fillRule="evenodd" d="M30 6 a28 28 0 1 0 0.01 0 Z M30 20 a14 14 0 1 1 -0.01 0 Z" fill={`url(#${id})`} />
    <path d="M56 27 H164 Q168 27 168 34 V40 H56 Z M126 40 H138 V60 H130 V54 H126 Z M146 40 H160 V64 H152 V56 H146 Z" fill={`url(#${id})`} />
    <rect x={62} y={22} width={8} height={24} rx={3} fill={`url(#${id})`} />
  </svg>
);
/** An office-holder without a face: a plain figure in a medallion. */
const Holder: React.FC<{ x: number; y: number; p: number; k: 'sevak' | 'admin'; glow: number; name: string }> = ({ x, y, p, k, glow, name }) => {
  if (p <= 0) return null;
  const b = backOut(p);
  return (
    <>
      <div style={{ position: 'absolute', left: x - 125, top: y - 125, width: 250, height: 250, borderRadius: '50%', transform: `scale(${b})`, background: 'radial-gradient(circle at 40% 30%, #7a5230, #35200f 75%)', border: `6px solid ${C.gold}`, boxSizing: 'border-box', boxShadow: `0 18px 40px rgba(0,0,0,0.55), 0 0 ${70 * glow}px rgba(255,217,138,${0.9 * glow})`, overflow: 'hidden' }}>
        <svg width={238} height={238} viewBox="0 0 120 120">
          {k === 'sevak' ? (
            <g><path d="M22 124 C22 84 40 72 60 72 C80 72 98 84 98 124 Z" fill="#c98f5c" /><path d="M40 74 C52 92 66 100 96 102 L98 124 H66 C48 110 38 96 33 80 Z" fill="#F7ECD4" /><path d="M40 74 C52 92 66 100 96 102" stroke={C.red} strokeWidth={3.5} fill="none" /><rect x={53} y={58} width={14} height={18} fill="#b87f4e" /><ellipse cx={60} cy={46} rx={17} ry={20} fill="#c98f5c" /><path d="M43 44 C42 22 78 22 77 44 C70 34 50 34 43 44 Z" fill="#2a1a0e" /></g>
          ) : (
            <g><path d="M20 124 C20 86 38 74 60 74 C82 74 100 86 100 124 Z" fill="#EDE3CB" /><path d="M50 74 L60 92 L70 74" fill="#cdbf9e" /><rect x={53} y={60} width={14} height={16} fill="#a8744a" /><ellipse cx={60} cy={47} rx={17} ry={20} fill="#b98254" /><path d="M43 46 C40 22 80 22 77 46 C74 36 48 34 43 46 Z" fill="#33241a" /><rect x={66} y={94} width={26} height={34} rx={2} fill={C.red} transform="rotate(-10 79 108)" /></g>
          )}
        </svg>
      </div>
      <div style={{ position: 'absolute', left: x - 300, top: y + 128, width: 600, textAlign: 'center' }}><Hd s={58} style={{ ...light, opacity: clamp(p * 2 - 0.6) }}>{name}</Hd></div>
    </>
  );
};

// ---------------------------------------------------------------- p9, p10: the temple and the two rooms (3D)
const CLOSE: Cam3 = { pos: [-1.6, 3.6, 9.2], look: [2.35, 1.3, 3.1], fov: 34 };
const templeCam = (t: number, d: number): Cam3 => camPath([
  { t: -3, pos: [-14.5, 7.4, 20.5], look: [0.4, 5.9, 0], fov: 40 },
  { t: 4.6, pos: [-9.4, 7.2, 19.5], look: [2.2, 5.2, 0.4], fov: 40 },
  { t: 8.4, pos: [-2.4, 4.3, 10.8], look: [2.35, 1.6, 2.6], fov: 35 },
  { t: d + 0.6, pos: CLOSE.pos, look: CLOSE.look, fov: CLOSE.fov },
], t);
/** The highlight dims the sky dome; dim the far ground by the same factor, or the horizon shows as a bright band. */
const haze = (hi: number): { bg: string; fog: [string, number, number] } => {
  const ch = [[0xf3, 0.45], [0xe6, 0.46], [0xd0, 0.44]].map(([v, k]) => Math.round(255 * Math.pow(Math.pow(v / 255, 2.2) * (1 - k * hi), 1 / 2.2)));
  const c = `rgb(${ch.join(',')})`;
  return { bg: c, fog: [c, 24, 85] };
};
/** The name of the building; `cut` carries it on and fades it out, so that it does not vanish in one frame. */
const RatnaTitle: React.FC<{ small: number; name: number; tag: number; o?: number }> = ({ small, name, tag, o = 1 }) => (
  <Box x={90} b={150} style={{ opacity: o }}>
    <Rv p={small} dx={-30} dy={0} style={{ display: 'flex', alignItems: 'center', gap: 30 }}><Chip s={56} c={C.goldHi}>చిన్న రాతి కట్టడం</Chip><Tag k="rec" s={38} p={tag} /></Rv>
    <Rv p={name} dx={-50} dy={0} hold><Hd s={150} style={{ textShadow: '0 5px 26px rgba(0,0,0,0.95), 0 2px 3px #000', lineHeight: 1.2 }}>రత్న భాండాగారం</Hd></Rv>
  </Box>
);
const temple: Scene = ({ t, d, on }) => {
  const cam = templeCam(t, d), hi = ss(5.6, 7.6, t), leave = out(on('north', 0.5));
  return (
    <AbsoluteFill>
      <Stage3D shadows {...TEMPLE_STAGE} {...haze(hi)} q={0.6} cam={cam}><TempleComplex t={t + 3} highlight="ratna" highlightAmt={hi} /></Stage3D>
      {leave > 0 && <AbsoluteFill style={{ opacity: leave }}>
        <Pin p={on('garbha', 0.6)} at={proj(cam, [7, 6.4, 1])} dx={270} dy={-40} s={50}>గర్భగుడి</Pin>
        <Pin p={on('jaga', 0.6)} at={proj(cam, [2.32, 4.4, 0.8])} dx={-250} dy={-170} s={50}>జగమోహనం</Pin>
      </AbsoluteFill>}
      <Pin p={on('north', 0.6) * out(on('name', 0.3))} at={proj(cam, [1.5, 1.3, 2.72])} dx={-330} dy={-190} s={46}>ఉత్తర ద్వారానికి ఆనుకుని</Pin>
      <RatnaTitle small={on('small', 0.5)} name={on('name', 0.6)} tag={on('name', 0.4, 0.3)} />
    </AbsoluteFill>
  );
};
const cut: Scene = ({ t, on }) => {
  const cam = camPath([{ t: -0.4, ...CLOSE }, { t: 2.6, pos: [1.4, 6.6, 8.4], look: [2.32, 0.8, 3.4], fov: 32 }], t);
  return (
    <AbsoluteFill>
      <Stage3D shadows {...TEMPLE_STAGE} {...haze(1 - 0.3 * ss(0, 1.5, t))} q={0.6} cam={cam}><TempleComplex t={t + 14.2} highlight="ratna" highlightAmt={1 - 0.3 * ss(0, 1.5, t)} cut={ss(-0.1, 1.9, t)} /></Stage3D>
      {t < 0.36 && <RatnaTitle small={1} name={1} tag={1} o={1 - smooth(clamp(t / 0.36))} />}
      <Box x={90} b={150}><Rv p={on('two', 0.35)} dy={30}><Hd s={150} c={C.goldHi} style={{ textShadow: '0 5px 26px rgba(0,0,0,0.95), 0 2px 3px #000', lineHeight: 1.2 }}>2 గదులు</Hd></Rv></Box>
    </AbsoluteFill>
  );
};
const BOXES = { woodCupboard: WoodCupboard, steelCupboard: SteelCupboard, woodChest: WoodChest, ironChest: IronChest };
const Containers: React.FC = () => <>{TREASURY.containers.map((s, i) => { const K = BOXES[s.kind]; return <K key={i} position={s.pos} rotation={[0, (s.rot * Math.PI) / 180, 0]} seed={i + 1} />; })}</>;
const rooms: Scene = ({ t, on }) => {
  const cam = camPath([
    { t: -1, pos: [6.2, 12.8, 1.0], look: [0.1, 0.6, 0.1], fov: 38 },
    { t: 4.6, pos: [6.0, 10.2, 3.6], look: [0, 0.6, 0], fov: 38 },
    { t: 7.6, pos: [2.0, 5.9, 5.0], look: [0, 0.9, 0.1], fov: 38 },
  ], t);
  const o = on('outer', 0.6), i = on('inside', 0.8), g = on('gate', 0.5), fade = out(on('gate', 0.4));
  const gp = proj(cam, TREASURY.gateCentre);
  return (
    <AbsoluteFill>
      <Stage3D shadows {...TREASURY_CUT_STAGE} q={0.6} cam={cam}>
        <Treasury t={t} cutaway="top" lamp={0.12 + 0.88 * smooth(i)} outerLamp={0.4 + 0.7 * smooth(o)} />
        <Containers />
      </Stage3D>
      {fade > 0 && <AbsoluteFill style={{ opacity: fade }}>
        <Pin p={o} at={proj(cam, [0, 0, 2.45])} dx={-150} dy={-300} s={56}>బాహర భండార్ <span style={{ color: C.goldHi, fontSize: 42 }}>· బయటి గది</span></Pin>
        <Pin p={on('inner', 0.6)} at={proj(cam, [0.4, 0, -2.2])} dx={110} dy={330} s={56}>భితర భండార్ <span style={{ color: C.goldHi, fontSize: 42 }}>· లోపలి గది</span></Pin>
      </AbsoluteFill>}
      {g > 0 && <div style={{ position: 'absolute', left: gp[0], top: gp[1], width: gp[2] * 1.6, height: gp[2] * 2, transform: `translate(-50%,-50%) scale(${1.5 - 0.5 * easeOut(g)})`, border: `6px solid ${C.goldHi}`, borderRadius: 20, opacity: g, boxShadow: '0 0 50px rgba(255,210,120,0.8), inset 0 0 30px rgba(255,210,120,0.4)' }} />}
      <Box x={90} b={150}><Tag k="rec" s={40} p={on('gate', 0.4, 0.3)} style={{ marginBottom: 10 }} /><Rv p={g} dx={-40} dy={0}><Hd s={130} style={{ textShadow: '0 5px 26px #000, 0 2px 3px #000' }}>మధ్యలో ఇనుప గేటు</Hd></Rv></Box>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- p11: no date, no measurements
const Line: React.FC<{ d: string; p: number; w?: number; c?: string; len?: number; dash?: string }> = ({ d, p, w = 7, c = '#31465c', len = 1, dash }) => (
  <path d={d} pathLength={len} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash ?? 1} strokeDashoffset={dash ? 0 : 1 - smooth(p)} opacity={p > 0 ? (dash ? p : 1) : 0} />
);
const blueprint: Scene = ({ t, d, T, on }) => {
  const a = clamp((t - 0.3) / 1.6), b = clamp((t - 1.3) / 1.2), dm = on('dims', 1), wn = on('when', 0.5);
  const q = (x: number, y: number, p: number, s = 130) => <text x={x} y={y} fontFamily="Ramabhadra" fontSize={s * backOut(p)} fill={C.red} textAnchor="middle" opacity={clamp(p * 2)}>?</text>;
  return (
    <>
      <Ground t={T} tone="desk" />
      <Drift u={t / d} k={0.045} ox="62% 50%">
        <Paper x={110} y={118} w={1700} h={812} p={t / 0.5} rot={-0.5} pad={0} style={{ backgroundImage: 'linear-gradient(rgba(49,70,92,0.13) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(49,70,92,0.13) 1.5px, transparent 1.5px)', backgroundSize: '42px 42px', backgroundColor: C.paper }}>
          <svg width={1700} height={812} style={{ position: 'absolute', inset: 0 }}>
            <Line p={a} d="M770 120 H1530 V560 H770 Z" w={9} />
            <Line p={a} d="M812 162 H1130 V518 H812 Z" />
            <Line p={b} d="M1170 162 H1488 V518 H1170 Z" />
            {[0, 1, 2, 3, 4].map((i) => <Line key={i} p={clamp(b * 2 - 1)} d={`M1130 ${292 + i * 24} H1170`} w={6} c={C.red} />)}
            <Line p={b} d="M790 300 V384" w={16} c={C.paper} />
            <Line p={dm} d="M812 636 H1488 M812 612 V660 M1488 612 V660" w={6} c={C.red} />
            <Line p={dm} d="M1600 162 V518 M1576 162 H1624 M1576 518 H1624" w={6} c={C.red} />
            <ellipse cx={1150} cy={636} rx={62 * dm} ry={50 * dm} fill="#F3E5C8" />{q(1150, 676, dm)}
            <ellipse cx={1600} cy={340} rx={46 * dm} ry={66 * dm} fill="#F3E5C8" />{q(1600, 382, on('dims', 1, 0.3))}
          </svg>
          <Box x={820} y={196} w={300} style={{ textAlign: 'center' }}><Ui s={44} c="#31465c" style={{ opacity: clamp(a * 3 - 2) }}>బయటి గది</Ui></Box>
          <Box x={1180} y={196} w={300} style={{ textAlign: 'center' }}><Ui s={44} c="#31465c" style={{ opacity: clamp(b * 3 - 2) }}>లోపలి గది</Ui></Box>
          <Box x={80} y={64} w={640}>
            <Rv p={t / 0.6}><Hd s={82} c={C.red}>మొదటి ఆశ్చర్యం</Hd></Rv>
            <Rv p={wn} style={{ marginTop: 26 }}><Bd s={52}>ఎప్పుడు కట్టారు?</Bd>
              <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>{[0, 1, 2, 3].map((i) => <div key={i} style={{ width: 104, height: 136, border: `5px dashed ${C.inkSoft}`, borderRadius: 12, textAlign: 'center', fontFamily: FONT.head, fontSize: 96, lineHeight: '150px', color: C.red, transform: `scale(${backOut(on('when', 0.35, 0.12 * i))})` }}>?</div>)}</div>
            </Rv>
            <Rv p={on('dims', 0.5)} style={{ marginTop: 26 }}><Bd s={52}>లోపలి కొలతలు?</Bd></Rv>
          </Box>
          <Box x={828} y={330}><Stamp p={on('nodata', 0.3)} s={88} rot={-8}>సమాచారం లేదు</Stamp></Box>
          <Box x={80} y={672}><Rv p={on('asi', 0.5)} dy={16}><Ui s={48} w={800}>చెప్పింది: <span style={{ color: C.rec }}>పురావస్తు శాఖ</span></Ui></Rv></Box>
          <Box x={1290} y={706}><Tag k="unk" s={42} p={on('asi', 0.5, 0.2)} /></Box>
        </Paper>
      </Drift>
    </>
  );
};
const affidavit: Scene = ({ t, d, on }) => (
  <>
    <Art id="10_court" from={[0.42, 0.5, 1.06]} to={[0.5, 0.42, 1.24]} u={t / d} dim={0.34 * on('court', 0.6)} />
    <Box x={90} y={150}><Rv p={t / 0.5} dy={20}><Hd s={128} c={C.ink} style={{ textShadow: '0 0 26px rgba(255,246,226,0.9), 0 0 60px rgba(255,246,226,0.9)', color: on('court', 0.4) > 0.5 ? C.cream : C.ink, ...(on('court', 0.4) > 0.5 ? light : {}) }}>2023 ఆగస్టు</Hd></Rv></Box>
    <DocCard p={on('court', 0.6)} x={400} y={368} w={1290} s={52} rot={-1} kicker="పురావస్తు శాఖ → ఒడిశా హైకోర్టు" title="ప్రమాణ పత్రం"
      lines={['నిర్మాణం, లోపలి కొలతల సమాచారం', 'అందుబాటులో లేదు']} lp={[on('court', 0.5, 0.4), on('court', 0.5, 0.65)]} hl={1} hlP={on('wrote', 0.7)}>
      <div style={{ position: 'absolute', right: 80, top: 60 }}><Tag k="rec" s={40} p={on('court', 0.5, 0.8)} /></div>
    </DocCard>
  </>
);

// ---------------------------------------------------------------- p12: seven doors or two
const DoorArt: React.FC<{ n: number; lit: number; ghost: number; ok: number }> = ({ n, lit, ghost, ok }) => (
  <svg width={210} height={390} viewBox="0 0 210 390" style={{ display: 'block', overflow: 'visible' }}>
    <defs><linearGradient id={`dw${n}`} x1="0" x2="1"><stop offset="0" stopColor="#6b3f1f" /><stop offset="0.5" stopColor="#8a552c" /><stop offset="1" stopColor="#4a2a13" /></linearGradient></defs>
    <g opacity={1 - ghost * 0.93}>
      <path d="M0 390 V112 A105 105 0 0 1 210 112 V390 Z" fill="#8c7a63" stroke="#2b2118" strokeWidth={3} />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M0 ${168 + i * 50} H26 M184 ${168 + i * 50} H210`} stroke="#3b2e21" strokeWidth={3} />)}
      <path d="M26 390 V114 A79 79 0 0 1 184 114 V390 Z" fill={`url(#dw${n})`} stroke="#1d110a" strokeWidth={5} />
      <path d="M105 36 V390" stroke="#1d110a" strokeWidth={4} />
      {[170, 300].map((y) => <rect key={y} x={26} y={y} width={158} height={15} fill="#2b2521" />)}
      {[170, 300].flatMap((y) => [44, 78, 132, 166].map((x) => <circle key={`${x}${y}`} cx={x} cy={y + 7.5} r={4.5} fill="#a08d78" />))}
    </g>
    <path d="M2 390 V112 A103 103 0 0 1 208 112 V390" fill="none" stroke={C.cream} strokeWidth={4} strokeDasharray="12 12" opacity={ghost * 0.4} />
    {lit > 0 && <path d="M-6 392 V112 A111 111 0 0 1 216 112 V392" fill="none" stroke={C.goldHi} strokeWidth={9} opacity={lit} style={{ filter: 'drop-shadow(0 0 16px rgba(255,200,90,0.95))' }} />}
    {ok > 0 && <path d="M-6 392 V112 A111 111 0 0 1 216 112 V392" fill="none" stroke="#3fae7c" strokeWidth={10} opacity={ok} />}
    <text x={105} y={258} textAnchor="middle" fontFamily="Ramabhadra" fontSize={74} fill={C.goldHi} opacity={1 - ghost}>{n}</text>
  </svg>
);
const doors: Scene = ({ t, d, T, on }) => {
  // the five others go first, all together; then the two that stay move, low in the frame, and rise to make room for the answer
  const go = smooth(on('asi', 0.5)), e = smooth(on('asi', 0.9, 0.4)), up = smooth(on('two', 0.55, -0.6)), third = on('third', 0.4) * out(on('heard', 0.8, 1)), clip = Math.min(on('y2018', 0.6), 1 - on('asi', 0.4));
  return (
    <>
      <Ground t={T} tone="stone" lx={0.5} />
      <Drift u={t / d} k={0.035}>
        {out(on('asi', 0.35)) > 0 && <Box x={0} y={118} w={W} style={{ textAlign: 'center', opacity: out(on('asi', 0.35)) }}>
          <Rv p={on('seven', 0.4)}><Hd s={100} style={light}>7 గదులా?</Hd></Rv></Box>}
        {[1, 2, 3, 4, 5, 6, 7].map((n) => {
          const p = on('seven', 0.45, 0.09 * n), keep = n <= 2, x0 = 105 + (n - 1) * 250, x = keep ? lerp(x0, n === 1 ? 560 : 1150, e) : x0;
          const wob = 4 * Math.sin(T * 0.8 + n);
          return p > 0 && (
            <div key={n} style={{ position: 'absolute', left: x, top: lerp(268, keep ? 450 - 110 * up : 268, e) + wob * (1 - e), transform: `scale(${backOut(p) * (keep ? 1 + 0.22 * e : 1) * (n === 3 ? 1 + 0.07 * third : 1)})`, transformOrigin: '50% 100%', opacity: keep ? 1 : 1 - go }}>
              <DoorArt n={n} lit={n === 3 ? third : 0} ghost={keep ? 0 : go} ok={n === 1 ? on('asi', 0.5, 1.2) : n === 2 ? on('mag', 0.5, 0.2) : 0} />
            </div>
          );
        })}
        {third > 0 && <Box x={520} y={690} style={{ opacity: third }}><Chip p={on('third', 0.5)} s={50}>“మూడో గది ఎవరూ తెరవలేరు”</Chip></Box>}
        <Box x={1390} y={702}><Tag k="bel" s={46} p={Math.min(on('heard', 0.4), out(on('y2018', 0.3)))} /></Box>
        {clip > 0 && (
          <Paper x={360} y={690} w={1200} h={244} p={clip} rot={1.1} pad="26px 40px" style={{ borderRadius: 3 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 36 }}>
              <Icon k="news" s={150} c={C.ink} />
              <div>
                <Hd s={76} c={C.red} style={{ lineHeight: 1.2 }}>2018 · పత్రికల్లో</Hd>
                <Rv p={on('local', 0.5)} dx={-20} dy={0} hold><Bd s={48}><Mark p={on('news', 0.7)}>ఒక స్థానిక పరిశోధకుడి మాట</Mark></Bd></Rv>
              </div>
            </div>
            <div style={{ position: 'absolute', right: 34, top: 24 }}><Tag k="bel" s={36} p={on('local', 0.4, 0.4)} /></div>
          </Paper>
        )}
        <Box x={0} y={128} w={W} style={{ textAlign: 'center' }}>
          <Rv p={on('asi', 0.5, 0.42)}><div style={{ display: 'inline-flex', gap: 30 }}><Chip s={48}>పురావస్తు శాఖ</Chip><Chip s={48} p={on('mag', 0.5)} hold>ఒడిశా ప్రభుత్వ పత్రిక</Chip></div></Rv>
        </Box>
        <Box x={0} y={738} w={W} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 50 }}>
          <Rv p={on('two', 0.35, -0.3)} dy={30}><Hd s={170} c={C.goldHi} style={{ ...light, lineHeight: 1.2 }}>2 గదులే</Hd></Rv>
          <Tag k="rec" s={48} p={on('two', 0.35, 0)} />
        </Box>
      </Drift>
    </>
  );
};

// ---------------------------------------------------------------- p13: the rules, three kinds of ornaments
const rules: Scene = ({ t, d, on }) => (
  <>
    <Art id="04_record_room" from={[0.12, 0.45, 1.34]} to={[0.34, 0.5, 1.22]} u={t / d} dim={0.42} />
    <DocCard p={t / 0.5} x={560} y={236} w={1130} s={56} rot={-1.4} kicker="శ్రీ జగన్నాథ ఆలయం · పూరీ" title="ఆలయ నిబంధనలు" lines={['నగల రక్షణ', 'తాళం చెవుల బాధ్యత']} lp={[on('temple', 0.4), on('temple', 0.4, 0.25)]}>
      <div style={{ position: 'absolute', right: 70, bottom: 56 }}><Stamp p={on('year', 0.3, 0.3)} s={130}>1960</Stamp></div>
    </DocCard>
  </>
);
const TRX = 0.62;
const trays: Scene = ({ t, on }) => {
  const x = -TRX + TRX * smooth(on('fest', 1.1, -0.35)) + TRX * smooth(on('daily', 1.1, -0.35));
  const wide = 1 - ss(0.2, 2.6, t);
  const cam = handheld({ pos: [x * 0.92 + 0.1 * Math.sin(t * 0.45) + 0.45 * wide, 0.5 + 0.34 * wide, 0.62 + 0.72 * wide], look: [x + 0.35 * wide, 0.03, 0.02], fov: 38 }, t, 0.25);
  const lamp: V3 = [x - 0.42, 0.52, 0.34];
  const lab = (p: number, a: string, s: string) => p > 0 && (
    <Box x={0} b={140} w={W} style={{ textAlign: 'center', opacity: clamp(p * 1.5), transform: `translateY(${(1 - easeOut(p)) * 30}px)` }}>
      <Hd s={112} style={{ textShadow: '0 5px 26px #000, 0 2px 3px #000', lineHeight: 1.25 }}><span style={{ color: C.goldHi }}>{a}</span> {s}</Hd>
    </Box>
  );
  const f = on('fest', 0.2, -0.15), dl = on('daily', 0.2, -0.15);                       // the old words are gone before the new ones start
  return (
    <AbsoluteFill>
      <Stage3D cam={cam} shadows exposure={1.15} q={0.6}>
        <LampLight pos={lamp} t={t} castShadow intensity={0.42} flame={false} />
        <Panel3 size={[6, 2.4]} mat="stone" position={[0, 1.0, -0.75]} receiveShadow />
        {[-1, 0, 1].map((i) => <Block key={i} size={[3.6, 0.05, 0.42]} mat="teak" r={0.004} seed={i + 4} position={[0, -0.0255, i * 0.422]} receiveShadow />)}
        <VelvetTray color="white" position={[-TRX, 0, 0]}>
          <VelvetWrap color="red" position={[-0.12, TRAY_Y, -0.05]} size={0.6} /><VelvetWrap color="yellow" position={[0.02, TRAY_Y, -0.06]} size={0.68} seed={2} /><VelvetWrap color="red" position={[0.14, TRAY_Y, -0.03]} size={0.52} seed={3} /><VelvetWrap color="yellow" position={[-0.05, TRAY_Y, 0.07]} size={0.48} seed={4} />
        </VelvetTray>
        <VelvetTray color="red">
          <Necklace position={[-0.09, TRAY_Y, -0.015]} strands={4} gem="#0d6b3f" /><Necklace position={[0.1, TRAY_Y, 0.0]} strands={3} width={0.13} length={0.18} />
          <EarOrnament position={[-0.105, TRAY_Y, -0.05]} /><EarOrnament position={[-0.065, TRAY_Y, -0.05]} /><Armlet position={[0.1, TRAY_Y, -0.03]} gem="#a3122a" />
        </VelvetTray>
        <VelvetTray color="yellow" position={[TRX, 0, 0]}>
          <Bangle position={[-0.12, TRAY_Y, -0.05]} /><Bangle position={[-0.1, TRAY_Y, 0.05]} metal="silver" /><Necklace position={[0.02, TRAY_Y, 0]} strands={1} width={0.12} length={0.17} /><EarOrnament position={[0.13, TRAY_Y, -0.04]} /><EarOrnament position={[0.13, TRAY_Y, 0.04]} />
        </VelvetTray>
        <Dust t={t} light={lamp} centre={[x, 0.3, -0.1]} size={[1.3, 0.6, 0.5]} count={90} mote={0.004} reach={0.8} />
      </Stage3D>
      <Box x={0} b={140} w={W} style={{ textAlign: 'center', opacity: out(on('never', 0.25)) }}><Rv p={on('three', 0.5)}><Hd s={130} c={C.goldHi} style={{ textShadow: '0 5px 26px #000, 0 2px 3px #000', lineHeight: 1.25 }}>3 రకాల నగలు</Hd></Rv></Box>
      {lab(Math.min(on('never', 0.45, 0.1), 1 - f), '1', 'ఎప్పుడూ వాడనివి')}
      {lab(Math.min(on('fest', 0.45, 0.1), 1 - dl), '2', 'పండుగలకు మాత్రమే')}
      {lab(on('daily', 0.45, 0.1), '3', 'రోజూ వాడేవి')}
      <Box r={90} b={176}><Tag k="rec" s={44} p={on('never', 0.4, 0.3)} /></Box>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- p14: who holds which key
const bez = (a: number[], b: number[], lift: number, k: number): [number, number] => { const m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - lift], u = 1 - k; return [u * u * a[0] + 2 * u * k * m[0] + k * k * b[0], u * u * a[1] + 2 * u * k * m[1] + k * k * b[1]]; };
const Fly: React.FC<{ p: number; a: number[]; b: number[]; lift?: number; id: string; s?: number }> = ({ p, a, b, lift = 90, id, s = 170 }) => {
  if (p <= 0) return null;
  const k = smooth(p), [x, y] = bez(a, b, lift, k), [x2, y2] = bez(a, b, lift, Math.min(1, k + 0.02));
  const ang = p < 1 && k < 0.97 ? Math.atan2(y2 - y, x2 - x) * 57.3 : 0, m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - lift];
  return (
    <>
      <svg width={W * 2} height={H} style={{ position: 'absolute', left: 0, top: 0 }}><path d={`M${a[0]} ${a[1]} Q${m[0]} ${m[1]} ${b[0]} ${b[1]}`} pathLength={1} fill="none" stroke={C.gold} strokeWidth={7} strokeLinecap="round" strokeDasharray={1} strokeDashoffset={1 - k} opacity={0.6} /></svg>
      <div style={{ position: 'absolute', left: x - s / 2, top: y - s * 0.2, transform: `rotate(${ang * (1 - k)}deg) scale(${1 + 0.25 * Math.sin(k * Math.PI)})` }}><Key2 id={id} s={s} /></div>
    </>
  );
};
const holders: Scene = ({ t, d, T, on }) => {
  const s = on('sevak', 0.8, -0.1), a = on('admin', 0.8, -0.1);
  const card = (y: number, p: number, name: string, n: number, c: string) => (
    <Paper x={110} y={y} w={900} h={330} p={p} from="L" pad="34px 44px" rot={n === 1 ? -0.8 : 0.7} style={{ borderLeft: `14px solid ${c}` }}>
      <Hd s={76} c={C.ink}>{name}</Hd>
      <Rv p={on('keys', 0.4)} dy={10}><Bd s={48} c={C.inkSoft}>{n === 1 ? '1 తాళం చెవి' : '2 తాళాలు · 2 తాళం చెవులు'}</Bd></Rv>
      <div style={{ position: 'absolute', right: 40, bottom: 34, display: 'flex', gap: 18 }}>{Array.from({ length: n }, (_, i) => <Lock2 key={i} id={`h${n}${i}`} s={122} brass={i === 0} />)}</div>
    </Paper>
  );
  return (
    <>
      <Ground t={T} tone="desk" lx={0.7} />
      <Drift u={t / d} k={0.03}>
        {card(150, on('daily', 0.45), 'రోజూ వాడే నగలు', 1, C.gold)}
        {card(560, on('fest', 0.45), 'పండుగ నగలు', 2, C.red)}
        {[[295, 'sevak'], [700, 'admin']].map(([y, k], i) => <div key={k} style={{ position: 'absolute', left: 1415, top: (y as number) - 125, width: 250, height: 250, borderRadius: '50%', boxSizing: 'border-box', border: '6px dashed rgba(231,178,74,0.6)', textAlign: 'center', fontFamily: FONT.head, fontSize: 130, lineHeight: '258px', color: C.goldHi, opacity: clamp((t - 0.3 - i * 0.25) / 0.4) * (1 - on(k as string, 0.2, -0.15)), transform: `scale(${1 + 0.04 * Math.sin(T * 4 + i)})` }}>?</div>)}
        <Box x={1050} y={846}><Tag k="rec" s={38} p={on('admin', 0.4, 0.5)} /></Box>
        <Holder x={1540} y={295} p={on('sevak', 0.45, -0.15)} k="sevak" glow={clamp(s * 3 - 2)} name="ఆలయ సేవకులు" />
        <Holder x={1540} y={700} p={on('admin', 0.45, -0.15)} k="admin" glow={clamp(a * 3 - 2)} name="పాలనాధికారి" />
        <Fly p={s} a={[930, 330]} b={[1345, 255]} id="k1" lift={60} />
        <Fly p={on('sevak', 0.9, 0.15)} a={[800, 740]} b={[1345, 350]} id="k2" lift={30} />
        <Fly p={a} a={[950, 790]} b={[1345, 720]} id="k3" lift={70} />
      </Drift>
    </>
  );
};
const strict: Scene = ({ t, d, T, on }) => {
  const pan = smooth(on('keys', 1.5)), cx = 1450 * pan + 470 * smooth(on('state', 0.9, -0.25)) + 26 * Math.sin(t * 0.5) + (pan < 1 ? 30 * (t / 9) : 30);
  const two = on('two', 0.35), two2 = on('two', 0.35, 0.3), seal = on('sfx_stamp', 0.28), k = on('keys', 1.7, 0.1), op = on('open', 0.7), gone = 1 - on('keys', 0.4, 1.3);
  return (
    <>
      <Ground t={T} tone="teak" lx={0.62 - 0.3 * pan} />
      <AbsoluteFill style={{ transform: `translateX(${-cx}px)` }}>
        {/* station 1: the strong box */}
        {gone > 0 && <>
          <Box x={110} y={150} w={860}>
            <Rv p={t / 0.5} dx={-30} dy={0}><Hd s={104} style={{ ...light, whiteSpace: 'nowrap' }}>ఎప్పుడూ వాడని నగలు</Hd></Rv>
            <Rv p={on('strict', 0.4)} dy={16} hold><Ui s={54} w={800} c={C.goldHi} style={{ ...light, marginTop: 6 }}>నిబంధన ఇంకా కఠినం</Ui></Rv>
            <Rv p={on('inner', 0.5)} dy={16} hold style={{ marginTop: 26 }}><Chip s={48}>ఆచరణలో ఇవి ఉండేది: లోపలి గది</Chip></Rv>
            <Rv p={two} dy={20} hold style={{ marginTop: 36, display: 'flex', alignItems: 'baseline', gap: 26 }}><Hd s={150} c={C.goldHi} style={{ ...light, lineHeight: 1.15 }}>2</Hd><Hd s={90} style={light}>తాళాలు</Hd></Rv>
            <Rv p={seal} dy={20} hold style={{ display: 'flex', alignItems: 'baseline', gap: 26 }}><Hd s={110} c={C.goldHi} style={{ ...light, lineHeight: 1.15 }}>+</Hd><Hd s={90} style={light}>కమిటీ ముద్ర</Hd></Rv>
          </Box>
          <Box x={1090} y={210} w={720} h={640} style={{ transform: `scale(${0.94 + 0.06 * easeOut(t / 0.6) + 0.004 * t})`, opacity: clamp(t / 0.4) }}>
            <svg width={720} height={640} viewBox="0 0 720 640" style={{ overflow: 'visible', filter: 'drop-shadow(0 34px 40px rgba(0,0,0,0.65))' }}>
              <defs>
                <linearGradient id="bxw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8a4f28" /><stop offset="0.6" stopColor="#5a2f15" /><stop offset="1" stopColor="#371b0b" /></linearGradient>
                <radialGradient id="bxg" cx="0.5" cy="0.5" r="0.62"><stop offset="0" stopColor="#c98a35" stopOpacity="0.75" /><stop offset="0.6" stopColor="#8a5520" stopOpacity="0.4" /><stop offset="1" stopColor="#3a1d0b" stopOpacity="0" /></radialGradient>
                <linearGradient id="bxi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a7068" /><stop offset="0.4" stopColor="#3a332e" /><stop offset="1" stopColor="#1e1916" /></linearGradient>
              </defs>
              <rect x={0} y={0} width={720} height={640} rx={16} fill="#1a0d06" stroke="#1d0f07" strokeWidth={8} />
              <rect x={4} y={4} width={712} height={632} rx={14} fill="url(#bxg)" />
              {[[190, 202, '#c4261b'], [360, 196, '#E0A632'], [530, 205, '#c4261b'], [215, 425, '#E0A632'], [385, 440, '#efe6d2'], [545, 430, '#E0A632']].map(([x, y, c], i) => (
                <g key={i} transform={`translate(${x} ${y}) scale(${1 + 0.03 * Math.sin(T * 1.7 + i)})`}><path d="M-22 -34 C-78 -6 -84 72 -38 84 H38 C84 72 78 -6 22 -34 Z" fill={c as string} stroke="rgba(30,10,0,0.6)" strokeWidth={4} /><path d="M-22 -34 L-34 -66 L-10 -56 L0 -74 L12 -56 L34 -66 L22 -34 Z" fill={c as string} stroke="rgba(30,10,0,0.6)" strokeWidth={4} /><rect x={-26} y={-40} width={52} height={12} rx={6} fill={C.redDeep} /><path d="M-30 0 C-46 28 -42 58 -26 72 M0 -8 V74 M30 0 C46 28 42 58 26 72" stroke="rgba(30,10,0,0.28)" strokeWidth={5} fill="none" /></g>))}
              <g opacity={1 - 0.86 * smooth(on('inner', 0.6, 0.2)) * out(on('two', 0.4, -0.4))}>
              <rect x={0} y={0} width={720} height={640} rx={16} fill="url(#bxw)" stroke="#1d0f07" strokeWidth={8} />
              {[1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${i * 120} 6 V634`} stroke="rgba(20,8,2,0.55)" strokeWidth={4} />)}
              {Array.from({ length: 26 }, (_, i) => <path key={i} d={`M${14 + ((i * 97) % 690)} ${20 + ((i * 53) % 90)} v${240 + ((i * 71) % 330)}`} stroke="rgba(30,12,3,0.25)" strokeWidth={2} />)}
              </g>
              {[70, 300, 530].map((y) => <g key={y}><rect x={-8} y={y} width={736} height={48} fill="url(#bxi)" stroke="#120c08" strokeWidth={3} />{[26, 120, 240, 360, 480, 600, 694].map((x) => <circle key={x} cx={x} cy={y + 24} r={9} fill="#8d8177" stroke="#1b1410" strokeWidth={2} />)}</g>)}
            </svg>
            {[[122, two], [470, two2]].map(([x, p], i) => p > 0 && <div key={i} style={{ position: 'absolute', left: x - 5, top: 292 - 160 * (1 - easeOut(p)), opacity: clamp(p * 3), transform: `rotate(${10 * Math.exp(-(t - 6.9 - i * 0.3) * 3) * Math.sin((t - 6.9 - i * 0.3) * 13) * (p >= 1 ? 1 : 0)}deg)`, transformOrigin: '50% 8%' }}><Lock2 id={`b${i}`} s={138} brass={i === 1} /></div>)}
            {seal > 0 && <div style={{ position: 'absolute', left: 267, top: 338, transform: `scale(${1 + 1.1 * (1 - easeOut(seal))})`, opacity: clamp(seal * 2.5) }}>
              <svg width={190} height={190} viewBox="0 0 190 190" style={{ filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.6))' }}>
                <path d="M95 8 C126 4 150 18 166 42 C188 66 184 104 172 126 C160 156 128 184 96 180 C60 186 30 164 18 134 C2 104 8 66 26 44 C42 18 66 8 95 8 Z" fill="#a3170f" />
                <circle cx={95} cy={95} r={60} fill="#c4261b" stroke="#7a0f09" strokeWidth={5} /><path d="M52 70 A52 52 0 0 1 100 44" stroke="rgba(255,200,180,0.6)" strokeWidth={7} fill="none" strokeLinecap="round" />
                <text x={95} y={112} textAnchor="middle" fontFamily="Ramabhadra" fontSize={44} fill="#5e0a05">కమిటీ</text>
              </svg></div>}
          </Box>
        </>}
        {/* station 2: the government treasury */}
        {on('keys', 0.1) > 0 && <>
          <svg width={760} height={640} viewBox="0 0 760 640" style={{ position: 'absolute', left: 2030, top: 230, overflow: 'visible', filter: 'drop-shadow(0 30px 36px rgba(0,0,0,0.6))' }}>
            <defs><linearGradient id="gvw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F3E2BC" /><stop offset="1" stopColor="#C9A873" /></linearGradient></defs>
            <path d="M40 150 L380 10 L720 150 Z" fill="#b4513a" stroke="#4a1d12" strokeWidth={6} /><circle cx={380} cy={95} r={26} fill="#F3E2BC" stroke="#4a1d12" strokeWidth={5} />
            <rect x={50} y={150} width={660} height={104} fill="url(#gvw)" stroke="#4a3018" strokeWidth={5} />
            <rect x={80} y={254} width={600} height={316} fill="#8f6b42" stroke="#4a3018" strokeWidth={5} />
            {[96, 210, 484, 598].map((x) => <g key={x}><rect x={x} y={258} width={66} height={312} fill="url(#gvw)" stroke="#4a3018" strokeWidth={4} /><rect x={x - 9} y={254} width={84} height={20} fill="#EED9AC" stroke="#4a3018" strokeWidth={4} /><rect x={x - 9} y={552} width={84} height={20} fill="#EED9AC" stroke="#4a3018" strokeWidth={4} /></g>)}
            <path d="M306 570 V360 A74 74 0 0 1 454 360 V570 Z" fill="#1c100a" stroke="#4a3018" strokeWidth={6} />
            <path d="M306 570 V360 A74 74 0 0 1 454 360 V570 Z" fill="#FFD98A" opacity={0.75 * Math.sin(clamp((k - 0.75) * 4) * Math.PI)} />
            <rect x={30} y={570} width={700} height={26} fill="#d8bd8a" stroke="#4a3018" strokeWidth={4} /><rect x={0} y={596} width={760} height={30} fill="#c3a56f" stroke="#4a3018" strokeWidth={4} />
          </svg>
          <Box x={2080} y={398} w={660} style={{ textAlign: 'center' }}><Hd s={66} c={C.redDeep} style={{ lineHeight: 1.25 }}>ప్రభుత్వ ట్రెజరీ</Hd></Box>
          <Box x={2030} y={130} w={760} style={{ textAlign: 'center' }}><Rv p={on('tre', 0.5)}><Hd s={72} c={C.goldHi} style={{ ...light, whiteSpace: 'nowrap' }}>తాళం చెవులు ఉండాల్సిన చోటు</Hd></Rv></Box>
          {k < 1 && [0, 1].map((i) => <div key={i} style={{ opacity: out(clamp((k - 0.93) / 0.07)) }}><Fly p={clamp(k * 1.06 - 0.06 * i)} a={[1320 + i * 200, 600]} b={[2410, 700 + i * 26]} id={`t${i}`} lift={260 - i * 60} s={190} /></div>)}
          <Paper x={2900} y={170} w={840} h={470} p={on('state', 0.5)} rot={1.2} from="R" pad="40px 54px">
            <Kicker s={42}>రాష్ట్ర ప్రభుత్వం</Kicker>
            <Hd s={92} c={C.ink}>ప్రత్యేక ఉత్తర్వు</Hd>
            {[0, 1, 2].map((i) => <div key={i} style={{ height: 10, borderRadius: 5, background: C.line, marginTop: 24, width: `${[92, 80, 60][i] * easeOut(on('state', 0.5, 0.3 + i * 0.12))}%` }} />)}
            <div style={{ position: 'absolute', right: 46, bottom: 36 }}><Stamp p={on('order', 0.3, 0.3)} s={70}>ఇస్తేనే</Stamp></div>
          </Paper>
          <Box x={2960} y={690} style={{ display: 'flex', alignItems: 'center', gap: 34 }}>
            {[0, 1].map((i) => on('state', 0.4, 0.3 + i * 0.15) > 0 && <div key={i} style={{ transform: `scale(${backOut(on('state', 0.4, 0.3 + i * 0.15))})`, filter: `drop-shadow(0 0 ${26 * op}px rgba(255,217,138,0.9))` }}><Lock2 id={`o${i}`} s={128} brass={i === 1} open={on('open', 0.5, i * 0.15)} /></div>)}
            <Rv p={op} dx={-30} dy={0}><Hd s={76} c={C.goldHi} style={{ ...light, whiteSpace: 'nowrap' }}>అప్పుడే తెరవాలి</Hd></Rv>
          </Box>
          <Box x={2130} y={880}><Tag k="rec" s={40} p={on('tre', 0.4, 0.4)} /></Box>
        </>}
      </AbsoluteFill>
      <div style={{ display: 'none' }}>{d}</div>
    </>
  );
};

// ---------------------------------------------------------------- p15: the rule says two, the door has three (3D)
const locks: Scene = ({ t, on }) => {
  const cam = handheld(camPath([
    { t: -1.5, pos: [-0.62, 1.42, 1.62], look: [0.16, 1.27, 0.36], fov: 40 },
    { t: 3.2, pos: [-0.36, 1.3, 1.7], look: [0.06, 1.2, 0.36], fov: 40 },
    { t: 4.6, pos: [-0.32, 1.12, 2.5], look: [-0.04, 1.0, 0.36], fov: 40 },
    { t: 9.4, pos: [0.12, 1.02, 2.36], look: [-0.02, 0.99, 0.36], fov: 40 },
  ], t), t, 0.35);
  const L = TREASURY.gateLocks, th = on('three', 0.4), y = lockLength() * 0.62;
  const ring = (i: number, p: number, c: string) => {
    if (p <= 0) return null; const [x, yy, k] = proj(cam, [L[i][0], L[i][1] - y, L[i][2] + 0.03]); const r = k * 0.128;
    return <div key={i} style={{ position: 'absolute', left: x - r, top: yy - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `7px solid ${c}`, boxSizing: 'border-box', opacity: p, transform: `scale(${1.5 - 0.5 * easeOut(p)})`, boxShadow: `0 0 34px ${c}` }}>
      <div style={{ position: 'absolute', right: -r * 0.28, top: -r * 0.1, width: 74, height: 74, borderRadius: '50%', background: c, color: '#fff', fontFamily: FONT.ui, fontWeight: 800, fontSize: 50, lineHeight: '82px', textAlign: 'center' }}>{i + 1}</div></div>;
  };
  return (
    <AbsoluteFill>
      <Stage3D cam={cam} shadows {...TREASURY_STAGE} q={0.7}>
        <Treasury t={t} corridor={false} lamp={0.25} outerLamp={0.75} shadowFrom="none" dust={0.6} />
        <LampLight pos={[-0.12, 1.22, 1.6]} t={t} castShadow intensity={0.85} flame={false} />
        {L.map((p, i) => <Padlock key={i} position={p} metal={i === 1 ? 'brass' : 'iron'} seed={i + 2} sway={(i === 2 ? 5 * Math.exp(-Math.max(0, t - 4) * 1.4) * Math.sin(Math.max(0, t - 4) * 9) : 0) + 0.5 * Math.sin(t * 1.3 + i)} />)}
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(10,5,2,0.78) 0%, rgba(10,5,2,0.45) 34%, rgba(10,5,2,0) 52%)' }} />
      {ring(0, on('two', 0.35), '#2f9468')}{ring(1, on('two', 0.35, 0.2), '#2f9468')}{ring(2, th, '#d8392d')}
      <Box x={110} y={190} w={760}>
        <Rv p={on('two', 0.45)} dx={-40} dy={0}><Ui s={52} w={800} c={C.goldHi} style={light}>నిబంధన చెప్పేది</Ui><Hd s={170} style={{ ...light, lineHeight: 1.12 }}>2 <span style={{ fontSize: 96 }}>తాళాలు</span></Hd></Rv>
        <Rv p={on('door', 0.45)} dx={-40} dy={0} style={{ marginTop: 34 }}><Ui s={52} w={800} c={C.goldHi} style={light}>లోపలి గది తలుపుకు ఉన్నవి</Ui></Rv>
        <Rv p={th} dx={-40} dy={0}><Hd s={170} c="#ff8b78" style={{ ...light, lineHeight: 1.12 }}>3 <span style={{ fontSize: 96 }}>తాళాలు</span></Hd></Rv>
        <Rv p={on('why', 0.5)} dy={20} style={{ marginTop: 30, display: 'flex', gap: 26, alignItems: 'center' }}><Hd s={72} style={light}>ఎందుకు?</Hd><Tag k="unk" s={46} p={on('none', 0.4, -1.2)} /></Rv>
      </Box>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- p16: the six-month check, and the room it leaves out
const check: Scene = ({ t, d, on }) => {
  const a = smooth(on('six', 1.6, 0.2)) * 180 + smooth(on('fest', 1.6, -0.6)) * 180, R = 235, cx = 1400, cy = 520;
  const arc = (deg: number) => { const q = ((deg - 90) * Math.PI) / 180; return `${cx + R * Math.cos(q)} ${cy + R * Math.sin(q)}`; };
  const row = (i: number, name: string, ok: boolean, sweep: number) => (
    <Rv p={on('six', 0.4, 0.7 + i * 0.22)} dx={-40} dy={0} hold style={{ display: 'flex', alignItems: 'center', gap: 28, marginTop: 24 }}>
      <div style={{ position: 'relative', width: 88, height: 88, flex: 'none', borderRadius: 16, border: `5px solid ${sweep > 0 ? (ok ? C.rec : C.red) : C.line}`, boxSizing: 'border-box' }}>
        {sweep > 0 && <div style={{ position: 'absolute', left: -1, top: -1, transform: `scale(${backOut(sweep)})` }}><Icon k={ok ? 'ok' : 'x'} s={80} c={ok ? C.rec : C.red} /></div>}
      </div>
      <Hd s={76} c={!ok && sweep > 0 ? C.red : C.ink} style={{ whiteSpace: 'nowrap' }}>{name}</Hd>
    </Rv>
  );
  return (
    <>
      <Art id="13_count_table" from={[0.55, 0.5, 1.08]} to={[0.42, 0.45, 1.22]} u={t / d} dim={0.45} />
      <Drift u={t / d} k={0.03}>
        <Paper x={110} y={150} w={860} h={760} p={t / 0.5} from="L" pad="44px 56px" rot={-0.7}>
          <Kicker s={42}>నిబంధన: నగలు సరిచూడాలి</Kicker>
          <Hd s={104} c={C.red} style={{ lineHeight: 1.3 }}><Mark p={on('verify', 0.7)}>6 నెలలకోసారి</Mark></Hd>
          <div style={{ height: 3, background: C.line, margin: '14px 0 8px' }} />
          {row(0, 'పండుగ నగలు', true, on('fest', 0.35))}
          {row(1, 'రోజువారీ నగలు', true, on('daily', 0.35))}
          {row(2, 'ఎప్పుడూ వాడనివి', false, on('only', 0.35))}
        </Paper>
        <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp(t / 0.5), filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.6))' }}>
          <circle cx={cx} cy={cy} r={R + 75} fill="#F7ECD4" stroke="#6b4a22" strokeWidth={14} />
          {a > 0.5 && <path d={a >= 359.9 ? `M${cx} ${cy - R} A${R} ${R} 0 1 1 ${cx - 0.1} ${cy - R} Z` : `M${cx} ${cy} L${arc(0)} A${R} ${R} 0 ${a > 180 ? 1 : 0} 1 ${arc(a)} Z`} fill="rgba(231,178,74,0.55)" />}
          {Array.from({ length: 12 }, (_, i) => { const q = ((i * 30 - 90) * Math.PI) / 180, big = i % 6 === 0; return <line key={i} x1={cx + (R + 10) * Math.cos(q)} y1={cy + (R + 10) * Math.sin(q)} x2={cx + (R + (big ? 58 : 38)) * Math.cos(q)} y2={cy + (R + (big ? 58 : 38)) * Math.sin(q)} stroke={big ? C.red : C.ink} strokeWidth={big ? 14 : 7} strokeLinecap="round" />; })}
          <line x1={cx} y1={cy} x2={cx + (R - 12) * Math.cos(((a - 90) * Math.PI) / 180)} y2={cy + (R - 12) * Math.sin(((a - 90) * Math.PI) / 180)} stroke={C.redDeep} strokeWidth={13} strokeLinecap="round" />
          <circle cx={cx} cy={cy} r={22} fill={C.redDeep} />
        </svg>
{[[cx + 14, 180], [cx - 214, 360]].map(([x, end]) => <Box key={end} x={x} y={cy - 46} w={200} style={{ textAlign: 'center', opacity: clamp((a - end + 14) / 12) }}><Hd s={54} c={C.ink} style={{ whiteSpace: 'nowrap' }}>6 నెలలు</Hd></Box>)}
        <Box x={1290} y={862}><Tag k="rec" s={40} p={on('verify', 0.4, 0.3)} /></Box>
      </Drift>
    </>
  );
};
/** A tear-off calendar that counts decades (10, 20, 30 years): the old leaf folds down over the new one. v = 0..2. */
const FlapDecade: React.FC<{ v: number; s?: number }> = ({ v, s = 220 }) => {
  const a = Math.floor(v), f = v - a, w = s * 2.75, h = s * 1.5;
  const face = (n: number, st: React.CSSProperties) => <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${C.paper}, ${C.paper2})`, borderRadius: 14, textAlign: 'center', fontFamily: FONT.head, fontSize: s, lineHeight: `${h * 1.12}px`, color: C.ink, ...st }}>{(n + 1) * 10}<span style={{ fontSize: s * 0.52, marginLeft: s * 0.12 }}>ఏళ్లు</span></div>;
  return (
    <div style={{ position: 'relative', width: w, height: h + 46, filter: 'drop-shadow(0 24px 30px rgba(0,0,0,0.7))' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 52, background: C.red, borderRadius: '14px 14px 0 0' }}>{[0.2, 0.8].map((x) => <div key={x} style={{ position: 'absolute', left: `${x * 100}%`, top: -22, width: 16, height: 52, borderRadius: 8, background: '#cfc3b2', border: '2px solid #4a3f36' }} />)}</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 46, height: h, perspective: 1200 }}>
        {face(a + 1, {})}
        <div style={{ position: 'absolute', inset: 0, borderRadius: 14, background: `rgba(40,20,5,${0.35 * (1 - smooth(f)) * (f > 0 ? 1 : 0)})` }} />
        {face(a, { transformOrigin: '50% 0', transform: `rotateX(${-105 * smooth(f)}deg)`, opacity: f > 0.86 ? (1 - f) / 0.14 : 1, borderBottom: '4px solid #b99a63', boxSizing: 'border-box', boxShadow: f > 0 ? '0 14px 18px rgba(30,12,0,0.45)' : undefined })}
      </div>
    </div>
  );
};
const shut: Scene = ({ t, d, on }) => {
  const cam = handheld(camPath([{ t: -2, pos: [0.5, 1.55, 4.1], look: [0.75, 1.15, 0], fov: 44 }, { t: d + 1, pos: [0.42, 1.4, 2.75], look: [0.62, 1.1, 0], fov: 44 }], t), t, 0.5);
  const dec = on('decades', 1.9), sinceDec = 3 * on('decades', 3), L = TREASURY.gateLocks;
  return (
    <AbsoluteFill>
      <Stage3D shadows {...TREASURY_STAGE} q={0.6} cam={cam}>
        <Treasury t={t} corridor={false} lamp={0.16} outerLamp={1.25 - 0.35 * smooth(dec)} shadowFrom="outer" />
        <LampLight pos={[0.85, 1.3, 1.2]} t={t} intensity={0.5} flame={false} halo={0} />
        {L.map((p, i) => <Padlock key={i} position={p} metal={i === 1 ? 'brass' : 'iron'} seed={i + 2} />)}
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(270deg, rgba(10,5,2,0.7) 0%, rgba(10,5,2,0.4) 34%, rgba(10,5,2,0) 52%)' }} />
      <Box x={1080} y={210} w={780} style={{ opacity: out(on('decades', 0.4, -0.3)) }}>
        <Rv p={on('often', 0.5, -0.8)} dx={40} dy={0}><Hd s={96} style={light}>లోపలి గదిని</Hd></Rv>
        <Rv p={on('often', 0.5)} dx={40} dy={0}><Hd s={96} c={C.goldHi} style={light}>ఎన్నేళ్లకోసారి చూడాలి?</Hd></Rv>
        <div style={{ marginTop: 34 }}><Stamp p={on('nowhere', 0.3)} s={88} rot={-4}>నిబంధనల్లో లేదు</Stamp></div>
      </Box>
      <Box x={1130} y={230} style={{ opacity: clamp(on('decades', 0.4)) , transform: `scale(${0.85 + 0.15 * easeOut(on('decades', 0.5))})` }}>
        <FlapDecade v={ss(0.5, 0.95, sinceDec) + ss(1.2, 1.65, sinceDec)} />
        <Hd s={96} style={{ ...light, marginTop: 34, whiteSpace: 'nowrap' }}>దశాబ్దాల పాటు <span style={{ color: '#ff8b78' }}>మూసే</span></Hd>
      </Box>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- p17: 14 July 1985
const assembly: Scene = ({ t, d, on }) => (
  <>
    <Art id="04_record_room" from={[0.72, 0.62, 1.12]} to={[0.6, 0.55, 1.28]} u={t / d} dim={0.2 + 0.3 * on('doc', 0.5)} />
    <Box x={90} y={150}><Rv p={t / 0.4} dy={20}><Hd s={150} style={{ textShadow: '0 5px 26px #000, 0 2px 3px #000' }}>2019</Hd></Rv></Box>
    <DocCard p={on('doc', 0.5)} x={440} y={330} w={1240} s={54} rot={-1.1} kicker="ఒడిశా శాసనసభ · 2019 నవంబరు" title="లిఖిత సమాధానం" lines={['లోపలి గదిని చివరిసారి', 'ఎప్పుడు తెరిచారు?']} lp={[on('written', 0.4), on('written', 0.4, 0.3)]} hl={1} hlP={on('written', 0.6, 0.4)}>
      <div style={{ position: 'absolute', right: 80, top: 56 }}><Tag k="rec" s={40} p={on('written', 0.4, 0.3)} /></div>
    </DocCard>
  </>
);
const open85: Scene = ({ t, d, on }) => {
  const cam = handheld(camPath([{ t: -1.2, pos: [-0.5, 1.5, 3.5], look: [-0.1, 1.05, 0], fov: 46 }, { t: d + 1, pos: [-0.12, 1.4, 1.7], look: [-0.15, 0.92, -3.4], fov: 46 }], t), t, 0.6);
  return (
    <AbsoluteFill>
      <Stage3D shadows {...TREASURY_STAGE} q={0.6} cam={cam}>
        <Treasury t={t} gate={0.16 + 0.84 * ss(0.3, 4.2, t)} lamp={0.15 + 0.95 * ss(0.8, 3.6, t)} outerLamp={0.35} corridor={false} />
        <Containers />
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(8,4,2,0.88) 6%, rgba(8,4,2,0.4) 38%, rgba(8,4,2,0) 58%)' }} />
      <Box x={120} y={490}><Rv p={on('last', 0.45)} dy={16} style={{ display: 'flex', alignItems: 'center', gap: 30 }}><Ui s={56} w={800} c={C.goldHi} style={light}>లోపలి గదిని చివరిసారి తెరిచింది</Ui><Tag k="rec" s={40} p={on('date', 0.4, 0.4)} /></Rv></Box>
      <DateStamp p={on('year', 2.6)} date="1985 జూలై 14" x={116} y={570} s={170} />
      <YearRibbon at={1985} from={1960} appear={on('last', 0.5)} p={on('year', 1.3)} y={838} />
    </AbsoluteFill>
  );
};
const nolist: Scene = ({ t, d, T, on }) => {
  const sweep = ((t * 0.42) % 1.25) - 0.1;
  return (
    <>
      <Ground t={T} tone="desk" lx={0.35} />
      <Drift u={t / d} k={0.04} ox="30% 50%">
        <Box x={130} y={140} w={800} h={790} style={{ opacity: clamp(t / 0.4), transform: `rotate(-1.2deg) translateY(${(1 - easeOut(t / 0.5)) * 40}px)`, borderRadius: 12, border: '6px dashed rgba(255,246,226,0.75)', background: 'rgba(255,246,226,0.08)', overflow: 'hidden', boxSizing: 'border-box' }}>
          <Box x={50} y={34}><Ui s={46} w={800} c={C.goldHi}>1985 జూలై 14</Ui><Hd s={78}>నగల లెక్క జాబితా</Hd></Box>
          {Array.from({ length: 7 }, (_, i) => <div key={i} style={{ position: 'absolute', left: 50, right: 50, top: 262 + i * 72, height: 3, background: 'rgba(255,246,226,0.35)', transformOrigin: '0 0', transform: `scaleX(${easeOut(clamp((t - 0.2 - i * 0.08) / 0.5))})` }} />)}
          <div style={{ position: 'absolute', left: 0, right: 0, top: `${sweep * 100}%`, height: 130, background: 'linear-gradient(180deg, rgba(255,217,138,0), rgba(255,217,138,0.28), rgba(255,217,138,0))' }} />
          <div style={{ position: 'absolute', left: 250, top: 330, transform: `scale(${backOut(on('list', 0.5))}) rotate(${4 * Math.sin(T * 1.6)}deg)`, fontFamily: FONT.head, fontSize: 380, lineHeight: 1.1, color: 'rgba(255,217,138,0.9)' }}>?</div>
        </Box>
        <Box x={1020} y={250} w={820}>
          <Rv p={on('count', 0.5)} dx={40} dy={0}><Hd s={88} style={light}>ఆ రోజు లెక్క జరిగిందా?</Hd></Rv>
          <Rv p={on('list', 0.5)} dx={40} dy={0} style={{ marginTop: 26 }}><Bd s={56} c={C.cream} style={light}>అలా చూపే జాబితా ఇప్పటివరకు</Bd></Rv>
          <div style={{ marginTop: 26 }}><Stamp p={on('out', 0.3)} s={108} rot={-4}>బయటికి రాలేదు</Stamp></div>
          <div style={{ marginTop: 56 }}><Tag k="unk" s={48} p={on('out', 0.4, 0.4)} /></div>
        </Box>
      </Drift>
    </>
  );
};
const reasons: Scene = ({ t, d, T, on }) => {
  const clipG = (x: number, y: number, r: number, i: number, big: string, small: string) => {
    const p = on('papers', 0.45, i * 0.28);
    return p > 0 && (
      <div style={{ position: 'absolute', left: x, top: y + (1 - easeOut(p)) * -200, opacity: clamp(p * 2), transform: `rotate(${r + (1 - easeOut(p)) * 8}deg)` }}>
        <Paper x={0} y={0} w={572} h={320} pad="34px 36px" style={{ borderRadius: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, borderBottom: `4px solid ${C.ink}`, paddingBottom: 12 }}><Icon k="news" s={62} /><Ui s={44} w={800} c={C.ink} style={{ whiteSpace: 'nowrap' }}>{small}</Ui></div>
          <Hd s={big.length > 11 ? 84 : 98} c={C.red} style={{ marginTop: 34, lineHeight: 1.3, whiteSpace: 'nowrap', textAlign: 'center' }}>{big}</Hd>
        </Paper>
      </div>
    );
  };
  return (
    <>
      <Ground t={T} tone="teak" lx={0.5} />
      <Drift u={t / d} k={0.02}>
        <Box x={0} y={130} w={W} style={{ textAlign: 'center' }}><Rv p={t / 0.4}><Hd s={120} style={light}>ఎందుకు తెరిచారు?</Hd></Rv></Box>
        {clipG(76, 400, -1.6, 0, 'నగల మరమ్మతు', 'ప్రభుత్వ పత్రిక · 2022')}
        {clipG(674, 416, 0.8, 1, 'నగల లెక్క', 'వార్తా సైట్ · 2018')}
        {clipG(1272, 398, 1.8, 2, 'కొత్త నగలు', 'ఒక వ్యాసం')}
        <Box x={0} y={836} w={W} style={{ textAlign: 'center' }}><Tag k="unk" s={48} p={on('diff', 0.4, 0.3)} style={{ transformOrigin: '50% 50%' }} /></Box>
      </Drift>
    </>
  );
};
const remember: Scene = ({ t, d, T, on }) => {
  const c = on('date', 0.7), cell = 104, gx = 76, gy = 236;
  return (
    <>
      <Ground t={T} tone="desk" lx={0.3} ly={0.45} />
      <Drift u={t / d} k={0.09} ox="16% 50%">
        <Paper x={90} y={146} w={880} h={786} p={t / 0.4} rot={-1.6} pad={0} style={{ overflow: 'hidden' }}>
          <div style={{ height: 134, background: C.red, textAlign: 'center' }}><Hd s={88} style={{ lineHeight: '150px' }}>జూలై 1985</Hd></div>
          {['ఆ', 'సో', 'మం', 'బు', 'గు', 'శు', 'శ'].map((w, i) => <div key={i} style={{ position: 'absolute', left: gx + i * cell, top: 158, width: cell, textAlign: 'center' }}><Ui s={42} w={800} c={i ? C.inkSoft : C.red}>{w}</Ui></div>)}
          {Array.from({ length: 31 }, (_, i) => { const k = i + 1, hot = k === 14; return <div key={k} style={{ position: 'absolute', left: gx + (k % 7) * cell, top: gy + Math.floor(k / 7) * cell, width: cell, textAlign: 'center', fontFamily: FONT.ui, fontWeight: 800, fontSize: 54, lineHeight: `${cell}px`, color: hot ? C.red : k % 7 === 0 ? 'rgba(179,38,30,0.75)' : C.ink }}>{k}</div>; })}
          <svg width={880} height={800} style={{ position: 'absolute', left: 0, top: 0 }}>
            <path transform={`translate(${gx + 52} ${gy + 2.5 * cell - 8})`} d="M34 -44 C -4 -66, -60 -40, -58 6 C -56 50, 2 62, 40 42 C 72 22, 68 -34, 26 -50 C 8 -57, -10 -55, -22 -48" pathLength={1} fill="none" stroke={C.red} strokeWidth={9} strokeLinecap="round" strokeDasharray={1} strokeDashoffset={1 - smooth(c)} opacity={c > 0 ? 1 : 0} />
          </svg>
        </Paper>
        <Box x={1050} y={270} w={820}>
          <Rv p={t / 0.4} dx={40} dy={0}><Hd s={84} style={{ ...light, whiteSpace: 'nowrap' }}>ఈ తేదీ గుర్తుపెట్టుకోండి</Hd></Rv>
          <div style={{ transform: `scale(${0.8 + 0.2 * backOut(c)})`, transformOrigin: '0 50%', opacity: clamp(c * 2.5), marginTop: 20 }}><Hd s={230} c={C.goldHi} style={{ ...light, lineHeight: 1.25, whiteSpace: 'nowrap' }}>జూలై 14</Hd></div>
        </Box>
      </Drift>
    </>
  );
};

export const SCENES: Record<string, Scene> = { temple, cut, rooms, blueprint, affidavit, doors, rules, trays, holders, strict, locks, check, shut, assembly, open85, nolist, reasons, remember };

const ASI = 'ఆధారం: పురావస్తు శాఖ ప్రకటన · PTI, OrissaPOST, 2025 జూలై 29';
const HC = 'ఆధారం: ఒడిశా హైకోర్టు తీర్పు, 2023 సెప్టెంబరు 29 (పురావస్తు శాఖ ప్రమాణ పత్రం, 2023 ఆగస్టు 8)';
const R = (n: string) => `ఆధారం: శ్రీ జగన్నాథ ఆలయ నిబంధనలు, 1960 · నిబంధన ${n}`;
const ASM = 'ఆధారం: శాసనసభలో లిఖిత సమాధానం · OrissaPOST, 2019 నవంబరు 26';
export const META: Record<string, SceneMeta> = {
  temple: { src: ASI, recon: true }, cut: { src: ASI, recon: true, nofade: true }, rooms: { src: ASI, recon: true },
  blueprint: { src: HC, label: 'నమూనా గీత · అసలు ప్లాన్ కాదు' }, affidavit: { src: HC, label: 'ఊహాచిత్రం' },
  doors: { src: 'ఆధారం: PTI, 2018 ఏప్రిల్ 3 · పురావస్తు శాఖ ప్రకటన, 2025 జూలై 29 · Orissa Review, 2011 జూలై' },
  rules: { src: R('5(1)') }, trays: { src: R('5(1)'), label: 'నమూనా చిత్రం · అసలు నగలు కావు' },
  holders: { src: R('6(2), 6(3)') }, strict: { src: R('6(1)'), recon: true },
  locks: { src: 'ఆధారం: నిబంధన 6(1), 1960 · మూడు తాళాలు: ఆలయ పాలనా యంత్రాంగం, OrissaPOST, 2018 జూన్ 5', recon: true },
  check: { src: R('6(4)') }, shut: { src: R('6(4)'), recon: true },
  assembly: { src: ASM }, open85: { src: ASM, recon: true }, nolist: { src: ASM },
  reasons: { src: 'ఆధారం: Odisha Review, 2022 జూన్-జూలై · OdishaBytes, 2018 జూన్ 6 · Odisha Plus, 2024 జూలై 15' }, remember: { src: ASM },
};
