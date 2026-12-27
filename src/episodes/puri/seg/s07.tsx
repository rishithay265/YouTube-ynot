import React from 'react';
import { AbsoluteFill } from 'remotion';
import * as THREE from 'three';
import type { Scene, SceneMeta } from '../shell';
import { since } from '../shell';
import { Art, Box, C, Chip, Counter, DocCard, FONT, Ground, Hd, Bd, Ui, Icon, Lower, Paper, QBoard, Quote, Rv, Stamp, Tag, Chk, backOut, clamp, easeOut, lerp, light, seeded, shadow, smooth } from '../kit';
import { Ball, Block, Copies, Cyl, Floor, LampLight, Stage3D, boxGeo, mat, camPath, handheld, ss, type Cam as Cam3, type Copy } from '../three/base';
import { TREASURY, TREASURY_STAGE, Treasury, WALL_SECTION_STAGE, WallSection } from '../three/sets';
import { ClothBundle, GprCart, Padlock, RadarWaves, SteelCupboard } from '../three/props';

// Segment 07: paragraphs 57..68. Radar survey, how radar works, the town survey, water, the repair, the return.

type V3 = [number, number, number];

// ---------------------------------------------------------------- helpers
/** where a 3D point lands in the 1920 x 1080 frame for a given camera (no roll) */
const proj = (cam: Cam3, p: V3): [number, number] => {
  const f = new THREE.Vector3(...cam.look).sub(new THREE.Vector3(...cam.pos)).normalize();
  const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
  const d = new THREE.Vector3(...p).sub(new THREE.Vector3(...cam.pos)), z = Math.max(0.01, d.dot(f)), k = 540 / Math.tan(((cam.fov ?? 40) * Math.PI) / 360);
  return [960 + (d.dot(r) / z) * k, 540 - (d.dot(u) / z) * k];
};
/** where a point of a painting lands (same move as <Art>) */
type AC = [number, number, number];
const artAt = (a: AC, b: AC, u: number) => {
  const k = clamp(u), z = Math.max(1, lerp(a[2], b[2], k)), fx = lerp(a[0], b[0], k), fy = lerp(a[1], b[1], k);
  const x = clamp(960 - fx * 1920 * z, 1920 - 1920 * z, 0), y = clamp(540 - fy * 1080 * z, 1080 - 1080 * z, 0);
  return (px: number, py: number): [number, number] => [x + px * 1920 * z, y + py * 1080 * z];
};
/** gentle float so that cards never stand still */
const Fl: React.FC<{ T: number; a?: number; ph?: number; children: React.ReactNode }> = ({ T, a = 5, ph = 0, children }) => (
  <AbsoluteFill style={{ transform: `translate(${a * Math.sin(T * 0.55 + ph)}px, ${a * 0.8 * Math.cos(T * 0.43 + ph)}px)` }}>{children}</AbsoluteFill>
);
const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', left: 0, top: 0 }}>{children}</svg>;
/** a "?" that pops up at a point */
const QMark: React.FC<{ at: [number, number]; p: number; t: number; s?: number }> = ({ at, p, t, s = 120 }) => p <= 0 ? null : (
  <div style={{ position: 'absolute', left: at[0] - s / 2, top: at[1] - s / 2, width: s, height: s, borderRadius: '50%', background: 'rgba(24,14,8,0.86)', border: `4px solid ${C.gold}`, boxSizing: 'border-box', textAlign: 'center', fontFamily: FONT.head, fontSize: s * 0.66, lineHeight: `${s * 0.96}px`, color: C.goldHi,
    transform: `scale(${backOut(clamp(p)) * (1 + 0.04 * Math.sin(t * 3))})`, boxShadow: '0 0 40px rgba(231,178,74,0.45)' }}>?</div>
);
/** label with a leader line to a point */
const Lead: React.FC<{ at: [number, number]; x: number; y: number; p: number; s?: number; c?: string; right?: boolean; children: React.ReactNode }> = ({ at, x, y, p, s = 44, c = C.cream, right, children }) => p <= 0 ? null : (
  <>
    <Svg><line x1={x} y1={y} x2={lerp(x, at[0], easeOut(clamp(p)))} y2={lerp(y, at[1], easeOut(clamp(p)))} stroke={C.goldHi} strokeWidth={3.5} /><circle cx={at[0]} cy={at[1]} r={8 * clamp(p * 2 - 1)} fill={C.goldHi} /></Svg>
    <div style={{ position: 'absolute', left: right ? undefined : x, right: right ? 1920 - x : undefined, top: y - s * 0.86 }}><Chip p={p} s={s} c={c} style={{ whiteSpace: 'nowrap' }}>{children}</Chip></div>
  </>
);
const useDraw = (p: number): React.SVGProps<SVGPathElement> => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - clamp(p) });

// ---------------------------------------------------------------- p57
const eye: Scene = ({ t, T, on }) => {
  const cam = handheld(camPath([
    { t: -1.5, pos: [0.05, 1.3, -1.36], look: [-1.7, 0.95, -1.36], fov: 40 },
    { t: 1.5, pos: [0.25, 1.24, -1.28], look: [-1.7, 0.74, -1.33], fov: 40 },
    { t: 3.1, pos: [2.2, 1.5, 2.5], look: [-0.8, 0.6, -0.6], fov: 39 },
    { t: 4.9, pos: [0.9, 1.15, 7.2], look: [-0.35, 0.25, 0], fov: 38 },
    { t: 10, pos: [0.0, 1.0, 6.7], look: [-0.35, 0.2, 0], fov: 38 },
  ], t), t, 0.5);
  return (
    <>
      <Stage3D q={0.6} shadows {...WALL_SECTION_STAGE} cam={cam}><WallSection t={t} light={0.9} /></Stage3D>
      <Box x={80} y={800}><Chip p={Math.min(on('surface', 0.5), 1 - clamp((t - 2.7) / 0.35))} s={56}>కంటికి కనిపించేది: పైపొర మాత్రమే</Chip></Box>
      <QMark at={proj(cam, [-2.4, 1.35, 0])} p={on('wall', 0.5)} t={T} s={150} />
      <QMark at={proj(cam, [0.9, -1.4, 0])} p={on('floor', 0.5)} t={T + 1} s={150} />
      <Lead at={proj(cam, [-1.95, 1.75, 0])} x={1040} y={250} p={on('wall', 0.5, 0.15)} s={52}>గోడ లోపల</Lead>
      <Lead at={proj(cam, [1.4, -1.1, 0])} x={1360} y={690} p={on('floor', 0.5, 0.15)} s={52}>నేల కింద</Lead>
      <Box x={1040} y={330}><Chip p={on('no', 0.5)} s={56} bg="rgba(140,26,18,0.92)">కంటికి కనిపించదు</Chip></Box>
    </>
  );
};

/** dark stone wall drawn as courses, light wandering over it */
const DarkWall: React.FC<{ T: number; lx: number; ly: number }> = ({ T, lx, ly }) => {
  const blocks = React.useMemo(() => {
    const r = seeded(17), out: { x: number; y: number; w: number; h: number; c: number }[] = [];
    for (let y = -20, i = 0; y < 1100; i++) { const h = 118 + r() * 46; let x = -r() * 260; while (x < 1960) { const w = 200 + r() * 220; out.push({ x, y, w, h, c: r() }); x += w; } y += h; }
    return out;
  }, []);
  return (
    <AbsoluteFill style={{ background: '#1a1310' }}>
      <Svg>{blocks.map((b, i) => <rect key={i} x={b.x + 4} y={b.y + 4} width={b.w - 8} height={b.h - 8} rx={7} fill={`rgb(${104 + b.c * 34},${84 + b.c * 27},${64 + b.c * 20})`} stroke="rgba(255,225,180,0.14)" strokeWidth={2} />)}</Svg>
      <AbsoluteFill style={{ background: `radial-gradient(760px 620px at ${lx + 24 * Math.sin(T * 0.7)}px ${ly + 16 * Math.cos(T * 0.6)}px, rgba(255,196,110,0.22) 0%, rgba(20,12,7,0.42) 48%, rgba(12,7,4,0.93) 100%)` }} />
    </AbsoluteFill>
  );
};
const minister: Scene = ({ t, d, T, on }) => {
  const z = 1 + 0.05 * (t / d), q = on('may', 0.6), glow = 0.6 + 0.4 * Math.sin(T * 2.4);
  return (
    <>
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: '76% 55%' }}>
        <DarkWall T={T} lx={1440} ly={560} />
        <Svg>
          <path d="M1240 930 V430 a200 200 0 0 1 400 0 V930 Z" fill={`rgba(8,4,2,${0.55 * clamp(t / 1.2)})`} />
          <path d="M1240 930 V430 a200 200 0 0 1 400 0 V930" fill="none" stroke={C.goldHi} strokeOpacity={0.55 + 0.4 * glow} strokeWidth={7} strokeDasharray="26 18" strokeDashoffset={-t * 14} style={{ clipPath: `inset(${(1 - easeOut(clamp(t / 1.4))) * 100}% 0 0 0)` }} />
          <text x={1440} y={690} textAnchor="middle" fontFamily={FONT.head} fontSize={260} fill={C.goldHi} opacity={0.85 * clamp(t * 1.5 - 0.5)}>?</text>
        </Svg>
      </AbsoluteFill>
      <Box x={110} y={250 - 70 * q}><Rv p={t / 0.5}><Hd s={104 - 24 * q} style={light}>దాగిన గది ఉందా?</Hd></Rv></Box>
      <Box x={110} y={450}><div style={{ opacity: 1 - on('may', 0.22, -0.22) }}><Rv p={on('who', 0.5)}><Ui s={54} c={C.goldHi} w={800} style={light}>రాష్ట్ర న్యాయ శాఖ మంత్రి</Ui><Ui s={46} c={C.cream} w={700} style={light}>2024 సెప్టెంబరు</Ui></Rv></div></Box>
      <Quote p={q} x={100} y={370} w={1040} s={58} text="ఉండొచ్చు. తవ్వకుండా చేసే సర్వేకు ఆదేశించాం." hl="తవ్వకుండా చేసే సర్వేకు" mark={on('survey', 1.1)} who="న్యాయ శాఖ మంత్రి" date="2024 సెప్టెంబరు 2" tag="rec" from="L" />
    </>
  );
};

// ---------------------------------------------------------------- p58
/** points of light that a turning laser head leaves on the walls, floor and ceiling of the inner room */
const HEAD: V3 = [0.1, 1.45, -2.4];
const LaserCloud: React.FC<{ p: number }> = ({ p }) => {
  const N = 230, M = 64;
  const { pts, line } = React.useMemo(() => {
    const r = seeded(5), pos = new Float32Array(N * M * 3), col = new Float32Array(N * M * 3); let o = 0;
    const B: [number, number][] = [[-2.485, 2.485], [0.012, 3.985], [-4.435, -0.47]], cA = new THREE.Color('#5dffb0'), cB = new THREE.Color('#ffb84d'), cc = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const a = -2.2 + (i / N) * Math.PI * 2;
      for (let j = 0; j < M; j++) {
        const e = -1.42 + (j / (M - 1)) * 2.9 + (r() - 0.5) * 0.02, dir = [Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a)]; let k = 1e9;
        for (let q = 0; q < 3; q++) if (Math.abs(dir[q]) > 1e-5) k = Math.min(k, ((dir[q] > 0 ? B[q][1] : B[q][0]) - HEAD[q]) / dir[q]);
        const y = HEAD[1] + dir[1] * k; cc.copy(cA).lerp(cB, clamp(y / 4)); const w = 0.45 + r() * 0.55;
        for (let q = 0; q < 3; q++) pos[o + q] = HEAD[q] + dir[q] * k;
        col[o] = cc.r * w; col[o + 1] = cc.g * w; col[o + 2] = cc.b * w; o += 3;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { pts: g, line: pos };
  }, []);
  const n = Math.floor(clamp(p) * N), i = Math.min(N - 1, n);
  const fan = React.useMemo(() => {
    const v: number[] = []; for (let j = 0; j < M - 1; j++) { const a = (i * M + j) * 3; v.push(...HEAD, line[a], line[a + 1], line[a + 2], line[a + 3], line[a + 4], line[a + 5]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g;
  }, [i, line]);
  const rim = React.useMemo(() => Array.from({ length: M - 1 }, (_, j) => { const a = (i * M + j) * 3, A = new THREE.Vector3(line[a], line[a + 1], line[a + 2]), Bv = new THREE.Vector3(line[a + 3], line[a + 4], line[a + 5]), m = A.clone().add(Bv).multiplyScalar(0.5), dd = Bv.clone().sub(A); return { m: m.toArray() as V3, l: dd.length(), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dd.normalize()) }; }), [i, line]);
  pts.setDrawRange(0, n * M);
  return (
    <>
      <points geometry={pts} frustumCulled={false}><pointsMaterial size={0.021} vertexColors sizeAttenuation toneMapped={false} transparent opacity={0.9} depthWrite={false} /></points>
      {p > 0 && p < 1 && <mesh geometry={fan} frustumCulled={false}><meshBasicMaterial color="#4dff9e" transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} /></mesh>}
      {p > 0 && p < 1 && rim.map((s, k) => <mesh key={k} position={s.m} quaternion={s.q}><boxGeometry args={[0.014, s.l * 1.02, 0.014]} /><meshBasicMaterial color="#aaffd0" toneMapped={false} /></mesh>)}
    </>
  );
};
const laser: Scene = ({ t, on }) => {
  const p = clamp((t - 0.7) / 4.9);
  const cam = handheld(camPath([{ t: -1.5, pos: [1.95, 1.75, -0.7], look: [-0.6, 1.35, -3.2], fov: 66 }, { t: 7, pos: [1.0, 1.55, -0.62], look: [-0.35, 1.5, -3.4], fov: 66 }], t), t, 0.5);
  return (
    <>
      <Stage3D q={0.6} shadows {...TREASURY_STAGE} cam={cam} exposure={1.0} envIntensity={0.4}>
        <Treasury t={t} lamp={0.8} corridor={false} dust={0.6} />
        {[0, 1, 2].map((i) => { const a = (i * 2 * Math.PI) / 3 + 0.4; return <Cyl key={i} radius={0.011} height={1.36} mat="steel" position={[HEAD[0] + Math.sin(a) * 0.2, 0.66, HEAD[2] + Math.cos(a) * 0.2]} rotation={[-Math.cos(a) * 0.29, 0, Math.sin(a) * 0.29]} castShadow />; })}
        <group position={HEAD} rotation={[0, 2.2 - p * Math.PI * 2, 0]}><Block size={[0.13, 0.2, 0.15]} mat="iron" r={0.02} castShadow /><Block size={[0.03, 0.17, 0.155]} mat="steel" r={0.006} position={[0.055, 0.01, 0]} /></group>
        <Ball radius={0.022} mat="steel" position={[HEAD[0], HEAD[1] + 0.12, HEAD[2]]} />
        <LaserCloud p={p} />
      </Stage3D>
      <Lower p={on('team', 0.6)} title="లేజర్ స్కాన్ · 2 గదులూ" sub="2024 సెప్టెంబరు 18 · పురావస్తు శాఖ బృందం" tag="rec" s={56} />
    </>
  );
};
const radarTeam: Scene = ({ t, d, on }) => (
  <>
    <Art id="11_radar_team" from={[0.5, 0.5, 1.03]} to={[0.57, 0.6, 1.2]} u={t / d} ease scrim="L" scrimK={0.86} />
    <Box x={262} y={192}><Tag k="rec" s={38} p={on('test', 0.4)} /></Box>
    <Box x={100} y={190}><Rv p={on('date', 0.5)}><Ui s={50} c={C.goldHi} w={800} style={light}>2024</Ui><Hd s={92} style={light}>సెప్టెంబరు 21, 22</Hd></Rv></Box>
    <Box x={100} y={400}><Rv p={on('test', 0.5)}><Ui s={56} c={C.cream} w={700} style={light}>అసలు పరీక్ష</Ui></Rv></Box>
    <Box x={100} y={540}><Rv p={on('pen', 0.5)}><Hd s={62} style={light}>భూమిలోకి చొచ్చుకుపోయే<br />రాడార్</Hd></Rv></Box>
    <Box x={100} y={760}><Chip p={on('gpr', 0.45)} s={88} c={C.goldHi}>జీ పీ ఆర్</Chip></Box>
  </>
);
const COAST: [number, number][] = [[80.35, 13.0], [80.3, 13.5], [80.05, 14.2], [80.08, 15.0], [80.4, 15.6], [80.85, 15.72], [81.0, 15.8], [81.2, 16.25], [81.7, 16.35], [82.3, 16.6], [82.25, 16.95], [82.65, 17.35], [83.3, 17.7], [84.1, 18.3], [84.8, 19.1], [85.3, 19.6], [85.83, 19.8], [86.4, 19.95], [86.72, 20.3], [87.0, 20.72], [86.85, 21.1], [87.2, 21.5], [87.9, 21.6], [88.2, 22.4]];
const ngri: Scene = ({ t, d, T, on }) => {
  const m = ([lo, la]: [number, number]): [number, number] => [(lo - 75.6) * 129, (21.6 - la) * 135];
  const H0 = m([78.48, 17.38]), P0 = m([85.83, 19.8]), cp: [number, number] = [820, 170];
  const land = 'M-60 -60 L' + [...COAST].reverse().map((c) => m(c).map((v) => v.toFixed(0)).join(' ')).join(' L') + ' L600 1200 L-60 1200 Z';
  const go = smooth(clamp((t - 0.25) / 2.0)), a = go, q = (u: number): [number, number] => [(1 - u) ** 2 * H0[0] + 2 * u * (1 - u) * cp[0] + u * u * P0[0], (1 - u) ** 2 * H0[1] + 2 * u * (1 - u) * cp[1] + u * u * P0[1]];
  const dot = q(a), z = 1.0 + 0.07 * (t / d);
  return (
    <>
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: '40% 40%', background: '#24404d' }}>
        <Svg>
          <defs><linearGradient id="s7land" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e9d3a4" /><stop offset="1" stopColor="#cfa86c" /></linearGradient></defs>
          {[0, 1, 2].map((i) => <path key={i} d={land} fill="none" stroke="#bfe0e2" strokeOpacity={0.24 - i * 0.07} strokeWidth={30 + i * 46 + 10 * Math.sin(T * 0.9 + i)} strokeLinejoin="round" />)}
          <path d={land} fill="url(#s7land)" stroke="#5a3a20" strokeWidth={4} strokeLinejoin="round" />
          <path d={`M${H0[0]} ${H0[1]} Q${cp[0]} ${cp[1]} ${P0[0]} ${P0[1]}`} fill="none" stroke={C.red} strokeWidth={8} strokeDasharray="4 18" strokeLinecap="round" opacity={0.35} />
          <path d={`M${H0[0]} ${H0[1]} Q${cp[0]} ${cp[1]} ${P0[0]} ${P0[1]}`} fill="none" stroke={C.red} strokeWidth={9} strokeLinecap="round" {...useDraw(a)} />
          {[H0, P0].map((p, i) => <g key={i}><circle cx={p[0]} cy={p[1]} r={20 + 26 * ((T * 0.6 + i * 0.5) % 1)} fill="none" stroke={C.red} strokeWidth={4} opacity={1 - ((T * 0.6 + i * 0.5) % 1)} /><circle cx={p[0]} cy={p[1]} r={17} fill={C.red} stroke={C.paper} strokeWidth={5} /></g>)}
          {a > 0.02 && a < 1 && <circle cx={dot[0]} cy={dot[1]} r={13} fill={C.goldHi} stroke={C.redDeep} strokeWidth={4} />}
          <text x={1370} y={350} fontFamily={FONT.ui} fontWeight={700} fontSize={48} fill="#d7ecee" opacity={0.7}>బంగాళాఖాతం</text>
        </Svg>
        <Box x={P0[0] - 60} y={P0[1] - 100}><Hd s={62} c={C.ink} style={{ textShadow: '0 0 14px #f3dfb4, 0 0 14px #f3dfb4' }}>పూరీ</Hd></Box>
        <Box x={H0[0] - 170} y={H0[1] + 34}><Hd s={68} c={C.ink}>హైదరాబాద్</Hd></Box>
      </AbsoluteFill>
      <Fl T={T}><Paper x={1050} y={450} w={790} p={on('name', 0.6)} from="R" pad="34px 54px 30px">
        <Ui s={50} c={C.red} w={800}>పరీక్ష చేసిన శాస్త్రవేత్తలు</Ui>
        <Hd s={78} c={C.ink} style={{ lineHeight: 1.35 }}>జాతీయ భూభౌతిక<br />పరిశోధన సంస్థ</Hd>
        <div style={{ height: 124, marginTop: 14 }}><Rv p={on('abbr', 0.45)}><Hd s={98} c={C.red}>ఎన్ జీ ఆర్ ఐ</Hd></Rv></div>
      </Paper></Fl>
    </>
  );
};

// ---------------------------------------------------------------- p59
/** a radar picture that draws itself from the left; the arch is what an empty pocket looks like */
const Radargram: React.FC<{ p: number; w: number; h: number; hit?: number }> = ({ p, w, h, hit = 0 }) => {
  const rows = React.useMemo(() => {
    const r = seeded(23), ph = Array.from({ length: 30 }, () => r() * 6.28);
    return Array.from({ length: 23 }, (_, i) => {
      const y0 = 16 + i * ((h - 26) / 22); let s = '';
      for (let x = 0; x <= w; x += 8) {
        const u = x / w, strong = i >= 9 && i <= 13, q = Math.abs(u - 0.52), arch = strong ? 230 * (Math.sqrt(1 + (q / 0.17) ** 2) - 1) * 0.33 : 0; if (strong && q > 0.46) continue;
        const y = strong ? h * 0.36 + (i - 9) * 11 + arch : y0 + 3.5 * Math.sin(x * 0.021 + ph[i]) + 2 * Math.sin(x * 0.06 + ph[i] * 2);
        s += `${s ? 'L' : 'M'}${x} ${y.toFixed(1)}`;
      }
      return { s, strong: i >= 9 && i <= 13, i };
    }).sort((a, b) => Number(a.strong) - Number(b.strong));
  }, [w, h]);
  const X = clamp(p) * w;
  return (
    <svg width={w} height={h} style={{ display: 'block', background: '#0f0c0a', borderRadius: 6 }}>
      <g style={{ clipPath: `inset(0 ${w - X}px 0 0)` }}>
        <rect width={w} height={h} fill="#6d655b" />
        {rows.map((r) => <path key={r.i} d={r.s} fill="none" strokeLinecap="round" stroke={r.strong ? (r.i % 2 ? '#fff6dd' : '#17110c') : r.i % 2 ? '#8f877b' : '#544d45'} strokeWidth={r.strong ? 9 : 10} opacity={r.strong ? 1 : 0.75} />)}
        {hit > 0 && <path d={(rows.find((q) => q.i === 9) ?? rows[0]).s} fill="none" stroke={C.goldHi} strokeWidth={7} opacity={clamp(hit)} />}
      </g>
      {p > 0 && p < 1 && <rect x={X - 2} y={0} width={4} height={h} fill={C.goldHi} />}
    </svg>
  );
};
const Watch: React.FC<{ x: number; y: number; s: number; p: number; run: number }> = ({ x, y, s, p, run }) => p <= 0 ? null : (
  <svg width={s} height={s * 1.16} viewBox="0 0 100 116" style={{ position: 'absolute', left: x, top: y, transform: `scale(${backOut(clamp(p))})` }}>
    <rect x={43} y={2} width={14} height={14} rx={3} fill={C.gold} /><circle cx={50} cy={64} r={46} fill={C.paper} stroke={C.gold} strokeWidth={7} />
    <path d={`M50 64 L50 28 A36 36 0 ${run > 0.5 ? 1 : 0} 1 ${50 + 36 * Math.sin(run * 6.28)} ${64 - 36 * Math.cos(run * 6.28)} Z`} fill={C.red} opacity={0.26} />
    {Array.from({ length: 12 }, (_, i) => <line key={i} x1={50} y1={26} x2={50} y2={32} stroke={C.ink} strokeWidth={3} transform={`rotate(${i * 30} 50 64)`} />)}
    <line x1={50} y1={70} x2={50} y2={30} stroke={C.red} strokeWidth={5} strokeLinecap="round" transform={`rotate(${run * 360} 50 64)`} /><circle cx={50} cy={64} r={5} fill={C.red} />
  </svg>
);
const cartX = (t: number) => lerp(-1.1, 1.0, ss(0.6, 7.6, t)) + 0.75 * clamp((t - 6.4) / 8.4) + 0.7 * ss(14.8, 20.6, t);
const how: Scene = (sp) => {
  const { t, T, on, bt } = sp; const at = (k: string) => (bt.cues[k] ?? 0) - bt.s;
  const send = at('send'), hitT = at('void') + 0.3, back = at('part') + 1.6, tm = at('time');
  // pulses: quick ones, one slow pulse that hits the pocket on the word, then one that is timed
  const pulses: { s: number; d: number }[] = [];
  for (let s = send; s < hitT - (back - hitT) - 1.0; s += 1.5) pulses.push({ s, d: 1.45 });
  pulses.push({ s: hitT - (back - hitT), d: (back - hitT) * 2 }, { s: tm, d: 3.8 });
  for (let s = tm + 4; s < 21; s += 1.5) pulses.push({ s, d: 1.45 });
  const cam = handheld(camPath([
    { t: -1.5, pos: [-1.5, 1.7, 7.6], look: [-0.3, 0.2, 0], fov: 38 },
    { t: 5.5, pos: [0.1, 1.15, 6.7], look: [0.05, 0.05, 0], fov: 38 },
    { t: 9.4, pos: [1.35, 0.35, 4.7], look: [1.2, -0.25, 0], fov: 38 },
    { t: 14, pos: [0.8, 0.45, 4.9], look: [1.0, -0.2, 0], fov: 38 },
    { t: 22, pos: [0.35, 0.7, 5.3], look: [0.85, -0.15, 0], fov: 38 },
  ], t), t, 0.4);
  const timer = clamp((t - tm) / 3.8), wallP = since(sp, 'wall'), top = proj(cam, [0.62, 0, 0]), bot = proj(cam, [0.62, -0.8, 0]), dp = on('depth', 0.7);
  return (
    <>
      <Stage3D q={0.6} shadows {...WALL_SECTION_STAGE} cam={cam} exposure={0.82}>
        <WallSection t={t} hidden="void" light={0.72} pocketGlow={0.75 * on('void', 0.8)} />
        <GprCart travel={cartX(t)} scan={t / 21} position={[0, 0, -0.32]} />
        {pulses.map((p, i) => { const x = cartX(p.s + 0.1), q = (t - p.s) / p.d, over = ss(0.35, 0.6, x) * (1 - ss(2.0, 2.2, x)); return q > 0 && q < 1 ? <RadarWaves key={i} p={q} origin={[x, -0.01, 0.014]} depth={0.8} echo={0.18 + 0.82 * over} width={0.026} crests={4} opacity={1.5} /> : null; })}
        {wallP > 0 && wallP < 3.4 && <><Block size={[0.08, 0.26, 0.2]} mat="iron" r={0.02} position={[-1.65, 1.15, -0.12]} castShadow /><RadarWaves p={(wallP / 1.7) % 1} origin={[-1.7, 1.15, 0.014]} dir={[-1, 0, 0]} side={[0, 1, 0]} depth={1.3} echo={0.18} width={0.026} /></>}
      </Stage3D>
      <Box x={80} y={150}><Rv p={Math.min(t / 0.5, 1 - on('send', 0.4, 1.2))}><Hd s={86} style={light}>రాడార్ ఎలా పని చేస్తుంది?</Hd></Rv></Box>
      <Box x={80} y={830}><Chip p={Math.min(on('send', 0.45), 1 - on('change', 0.3))} s={54}>రేడియో తరంగాలు <span style={{ color: '#ffc266' }}>లోపలికి</span></Chip></Box>
      <Lead at={proj(cam, [2.25, -0.55, 0])} x={1500} y={420} p={Math.min(on('stone', 0.4), 1 - on('time', 0.3))} s={50}>రాయి</Lead>
      <Lead at={proj(cam, [1.75, -1.12, 0])} x={1180} y={890} p={on('void', 0.4)} s={50}>ఖాళీ · <span style={{ color: C.goldHi }}>ఉదాహరణ మాత్రమే</span></Lead>
      <Box x={80} y={830}><Chip p={Math.min(on('part', 0.45), 1 - on('clock', 0.3, -0.3))} s={54}>కొంత భాగం <span style={{ color: '#9fe6ff' }}>వెనక్కి</span> వస్తుంది</Chip></Box>
      <Paper x={64} y={128} w={640} h={404} p={on('time', 0.6)} pad={20} from="L"><Radargram p={clamp((t - tm - 0.3) / 6)} w={600} h={300} hit={on('depth', 0.8)} /><Ui s={40} w={700} c={C.ink} style={{ marginTop: 12, textAlign: 'center' }}>రాడార్ చిత్రం · నమూనా</Ui></Paper>
      <Watch x={735} y={130} s={170} p={on('time', 0.5)} run={timer} />
      {dp > 0 && <Svg><g stroke={C.goldHi} strokeWidth={6} strokeLinecap="round"><line x1={top[0]} y1={top[1]} x2={top[0]} y2={lerp(top[1], bot[1], easeOut(dp))} /><line x1={top[0] - 26} y1={top[1]} x2={top[0] + 26} y2={top[1]} />{dp > 0.8 && <line x1={bot[0] - 26} y1={bot[1]} x2={bot[0] + 26} y2={bot[1]} />}</g></Svg>}
      <Box x={80} y={820}><Chip p={on('clock', 0.5)} s={56}>పట్టిన సమయం <span style={{ color: C.goldHi }}>→ లోతు</span></Chip></Box>
      {void T}
    </>
  );
};
/** a bat from the side, flying to the right; f 1 = wings up, -1 = wings down; the open mouth is at (104, -8) */
const BatSide: React.FC<{ f: number }> = ({ f }) => {
  const h = 0.12 + 0.88 * f, wing = (k: number) => `M28 -14 Q ${44 * k} ${-14 - 60 * h} ${54 * k} ${-14 - 128 * h} Q ${0} ${-14 - 196 * h} ${-78 * k} ${-14 - 226 * h} Q ${-50 * k} ${-14 - 158 * h} ${-104 * k} ${-14 - 122 * h} Q ${-62 * k} ${-12 - 84 * h} ${-92 * k} ${-8 - 40 * h} Q -58 ${-6 - 22 * h} -46 6 Z`;
  const bone = `M28 -14 L54 ${-14 - 128 * h} L-78 ${-14 - 226 * h} M54 ${-14 - 128 * h} L-104 ${-14 - 122 * h} M54 ${-14 - 128 * h} L-92 ${-8 - 40 * h}`;
  return (
    <g stroke="#a9b8da" strokeWidth={4} strokeLinejoin="round" strokeLinecap="round">
      <path d={wing(0.86)} transform="translate(20 -6)" fill="#1c2439" stroke="#6f7fa6" />
      <path d="M-44 -4 L-98 20 L-40 20 Z" fill="#232c47" />
      <path d="M-56 6 C -40 -26, 20 -36, 54 -28 C 70 -20, 66 12, 44 20 C 8 34, -40 28, -56 6 Z" fill="#2c3654" />
      <path d="M56 -40 L46 -88 L74 -50 Z M76 -48 L84 -92 L96 -42 Z" fill="#2c3654" />
      <path d="M48 -30 C 50 -52, 84 -58, 98 -36 L116 -26 L104 -14 L110 -2 C 92 14, 52 8, 48 -30 Z" fill="#2c3654" />
      <path d="M116 -26 L98 -15 L110 -2" fill="#7a2f2a" stroke="#a9b8da" strokeWidth={3} /><circle cx={84} cy={-34} r={5} fill="#ffe2a0" stroke="none" />
      <path d={wing(1)} fill="#36426a" /><path d={bone} fill="none" stroke="#8494bd" strokeWidth={3} />
    </g>
  );
};
const bat: Scene = ({ t, T, on }) => {
  const at = (q: number): [number, number] => [330 + q * 46, 585 + 22 * Math.sin(q * 4)], [x, y] = at(t), m0 = at(0), m1 = at(2.1);
  const arcs = (cx: number, cy: number, dir: number, q: number, c: string) => q > 0 && q < 1.25 ? [0, 1, 2, 3].map((i) => { const R = Math.max(1, q * 900 - i * 62), a = 0.36; return R > 26 && R < 900 ? <path key={i} d={`M${cx + dir * R * Math.cos(a)} ${cy - R * Math.sin(a)} A${R} ${R} 0 0 ${dir > 0 ? 1 : 0} ${cx + dir * R * Math.cos(a)} ${cy + R * Math.sin(a)}`} fill="none" stroke={c} strokeWidth={9} strokeLinecap="round" opacity={(1 - i * 0.2) * clamp(1.3 - R / 900)} /> : null; }) : null;
  return (
    <>
      <Ground t={T} tone="night" lx={0.65} ly={0.35} />
      <Svg>
        <circle cx={1500} cy={230} r={92} fill="#e8e2c8" opacity={0.9} /><circle cx={1475} cy={205} r={15} fill="#cfc8a8" opacity={0.6} /><circle cx={1530} cy={258} r={22} fill="#cfc8a8" opacity={0.5} />
        <path d="M1370 1080 L1390 700 L1450 520 L1560 430 L1700 400 L1920 340 V1080 Z" fill="#141a26" stroke="#5b6d90" strokeWidth={4} /><path d="M1450 520 L1520 700 L1490 1080 M1560 430 L1650 640 L1700 1080" stroke="#33415c" strokeWidth={4} fill="none" />
        {arcs(m0[0] + 112, m0[1] - 14, 1, clamp((t + 0.12) / 1.35, 0, 1.3), '#ffc266')}
        {arcs(1440, 600, -1, clamp((t - 1.1) / 1.35, 0, 1.3), '#8fe0ff')}
        {arcs(m1[0] + 112, m1[1] - 14, 1, clamp((t - 2.1) / 1.35, 0, 1.3), '#ffc266')}
        <g transform={`translate(${x} ${y}) rotate(-3)`}><BatSide f={Math.sin(t * 17)} /></g>
      </Svg>
      <Box x={110} y={150}><Rv p={t / 0.4}><Hd s={84} style={light}>గబ్బిలం పంపేది <span style={{ color: '#ffc266' }}>శబ్దం</span></Hd></Rv></Box>
      <Box x={110} y={810}><Rv p={on('echo', 0.45)}><Hd s={72} style={light}><span style={{ color: '#8fe0ff' }}>ప్రతిధ్వనితో</span> దారి తెలుసుకుంటుంది</Hd></Rv></Box>
    </>
  );
};

// ---------------------------------------------------------------- p60
const wetTex = () => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d')!, r = seeded(41);
  for (let i = 0; i < 150; i++) { const x = r() * 1024, y = 60 + r() * 420, R = 40 + r() * 110, k = g.createRadialGradient(x, y, 0, x, y, R); k.addColorStop(0, `rgba(24,66,92,${0.1 + r() * 0.16})`); k.addColorStop(1, 'rgba(24,66,92,0)'); g.fillStyle = k; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
  g.globalCompositeOperation = 'destination-out'; const f = g.createLinearGradient(0, 0, 0, 90); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, 0, 1024, 90);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const saltTex = () => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d')!, r = seeded(8);
  for (let i = 0; i < 46; i++) { const x = r() * 1024, y = 40 + r() * 330; for (let j = 0; j < 70; j++) { const a = r() * 6.28, q = r() * r() * 60; g.fillStyle = `rgba(245,248,250,${0.2 + r() * 0.6})`; g.beginPath(); g.arc(x + Math.cos(a) * q * 1.6, y + Math.sin(a) * q * 0.6, 0.6 + r() * 1.9, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const wet: Scene = ({ t, on }) => {
  const W1 = React.useMemo(wetTex, []), S1 = React.useMemo(saltTex, []);
  const cam = handheld(camPath([{ t: -1.5, pos: [1.7, 0.75, 5.4], look: [1.0, -0.2, 0], fov: 38 }, { t: 7, pos: [0.6, 0.35, 4.3], look: [0.8, -0.32, 0], fov: 38 }], t), t, 0.4);
  const x = 0.55 + 0.12 * t;
  return (
    <>
      <Stage3D q={0.6} shadows {...WALL_SECTION_STAGE} cam={cam} exposure={0.78}>
        <WallSection t={t} light={0.7} />
        <mesh position={[0, -1.45, 0.006]}><planeGeometry args={[8.4, 2.5]} /><meshStandardMaterial map={W1} transparent opacity={on('damp', 1.0)} roughness={0.25} depthWrite={false} /></mesh>
        <mesh position={[0, -1.4, 0.009]}><planeGeometry args={[8.4, 2.4]} /><meshStandardMaterial map={S1} transparent opacity={0.9 * on('salt', 0.8)} depthWrite={false} /></mesh>
        <GprCart travel={x} scan={0.4 + t / 20} position={[0, 0, -0.32]} />
        {[0, 1, 2].map((i) => { const s = 0.3 + i * 1.75, q = (t - s) / 1.7; return q > 0 && q < 1 ? <RadarWaves key={i} p={q} origin={[0.55 + 0.12 * s, -0.01, 0.014]} depth={0.5} echo={0} opacity={1 - ss(0.35, 0.8, q)} width={0.022} crests={4} /> : null; })}
      </Stage3D>
      <Box x={80} y={150}><Rv p={t / 0.4}><Hd s={84} style={light}>దీనికీ హద్దులు ఉన్నాయి</Hd></Rv></Box>
      <Box x={80} y={820}><div style={{ display: 'flex', gap: 24 }}><Chip p={on('damp', 0.4)} hold s={58} c="#9fe6ff">తడి + ఉప్పు</Chip><Chip p={on('eat', 0.4)} hold s={58}>తరంగాన్ని మింగేస్తుంది</Chip></div></Box>
    </>
  );
};
const depthQ: Scene = ({ t, d, T, on }) => {
  const deep = 330 + 480 * easeOut(clamp(t / 4.4)), y = deep + 10 * Math.sin(T * 1.7);
  return (
    <>
      <Ground t={T} tone="stone" lx={0.24} ly={0.2} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.05 * (t / d)})`, transformOrigin: '20% 60%' }}><Svg>
        <defs>
          <linearGradient id="s7beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffc266" stopOpacity="0.85" /><stop offset="0.45" stopColor="#ffc266" stopOpacity="0.28" /><stop offset="1" stopColor="#ffc266" stopOpacity="0" /></linearGradient>
          <linearGradient id="s7soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a6048" /><stop offset="0.5" stopColor="#3b2a1e" /><stop offset="1" stopColor="#0d0806" /></linearGradient>
        </defs>
        <rect x={110} y={300} width={720} height={660} fill="url(#s7soil)" /><rect x={110} y={268} width={720} height={40} fill="#b59a78" stroke="#2a1a0e" strokeWidth={4} />
        {[250, 400, 545, 690].map((x) => <line key={x} x1={x} y1={270} x2={x} y2={306} stroke="#2a1a0e" strokeWidth={4} />)}
        <path d={`M430 308 L${430 - (deep - 308) * 0.42} ${deep} H${510 + (deep - 308) * 0.42} L510 308 Z`} fill="url(#s7beam)" />
        <g><rect x={400} y={206} width={140} height={56} rx={10} fill="#d2951f" stroke="#2a1a0e" strokeWidth={5} /><circle cx={420} cy={262} r={18} fill="#222" stroke="#999" strokeWidth={4} /><circle cx={520} cy={262} r={18} fill="#222" stroke="#999" strokeWidth={4} /><path d="M410 206 L352 150 H318" fill="none" stroke="#bbb" strokeWidth={9} strokeLinecap="round" /></g>
        <line x1={160} y1={312} x2={160} y2={950} stroke={C.goldHi} strokeWidth={5} />{Array.from({ length: 13 }, (_, i) => <line key={i} x1={160} y1={330 + i * 50} x2={i % 3 ? 184 : 204} y2={330 + i * 50} stroke={C.goldHi} strokeWidth={4} opacity={1 - i * 0.05} />)}
        <line x1={160} y1={y} x2={780} y2={y} stroke="#fff3d2" strokeWidth={5} strokeDasharray="16 14" strokeDashoffset={-T * 20} />
      </Svg><QMark at={[470, y - 4]} p={on('how', 0.5)} t={T} s={150} /></AbsoluteFill>
      <Box x={930} y={250} w={900}><Rv p={t / 0.5}><Hd s={78} style={{ ...light, lineHeight: 1.4 }}>ఎంత లోతు వరకు<br />స్పష్టంగా చదవగలిగారు?</Hd></Rv></Box>
      <Box x={930} y={560} w={900}><Rv p={on('none', 0.5)}><Bd s={54} c={C.cream} w={700} style={light}>మేము చూసిన ఏ వార్తలోనూ లేదు</Bd><div style={{ marginTop: 30 }}><Tag k="unk" label="మాకు తెలియదు" s={48} p={on('none', 0.5, 0.4)} /></div></Rv></Box>
    </>
  );
};
const report45: Scene = ({ t, d, T, on }) => {
  const e = easeOut(clamp(t / 0.7));
  return (
    <>
      <Ground t={T} tone="desk" lx={0.35} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.06 * (t / d)}) rotate(${-5 + 1.2 * (t / d)}deg)`, transformOrigin: '30% 50%' }}>
        {Array.from({ length: 15 }, (_, i) => <div key={i} style={{ position: 'absolute', left: 330 - i * 1.6 + (i % 3) * 2, top: 190 - i * 3 + (1 - e) * 500, width: 560, height: 730, background: i === 14 ? `linear-gradient(170deg, #FBF2DC, ${C.paper2})` : i % 2 ? '#e6d5b0' : '#f2e5c6', border: '1px solid rgba(80,50,20,0.35)', borderRadius: 4, boxShadow: i ? undefined : '0 40px 80px rgba(0,0,0,0.65)' }} />)}
        <div style={{ position: 'absolute', left: 350, top: 230 + (1 - e) * 500, width: 510, textAlign: 'center' }}>
          <Ui s={44} c={C.inkSoft} w={700}>రాడార్ సర్వే నివేదిక</Ui><div style={{ height: 4, background: C.ink, margin: '16px 60px 26px' }} />
          <Counter to={45} from={1} p={clamp(t / 1.0)} s={230} c={C.red} /><Hd s={74} c={C.ink}>పేజీలు</Hd>
        </div>
        <Box x={330} y={700}><Stamp p={on('sfx_stamp', 0.3)} s={74}>బహిరంగం కాలేదు</Stamp></Box>
      </AbsoluteFill>
      <Box x={1080} y={330} w={770}><Rv p={on('nopub', 0.45)}><Hd s={72} style={{ ...light, lineHeight: 1.4 }}>ఈ నివేదిక<br />బహిరంగం కాలేదు</Hd></Rv><div style={{ height: 36 }} /><Rv p={on('we', 0.4)}><Hd s={72} c={C.goldHi} style={light}>మేము చూడలేదు</Hd></Rv></Box>
    </>
  );
};

// ---------------------------------------------------------------- p61
/** wall and floor in section, drawn; children go on top in the same coordinates (0..760 x 0..760) */
const SectionDrawing: React.FC<{ x: number; y: number; s?: number; p?: number; children?: React.ReactNode }> = ({ x, y, s = 1, p = 1, children }) => {
  const { st, peb } = React.useMemo(() => {
    const r = seeded(33), tone = (a = 1) => { const k = (0.8 + r() * 0.34) * a, w = r() * 10; return `rgb(${(176 + w) * k},${146 * k},${(110 - w) * k})`; };
    const bx: [number, number, number, number, string][] = [];
    for (let i = 0; i < 9; i++) { const o = i % 2; bx.push([40, i * 55, o ? 90 : 140, 52, tone()], [o ? 134 : 184, i * 55, o ? 136 : 86, 52, tone()]); }
    for (let i = 0; i < 6; i++) bx.push([i * 127, 500, 123, 56, tone(0.92)]);
    const pb = Array.from({ length: 110 }, () => [r() * 756, 566 + r() * 168, 1.5 + r() ** 3 * 9, r()] as const);
    return { st: bx, peb: pb };
  }, []);
  return (
    <svg width={760 * s} height={760 * s} viewBox="0 0 760 760" style={{ position: 'absolute', left: x, top: y, opacity: clamp(p), overflow: 'visible', filter: 'drop-shadow(0 22px 34px rgba(0,0,0,0.55))' }}>
      <defs>
        <linearGradient id="s7e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6b4f38" /><stop offset="0.5" stopColor="#523a28" /><stop offset="1" stopColor="#2c1d13" /></linearGradient>
        <linearGradient id="s7w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe3b0" stopOpacity="0.3" /><stop offset="0.45" stopColor="#ffe3b0" stopOpacity="0" /><stop offset="1" stopColor="#140a05" stopOpacity="0.5" /></linearGradient>
      </defs>
      <rect x={0} y={540} width={760} height={200} fill="url(#s7e)" />{peb.map((q, i) => <ellipse key={i} cx={q[0]} cy={q[1]} rx={q[2] * 1.4} ry={q[2]} fill={q[3] < 0.5 ? '#2a1c12' : '#8d7052'} opacity={0.55} />)}
      <rect x={38} y={0} width={234} height={500} fill="#2a1a0e" />
      {st.map((b, i) => <g key={i}><rect x={b[0]} y={b[1]} width={b[2]} height={b[3]} rx={6} fill={b[4]} stroke="#2a1a0e" strokeWidth={3} /><path d={`M${b[0] + 7} ${b[1] + 5} H${b[0] + b[2] - 7}`} stroke="#ffe9c4" strokeOpacity={0.35} strokeWidth={3} strokeLinecap="round" /></g>)}
      <rect x={38} y={0} width={234} height={500} fill="url(#s7w)" /><rect x={0} y={500} width={760} height={56} fill="url(#s7w)" />
      {children}
    </svg>
  );
};
/** a crack on the 3D wall section: a jagged line in metres, drawn on top of the stage as a thin wedge that opens along its length */
const jag = (a: V3[], seed: number, amp: number, ax: [number, number]): V3[] => {
  const r = seeded(seed), out: V3[] = [];
  for (let i = 0; i < a.length - 1; i++) for (let k = 0; k < 7; k++) { const u = k / 7, q = [0, 1, 2].map((c) => lerp(a[i][c], a[i + 1][c], u)) as V3; if (i || k) { q[ax[0]] += (r() - 0.5) * amp; q[ax[1]] += (r() - 0.5) * amp * 0.5; } out.push(q); }
  return [...out, a[a.length - 1]];
};
const CRACK_W = jag([[-2.05, 3.0, 0.004], [-2.3, 2.3, 0.004], [-2.2, 1.6, 0.004], [-2.5, 0.95, 0.004]], 4, 0.16, [0, 1]), CRACK_W2 = jag([[-2.24, 2.02, 0.004], [-2.55, 1.86, 0.004], [-2.78, 1.94, 0.004]], 9, 0.1, [1, 0]), CRACK_W3 = jag([[-2.22, 1.5, 0.004], [-1.98, 1.28, 0.004], [-1.86, 1.02, 0.004]], 15, 0.1, [0, 1]);
const CRACK_F = jag([[-1.5, 0.004, -0.5], [-0.95, 0.004, -0.7], [-0.4, 0.004, -0.42], [0.35, 0.004, -0.62]], 6, 0.2, [2, 0]), CRACK_F2 = jag([[-0.95, 0.004, -0.7], [-0.75, 0.004, -1.15], [-0.4, 0.004, -1.5]], 11, 0.14, [0, 2]), CRACK_F3 = jag([[-0.44, 0.004, -0.42], [-0.34, 0.004, 0], [-0.42, -0.2, 0.004]], 21, 0.06, [0, 0]);
const Crack3: React.FC<{ cam: Cam3; pts: V3[]; p: number; w: number }> = ({ cam, pts, p, w }) => {
  if (p <= 0) return null;
  const S = pts.map((q) => proj(cam, q)), n = clamp(p) * (S.length - 1), P = S.filter((_, i) => i <= n), i0 = Math.floor(n); if (i0 < S.length - 1) P.push([lerp(S[i0][0], S[i0 + 1][0], n - i0), lerp(S[i0][1], S[i0 + 1][1], n - i0)]);
  if (P.length < 2) return null;
  const side = (g: number) => P.map((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = (w / 2) * (1 - 0.92 * (i / (P.length - 1)) ** 1.6) * (0.8 + 0.4 * ((i * 7) % 5) / 4) * g; return `${(q[0] - ((b[1] - a[1]) / l) * h).toFixed(1)} ${(q[1] + ((b[0] - a[0]) / l) * h).toFixed(1)}`; });
  return <g><path d={`M${side(1).join(' L')} L${side(-1).reverse().join(' L')} Z`} fill="#0b0503" stroke="#1a0d06" strokeWidth={2} strokeLinejoin="round" /><path d={`M${side(1.25).join(' L')}`} fill="none" stroke="#ffdcae" strokeOpacity={0.3} strokeWidth={2} strokeLinejoin="round" /></g>;
};
const received: Scene = ({ t, d, T, on }) => {
  const f = on('floor', 1.0), w = on('wall', 1.0), inn = easeOut(clamp((t + 0.05) / 0.9)), out = smooth(on('floor', 0.8, -0.35));
  const cam = handheld(camPath([
    { t: -1, pos: [-2.6, 1.7, 7.6], look: [-3.6, 0.75, 0], fov: 38 },
    { t: 5.2, pos: [-2.2, 1.75, 6.9], look: [-3.35, 0.72, 0], fov: 38 },
    { t: 10, pos: [-1.5, 1.8, 6.1], look: [-3.0, 0.75, 0], fov: 38 },
  ], t), t, 0.4);
  const cw = proj(cam, [-2.3, 1.95, 0]), cf = proj(cam, [-0.6, 0, -0.6]), k = 540 / Math.tan((19 * Math.PI) / 180) / cam.pos[2];
  return (
    <>
      <Ground t={T} tone="teak" lx={0.75} ly={0.45} />
      {t > 0.55 && <AbsoluteFill style={{ opacity: clamp((t - 0.55) / 0.7) }}><Stage3D q={0.6} shadows {...WALL_SECTION_STAGE} cam={cam}><WallSection t={t} light={0.9} /></Stage3D></AbsoluteFill>}
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(12,7,4,0.96) 0%, rgba(12,7,4,0.9) 36%, rgba(12,7,4,0.3) 47%, rgba(12,7,4,0) 56%)' }} />
      <Svg><Crack3 cam={cam} pts={CRACK_F} p={f} w={0.075 * k} /><Crack3 cam={cam} pts={CRACK_F2} p={f * 1.8 - 0.8} w={0.045 * k} /><Crack3 cam={cam} pts={CRACK_F3} p={f * 1.8 - 0.8} w={0.045 * k} />
        <Crack3 cam={cam} pts={CRACK_W} p={w} w={0.085 * k} /><Crack3 cam={cam} pts={CRACK_W2} p={w * 1.8 - 0.8} w={0.045 * k} /><Crack3 cam={cam} pts={CRACK_W3} p={w * 1.8 - 0.8} w={0.045 * k} />
        {f > 0.4 && <ellipse cx={cf[0]} cy={cf[1]} rx={1.15 * k} ry={0.36 * k} fill="none" stroke={C.red} strokeWidth={9} {...(useDraw(f * 1.7 - 0.7) as React.SVGProps<SVGEllipseElement>)} />}
        {w > 0.4 && <ellipse cx={cw[0]} cy={cw[1]} rx={0.76 * k} ry={0.95 * k} fill="none" stroke={C.red} strokeWidth={9} {...(useDraw(w * 1.7 - 0.7) as React.SVGProps<SVGEllipseElement>)} />}</Svg>
      <Box x={cf[0] - 40} y={cf[1] + 0.42 * k}><Chip p={on('floor', 0.4, 0.4)} s={50}>నేలకు నష్టం</Chip></Box>
      <Box x={cw[0] + 0.86 * k} y={Math.max(190, cw[1] - 0.5 * k)}><Chip p={on('wall', 0.4, 0.4)} s={50}>గోడకు నష్టం</Chip></Box>
      {out < 1 && <div style={{ position: 'absolute', left: 1190, top: 200, width: 520, height: 690, opacity: 1 - out, transform: `translate(${(1 - inn) * 760 + out * 420}px, ${(1 - inn) * 160 - out * 260}px) rotate(${lerp(17, 3, inn) + 0.35 * t + out * 12}deg)` }}>
        {[3, 2, 1, 0].map((i) => <div key={i} style={{ position: 'absolute', left: i * 5, top: i * 6, width: 520, height: 690, borderRadius: 5, background: i ? (i % 2 ? '#e6d5b0' : '#f2e5c6') : `linear-gradient(170deg, #FBF2DC, ${C.paper2})`, border: '1px solid rgba(80,50,20,0.35)', boxSizing: 'border-box', boxShadow: i === 3 ? '0 40px 80px rgba(0,0,0,0.65)' : undefined }} />)}
        <div style={{ position: 'absolute', left: 44, right: 44, top: 46, textAlign: 'center' }}><Hd s={66} c={C.ink} style={{ lineHeight: 1.35 }}>రాడార్ సర్వే<br />నివేదిక</Hd><div style={{ height: 5, background: C.red, margin: '22px 40px 34px' }} />
          <svg width={432} height={330}>{Array.from({ length: 8 }, (_, i) => <rect key={i} x={0} y={8 + i * 40} width={i % 4 === 3 ? 250 : 432 - ((i * 37) % 50)} height={12} rx={6} fill="rgba(42,26,14,0.24)" />)}</svg></div>
      </div>}
      <Box x={90} y={180}><Rv p={(t + 0.05) / 0.45}><Hd s={86} style={light}>నివేదిక అందింది</Hd></Rv><Rv p={on('date', 0.5)}><Ui s={52} c={C.goldHi} w={800} style={light}>2024 నవంబరు 23</Ui></Rv></Box>
      <Box x={90} y={430}><Rv p={Math.min(on('who', 0.5), 1 - on('floor', 0.3, -0.35))}><Ui s={46} c={C.goldHi} w={700} style={light}>చెప్పినది</Ui><Hd s={66} style={light}>ఆలయ ముఖ్య పాలనాధికారి</Hd></Rv></Box>
      <Fl T={T}><Quote p={on('floor', 0.6)} x={80} y={440} w={900} s={52} text="నేలకు, గోడకు నష్టం జరిగిన సూచనలు అందులో ఉన్నాయి." hl="నష్టం జరిగిన సూచనలు" mark={on('signs', 0.9)} who="ఆలయ ముఖ్య పాలనాధికారి" tag="rec" from="L" /></Fl>
      {void d}
    </>
  );
};
const statement: Scene = (sp) => {
  const { t, d, T, on } = sp, ok = on('none', 0.6, 0.6);
  // two small antennas: one goes up and down the wall, one along the floor; what they have passed stays lit
  const a = Math.max(0, since(sp, 'inwall')), b = Math.max(0, since(sp, 'under')), run = (q: number, len: number) => 0.5 - 0.5 * Math.cos((Math.PI * q) / len), rest = 1 - on('none', 0.5, 0.2);
  const ya = 26 + 440 * run(a, 3.2), xb = 320 + 400 * run(b, 3.6), da = a >= 3.2 ? 1 : run(a, 3.2), db = b >= 3.6 ? 1 : run(b, 3.6);
  // before the scan starts the two antennas come into place: one up to the top of the wall, one rolling in along the floor
  const inW = smooth(on('who', 1.1, 0.7)), inF = smooth(on('who', 2.9, 1.0));
  const waves = (cx: number, cy: number, dx: number, dy: number, k: number) => [0, 1, 2, 3].map((i) => { const u = ((T * 0.95 + i / 4) % 1), R0 = 22 + u * 170, g = 0.62, A = Math.atan2(dy, dx); return <path key={i} d={`M${cx + R0 * Math.cos(A - g)} ${cy + R0 * Math.sin(A - g)} A${R0} ${R0} 0 0 1 ${cx + R0 * Math.cos(A + g)} ${cy + R0 * Math.sin(A + g)}`} fill="none" stroke="#fff0c0" strokeWidth={8} strokeLinecap="round" opacity={k * rest * Math.sin(Math.PI * u) * 0.95} />; });
  return (
    <>
      <Ground t={T} tone="desk" lx={0.7} ly={0.35} />
      <AbsoluteFill style={{ transform: `translateX(${-14 * (t / d)}px) scale(${1 + 0.03 * (t / d)})`, transformOrigin: '80% 40%' }}>
        <SectionDrawing x={1300} y={170} s={0.72} p={t / 0.8}>
          {a > 0 && <><rect x={40} y={0} width={230} height={26 + 470 * da} fill="#ffc266" opacity={0.26 * clamp(a * 3)} />{waves(262, ya, -1, 0, clamp(a * 2))}</>}
          {inW > 0 && <rect x={270 + 130 * (1 - inW)} y={ya - 30} width={40} height={60} rx={8} fill="#d2951f" stroke="#2a1a0e" strokeWidth={4} opacity={clamp(inW * 3) * rest} />}
          {b > 0 && <><rect x={280} y={500} width={40 + 440 * db} height={238} fill="#ffc266" opacity={0.24 * clamp(b * 3)} />{waves(xb, 506, 0, 1, clamp(b * 2))}</>}
          {inF > 0 && <g opacity={clamp(inF * 12) * rest} transform={`translate(${400 * (1 - inF)} 0)`}><rect x={xb - 36} y={452} width={72} height={38} rx={8} fill="#d2951f" stroke="#2a1a0e" strokeWidth={4} /><circle cx={xb - 22} cy={490} r={9} fill="#222" /><circle cx={xb + 22} cy={490} r={9} fill="#222" /></g>}
          {([[155, 250], [520, 620]] as const).map(([cx, cy], i) => <g key={i} transform={`translate(${cx} ${cy}) scale(${backOut(clamp(ok * 1.5 - i * 0.4))})`}><circle r={74} fill={C.rec} stroke={C.paper} strokeWidth={8} /><path d="M-34 4 L-10 30 L38 -26" fill="none" stroke={C.paper} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" /></g>)}
        </SectionDrawing>
      </AbsoluteFill>
      <Box x={110} y={320}><Rv p={Math.min(t / 0.5, 1 - on('who', 0.3, -0.3))}><Hd s={150} c={C.goldHi} style={light}>2025</Hd><Hd s={120} style={light}>జూలై 29</Hd></Rv></Box>
      <DocCard p={on('who', 0.7)} x={60} y={136} w={1180} s={50} kicker="2025 జూలై 29 · అధికారిక ప్రకటన" title="పురావస్తు శాఖ"
        lines={['గోడల లోపల గానీ, నేల కింద గానీ దాగిన గదులు, అరలు ఉన్నాయేమో తెలుసుకోవడానికి రాడార్ సర్వే చేశాం.', 'దాగిన ఖాళీలు ఏవీ లేవని ఆ నివేదిక నిర్ధారించింది.']} lp={[on('inwall', 0.5), on('none', 0.5)]} hl={1} hlP={on('none', 1.6, 0.4)} />
      <Box x={790} y={112}><Tag k="rec" s={40} p={on('who', 0.4, 0.7)} /></Box>
      <Box x={90} y={876}><Chip p={on('conf', 0.4)} s={42}>అధికారుల మాట · నివేదిక బహిరంగం కాలేదు</Chip></Box>
      <QBoard compact p={on('none', 0.5)} focus={1} rows={[{ s: 'bel' }, { s: 'off', from: 'open', p: on('conf', 0.9) }, { s: 'open' }, { s: 'none' }]} />
    </>
  );
};

// ---------------------------------------------------------------- p62
const words: Scene = ({ t, d, T, on }) => {
  const scan = on('look', 1.6), nil = on('word', 0.5, 0.9);
  const W3 = ['దాగిన గదులు', 'అరలు', 'ఖాళీలు'], P3 = [on('a', 0.45), on('b', 0.45), on('c', 0.45)];
  return (
    <>
      <Ground t={T} tone="teak" lx={0.5} ly={0.2} />
      <Box x={110} y={124}><Rv p={t / 0.5}><Hd s={64} style={light}>పురావస్తు శాఖ వాక్యంలో ఏ పదాలు ఉన్నాయి?</Hd></Rv></Box>
      <AbsoluteFill style={{ transform: `scale(${1 + 0.035 * (t / d)})`, transformOrigin: '50% 45%' }}>
        <Paper x={160} y={260} w={1600} h={176} p={clamp((t - 0.45) / 0.6)} pad="34px 50px">
          <div style={{ display: 'flex', alignItems: 'center', gap: 34 }}>
            <svg width={100} height={100} viewBox="0 0 100 100" style={{ transform: `translate(${12 * Math.sin(T * 2.4)}px, ${7 * Math.cos(T * 2)}px)` }}><circle cx={42} cy={42} r={30} fill="rgba(231,178,74,0.25)" stroke={C.red} strokeWidth={9} /><line x1={64} y1={64} x2={92} y2={92} stroke={C.red} strokeWidth={13} strokeLinecap="round" /></svg>
            <Hd s={80} c={C.ink}>“సొరంగం”</Hd>
            <div style={{ flex: 1, height: 12, background: 'rgba(90,60,30,0.2)', borderRadius: 6, overflow: 'hidden' }}><div style={{ width: `${scan * 100}%`, height: 12, background: C.gold }} /></div>
            <div style={{ width: 380, textAlign: 'center', transform: `scale(${backOut(clamp(nil))})` }}><Hd s={78} c={C.red}>ఈ పదం లేదు</Hd></div>
          </div>
        </Paper>
        {W3.map((w, i) => <div key={`d${w}`} style={{ position: 'absolute', left: 160 + i * 546, top: 530, width: 508, height: 280, boxSizing: 'border-box', borderRadius: 14, border: `4px dashed rgba(231,178,74,${0.5 * clamp((t - 0.7 - i * 0.15) / 0.8)})`, textAlign: 'center', fontFamily: FONT.head, fontSize: 130, lineHeight: '272px', color: `rgba(231,178,74,${0.35 * clamp((t - 0.7 - i * 0.15) / 0.8)})` }}>?</div>)}
        {W3.map((w, i) => <Paper key={w} x={160 + i * 546} y={530} w={508} h={280} p={P3[i]} pad={0} rot={(i - 1) * 1.3} from="B">
          <div style={{ textAlign: 'center', paddingTop: 40 }}><svg width={76} height={76} viewBox="0 0 76 76"><circle cx={38} cy={38} r={36} fill={C.rec} /><path d="M20 40 L33 53 L57 25" fill="none" stroke={C.paper} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp(P3[i] * 2 - 1)} /></svg><Hd s={70} c={C.ink} style={{ marginTop: 14 }}>{w}</Hd></div>
        </Paper>)}
      </AbsoluteFill>
      <Box x={160} y={860} w={1600} style={{ textAlign: 'center' }}><Chip p={on('c', 0.4, 0.9)} s={46}>ఆ వాక్యంలో ఉన్నది ఇంతే</Chip></Box>
    </>
  );
};
const whose: Scene = ({ t, d, T, on }) => (
  <>
    <Ground t={T} tone="desk" lx={0.5} ly={0.15} />
    <Box x={0} y={140} w={1920} style={{ textAlign: 'center' }}><Rv p={t / 0.45}><Ui s={48} c={C.goldHi} w={800} style={light}>సర్వే తర్వాత వినిపించిన మాట</Ui><Hd s={120} style={{ ...light, transform: `scale(${1 + 0.03 * (t / d)})` }}>“సొరంగం లేదు”</Hd></Rv></Box>
    <Svg><g fill="none" stroke={C.goldHi} strokeWidth={7} strokeLinecap="round"><path d="M900 430 C 800 500, 640 470, 560 540" {...useDraw(on('m', 0.5))} /><path d="M1020 430 C 1120 500, 1280 470, 1360 540" {...useDraw(on('n', 0.5))} /></g></Svg>
    {[210, 1010].map((x, i) => <div key={x} style={{ position: 'absolute', left: x, top: 550, width: 700, height: 330, boxSizing: 'border-box', borderRadius: 14, border: `4px dashed rgba(231,178,74,${0.55 * clamp((t - 0.7 - i * 0.2) / 0.6) * (1 - on(i ? 'n' : 'm', 0.3, 0.2))})`, textAlign: 'center', fontFamily: FONT.head, fontSize: 80, lineHeight: '315px', color: `rgba(245,205,120,${0.75 * clamp((t - 0.7 - i * 0.2) / 0.6) * (1 - on(i ? 'n' : 'm', 0.3, 0.2))})` }}>ఎవరి మాట?</div>)}
    <Fl T={T}><Paper x={210} y={550} w={700} h={330} p={on('m', 0.5, 0.15)} rot={-1.2} from="L" pad={0}><div style={{ textAlign: 'center', paddingTop: 34 }}>
      <svg width={120} height={130} viewBox="0 0 120 130"><g fill="none" stroke={C.red} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"><path d="M22 62 H98 L88 124 H32 Z" fill="rgba(179,38,30,0.14)" /><path d="M60 62 V34" /><rect x={49} y={5} width={22} height={34} rx={11} fill={C.red} /></g></svg><Hd s={64} c={C.ink}>న్యాయ శాఖ మంత్రి</Hd></div></Paper></Fl>
    <Fl T={T} ph={2}><Paper x={1010} y={550} w={700} h={330} p={on('n', 0.5, 0.15)} rot={1.2} from="R" pad={0}><div style={{ textAlign: 'center', paddingTop: 34 }}>
      <svg width={150} height={130} viewBox="0 0 150 130"><g fill="none" stroke={C.red} strokeWidth={7} strokeLinejoin="round"><rect x={10} y={12} width={112} height={108} fill="rgba(179,38,30,0.1)" /><path d="M122 40 H142 V108 a11 11 0 0 1 -22 0" /><path d="M26 34 H106 M26 56 H62 M26 74 H62 M26 92 H62" /><rect x={74} y={54} width={32} height={40} fill={C.red} /></g></svg><Hd s={64} c={C.ink}>పత్రికలు</Hd></div></Paper></Fl>
  </>
);

// ---------------------------------------------------------------- p63, p64
const SEA_A: AC = [0.5, 0.4, 1.02], SEA_B: AC = [0.55, 0.42, 1.16], SEA_C: AC = [0.62, 0.46, 1.32];
const seaNews: Scene = ({ t, d, T, on }) => (
  <>
    <Art id="15_town_sea" from={SEA_A} to={SEA_B} u={t / d} scrim="B" scrimK={0.55} />
    <Box x={0} y={122} w={1920} style={{ textAlign: 'center' }}><Rv p={on('q', 0.5)}><Hd s={108} c="#2a1a0e" style={{ textShadow: '0 0 24px rgba(255,244,220,0.9), 0 0 8px rgba(255,244,220,0.9)' }}>సముద్రం వరకు సొరంగం?</Hd></Rv></Box>
    <Fl T={T}><Paper x={1090} y={630} w={740} p={on('news', 0.6)} rot={1} from="R" pad="30px 48px 26px"><Ui s={44} c={C.red} w={800}>2026 మార్చి · వార్తలు</Ui><Hd s={66} c={C.ink} style={{ lineHeight: 1.4 }}>ఐ ఐ టీ గాంధీనగర్<br />చేసిన సర్వే</Hd></Paper></Fl>
  </>
);
const seaPath: Scene = ({ t, d, T, on }) => {
  const P = artAt(SEA_B, SEA_C, t / d), A = P(0.5, 0.63), B = P(0.785, 0.46), M = P(0.66, 0.62), may = on('may', 0.5), p = on('path', 1.6);
  const dd = `M${A[0]} ${A[1]} Q${M[0]} ${M[1]} ${B[0]} ${B[1]}`, mid: [number, number] = [A[0] * 0.25 + M[0] * 0.5 + B[0] * 0.25, A[1] * 0.25 + M[1] * 0.5 + B[1] * 0.25];
  return (
    <>
      <Art id="15_town_sea" from={SEA_B} to={SEA_C} u={t / d} dim={0.16} />
      <Svg><defs><mask id="s7m"><path d={dd} fill="none" stroke="#fff" strokeWidth={60} {...useDraw(p)} /></mask></defs>
        <g mask="url(#s7m)"><path d={dd} fill="none" stroke="rgba(20,10,4,0.55)" strokeWidth={30} strokeLinecap="round" /><path d={dd} fill="none" stroke={C.goldHi} strokeWidth={12} strokeDasharray="30 24" strokeDashoffset={-T * 26} strokeLinecap="round" /></g>
        <circle cx={A[0]} cy={A[1]} r={18} fill={C.red} stroke={C.paper} strokeWidth={5} />{p > 0.95 && <circle cx={B[0]} cy={B[1]} r={18} fill={C.red} stroke={C.paper} strokeWidth={5} />}</Svg>
      <QMark at={mid} p={may} t={T} s={150} />
      <Lower p={t / 0.6} title="వార్తలు చెప్పింది: “సొరంగం కావచ్చు”" sub="ఆలయ పరిసరాల నుంచి సముద్రం వైపు · గీత ఊహ మాత్రమే" s={56} x={890} y={285} />
      <Box x={90} y={850}><Tag k="unk" s={54} p={on('said', 0.4)} label="నిర్ధారణ కాలేదు" /></Box>
    </>
  );
};
const townNot: Scene = ({ t, d, T, on }) => {
  const P = artAt(SEA_C, [0.42, 0.52, 1.12], smooth(t / d)), c = P(0.46, 0.6), z = lerp(1.32, 1.12, smooth(t / d)), tw = on('town', 0.8), no = on('not', 0.5), hall = P(0.44, 0.55);
  return (
    <>
      <Art id="15_town_sea" from={SEA_C} to={[0.42, 0.52, 1.12]} u={t / d} ease dim={0.08} />
      <Svg><ellipse cx={c[0]} cy={c[1]} rx={780 * z} ry={330 * z} fill="rgba(231,178,74,0.14)" stroke={C.goldHi} strokeWidth={10} strokeDasharray="0.02 0.012" pathLength={1} strokeDashoffset={-T * 0.006} opacity={tw} />
        {no > 0 && <><path d={`M860 850 L${lerp(860, hall[0], easeOut(no))} ${lerp(850, hall[1], easeOut(no))}`} stroke={C.paper} strokeWidth={6} fill="none" /><circle cx={hall[0]} cy={hall[1]} r={16 * no} fill={C.red} stroke={C.paper} strokeWidth={5} /></>}</Svg>
      <Box x={980} y={130}><Chip p={tw} s={64}>సర్వే జరిగింది: <span style={{ color: C.goldHi }}>పూరీ పట్టణంలో</span></Chip></Box>
      <Box x={90} y={810}><Chip p={no} s={64} bg="rgba(140,26,18,0.94)">రత్న భాండాగారంలో కాదు</Chip></Box>
    </>
  );
};
const estimate: Scene = ({ t, d, T, on }) => {
  const st = { fill: 'none', stroke: C.red, strokeWidth: 7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const e = on('e', 0.5), g = on('dig', 0.5), r = on('rep', 0.5);
  const e0 = clamp((t - 0.3) / 0.5);
  const cards: { p: number; tp: number; ic: React.ReactNode; a: string; b: React.ReactNode }[] = [
    { p: e0, tp: e, a: 'అంచనా మాత్రమే', b: 'సొరంగం “కావచ్చు”', ic: <g {...st}><path d="M20 150 V90 a80 80 0 0 1 160 0 V150" strokeDasharray="16 14" strokeDashoffset={-T * 10} /><path d="M82 82 a19 19 0 1 1 28 18 c-8 5 -10 9 -10 18 M100 138 v2" /></g> },
    { p: g, tp: 1, a: 'తవ్వి చూడలేదు', b: 'ఎవరూ నిర్ధారించలేదు', ic: <g {...st}><path d="M10 150 H190" /><g transform={`rotate(${6 * Math.sin(T * 1.6)} 100 140)`}><path d="M100 20 V92 M78 20 H122" /><path d="M74 92 H126 V118 Q126 142 100 152 Q74 142 74 118 Z" fill="rgba(179,38,30,0.18)" /></g></g> },
    { p: r, tp: 1, a: 'నివేదిక అందలేదు', b: <>ఆలయ యంత్రాంగం మాట<br />(వార్తల ప్రకారం)</>, ic: <g {...st}><path d="M20 96 V150 H180 V96" /><path d="M20 96 H66 L78 118 H122 L134 96 H180" /><path d="M68 20 H132 V80 H68 Z" strokeDasharray="12 12" strokeDashoffset={-T * 8} /></g> },
  ];
  return (
    <>
      <Ground t={T} tone="desk" lx={0.5} ly={0.25} />
      <Box x={110} y={128}><Rv p={t / 0.45}><Hd s={78} style={light}>ఆ కొత్త వార్తలో మనకు తెలిసింది</Hd></Rv></Box>
      <AbsoluteFill style={{ transform: `scale(${1 + 0.04 * (t / d)})`, transformOrigin: '50% 55%' }}>
        {[0, 1, 2].map((i) => <div key={`d${i}`} style={{ position: 'absolute', left: 100 + i * 584, top: 310, width: 552, height: 500, boxSizing: 'border-box', borderRadius: 14, border: `4px dashed rgba(231,178,74,${0.5 * clamp((t - 0.3 - i * 0.18) / 0.5)})`, textAlign: 'center', fontFamily: FONT.head, fontSize: 170, lineHeight: '490px', color: `rgba(231,178,74,${0.3 * clamp((t - 0.3 - i * 0.18) / 0.5)})` }}>?</div>)}
        {cards.map((c, i) => <Paper key={i} x={100 + i * 584} y={310} w={552} h={500} p={c.p} rot={(i - 1) * 1.1} from="B" pad={0}><div style={{ textAlign: 'center', paddingTop: 44 }}><svg width={230} height={190} viewBox="0 0 200 165">{c.ic}</svg><Rv p={c.tp} hold><Hd s={62} c={C.ink} style={{ marginTop: 22 }}>{c.a}</Hd><Ui s={i === 2 ? 40 : 44} c={C.inkSoft} w={700} style={{ marginTop: 20, padding: '0 20px', lineHeight: 1.35 }}>{c.b}</Ui></Rv></div></Paper>)}
      </AbsoluteFill>
      <Box x={110} y={860}><Tag k="unk" s={46} p={on('dig', 0.4, 0.5)} /></Box>
    </>
  );
};
const twoTunnels: Scene = ({ t, d, T, on }) => {
  const a = Math.max(on('a', 0.4), clamp(t / 0.4)), b = on('b', 0.45);
  const peb = React.useMemo(() => { const r = seeded(77); return Array.from({ length: 130 }, () => [r() * 784, 20 + r() * 190, 1.4 + r() ** 3 * 8, r()] as const); }, []);
  // a piece of a painting on top (its real sky and ground line), the earth under it drawn in section
  const pic = (id: string, z: number, ox: number, oy: number) => <div style={{ position: 'absolute', left: 0, top: 0, width: 784, height: 322, overflow: 'hidden' }}><div style={{ position: 'absolute', left: ox - 10 * (t / d), top: oy, width: 1920, height: 1080, transformOrigin: '0 0', transform: `scale(${z * (1 + 0.03 * (t / d))})` }}><Art id={id} vig={0} /></div></div>;
  const frame = (x: number, p: number, title: string, right: boolean) => (
    <Paper x={x} y={190} w={820} h={690} p={p} pad={18} from={right ? 'R' : 'L'}>
      <div style={{ position: 'relative', width: 784, height: 520, borderRadius: 8, overflow: 'hidden', background: '#2c1d13' }}>
        {right ? pic('01_temple_dawn', 0.43, -26, -14) : pic('15_town_sea', 0.62, -330, -170)}
        <svg width={784} height={520} viewBox="0 0 784 520" style={{ position: 'absolute', left: 0, top: 0 }}>
          <defs><linearGradient id={`s7g${right}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a5a3e" /><stop offset="0.35" stopColor="#573d2a" /><stop offset="1" stopColor="#24170e" /></linearGradient></defs>
          <g transform="translate(0 306)"><path d="M0 8 Q 90 -4 200 6 T 420 4 T 640 7 T 784 3 V214 H0 Z" fill={`url(#s7g${right})`} stroke="#2a1a0e" strokeWidth={4} />{peb.map((q, i) => <ellipse key={i} cx={q[0]} cy={q[1]} rx={q[2] * 1.5} ry={q[2]} fill={q[3] < 0.5 ? '#22160d' : '#94775a'} opacity={0.5} />)}</g>
          {[['#0c0603', 78, 0.9, undefined], [C.goldHi, 78, 0.12 + 0.05 * Math.sin(T * 2), undefined]].map(([c, w, o], i) => <path key={i} d={right ? 'M250 420 H540' : 'M70 440 C 240 446, 470 420, 716 392'} fill="none" stroke={c as string} strokeWidth={w as number} strokeLinecap="round" opacity={o as number} />)}
          <path d={right ? 'M250 381 H540 A39 39 0 0 1 540 459 H250 A39 39 0 0 1 250 381' : 'M72 401 C 240 407, 466 381, 712 353 A39 39 0 0 1 720 431 C 474 459, 240 485, 70 479 A39 39 0 0 1 72 401'} fill="none" stroke={C.goldHi} strokeWidth={4} strokeDasharray="16 13" strokeDashoffset={-T * 14} opacity={0.75} />
          <text x={392} y={right ? 447 : 458} textAnchor="middle" fontFamily={FONT.head} fontSize={78} fill={C.goldHi}>?</text>
        </svg>
      </div>
      <Hd s={64} c={right ? C.red : C.ink} style={{ textAlign: 'center', marginTop: 20 }}>{title}</Hd>
    </Paper>
  );
  return (
    <>
      <Ground t={T} tone="stone" lx={0.5} ly={0.3} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.04 * (t / d)})` }}>
        <div style={{ position: 'absolute', left: 1010, top: 190, width: 820, height: 690, boxSizing: 'border-box', borderRadius: 14, border: `4px dashed rgba(231,178,74,${0.6 * clamp(t / 0.4) * (1 - b)})`, textAlign: 'center', fontFamily: FONT.head, fontSize: 260, lineHeight: '680px', color: `rgba(231,178,74,${0.32 * clamp(t / 0.4) * (1 - b)})` }}>?</div>
        {frame(90, a, 'ఊరిలో సొరంగం', false)}{frame(1010, b, 'ఖజానా కింద సొరంగం', true)}
        {b > 0 && <div style={{ position: 'absolute', left: 960 - 85, top: 440, width: 170, height: 170, borderRadius: '50%', background: C.red, border: `8px solid ${C.paper}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${backOut(on('b', 0.5, 0.35))})`, boxShadow: shadow ? '0 14px 40px rgba(0,0,0,0.6)' : undefined }}><svg width={100} height={100} viewBox="0 0 100 100"><path d="M14 36 H86 M14 64 H86 M66 10 L34 90" stroke={C.paper} strokeWidth={13} strokeLinecap="round" fill="none" /></svg></div>}</AbsoluteFill>
    </>
  );
};

// ---------------------------------------------------------------- p65
const streakTex = (seed: number) => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d')!, r = seeded(seed);
  for (let i = 0; i < 34; i++) { const x = 40 + r() * 432, w = 8 + r() * 46, h = 260 + r() * 740, k = g.createLinearGradient(0, 0, 0, h), a = 0.12 + r() * 0.3; k.addColorStop(0, `rgba(14,18,18,${a})`); k.addColorStop(0.7, `rgba(16,22,20,${a * 0.8})`); k.addColorStop(1, 'rgba(16,22,20,0)'); g.fillStyle = k; g.filter = `blur(${3 + r() * 6}px)`; g.beginPath(); g.moveTo(x - w / 2, 0); for (let y = 0; y <= h; y += 40) g.lineTo(x - w / 2 + 7 * Math.sin(y * 0.02 + i), y); for (let y = h; y >= 0; y -= 40) g.lineTo(x + w / 2 + 7 * Math.sin(y * 0.017 + i * 2), y); g.fill(); }
  g.filter = 'none'; for (let i = 0; i < 26; i++) { const x = 40 + r() * 432, h = 200 + r() * 700; g.strokeStyle = `rgba(205,225,220,${0.05 + r() * 0.13})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10, h * 0.3, x - 12, h * 0.6, x + 4, h); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const dampTex = () => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!, r = seeded(12);
  for (let i = 0; i < 70; i++) { const a = r() * 6.28, q = r() * 120, x = 256 + Math.cos(a) * q, y = 256 + Math.sin(a) * q, R = 40 + r() * 80, k = g.createRadialGradient(x, y, 0, x, y, R); k.addColorStop(0, 'rgba(34,44,46,0.07)'); k.addColorStop(1, 'rgba(34,44,46,0)'); g.fillStyle = k; g.fillRect(0, 0, 512, 512); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
/** water: dark streaks down the walls, drops that fall from the beams, small splash rings */
const DROPS: { x: number; z: number; d: number; o: number }[] = [{ x: -0.55, z: -3.05, d: 1.5, o: 0 }, { x: 0.35, z: -3.45, d: 2.1, o: 0.7 }, { x: -1.35, z: -3.5, d: 1.8, o: 1.1 }, { x: 0.95, z: -2.95, d: 2.4, o: 0.3 }, { x: -0.9, z: -2.3, d: 2.0, o: 1.6 }];
const Water: React.FC<{ t: number }> = ({ t }) => {
  const A = React.useMemo(() => [streakTex(3), streakTex(9)], []), D = React.useMemo(dampTex, []);
  return (
    <>
      {([[-1.3, 0, 1.7], [0.45, 1, 1.5], [1.75, 0, 1.2]] as const).map(([x, k, w], i) => <mesh key={i} position={[x, 2.25, -4.438]}><planeGeometry args={[w, 3.4]} /><meshStandardMaterial map={A[k]} transparent roughness={0.12} metalness={0.1} depthWrite={false} /></mesh>)}
      <mesh position={[-2.488, 2.2, -3.0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.8, 3.4]} /><meshStandardMaterial map={A[1]} transparent roughness={0.12} metalness={0.1} depthWrite={false} /></mesh>
      {DROPS.map((q, i) => {
        const c = ((t + 5 + q.o) % q.d), hang = q.d - 1.35, y = c < hang ? 3.82 : 3.82 - 4.905 * (c - hang) ** 2, on = c >= hang && y > 0.01, sp = c - hang - 0.882;
        return (
          <group key={i}>
            <mesh position={[q.x, 0.004, q.z]} rotation={[-Math.PI / 2, 0, i]}><planeGeometry args={[1.0, 0.8]} /><meshStandardMaterial map={D} transparent roughness={0.08} metalness={0.2} depthWrite={false} /></mesh>
            {c < hang && <mesh position={[q.x, 3.82, q.z]} scale={[1, 1 + 0.6 * (c / hang), 1]}><sphereGeometry args={[0.014 * (0.3 + 0.7 * (c / hang)), 12, 10]} /><meshStandardMaterial color="#dff2ff" emissive="#8fb6c8" emissiveIntensity={0.6} roughness={0.05} /></mesh>}
            {on && <mesh position={[q.x, y + 0.07, q.z]}><capsuleGeometry args={[0.006, 0.03 + Math.min(0.13, (3.82 - y) * 0.05), 4, 8]} /><meshStandardMaterial color="#e6f6ff" emissive="#a9d4e6" emissiveIntensity={0.9} roughness={0.05} transparent opacity={0.6} /></mesh>}
            {sp > 0 && sp < 0.46 && [0, 0.1].map((o) => sp > o ? <mesh key={o} position={[q.x, 0.009, q.z]} rotation={[-Math.PI / 2, 0, 0]} scale={(sp - o) * 0.7 + 0.03}><ringGeometry args={[0.9, 1, 40]} /><meshBasicMaterial color="#cfe8f2" transparent opacity={0.55 * (1 - sp / 0.46)} depthWrite={false} /></mesh> : null)}
            {sp > 0 && sp < 0.24 && Array.from({ length: 7 }, (_, k) => { const a = k * 0.9 + i, r = sp * 0.75; return <mesh key={k} position={[q.x + Math.cos(a) * r, 0.01 + sp * 1.35 - 4.9 * sp * sp, q.z + Math.sin(a) * r]}><sphereGeometry args={[0.007, 8, 6]} /><meshBasicMaterial color="#d6eef8" /></mesh>; })}
          </group>
        );
      })}
    </>
  );
};
const leak: Scene = ({ t, on }) => {
  const cam = handheld(camPath([{ t: -1.5, pos: [1.75, 0.8, -0.75], look: [-0.5, 1.7, -3.9], fov: 62 }, { t: 5, pos: [0.9, 1.1, -0.95], look: [-0.5, 1.45, -3.8], fov: 60 }, { t: 12, pos: [0.2, 1.35, -1.2], look: [-0.45, 1.5, -3.9], fov: 58 }], t), t, 0.6);
  return (
    <>
      <Stage3D q={0.6} shadows {...TREASURY_STAGE} cam={cam} exposure={1.25}><Treasury t={t} lamp={1} stones={1} corridor={false} dust={0.5} /><Water t={t} /></Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(12,7,4,0.6) 0%, rgba(12,7,4,0.35) 30%, rgba(12,7,4,0) 52%)' }} />
      <Box x={90} y={640}><Rv p={Math.min(on('real', 0.5), 1 - on('forty', 0.3))}><Hd s={86} style={light}>నిజమైన ప్రమాదం</Hd></Rv></Box>
      <Box x={90} y={500}><Rv p={on('forty', 0.5)}><Hd s={150} c={C.goldHi} style={light}>40 ఏళ్లకు పైగా</Hd></Rv><Rv p={on('forty', 0.5, 1.6)}><Hd s={78} style={light}>లోపలికి కారిన నీరు</Hd></Rv></Box>
      <Box x={90} y={840}><Chip p={on('paper', 0.45)} s={46}>ఒక ఆంగ్ల పత్రిక మాట · 2025 జూలై 8</Chip></Box>
    </>
  );
};
const rust: Scene = ({ t, on }) => {
  const cam = handheld(camPath([{ t: -1.5, pos: [0.9, 1.9, -1.0], look: [-0.5, 3.5, -3.6], fov: 50 }, { t: 3, pos: [0.35, 2.55, -1.35], look: [-0.45, 3.75, -3.2], fov: 46 }, { t: 9, pos: [-0.35, 2.75, -1.5], look: [-0.75, 3.7, -3.4], fov: 46 }], t), t, 0.6);
  const risk = on('risk', 0.5, 0.15), old = on('risk', 0.25, -0.1);      // the old lines are gone before the new one starts
  return (
    <>
      <Stage3D q={0.6} shadows {...TREASURY_STAGE} cam={cam} exposure={1.7} envIntensity={0.75}><Treasury t={t} lamp={1} stones={1} corridor={false} dust={0.4} /><pointLight position={[-0.2, 2.3, -1.9]} color="#ffc98a" intensity={5.5} distance={5} decay={2} /><Water t={t + 0.6} /></Stage3D>
      <Box x={90} y={760 }><div style={{ opacity: 1 - old }}><Rv p={on('beam', 0.45)}><Ui s={50} c={C.goldHi} w={800} style={light}>పైకప్పును మోసే పాత ఇనుప దూలాలు</Ui></Rv><Rv p={on('rust', 0.45)}><Hd s={92} style={light}>తుప్పు పట్టాయి</Hd></Rv></div></Box>
      <Box x={0} y={690} w={1920} style={{ textAlign: 'center' }}><Rv p={risk}><Ui s={54} c={C.cream} w={700} style={light}>సంపదకు, కట్టడానికి అసలు ముప్పు</Ui></Rv><div style={{ transform: `scale(${0.7 + 0.3 * backOut(on('water', 0.45))})`, opacity: on('water', 0.2) }}><Hd s={170} c="#9fdcf2" style={light}>నీరు</Hd></div></Box>
    </>
  );
};

// ---------------------------------------------------------------- p66
const Dial: React.FC<{ x: number; y: number; s: number; p: number; arc: number; T: number }> = ({ x, y, s, p, arc, T }) => {
  const a1 = 30, a2 = 30 + 150 * arc, pt = (a: number, r: number) => `${100 + r * Math.sin((a * Math.PI) / 180)} ${100 - r * Math.cos((a * Math.PI) / 180)}`;
  return p <= 0 ? null : (
    <svg width={s} height={s} viewBox="0 0 200 200" style={{ position: 'absolute', left: x, top: y, transform: `scale(${backOut(clamp(p))})`, filter: 'drop-shadow(0 16px 34px rgba(0,0,0,0.6))' }}>
      <circle cx={100} cy={100} r={95} fill={C.paper} stroke={C.gold} strokeWidth={8} />
      {arc > 0 && <path d={`M100 100 L${pt(a1, 84)} A84 84 0 0 1 ${pt(a2, 84)} Z`} fill={C.gold} opacity={0.65} />}
      {Array.from({ length: 12 }, (_, i) => <text key={i} x={100 + 71 * Math.sin((i * Math.PI) / 6)} y={108 - 71 * Math.cos((i * Math.PI) / 6)} textAnchor="middle" fontFamily={FONT.ui} fontWeight={800} fontSize={22} fill={C.ink}>{i || 12}</text>)}
      <line x1={100} y1={100} x2={100 + 42 * Math.sin((a2 * Math.PI) / 180)} y2={100 - 42 * Math.cos((a2 * Math.PI) / 180)} stroke={C.red} strokeWidth={8} strokeLinecap="round" />
      <line x1={100} y1={100} x2={100 + 58 * Math.sin(arc * 31.4)} y2={100 - 58 * Math.cos(arc * 31.4)} stroke={C.ink} strokeWidth={5} strokeLinecap="round" /><circle cx={100} cy={100} r={7 + 0.4 * Math.sin(T * 6)} fill={C.red} />
    </svg>
  );
};
const begin: Scene = ({ t, d, T, on }) => (
  <>
    <Art id="12_repair" from={[0.42, 0.45, 1.04]} to={[0.52, 0.5, 1.2]} u={t / d} scrim="R" scrimK={0.72} />
    <Box x={1060} y={170} w={800}><Rv p={t / 0.5}><Ui s={56} c={C.goldHi} w={800} style={light}>2024 డిసెంబరు 17</Ui></Rv><Rv p={on('start', 0.5)}><Hd s={92} style={light}>మరమ్మతు మొదలు</Hd></Rv></Box>
    <Dial x={1060} y={450} s={340} p={on('clock', 0.5)} arc={smooth(on('pooja', 2.4))} T={T} />
    <Box x={1430} y={490} w={440}><Rv p={on('clock', 0.5, 0.3)}><Hd s={60} style={{ ...light, lineHeight: 1.35 }}>మధ్యాహ్నం<br />1 తర్వాతే</Hd></Rv><div style={{ height: 24 }} /><Rv p={on('pooja', 0.5)}><Ui s={46} c={C.goldHi} w={700} style={light}>పూజలకు అడ్డు రాని కొద్ది గంటలు</Ui></Rv></Box>
  </>
);
const dress: Scene = ({ t, d, on }) => (
  <>
    <Art id="12_repair" from={[0.3, 0.66, 1.42]} to={[0.24, 0.6, 1.3]} u={t / d} scrim="R" scrimK={0.5} />
    <Lower p={on('cloth', 0.5)} x={820} title="ఆలయ సేవకుల దుస్తుల్లోనే పని" sub="పనివాళ్ల వేషం · చిత్రం ఊహ మాత్రమే" s={60} />
  </>
);
const late: Scene = ({ t, d, T, on }) => {
  const x0 = 150, k = 1620 / 220, X = (day: number) => x0 + day * k; // day 0 = 1 Dec 2024
  const months: [string, number][] = [['డిసెం', 0], ['జన', 31], ['ఫిబ్ర', 62], ['మార్చి', 90], ['ఏప్రి', 121], ['మే', 151], ['జూన్', 182], ['జూలై', 212]];
  const s = X(16), pe = X(106), re = X(218), a = on('plan', 1.0), b = on('real', 2.0), w = (re - s) * smooth(b);
  return (
    <>
      <Ground t={T} tone="teak" lx={0.6} ly={0.3} />
      <AbsoluteFill style={{ transform: `scale(${1 + 0.035 * (t / d)})`, transformOrigin: '60% 60%' }}>
        <Svg>{months.map(([m, dy], i) => <g key={m} opacity={clamp(t * 3 - i * 0.12)}><line x1={X(dy)} y1={270} x2={X(dy)} y2={860} stroke="rgba(255,225,170,0.22)" strokeWidth={3} /><text x={X(dy) + 12} y={240} fontFamily={FONT.ui} fontWeight={700} fontSize={i === 7 ? 40 : 44} fill={C.goldHi}>{m}</text></g>)}
          <rect x={s} y={330} width={(pe - s) * smooth(a)} height={130} rx={12} fill={C.rec} />
          <rect x={s} y={590} width={w} height={150} rx={12} fill={C.red} />
          {w > X(149) - s && <g><rect x={X(149)} y={590} width={Math.min(s + w, X(210)) - X(149)} height={150} fill="#1b110a" opacity={0.55} />{Array.from({ length: 13 }, (_, i) => { const lx = X(149) + i * 34; return lx < s + w - 34 && lx < X(210) - 34 ? <line key={i} x1={lx} y1={738} x2={lx + 34} y2={592} stroke="rgba(255,246,226,0.25)" strokeWidth={5} /> : null; })}</g>}
          <line x1={pe} y1={320} x2={pe} y2={770} stroke={C.goldHi} strokeWidth={5} strokeDasharray="14 12" opacity={clamp(a * 3 - 2)} />
        </Svg>
        {/* each label lies inside its bar, so the growing bar uncovers it */}
        <Box x={s} y={330} w={(pe - s) * smooth(a)} h={130} style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}><Hd s={60} style={{ position: 'absolute', left: 34, top: 24 }}>అనుకున్నది: 3 నెలలు</Hd></Box>
        <Box x={s} y={590} w={w} h={150} style={{ overflow: 'hidden', whiteSpace: 'nowrap' }}><Hd s={64} style={{ position: 'absolute', left: 34, top: 32 }}>జరిగింది: దాదాపు 7 నెలలు</Hd></Box>
        <Box x={X(156)} y={640}><Rv p={on('real', 0.4, 1.7)}><Ui s={42} c={C.cream} w={700}>మధ్యలో విరామం</Ui></Rv></Box>
        <Box x={re - 520} y={770} w={520} style={{ textAlign: 'right' }}><Rv p={on('end', 0.4)}><Hd s={64} c={C.goldHi} style={light}>2025 జూలై 7</Hd></Rv></Box>
        <Box x={s} y={770}><Rv p={on('plan', 0.4)}><Hd s={56} style={light}>2024 డిసెంబరు 17</Hd></Rv></Box>
      </AbsoluteFill>
    </>
  );
};

// ---------------------------------------------------------------- p67
// The set ties walls, beams and floor to one number. Here each has its own spoken cue, so the inner room's beams and floor are laid by hand.
const BZ = Array.from({ length: 9 }, (_, i) => -4.12 + i * 0.4175), BY = 3.919;
const RoomBeams: React.FC<{ q: number }> = ({ q }) => {              // q = seconds since the word: rusted beams out to the right, steel ones in from the left
  const old: Copy[] = [], neu: Copy[] = [];
  BZ.forEach((z, i) => { const p = ss(0, 0.95, q - i * 0.27); if (p < 1) old.push({ p: [2.65 * p, BY, z], s: [Math.max(0.001, 1 - p), 1, 1] }); if (p > 0) neu.push({ p: [-2.65 * (1 - p), BY, z], s: [p, 1, 1] }); });
  const part = (o: Copy[], dy: number): Copy[] => o.map((c) => ({ ...c, p: [c.p[0], c.p[1] + dy, c.p[2]] }));
  return <>{([['rust', old], ['steel', neu]] as const).map(([m, o]) => o.length ? <React.Fragment key={m}>
    <Copies geometry={boxGeo(5.3, 0.014, 0.1, m, { r: 0.002 })} material={m === 'steel' ? mat('steel', { env: 2.4 }) : m} items={[...part(o, 0.073), ...part(o, -0.073)]} castShadow receiveShadow />
    <Copies geometry={boxGeo(5.3, 0.134, 0.012, m)} material={m === 'steel' ? mat('steel', { env: 2.4 }) : m} items={o} castShadow receiveShadow />
  </React.Fragment> : null)}</>;
};
const RoomFloor: React.FC<{ q: number }> = ({ q }) => {              // the old floor stays until granite slabs come down on it, back row first
  const it: Copy[] = [];
  for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const u = clamp((q - j * 0.27 - i * 0.045) / 0.42), e = easeOut(u); if (u > 0) it.push({ p: [-2.5 + (i + 0.5) * (5 / 6), 0.024 + 0.4 * (1 - e), -4.45 + (j + 0.5) * 0.8], r: [0, (1 - e) * 0.12 * (i % 2 ? 1 : -1), 0], s: ss(0, 0.35, u) }); }
  return <><Floor size={[4.98, 3.98]} mat="stoneFloor" position={[0, 0.0085, -2.45]} receiveShadow />{it.length > 0 && <Copies geometry={boxGeo(5 / 6 - 0.006, 0.028, 0.794, 'granite', { r: 0.004 })} material={mat('granite', { rough: 0.8 })} items={it} receiveShadow />}</>;
};
const fix: Scene = ({ t, on, bt }) => {
  const at = (k: string) => (bt.cues[k] ?? 0) - bt.s, g = at('gran'), st = at('stones'), bm = at('beams');
  const rep = 0.02 + 0.66 * clamp((t - st + 0.1) / (bm - st + 0.3)) + 0.32 * clamp((t - bm - 0.2) / 3);
  const cam = handheld(camPath([
    { t: -1.5, pos: [1.9, 1.7, -0.72], look: [-0.9, 1.6, -4], fov: 68 },
    { t: 3.2, pos: [1.4, 1.72, -0.7], look: [-0.7, 1.7, -4], fov: 66 },
    { t: bm - 0.3, pos: [0.9, 1.6, -0.68], look: [-0.5, 2.7, -3.6], fov: 66 },
    { t: g - 1.1, pos: [0.55, 1.65, -0.68], look: [-0.4, 2.7, -3.6], fov: 66 },
    { t: g + 0.6, pos: [0.3, 1.9, -0.66], look: [-0.25, 0.55, -3.0], fov: 66 },
    { t: 14, pos: [0.2, 1.95, -0.66], look: [-0.2, 0.6, -3.0], fov: 66 },
  ], t), t, 0.5);
  const item = (p: number, q: number, n: React.ReactNode, c: string, w: number) => <div style={{ width: w, opacity: clamp(p * 2), transform: `translateY(${(1 - easeOut(clamp(p))) * 30}px)`, borderLeft: `7px solid ${C.gold}`, paddingLeft: 22, visibility: p <= 0 ? 'hidden' : undefined }}><div style={{ height: 128 }}>{q >= 0 ? n : null}</div><Ui s={42} c={C.cream} w={700} style={{ ...light, lineHeight: 1.3 }}>{c}</Ui></div>;
  return (
    <>
      <Stage3D q={0.6} shadows {...TREASURY_STAGE} cam={cam} exposure={1.45} envIntensity={0.75}><Treasury t={t} lamp={1} stones={1} repair={rep} beams={false} corridor={false} diya={false} /><RoomBeams q={t - bm} /><RoomFloor q={t - g - 0.1} /></Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(12,7,4,0) 52%, rgba(12,7,4,0.88) 88%)' }} />
      <Box x={80} y={126}><Tag k="rec" s={40} p={on('days', 0.4, 0.4)} /></Box>
      <Box x={80} y={730}><div style={{ display: 'flex', gap: 26 }}>
        {item(on('days', 0.45), 1, <Counter to={95} p={on('days', 0.9)} s={116} />, 'పని దినాలు', 330)}
        {item(on('stones', 0.45), 1, <Counter to={520} p={on('stones', 1.2)} s={116} />, 'రాళ్లు మార్చారు', 400)}
        {item(on('beams', 0.45), 1, <Counter to={15} p={on('beams', 0.9)} s={116} />, 'స్టెయిన్లెస్ స్టీల్ దూలాలు', 530)}
        {item(on('gran', 0.45), 1, <Hd s={74} c={C.goldHi} style={{ ...light, paddingTop: 22 }}>గ్రానైట్</Hd>, 'కొత్త నేల', 330)}
      </div></Box>
    </>
  );
};

// ---------------------------------------------------------------- p68
const back: Scene = ({ t, on }) => {
  const cam = handheld(camPath([{ t: -1.5, pos: [-0.15, 1.5, 2.1], look: [0, 1.05, -3.4], fov: 46 }, { t: 7.5, pos: [0.05, 1.4, -0.35], look: [-0.1, 0.95, -4], fov: 58 }], t), t, 0.6);
  return (
    <>
      <Stage3D q={0.6} shadows {...TREASURY_STAGE} cam={cam} exposure={1.45} envIntensity={0.7}>
        {/* the inner lamp gives its light but is not drawn: alone on the new floor it looked like a stray bowl. The rest is what lamp={1} gives. */}
        <Treasury t={t} lamp={0} outerLamp={0.7} diya={false} shadowFrom="none" dust={1 / 0.15} gate={1} repair={1} corridor={false} />
        <LampLight pos={[TREASURY.lampSpot[0], 0.62, TREASURY.lampSpot[2]]} t={t} intensity={1.35} color="#ffca96" flame={false} castShadow distance={9} />
        {TREASURY.newInner.map((s, i) => <SteelCupboard key={i} position={s.pos} rotation={[0, (s.rot * Math.PI) / 180, 0]} seed={i + 1} open={i === 1 ? 1 - ss(1.6, 4.4, t) : i === 2 ? 1 - ss(2.6, 5.4, t) : 0} />)}
        <Block size={[1.3, 0.42, 0.46]} mat="teak" r={0.008} position={[1.2, 0.216, -3.35]} castShadow receiveShadow />
        {[0, 1, 2].map((i) => <ClothBundle key={i} position={[0.8 + i * 0.4, 0.43, -3.35]} rotation={[0, i, 0]} />)}
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(12,7,4,0.9) 0%, rgba(12,7,4,0.76) 28%, rgba(12,7,4,0.5) 42%, rgba(12,7,4,0) 64%)' }} />
      <Box x={90} y={126}><Tag k="rec" s={40} p={on('jew', 0.4)} /></Box>
      <Box x={90} y={590}><Rv p={on('date', 0.5)}><Ui s={56} c={C.goldHi} w={800} style={light}>2025 సెప్టెంబరు 23</Ui></Rv><Rv p={on('jew', 0.5)}><Hd s={96} style={{ ...light, lineHeight: 1.35 }}>నగలు తిరిగి<br />రత్న భాండాగారంలోకి</Hd></Rv></Box>
    </>
  );
};
const treasuryKeys: Scene = ({ t, d, on }) => (
  <>
    <Art id="04_record_room" from={[0.62, 0.55, 1.08]} to={[0.72, 0.64, 1.3]} u={t / d} dim={0.12} scrim="L" scrimK={0.7} />
    <Paper x={70} y={260} w={960} h={480} p={t / 0.55} from="L" pad="44px 54px">
      <Ui s={46} c={C.red} w={800}>లోపలి గది తాళం చెవులు</Ui>
      <div style={{ display: 'flex', alignItems: 'center', gap: 34, margin: '30px 0 20px' }}><Icon k="key" s={130} c={C.gold} /><div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: 90, color: C.red, opacity: on('rule', 0.4) }}>→</div><div style={{ position: 'relative', width: 560, height: 150 }}><div style={{ position: 'absolute', inset: 0, border: `4px dashed ${C.gold}`, borderRadius: 12, boxSizing: 'border-box', textAlign: 'center', fontFamily: FONT.head, fontSize: 90, lineHeight: '142px', color: C.gold, opacity: clamp((t - 0.6) / 0.4) * (1 - on('tr', 0.3)) }}>?</div><Rv p={on('tr', 0.45)}><Ui s={96} c={C.ink} w={800} style={{ lineHeight: 1.55, whiteSpace: 'nowrap' }}>జిల్లా ట్రెజరీ</Ui></Rv></div></div>
      <Chk p={on('rule', 0.5)} ok s={60}>నిబంధన చెప్పిన చోటే</Chk>
    </Paper>
    <Box x={740} y={240}><Tag k="rec" s={40} p={on('tr', 0.4, 0.3)} /></Box>
  </>
);
const gateTwo: Scene = ({ t, on }) => {
  const L = TREASURY.gateLocks;
  const cam = handheld(camPath([{ t: -1.5, pos: [0.95, 1.45, 1.05], look: [0.44, 1.4, 0.36], fov: 40 }, { t: 1.6, pos: [0.55, 1.35, 1.35], look: [0.32, 1.24, 0.35], fov: 42 }, { t: 7, pos: [-0.1, 1.3, 1.85], look: [0.12, 1.18, 0.34], fov: 44 }], t), t, 0.4);
  const sw = (o: number) => 9 * Math.exp(-Math.max(0, t - o) * 1.3) * Math.cos((t - o) * 6.4);
  return (
    <>
      <Stage3D q={0.75} shadows {...TREASURY_STAGE} cam={cam} exposure={1.4} envIntensity={0.8}>
        <Treasury t={t} lamp={0.8} outerLamp={1} shadowFrom="outer" repair={1} corridor={false} />
        <Padlock position={L[0]} metal="brass" seal sway={sw(-0.4)} /><Padlock position={L[1]} metal="brass" seal sway={sw(0.1)} />
        <pointLight position={[-0.6, 1.9, 1.9]} color="#ffd9a4" intensity={2.4} distance={5} decay={2} />
      </Stage3D>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(12,7,4,0.82) 0%, rgba(12,7,4,0.55) 34%, rgba(12,7,4,0) 56%)' }} />
      <Box x={100} y={250}><Rv p={t / 0.45}><Ui s={54} c={C.cream} w={700} style={light}>లోపలి గేటుకు ఇప్పుడు</Ui></Rv>{on('two') > 0 && <div style={{ transform: `scale(${backOut(on('two', 0.4))})`, transformOrigin: '0 60%' }}><Hd s={190} c={C.goldHi} style={{ ...light, lineHeight: 1.25 }}>2 తాళాలు</Hd></div>}</Box>
      <Box x={100} y={640}><Rv p={on('same', 0.45)}><div style={{ display: 'flex', alignItems: 'center', gap: 24 }}><svg width={92} height={92} viewBox="0 0 76 76"><circle cx={38} cy={38} r={36} fill={C.rec} /><path d="M20 40 L33 53 L57 25" fill="none" stroke={C.paper} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" {...useDraw(on('same', 0.6, 0.2))} /></svg><Hd s={64} style={light}>నిబంధన చెప్పిన సంఖ్య: 2</Hd></div></Rv></Box>
    </>
  );
};

export const SCENES: Record<string, Scene> = { eye, minister, laser, radarTeam, ngri, how, bat, wet, depthQ, report45, received, statement, words, whose, seaNews, seaPath, townNot, estimate, twoTunnels, leak, rust, begin, dress, late, fix, back, treasuryKeys, gateTwo };

const NIE19 = 'ఆధారం: New Indian Express · 2024 సెప్టెంబరు 19', HANS = 'ఆధారం: The Hans India · 2024 సెప్టెంబరు 25', EPA = 'ఆధారం: US EPA, Ground Penetrating Radar';
const PTI23 = 'ఆధారం: PTI (Deccan Herald) · 2024 నవంబరు 24', PTI29 = 'ఆధారం: పురావస్తు శాఖ ప్రకటన, PTI (OrissaPOST) · 2025 జూలై 29', ORG = 'ఆధారం: Organiser · 2026 మార్చి 26';
export const META: Record<string, SceneMeta> = {
  eye: { label: 'ఉదాహరణ చిత్రం' }, minister: { src: 'ఆధారం: OdishaTV · 2024 సెప్టెంబరు 2', label: 'ఉదాహరణ చిత్రం' },
  laser: { recon: true, src: NIE19 }, radarTeam: { src: HANS, label: 'ఊహాచిత్రం' }, ngri: { src: HANS },
  how: { src: EPA, label: 'ఉదాహరణ చిత్రం' }, bat: { src: EPA }, wet: { src: EPA, label: 'ఉదాహరణ చిత్రం' },
  depthQ: { label: 'ఉదాహరణ చిత్రం' }, report45: { src: PTI23 }, received: { src: PTI23, label: 'ఉదాహరణ చిత్రం' }, statement: { src: PTI29, label: 'ఉదాహరణ చిత్రం' }, words: { src: PTI29 },
  whose: { src: 'ఆధారం: OdishaTV · 2024 నవంబరు 1' },
  seaNews: { src: ORG, label: 'ఊహాచిత్రం' }, seaPath: { src: ORG, label: 'ఊహాచిత్రం' }, townNot: { src: ORG, label: 'ఊహాచిత్రం' }, estimate: { src: ORG }, twoTunnels: {},
  leak: { recon: true, src: 'ఆధారం: New Indian Express · 2025 జూలై 8' }, rust: { recon: true, src: 'ఆధారం: New Indian Express · 2025 జూలై 8' },
  begin: { recon: true, src: 'ఆధారం: PTI (OrissaPOST) · 2024 డిసెంబరు 17' }, dress: { recon: true, src: 'ఆధారం: The Hans India · 2024 డిసెంబరు 18' },
  late: { src: 'ఆధారం: PTI (OrissaPOST) · 2025 జూలై 7, 29' },
  fix: { recon: true, src: 'ఆధారం: PTI (OrissaPOST) · 2025 జూలై 7 | New Indian Express · 2025 జూలై 8' },
  back: { recon: true, src: 'ఆధారం: PTI (OrissaPOST) · 2025 సెప్టెంబరు 23' }, treasuryKeys: { src: 'ఆధారం: New Indian Express · 2025 సెప్టెంబరు 24', label: 'ఊహాచిత్రం' },
  gateTwo: { recon: true, src: 'ఆధారం: New Indian Express · 2025 సెప్టెంబరు 24' },
};
