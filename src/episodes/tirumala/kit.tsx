import React from 'react';
import { AbsoluteFill, Img, cancelRender, continueRender, delayRender, getStaticFiles, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/fonts';
import { W, H, FONT, C, clamp, lerp, smooth, easeOut, backOut, Rv, Paper, Hd, Bd, Ui, Mark, Tag, TAGS, Kicker, Icon, shadow } from '../padmanabha/kit';
import type { TagKind } from '../padmanabha/kit';

// The 2D kit of "పూరీ రత్న భాండాగారం". Everything the earlier film's kit has (fonts, palette, Paper, Tag, Stamp, Mark, …) is
// re-exported, and this file adds what this film needs: paintings with a camera move, the four-question board, the year
// ribbon, quote and document cards, counters, date stamps, lower thirds. Every component is a pure function of its props:
// pass progress values (0..1) from sp.on(...) or sp.t; nothing here reads the frame.
export * from '../padmanabha/kit';

/** Rubber stamp (this one replaces the earlier film's: a local export wins over `export *`). Without `low` it is the same stamp.
 *  low: room under the words for letters with a consonant written below the line (ద్దాం, చ్చి, ల్లో). The box grows by the same
 *  amount up and down and negative margins take the growth back, so its centre and the layout around it do not move. */
export const Stamp: React.FC<{ p: number; c?: string; s?: number; rot?: number; low?: boolean; style?: React.CSSProperties; children: React.ReactNode }> = ({ p, c = C.red, s = 60, rot = -7, low = false, style, children }) => {
  if (p <= 0) return null;
  const k = 1 + (1 - easeOut(p)) * 0.9;
  const top = low ? LOW_TOP : 0.16, bot = low ? LOW_BOT : 0.02; const grow = (top + bot - 0.18) / 2;
  return (
    <div style={{ display: 'inline-block', fontFamily: FONT.head, fontSize: s, color: c, border: `${Math.max(4, s * 0.09)}px solid ${c}`, borderRadius: 14, padding: `${s * top}px ${s * 0.5}px ${s * bot}px`,
      ...(low ? { margin: `${-s * grow}px 0` } : null),
      transform: `rotate(${rot}deg) scale(${k})`, opacity: clamp(p * 2.2) * 0.92, background: 'rgba(255,246,226,0.9)', whiteSpace: 'nowrap', lineHeight: 1.4, ...style }}>{children}</div>
  );
};
const LOW_TOP = 0.12, LOW_BOT = 0.22;  // padding of a `low` stamp, in font sizes

// Digits and Latin punctuation of the heading face. Ramabhadra's own Latin glyphs are a generic Arial-like bold (and its
// ellipsis is three dashes), so this film sets them in Noto Serif Telugu at weight 800, registered under the same family name:
// everything that uses FONT.head picks it up. The space (U+0020) stays Ramabhadra's, so Telugu word spacing and line boxes do not move.
// When two faces cover the same character the one added LAST wins, so this one waits until the padmanabha kit's face is in.
if (typeof document !== 'undefined') {
  const hold = delayRender('Heading digits (public/tirumala/fonts)');
  const latinIn = () => Array.from(document.fonts as unknown as Iterable<FontFace>).some((f) => f.family.replace(/["']/g, '') === 'Ramabhadra' && /U\+0+-0*FF\b/i.test(f.unicodeRange));
  (async () => {
    while (!latinIn()) await new Promise((r) => setTimeout(r, 10)); // if that face fails to load, the padmanabha kit cancels the render itself
    const add = (file: string, unicodeRange: string) => loadFont({
      family: 'Ramabhadra', url: staticFile(`tirumala/fonts/${file}`), weight: '400', style: 'normal', unicodeRange,
      ascentOverride: '132.65%', descentOverride: '57.11%', lineGapOverride: '0%', // Ramabhadra's own line metrics
    });
    await add('TirumalaDigits-800.woff2', 'U+0021-007E, U+00B7, U+00D7, U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026');
    await add('TirumalaSigns-800.woff2', 'U+20B9'); // the rupee sign, from Noto Serif 800 (the same design)
    continueRender(hold);
  })().catch(cancelRender);
}

/** The label every shot of the inside of the treasury carries (the shell shows it when the scene's META has recon). */
export const RECON_LABEL = 'నమూనా చిత్రం · నిజమైన ఫోటో కాదు';
export const ReconLabel = RECON_LABEL;

/** Keep all scene text inside this box (the chrome lives outside it). */
export const SAFE = { l: 56, r: 1864, t: 110, b: 960, w: 1808, h: 850 } as const;
export const DARK = 'rgba(24,14,8,0.88)';
/** Style for light text placed straight on a picture. */
export const light: React.CSSProperties = { textShadow: shadow };
const GOLD_LINE = 'rgba(231,178,74,0.7)';

/** Seeded random numbers (never Math.random in a scene): const r = seeded(7); r() -> 0..1. */
export const seeded = (seed: number) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
/** 12838 -> "12,838" · 1250000 -> "12,50,000" (Indian digit grouping). */
export const inr = (n: number) => {
  const neg = n < 0; const s = String(Math.round(Math.abs(n)));
  if (s.length <= 3) return (neg ? '-' : '') + s;
  return (neg ? '-' : '') + s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3);
};

// ---------------------------------------------------------------- small parts (the earlier film kept these in film.tsx)
/** Absolutely placed box. */
export const Box: React.FC<{ x?: number; y?: number; r?: number; b?: number; w?: number; h?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ x, y, r, b, w, h, style, children }) => (
  <div style={{ position: 'absolute', left: x, top: y, right: r, bottom: b, width: w, height: h, ...style }}>{children}</div>
);
/** A dark pill of text with a gold edge, for use on pictures. */
export const Chip: React.FC<{ p?: number; s?: number; bg?: string; c?: string; hold?: boolean; style?: React.CSSProperties; children: React.ReactNode }> = ({ p = 1, s = 36, bg = DARK, c = C.cream, hold, style, children }) => p <= 0 && !hold ? null : (
  <div style={{ visibility: p <= 0 ? 'hidden' : undefined, display: 'inline-block', fontFamily: FONT.ui, fontWeight: 700, fontSize: s, lineHeight: 1.35, color: c, background: bg, border: `1.5px solid ${GOLD_LINE}`, borderRadius: 12,
    padding: `${s * 0.3}px ${s * 0.6}px ${s * 0.18}px`, boxShadow: '0 10px 28px rgba(0,0,0,0.5)', opacity: clamp(p * 1.6), transform: `translateY(${(1 - easeOut(p)) * 22}px)`, ...style }}>{children}</div>
);
/** A paper card docked to one side of the frame (or centred). */
export const Panel: React.FC<{ p: number; side?: 'L' | 'R' | 'C'; y?: number; w?: number; h?: number; pad?: number | string; children: React.ReactNode }> = ({ p, side = 'R', y = 130, w = 840, h, pad = 46, children }) => (
  <Paper x={side === 'R' ? W - 60 - w : side === 'L' ? 60 : (W - w) / 2} y={y} w={w} h={h} p={p} pad={pad} from={side === 'R' ? 'R' : side === 'L' ? 'L' : 'B'}>{children}</Paper>
);
/** A line with a tick or a cross in front. */
export const Chk: React.FC<{ p: number; ok?: boolean; s?: number; c?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ p, ok = false, s = 42, c = C.ink, style, children }) => (
  <Rv p={p} dy={16} style={{ display: 'flex', alignItems: 'flex-start', gap: s * 0.4, marginBottom: s * 0.3, ...style }}>
    <div style={{ marginTop: s * 0.22, transform: `scale(${backOut(p)})` }}><Icon k={ok ? 'ok' : 'x'} s={s * 0.95} c={ok ? C.rec : C.red} /></div>
    <Bd s={s} c={c} style={{ flex: 1 }}>{children}</Bd>
  </Rv>
);
/** Year on the left, what happened on the right. */
export const TRow: React.FC<{ p: number; y: string; s?: number; yw?: number; c?: string; children: React.ReactNode }> = ({ p, y, s = 40, yw = 250, c = C.ink, children }) => (
  <Rv p={p} dy={16} style={{ display: 'flex', gap: 22, alignItems: 'baseline', marginBottom: s * 0.4 }}>
    <div style={{ flex: 'none', width: yw, fontFamily: FONT.head, fontSize: s * 1.12, color: C.red, lineHeight: 1.3 }}>{y}</div>
    <Bd s={s} c={c} style={{ flex: 1 }}>{children}</Bd>
  </Rv>
);
export const Sub: React.FC<{ s?: number; c?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ s = 30, c = C.inkSoft, style, children }) => <Ui s={s} c={c} w={500} style={style}>{children}</Ui>;
/** A thin rule that draws from the left as p goes 0 -> 1. */
export const Rule: React.FC<{ p?: number; m?: number; c?: string }> = ({ p = 1, m = 22, c = C.line }) => <div style={{ height: 2, background: c, margin: `${m}px 0`, width: `${easeOut(p) * 100}%` }} />;
/** Dev aid: draws the safe area. Remove before you finish a scene. */
export const SafeGuide: React.FC = () => (
  <div style={{ position: 'absolute', left: SAFE.l, top: SAFE.t, width: SAFE.w, height: SAFE.h, border: '2px dashed rgba(0,255,220,0.8)', boxSizing: 'border-box', pointerEvents: 'none' }} />
);

// ---------------------------------------------------------------- backgrounds
export const ART_IDS = ['01_temple_dawn', '02_towel_team', '03_snake_team', '04_record_room', '06_gajapati', '07_elephants', '08_palm_leaf', '09_rath', '10_court', '11_radar_team', '12_repair', '13_count_table', '14_jeweller', '15_town_sea'] as const;
export type ArtId = (typeof ART_IDS)[number];
/** A camera position on a painting: [fx, fy, zoom]. (fx, fy) in 0..1 is the point of the painting placed at the centre of the
 *  frame; zoom 1 shows the whole painting, 2 shows half its width. The picture never leaves the frame edges. */
export type Cam = [number, number, number];
const artFile = (id: string) => `tirumala/art/${id}.jpg`;
/** True when public/tirumala/art/<id>.jpg exists in this bundle. */
export const hasArt = (id: string) => { try { return getStaticFiles().some((f) => f.name === artFile(id)); } catch { return false; } };
const G = 'rgba(18,10,5,';

type ArtProps = {
  id: ArtId | (string & {});
  /** camera at u = 0 (default: the whole painting) */ from?: Cam;
  /** camera at u = 1 (default: same as from, no move) */ to?: Cam;
  /** 0..1 along the move, usually t / d */ u?: number;
  /** ease in and out instead of a constant speed */ ease?: boolean;
  /** 0..1 darkening of the whole picture (0.6 under a paper card) */ dim?: number;
  /** a dark gradient on one side so text there stays readable */ scrim?: 'L' | 'R' | 'B' | 'T';
  /** strength of the scrim, 0..1 (default 0.8) */ scrimK?: number;
  /** vignette strength 0..1 (default 0.3) */ vig?: number;
  /** opacity of the picture */ o?: number;
};
/** A painting (public/tirumala/art/<id>.jpg) filling the frame, with a slow camera move, optional dim and side scrim.
 *  A missing file never fails a render: a dark warm ground with the id written small is shown instead. */
export const Art: React.FC<ArtProps> = ({ id, from = [0.5, 0.5, 1], to, u = 0, ease, dim = 0, scrim, scrimK = 0.8, vig = 0.3, o = 1 }) => {
  const b = to ?? from; const k = ease ? smooth(u) : clamp(u);
  const fx = lerp(from[0], b[0], k), fy = lerp(from[1], b[1], k), z = Math.max(1, lerp(from[2], b[2], k));
  const x = clamp(W / 2 - fx * W * z, W - W * z, 0), y = clamp(H / 2 - fy * H * z, H - H * z, 0);
  const ok = hasArt(id);
  return (
    <AbsoluteFill style={{ background: C.teak, overflow: 'hidden' }}>
      {ok && dim < 1 && (
        <Img src={staticFile(artFile(id))} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, objectFit: 'cover', opacity: o, transformOrigin: '0 0', transform: `translate(${x}px, ${y}px) scale(${z})` }} />
      )}
      {!ok && (
        <AbsoluteFill style={{ background: `radial-gradient(${1300 * z}px ${900 * z}px at ${50 + (0.5 - fx) * 60}% ${44 + (0.5 - fy) * 60}%, #5a3b22 0%, #2c1b10 55%, ${C.teak} 100%)` }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 500, textAlign: 'center', fontFamily: FONT.ui, fontWeight: 500, fontSize: 26, color: 'rgba(255,246,226,0.32)' }}>art/{id}.jpg (not there yet)</div>
        </AbsoluteFill>
      )}
      {vig > 0 && <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 46%, ${G}0) 52%, ${G}${vig}) 100%)` }} />}
      {dim > 0 && <AbsoluteFill style={{ background: `${G}${clamp(dim)})` }} />}
      {scrim === 'R' && <AbsoluteFill style={{ background: `linear-gradient(90deg, ${G}0) 36%, ${G}${scrimK * 0.78}) 62%, ${G}${scrimK}) 100%)` }} />}
      {scrim === 'L' && <AbsoluteFill style={{ background: `linear-gradient(270deg, ${G}0) 40%, ${G}${scrimK * 0.76}) 68%, ${G}${scrimK}) 100%)` }} />}
      {scrim === 'B' && <AbsoluteFill style={{ background: `linear-gradient(180deg, ${G}${scrimK * 0.35}) 0%, ${G}0) 26%, ${G}0) 48%, ${G}${Math.min(1, scrimK * 1.08)}) 100%)` }} />}
      {scrim === 'T' && <AbsoluteFill style={{ background: `linear-gradient(0deg, ${G}0) 44%, ${G}${scrimK * 0.7}) 78%, ${G}${scrimK}) 100%)` }} />}
    </AbsoluteFill>
  );
};

const TONES = {
  teak: { a: '#3a2413', b: '#1B110A', glow: 'rgba(231,178,74,0.20)', mote: 'rgba(255,217,138,' },
  desk: { a: '#5a3a20', b: '#24150b', glow: 'rgba(255,205,120,0.24)', mote: 'rgba(255,230,170,' },
  stone: { a: '#3b3632', b: '#151210', glow: 'rgba(240,200,150,0.16)', mote: 'rgba(255,240,215,' },
  night: { a: '#1a2233', b: '#07090f', glow: 'rgba(150,180,255,0.14)', mote: 'rgba(200,220,255,' },
} as const;
/** A full-frame ground for motion-graphics scenes: dark, warm, never still (a slow drifting light and dust motes).
 *  t: seconds (pass sp.T so that it keeps drifting across beats) · tone: teak | desk | stone | night · dust: number of motes. */
export const Ground: React.FC<{ t?: number; tone?: keyof typeof TONES; dust?: number; lx?: number; ly?: number }> = ({ t = 0, tone = 'teak', dust = 36, lx = 0.3, ly = 0.3 }) => {
  const k = TONES[tone];
  const x = lx * 100 + 7 * Math.sin(t * 0.11), y = ly * 100 + 5 * Math.cos(t * 0.13);
  const motes = React.useMemo(() => { const r = seeded(91); return Array.from({ length: dust }, () => ({ x: r(), y: r(), s: 2 + r() * 4, v: 0.004 + r() * 0.01, ph: r() * 6.28, a: 0.12 + r() * 0.3 })); }, [dust]);
  return (
    <AbsoluteFill style={{ background: k.b, overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `radial-gradient(1500px 1050px at ${x}% ${y}%, ${k.a} 0%, ${k.b} 72%)` }} />
      {tone === 'desk' && <AbsoluteFill style={{ opacity: 0.16, background: 'repeating-linear-gradient(1.2deg, rgba(0,0,0,0.5) 0px, rgba(0,0,0,0) 9px, rgba(255,220,170,0.14) 17px, rgba(0,0,0,0) 30px, rgba(0,0,0,0.35) 57px)' }} />}
      <AbsoluteFill style={{ background: `radial-gradient(720px 520px at ${x + 4}% ${y - 6}%, ${k.glow} 0%, rgba(0,0,0,0) 70%)` }} />
      {motes.map((m, i) => {
        const yy = (((m.y - t * m.v) % 1) + 1) % 1; const xx = m.x + 0.012 * Math.sin(t * 0.3 + m.ph);
        return <div key={i} style={{ position: 'absolute', left: xx * W, top: yy * H, width: m.s, height: m.s, borderRadius: '50%', background: `${k.mote}${(m.a * (0.6 + 0.4 * Math.sin(t * 0.9 + m.ph))).toFixed(3)})`, filter: m.s > 4.5 ? 'blur(1.5px)' : undefined }} />;
      })}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)' }} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- the four-question board
export type QState = 'open' | 'bel' | 'off' | 'count' | 'none';
export type QKey = 'snake' | 'tunnel' | 'jewel' | 'key';
/** The four questions of the film, in board order. */
export const QUESTIONS: { k: QKey; q: string; short: string }[] = [
  { k: 'snake', q: 'పాములు కాపలా ఉన్నాయా?', short: 'పాములు' },
  { k: 'tunnel', q: 'రహస్య సొరంగం ఉందా?', short: 'సొరంగం' },
  { k: 'jewel', q: 'నగలు మాయమయ్యాయా?', short: 'నగలు' },
  { k: 'key', q: 'తాళం చెవులు ఏమయ్యాయి?', short: 'తాళం చెవులు' },
];
/** State of a question -> default status text and colour. open: not yet answered · bel: a belief · off: there is an official
 *  statement · count: the counting is still on · none: no public answer. */
export const QSTATE: Record<QState, { label: string; c: string }> = {
  open: { label: 'ప్రశ్న', c: 'rgba(255,246,226,0.10)' },
  bel: { label: 'భక్తుల నమ్మకం', c: C.bel },
  off: { label: 'అధికారుల ప్రకటన ఉంది', c: C.rec },
  count: { label: 'లెక్క ఇంకా సాగుతోంది', c: '#A8741A' },
  none: { label: 'బహిరంగ జవాబు లేదు', c: C.unk },
};
/** One row of the board. s: its state now · text: status text (default: the state's label) · note: a small second line under
 *  the question · from / fromText: the state it had before · p: 0..1 progress of the change from `from` to `s` (default 1). */
export type QRow = { s: QState; text?: string; note?: string; from?: QState; fromText?: string; p?: number };

/** Line icons for the four questions (a calm snake motif, an arch, a gem, a key) and a few more this film uses. */
export const QIcon: React.FC<{ k: QKey; s?: number; c?: string; w?: number }> = ({ k, s = 64, c = C.gold, w = 4.5 }) => {
  const st = { fill: 'none', stroke: c, strokeWidth: w, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg width={s} height={s} viewBox="0 0 64 64" style={{ flex: 'none', display: 'block' }}>
      {k === 'snake' && <g {...st} strokeWidth={w * 1.25}><path d="M5 47 C 8 31, 16 30, 20 40 C 24 50, 32 51, 35 39 C 38 27, 42 20, 49 18" /><ellipse cx={53} cy={16.5} rx={6.5} ry={4.6} transform="rotate(-18 53 16.5)" fill={c} strokeWidth={w * 0.6} /></g>}
      {k === 'tunnel' && <g {...st}><path d="M8 54 V32 a24 24 0 0 1 48 0 V54" /><path d="M21 54 V36 a11 11 0 0 1 22 0 V54" /><path d="M4 54 H60" /><path d="M32 8 V13 M14 16 l3 4 M50 16 l-3 4" /></g>}
      {k === 'jewel' && <g {...st}><path d="M10 24 L21 11 H43 L54 24 L32 55 Z" /><path d="M10 24 H54 M21 11 L27 24 L32 55 M43 11 L37 24 L32 55" /></g>}
      {k === 'key' && <g {...st} transform="rotate(-38 32 32)"><circle cx={15} cy={32} r={12.5} /><circle cx={15} cy={32} r={4} /><path d="M27.5 32 H62 M48 32 v12 M57 32 v9" /></g>}
    </svg>
  );
};

const flip = (p: number) => {                       // old face turns away, new face turns in
  const out = clamp(p / 0.42), inn = clamp((p - 0.38) / 0.5);
  return { out, inn, old: `perspective(900px) rotateX(${out * 88}deg)`, neu: `perspective(900px) rotateX(${(1 - backOut(inn)) * -88}deg)` };
};
const QStatus: React.FC<{ s: QState; text?: string; h: number; fs: number; t: number }> = ({ s, text, h, fs, t }) => {
  const d = QSTATE[s]; const open = s === 'open';
  return (
    <div style={{ position: 'absolute', inset: 0, height: h, borderRadius: h / 2, background: d.c, border: open ? '2.5px dashed rgba(231,178,74,0.75)' : '2.5px solid rgba(255,255,255,0.85)', boxSizing: 'border-box',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: fs * 0.4, boxShadow: open ? 'none' : '0 10px 26px rgba(0,0,0,0.45)', backfaceVisibility: 'hidden' }}>
      {open ? <div style={{ fontFamily: FONT.head, fontSize: fs * 1.5, color: C.gold, lineHeight: 1, marginTop: fs * 0.2 }}>?</div> : (
        <>
          {s === 'count' && <div style={{ display: 'flex', gap: fs * 0.14, marginTop: -fs * 0.06 }}>{[0, 1, 2].map((i) => <span key={i} style={{ width: fs * 0.26, height: fs * 0.26, borderRadius: '50%', background: '#fff', opacity: 0.35 + 0.65 * clamp(Math.sin(t * 3.2 - i * 0.9) * 0.5 + 0.5) }} />)}</div>}
          {s !== 'count' && <span style={{ width: fs * 0.42, height: fs * 0.42, borderRadius: '50%', background: '#fff', marginTop: -fs * 0.08 }} />}
          <div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: fs, color: '#fff', lineHeight: 1.3, whiteSpace: 'nowrap', marginTop: fs * 0.1 }}>{text ?? d.label}</div>
        </>
      )}
    </div>
  );
};

type QBoardProps = {
  /** exactly four rows, in the order of QUESTIONS */ rows: QRow[];
  /** small chips for a corner instead of the full board */ compact?: boolean;
  /** 0..1: the board arrives */ p?: number;
  /** 0..1 per row: each row arrives (default: all there) */ rp?: number[];
  /** index of the row being talked about: it is lit, the others dim */ focus?: number;
  /** seconds (sp.T): animates the dots of the "counting" state */ t?: number;
  /** full board: top-left corner and width (default centred, 1500 wide; height is 150 + 4 × 150 = 750 with the title, 630 without).
   *  compact: the point given by `anchor` (default the bottom-right corner of the safe area) */
  x?: number; y?: number; w?: number;
  /** compact only: which corner of the chip row (x, y) is */ anchor?: 'tl' | 'tr' | 'bl' | 'br';
  /** full only: heading above the rows; null for none */ title?: string | null;
};
/** The four-question board: పాములు · సొరంగం · నగలు · తాళం చెవులు. The same component in the hook (rows arrive), in the middle of
 *  the film (compact in a corner, one row changes) and in the recap (full, rows resolve one by one). */
export const QBoard: React.FC<QBoardProps> = ({ rows, compact, p = 1, rp, focus, t = 0, x, y, w = 1500, anchor = 'br', title = 'నాలుగు ప్రశ్నలు' }) => {
  if (p <= 0) return null;
  const e = easeOut(p);
  if (compact) {
    const ax = x ?? SAFE.r, ay = y ?? SAFE.b; const hgt = 60;
    return (
      <div style={{ position: 'absolute', left: anchor[1] === 'l' ? ax : undefined, right: anchor[1] === 'r' ? W - ax : undefined, top: anchor[0] === 't' ? ay : undefined, bottom: anchor[0] === 'b' ? H - ay : undefined,
        display: 'flex', gap: 10, padding: 8, borderRadius: hgt / 2 + 8, background: 'rgba(24,14,8,0.82)', border: `1.5px solid ${GOLD_LINE}`, boxShadow: '0 12px 30px rgba(0,0,0,0.5)', opacity: clamp(p * 1.5), transform: `translateY(${(1 - e) * 26}px)` }}>
        {QUESTIONS.map((q, i) => {
          const r = rows[i] ?? { s: 'open' as QState }; const rpI = rp ? rp[i] ?? 1 : 1; const cp = r.p ?? 1;
          const from = r.from ?? r.s; const changing = cp > 0 && cp < 1 && from !== r.s;
          const cur = cp >= 0.5 ? r.s : from; const pulse = changing ? Math.sin(cp * Math.PI) : 0;
          const dimmed = focus !== undefined && focus !== i;
          return (
            <div key={q.k} style={{ height: hgt, borderRadius: hgt / 2, padding: '0 20px 0 14px', display: 'flex', alignItems: 'center', gap: 8, boxSizing: 'border-box', background: QSTATE[cur].c,
              border: cur === 'open' ? '2px dashed rgba(231,178,74,0.6)' : '2px solid rgba(255,255,255,0.8)', opacity: clamp(rpI * 1.6) * (dimmed ? 0.5 : 1), transform: `scale(${(0.7 + 0.3 * backOut(rpI)) * (1 + 0.16 * pulse)})`,
              boxShadow: pulse > 0 ? `0 0 ${30 * pulse}px rgba(255,217,138,${0.8 * pulse})` : focus === i ? '0 0 0 3px rgba(255,217,138,0.9)' : 'none' }}>
              <QIcon k={q.k} s={34} c={cur === 'open' ? C.gold : '#fff'} w={5} />
              <div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: 27, color: cur === 'open' ? C.cream : '#fff', lineHeight: 1.3, whiteSpace: 'nowrap', marginTop: 4 }}>{q.short}</div>
            </div>
          );
        })}
      </div>
    );
  }
  const rowH = 150, headH = title ? 120 : 0; const bx = x ?? (W - w) / 2, by = y ?? (H - (headH + rowH * 4)) / 2 + 10;
  const chipW = Math.min(520, w * 0.35), chipH = 84;
  return (
    <div style={{ position: 'absolute', left: bx, top: by, width: w, opacity: clamp(p * 1.5), transform: `translateY(${(1 - e) * 50}px)` }}>
      {title && (
        <div style={{ height: headH, display: 'flex', alignItems: 'center', gap: 26 }}>
          <div style={{ fontFamily: FONT.head, fontSize: 76, color: C.goldHi, lineHeight: 1.2, textShadow: shadow, whiteSpace: 'nowrap', marginTop: 10 }}>{title}</div>
          <div style={{ flex: 1, height: 3, background: `linear-gradient(90deg, ${C.gold}, rgba(231,178,74,0))`, transformOrigin: '0 50%', transform: `scaleX(${e})` }} />
        </div>
      )}
      <div style={{ borderRadius: 22, background: 'linear-gradient(180deg, rgba(40,25,14,0.94), rgba(22,13,7,0.96))', border: `2px solid ${GOLD_LINE}`, boxShadow: '0 30px 80px rgba(0,0,0,0.6), 0 1px 0 rgba(255,230,170,0.25) inset', overflow: 'hidden' }}>
        {QUESTIONS.map((q, i) => {
          const r = rows[i] ?? { s: 'open' as QState }; const rpI = rp ? rp[i] ?? 1 : 1; const cp = r.p ?? 1;
          const from = r.from ?? 'open'; const changed = from !== r.s; const f = flip(changed ? cp : 1);
          const glow = changed && cp > 0 && cp < 1 ? Math.sin(cp * Math.PI) : 0; const done = changed ? clamp((cp - 0.38) / 0.4) : 1;
          const col = QSTATE[r.s].c; const dimmed = focus !== undefined && focus !== i; const lit = focus === i;
          return (
            <div key={q.k} style={{ position: 'relative', height: rowH, borderTop: i ? '1.5px solid rgba(231,178,74,0.28)' : undefined, opacity: clamp(rpI * 1.6) * (dimmed ? 0.42 : 1),
              background: lit ? 'rgba(255,217,138,0.09)' : undefined }}>
              {glow > 0 && <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg, rgba(255,217,138,${0.05 + 0.2 * glow}), rgba(255,217,138,${0.34 * glow}))` }} />}
              {r.s !== 'open' && <div style={{ position: 'absolute', left: 0, top: 0, width: 12, height: rowH * done, background: col }} />}
              <div style={{ position: 'absolute', left: 44, top: 0, height: rowH, right: chipW + 70, display: 'flex', alignItems: 'center', gap: 28, transform: `translateX(${(1 - easeOut(rpI)) * -40}px)` }}>
                <div style={{ flex: 'none', width: 62, height: 62, borderRadius: '50%', border: `3px solid ${C.gold}`, color: C.goldHi, fontFamily: FONT.ui, fontWeight: 800, fontSize: 36, lineHeight: '68px', textAlign: 'center', boxSizing: 'border-box' }}>{i + 1}</div>
                <QIcon k={q.k} s={70} c={C.gold} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: FONT.head, fontSize: (w >= 1400 ? 62 : 52) * (r.note ? 0.8 : 1), color: C.cream, lineHeight: 1.3, whiteSpace: 'nowrap', marginTop: r.note ? 2 : 10 }}>{q.q}</div>
                  {r.note && <div style={{ fontFamily: FONT.ui, fontWeight: 500, fontSize: 29, color: 'rgba(255,246,226,0.8)', lineHeight: 1.3, whiteSpace: 'nowrap', opacity: done, marginTop: 15 }}>{r.note}</div>}
                </div>
              </div>
              <div style={{ position: 'absolute', right: 40, top: (rowH - chipH) / 2, width: chipW, height: chipH, transform: `scale(${0.8 + 0.2 * backOut(rpI)})` }}>
                {changed && f.out < 1 && <div style={{ position: 'absolute', inset: 0, transform: f.old, transformOrigin: '50% 50%', opacity: 1 - f.out * 0.5 }}><QStatus s={from} text={r.fromText} h={chipH} fs={34} t={t} /></div>}
                {(!changed || f.inn > 0) && <div style={{ position: 'absolute', inset: 0, transform: changed ? f.neu : undefined, transformOrigin: '50% 50%' }}><QStatus s={r.s} text={r.text} h={chipH} fs={34} t={t} /></div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- the year ribbon
export const YEARS = [1466, 1926, 1960, 1978, 1985, 2018, 2024, 2025, 2026] as const;
export type Year = (typeof YEARS)[number];
type YearRibbonProps = {
  /** the year we are in now */ at: Year;
  /** the year the marker comes from (default: no slide) */ from?: Year;
  /** 0..1 progress of the slide from `from` to `at` */ p?: number;
  /** 0..1: the ribbon arrives */ appear?: number;
  /** top-left corner and width; the ribbon is 112 tall (default x 160, y 836, w 1600: along the bottom of the safe area) */
  x?: number; y?: number; w?: number;
  /** small text under the lit year, for example '33 ఏళ్ల తర్వాత' */ note?: string;
};
/** The year ribbon: 1466 · 1926 · 1960 · 1978 · 1985 · 2018 · 2024 · 2025 · 2026, the current year lit, and a marker that
 *  slides from one year to the next whenever the story jumps in time. */
export const YearRibbon: React.FC<YearRibbonProps> = ({ at, from, p = 1, appear = 1, x = 160, y = 836, w = 1600, note }) => {
  if (appear <= 0) return null;
  const n = YEARS.length; const ia = YEARS.indexOf(at), ifr = from === undefined ? ia : YEARS.indexOf(from);
  const pos = lerp(ifr, ia, smooth(p)); const pad = 92; const step = (w - pad * 2) / (n - 1);
  const px = (i: number) => pad + i * step; const lineY = 82; const e = easeOut(appear);
  const moving = ifr !== ia && p > 0 && p < 1 ? Math.sin(p * Math.PI) : 0;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: 112, borderRadius: 18, background: 'rgba(24,14,8,0.94)', border: `1.5px solid ${GOLD_LINE}`, boxShadow: '0 14px 36px rgba(0,0,0,0.5)',
      opacity: clamp(appear * 1.5), transform: `translateY(${(1 - e) * 40}px)` }}>
      <div style={{ position: 'absolute', left: px(0), top: lineY, width: (w - pad * 2) * e, height: 3, background: 'rgba(255,246,226,0.28)' }} />
      <div style={{ position: 'absolute', left: px(0), top: lineY, width: Math.max(0, px(pos) - px(0)) * e, height: 3, background: C.gold }} />
      {/* the scale is not even: a break mark between 1466 and 1926 */}
      <div style={{ position: 'absolute', left: (px(0) + px(1)) / 2 - 9, top: lineY - 11, width: 18, height: 25, background: 'rgb(26,16,10)', transform: 'skewX(-20deg)', borderLeft: '3px solid rgba(255,246,226,0.5)', borderRight: '3px solid rgba(255,246,226,0.5)', boxSizing: 'border-box' }} />
      {YEARS.map((yr, i) => {
        const near = clamp(1 - Math.abs(i - pos)); const past = i <= pos + 0.01; const k = smooth(near);
        return (
          <React.Fragment key={yr}>
            <div style={{ position: 'absolute', left: px(i) - 80, top: 14 - 6 * k, width: 160, textAlign: 'center', fontFamily: FONT.ui, fontWeight: 800, fontSize: lerp(31, 50, k), lineHeight: 1.2,
              color: k > 0.5 ? C.goldHi : past ? 'rgba(255,246,226,0.92)' : 'rgba(255,246,226,0.48)', textShadow: k > 0.5 ? '0 0 24px rgba(255,200,90,0.6)' : 'none', opacity: clamp(appear * 2 - i * 0.08) }}>{yr}</div>
            <div style={{ position: 'absolute', left: px(i) - 1.5, top: lineY - 7, width: 3, height: 17, borderRadius: 2, background: past ? C.gold : 'rgba(255,246,226,0.45)' }} />
          </React.Fragment>
        );
      })}
      <div style={{ position: 'absolute', left: px(pos) - 13, top: lineY - 11.5, width: 26, height: 26, background: C.goldHi, transform: `rotate(45deg) scale(${1 + 0.35 * moving})`, borderRadius: 4,
        boxShadow: `0 0 ${18 + 26 * moving}px rgba(255,205,100,0.95), 0 0 0 4px rgba(24,14,8,0.9)` }} />
      {note && <div style={{ position: 'absolute', left: px(ia) - 300, top: 122, width: 600, textAlign: 'center', opacity: clamp((p - 0.6) / 0.4) }}><span style={{ display: 'inline-block', fontFamily: FONT.ui, fontWeight: 700, fontSize: 30, lineHeight: 1.3, color: C.goldHi, background: 'rgba(24,14,8,0.94)', border: `1.5px solid ${GOLD_LINE}`, borderRadius: 24, padding: '7px 22px 2px', whiteSpace: 'nowrap' }}>{note}</span></div>}
    </div>
  );
};

// ---------------------------------------------------------------- cards
type QuoteProps = {
  /** 0..1: the card arrives */ p: number;
  /** the quoted words, exactly as the narrator says them (no quotation marks: the card draws them) */ text: string;
  /** part of `text` to sweep with the marker (default: nothing) */ hl?: string;
  /** 0..1: the marker sweep */ mark?: number;
  /** who said it, by office only (కమిటీ అధ్యక్షుడు) */ who: string;
  /** when (2024 జూలై 18) */ date?: string;
  /** claim tag shown at the top right of the card */ tag?: TagKind;
  /** other words on that tag, same colour (మాకు తెలియదు) */ tagLabel?: string;
  /** top-left corner and width (default 310, 300, 1300); the height follows the text */ x?: number; y?: number; w?: number;
  /** font size of the words (default 52) */ s?: number;
  rot?: number; from?: 'R' | 'L' | 'B';
};
/** A quote card: the words, who said them (office), the date, with a marker sweep over the words that matter.
 *  The source goes in the scene's META.src (the strip at the bottom-left). */
export const Quote: React.FC<QuoteProps> = ({ p, text, hl, mark = 0, who, date, tag, tagLabel, x = 310, y = 300, w = 1300, s = 52, rot = 0, from = 'B' }) => {
  if (p <= 0) return null;
  const i = hl ? text.indexOf(hl) : -1;
  const body = i < 0 || !hl ? text : <>{text.slice(0, i)}<Mark p={mark}>{hl}</Mark>{text.slice(i + hl.length)}</>;
  return (
    <Paper x={x} y={y} w={w} p={p} rot={rot} from={from} pad={`${s * 0.9}px ${s * 1.1}px ${s * 0.7}px ${s * 2.3}px`} style={{ borderLeft: `12px solid ${C.red}` }}>
      <div style={{ position: 'absolute', left: s * 0.55, top: s * 0.1, fontFamily: FONT.en, fontWeight: 700, fontSize: s * 4.2, lineHeight: 1, color: C.red, opacity: 0.9 }}>“</div>
      {tag && <div style={{ position: 'absolute', right: s * 0.7, top: -s * 0.42 }}><Tag k={tag} label={tagLabel} s={s * 0.62} p={clamp((p - 0.5) * 2)} /></div>}
      <Rv hold p={clamp((p - 0.25) / 0.75)} dy={14}><Bd s={s} w={700} style={{ lineHeight: 1.55 }}>{body}</Bd></Rv>
      <Rv hold p={clamp((p - 0.5) / 0.5)} dy={10} style={{ display: 'flex', alignItems: 'baseline', gap: s * 0.36, marginTop: s * 0.5, flexWrap: 'wrap' }}>
        <div style={{ width: s * 1.1, height: 4, background: C.red, alignSelf: 'center', marginTop: -s * 0.1 }} />
        <div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: s * 0.72, color: C.red, lineHeight: 1.3 }}>{who}</div>
        {date && <div style={{ fontFamily: FONT.ui, fontWeight: 500, fontSize: s * 0.64, color: C.inkSoft, lineHeight: 1.3 }}>· {date}</div>}
      </Rv>
    </Paper>
  );
};

type DocCardProps = {
  /** 0..1: the sheet arrives */ p: number;
  /** small line above the title (ఒడిశా హైకోర్టు · 2018 మార్చి 22) */ kicker?: string;
  /** heading of the document */ title: string;
  /** the lines of the document, top to bottom */ lines: React.ReactNode[];
  /** how many lines are shown: 2.5 = two lines and the third half in. Default: all */ n?: number;
  /** or one progress value per line (wins over n) */ lp?: number[];
  /** index of the line to highlight */ hl?: number;
  /** 0..1: the highlight sweep */ hlP?: number;
  /** small text at the foot of the sheet (page number, where it was published) */ foot?: string;
  /** top-left corner, width, optional fixed height (default 360, 150, 1200) */ x?: number; y?: number; w?: number; h?: number;
  /** font size of the lines (default 42) */ s?: number;
  rot?: number; from?: 'R' | 'L' | 'B';
  /** anything placed over the sheet in its own coordinates (a <Stamp>, a seal) */ children?: React.ReactNode;
};
/** A paper document: a heading, lines that come in one by one, and one line highlighted with the marker. */
export const DocCard: React.FC<DocCardProps> = ({ p, kicker, title, lines, n, lp, hl, hlP = 0, foot, x = 360, y = 150, w = 1200, h, s = 42, rot = -0.8, from = 'B', children }) => {
  if (p <= 0) return null;
  const prog = (i: number) => (lp ? lp[i] ?? 0 : n === undefined ? 1 : clamp(n - i));
  const fold = 54;
  return (
    <Paper x={x} y={y} w={w} h={h} p={p} rot={rot} from={from} pad={`${s * 0.95}px ${s * 1.3}px ${s * 0.9}px ${s * 2.1}px`}
      style={{ borderRadius: 6, background: `linear-gradient(175deg, #FBF2DC 0%, ${C.paper} 40%, ${C.paper2} 100%)`, clipPath: `polygon(0 0, calc(100% - ${fold}px) 0, 100% ${fold}px, 100% 100%, 0 100%)` }}>
      {/* margin line, punch holes and the folded corner */}
      <div style={{ position: 'absolute', left: s * 1.5, top: 0, bottom: 0, width: 3, background: 'rgba(179,38,30,0.5)' }} />
      {[0.2, 0.8].map((k) => <div key={k} style={{ position: 'absolute', left: s * 0.48, top: `${k * 100}%`, width: s * 0.5, height: s * 0.5, borderRadius: '50%', background: 'rgba(42,26,14,0.34)', boxShadow: '0 1px 0 rgba(255,255,255,0.6)' }} />)}
      <div style={{ position: 'absolute', right: 0, top: 0, width: fold, height: fold, background: 'linear-gradient(225deg, rgba(0,0,0,0) 50%, #d9c49a 50%, #efe0bf 100%)', boxShadow: '-3px 3px 6px rgba(0,0,0,0.18)' }} />
      {kicker && <Kicker s={s * 0.68} style={{ letterSpacing: 0.5 }}>{kicker}</Kicker>}
      <Hd s={s * 1.42} c={C.ink} style={{ lineHeight: 1.3 }}>{title}</Hd>
      <div style={{ height: 6, borderTop: `3px solid ${C.ink}`, borderBottom: `1.5px solid ${C.ink}`, margin: `${s * 0.16}px 0 ${s * 0.5}px`, width: `${easeOut(clamp(p * 1.3 - 0.3)) * 100}%`, opacity: 0.8 }} />
      {lines.map((ln, i) => {
        const q = prog(i); const on = hl === i;
        return (
          <div key={i} style={{ position: 'relative', borderBottom: `1.5px solid ${C.line}`, padding: `${s * 0.2}px 0 ${s * 0.08}px`, minHeight: s * 1.6, boxSizing: 'border-box' }}>
            {on && hlP > 0 && <div style={{ position: 'absolute', left: -s * 1.02, top: '50%', width: s * 0.5, height: s * 0.5, marginTop: -s * 0.25, background: C.red, clipPath: 'polygon(0 0, 100% 50%, 0 100%)', opacity: clamp(hlP * 2), transform: `translateX(${(1 - easeOut(hlP)) * -14}px)` }} />}
            <Rv p={q} dy={0} dx={-22} hold><Bd s={s} w={on ? 900 : 700} style={{ lineHeight: 1.45 }}>{on ? <Mark p={hlP}>{ln}</Mark> : ln}</Bd></Rv>
          </div>
        );
      })}
      {foot && <Sub s={s * 0.58} style={{ marginTop: s * 0.4 }}>{foot}</Sub>}
      {children}
    </Paper>
  );
};

// ---------------------------------------------------------------- numbers and dates
const Digits: React.FC<{ text: string; s: number; c: string; font?: string }> = ({ text, s, c, font = FONT.head }) => (
  <span style={{ display: 'inline-flex', fontFamily: font, fontSize: s, color: c, lineHeight: 1.1 }}>
    {text.split('').map((ch, i) => <span key={i} style={{ display: 'inline-block', width: /\d/.test(ch) ? s * 0.58 : undefined, textAlign: 'center' }}>{ch}</span>)}
  </span>
);
type CounterProps = {
  /** the value counted up to */ to: number;
  /** 0..1 progress of the count (sp.on(cue, 1.2)) */ p: number;
  /** value at p = 0 (default 0) */ from?: number;
  /** font size in px (default 180) */ s?: number;
  c?: string;
  /** text after the number, smaller (భరీలు) */ unit?: string;
  /** text before the number */ pre?: string;
  style?: React.CSSProperties;
};
/** Digits that count up to a value, with Indian digit grouping (12,838). Fixed-width digits, so the number does not shake.
 *  It is an inline block: put it in a Box, or use Stat for number + caption. */
export const Counter: React.FC<CounterProps> = ({ to, p, from = 0, s = 180, c = C.goldHi, unit, pre, style }) => {
  const v = Math.round(lerp(from, to, easeOut(p)));
  return (
    <div style={{ display: 'inline-flex', alignItems: 'baseline', gap: s * 0.14, whiteSpace: 'nowrap', ...style }}>
      {pre && <span style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: s * 0.36, color: c }}>{pre}</span>}
      <Digits text={inr(v)} s={s} c={c} />
      {unit && <span style={{ fontFamily: FONT.head, fontSize: s * 0.42, color: c, lineHeight: 1.1 }}>{unit}</span>}
    </div>
  );
};

type StatProps = {
  /** 0..1: the block arrives */ p: number;
  /** the number as text ('12,838', '3'), or a value to count up to with `count` */ n: string | number;
  /** count up from 0 while cp goes 0 -> 1 (n must be a number) */ count?: boolean;
  /** 0..1 progress of the count (default: p) */ cp?: number;
  /** text after the number (భరీలు) */ unit?: string;
  /** line under the number: what it counts */ cap: string;
  /** small line above the number */ kicker?: string;
  /** top-left corner and width (default 120, 380, 800) */ x?: number; y?: number; w?: number;
  /** size of the number in px (default 200) */ s?: number;
  /** 'light': cream and gold on a dark picture (default) · 'ink': dark on paper */ tone?: 'light' | 'ink';
  /** colour of the number */ c?: string;
  align?: 'left' | 'center' | 'right';
};
/** One big number with a caption. */
export const Stat: React.FC<StatProps> = ({ p, n, count, cp, unit, cap, kicker, x = 120, y = 380, w = 800, s = 200, tone = 'light', c, align = 'left' }) => {
  if (p <= 0) return null;
  const lt = tone === 'light'; const col = c ?? (lt ? C.goldHi : C.red); const txt = lt ? C.cream : C.ink;
  const just = align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center';
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, textAlign: align, textShadow: lt ? shadow : undefined }}>
      {kicker && <Rv p={p} dy={12}><Ui s={s * 0.19} c={lt ? C.goldHi : C.red} w={800} style={{ letterSpacing: 0.5 }}>{kicker}</Ui></Rv>}
      <div style={{ display: 'flex', justifyContent: just, opacity: clamp(p * 1.6), transform: `translateY(${(1 - easeOut(p)) * 30}px) scale(${0.92 + 0.08 * backOut(p)})`, transformOrigin: align === 'left' ? '0 80%' : align === 'right' ? '100% 80%' : '50% 80%' }}>
        {typeof n === 'number' ? <Counter to={n} p={count ? cp ?? p : 1} s={s} c={col} unit={unit} /> : (
          <div style={{ display: 'inline-flex', alignItems: 'baseline', gap: s * 0.14, whiteSpace: 'nowrap' }}>
            <span style={{ fontFamily: FONT.head, fontSize: s, color: col, lineHeight: 1.1 }}>{n}</span>
            {unit && <span style={{ fontFamily: FONT.head, fontSize: s * 0.42, color: col, lineHeight: 1.1 }}>{unit}</span>}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: just }}><div style={{ height: 4, width: `${easeOut(clamp(p * 1.4 - 0.3)) * 46}%`, background: lt ? C.gold : C.red, margin: `${s * 0.02}px 0 ${s * 0.07}px`, boxShadow: lt ? '0 2px 8px rgba(0,0,0,0.6)' : undefined }} /></div>
      <Rv p={clamp(p * 1.5 - 0.5)} dy={12}><Bd s={s * 0.23} c={txt} w={700} style={{ lineHeight: 1.4 }}>{cap}</Bd></Rv>
    </div>
  );
};

type DateStampProps = {
  /** 0..1: the date writes on */ p: number;
  /** the date, year first: '2024 జూలై 14' */ date: string;
  /** the weekday: 'ఆదివారం' */ day?: string;
  /** the clock time: 'మధ్యాహ్నం 1:28' */ time?: string;
  /** 0..1: the time arrives (default: follows p) */ pt?: number;
  /** top-left corner (default 120, 560) */ x?: number; y?: number;
  /** size of the date in px (default 150) */ s?: number;
  /** fade the whole stamp out: 1 = there, 0 = gone */ o?: number;
};
/** The big date and time stamp of a cold open: the date wipes on behind a gold cursor, the weekday and the time follow.
 *  Width: about 5.2 × s for a date like '2024 జూలై 14'; height about 2.1 × s with the time line. */
export const DateStamp: React.FC<DateStampProps> = ({ p, date, day, time, pt, x = 120, y = 560, s = 150, o = 1 }) => {
  if (p <= 0 || o <= 0) return null;
  const wipe = easeOut(clamp(p / 0.8)); const tp = pt ?? clamp((p - 0.7) / 0.3); const dp = clamp((p - 0.55) / 0.35);
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity: o, textShadow: '0 4px 26px rgba(0,0,0,0.9), 0 1px 2px rgba(0,0,0,0.9)' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: s * 0.2 }}>
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <div style={{ fontFamily: FONT.head, fontSize: s, lineHeight: 1.25, color: C.cream, whiteSpace: 'nowrap', clipPath: `inset(-20% ${(1 - wipe) * 100}% -20% -2%)`, paddingRight: s * 0.04 }}>{date}</div>
          {wipe < 1 && <div style={{ position: 'absolute', left: `${wipe * 100}%`, top: '12%', width: s * 0.045, height: '70%', background: C.goldHi, boxShadow: '0 0 22px rgba(255,205,100,0.9)' }} />}
        </div>
        {day && <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: s * 0.34, color: C.goldHi, whiteSpace: 'nowrap', opacity: dp, transform: `translateX(${(1 - easeOut(dp)) * -18}px)` }}>{day}</div>}
      </div>
      <div style={{ height: Math.max(3, s * 0.03), width: `${wipe * 100}%`, background: `linear-gradient(90deg, ${C.gold}, rgba(231,178,74,0.15))`, marginTop: -s * 0.04 }} />
      {time && (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: s * 0.12, marginTop: s * 0.12, opacity: clamp(tp * 1.6), transform: `translateY(${(1 - easeOut(tp)) * 18}px)` }}>
          <div style={{ width: s * 0.13, height: s * 0.13, borderRadius: '50%', background: C.red, boxShadow: '0 0 14px rgba(230,60,40,0.9)' }} />
          <div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: s * 0.44, color: C.cream, whiteSpace: 'nowrap', letterSpacing: 1, lineHeight: 1.3, marginTop: s * 0.05 }}>{time}</div>
        </div>
      )}
    </div>
  );
};

type LowerProps = {
  /** 0..1: the label arrives (and leaves again if you bring it back to 0) */ p: number;
  /** main line: who or what this is (పాములు పట్టే బృందం) */ title: string;
  /** second line, smaller (టార్చిలైట్లు, కట్టర్లతో) */ sub?: string;
  /** claim tag at the right end */ tag?: TagKind;
  /** other words on that tag, same colour (మాకు తెలియదు) */ tagLabel?: string;
  /** bottom-left corner (default 90, 930): the label grows upward and to the right from it */ x?: number; y?: number;
  /** size of the main line in px (default 46) */ s?: number;
};
/** A lower-third label: a dark bar with a gold edge that wipes in from the left. */
export const Lower: React.FC<LowerProps> = ({ p, title, sub, tag, tagLabel, x = 90, y = 930, s = 46 }) => {
  if (p <= 0) return null;
  const e = easeOut(p);
  return (
    <div style={{ position: 'absolute', left: x, bottom: H - y, display: 'flex', alignItems: 'stretch', opacity: clamp(p * 2), clipPath: `inset(-40px calc(${(1 - e) * 100}% - ${50 * e}px) -60px -40px)` }}>
      <div style={{ width: 10, background: C.gold, borderRadius: '5px 0 0 5px' }} />
      <div style={{ background: 'linear-gradient(90deg, rgba(24,14,8,0.94), rgba(24,14,8,0.82))', padding: `${s * 0.3}px ${s * 0.75}px ${s * 0.16}px ${s * 0.55}px`, borderRadius: '0 12px 12px 0', boxShadow: '0 14px 34px rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', gap: s * 0.6 }}>
        <div>
          <div style={{ fontFamily: FONT.head, fontSize: s, color: C.cream, lineHeight: 1.3, whiteSpace: 'nowrap' }}>{title}</div>
          {sub && <div style={{ fontFamily: FONT.ui, fontWeight: 500, fontSize: s * 0.64, color: C.goldHi, lineHeight: 1.35, whiteSpace: 'nowrap', opacity: clamp(p * 2 - 0.8), marginTop: s * 0.26, paddingBottom: s * 0.06 }}>{sub}</div>}
        </div>
        {tag && <Tag k={tag} label={tagLabel} s={s * 0.6} p={clamp(p * 2 - 0.9)} />}
      </div>
    </div>
  );
};

type CompareProps = {
  /** 0..1: the card arrives */ p: number;
  /** heading of the left and the right column */ lh: string; rh: string;
  /** colour of each heading (default green and red) */ lc?: string; rc?: string;
  /** what is in each column (use Bd, Row, Chk, Stat-like text; each column is (w - 180) / 2 wide) */ l: React.ReactNode; r: React.ReactNode;
  /** 0..1: each column's content arrives (default: with the card) */ pl?: number; pr?: number;
  /** sign in the middle of the divider: '≠', 'vs', '=' (default none) */ mid?: string;
  /** top-left corner, width, height (default 160, 170, 1600, 700) */ x?: number; y?: number; w?: number; h?: number;
};
/** Two columns with a divider: the rule and the practice, one report and another, then and now. */
export const Compare: React.FC<CompareProps> = ({ p, lh, rh, lc = C.rec, rc = C.red, l, r, pl, pr, mid, x = 160, y = 170, w = 1600, h = 700 }) => {
  if (p <= 0) return null;
  const a = pl ?? clamp(p * 1.5 - 0.5), b = pr ?? clamp(p * 1.5 - 0.5); const dv = easeOut(clamp(p * 1.4 - 0.2));
  const col = (head: string, c: string, q: number, kids: React.ReactNode, right: boolean) => (
    <div style={{ position: 'absolute', left: right ? '50%' : 0, top: 0, width: '50%', height: '100%', boxSizing: 'border-box', padding: right ? '44px 56px 40px 66px' : '44px 66px 40px 56px' }}>
      <Rv p={q} dy={16} hold><div style={{ fontFamily: FONT.head, fontSize: 56, color: c, lineHeight: 1.3 }}>{head}</div><div style={{ height: 5, background: c, width: `${easeOut(q) * 100}%`, margin: '2px 0 26px', borderRadius: 3 }} /></Rv>
      <Rv p={clamp(q * 1.4 - 0.4)} dy={18} hold>{kids}</Rv>
    </div>
  );
  return (
    <Paper x={x} y={y} w={w} h={h} p={p} pad={0}>
      {col(lh, lc, a, l, false)}
      {col(rh, rc, b, r, true)}
      <div style={{ position: 'absolute', left: '50%', top: `${50 - 44 * dv}%`, height: `${88 * dv}%`, width: 4, marginLeft: -2, background: C.gold, borderRadius: 2 }} />
      {mid && <div style={{ position: 'absolute', left: '50%', top: '50%', width: 92, height: 92, margin: '-46px 0 0 -46px', borderRadius: '50%', background: C.paper, border: `4px solid ${C.gold}`, boxSizing: 'border-box', textAlign: 'center',
        fontFamily: FONT.ui, fontWeight: 800, fontSize: 50, lineHeight: '92px', color: C.ink, transform: `scale(${backOut(clamp(p * 2 - 1))})` }}>{mid}</div>}
    </Paper>
  );
};

/** What each claim tag means, in a few words (used by Legend). */
export const TAG_NOTE: Record<TagKind, string> = { rec: 'రికార్డు, ఆదేశం, అధికారిక ప్రకటన', bel: 'భక్తుల విశ్వాసం, సంప్రదాయం', unk: 'ఆధారం బయటికి రాలేదు' };
type LegendProps = {
  /** 0..1 for the whole legend, or one value per tag [rec, bel, unk] */ p?: number | [number, number, number];
  /** top-left corner (default 120, 300) */ x?: number; y?: number;
  /** size of the tags in px (default 44) */ s?: number;
  /** 'col': one under the other, each with its meaning · 'row': the three tags side by side */ dir?: 'col' | 'row';
  /** show the meaning beside each tag (default: yes in a column, no in a row) */ notes?: boolean;
  /** this tag is lit, the others dim */ hi?: TagKind;
  /** 'light' on a dark picture (default) · 'ink' on paper */ tone?: 'light' | 'ink';
};
/** The legend of the three claim tags: పత్రాల్లో ఉంది · నమ్మకం · ఎవరికీ తెలియదు. */
export const Legend: React.FC<LegendProps> = ({ p = 1, x = 120, y = 300, s = 44, dir = 'col', notes, hi, tone = 'light' }) => {
  const ks: TagKind[] = ['rec', 'bel', 'unk']; const showNotes = notes ?? dir === 'col';
  const q = (i: number) => (typeof p === 'number' ? clamp(p * 1.6 - i * 0.3) : p[i]);
  return (
    <div style={{ position: 'absolute', left: x, top: y, display: 'flex', flexDirection: dir === 'col' ? 'column' : 'row', gap: dir === 'col' ? s * 0.7 : s * 0.8, alignItems: dir === 'col' ? 'flex-start' : 'center' }}>
      {ks.map((k, i) => (
        <div key={k} style={{ display: 'flex', alignItems: 'center', gap: s * 0.55, opacity: hi && hi !== k ? 0.4 : 1 }}>
          <Tag k={k} s={s} p={q(i)} />
          {showNotes && <Rv p={clamp(q(i) * 1.5 - 0.5)} dy={0} dx={-16} hold><div style={{ fontFamily: FONT.ui, fontWeight: 500, fontSize: s * 0.8, lineHeight: 1.3, whiteSpace: 'nowrap', color: tone === 'light' ? C.cream : C.ink, textShadow: tone === 'light' ? shadow : undefined, marginTop: s * 0.12 }}>{TAG_NOTE[k]}</div></Rv>}
        </div>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------- demo: every component, one page every 6 seconds
// research/tirumala/stills.sh src/tirumala.entry.tsx TirumalaKitDemo <outDir> 2,5.5,8,11.5,…   (page n runs from 6n to 6n + 6)
const DEMO_PAGES = 8; const PAGE = 6;
export const KIT_DEMO_LEN = DEMO_PAGES * PAGE * 30;
export const KitDemo: React.FC = () => {
  const T = useCurrentFrame() / 30; const page = Math.min(DEMO_PAGES - 1, Math.floor(T / PAGE)); const t = T - page * PAGE;
  const at = (s: number, d = 0.45) => clamp((t - s) / d);
  const name = ['QBoard (full): rows arrive, states change', 'QBoard (full): the recap', 'Art + QBoard compact + YearRibbon + Lower', 'Quote + Legend', 'DocCard + Stamp', 'DateStamp + Stat + Counter', 'Compare', 'Ground tones + Chip, Chk, TRow, Panel'][page];
  return (
    <AbsoluteFill>
      {page === 0 && <><Ground t={T} />
        <QBoard p={at(0.1, 0.6)} t={T} rp={[at(0.4), at(0.8), at(1.2), at(1.6)]} rows={[
          { s: 'off', p: at(2.4, 0.9) }, { s: 'off', p: at(3.0, 0.9) }, { s: 'count', p: at(3.6, 0.9) }, { s: 'none', p: at(4.4, 0.9) }]} /></>}
      {page === 1 && <><Ground t={T} tone="stone" />
        <QBoard t={T} title={null} focus={t > 1 && t < 4.5 ? 1 : undefined} rows={[
          { s: 'bel', text: 'భక్తుల నమ్మకం', note: '2024: లోపల పాము కనిపించలేదని అధికారులు' }, { s: 'off', from: 'open', p: at(1.2, 1.0), text: 'దాగిన ఖాళీలు లేవు', note: 'సర్వే నివేదిక బహిరంగం కాలేదు' },
          { s: 'count' }, { s: 'none' }]} /></>}
      {page === 2 && <><Art id="01_temple_dawn" from={[0.4, 0.5, 1.05]} to={[0.5, 0.45, 1.2]} u={t / PAGE} scrim="B" />
        <Lower p={at(0.3, 0.6)} title="పాములు పట్టే బృందం" sub="బయట సిద్ధంగా ఉంది" tag="rec" x={90} y={800} />
        <YearRibbon at={2018} from={1985} p={at(1.5, 1.6)} appear={at(0.2, 0.6)} y={136} note="33 ఏళ్ల తర్వాత" />
        <QBoard compact rows={[{ s: 'bel' }, { s: 'off', from: 'open', p: at(2.5, 1.0) }, { s: 'count' }, { s: 'open' }]} p={at(0.5)} focus={t > 2 ? 1 : undefined} /></>}
      {page === 3 && <><Art id="10_court" dim={0.45} from={[0.5, 0.4, 1.1]} to={[0.5, 0.4, 1.16]} u={t / PAGE} />
        <Quote p={at(0.2, 0.7)} x={120} y={170} w={1180} text="లోపలి గదిలో మాకు ఏ రహస్య సొరంగమూ కనిపించలేదు." hl="ఏ రహస్య సొరంగమూ కనిపించలేదు" mark={at(1.6, 1.0)} who="కమిటీ అధ్యక్షుడు" date="2024 జూలై 18" tag="rec" />
        <Legend p={at(2.2, 1.6)} x={120} y={640} s={40} />
        <Legend p={at(3, 1)} x={1040} y={880} s={34} dir="row" hi="bel" /></>}
      {page === 4 && <><Ground t={T} tone="desk" />
        <DocCard p={at(0.2, 0.7)} x={150} y={140} w={1120} kicker="శ్రీ జగన్నాథ ఆలయ నిబంధనలు · 1960" title="ఎప్పుడూ వాడని నగలు" n={t * 1.2 - 0.6} hl={2} hlP={at(3.6, 0.9)} foot="ఆధారం: నిబంధన 6 · ఒడిశా గెజిట్‌లో ప్రచురితం"
          lines={['రెండు తాళాలు, పైన కమిటీ ముద్ర', 'తాళం చెవులు ప్రభుత్వ ట్రెజరీలో ఉండాలి', 'ప్రభుత్వ ప్రత్యేక ఉత్తర్వు ఇస్తేనే తెరవాలి', 'ఆరు నెలల తనిఖీ వీటికి వర్తించదు']}>
          <div style={{ position: 'absolute', right: 70, bottom: 60 }}><Stamp p={at(4.6)} s={56}>బయటికి రాలేదు</Stamp></div>
        </DocCard>
        <Box x={1330} y={220} w={520}><Chk p={at(1)} ok c={C.cream}>నిబంధన: 2 తాళాలు</Chk><Chk p={at(2)} c={C.cream}>ఉన్నవి: 3 తాళాలు</Chk><div style={{ marginTop: 30 }}><Tag k="unk" p={at(3)} s={40} /></div></Box>
        {t > 5.65 && <AbsoluteFill><Ground t={T} tone="night" />
          {/* 29.8 s: plain stamp on the left, low on the right, same place; then tags with other words */}
          {[false, true].map((low) => <React.Fragment key={String(low)}>
            <Box x={low ? 1010 : 110} y={150}><Stamp p={1} s={56} rot={-4} c={C.rec} low={low}>తేదీలతో సరిచూద్దాం</Stamp></Box>
            <Box x={0} y={low ? 540 : 340} w={W} style={{ textAlign: 'center' }}><Stamp p={1} s={66} rot={-3} low={low}>పత్రికల్లో వచ్చిన రూపంలోనే చదివాం</Stamp></Box></React.Fragment>)}
          <Box x={110} y={760}><Tag k="unk" s={46} /></Box><Box x={620} y={760}><Tag k="unk" s={46} label="మాకు తెలియదు" /></Box><Box x={1130} y={760}><Tag k="unk" s={46} label="మాకు కనిపించలేదు" /></Box>
          <Lower p={1} x={110} y={980} title="విచారణ" sub="2024 జూలై 15" tag="unk" tagLabel="మాకు కనిపించలేదు" />
          <Quote p={1} x={1010} y={850} w={760} s={34} text="వార్తల్లో వెతికాం." who="మేము" tag="unk" tagLabel="మాకు తెలియదు" /></AbsoluteFill>}</>}
      {page === 5 && <><Art id="13_count_table" dim={0.35} scrim="L" />
        <DateStamp p={at(0.2, 1.1)} date="2024 జూలై 14" day="ఆదివారం" time="మధ్యాహ్నం 1:28" pt={at(1.6)} x={110} y={150} s={120} />
        <Stat p={at(2.2)} n={12838} count cp={at(2.4, 1.6)} unit="భరీలు" kicker="1978 లెక్క · బంగారం" cap="454 బంగారు వస్తువుల బరువు" x={110} y={560} w={900} />
        <Box x={1180} y={600}><Counter to={324} p={at(3, 1.2)} s={150} unit="పేజీలు" /></Box>
        <Paper x={1160} y={170} w={640} p={at(1)} pad="30px 40px"><Stat p={at(1.2)} n="3" unit="తాళాలు" cap="లోపలి గది తలుపుకు" tone="ink" x={40} y={24} w={560} s={130} /><div style={{ height: 250 }} /></Paper></>}
      {page === 6 && <><Ground t={T} tone="night" />
        <Compare p={at(0.2, 0.8)} lh="నిబంధన చెప్పింది" rh="తలుపుకు ఉన్నవి" mid="≠" pl={at(1)} pr={at(2.2)}
          l={<><Hd s={150} c={C.rec}>2 తాళాలు</Hd><Bd s={40}>పైన కమిటీ ముద్ర · చెవులు ట్రెజరీలో</Bd></>}
          r={<><Hd s={150} c={C.red}>3 తాళాలు</Hd><Bd s={40}>ఈ తేడా ఎందుకో ఎక్కడా రాసి లేదు</Bd><div style={{ marginTop: 22 }}><Tag k="unk" p={at(3.2)} s={38} /></div></>} /></>}
      {page === 7 && <>
        {(['teak', 'desk', 'stone', 'night'] as const).map((tone, i) => <div key={tone} style={{ position: 'absolute', left: (i % 2) * 960, top: Math.floor(i / 2) * 540, width: 960, height: 540, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: 'scale(0.5)', transformOrigin: '0 0' }}><Ground t={T} tone={tone} /></div>
          <div style={{ position: 'absolute', left: 40, top: 130 }}><Chip s={40}>Ground tone="{tone}"</Chip></div></div>)}
        <Panel p={at(0.5)} side="R" y={600} w={760} pad={36}><TRow p={at(1)} y="1985" s={36} yw={150}>లోపలి గది చివరిసారి తెరిచారు</TRow><TRow p={at(1.6)} y="2018" s={36} yw={150}>తనిఖీ: చెవులు దొరకలేదు</TRow><Rule p={at(2)} m={10} /><Sub>Panel + TRow + Rule + Sub</Sub></Panel></>}
      <SafeGuide />
      <div style={{ position: 'absolute', left: 56, top: 40, fontFamily: FONT.ui, fontWeight: 700, fontSize: 26, color: '#9ff', background: 'rgba(0,0,0,0.6)', padding: '4px 14px', borderRadius: 8 }}>kit demo {page} · {name} · t {t.toFixed(1)}</div>
    </AbsoluteFill>
  );
};
