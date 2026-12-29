import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import React from 'react';
import { Img } from 'remotion';
import * as THREE from 'three';
import type { Scene, SceneMeta } from '../shell';
import { since } from '../shell';
import { Bd, Box, C, Chip, CLOTH, Counter, FONT, Ground, H, Hd, Icon, Mark, Paper, PlainCoin, Rv, Tag, Ui, Volume, W, backOut, clamp, easeOut, lerp, seeded, shadow, smooth } from '../kit';
import { Dust, Floor, LampLight, Stage3D, camPath, clamp01, flicker, handheld, mat, mix, ss } from '../three/base';
import { Balance, COINS, CoinPile, CoinPour, GoldCoin, Marigold, Necklace, TRAY_Y, VelvetTray } from '../three/props';

// Segment 05, paragraphs 36..40: the name వడ్డికాసులవాడు, the nishka and the Rama tanka, what 14 lakh coins would weigh, the coins of the hundi.
const GOLD_LINE = 'rgba(231,178,74,0.7)';
const KEY = '#fff1da';   // the hard little light of this chapter
const BLACK = '#040302';

// ── small 2D parts ───────────────────────────────────────────────────────────────────────────────────────────────────
/** Two or more texts in one place: the one whose turn it is, the others gone. */
const Swap: React.FC<{ p: number; out?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ p, out = 0, children, style }) => {
  const o = Math.min(clamp(p * 1.7), 1 - clamp(out * 1.6));
  return o <= 0 ? null : <div style={{ position: 'absolute', left: 0, top: 0, opacity: o, transform: `translateY(${(1 - easeOut(p)) * 34 - easeOut(out) * 26}px)`, ...style }}>{children}</div>;
};
/** Petals that drift down slowly. */
const Petals: React.FC<{ t: number; n?: number; x0?: number; x1?: number; o?: number; seed?: number }> = ({ t, n = 14, x0 = 0, x1 = W, o = 1, seed = 5 }) => {
  const r = seeded(seed);
  return <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, opacity: o }}>
    {Array.from({ length: n }, (_, i) => { const a = r(), b = r(), v = 46 + r() * 50, s = 9 + r() * 9, ph = r() * 6.28, y = ((b * 1240 + t * v) % 1240) - 80, x = x0 + a * (x1 - x0) + 34 * Math.sin(t * 0.8 + ph);
      return <path key={i} d={`M0 ${-s} C ${s * 0.9} ${-s * 0.6}, ${s * 0.8} ${s * 0.6}, 0 ${s} C ${-s * 0.8} ${s * 0.6}, ${-s * 0.9} ${-s * 0.6}, 0 ${-s} Z`} transform={`translate(${x} ${y}) rotate(${(t * 40 + ph * 57) % 360}) scale(${Math.cos(t * 1.1 + ph)} 1)`} fill={['#F0A21C', '#E2701C', '#F6C84A'][i % 3]} opacity={0.85} />; })}
  </svg>;
};

// ── small 3D parts (this chapter's macro shots are built ten times life size, so that lamps and dust behave) ────────────
/** A black polished table: whatever stands on it is seen again, faintly, below it. */
const BlackTable: React.FC<{ o?: number }> = ({ o = 0.86 }) => {
  const m = React.useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#050403', roughness: 0.6, metalness: 0, specularIntensity: 0.16, transparent: true, opacity: o, envMapIntensity: 0.1 }), [o]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} material={m} receiveShadow><planeGeometry args={[14, 14]} /></mesh>;
};
type Emblem = 'bow' | 'mace';
/** Rama's bow with its arrow, on a 1024 x 1024 field, in the colour that is set. */
const bowArt = (g: CanvasRenderingContext2D) => {
  g.lineWidth = 34; g.beginPath(); g.moveTo(440, 190); g.bezierCurveTo(520, 250, 640, 330, 650, 512); g.bezierCurveTo(640, 694, 520, 774, 440, 834); g.stroke();
  g.lineWidth = 8; g.beginPath(); g.moveTo(440, 190); g.lineTo(440, 834); g.stroke();
  g.lineWidth = 17; g.beginPath(); g.moveTo(270, 512); g.lineTo(770, 512); g.stroke(); g.beginPath(); g.moveTo(832, 512); g.lineTo(752, 470); g.lineTo(752, 554); g.fill();
  for (const x of [290, 320, 350]) { g.lineWidth = 11; g.beginPath(); g.moveTo(x, 512); g.lineTo(x - 34, 478); g.moveTo(x, 512); g.lineTo(x - 34, 546); g.stroke(); }
};
/** The same coin as a flat picture for the drawn scene: its relief is lit once, in code, from the upper left. */
let tankaUrl = '';
const tankaPicture = () => {
  if (tankaUrl) return tankaUrl;
  const N = 640, k = N / 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!; g.scale(k, k);
  const edge = (a: number) => 498 + 6 * Math.sin(a * 2 + 1) + 4 * Math.sin(a * 5) + 3 * Math.sin(a * 9 + 2);
  const ring = (q: number) => { g.beginPath(); for (let i = 0; i <= 180; i++) { const a = (i / 180) * 6.2832; g.lineTo(512 + Math.cos(a) * edge(a) * q, 512 + Math.sin(a) * edge(a) * q); } g.closePath(); };
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.filter = 'blur(3px)'; g.fillStyle = '#c8c8c8'; ring(1); g.fill(); g.fillStyle = '#6a6a6a'; ring(0.92); g.fill();
  g.fillStyle = g.strokeStyle = '#d2d2d2'; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.2832; g.beginPath(); g.arc(512 + Math.cos(a) * 424, 512 + Math.sin(a) * 424, 13, 0, 7); g.fill(); }
  g.lineWidth = 11; g.beginPath(); g.arc(512, 512, 384, 0, 7); g.stroke(); g.save(); g.translate(512, 512); g.scale(0.92, 0.92); g.translate(-512, -512); bowArt(g); g.restore();
  const r = seeded(21); g.filter = 'blur(9px)'; for (let i = 0; i < 150; i++) { g.globalAlpha = 0.04 + r() * 0.07; g.fillStyle = r() < 0.5 ? '#000' : '#fff'; const a = r() * 6.2832, q = Math.sqrt(r()) * 440; g.beginPath(); g.arc(512 + Math.cos(a) * q, 512 + Math.sin(a) * q, 6 + r() * 36, 0, 7); g.fill(); } g.globalAlpha = 1; g.filter = 'none';
  const im = g.getImageData(0, 0, N, N), d = im.data, h = new Float32Array(N * N); for (let i = 0; i < N * N; i++) h[i] = d[i * 4] / 255;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = (h[y * N + Math.min(N - 1, x + 1)] - h[y * N + Math.max(0, x - 1)]) * 9, dy = (h[Math.min(N - 1, y + 1) * N + x] - h[Math.max(0, y - 1) * N + x]) * 9, n = 1 / Math.hypot(dx, dy, 1);
    const u = (x / N) * 2 - 1, v = (y / N) * 2 - 1, L = (0.5 * dx + 0.6 * dy + 0.62) * n - 0.16 * (u + v), sp = Math.pow(clamp(L * 1.02), 9), e = clamp(0.22 + 0.72 * L + 0.2 * (h[i] - 0.42)), q = Math.hypot(u, v) * 512, a = Math.atan2(v, u);
    d[i * 4] = Math.min(255, lerp(92, 250, e) + 60 * sp); d[i * 4 + 1] = Math.min(255, lerp(48, 194, e) + 62 * sp); d[i * 4 + 2] = Math.min(255, lerp(8, 82, e) + 90 * sp); d[i * 4 + 3] = 255 * clamp((edge(a) - q) / 2);
  }
  g.putImageData(im, 0, 0); tankaUrl = c.toDataURL(); return tankaUrl;
};
const BowCoin: React.FC<{ d: number }> = ({ d }) => { const u = React.useMemo(tankaPicture, []); return <Img src={u} style={{ display: 'block', width: d, height: d, filter: `drop-shadow(0 ${d * 0.04}px ${d * 0.05}px rgba(0,0,0,0.6))` }} />; };
/** A worn gold face with a simple emblem (an object, never a figure): Rama's bow, Hanuman's mace. */
const faceMat = (k: Emblem) => {
  const N = 1024, mk = (draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!; draw(g); const c2 = document.createElement('canvas'); c2.width = c2.height = 512; const g2 = c2.getContext('2d')!; g2.filter = 'blur(1.8px)'; g2.drawImage(c, 0, 0, 512, 512); const t = new THREE.CanvasTexture(c2); t.anisotropy = 8; return t; };
  const art = (g: CanvasRenderingContext2D, bg: string, fg: string) => {
    g.fillStyle = bg; g.fillRect(0, 0, N, N); g.fillStyle = g.strokeStyle = fg; g.lineCap = 'round'; g.lineJoin = 'round';
    const c = N / 2; for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.2832; g.beginPath(); g.arc(c + Math.cos(a) * 462, c + Math.sin(a) * 462, 13, 0, 7); g.fill(); }
    g.lineWidth = 11; g.beginPath(); g.arc(c, c, 418, 0, 7); g.stroke();
    if (k === 'bow') {
      bowArt(g);
    } else {
      g.save(); g.translate(c, c); g.rotate(0.5); g.fillRect(-19, -60, 38, 380); g.beginPath(); g.arc(0, 330, 34, 0, 7); g.fill(); g.fillRect(-44, 40, 88, 20); g.fillRect(-52, -66, 104, 26);
      g.beginPath(); g.ellipse(0, -190, 142, 134, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-36, -314); g.lineTo(0, -392); g.lineTo(36, -314); g.fill();
      g.strokeStyle = bg; g.lineWidth = 12; for (const q of [-0.62, 0, 0.62]) { g.beginPath(); g.ellipse(0, -190, Math.max(4, Math.abs(q) * 142), 132, 0, q < 0 ? 1.57 : -1.57, q < 0 ? 4.71 : 1.57); g.stroke(); } g.restore();
    }
    const r = seeded(k === 'bow' ? 11 : 12); for (let i = 0; i < 260; i++) { g.globalAlpha = 0.02 + r() * 0.05; g.fillStyle = r() < 0.5 ? bg : fg; g.beginPath(); g.arc(r() * N, r() * N, 4 + r() * 46, 0, 7); g.fill(); } g.globalAlpha = 1;
  };
  const bump = mk((g) => art(g, '#555', '#f2f2f2')), map = mk((g) => art(g, '#c98a34', '#ffd584'));
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 7, metalness: 1, roughness: 0.36, envMapIntensity: 1.5 });
};
/** The gold tanka standing on its edge, bow on one side, mace on the other. Life size. */
const TwoFaced: React.FC<{ spin: number }> = ({ spin }) => {
  const { r, h } = COINS.tanka, [a, b] = React.useMemo(() => [faceMat('bow'), faceMat('mace')], []), [ga, gb] = React.useMemo(() => [-1, 1].map((k) => { // k -1: the hollow side of the flan, 1: the domed side
    const g = new THREE.RingGeometry(1e-5, r * 0.875, 72, 16), p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const q = Math.hypot(p.getX(i), p.getY(i)) / r, cup = q < 0.5 ? mix(1, 0.7, q * 2) : 0.7 * (1 - clamp01((q - 0.5) / 0.36)); p.setZ(i, h * 0.39 + k * 0.0007 * cup); }
    g.computeVertexNormals(); return g; }), [r, h]);
  return <group><GoldCoin kind="tanka" tilt={90} spin={spin} /><group position={[0, r, 0]} rotation={[0, (spin * Math.PI) / 180, 0]}>
    <mesh geometry={ga} material={a} /><mesh geometry={gb} rotation={[0, Math.PI, 0]} material={b} /></group></group>;
};

// ── p36 the name ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** Swaps the coin's creased geometry for one with smooth normals, so the rim does not show facets this close to the lens. */
const smoothed = new Map<string, THREE.BufferGeometry>();
const smoothCoin = (g: THREE.Group | null) => g?.traverse((o) => {
  const m = o as THREE.Mesh; if (!m.isMesh || m.geometry.userData.smooth) return;
  let s = smoothed.get(m.geometry.uuid);
  if (!s) { const c = m.geometry.clone(); c.deleteAttribute('normal'); s = mergeVertices(c, 1e-6); s.computeVertexNormals(); s.userData.smooth = true; smoothed.set(m.geometry.uuid, s); }
  m.geometry = s;
});
const nameCoin: Scene = (sp) => {
  const { t, d, on } = sp, R = COINS.varaha.r * 10, u = t / d, spin = -30 + 40 * t;
  const cam = handheld({ pos: [mix(-0.2, 0.1, u), mix(0.075, 0.1, u), mix(0.47, 0.39, u)], look: [mix(-0.092, -0.085, u), 0.056, 0], fov: 26, near: 0.02 }, t, 0.12);
  return <>
    <Stage3D cam={cam} q={0.65} shadows exposure={1.35} bg={BLACK} fog={[BLACK, 0.55, 1.5]} envRot={20 + t * 12} envIntensity={1.1}>
      <LampLight pos={[0.3, 0.42, 0.42]} t={t} castShadow intensity={0.5} flame={false} color={KEY} flicker={0.04} />
      <pointLight position={[0.06, 0.2, -0.34]} color="#ffc877" intensity={0.3} distance={2} />
      <group scale={10} ref={smoothCoin}><GoldCoin kind="varaha" tilt={90} spin={spin} /><GoldCoin kind="varaha" tilt={90} spin={spin} position={[0, -COINS.varaha.r * 2, 0]} /></group>
      <BlackTable />
      <Dust t={t} light={[0.2, 0.2, 0.2]} centre={[-0.05, R, 0]} size={[0.6, 0.24, 0.3]} count={70} mote={0.0026} reach={0.4} />
    </Stage3D>
    <Box x={104} y={300} w={1000}><Rv p={clamp((t - 0.2) / 0.7)}><Hd s={134} c={C.goldHi} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>వడ్డికాసులవాడు</Hd></Rv>
      <div style={{ position: 'relative', marginTop: 24 }}>
        <Swap p={on('ask', 0.5)} out={on('age', 0.4)}><Bd s={58} c={C.cream} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>కుబేరుడి అప్పు వల్లే వచ్చిందా?</Bd></Swap>
        <Swap p={on('age', 0.5, 0.15)}><Hd s={82} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>15వ శతాబ్దం</Hd></Swap>
        <Swap p={on('anna', 0.5)} style={{ top: 122 }}><Bd s={58} c={C.cream} style={{ textShadow: shadow, whiteSpace: 'nowrap', marginBottom: 26 }}>అన్నమయ్య సంకీర్తన</Bd><Tag k="rec" s={40} p={on('anna', 0.4, 0.35)} /></Swap>
      </div>
    </Box>
  </>;
};

/** A tambura lying across the lower part of the frame; its four strings tremble. */
const Tambura: React.FC<{ t: number; amp: number }> = ({ t, amp }) => {
  const x0 = 330, x1 = 1790, str = (i: number) => { const y = 806 + i * 15, pts: string[] = []; const a = amp * (0.55 + 0.45 * Math.sin(t * 0.9 + i * 1.6)) * 7;
    for (let k = 0; k <= 60; k++) { const q = k / 60; pts.push(`${lerp(x0, x1, q).toFixed(1)} ${(y - 4 * q * i + Math.sin(q * Math.PI) * Math.sin(q * (5 + i) * Math.PI - t * 11) * a).toFixed(2)}`); } return `M${pts.join(' L')}`; };
  return <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
    <defs>
      <radialGradient id="s5gourd" cx="0.36" cy="0.26" r="0.85"><stop offset="0" stopColor="#d58a45" /><stop offset="0.45" stopColor="#8a4519" /><stop offset="1" stopColor="#2f1206" /></radialGradient>
      <linearGradient id="s5neck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b06a30" /><stop offset="0.4" stopColor="#7b3d17" /><stop offset="1" stopColor="#331407" /></linearGradient>
    </defs>
    <g transform="translate(140 130) scale(0.85)"><ellipse cx={350} cy={1012} rx={300} ry={22} fill="rgba(0,0,0,0.4)" />
    <path d="M480 782 L1810 792 Q1846 796 1846 826 Q1846 858 1810 862 L480 884 Z" fill="url(#s5neck)" stroke="#2a0f05" strokeWidth={3} />
    <circle cx={330} cy={830} r={190} fill="url(#s5gourd)" stroke="#2a0f05" strokeWidth={3} />
    <circle cx={330} cy={830} r={150} fill="none" stroke="#e7b24a" strokeOpacity={0.6} strokeWidth={3} /><circle cx={330} cy={830} r={136} fill="none" stroke="#e7b24a" strokeOpacity={0.35} strokeWidth={8} strokeDasharray="3 15" strokeLinecap="round" />
    {[560, 600, 1640].map((x) => <rect key={x} x={x} y={784} width={9} height={94} fill="#e7b24a" opacity={0.75} />)}
    <rect x={318} y={796} width={15} height={68} rx={5} fill="#efe0bf" stroke="#4b2a10" strokeWidth={2} />
    {[0, 1].map((i) => <g key={i}><rect x={1700 + i * 62} y={742} width={15} height={56} rx={6} fill="#5a2a10" stroke="#2a0f05" strokeWidth={2} /><circle cx={1707 + i * 62} cy={738} r={16} fill="#8a4519" stroke="#e7b24a" strokeWidth={3} /></g>)}
    {[0, 1, 2, 3].map((i) => <path key={i} d={str(i)} fill="none" stroke={i === 3 ? '#ffb765' : '#ffeab8'} strokeWidth={2.8} opacity={0.95} />)}</g>
  </svg>;
};
const song: Scene = (sp) => {
  const { t, T, on } = sp, up = smooth(on('line', 0.7, -0.35)), s = since(sp, 'line'), out = smooth(on('nokub', 0.7));
  const wave = (x0: number) => ({ backgroundImage: `linear-gradient(100deg, ${C.goldHi} 0%, ${C.goldHi} 40%, #fffbe8 50%, ${C.goldHi} 60%, ${C.goldHi} 100%)`, backgroundSize: '260% 100%', backgroundPosition: `${120 - ((x0 * 46) % 140)}% 0`, WebkitBackgroundClip: 'text' as const, color: 'transparent' });
  const words = ['వడ్డికాసుల', 'వాడె'];
  return <>
    <Ground t={T} tone="maroon" lx={0.5} ly={0.35} dust={50} />
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>{[0, 1, 2, 3, 4].map((i) => { const q = ((t * 0.22 + i / 5) % 1); return <ellipse key={i} cx={420} cy={835} rx={180 + q * 1500} ry={190 + q * 900} fill="none" stroke="#ffcf7a" strokeWidth={3} opacity={0.2 * (1 - q) * clamp(q * 8)} />; })}</svg>
    <Tambura t={T} amp={0.6 + 0.7 * on('line', 0.4)} />
    <Box x={0} y={lerp(300, 150, up)} w={W} style={{ textAlign: 'center' }}>
      <Rv p={clamp((t - 0.1) / 0.6)}><Ui s={44} c={C.maroonHi} w={700}>అన్నమయ్య సంకీర్తన</Ui></Rv>
      <Rv p={clamp((t - 0.25) / 0.6)}><Hd s={lerp(150, 70, up)} style={{ textShadow: shadow, marginTop: -4 }}>వేడుకొందామా</Hd></Rv>
    </Box>
    {s > -0.1 && <Box x={0} y={lerp(350, 316, out)} w={W} style={{ display: 'flex', justifyContent: 'center', gap: 48, transform: `scale(${lerp(1, 0.84, out)})`, transformOrigin: '50% 0', filter: 'drop-shadow(0 6px 18px rgba(0,0,0,0.7))' }}>
      {words.map((w, i) => { const q = clamp((s - i * 0.75) / 0.5); return <div key={w} style={{ fontFamily: FONT.head, fontSize: 176, lineHeight: 1.45, padding: '0 8px 50px', whiteSpace: 'nowrap', opacity: clamp(q * 1.6), transform: `translateY(${(1 - easeOut(q)) * 30 + 5 * Math.sin(T * 1.6 - i * 1.1)}px)`, ...wave(t) }}>{w}</div>; })}
    </Box>}
    <Box x={0} y={556} w={W} style={{ display: 'flex', justifyContent: 'center', gap: 44 }}>
      <Chip hold p={on('nokub', 0.5)} s={54} style={{ padding: '18px 40px 8px' }}>కుబేరుడి మాట లేదు</Chip><Chip hold p={on('noloan', 0.5)} s={54} style={{ padding: '18px 40px 8px' }}>అప్పు మాట లేదు</Chip></Box>
    <Box r={56} y={180}><Tag k="rec" s={38} p={on('line', 0.4, 1.4)} /></Box>
  </>;
};

const readWhere: Scene = ({ t, T, on }) => {
  const web = on('web', 0.5), pr = smooth(on('print', 0.7)), r = seeded(3), lines = Array.from({ length: 20 }, () => 0.45 + r() * 0.5), sc = 26 * t;
  return <>
    <Ground t={T} tone="night" lx={0.3} ly={0.45} />
    <div style={{ position: 'absolute', left: 130, top: 170, width: 960, height: 540, borderRadius: 18, overflow: 'hidden', background: '#fbf6e8', boxShadow: `0 30px 80px rgba(0,0,0,0.65), 0 0 ${120 * (0.6 + 0.4 * web)}px rgba(160,195,255,0.4)`, opacity: clamp(t / 0.35) * lerp(1, 0.86, pr), transform: `perspective(1700px) rotateY(${lerp(9, 4, t / 6)}deg) translateY(${(1 - easeOut(clamp(t / 0.6))) * 60}px)` }}>
      <div style={{ height: 62, background: '#34405a', display: 'flex', alignItems: 'center', gap: 14, padding: '0 24px' }}>{['#e0796a', '#e5bd58', '#80b878'].map((c) => <div key={c} style={{ width: 19, height: 19, borderRadius: 10, background: c }} />)}<div style={{ flex: 1, height: 34, borderRadius: 17, background: '#1f2739', marginLeft: 16 }} /></div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 62, bottom: 0, overflow: 'hidden' }}><div style={{ transform: `translateY(${-sc}px)`, padding: '34px 60px' }}>
        <div style={{ height: 34, width: '46%', borderRadius: 8, background: C.maroon, opacity: 0.85, marginBottom: 32 }} />
        {lines.map((w, i) => <div key={i} style={{ position: 'relative', height: 15, width: `${w * 100}%`, borderRadius: 7, background: 'rgba(42,26,14,0.36)', marginBottom: i % 4 === 3 ? 44 : 23 }}>{i === 6 && <div style={{ position: 'absolute', left: -14, top: -13, height: 41, width: `calc(${easeOut(web) * 100}% + 28px)`, background: 'rgba(255,205,80,0.6)', borderRadius: 6 }} />}</div>)}
      </div></div>
      <div style={{ position: 'absolute', left: lerp(620, 330, smooth(clamp(t / 2.6))) + 14 * Math.sin(t), top: lerp(330, 205, smooth(clamp(t / 2.6))), filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.35))' }}><Icon k="lens" s={170} c="#34405a" w={5} /></div>
    </div>
    <div style={{ position: 'absolute', left: 1360, top: 215, opacity: clamp((t - 0.35) / 0.5), filter: `brightness(${lerp(0.42, 0.74, pr)})`, transform: `translateY(${7 * Math.sin(T * 0.8)}px) rotate(${2 - 0.3 * t}deg)` }}><Volume b={{ year: 'సంపుటి', lang: 'దేవస్థానం', kind: 'ముద్రణ' }} w={350} c="#5A2D4A" /></div>
    <Box x={130} y={764} w={960} style={{ textAlign: 'center' }}><Rv p={web}><Ui s={42} c="#b9cdf5" w={700}>చదివింది</Ui><Hd s={70} style={{ textShadow: shadow }}>వెబ్ పేజీలో</Hd></Rv></Box>
    <Box x={1130} y={764} w={734} style={{ textAlign: 'center' }}><Rv p={on('print', 0.5)}><Ui s={42} c="#b9cdf5" w={700}>ముద్రిత సంపుటి</Ui></Rv><Rv p={on('not', 0.5)}><Hd s={70} style={{ textShadow: shadow }}>మేము చూడలేదు</Hd></Rv></Box>
  </>;
};

// ── p37 the two meanings ─────────────────────────────────────────────────────────────────────────────────────────────
const VOW = 'మొక్కు ఆలస్యమైతే వడ్డీతో వసూలు చేసే స్వామి', LOAN = 'తన అప్పుకు వడ్డీ కట్టే స్వామి';
/** A large drawn coin that turns about its upright axis. a: degrees. Side one: a tied offering; side two: a palm-leaf paper. */
const FlipCoin: React.FC<{ a: number; d: number }> = ({ a, d }) => {
  const c = Math.cos((a * Math.PI) / 180), side = c >= 0 ? 0 : 1, k = Math.max(0.02, Math.abs(c)), th = 26 * Math.sin((a * Math.PI) / 180), L = '#7d4d08';
  return <svg width={d} height={d} viewBox="-110 -110 220 220" style={{ overflow: 'visible', filter: 'drop-shadow(0 30px 34px rgba(0,0,0,0.6))' }}>
    <defs><linearGradient id="s5cg" x1="0.1" y1="0" x2="0.85" y2="1"><stop offset="0" stopColor="#fff3c4" /><stop offset="0.35" stopColor="#f4c654" /><stop offset="0.75" stopColor="#cc8d1f" /><stop offset="1" stopColor="#8f5c0c" /></linearGradient><linearGradient id="s5cf" x1="0.9" y1="1" x2="0.1" y2="0"><stop offset="0" stopColor="#ffe59a" /><stop offset="0.5" stopColor="#e9b53f" /><stop offset="1" stopColor="#bb7e16" /></linearGradient></defs>
    {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={(-th * (8 - i)) / 8} rx={100 * k} ry={100} fill={i % 2 ? '#8a580d' : '#a86f16'} />)}
    <g transform={`scale(${k} 1)`}><circle r={100} fill="url(#s5cg)" /><circle r={86} fill="url(#s5cf)" stroke={L} strokeWidth={2} />{Array.from({ length: 40 }, (_, i) => { const q = (i / 40) * 6.2832; return <circle key={i} cx={Math.cos(q) * 77} cy={Math.sin(q) * 77} r={2.5} fill={L} opacity={0.75} />; })}<circle r={69} fill="none" stroke={L} strokeWidth={2} />
      {side === 0 ? <g fill="none" stroke={L} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round"><path d="M-13 -13 C -52 2, -54 46, 0 48 C 54 46, 52 2, 13 -13 Z" fill="rgba(125,77,8,0.22)" /><path d="M-15 -15 H15" strokeWidth={8} /><path d="M-9 -20 C -34 -30, -36 -50, -20 -48 C -8 -46, -4 -32, 0 -20 C 4 -32, 8 -46, 20 -48 C 36 -50, 34 -30, 9 -20" fill="rgba(125,77,8,0.18)" /><path d="M-22 12 q-8 14 -2 26 M0 2 v36 M22 12 q8 14 2 26" strokeWidth={3} /></g>
        : <g fill="none" stroke={L} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round"><path d="M-54 -20 q54 -9 108 0 v40 q-54 -9 -108 0 z" fill="rgba(125,77,8,0.2)" /><path d="M-40 -7 q30 -5 58 -3 M-40 5 q26 -4 44 -3 M12 2 q14 -1 27 1" strokeWidth={3.4} /><circle cx={42} cy={-7} r={3} fill={L} /><path d="M42 -7 C 52 -34, 60 -36, 50 -44" strokeWidth={3} /></g>}
      <path d="M-78 -40 A88 88 0 0 1 -20 -86" fill="none" stroke="#fffbe2" strokeWidth={7} strokeLinecap="round" opacity={0.85} /></g>
  </svg>;
};
const Meaning: React.FC<{ x: number; p: number; lit: number; n: string; text: React.ReactNode; c: string; tp: number }> = ({ x, p, lit, n, text, c, tp }) => (
  <Paper x={x} y={350} w={600} h={400} p={p} from={x < 900 ? 'L' : 'R'} pad="38px 46px" rot={x < 900 ? -0.7 : 0.7} style={{ borderTop: `12px solid ${c}`, boxShadow: `0 26px 60px rgba(0,0,0,0.5), 0 0 ${90 * lit}px rgba(255,205,100,${0.55 * lit})`, filter: `brightness(${0.72 + 0.28 * lit})` }}>
    <Ui s={42} c={c} w={800}>{n}</Ui><Rv hold p={tp} dy={18}><Bd s={58} w={900} style={{ marginTop: 14, lineHeight: 1.52 }}>{text}</Bd></Rv></Paper>
);
const twoSides: Scene = (sp) => {
  const { t, T, on } = sp, v = on('vow', 0.6), l = on('loan', 0.6), flip = smooth(on('loan', 0.9, -0.15)), intro = easeOut(clamp(t / 2.4)), a = lerp(-360, 0, intro) + 180 * flip + 13 * Math.sin(T * 0.9);
  return <>
    <Ground t={T} tone="teak" lx={0.5} ly={0.5} />
    <div style={{ position: 'absolute', left: 960 - 900, top: 560 - 900, width: 1800, height: 1800, opacity: 0.17, transform: `rotate(${T * 3}deg)`, background: 'repeating-conic-gradient(rgba(255,215,130,0.9) 0deg 5deg, rgba(0,0,0,0) 5deg 15deg)', WebkitMaskImage: 'radial-gradient(circle, #000 0%, transparent 62%)', maskImage: 'radial-gradient(circle, #000 0%, transparent 62%)' }} />
    <Box x={0} y={146} w={W} style={{ textAlign: 'center' }}><Rv p={on('two', 0.5)}><Hd s={96} c={C.goldHi} style={{ textShadow: shadow }}>ఒక పేరు, రెండు అర్థాలు</Hd></Rv></Box>
    <Box x={960 - 225} y={330 + 8 * Math.sin(T * 1.1)} style={{ transform: `translateX(${lerp(-14 * v, 14, flip)}px)` }}><FlipCoin a={a} d={450} /></Box>
    <Meaning x={74} p={on('two', 0.6, 0.35)} tp={v} lit={v * (1 - 0.8 * l)} n="ఒక అర్థం" text={<>మొక్కు ఆలస్యమైతే<br />వడ్డీతో వసూలు<br />చేసే స్వామి</>} c={C.hill} />
    <Meaning x={1246} p={on('two', 0.6, 0.55)} tp={l} lit={l} n="ఇంకొక అర్థం" text={<>తన అప్పుకు<br />వడ్డీ కట్టే<br />స్వామి</>} c={C.maroon} />
    <Box x={0} y={842} w={W} style={{ textAlign: 'center' }}><Tag k="bel" s={46} p={on('two', 0.4, 0.4)} /></Box>
  </>;
};

/** Two shelves, one for each meaning. cam: [centre x, centre y, zoom] on a 1920 x 1080 board. */
const Shelves: React.FC<{ cam: [number, number, number]; b25: number; b24: number; poet: number; lit: 0 | 1 | 2; T: number; o25?: number; oLoan?: number }> = ({ cam, o25 = 1, oLoan = 1, b25, b24, poet, lit, T }) => {
  const [cx, cy, z] = cam, fill = (seed: number, x0: number, x1: number, base: number) => { const r = seeded(seed), o: React.ReactNode[] = []; let x = x0, i = 0;
    while (x < x1) { const w = 34 + r() * 26, h = 190 + r() * 80, c = ['#4b3325', '#3a3f35', '#54302f', '#33424a', '#5a4526'][Math.floor(r() * 5)]; o.push(<div key={i++} style={{ position: 'absolute', left: x, top: base - h, width: w - 3, height: h, background: `linear-gradient(90deg, rgba(0,0,0,0.45), ${c} 30%, ${c} 65%, rgba(0,0,0,0.5))`, borderRadius: 3, boxShadow: 'inset 0 22px 0 -18px rgba(231,178,74,0.5), inset 0 -30px 0 -26px rgba(231,178,74,0.5)' }} />); x += w; } return o; };
  const board = (y: number, text: string, c: string, on: boolean, o = 1) => <>
    <div style={{ position: 'absolute', left: -200, top: y, width: 2400, height: 40, background: 'linear-gradient(180deg, #b0713a, #6d3c1a 55%, #3c1e0c)', boxShadow: '0 26px 40px rgba(0,0,0,0.55)' }} />
    <div style={{ position: 'absolute', left: 110, top: y + 4, padding: '14px 34px 4px', background: C.paper, borderTop: `8px solid ${c}`, borderRadius: 6, boxShadow: `0 10px 22px rgba(0,0,0,0.5), 0 0 ${on ? 60 : 0}px rgba(255,205,100,0.7)`, filter: `brightness(${on ? 1 : 0.68})`, fontFamily: FONT.body, fontWeight: 900, fontSize: 44, lineHeight: 1.4, color: C.ink, whiteSpace: 'nowrap', ...(o < 1 ? { opacity: o } : {}) }}>{text}</div></>;
  const drop = (p: number, dx: number): React.CSSProperties => ({ opacity: clamp(p * 3), transform: `translate(${(1 - easeOut(p)) * dx}px, ${-(1 - backOut(clamp(p))) * 90}px) rotate(${(1 - easeOut(p)) * 9}deg)`, transformOrigin: '50% 100%' });
  return <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${W / 2 - cx * z}px, ${H / 2 - cy * z}px) scale(${z})` }}>
    <div style={{ position: 'absolute', left: -300, top: -300, width: 2600, height: 1800, background: 'repeating-linear-gradient(90deg, #2b190e 0px, #331f12 118px, #1c0f07 122px, #2b190e 126px)' }} />
    <div style={{ position: 'absolute', left: -300, top: -300, width: 2600, height: 1800, background: `radial-gradient(1000px 520px at ${1000 + 40 * Math.sin(T * 0.4)}px ${lit === 2 ? 1010 : lit === 1 ? 560 : 780}px, rgba(255,196,104,0.36), rgba(0,0,0,0) 72%)` }} />
    {fill(4, 1240, 1890, 440)}{fill(9, 1240, 1890, 880)}
    {board(440, VOW, C.hill, lit !== 2)}{board(880, LOAN, C.maroon, lit !== 1, oLoan)}
    {b25 > 0 && <div style={{ position: 'absolute', left: 620, top: 880 - 304, ...drop(b25, 420), opacity: clamp(b25 * 3) * o25 }}><Volume b={{ year: '2025', lang: 'ఇంగ్లీషు', kind: 'ఆలయ గ్రంథం' }} c={CLOTH[5]} w={230} /></div>}
    {b24 > 0 && <div style={{ position: 'absolute', left: 520, top: 440 - 304, ...drop(b24, 420) }}><Volume b={{ year: '2024', lang: 'ఇంగ్లీషు', kind: 'ఆలయ గ్రంథం' }} c={CLOTH[4]} w={230} /></div>}
    {poet > 0 && <div style={{ position: 'absolute', left: 800, top: 440 - 92, ...drop(poet, 300) }}><svg width={380} height={96} viewBox="0 0 380 96" style={{ overflow: 'visible' }}>
      <rect x={0} y={80} width={380} height={14} rx={3} fill="#7b3d17" stroke="#2a0f05" strokeWidth={2} />{Array.from({ length: 11 }, (_, i) => <rect key={i} x={5 + (i * 7) % 5} y={17 + i * 5.8} width={368 - (i * 11) % 7} height={5.2} rx={2} fill={i % 2 ? '#d9b878' : '#c19a56'} stroke="#6d4a1c" strokeWidth={0.8} />)}
      <rect x={0} y={3} width={380} height={14} rx={3} fill="#9a5526" stroke="#2a0f05" strokeWidth={2} />{[112, 262].map((x) => <g key={x}><rect x={x} y={-1} width={9} height={97} fill="#b3261e" /><rect x={x + 12} y={-1} width={5} height={97} fill="#8d1a14" /></g>)}</svg></div>}
  </div>;
};
const camMix = (a: [number, number, number], b: [number, number, number], k: number): [number, number, number] => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const shelf25: Scene = ({ t, d, T, on }) => {
  const k = smooth(on('sfx_paper', 1.5, -0.5)), cam = camMix(camMix([960, 585, 1.0], [960, 600, 1.04], clamp(t / 3.4)), [745, 690, 1.32 + 0.02 * (t - 3)], k);
  return <>
    <Shelves cam={cam} b25={on('sfx_paper', 0.7, 0.05)} b24={0} poet={0} lit={k > 0.5 ? 2 : 0} T={T} />
    <Box x={0} y={0} w={W} h={H} style={{ background: 'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)' }} />
    <Box x={0} y={124} w={W} style={{ textAlign: 'center', opacity: 1 - k }}><Chip p={on('both', 0.5)} s={56} style={{ fontFamily: FONT.head, padding: '14px 44px 18px' }}>దేవస్థానం పుస్తకాల్లోనూ ఈ రెండు ధోరణులూ</Chip></Box>
    <Paper x={1160} y={330} w={680} p={on('intro', 0.5)} from="L" rot={0.6 - 0.1 * (t / d)} pad="34px 48px 26px">
      <Ui s={42} c={C.red} w={800}>2025 పుస్తకం · పరిచయం</Ui><Bd s={64} w={900}><Mark p={on('second', 0.8)}>రెండో అర్థం</Mark> ఉంది</Bd></Paper>
    <Box x={1500} y={274}><Tag k="rec" s={38} p={on('second', 0.4, 0.4)} /></Box>
  </>;
};
const shelf24: Scene = ({ t, d, T, on }) => {
  const k = smooth(clamp((t - 0.1) / 1.5)), cam = camMix([745, 690, 1.41], [835, 362, 1.18 + 0.03 * (t / d)], k);
  return <>
    <Shelves cam={cam} b25={1} oLoan={1 - smooth(clamp((t - 0.13) / 0.29)) /* gone before the source strip comes in at 0.45 s */} o25={1 - smooth(on('quote', 0.6, -0.5))} b24={clamp((t - 0.9) / 0.7)} poet={0} lit={k > 0.4 ? 1 : 2} T={T} />
    <Box x={0} y={0} w={W} h={H} style={{ background: 'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)' }} />
    <Box x={880} y={360}><Chip p={on('first', 0.5)} s={52} style={{ fontFamily: FONT.head, padding: '14px 38px 18px' }}>మొదటి అర్థానికి దగ్గరగా</Chip></Box>
    <Paper x={300} y={764} w={1320} p={on('quote', 0.6)} pad="30px 60px 22px" rot={-0.4} style={{ borderLeft: `14px solid ${C.hill}` }}>
      <Ui s={40} c={C.hill} w={800}>2024 పుస్తకంలోని మాట</Ui><Bd s={62} w={900}>“వడ్డీ కింద కాసులు <Mark p={on('hl', 0.7)}>వసూలు చేసే స్వామి</Mark>”</Bd></Paper>
    <Box x={1330} y={734}><Tag k="rec" s={38} p={on('hl', 0.4, 0.4)} /></Box>
  </>;
};
const shelfPoet: Scene = ({ t, d, T, on }) => {
  const k = smooth(clamp(t / 1.3)), cam = camMix([835, 362, 1.21], [775, 322, 1.34 + 0.02 * (t / d)], k);
  return <>
    <Shelves cam={cam} b25={1} o25={0} b24={1} poet={clamp((t - 0.3) / 0.7)} lit={1} T={T} />
    <Box x={0} y={0} w={W} h={H} style={{ background: 'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)' }} />
    <Box x={0} y={852} w={W} style={{ display: 'flex', justifyContent: 'center', gap: 36, alignItems: 'center' }}>
      <Chip p={clamp((t - 0.6) / 0.5)} s={60} style={{ fontFamily: FONT.head, padding: '14px 44px 16px' }}>16వ శతాబ్దపు తెలుగు కవి</Chip><Chip hold p={on('wit', 0.45)} s={60} c={C.goldHi} style={{ fontFamily: FONT.head, padding: '14px 44px 16px' }}>చమత్కారం</Chip></Box>
  </>;
};

/** Coins under this group reflect a paler, yellower gold than the shared coin material, which turns copper in weak light. */
const paler = new Map<string, THREE.Material>();
const paleGold = (g: THREE.Group | null) => g?.traverse((o) => {
  const m = o as THREE.Mesh, a = m.material as THREE.MeshStandardMaterial; if (!m.isMesh || !a?.isMeshStandardMaterial || a.userData.pale || a.metalness < 0.9) return;
  let c = paler.get(a.uuid) as THREE.MeshStandardMaterial | undefined;
  if (!c) { c = a.clone(); c.color.setRGB(1.35, 1.6, 2.1); c.userData.pale = true; paler.set(a.uuid, c); }
  m.material = c;
});
/** A material without gloss, from one of the shared ones: no glare from the little lamp. */
const matt = (m: THREE.MeshStandardMaterial, env = 0.25) => { const c = m.clone(); c.roughness = 1; c.roughnessMap = null; c.envMapIntensity = env; return c; };

// ── p38 nishka and tanka ─────────────────────────────────────────────────────────────────────────────────────────────
const nishka: Scene = (sp) => {
  const wood = React.useMemo(() => matt(mat('teak', { tint: '#6b5648' })), []);
  const { t, on } = sp, v = ss(0, 1, on('veda', 1.7, -0.3)), lx = mix(-0.1, 3.8, v), s = since(sp, 'noone');
  const fall = (i: number) => { const q = clamp01((s - i * 0.28) / 0.42); return { on: s > i * 0.28, y: 0.75 * (1 - q * q), tilt: q < 1 ? 60 * (1 - q) : 7 * Math.exp(-(s - i * 0.28 - 0.42) * 6) * Math.abs(Math.cos((s - i * 0.28) * 22)) }; };
  const cam = handheld(camPath([
    { t: -1, pos: [-0.12, 0.52, 1.35], look: [0.2, 0.12, 0], fov: 32 }, { t: 6.6, pos: [0.3, 0.66, 1.4], look: [0.3, 0.06, 0.06] }, { t: 8.4, pos: [0.75, 0.86, 1.6], look: [0.6, 0.06, 0.05] },
    { t: 10.6, pos: [2.85, 2.25, 2.1], look: [2.68, 0, 0.12], fov: 40 }, { t: 14, pos: [3.1, 2.1, 1.92], look: [2.56, 0, 0.14] }], t), t, 0.3);
  return <>
    <Stage3D cam={cam} q={0.62} shadows exposure={1.35} bg={BLACK} fog={[BLACK, 2.6, 6]} envRot={-30 + t * 9} envIntensity={mix(2.1, 1, v)}>
      <LampLight pos={[lx + 0.55, mix(1.1, 1.9, v), mix(0.85, 1.1, v)]} t={t} castShadow intensity={mix(0.62, 1.7, v)} flame={false} color={KEY} flicker={0.04} />
      <pointLight position={[lx + 0.02, 0.55, -0.9]} color="#ffb765" intensity={0.3} distance={4} />
      <pointLight position={[lx + 0.2, 1.7, 1.5]} color="#ffe9c0" intensity={mix(1.5, 0.6, v)} distance={5} />
      <pointLight position={[lx + 0.1, 0.95, -1.5]} color="#ffe9c0" intensity={mix(1.3, 0, v)} distance={5} />
      <Floor size={[16, 9]} mat={wood} receiveShadow />
      <group scale={10} ref={paleGold}><GoldCoin kind="blank" position={[0, 0, 0]} tilt={74} spin={-34 + 7 * t} />
        {([[0.052, 0.03, 1.2, 20], [-0.004, 0.05, 0.62, 0], [0.024, 0.045, 0.85, 70]] as const).map(([x, z, k, sp0], i) => { const f = fall(i); return f.on && <group key={i} position={[x, f.y * 0.1, z]} scale={k} ref={paleGold}><GoldCoin kind="blank" tilt={f.tilt} spin={sp0} /></group>; })}</group>
      <group position={[3.6, 0, 0]} rotation={[0, -0.12, 0]} scale={7.2}><VelvetTray color="red"><Necklace position={[-0.02, TRAY_Y, -0.012]} strands={3} width={0.17} length={0.19} bead={0.0046} /></VelvetTray></group>
      <Dust t={t} light={[lx + 0.3, 0.8, 0.5]} centre={[lx, 0.5, 0.1]} size={[3, 1, 1.6]} count={90} mote={0.008} reach={1.4} />
    </Stage3D>
    <Box x={990} y={300} w={860}>
      <Swap p={on('what', 0.5)} out={on('noone', 0.35, -0.3)}><Hd s={122} c={C.goldHi} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>నిష్కం అంటే?</Hd><div style={{ marginTop: 24 }}><Rv p={on('rama', 0.5)}><Bd s={60} c={C.cream} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>రామ ముద్ర నాణేలు ఉన్నాయా?</Bd></Rv></div></Swap>
      <Swap p={on('noone', 0.5)} out={on('veda', 0.4, 0.1)}><Hd s={118} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>ఒకే బరువు లేదు</Hd></Swap>
    </Box>
    {on('veda') > 0 && <Box x={96} y={330} w={720}><Rv p={on('veda', 0.5, 0.5)}><Hd s={96} c={C.goldHi} style={{ textShadow: shadow }}>ఋగ్వేదంలో</Hd></Rv><Rv p={on('neck', 0.5)}><Bd s={62} c={C.cream} w={700} style={{ textShadow: shadow, marginTop: 10 }}>మెడలో వేసుకునే<br />బంగారు ఆభరణం</Bd></Rv><div style={{ marginTop: 26 }}><Tag k="rec" s={40} p={on('neck', 0.4, 0.5)} /></div></Box>}
  </>;
};

/** Marigold head seen from above. */
const Mari: React.FC<{ x: number; y: number; r: number; c?: string }> = ({ x, y, r, c = '#F0981C' }) => <g transform={`translate(${x} ${y})`}><circle cy={r * 0.15} r={r} fill="rgba(60,10,0,0.4)" />{[1, 0.74, 0.46].map((k, j) => <g key={k}>{Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.2832 + j * 0.26; return <circle key={i} cx={Math.cos(a) * r * k * 0.74} cy={Math.sin(a) * r * k * 0.74} r={r * 0.27} fill={c} stroke="rgba(120,40,0,0.55)" strokeWidth={1.4} />; })}</g>)}<circle r={r * 0.2} fill="#ffd36a" /></g>;
const worship: Scene = (sp) => {
  const { t, T, on } = sp, one = smooth(on('year', 0.8)), hot = smooth(on('assay', 0.9, 0.7)), cool = smooth(on('melt', 0.9, 0.25)), tr = easeOut(on('puja', 0.9, -0.55)), heat = hot * (1 - cool);
  const cy = lerp(lerp(470, 330, hot), 610, tr) + (tr < 1 ? 7 * Math.sin(T * 1.2) * (1 - tr) : 0), fl = flicker(t, 0.25, 2);
  return <>
    <Ground t={T} tone="maroon" lx={0.72} ly={0.5} />
    <Box x={0} y={0} w={W} h={H} style={{ background: `radial-gradient(620px 520px at 1400px 800px, rgba(255,120,30,${0.42 * heat * fl}), rgba(0,0,0,0) 70%), radial-gradient(760px 640px at 1400px 600px, rgba(255,214,130,${0.36 * tr}), rgba(0,0,0,0) 70%)` }} />
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
      <defs><linearGradient id="s5pot" x1="0" x2="1"><stop offset="0" stopColor="#2a211c" /><stop offset="0.35" stopColor="#77645a" /><stop offset="1" stopColor="#1b1410" /></linearGradient><radialGradient id="s5br" cx="0.4" cy="0.25" r="0.9"><stop offset="0" stopColor="#fbe0a0" /><stop offset="0.5" stopColor="#c08a35" /><stop offset="1" stopColor="#6b430f" /></radialGradient><radialGradient id="s5red" cx="0.4" cy="0.3" r="0.9"><stop offset="0" stopColor="#d8352a" /><stop offset="1" stopColor="#7c100f" /></radialGradient></defs>
      {/* the assayer's melting pot: its fire goes out */}
      {hot > 0 && tr < 1 && <g opacity={hot * (1 - tr)} transform={`translate(1400 ${800 + 90 * (1 - hot)})`}>
        {Array.from({ length: 9 }, (_, i) => { const x = (i - 4) * 38, h = (120 + 55 * Math.sin(T * 9 + i * 2.1) + 26 * Math.sin(T * 15 + i)) * heat; return h > 3 && <path key={i} style={{ filter: 'blur(3px)' }} d={`M${x} 124 C ${x - 44} 118, ${x - 26} ${120 - h * 0.45}, ${x + 9 * Math.sin(T * 7 + i)} ${120 - h} C ${x + 10} ${120 - h * 0.6}, ${x + 44} 112, ${x} 124 Z`} fill={i % 2 ? '#ff9a2b' : '#ffcf4d'} opacity={0.75} />; })}
        <path d="M-120 -50 L-92 92 Q0 122 92 92 L120 -50 Z" fill="url(#s5pot)" stroke="#120b07" strokeWidth={4} /><ellipse cy={-50} rx={120} ry={30} fill="#17100c" stroke="#8b776a" strokeWidth={6} /><ellipse cy={-46} rx={98} ry={20} fill={`rgb(${Math.round(60 + 195 * heat)},${Math.round(30 + 130 * heat)},${Math.round(20 + 20 * heat)})`} />
        {Array.from({ length: 13 }, (_, i) => <ellipse key={i} cx={(i - 6) * 27} cy={126 + (i % 3) * 7} rx={22} ry={13} fill={i % 2 ? `rgb(${50 + 170 * heat},${34 + 40 * heat},22)` : '#2a201b'} />)}</g>}
      {/* the worship plate */}
      {tr > 0 && <g transform={`translate(${1400 + (1 - tr) * 560} 620)`} opacity={clamp(tr * 2)}>
        <ellipse cy={34} rx={350} ry={300} fill="rgba(0,0,0,0.45)" /><circle r={312} fill="url(#s5br)" stroke="#5a3608" strokeWidth={4} /><circle r={274} fill="url(#s5red)" stroke="#e7b24a" strokeWidth={5} />
        {Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * 6.2832 + 0.1; return <Mari key={i} x={Math.cos(a) * 232} y={Math.sin(a) * 232} r={39} c={i % 3 === 0 ? '#F6C230' : i % 3 === 1 ? '#EE8A1C' : '#E2651A'} />; })}</g>}
    </svg>
    {[-1, 1].map((k) => <div key={k} style={{ position: 'absolute', left: 1400 - 105 + k * 250 * (1 - one * 0.25), top: 470 - 105 + 8 * Math.sin(T * 1.2 + k), opacity: clamp((t - 0.25) / 0.5) * (1 - one), transform: `rotate(${k * 12}deg)` }}><BowCoin d={210} /></div>)}
    <div style={{ position: 'absolute', left: 1400 - 150, top: cy - 150, opacity: clamp(t / 0.5), transform: `scale(${lerp(0.8, 1, one)}) rotate(${6 * Math.sin(T * 0.7)}deg)`, filter: `drop-shadow(0 0 ${20 + 50 * tr}px rgba(255,214,120,${0.4 + 0.5 * tr}))` }}><BowCoin d={300} /></div>
    {one > 0 && hot < 1 && (() => { // the lens: what lies under its glass is drawn again, 1.45 times as large
      const lx = 1240 + 58 * Math.cos(t * 1.5), ly = 312 + 34 * Math.sin(t * 1.9), s = 400, r = (17 / 64) * s, gx = lx + (26 / 64) * s, gy = ly + (26 / 64) * s, z = 1.45, D = 300 * z;
      return <div style={{ opacity: one * (1 - hot) }}><div style={{ position: 'absolute', left: gx - r, top: gy - r, width: r * 2, height: r * 2, borderRadius: '50%', overflow: 'hidden', background: '#3a0d14' }}>
        <div style={{ position: 'absolute', left: r + (1400 - gx) * z - D / 2, top: r + (cy - gy) * z - D / 2, transform: `rotate(${6 * Math.sin(T * 0.7)}deg)` }}><BowCoin d={D} /></div>
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: 'inset 0 0 30px rgba(20,4,0,0.55)', background: 'linear-gradient(135deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0) 34%)' }} /></div>
        <div style={{ position: 'absolute', left: lx, top: ly, filter: 'drop-shadow(0 12px 16px rgba(0,0,0,0.6))' }}><Icon k="lens" s={s} c="#f3dca6" w={3.4} /></div></div>; })()}
    {tr > 0 && <Petals t={T} n={16} x0={1000} x1={1860} o={tr} />}
    <Box x={104} y={210} w={860}>
      <Swap p={clamp((t - 0.2) / 0.6)} out={on('year', 0.4, -0.2)} style={{ top: 90 }}><Bd s={66} c={C.cream} w={700} style={{ textShadow: shadow }}>సీతారాముల బొమ్మ ఉన్న<br />బంగారు నాణేలు</Bd><Rv p={on('are', 0.5)}><Hd s={132} c={C.goldHi} style={{ textShadow: shadow }}>ఉన్నాయి</Hd></Rv></Swap>
      <Swap p={on('year', 0.6)}><div style={{ fontFamily: FONT.head, fontSize: 200, lineHeight: 1.12, color: C.goldHi, textShadow: shadow }}>1318</div><Rv p={on('assay', 0.5)}><Bd s={58} c={C.cream} style={{ textShadow: shadow }}>ఒక నాణేల పరీక్షకుడు రాశాడు</Bd></Rv></Swap></Box>
    <Paper x={104} y={590} w={840} p={on('melt', 0.5, -0.1)} pad="40px 54px 26px" rot={-0.7} from="L" style={{ borderLeft: `14px solid ${C.red}` }}><Bd s={68} w={900} style={{ lineHeight: 1.5 }}>“వీటిని కరిగించకూడదు,<br /><Rv hold p={on('puja', 0.35, -0.1)} dy={0} dx={-20} style={{ display: 'inline-block' }}><Mark p={on('puja', 0.6, 0.1)}>పూజించాలి</Mark>”</Rv></Bd></Paper>
    <Box x={640} y={556}><Tag k="rec" s={38} p={on('melt', 0.4, 0.5)} /></Box>
  </>;
};

const tanka: Scene = (sp) => {
  const { t, d, on } = sp, u = t / d, turn = smooth(on('other', 1.15, -0.55)), spin = mix(-62, 14, ss(-0.5, 4.4, t)) + 2.5 * t * 0.6 + turn * 172;
  const cam = handheld({ pos: [mix(-0.42, 0.1, u), mix(0.34, 0.2, u), mix(1.2, 1.04, u)], look: [mix(-0.2, -0.205, u), mix(0.15, 0.145, u), 0], fov: 24, near: 0.02 }, t, 0.2);
  return <>
    <Stage3D cam={cam} q={0.72} shadows exposure={1.3} bg={BLACK} fog={[BLACK, 1.4, 3.4]} envRot={40 + t * 14} envIntensity={1.3}>
      <LampLight pos={[0.62, 0.95, 0.75]} t={t} castShadow intensity={0.7} flame={false} color={KEY} flicker={0.03} /><pointLight position={[0.12, 0.5, -0.8]} color="#ffc877" intensity={0.6} distance={3} />
      <group scale={10}><TwoFaced spin={spin} /><group position={[0, -COINS.tanka.r * 2, 0]}><TwoFaced spin={spin} /></group></group><BlackTable />
      <Dust t={t} light={[0.4, 0.5, 0.4]} centre={[-0.1, 0.2, 0]} size={[1.3, 0.6, 0.5]} count={70} mote={0.005} reach={0.9} />
    </Stage3D>
    <Box x={104} y={220} w={900}>
      <Rv p={on('g15', 0.5)}><Ui s={48} c={C.cream} style={{ textShadow: shadow }}>బ్రిటిష్ మ్యూజియం · బంగారు</Ui></Rv>
      <Rv p={on('g15', 0.5, 0.1)}><Hd s={128} c={C.goldHi} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>రామ టంకా</Hd><Hd s={62} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>దాదాపు 15 గ్రాములు</Hd></Rv>
      <div style={{ position: 'relative', marginTop: 54 }}>
        <Rv hold p={on('one', 0.45)} style={{ marginBottom: 26, opacity: undefined }}><div style={{ opacity: 1 - 0.45 * turn }}><Chip s={54} style={{ padding: '16px 34px 7px' }}>ఒక వైపు: సీతారాములు</Chip></div></Rv>
        <Rv hold p={on('other', 0.45)}><Chip s={54} c={C.goldHi} style={{ padding: '16px 34px 7px' }}>మరో వైపు: హనుమంతుడు</Chip></Rv></div>
    </Box>
  </>;
};

// ── p39 the weight ───────────────────────────────────────────────────────────────────────────────────────────────────
const balance: Scene = (sp) => {
  const { t, on } = sp, tilt = -0.42 + 0.34 * Math.sin(t * 1.25) + 0.16 * Math.sin(t * 2.3 + 1);
  const cam = handheld(camPath([{ t: -1, pos: [0.42, 0.44, 1.22], look: [0.24, 0.235, 0], fov: 34 }, { t: 5.2, pos: [0.16, 0.36, 1.16], look: [0.22, 0.235, 0] }, { t: 8, pos: [-0.1, 0.35, 1.13], look: [0.215, 0.245, 0.01] }, { t: 12.4, pos: [0, 0.33, 1.1], look: [0.21, 0.245, 0], fov: 34 }], t), t, 0.3);
  return <>
    <Stage3D cam={cam} q={0.62} shadows exposure={1.3} bg={BLACK} fog={[BLACK, 1.6, 4]} envRot={t * 6} envIntensity={0.85}>
      <LampLight pos={[0.42, 0.72, 0.5]} t={t} castShadow intensity={0.6} flame={false} color={KEY} flicker={0.05} /><pointLight position={[-0.6, 0.4, -0.35]} color="#ffb765" intensity={0.7} distance={2.4} />
      <Floor size={[5, 4]} mat="teak" receiveShadow />
      <Balance rotation={[0, 0.62, 0]} tilt={tilt} swing={1.6 * Math.sin(t * 1.9)} left={<GoldCoin kind="tanka" tilt={66} spin={-42} scale={1.25} />} />
      <Dust t={t} light={[0.3, 0.55, 0.3]} centre={[-0.1, 0.35, 0]} size={[1.2, 0.7, 0.5]} count={90} mote={0.004} reach={0.6} />
    </Stage3D>
    <Box x={1010} y={190} w={850}>
      <Rv p={clamp((t - 0.35) / 0.6)}><Hd s={118} c={C.goldHi} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>14,00,000</Hd><Bd s={68} c={C.cream} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>నాణేల బరువు ఎంత?</Bd></Rv>
      <Rv p={on('dunno', 0.5)} style={{ marginTop: 40 }}><Hd s={150} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>తెలియదు</Hd></Rv>
      <Rv p={on('nobook', 0.5)} style={{ marginTop: 26 }}><Bd s={54} c={C.cream} style={{ textShadow: shadow }}>మాకు దొరికిన ఏ గ్రంథమూ చెప్పలేదు</Bd></Rv><div style={{ marginTop: 30 }}><Tag k="unk" s={42} p={on('nobook', 0.4, 0.6)} /></div></Box>
  </>;
};
const sheet: Scene = ({ t, T, on }) => {
  const mul = clamp((t - 3.7) / 0.6);
  return <>
    <Ground t={T} tone="desk" lx={0.6} ly={0.35} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.012 * t}) rotate(${-0.5 + 0.12 * t}deg)` }}>
      <Paper x={230} y={210} w={1460} h={620} p={clamp((t + 0.1) / 0.5)} pad="46px 70px" style={{ background: `repeating-linear-gradient(0deg, rgba(69,100,135,0.16) 0px, rgba(69,100,135,0.16) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 54px), repeating-linear-gradient(90deg, rgba(69,100,135,0.16) 0px, rgba(69,100,135,0.16) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 54px), linear-gradient(160deg, ${C.paper}, ${C.paper2})` }}>
        <Tag k="own" s={46} p={clamp((t - 0.3) / 0.4)} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 56, marginTop: 34 }}>
          <div style={{ transform: `translateY(${(1 - backOut(on('sfx_paper', 0.6, -0.3))) * -130}px) rotate(${-120 * (1 - easeOut(on('sfx_paper', 0.7, -0.3)))}deg)`, opacity: clamp(on('sfx_paper', 0.3, -0.3) * 2) }}><PlainCoin d={200} /></div>
          <div><Bd s={58} w={700}>విజయనగర కాలపు మామూలు బంగారు నాణెం</Bd><Rv hold p={on('g', 0.5)}><Hd s={100} c={C.maroon}><Mark p={on('g', 0.7, 0.3)}>సుమారు 3.4 గ్రాములు</Mark></Hd></Rv></div></div>
        <div style={{ height: 4, background: C.ink, opacity: 0.6, width: `${easeOut(mul) * 100}%`, margin: '26px 0 18px' }} />
        <Rv p={mul}><Hd s={84} c={C.ink} style={{ whiteSpace: 'nowrap', textAlign: 'center' }}>14,00,000 × సుమారు 3.4 గ్రాములు</Hd></Rv>
      </Paper></div>
  </>;
};
/** A tower of gold coins. x: its middle, base: y of its foot, h: full height in px, g: 0..1 how much of it stands. */
const Tower: React.FC<{ x: number; base: number; h: number; g: number; rx: number; seed: number }> = ({ x, base, h, g, rx, seed }) => {
  const n = Math.round(h / 13), r = seeded(seed), ry = rx * 0.2, xs = Array.from({ length: n }, () => (r() - 0.5) * 9), k = g * n;
  return <g><ellipse cx={x} cy={base + 9} rx={rx * 1.25} ry={ry * 1.25} fill="rgba(0,0,0,0.5)" />
    <path d={`M${x - rx} ${base} V${base - h} A ${rx} ${ry} 0 0 1 ${x + rx} ${base - h} V${base} A ${rx} ${ry} 0 0 1 ${x - rx} ${base}`} fill="rgba(231,178,74,0.10)" stroke="rgba(231,178,74,0.55)" strokeWidth={3} strokeDasharray="10 9" opacity={1 - clamp(g * 1.4 - 0.4)} />
    {xs.map((dx, i) => { const q = clamp(k - i); if (q <= 0) return null; const y = base - (i + 1) * 13 - (1 - easeOut(q)) * 46; return <g key={i} transform={`translate(${x + dx} ${y})`} opacity={clamp(q * 2)}><path d={`M${-rx} 0 V11 A ${rx} ${ry} 0 0 0 ${rx} 11 V0 Z`} fill="url(#s5edge)" stroke="#6b430c" strokeWidth={1.2} />{(i === n - 1 || k - i < 2) && <><ellipse rx={rx} ry={ry} fill="url(#s5top)" stroke="#8f5c0c" strokeWidth={1.5} /><ellipse rx={rx * 0.72} ry={ry * 0.72} fill="none" stroke="#a56c12" strokeWidth={2} /></>}</g>; })}</g>;
};
const TWO = [{ n: '4,760', pre: 'సుమారు', coin: 'విజయనగర నాణెం అయితే' }, { n: '21,000', pre: 'దాదాపు', coin: 'బ్రిటిష్ మ్యూజియం టంకా అయితే' }];
const Kilo: React.FC<{ i: 0 | 1; lit: number; s?: number }> = ({ i, lit, s = 118 }) => (
  <div style={{ opacity: lerp(0.4, 1, lit), textShadow: shadow, whiteSpace: 'nowrap' }}><Ui s={42} c={C.cream} w={700}>{TWO[i].coin}</Ui>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, fontFamily: FONT.head, color: lit > 0.3 ? C.goldHi : C.cream, lineHeight: 1.3 }}><span style={{ fontSize: s * 0.46 }}>{TWO[i].pre}</span><span style={{ fontSize: s }}>{TWO[i].n}</span><span style={{ fontSize: s * 0.46 }}>కిలోలు</span></div></div>
);
const weights: Scene = ({ t, d, T, on }) => {
  const a = on('small', 0.6), b = on('large', 0.6), base = 880, h2 = 640, h1 = (h2 * 3.4) / 14.98, x1 = 420, x2 = 1560, br = on('times', 0.9), swp = on('swap', 0.6), push = 1 + 0.02 * (t / d);
  return <>
    <Ground t={T} tone="teak" lx={0.75} ly={0.4} />
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${push})`, transformOrigin: '50% 60%' }}>
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp(t / 0.4) }}>
        <defs><linearGradient id="s5edge" x1="0" x2="1"><stop offset="0" stopColor="#7a4c0a" /><stop offset="0.28" stopColor="#ffdf8c" /><stop offset="0.55" stopColor="#dc9f2c" /><stop offset="1" stopColor="#6a3f07" /></linearGradient><linearGradient id="s5top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2bd" /><stop offset="0.6" stopColor="#eab63f" /><stop offset="1" stopColor="#b97b15" /></linearGradient></defs>
        <rect x={90} y={base + 4} width={1740} height={5} fill="rgba(231,178,74,0.45)" />
        {br > 0 && [1, 2, 3, 4].map((k) => { const q = clamp(br * 5 - k), y = base - h1 * k; return q > 0 && <g key={k} opacity={q}><path d={`M${k === 1 ? x1 + 190 : x2 - 240} ${y} H${x2 + 200}`} stroke="#fff3cf" strokeWidth={4} strokeDasharray="14 10" /><circle cx={x2 - 262} cy={y + h1 / 2} r={34} fill={C.turm} /><text x={x2 - 262} y={y + h1 / 2 + 15} textAnchor="middle" fontSize={46} fontWeight={800} fontFamily="Noto Serif Telugu" fill={C.ink}>{k}</text></g>; })}
        <Tower x={x1} base={base} h={h1} g={easeOut(on('small', 1.2, -0.2))} rx={165} seed={3} /><Tower x={x2} base={base} h={h2} g={smooth(on('large', 1.9, -0.5))} rx={165} seed={5} />
      </svg>
      <Box x={130} y={478}><Kilo i={0} lit={a} s={118 + 6 * Math.sin(clamp(swp) * Math.PI)} /></Box>
      <Box x={545} y={250} style={{ opacity: clamp(t / 0.4) }}><Kilo i={1} lit={b} s={118 + 6 * Math.sin(clamp(swp * 1.4 - 0.4) * Math.PI)} /></Box>
    </div>
    <Box x={104} y={146}><Tag k="own" s={48} p={clamp((t - 0.1) / 0.4)} /></Box>
    <Box x={104} y={250}><Rv p={clamp((t - 0.25) / 0.5)}><Bd s={50} c={C.cream} style={{ textShadow: shadow }}>14,00,000<br />నాణేల బరువు</Bd></Rv></Box>
    <Box x={775} y={690}><Rv p={on('times', 0.5)}><div style={{ background: C.turm, color: C.ink, fontFamily: FONT.head, fontSize: 62, lineHeight: 1.36, padding: '10px 32px 24px', borderRadius: 16, boxShadow: '0 12px 30px rgba(0,0,0,0.5)', whiteSpace: 'nowrap' }}>4 రెట్లకు పైగా తేడా</div></Rv></Box>
  </>;
};
/** The page with our sums closes itself, half over half, and lies there folded. */
const fold: Scene = ({ t, T, on }) => {
  const f1 = smooth(on('sfx_paper', 0.8, -0.3)), f2 = smooth(on('sfx_paper', 0.7, 0.45)), up = smooth(on('loan', 0.8, 0.2)), w = 1180, h = 300, ink = clamp((t - 0.35) / 0.3); // the sheet comes in empty: its numbers wait until the two stacks are gone
  const page = (top: boolean) => <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, overflow: 'hidden', backfaceVisibility: 'hidden', borderRadius: top ? '10px 10px 0 0' : '0 0 10px 10px', background: `linear-gradient(${top ? 170 : 190}deg, ${C.paper}, ${C.paper2})` }}>
    <div style={{ position: 'absolute', left: 0, top: top ? 0 : -h, width: w, height: h * 2, padding: '44px 60px', boxSizing: 'border-box', opacity: ink }}><Tag k="own" s={46} />
      <Ui s={44} w={700} style={{ marginTop: 30 }}>14,00,000 నాణేల బరువు</Ui>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 96 }}>{TWO.map((q) => <div key={q.n}><Ui s={36} c={C.inkSoft} w={700}>{q.coin}</Ui><Hd s={56} c={C.maroon} style={{ whiteSpace: 'nowrap' }}>{q.pre} {q.n} కిలోలు</Hd></div>)}</div></div></div>;
  const back = <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, backfaceVisibility: 'hidden', transform: 'rotateX(180deg)', background: `linear-gradient(20deg, #efdfba, ${C.paper2})`, borderRadius: '0 0 10px 10px' }} />;
  return <>
    <Ground t={T} tone="desk" lx={0.5} ly={0.4} />
    <div style={{ position: 'absolute', left: (W - w) / 2 + (w / 4) * f2 * lerp(1, 0.78, up), top: lerp(lerp(210, 70, f1), -30, up) + 5 * Math.sin(T), width: w, height: h * 2, perspective: 2200, transform: `scale(${lerp(1, 0.78, up)}) rotate(${lerp(-0.6, 1.2, up)}deg)`, transformOrigin: '50% 100%', opacity: clamp(t / 0.2) }}>
      <div style={{ position: 'absolute', left: 0, top: h, width: w, height: h, transformStyle: 'preserve-3d', filter: 'drop-shadow(0 26px 34px rgba(0,0,0,0.5))' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: w * (1 - f2 * 0.5), height: h, overflow: 'hidden' }}>{f1 < 1 && page(false)}{f1 >= 1 && <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, borderRadius: 10, background: `linear-gradient(20deg, #efdfba, ${C.paper2})` }} />}</div>
        {f2 > 0 && <div style={{ position: 'absolute', left: w / 2, top: 0, width: w / 2, height: h, transformOrigin: '0 50%', transform: `rotateY(${-180 * f2}deg)`, background: `linear-gradient(100deg, ${f2 > 0.5 ? '#e9d6ac' : '#efdfba'}, ${C.paper2})`, borderRadius: 10, boxShadow: '0 0 0 1px rgba(90,60,20,0.35)' }}>{f2 > 0.5 && <div style={{ position: 'absolute', left: 0, right: 0, top: '50%', height: 3, background: 'rgba(120,80,30,0.16)' }} />}{f2 > 0.5 && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'scaleX(-1)' }}><Tag k="own" s={64} /></div>}</div>}
      </div>
      {f1 < 1 && <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, transformOrigin: '50% 100%', transformStyle: 'preserve-3d', transform: `rotateX(${-180 * f1}deg)` }}>{page(true)}{back}</div>}
    </div>
    <Box x={0} y={636} w={W} style={{ textAlign: 'center' }}><Rv p={on('rup', 0.5, -0.4)}><Bd s={64} c={C.cream} style={{ textShadow: shadow }}>ఈ అప్పుకు రూపాయల్లో విలువ</Bd></Rv><Rv p={on('no', 0.5, -0.2)}><Hd s={108} c={C.goldHi} style={{ textShadow: shadow }}>మేము చూపించడం లేదు</Hd></Rv></Box>
  </>;
};

// ── p40 the coins that came in the hundi ─────────────────────────────────────────────────────────────────────────────
/** A yellow cloth, flat in the middle, in soft folds toward its edges. */
const Cloth: React.FC = () => {
  const g = React.useMemo(() => { const q = new THREE.PlaneGeometry(4.2, 3.8, 230, 200); q.rotateX(-Math.PI / 2); const p = q.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = ss(0.3, 0.8, Math.hypot(x, z * 1.2)), a = Math.atan2(z, x); p.setY(i, e * (0.008 + 0.009 * Math.sin(a * 13 + 3 * Math.hypot(x, z)) + 0.004 * Math.sin(a * 23 + 1 + x * 9))); }
    q.computeVertexNormals(); return q; }, []);
  const m = React.useMemo(() => { const c = matt(mat('velvetYellow', { repeat: [14, 12.7] }), 0.12); c.color.setRGB(1.45, 1.3, 0.75); return c; }, []);
  return <mesh geometry={g} material={m} receiveShadow castShadow />;
};
const museum: Scene = (sp) => {
  const { t, on } = sp, k = ss(0, 1, on('old', 1.4, -0.2)), R: [number, number, number] = [0.005, 0.0005, 0.185], up = ss(0, 1, on('nero', 1.2, -0.7)), c1 = on('c1', 0.35, -0.12);
  const cam = handheld(camPath([
    { t: -1, pos: [-0.3, 0.3, 0.5], look: [0.08, 0.03, 0], fov: 34 }, { t: 5, pos: [-0.02, 0.34, 0.48], look: [0.09, 0.012, 0.01] }, { t: 9.3, pos: [0.14, 0.32, 0.45], look: [0.07, 0.01, 0.03], fov: 34 },
    { t: 11.6, pos: [0.03, 0.055, 0.35], look: [-0.012, 0.0115, 0.185], fov: 24 }, { t: 16, pos: [-0.012, 0.045, 0.325], look: [-0.0145, 0.0105, 0.185], fov: 23 }], t), t, 0.08);
  return <>
    <Stage3D cam={{ ...cam, near: 0.02 }} q={0.62} shadows exposure={1.3} bg={BLACK} fog={[BLACK, mix(0.9, 0.7, k), mix(2.4, 1.35, k)]} envRot={60 + t * 7} envIntensity={mix(2.3, 1.1, k)}>
      <LampLight pos={[0.36, 0.56, 0.42]} t={t} castShadow intensity={mix(0.4, 0.05, k)} flame={false} color={KEY} flicker={0.04} />
      <pointLight position={[-0.1, 0.42, 0.5]} color="#ffe9c0" intensity={0.16 * (1 - k)} distance={2} decay={2} />
      <pointLight position={[0.05, 0.05, 0.31]} color={KEY} intensity={0.03 * k} distance={0.5} decay={2} /><pointLight position={[-0.07, 0.05, 0.13]} color="#ffbe6a" intensity={0.018 * k} distance={0.3} decay={2} />
      <Floor size={[4, 4]} mat="teak" position={[0, -0.012, 0]} receiveShadow /><Cloth />{/* the folds dip to -0.005: the floor must lie below them */}
      <group ref={paleGold}><CoinPour kind="tanka" count={210} u={clamp01((t + 1.1) / 7.2)} fall={0.07} from={[-0.05, 0.5, -0.04]} to={[-0.06, 0.001, -0.03]} />
      <CoinPour kind="varaha" count={170} u={clamp01((t + 0.3) / 7.2)} fall={0.07} from={[0.0, 0.5, -0.2]} to={[0.03, 0.001, -0.17]} /><CoinPile kind="roman" count={26} max={26} position={[-0.21, 0.001, 0.05]} /></group>
      <GoldCoin kind="roman" position={[R[0], R[1], R[2]]} tilt={mix(0, 82, up)} spin={mix(30, -4, up) + (t > 9 ? (t - 9) * 4 : 0)} />
      <GoldCoin kind="tanka" position={[0.075, 0.001, 0.13]} spin={40} /><GoldCoin kind="varaha" position={[0.12, 0.001, 0.19]} spin={10} /><Marigold position={[-0.2, 0.001, 0.17]} /><Marigold position={[-0.165, 0.001, 0.195]} color="yellow" />
      <Dust t={t} light={[0.2, 0.3, 0.2]} centre={[0, 0.2, 0]} size={[0.8, 0.4, 0.4]} count={70} mote={0.0024} reach={0.4} />
    </Stage3D>
    <Box x={0} y={0} w={W} h={H} style={{ opacity: 1 - k, background: 'linear-gradient(270deg, rgba(4,3,2,0.7) 0%, rgba(4,3,2,0.56) 24%, rgba(4,3,2,0.36) 44%, rgba(4,3,2,0.14) 62%, rgba(4,3,2,0) 82%)' }} />
    <Box x={0} y={0} w={W} h={H} style={{ opacity: k, background: 'radial-gradient(1000px 820px at 1100px 580px, rgba(4,3,2,0) 26%, rgba(4,3,2,0.72) 100%)' }} />
    <Box x={0} y={0} w={W} h={H} style={{ background: 'linear-gradient(180deg, rgba(4,3,2,0.86) 0%, rgba(4,3,2,0.6) 9%, rgba(4,3,2,0) 24%)' }} />
    <Box x={1130} y={300} w={730}>
      <Swap p={on('mus', 0.5)} out={on('old', 0.4)}><Ui s={48} c={C.cream} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>తిరుమల మ్యూజియం సేకరణ</Ui>
        <div style={{ height: 206 }}>{on('n') > 0 && <Counter to={1213} p={on('n', 1.3)} s={190} c={C.goldHi} />}</div>
        <Rv p={on('gold', 0.5, -0.3)}><Bd s={60} c={C.cream} style={{ textShadow: shadow }}>హుండీ నుంచి వచ్చిన<br />బంగారు నాణేలు</Bd></Rv></Swap></Box>
    <Box x={104} y={390} w={760}>
      <Swap p={on('old', 0.5, 0.95)}><Hd s={104} c={C.goldHi} style={{ textShadow: shadow }}>అతి పాతది</Hd><Rv p={on('nero', 0.5)}><Bd s={60} c={C.cream} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>రోమన్ చక్రవర్తి<br />నీరో కాలం</Bd></Rv></Swap>
      {c1 > 0 && <Box x={0} y={336} w={760}><Rv p={c1}><Hd s={130} style={{ textShadow: shadow, whiteSpace: 'nowrap' }}>1వ శతాబ్దం</Hd></Rv></Box>}
    </Box>
  </>;
};

const BM = 'బ్రిటిష్ మ్యూజియం సేకరణ · బంగారు రామ టంకా', ANNA = 'అన్నమయ్య సంకీర్తన "వేడుకొందామా" · సంకీర్తనల వెబ్ పేజీ, 2006';
const WT = 'విజయనగర నాణెం: వికీపీడియా · రామ టంకా: బ్రిటిష్ మ్యూజియం · బరువులు: మా లెక్క';
export const SCENES: Record<string, Scene> = { nameCoin, song, readWhere, twoSides, shelf25, shelf24, shelfPoet, nishka, worship, tanka, balance, sheet, weights, fold, museum };
export const META: Record<string, SceneMeta> = {
  nameCoin: { recon: true, src: ANNA }, song: { src: ANNA }, readWhere: { src: ANNA },
  twoSides: {},
  shelf25: { src: 'ఆనంద నిలయం (ఇంగ్లీషు) · దేవస్థానం, 2025' },
  shelf24: { nofade: true, src: 'ఎటర్నల్ గ్లోరీ ఆఫ్ తిరుమల తిరుపతి ష్రైన్ · దేవస్థానం, 2024' },
  shelfPoet: { nofade: true, src: 'తిరుపతి శ్రీ వేంకటేశ్వర (ఇంగ్లీషు), పేజీలు 358-359' },
  nishka: { recon: true, src: 'నిష్కం: నిఘంటు అర్థాలు · విజ్డమ్ లైబ్రరీ వెబ్ సైట్' },
  worship: { src: 'ద్రవ్యపరీక్ష, 1318 · ఇంగ్లీషు అనువాదం' },
  tanka: { recon: true, src: BM },
  balance: { recon: true, src: 'భవిష్యోత్తర పురాణ భాగం, అధ్యాయం 11 · దేవస్థానం సంస్కృత ముద్రణలు, 1960, 1991' },
  sheet: { src: WT }, weights: { src: WT }, fold: { src: WT },
  museum: { recon: true, src: 'దేవస్థానం ప్రకటన, 2013 అక్టోబరు 7 · మ్యూజియం నాణేల సూచిక' },
};
