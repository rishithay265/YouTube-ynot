// Sthuthi Securities Instagram Reels (1080x1920, 30 fps). One generic composition driven by
// public/sthuthi/<id>/timeline.json, written by sthuthi-instagram/tools/build_reel.py: scenes (keyframe image + camera
// move + overlay effects), caption lines with exact voice timings, and the mixed audio.
import React from 'react';
import {
  AbsoluteFill, Audio, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing, CalculateMetadataFunction,
  OffthreadVideo, Sequence, Freeze,
} from 'remotion';
import { loadFont as loadSchibsted } from '@remotion/google-fonts/SchibstedGrotesk';
import { loadFont as loadJB } from '@remotion/google-fonts/JetBrainsMono';

loadSchibsted('normal', { weights: ['600', '700', '800', '900'], subsets: ['latin'] });
loadJB('normal', { weights: ['500', '700'], subsets: ['latin'] });

export const C = { green: '#013F1D', glow: '#22C55E', base: '#0B0F14', grey: '#6B7280', fur: '#E5E7EB', hi: '#F9FAFB', amber: '#F59E0B' };
const HEAD = 'Schibsted Grotesk';
const MONO = 'JetBrains Mono';
const FPS = 30;

type Caption = { text: string; start: number; end: number; scene: number; fx?: string | null };
type Scene = {
  img?: string; video?: string; videoStart?: number; card?: boolean; move?: string; fx?: string[]; start: number; end: number;
  label?: string; focus?: [number, number]; target?: [number, number];
  clipDur?: number; screen?: string; page?: string; from?: [number, number, number]; to?: [number, number, number];
  box?: [number, number, number, number]; step?: [string, string]; note?: string; drop?: number;
};
export type Timeline = { id: string; title: string; duration: number; captions: Caption[]; scenes: Scene[] };
export type ReelProps = { id: string; timeline?: Timeline };

export const reelMetadata: CalculateMetadataFunction<ReelProps> = async ({ props }) => {
  const tl: Timeline = await fetch(staticFile(`sthuthi/${props.id}/timeline.json`)).then((r) => r.json());
  return { durationInFrames: Math.ceil(tl.duration * FPS), props: { ...props, timeline: tl } };
};

// deterministic pseudo-random
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- camera moves on the keyframe ----------
function camera(move: string | undefined, p: number) {
  const e = Easing.bezier(0.33, 0, 0.2, 1)(p);
  switch (move) {
    case 'pushGoggles': return { s: interpolate(e, [0, 1], [1.04, 1.2]), ox: 0.58, oy: 0.34, ty: 0 };
    case 'rise': return { s: interpolate(e, [0, 1], [1.1, 1.03]), ox: 0.5, oy: 0.6, ty: interpolate(e, [0, 1], [50, 0]) };
    case 'pullback': return { s: interpolate(e, [0, 1], [1.18, 1.02]), ox: 0.5, oy: 0.5, ty: 0 };
    case 'panLeft': return { s: 1.12, ox: interpolate(e, [0, 1], [0.62, 0.38]), oy: 0.5, ty: 0 };
    case 'still': return { s: 1.02, ox: 0.5, oy: 0.5, ty: 0 };
    default: return { s: interpolate(e, [0, 1], [1.0, 1.1]), ox: 0.5, oy: 0.62, ty: 0 };   // push
  }
}
// where a normalised image point lands on screen after the camera move
const project = (cam: ReturnType<typeof camera>, x: number, y: number) => ({
  x: (cam.ox + (x - cam.ox) * cam.s) * 1080, y: (cam.oy + (y - cam.oy) * cam.s) * 1920 + cam.ty,
});

// ---------- overlay effects ----------
const Circuit: React.FC<{ t: number; seed?: number }> = ({ t, seed = 1 }) => {
  const paths: string[] = [];
  for (let i = 0; i < 9; i++) {
    const y0 = 1180 + rnd(i + seed) * 650; let x = -40; let y = y0; let d = `M ${x} ${y}`;
    for (let k = 0; k < 6; k++) {
      x += 120 + rnd(i * 7 + k + seed) * 160; d += ` L ${x} ${y}`;
      const dy = (rnd(i * 13 + k + seed) - 0.5) * 220; x += Math.abs(dy) * 0.7; y += dy; d += ` L ${x} ${y}`;
    }
    paths.push(d);
  }
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, mixBlendMode: 'screen' }}>
      <defs><filter id="g1"><feGaussianBlur stdDeviation="6" /></filter></defs>
      {paths.map((d, i) => {
        const off = 2200 - ((t * 700 + rnd(i) * 1600) % 2600);
        return (
          <g key={i}>
            <path d={d} stroke={C.glow} strokeWidth={10} fill="none" strokeDasharray="90 2600" strokeDashoffset={off} filter="url(#g1)" opacity={0.85} />
            <path d={d} stroke="#B7F7CF" strokeWidth={3} fill="none" strokeDasharray="90 2600" strokeDashoffset={off} />
          </g>
        );
      })}
    </svg>
  );
};

const Particles: React.FC<{ t: number; n?: number }> = ({ t, n = 46 }) => (
  <AbsoluteFill style={{ mixBlendMode: 'screen' }}>
    {Array.from({ length: n }).map((_, i) => {
      const x = rnd(i) * 1080; const sp = 30 + rnd(i + 9) * 70; const y = 1920 - ((rnd(i + 3) * 1920 + t * sp) % 2000);
      const r = 2 + rnd(i + 5) * 5; const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (1 + rnd(i + 2) * 2) + i));
      return <div key={i} style={{ position: 'absolute', left: x + Math.sin(t + i) * 14, top: y, width: r * 2, height: r * 2, borderRadius: r,
        background: i % 9 === 0 ? C.amber : C.glow, opacity: 0.55 * tw, boxShadow: `0 0 ${r * 4}px ${i % 9 === 0 ? C.amber : C.glow}` }} />;
    })}
  </AbsoluteFill>
);

const Scan: React.FC<{ t: number }> = ({ t }) => {
  const y = ((t * 520) % 2300) - 200;
  return <div style={{ position: 'absolute', left: 0, right: 0, top: y, height: 160,
    background: `linear-gradient(180deg, rgba(34,197,94,0) 0%, rgba(34,197,94,0.10) 70%, rgba(183,247,207,0.55) 98%, rgba(34,197,94,0) 100%)`,
    mixBlendMode: 'screen' }} />;
};

const Sweep: React.FC<{ p: number }> = ({ p }) => {
  const x = interpolate(p, [0, 1], [-900, 1500]);
  return <div style={{ position: 'absolute', top: -400, left: x, width: 260, height: 2800, transform: 'rotate(18deg)',
    background: 'linear-gradient(90deg, rgba(249,250,251,0) 0%, rgba(249,250,251,0.16) 50%, rgba(249,250,251,0) 100%)', mixBlendMode: 'screen' }} />;
};

// HUD reticle that searches, then locks on a target and stamps PROVEN
const Hud: React.FC<{ x: number; y: number; t: number; lockAt: number | null }> = ({ x, y, t, lockAt }) => {
  const locked = lockAt !== null && t >= lockAt;
  const lp = lockAt === null ? 0 : interpolate(t, [lockAt, lockAt + 0.45], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const wob = locked ? 0 : 1;
  const cx = x + wob * Math.sin(t * 2.1) * 60; const cy = y + wob * Math.cos(t * 1.7) * 40;
  const R = interpolate(lp, [0, 1], [190, 120]);
  const col = C.glow;
  const stamp = lockAt === null ? 0 : interpolate(t, [lockAt + 0.35, lockAt + 0.6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
      <defs><filter id="hg"><feGaussianBlur stdDeviation="5" /></filter></defs>
      <g transform={`translate(${cx} ${cy}) rotate(${t * 40 * (1 - lp)})`} opacity={0.95}>
        {[0, 1].map((k) => (
          <g key={k} filter={k === 0 ? 'url(#hg)' : undefined}>
            <circle r={R} fill="none" stroke={col} strokeWidth={k === 0 ? 10 : 4} strokeDasharray="70 40" />
            <circle r={R * 0.55} fill="none" stroke={col} strokeWidth={k === 0 ? 8 : 3} opacity={0.8} />
            {[0, 90, 180, 270].map((a) => <line key={a} x1={0} y1={-R - 30} x2={0} y2={-R + 22} stroke={col} strokeWidth={k === 0 ? 10 : 4} transform={`rotate(${a})`} />)}
          </g>
        ))}
      </g>
      {locked && (
        <g transform={`translate(${x} ${y - R - 92}) scale(${interpolate(stamp, [0, 1], [1.4, 1])})`} opacity={stamp}>
          <rect x={-150} y={-44} width={300} height={78} rx={14} fill={C.base} stroke={col} strokeWidth={4} />
          <text x={0} y={10} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={40} fill={col} letterSpacing={4}>PROVEN ✓</text>
        </g>
      )}
    </svg>
  );
};

// ---------- kinetic captions ----------
function words(text: string) {
  const out: { w: string; hi: boolean }[] = []; let hi = false;
  for (const tok of text.split(/(\*)/)) {
    if (tok === '*') { hi = !hi; continue; }
    for (const w of tok.split(/\s+/).filter(Boolean)) out.push({ w, hi });
  }
  return out;
}

const CaptionLine: React.FC<{ c: Caption; next: number; t: number; y: number; size?: number; plate?: boolean }> = ({ c, next, t, y, size = 80, plate = true }) => {
  const { fps } = useVideoConfig();
  const ws = words(c.text); const total = ws.reduce((s, w) => s + w.w.length + 1, 0);
  const dur = Math.max(0.3, c.end - c.start);
  let acc = 0;
  const out = interpolate(t, [next - 0.18, next], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (t < c.start - 0.05 || t > next) return null;
  return (
    <div style={{ position: 'absolute', left: 50, right: 50, top: y, display: 'flex', justifyContent: 'center', opacity: out, transform: `translateY(${(1 - out) * -24}px)` }}>
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 20px', maxWidth: 940, padding: plate ? '18px 34px 24px' : 0,
      borderRadius: 30, background: plate ? `rgba(11,15,20,${0.58 * Math.min(1, (t - c.start + 0.05) * 5)})` : undefined,
      backdropFilter: plate ? 'blur(10px)' : undefined, border: plate ? '1.5px solid rgba(34,197,94,0.22)' : undefined }}>
      {ws.map((w, i) => {
        const at = c.start + (acc / total) * dur * 0.92; acc += w.w.length + 1;
        const f = (t - at) * fps;
        const sp = spring({ frame: f, fps, config: { damping: 14, stiffness: 170, mass: 0.6 } });
        return (
          <span key={i} style={{ fontFamily: HEAD, fontWeight: 800, fontSize: size, lineHeight: 1.12, letterSpacing: -1.5,
            color: w.hi ? C.glow : C.hi, opacity: f < 0 ? 0 : Math.min(1, sp * 1.4),
            transform: `translateY(${(1 - sp) * 46}px) scale(${0.92 + 0.08 * sp})`, display: 'inline-block',
            filter: `blur(${Math.max(0, (1 - sp) * 6)}px)`,
            textShadow: w.hi ? `0 0 28px rgba(34,197,94,0.55), 0 4px 18px rgba(11,15,20,0.9)` : '0 4px 18px rgba(11,15,20,0.95), 0 2px 4px rgba(11,15,20,0.9)' }}>
            {w.w}
          </span>
        );
      })}
    </div>
    </div>
  );
};

// ---------- end card ----------
const EndCard: React.FC<{ t: number; t0: number; tagline?: Caption }> = ({ t, t0, tagline }) => {
  const lt = t - t0;
  const wipe = interpolate(lt, [0.15, 1.1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const glow = 0.5 + 0.5 * Math.sin(lt * 2);
  const url = interpolate(lt, [1.3, 1.8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: C.base }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 46%, rgba(34,197,94,${0.16 + 0.06 * glow}) 0%, rgba(1,63,29,0.35) 32%, rgba(11,15,20,0) 62%)` }} />
      <Circuit t={t} seed={5} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 700, display: 'flex', justifyContent: 'center' }}>
        <div style={{ position: 'relative', width: 800, height: 230, overflow: 'hidden', clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)` }}>
          <Img src={staticFile('sthuthi/logo-light.png')} style={{ width: 800 }} />
        </div>
        <div style={{ position: 'absolute', top: -10, left: 140 + wipe * 800, width: 6, height: 250, background: C.glow,
          boxShadow: `0 0 30px ${C.glow}`, opacity: wipe > 0 && wipe < 1 ? 1 : 0 }} />
      </div>
      {tagline && <CaptionLine c={tagline} next={999} t={t} y={1000} size={74} plate={false} />}
      <div style={{ position: 'absolute', left: 0, right: 0, top: tagline && tagline.text.replace(/\*/g, '').length > 30 ? 1260 : 1170, textAlign: 'center', fontFamily: MONO, fontWeight: 500, fontSize: 38,
        color: C.fur, opacity: url, letterSpacing: 1 }}>securities.sthuthi-tech.com</div>
    </AbsoluteFill>
  );
};

// ---------- the Reel ----------
// ---------- AI video clip, slowed to fit its scene, then held on its last frame ----------
const SceneVideo: React.FC<{ s: Scene }> = ({ s }) => {
  const dur = s.end - s.start; const clip = s.clipDur ?? 5;
  const rate = Math.max(0.45, Math.min(1, (clip - 0.1) / dur));
  const holdAt = Math.floor(((clip - 0.2) / rate) * FPS);
  return (
    <Sequence from={Math.round(s.start * FPS)} layout="none">
      <Freeze frame={holdAt} active={(f) => f >= holdAt}>
        <OffthreadVideo src={staticFile(`sthuthi/${s.video}`)} playbackRate={rate} muted
          style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </Freeze>
    </Sequence>
  );
};

// ---------- real product screen in a glowing panel: eased zoom from -> to, highlight box, PROVEN stamp ----------
const PW = 1000, PH = 850, PX = 40, PY = 650;
const ScreenPanel: React.FC<{ s: Scene; lt: number; p: number; lockAt: number | null }> = ({ s, lt, p, lockAt }) => {
  const e = Easing.inOut(Easing.cubic)(p);
  const a = s.from!, b = s.to!;
  const x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e, vw = Math.exp(Math.log(a[2]) + (Math.log(b[2]) - Math.log(a[2])) * e);
  const sc = PW / vw, iw = 1920 * sc, ih = 1080 * sc;
  const left = PW / 2 - x * iw, top = PH / 2 - y * ih;
  const inn = interpolate(lt, [0, 0.45], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const bx = s.box; const bIn = interpolate(lt, [0.6, 1.0], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.6)) });
  const pulse = 0.65 + 0.35 * Math.sin(lt * 5);
  const lk = lockAt != null ? interpolate(lt, [lockAt, lockAt + 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(2)) }) : 0;
  let boxEl = null, stamp = null;
  if (bx) {
    const w = bx[2] * iw, h = bx[3] * ih, cx = left + bx[0] * iw, cy = top + bx[1] * ih;
    boxEl = <div style={{ position: 'absolute', left: cx - w / 2 - 10, top: cy - h / 2 - 8, width: w + 20, height: h + 16, borderRadius: 14,
      border: `4px solid ${C.glow}`, boxShadow: `0 0 ${24 * pulse}px ${C.glow}, inset 0 0 18px rgba(34,197,94,0.25)`,
      opacity: bIn, transform: `scale(${0.85 + 0.15 * bIn})` }} />;
    if (lk > 0) stamp = <div style={{ position: 'absolute', left: Math.min(PW - 300, cx + w / 2 - 250), top: Math.max(20, cy - h / 2 - 78),
      padding: '10px 22px', borderRadius: 12, background: C.base, border: `3px solid ${C.glow}`, fontFamily: MONO, fontWeight: 700, fontSize: 36,
      color: C.glow, letterSpacing: 3, transform: `scale(${lk}) rotate(-3deg)`, boxShadow: `0 0 30px ${C.glow}` }}>PROVEN ✓</div>;
  }
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 55%, rgba(1,63,29,0.9) 0%, ${C.base} 62%)` }} />
      <Circuit t={lt} seed={3} />
      <div style={{ position: 'absolute', left: PX, top: PY, width: PW, height: PH, borderRadius: 30, overflow: 'hidden',
        border: '2px solid rgba(34,197,94,0.55)', boxShadow: '0 30px 90px rgba(0,0,0,0.6), 0 0 60px rgba(34,197,94,0.18)', background: C.base,
        opacity: inn, transform: `translateY(${(1 - inn) * 40}px) scale(${0.96 + 0.04 * inn})` }}>
        <Img src={staticFile(`sthuthi/${s.screen}`)} style={{ position: 'absolute', left, top, width: iw, height: ih }} />
        {boxEl}{stamp}
        <div style={{ position: 'absolute', inset: 0, boxShadow: 'inset 0 0 80px rgba(11,15,20,0.75)', borderRadius: 30, pointerEvents: 'none' }} />
      </div>
      {s.label && <div style={{ position: 'absolute', left: PX + 26, top: PY + PH - 70, padding: '8px 18px', borderRadius: 10, background: 'rgba(11,15,20,0.88)',
        border: `2px solid ${C.glow}`, fontFamily: MONO, fontSize: 28, fontWeight: 500, color: C.fur, letterSpacing: 1, opacity: inn,
        display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ width: 12, height: 12, borderRadius: 6, background: C.glow, boxShadow: `0 0 10px ${C.glow}` }} />{s.label}</div>}
    </AbsoluteFill>
  );
};

// ---------- a guide page shown as a floating card ----------
const PageCard: React.FC<{ s: Scene; lt: number; p: number }> = ({ s, lt, p }) => {
  const inn = interpolate(lt, [0, 0.5], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 55%, rgba(1,63,29,0.95) 0%, ${C.base} 65%)` }} />
      <Circuit t={lt} seed={5} /><Particles t={lt} n={30} />
      <div style={{ position: 'absolute', left: 140, top: 690, width: 800, height: 810, display: 'flex', justifyContent: 'center', alignItems: 'flex-start',
        opacity: inn, transform: `translateY(${(1 - inn) * 60}px) scale(${1 + 0.05 * p}) rotate(${-2 + 2 * p}deg)` }}>
        <Img src={staticFile(`sthuthi/${s.page}`)} style={{ maxWidth: 800, maxHeight: 810, borderRadius: 18,
          boxShadow: '0 40px 100px rgba(0,0,0,0.65), 0 0 70px rgba(34,197,94,0.25)', border: '2px solid rgba(34,197,94,0.5)' }} />
      </div>
      {s.label && <div style={{ position: 'absolute', left: 110, top: 660, padding: '8px 18px', borderRadius: 10, background: C.base,
        border: `2px solid ${C.glow}`, fontFamily: MONO, fontSize: 28, fontWeight: 700, color: C.glow, letterSpacing: 2, opacity: inn }}>{s.label}</div>}
    </AbsoluteFill>
  );
};

// ---------- step badge (bottom-left) and small footnote ----------
const StepBadge: React.FC<{ n: string; name: string; lt: number }> = ({ n, name, lt }) => {
  const { fps } = useVideoConfig();
  const k = spring({ frame: Math.round(lt * fps) - 6, fps, config: { damping: 14, mass: 0.7 } });
  return (
    <div style={{ position: 'absolute', left: 60, top: 1250, display: 'flex', alignItems: 'center', gap: 26, padding: '18px 34px 18px 26px',
      borderRadius: 26, background: 'rgba(11,15,20,0.78)', border: '2px solid rgba(34,197,94,0.45)', backdropFilter: 'blur(10px)',
      transform: `translateX(${(1 - k) * -80}px)`, opacity: k }}>
      <div style={{ fontFamily: MONO, fontWeight: 800, fontSize: 104, color: C.glow, lineHeight: 1, textShadow: `0 0 30px rgba(34,197,94,0.6)` }}>{n}</div>
      <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 84, color: C.hi, letterSpacing: -2 }}>{name}</div>
    </div>
  );
};
const Note: React.FC<{ text: string; lt: number }> = ({ text, lt }) => (
  <div style={{ position: 'absolute', left: 60, right: 60, top: 1430, textAlign: 'center', fontFamily: MONO, fontSize: 34, color: C.fur,
    opacity: interpolate(lt, [0.6, 1.1], [0, 0.9], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
    <span style={{ background: 'rgba(11,15,20,0.75)', padding: '8px 16px', borderRadius: 10 }}>{text}</span></div>
);

export const SthuthiReel: React.FC<ReelProps> = ({ timeline }) => {
  const frame = useCurrentFrame();
  if (!timeline) return null;
  const t = frame / FPS;
  const { scenes, captions } = timeline;
  const si = Math.max(0, scenes.findIndex((s) => t >= s.start && t < s.end));
  const endIdx = scenes.findIndex((s) => (s as any).card === true);
  const sceneOf = (i: number) => scenes[i];

  const renderScene = (i: number) => {
    const s = sceneOf(i);
    if ((s as any).card) return null;
    const p = interpolate(t, [s.start, s.end], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const cam0 = camera(s.move, p); const cam = s.focus ? { ...cam0, ox: s.focus[0], oy: s.focus[1] } : cam0;
    const lt = t - s.start;
    const lockCap = captions.find((c) => c.scene === i && c.fx === 'lock');
    const drop = s.drop ?? 0;
    const tgt0 = s.target ? project(cam, s.target[0], s.target[1]) : null;
    const tgt = tgt0 ? { ...tgt0, y: tgt0.y + drop } : null;
    if (s.screen) return <AbsoluteFill key={i}><ScreenPanel s={s} lt={lt} p={p} lockAt={lockCap ? lockCap.start - s.start + 0.3 : null} /></AbsoluteFill>;
    if (s.page) return <AbsoluteFill key={i}><PageCard s={s} lt={lt} p={p} /></AbsoluteFill>;
    return (
      <AbsoluteFill key={i}>
        <AbsoluteFill style={drop ? { transform: `translateY(${drop}px)`, WebkitMaskImage: 'linear-gradient(to bottom, transparent 0px, black 260px)', maskImage: 'linear-gradient(to bottom, transparent 0px, black 260px)' } : {}}>
          <AbsoluteFill style={{ transform: `translateY(${cam.ty}px) scale(${cam.s})`, transformOrigin: `${cam.ox * 100}% ${cam.oy * 100}%` }}>
            {s.img && <Img src={staticFile(`sthuthi/${s.img}`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
            {s.video && <SceneVideo s={s} />}
          </AbsoluteFill>
        </AbsoluteFill>
        {s.fx?.includes('circuit') && <Circuit t={lt} />}
        {s.fx?.includes('scan') && <Scan t={lt} />}
        {s.fx?.includes('particles') && <Particles t={lt} />}
        {s.fx?.includes('sweep') && <Sweep p={interpolate(lt, [0.3, 1.6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} />}
        {s.fx?.includes('hud') && tgt && <Hud x={tgt.x} y={tgt.y} t={lt} lockAt={lockCap ? lockCap.start - s.start + 0.25 : null} />}
        {s.step && <StepBadge n={s.step[0]} name={s.step[1]} lt={lt} />}
        {s.note && <Note text={s.note} lt={lt} />}
        {s.label && <div style={{ position: 'absolute', left: 60, top: 1430, padding: '10px 22px', borderRadius: 12, background: 'rgba(11,15,20,0.82)',
          border: `2px solid ${C.glow}`, fontFamily: MONO, fontSize: 30, color: C.fur, letterSpacing: 1 }}>{s.label}</div>}
      </AbsoluteFill>
    );
  };

  // transition: a bright scan line wipes the next scene in over 0.4 s
  const cur = sceneOf(si);
  const prevIdx = si - 1;
  const tp = interpolate(t, [cur.start, cur.start + 0.4], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const isEnd = si === endIdx;
  const tagline = isEnd ? captions.filter((c) => c.scene === si).slice(-1)[0] : undefined;
  const capsHere = captions.filter((c) => c.scene !== endIdx);

  return (
    <AbsoluteFill style={{ background: C.base, overflow: 'hidden' }}>
      {prevIdx >= 0 && tp < 1 && !(sceneOf(prevIdx) as any).card && renderScene(prevIdx)}
      <AbsoluteFill style={{ clipPath: prevIdx >= 0 ? `inset(0 0 ${(1 - tp) * 100}% 0)` : undefined }}>
        {isEnd ? <EndCard t={t} t0={cur.start} tagline={tagline} /> : renderScene(si)}
      </AbsoluteFill>
      {prevIdx >= 0 && tp > 0 && tp < 1 && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: tp * 1920 - 4, height: 8, background: '#B7F7CF', boxShadow: `0 0 40px 12px ${C.glow}` }} />
      )}
      {/* readability: soft dark band behind the caption zone, and a light vignette */}
      {!isEnd && <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(11,15,20,0.55) 0%, rgba(11,15,20,0.0) 36%, rgba(11,15,20,0) 75%, rgba(11,15,20,0.35) 100%)' }} />}
      {!isEnd && capsHere.map((c, i) => {
        const nx = captions[captions.indexOf(c) + 1];
        return <CaptionLine key={i} c={c} next={nx ? Math.min(nx.start, scenes[endIdx]?.start ?? 999) : 999} t={t} y={250} />;
      })}
      {!isEnd && <Img src={staticFile('sthuthi/logo-mark-1024-transparent.png')} style={{ position: 'absolute', right: 56, top: 120, width: 84, opacity: 0.85 }} />}
      <Audio src={staticFile(`sthuthi/${timeline.id}/mix.wav`)} />
    </AbsoluteFill>
  );
};

// ---------- Reel cover (1080x1920; title sits inside the 3:4 grid crop) ----------
export type CoverProps = { img: string; kicker: string; title: string; focus?: [number, number]; zoom?: number; shift?: number };
export const SthuthiCover: React.FC<CoverProps> = ({ img, kicker, title, focus = [0.5, 0.6], zoom = 1.04, shift = 0 }) => {
  const words = title.split(' ');
  return (
    <AbsoluteFill style={{ background: C.base }}>
      <Img src={staticFile(`sthuthi/${img}`)} style={{ width: '100%', height: '100%', objectFit: 'cover',
        transform: `translateY(${shift}px) scale(${zoom})`, transformOrigin: `${focus[0] * 100}% ${focus[1] * 100}%` }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(11,15,20,0.92) 0%, rgba(11,15,20,0.55) 30%, rgba(11,15,20,0) 48%, rgba(11,15,20,0) 80%, rgba(11,15,20,0.7) 100%)' }} />
      <div style={{ position: 'absolute', left: 80, right: 80, top: 330 }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14, padding: '10px 22px', borderRadius: 999,
          border: `2px solid ${C.glow}`, background: 'rgba(1,63,29,0.55)', fontFamily: MONO, fontWeight: 700, fontSize: 32, color: C.glow, letterSpacing: 4 }}>
          <span style={{ width: 14, height: 14, borderRadius: 7, background: C.glow, boxShadow: `0 0 14px ${C.glow}` }} />{kicker}
        </div>
        <div style={{ marginTop: 30, fontFamily: HEAD, fontWeight: 800, fontSize: 150, lineHeight: 0.98, letterSpacing: -5, color: C.hi,
          textShadow: '0 6px 30px rgba(0,0,0,0.6)' }}>
          {words.map((w, i) => <span key={i} style={{ color: i === words.length - 1 ? C.glow : C.hi }}>{w}{i < words.length - 1 ? ' ' : ''}</span>)}
        </div>
        <div style={{ marginTop: 26, width: 180, height: 8, borderRadius: 4, background: C.glow, boxShadow: `0 0 24px ${C.glow}` }} />
      </div>
      <Img src={staticFile('sthuthi/logo-mark-1024-transparent.png')} style={{ position: 'absolute', right: 70, top: 250, width: 96, opacity: 0.9 }} />
    </AbsoluteFill>
  );
};
