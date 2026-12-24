import React from 'react';
import { Img, staticFile } from 'remotion';
import { loadFont } from '@remotion/fonts';
import FONTS from './fonts.json';

// The look of "ఆరో తలుపు": painted stills, cream paper cards, three claim tags (in the record / belief / not known),
// and a source strip under everything that is quoted. All type is Telugu first.
// Fonts load from public/padmanabha/fonts (fetched once by research/padmanabha/fonts.mjs), so a render needs no network.

for (const f of FONTS as { family: string; style: string; weight: string; file: string; unicodeRange: string }[]) {
  loadFont({ family: f.family, url: staticFile(`padmanabha/fonts/${f.file}`), weight: f.weight, style: f.style, unicodeRange: f.unicodeRange });
}

export const W = 1920, H = 1080, FPS = 30;
export const FONT = {
  head: "'Ramabhadra', 'Anek Telugu', sans-serif",
  body: "'Noto Serif Telugu', serif",
  ui: "'Anek Telugu', sans-serif",
  en: "'Cormorant Garamond', serif",
};
export const C = {
  paper: '#F7ECD4', paper2: '#EEDDBB', ink: '#2A1A0E', inkSoft: 'rgba(42,26,14,0.66)', line: 'rgba(42,26,14,0.22)',
  red: '#B3261E', redDeep: '#7E1710', gold: '#E7B24A', goldHi: '#FFD98A', teak: '#1B110A',
  rec: '#1F6B4A', bel: '#D07A1E', unk: '#56687A', cream: '#FFF6E2', marker: 'rgba(255,205,70,0.62)',
};

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => { const c = clamp(x); return c * c * (3 - 2 * c); };
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const backOut = (x: number) => { const c = clamp(x) - 1; return 1 + c * c * (2.2 * c + 1.2); };

/** A painting, placed so that focus (fx, fy in 0..1) sits at the frame centre at zoom z. */
export const Painting: React.FC<{ id: string; fx: number; fy: number; z: number; o?: number }> = ({ id, fx, fy, z, o = 1 }) => {
  const w = W * z, h = H * z;
  const x = clamp(W / 2 - fx * w, W - w, 0), y = clamp(H / 2 - fy * h, H - h, 0);
  return <Img src={staticFile(`padmanabha/${id}.jpg`)} style={{ position: 'absolute', left: x, top: y, width: w, height: h, opacity: o }} />;
};

type RevealProps = { p: number; dy?: number; dx?: number; hold?: boolean; style?: React.CSSProperties; children: React.ReactNode };
/** Fade and slide in as p goes 0 → 1. With `hold`, the space is kept before it appears, so lines stacked above it do not jump. */
export const Rv: React.FC<RevealProps> = ({ p, dy = 26, dx = 0, hold, style, children }) => {
  const e = easeOut(p);
  if (p <= 0) return hold ? <div style={{ ...style, visibility: 'hidden' }}>{children}</div> : null;
  return <div style={{ opacity: clamp(p * 1.6), transform: `translate(${(1 - e) * dx}px, ${(1 - e) * dy}px)`, ...style }}>{children}</div>;
};

/** A cream paper card. */
export const Paper: React.FC<{ x: number; y: number; w: number; h?: number; p?: number; rot?: number; pad?: number | string; from?: 'R' | 'L' | 'B'; style?: React.CSSProperties; children: React.ReactNode }> = ({ x, y, w, h, p = 1, rot = 0, pad = 44, from = 'B', style, children }) => {
  if (p <= 0) return null;
  const e = easeOut(p); const d = (1 - e) * 70;
  const tr = from === 'R' ? `translate(${d}px,0)` : from === 'L' ? `translate(${-d}px,0)` : `translate(0,${d}px)`;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, padding: pad, boxSizing: 'border-box', opacity: clamp(p * 1.5),
      transform: `${tr} rotate(${rot}deg)`, borderRadius: 10,
      background: `linear-gradient(160deg, ${C.paper} 0%, ${C.paper2} 100%)`,
      boxShadow: '0 26px 60px rgba(0,0,0,0.5), 0 2px 0 rgba(255,255,255,0.5) inset', border: '1px solid rgba(90,60,20,0.35)', color: C.ink, ...style }}>
      {children}
    </div>
  );
};

/** Text presets. */
export const Hd: React.FC<{ s?: number; c?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ s = 96, c = C.cream, style, children }) => (
  <div style={{ fontFamily: FONT.head, fontSize: s, lineHeight: 1.28, color: c, ...style }}>{children}</div>
);
export const Bd: React.FC<{ s?: number; c?: string; w?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ s = 46, c = C.ink, w = 700, style, children }) => (
  <div style={{ fontFamily: FONT.body, fontWeight: w, fontSize: s, lineHeight: 1.5, color: c, ...style }}>{children}</div>
);
export const Ui: React.FC<{ s?: number; c?: string; w?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ s = 34, c = C.ink, w = 700, style, children }) => (
  <div style={{ fontFamily: FONT.ui, fontWeight: w, fontSize: s, lineHeight: 1.35, color: c, ...style }}>{children}</div>
);
export const En: React.FC<{ s?: number; c?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ s = 34, c = C.inkSoft, style, children }) => (
  <div style={{ fontFamily: FONT.en, fontStyle: 'italic', fontWeight: 600, fontSize: s, lineHeight: 1.3, color: c, ...style }}>{children}</div>
);
/** Light text for use directly on a painting. */
export const shadow = '0 3px 18px rgba(0,0,0,0.85), 0 1px 2px rgba(0,0,0,0.9)';

/** Marker-pen highlight that sweeps under its children as p goes 0 → 1. */
export const Mark: React.FC<{ p: number; c?: string; children: React.ReactNode }> = ({ p, c = C.marker, children }) => (
  <span style={{ backgroundImage: `linear-gradient(${c}, ${c})`, backgroundRepeat: 'no-repeat', backgroundSize: `${easeOut(p) * 100}% 62%`, backgroundPosition: '0 78%', padding: '0 6px', margin: '0 -6px', borderRadius: 4 }}>{children}</span>
);

export type TagKind = 'rec' | 'bel' | 'unk';
export const TAGS: Record<TagKind, { label: string; c: string }> = {
  rec: { label: 'పత్రాల్లో ఉంది', c: C.rec },
  bel: { label: 'నమ్మకం', c: C.bel },
  unk: { label: 'ఎవరికీ తెలియదు', c: C.unk },
};
/** The claim tag: every claim in the film wears one of three. */
export const Tag: React.FC<{ k: TagKind; s?: number; p?: number; label?: string; style?: React.CSSProperties }> = ({ k, s = 34, p = 1, label, style }) => {
  if (p <= 0) return null;
  const t = TAGS[k];
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: s * 0.36, background: t.c, color: '#fff', fontFamily: FONT.ui, fontWeight: 800, fontSize: s,
      padding: `${s * 0.2}px ${s * 0.6}px ${s * 0.14}px`, borderRadius: s, boxShadow: '0 6px 18px rgba(0,0,0,0.45)', border: '2px solid rgba(255,255,255,0.85)',
      opacity: clamp(p * 1.5), transform: `scale(${0.6 + 0.4 * backOut(p)})`, transformOrigin: '0% 50%', whiteSpace: 'nowrap', ...style }}>
      <span style={{ width: s * 0.42, height: s * 0.42, borderRadius: '50%', background: '#fff', display: 'inline-block', marginTop: -s * 0.08 }} />
      {label ?? t.label}
    </div>
  );
};

/** Rubber stamp. */
export const Stamp: React.FC<{ p: number; c?: string; s?: number; rot?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ p, c = C.red, s = 60, rot = -7, style, children }) => {
  if (p <= 0) return null;
  const k = 1 + (1 - easeOut(p)) * 0.9;
  return (
    <div style={{ display: 'inline-block', fontFamily: FONT.head, fontSize: s, color: c, border: `${Math.max(4, s * 0.09)}px solid ${c}`, borderRadius: 14, padding: `${s * 0.16}px ${s * 0.5}px ${s * 0.02}px`,
      transform: `rotate(${rot}deg) scale(${k})`, opacity: clamp(p * 2.2) * 0.92, background: 'rgba(255,246,226,0.9)', whiteSpace: 'nowrap', lineHeight: 1.4, ...style }}>{children}</div>
  );
};

/** A bullet row with a small coloured marker. */
export const Row: React.FC<{ p: number; c?: string; s?: number; mark?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ p, c = C.red, s = 44, mark, style, children }) => (
  <Rv p={p} dy={18} style={{ display: 'flex', gap: s * 0.5, alignItems: 'flex-start', marginBottom: s * 0.42, ...style }}>
    <div style={{ flex: 'none', marginTop: s * 0.36, minWidth: s * 0.5, fontFamily: FONT.ui, fontWeight: 800, fontSize: s * 0.9, lineHeight: 1, color: c, textAlign: 'center' }}>
      {mark ?? <span style={{ display: 'inline-block', width: s * 0.34, height: s * 0.34, background: c, borderRadius: 4, transform: 'rotate(45deg)' }} />}
    </div>
    <Bd s={s} style={{ flex: 1 }}>{children}</Bd>
  </Rv>
);

/** Small label above a heading. */
export const Kicker: React.FC<{ c?: string; s?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ c = C.red, s = 30, style, children }) => (
  <div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: s, letterSpacing: 1, color: c, marginBottom: 6, ...style }}>{children}</div>
);

/** A drawn padlock / document / question icon set, in one stroke weight. */
export const Icon: React.FC<{ k: 'lock' | 'doc' | 'book' | 'news' | 'q' | 'x' | 'ok' | 'key' | 'lamp'; s?: number; c?: string }> = ({ k, s = 64, c = C.ink }) => {
  const st = { fill: 'none', stroke: c, strokeWidth: 5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg width={s} height={s} viewBox="0 0 64 64" style={{ flex: 'none' }}>
      {k === 'lock' && <g {...st}><rect x={12} y={28} width={40} height={28} rx={5} /><path d="M20 28 V20 a12 12 0 0 1 24 0 V28" /><path d="M32 39 v8" /></g>}
      {k === 'doc' && <g {...st}><path d="M16 6 h22 l12 12 v40 h-34 z" /><path d="M38 6 v12 h12 M23 30 h20 M23 39 h20 M23 48 h13" /></g>}
      {k === 'book' && <g {...st}><path d="M32 14 c-6 -5 -16 -5 -24 -2 v40 c8 -3 18 -3 24 2 c6 -5 16 -5 24 -2 v-40 c-8 -3 -18 -3 -24 2 z M32 14 v40" /></g>}
      {k === 'news' && <g {...st}><rect x={8} y={10} width={48} height={44} rx={3} /><path d="M16 20 h32 M16 30 h14 M16 38 h14 M16 46 h14 M38 30 h10 v16 h-10 z" /></g>}
      {k === 'q' && <g {...st}><path d="M22 24 a10 10 0 1 1 15 9 c-4 2 -5 4 -5 8" /><circle cx={32} cy={51} r={1.5} fill={c} /></g>}
      {k === 'x' && <g {...st} strokeWidth={7}><path d="M16 16 L48 48 M48 16 L16 48" /></g>}
      {k === 'ok' && <g {...st} strokeWidth={7}><path d="M12 34 L26 48 L52 16" /></g>}
      {k === 'key' && <g {...st}><circle cx={20} cy={32} r={10} /><path d="M30 32 h26 M46 32 v9 M54 32 v7" /></g>}
      {k === 'lamp' && <g {...st}><path d="M32 8 c5 7 5 11 0 14 c-5 -3 -5 -7 0 -14 z" fill={c} /><path d="M14 30 h36 c0 9 -8 14 -18 14 s-18 -5 -18 -14 z M32 44 v8 M22 56 h20" /></g>}
    </svg>
  );
};
