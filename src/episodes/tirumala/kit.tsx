import React from 'react';
import { AbsoluteFill, Img, cancelRender, continueRender, delayRender, getStaticFiles, staticFile, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/fonts';
import { W, H, FONT, C as BaseC, clamp, lerp, smooth, easeOut, backOut, Rv, Paper, Hd, Bd, Ui, Mark, Kicker, Icon as BaseIcon, shadow } from '../padmanabha/kit';

// The 2D kit of the Tirumala film (కుబేరుడి అప్పు, దేవస్థానం లెక్కలు). The earlier films' generic parts (fonts, Paper, Mark, …) are
// re-exported; a local export wins over `export *` (C, Tag, TAGS, TagKind, Icon, Stamp are this film's own).
// Every component is a pure function of its props: pass progress values (0..1) from sp.on(...) or sp.t; nothing here reads the
// frame. Order of this file: palette and tags · small parts · backgrounds · generic cards and numbers · this film's own devices
// (PlacesBoard, AnswersBoard, LoanPaper, BookTable, BookCard, BudgetBars, BalanceCheck, YearRibbon, KaliScale, RiverMap,
// CoinWeigh, DayNumbers, SealPair) · the demo. How to use each one: research/tirumala/build-notes/KIT.md.
export * from '../padmanabha/kit';

// ---------------------------------------------------------------- palette, tags, icons
/** The series palette plus this film's accents: hill green, turmeric, deep maroon. rec / bel / unk / own are the tag colours. */
export const C = {
  ...BaseC,
  hill: '#3C7A50', hillDeep: '#1C4331', hillHi: '#9CCB9A', turm: '#E2A61C', turmDeep: '#A66E0C', maroon: '#7A1F35', maroonDeep: '#4A101F', maroonHi: '#E79AA6',
  rec: '#1F6B4A', bel: '#B2600F', unk: '#456487', own: '#7A1F35',
};

/** The four claim tags. rec: it is in the text · bel: a popular telling · unk: we did not find it · own: our own arithmetic. */
export type TagKind = 'rec' | 'bel' | 'unk' | 'own';
export const TAG_KINDS: TagKind[] = ['rec', 'bel', 'unk', 'own'];
export const TAGS: Record<TagKind, { label: string; c: string }> = {
  rec: { label: 'గ్రంథంలో ఉంది', c: C.rec },
  bel: { label: 'జనం చెప్పుకునే మాట', c: C.bel },
  unk: { label: 'మాకు దొరకలేదు', c: C.unk },
  own: { label: 'మా లెక్క', c: C.own },
};

export type IconKind = 'lock' | 'doc' | 'book' | 'news' | 'q' | 'x' | 'ok' | 'key' | 'lamp' | 'leaf' | 'chat' | 'lens' | 'calc' | 'coin' | 'tree' | 'blank' | 'people' | 'river';
const BASE_ICONS = ['lock', 'doc', 'book', 'news', 'q', 'x', 'ok', 'key', 'lamp'];
/** Line icons in one stroke weight: the earlier set plus leaf (palm leaf), chat, lens, calc, coin, tree, blank (an empty line), people, river. */
export const Icon: React.FC<{ k: IconKind; s?: number; c?: string; w?: number }> = ({ k, s = 64, c = C.ink, w = 5 }) => {
  if (BASE_ICONS.includes(k)) return <BaseIcon k={k as 'doc'} s={s} c={c} />;
  const st = { fill: 'none', stroke: c, strokeWidth: w, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg width={s} height={s} viewBox="0 0 64 64" style={{ flex: 'none', display: 'block' }}>
      {k === 'leaf' && <g {...st}><path d="M5 22 q27 -6 54 0 v20 q-27 6 -54 0 z" /><path d="M14 29 h20 M14 36 h13 M42 29 h9 M37 36 h14" strokeWidth={w * 0.8} /></g>}
      {k === 'chat' && <g {...st}><path d="M10 12 h44 a5 5 0 0 1 5 5 v21 a5 5 0 0 1 -5 5 H31 L18 55 V43 h-8 a5 5 0 0 1 -5 -5 V17 a5 5 0 0 1 5 -5 z" /><path d="M18 24 h28 M18 33 h17" /></g>}
      {k === 'lens' && <g {...st} strokeWidth={w * 1.15}><circle cx={26} cy={26} r={17} /><path d="M39 39 L56 56" /></g>}
      {k === 'calc' && <g {...st}><path d="M10 18 h16 M18 10 v16 M40 18 h15 M12 40 l12 12 M24 40 l-12 12 M40 42 h15 M40 51 h15" /></g>}
      {k === 'coin' && <g {...st}><circle cx={32} cy={32} r={25} /><circle cx={32} cy={32} r={16} strokeWidth={w * 0.7} /><path d="M32 25 l7 7 l-7 7 l-7 -7 z" fill={c} strokeWidth={1} /></g>}
      {k === 'tree' && <g {...st}><path d="M32 58 V34 M32 46 l-10 -8 M32 42 l9 -8" /><path d="M32 6 c-9 0 -13 6 -13 10 c-8 1 -11 8 -9 14 c2 7 9 8 13 7 c3 3 15 3 18 0 c4 1 11 0 13 -7 c2 -6 -1 -13 -9 -14 c0 -4 -4 -10 -13 -10 z" /></g>}
      {k === 'blank' && <g {...st}><path d="M8 40 h7 M23 40 h7 M38 40 h7 M53 40 h4" /></g>}
      {k === 'people' && <g {...st}><circle cx={22} cy={20} r={9} /><path d="M6 52 c0 -12 6 -18 16 -18 s16 6 16 18" /><path d="M40 13 a9 9 0 0 1 0 16 M46 36 c8 2 12 8 12 16" /></g>}
      {k === 'river' && <g {...st}><path d="M6 20 q9 -9 18 0 t18 0 t16 0 M6 34 q9 -9 18 0 t18 0 t16 0 M6 48 q9 -9 18 0 t18 0 t16 0" /></g>}
    </svg>
  );
};
const TAG_ICON: Record<TagKind, IconKind> = { rec: 'leaf', bel: 'chat', unk: 'lens', own: 'calc' };

/** The claim tag: every claim in the film wears one of four. label: other words, same colour and icon. */
export const Tag: React.FC<{ k: TagKind; s?: number; p?: number; label?: string; style?: React.CSSProperties }> = ({ k, s = 34, p = 1, label, style }) => {
  if (p <= 0) return null;
  const t = TAGS[k];
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: s * 0.34, background: t.c, color: '#fff', fontFamily: FONT.ui, fontWeight: 800, fontSize: s, lineHeight: 1.3,
      padding: `${s * 0.24}px ${s * 0.62}px ${s * 0.12}px ${s * 0.46}px`, borderRadius: s, boxShadow: '0 6px 18px rgba(0,0,0,0.4)', border: '2px solid rgba(255,255,255,0.85)',
      opacity: clamp(p * 1.5), transform: `scale(${0.6 + 0.4 * backOut(p)})`, transformOrigin: '0% 50%', whiteSpace: 'nowrap', ...style }}>
      <span style={{ marginTop: -s * 0.1, display: 'inline-flex', transform: `rotate(${(1 - easeOut(p)) * -50}deg)` }}><Icon k={TAG_ICON[k]} s={s * 0.92} c="#fff" w={6} /></span>
      {label ?? t.label}
    </div>
  );
};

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
  const teluguIn = () => Array.from(document.fonts as unknown as Iterable<FontFace>).some((f) => f.family.replace(/["']/g, '') === 'Ramabhadra' && /U\+0*C00-/i.test(f.unicodeRange));
  (async () => {
    while (!latinIn()) await new Promise((r) => setTimeout(r, 10)); // if that face fails to load, the padmanabha kit cancels the render itself
    const add = (file: string, unicodeRange: string) => loadFont({
      family: 'Ramabhadra', url: staticFile(`tirumala/fonts/${file}`), weight: '400', style: 'normal', unicodeRange,
      ascentOverride: '132.65%', descentOverride: '57.11%', lineGapOverride: '0%', // Ramabhadra's own line metrics
    });
    await add('TirumalaDigits-800.woff2', 'U+0021-007E, U+00B7, U+00D7, U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026');
    await add('TirumalaSigns-800.woff2', 'U+20B9'); // the rupee sign, from Noto Serif 800 (the same design)
    // Ramabhadra's La below the line (ర్లు, ళ్ల, ల్లో, ట్ల) is cut off in the font file itself: its feet end flat at 0.27 of the
    // font size. This is the same face with that ONE glyph taken from the body face. All widths and all other glyphs are the same.
    while (!teluguIn()) await new Promise((r) => setTimeout(r, 10));
    await loadFont({ family: 'Ramabhadra', url: headLaFix(), format: 'woff2', weight: '400', style: 'normal', unicodeRange: 'U+0C00-0C7F, U+200C-200D, U+25CC' });
    continueRender(hold);
  })().catch(cancelRender);
}

/** Top-right label of a reconstruction of a real thing (the shell shows it when the scene's META has `recon`). */
export const RECON_LABEL = 'నమూనా చిత్రం · నిజమైన ఫోటో కాదు';
export const ReconLabel = RECON_LABEL;
/** Top-right label of a story scene: the wedding, the loan paper, the feast (META `story`; it wins over `recon`). */
export const STORY_LABEL = 'కథ · చిత్రకారుడి ఊహ';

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
    padding: `${s * 0.26}px ${s * 0.6}px ${s * 0.27}px`, boxShadow: '0 10px 28px rgba(0,0,0,0.5)', opacity: clamp(p * 1.6), transform: `translateY(${(1 - easeOut(p)) * 22}px)`, ...style }}>{children}</div>
);
/** A paper card docked to one side of the frame (or centred). */
export const Panel: React.FC<{ p: number; side?: 'L' | 'R' | 'C'; y?: number; w?: number; h?: number; pad?: number | string; children: React.ReactNode }> = ({ p, side = 'R', y = 130, w = 840, h, pad = 46, children }) => (
  <Paper x={side === 'R' ? W - 60 - w : side === 'L' ? 60 : (W - w) / 2} y={y} w={w} h={h} p={p} pad={pad} from={side === 'R' ? 'R' : side === 'L' ? 'L' : 'B'}>{children}</Paper>
);
/** A line with a tick or a cross in front. */
export const Chk: React.FC<{ p: number; ok?: boolean; s?: number; c?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ p, ok = false, s = 42, c = C.ink, style, children }) => (
  <Rv p={p} dy={16} style={{ display: 'flex', alignItems: 'flex-start', gap: s * 0.4, marginBottom: s * 0.3, ...style }}>
    <div style={{ marginTop: s * 0.22, transform: `scale(${backOut(p)})` }}><Icon k={ok ? 'ok' : 'x'} s={s * 0.95} c={c === C.cream ? (ok ? C.hillHi : '#FF9A86') : ok ? C.rec : C.red} /></div>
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
export const ART_IDS = ['01_hills_dawn', '02_temple_front', '03_tree_tank', '04_palm_leaf_desk', '05_kubera', '06_witnesses', '07_wedding_hall', '08_feast_rows', '09_wedding_goods',
  '10_old_hundi_hall', '11_jewel_bundle', '12_collector_desk', '13_inscription_wall', '14_gold_shower', '15_canal_fields', '16_counting_hall', '17_morning_reading', '18_golden_doors',
  '19_keys_tray', '20_town_gopuram', '21_village_temple', '22_srinivasa', '23_loan_deed', '24_kubera_bows', '25_kalyanam', '26_shiva_advice', '27_padmavathi',
  '28_koluvu', '29_govindaraja', '30_samavai_gift'] as const;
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
  hill: { a: '#24452f', b: '#0b1710', glow: 'rgba(226,190,90,0.18)', mote: 'rgba(235,240,190,' },
  maroon: { a: '#4a1722', b: '#1a080c', glow: 'rgba(255,190,110,0.20)', mote: 'rgba(255,220,170,' },
  night: { a: '#1a2233', b: '#07090f', glow: 'rgba(150,180,255,0.14)', mote: 'rgba(200,220,255,' },
} as const;
/** A full-frame ground for motion-graphics scenes: dark, warm, never still (a slow drifting light and dust motes).
 *  t: seconds (pass sp.T so that it keeps drifting across beats) · tone: teak | desk | stone | hill | maroon | night · dust: number of motes. */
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
// ---------------------------------------------------------------- cards
type QuoteProps = {
  /** 0..1: the card arrives */ p: number;
  /** the quoted words, exactly as the narrator says them (no quotation marks: the card draws them) */ text: string;
  /** part of `text` to sweep with the marker (default: nothing) */ hl?: string;
  /** 0..1: the marker sweep */ mark?: number;
  /** who said it, by office only (దేవస్థానం పుస్తకం) */ who: string;
  /** when (2023) */ date?: string;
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
  /** small line above the title (దేవస్థానం ప్రచురణ · 1981) */ kicker?: string;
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
  /** text after the number, smaller (కిలోలు) */ unit?: string;
  /** text before the number */ pre?: string;
  style?: React.CSSProperties;
};
/** Digits that count up to a value, with Indian digit grouping (14,00,000). Fixed-width digits, so the number does not shake.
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
  /** text after the number (కిలోలు) */ unit?: string;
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
  /** the date, year first: '1803 జనవరి 31' */ date: string;
  /** the weekday: 'సోమవారం' */ day?: string;
  /** the clock time: 'తెల్లవారుజామున 4:00' */ time?: string;
  /** 0..1: the time arrives (default: follows p) */ pt?: number;
  /** top-left corner (default 120, 560) */ x?: number; y?: number;
  /** size of the date in px (default 150) */ s?: number;
  /** fade the whole stamp out: 1 = there, 0 = gone */ o?: number;
};
/** The big date and time stamp of a cold open: the date wipes on behind a gold cursor, the weekday and the time follow.
 *  Width: about 5.2 × s for a date like '1803 జనవరి 31'; height about 2.1 × s with the time line. */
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
  /** main line: who or what this is (రావి చెట్టు) */ title: string;
  /** second line, smaller (స్వామి పుష్కరిణి దగ్గర) */ sub?: string;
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
      <div style={{ background: 'linear-gradient(90deg, rgba(24,14,8,0.94), rgba(24,14,8,0.82))', padding: `${s * 0.3}px ${s * 0.75}px ${s * (sub ? 0.16 : 0.26)}px ${s * 0.55}px`, borderRadius: '0 12px 12px 0', boxShadow: '0 14px 34px rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', gap: s * 0.6 }}>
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
      <Rv p={q} dy={16} hold><div style={{ fontFamily: FONT.head, fontSize: 56, color: c, lineHeight: 1.3 }}>{head}</div><div style={{ height: 5, background: c, width: `${easeOut(q) * 100}%`, margin: '16px 0 26px', borderRadius: 3 }} /></Rv>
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
export const TAG_NOTE: Record<TagKind, string> = { rec: 'పురాణంలో, పుస్తకంలో, రికార్డులో చదివాం', bel: 'ఇళ్లలో, వార్తల్లో వినే రూపం', unk: 'మేము వెతికినంతలో కనిపించలేదు', own: 'మేము వేసిన కూడిక, గుణింతం' };
type LegendProps = {
  /** 0..1 for the whole legend, or one value per tag [rec, bel, unk, own] */ p?: number | [number, number, number, number];
  /** top-left corner (default 120, 300) */ x?: number; y?: number;
  /** size of the tags in px (default 44) */ s?: number;
  /** 'col': one under the other, each with its meaning · 'row': the four tags side by side (about 36 x s wide) */ dir?: 'col' | 'row';
  /** show the meaning beside each tag (default: yes in a column, no in a row) */ notes?: boolean;
  /** this tag is lit, the others dim */ hi?: TagKind;
  /** 'light' on a dark picture (default) · 'ink' on paper */ tone?: 'light' | 'ink';
};
/** The legend of the four claim tags. In a column the meanings line up. */
export const Legend: React.FC<LegendProps> = ({ p = 1, x = 120, y = 300, s = 44, dir = 'col', notes, hi, tone = 'light' }) => {
  const col = dir === 'col'; const showNotes = notes ?? col;
  const q = (i: number) => (typeof p === 'number' ? clamp(p * 1.9 - i * 0.3) : p[i]);
  return (
    <div style={{ position: 'absolute', left: x, top: y, display: 'flex', flexDirection: col ? 'column' : 'row', gap: col ? s * 0.62 : s * 0.55, alignItems: col ? 'flex-start' : 'center' }}>
      {TAG_KINDS.map((k, i) => (
        <div key={k} style={{ display: 'flex', alignItems: 'center', gap: s * 0.6, opacity: hi && hi !== k ? 0.4 : 1, minHeight: s * 1.7 }}>
          <div style={{ width: col && showNotes ? s * 11.6 : undefined }}><Tag k={k} s={s} p={q(i)} /></div>
          {showNotes && <Rv p={clamp(q(i) * 1.5 - 0.5)} dy={0} dx={-16} hold><div style={{ fontFamily: FONT.ui, fontWeight: 500, fontSize: s * 0.8, lineHeight: 1.35, whiteSpace: 'nowrap', color: tone === 'light' ? C.cream : C.ink, textShadow: tone === 'light' ? shadow : undefined, marginTop: s * 0.12 }}>{TAG_NOTE[k]}</div></Rv>}
        </div>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------- this film's devices
const flip = (p: number) => {                       // old face turns away, new face turns in
  const out = clamp(p / 0.42), inn = clamp((p - 0.38) / 0.5);
  return { out, inn, old: `perspective(900px) rotateX(${out * 88}deg)`, neu: `perspective(900px) rotateX(${(1 - backOut(inn)) * -88}deg)` };
};
const panelBg: React.CSSProperties = { background: 'linear-gradient(180deg, rgba(40,25,14,0.95), rgba(22,13,7,0.97))', border: `2px solid ${GOLD_LINE}`, boxShadow: '0 30px 80px rgba(0,0,0,0.55), 0 1px 0 rgba(255,230,170,0.25) inset' };
/** Heading of a board: big gold words and a rule that draws to the right. */
const BoardHead: React.FC<{ e: number; h: number; s?: number; /** px the words sit higher, for letters that hang low */ up?: number; children: React.ReactNode }> = ({ e, h, s = 70, up = 0, children }) => (
  <div style={{ height: h, display: 'flex', alignItems: 'center', gap: 26 }}>
    <div style={{ fontFamily: FONT.head, fontSize: s, color: C.goldHi, lineHeight: 1.25, textShadow: shadow, whiteSpace: 'nowrap', position: 'relative', top: -up }}>{children}</div>
    <div style={{ flex: 1, height: 3, background: `linear-gradient(90deg, ${C.gold}, rgba(231,178,74,0))`, transformOrigin: '0 50%', transform: `scaleX(${e})` }} />
  </div>
);

// ---------------------------------------------------------------- the three-places board
export type PlaceKey = 'purana' | 'books' | 'budget';
/** wait: not looked at yet · search: we are looking · found: it is there · part: some of it is there · none: we did not find it. */
export type PlaceState = 'wait' | 'search' | 'found' | 'part' | 'none';
/** The three places, in board order. */
export const PLACES: { k: PlaceKey; name: string; short: string; ground: [string, string] }[] = [
  { k: 'purana', name: 'పురాణం', short: 'పురాణం', ground: ['#8A2A3F', '#43101C'] },
  { k: 'books', name: 'దేవస్థానం పుస్తకాలు', short: 'పుస్తకాలు', ground: ['#3F7D55', '#17382A'] },
  { k: 'budget', name: 'బడ్జెట్', short: 'బడ్జెట్', ground: ['#B98324', '#5B3A0A'] },
];
/** State -> default words, colour and icon. */
export const PSTATE: Record<PlaceState, { label: string; c: string; icon: IconKind }> = {
  wait: { label: '?', c: 'rgba(42,26,14,0.05)', icon: 'blank' },
  search: { label: 'వెతుకుతున్నాం', c: '#4A2F12', icon: 'lens' },
  found: { label: 'ఉంది', c: C.rec, icon: 'ok' },
  part: { label: 'కొంత ఉంది', c: C.turmDeep, icon: 'doc' },
  none: { label: 'మాకు దొరకలేదు', c: C.unk, icon: 'lens' },
};
/** One place. s: its state now · label: words on the pill (default: the state's) · line: a short status line under it (two or three
 *  short lines) · from, fromLabel, fromLine: the state before · p: 0..1 the change (default 1 = done). */
export type PlaceRow = { s: PlaceState; label?: string; line?: string; from?: PlaceState; fromLabel?: string; fromLine?: string; p?: number };

/** Drawn emblem of a place: a tied palm-leaf bundle, cloth-bound books, an open ledger with coins. sway: a few px of parallax. */
export const PlaceArt: React.FC<{ k: PlaceKey; w?: number; sway?: number }> = ({ k, w = 400, sway = 0 }) => (
  <svg width={w} height={w * 0.52} viewBox="0 0 400 208" style={{ display: 'block', overflow: 'visible' }}>
    <ellipse cx={200} cy={186} rx={158} ry={13} fill="rgba(0,0,0,0.3)" />
    {k === 'purana' && (
      <g>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => { const o = (i % 2 ? 5 : -4) + sway * (0.3 + i * 0.12); return (
          <g key={i} transform={`translate(${o} ${156 - i * 13})`}><path d="M44 0 Q200 -7 356 0 L353 13 Q200 7 47 13 Z" fill={i % 2 ? '#D9B36C' : '#E9CB8C'} stroke="#7A5420" strokeWidth={1.6} /></g>); })}
        <g transform={`translate(${sway * 1.5} 0)`}>
          <path d="M40 40 Q200 26 360 40 L357 78 Q200 66 43 78 Z" fill="#F0D79C" stroke="#7A5420" strokeWidth={2} />
          {[49, 58, 67].map((y, r) => <path key={y} d={`M66 ${y} Q200 ${y - 9} ${r === 2 ? 270 : 334} ${y}`} fill="none" stroke="#5B3513" strokeWidth={3} strokeDasharray="11 5 6 5 15 6 4 5" opacity={0.85} />)}
        </g>
        <path d="M112 30 q-7 70 0 146 M288 30 q7 70 0 146" fill="none" stroke="#B3261E" strokeWidth={6} strokeLinecap="round" />
        <path d="M288 34 q18 -20 32 -8 q-8 16 -32 8 q-22 -22 -30 -4 q10 14 30 4" fill="none" stroke="#B3261E" strokeWidth={5} strokeLinecap="round" />
      </g>
    )}
    {k === 'books' && (
      <g>
        {[{ x: 62, h: 138, w: 40, c: '#7A1F35' }, { x: 104, h: 152, w: 46, c: '#24405E' }, { x: 152, h: 128, w: 36, c: '#A66E0C' }, { x: 190, h: 146, w: 44, c: '#2E6B62' }].map((b, i) => (
          <g key={i} transform={`translate(${sway * (0.4 + i * 0.25)} 0)`}>
            <rect x={b.x} y={182 - b.h} width={b.w} height={b.h} rx={4} fill={b.c} stroke="rgba(0,0,0,0.45)" strokeWidth={1.6} />
            <rect x={b.x + 3} y={182 - b.h} width={6} height={b.h} fill="rgba(255,255,255,0.18)" />
            <rect x={b.x + 7} y={182 - b.h + 24} width={b.w - 14} height={30} rx={2} fill="#F2E2BC" />
            <path d={`M${b.x + 11} ${182 - b.h + 34} h${b.w - 22} M${b.x + 11} ${182 - b.h + 43} h${b.w - 28}`} stroke="#5B3513" strokeWidth={2.4} />
            <path d={`M${b.x + 3} 168 h${b.w - 6} M${b.x + 3} 162 h${b.w - 6}`} stroke="#E7B24A" strokeWidth={2} />
          </g>
        ))}
        <g transform={`translate(${sway * 1.6} 0) rotate(17 262 182)`}>
          <rect x={240} y={42} width={44} height={140} rx={4} fill="#5A2D4A" stroke="rgba(0,0,0,0.45)" strokeWidth={1.6} /><rect x={243} y={42} width={6} height={140} fill="rgba(255,255,255,0.18)" />
          <rect x={247} y={66} width={30} height={30} rx={2} fill="#F2E2BC" /><path d="M251 76 h22 M251 85 h14" stroke="#5B3513" strokeWidth={2.4} />
        </g>
        <g transform={`translate(${sway * 2} 0)`}><rect x={296} y={150} width={78} height={32} rx={4} fill="#3C7A50" stroke="rgba(0,0,0,0.45)" strokeWidth={1.6} /><path d="M302 175 h72" stroke="#F2E2BC" strokeWidth={8} /></g>
      </g>
    )}
    {k === 'budget' && (
      <g>
        <path d="M44 56 Q120 34 198 56 V178 Q120 158 44 178 Z" fill="#FBF0D4" stroke="#6B4A1C" strokeWidth={2} />
        <path d="M198 56 Q276 34 352 56 V178 Q276 158 198 178 Z" fill="#F1DFB6" stroke="#6B4A1C" strokeWidth={2} />
        <path d="M198 56 Q180 50 168 48 V164 Q184 170 198 178 Z" fill="rgba(90,60,20,0.18)" />
        {[0, 1, 2, 3, 4].map((i) => <g key={i} stroke="#5B3513" strokeWidth={3} strokeLinecap="round" opacity={0.8}><path d={`M64 ${76 + i * 18} q30 -7 ${50 - (i % 3) * 10} -4`} fill="none" /><path d={`M148 ${70 + i * 18} h26`} /><path d={`M218 ${72 + i * 18} q30 -3 ${54 - (i % 2) * 14} -2`} fill="none" /><path d={`M302 ${70 + i * 18} h28`} /></g>)}
        <path d="M138 52 V166 M292 50 V164" stroke="#B3261E" strokeWidth={2} />
        {[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${sway * 2 + 354} ${176 - i * 11})`}><ellipse rx={25} ry={8.5} fill="#C98A1C" /><ellipse cy={-4} rx={25} ry={8.5} fill="#FFD98A" stroke="#9A640E" strokeWidth={1.4} /><ellipse cy={-4} rx={15} ry={4.6} fill="none" stroke="#9A640E" strokeWidth={1.4} /></g>)}
      </g>
    )}
  </svg>
);

const PlacePill: React.FC<{ s: PlaceState; label?: string; h: number; fs: number; t: number }> = ({ s, label, h, fs, t }) => {
  const d = PSTATE[s]; const wait = s === 'wait';
  return (
    <div style={{ position: 'absolute', inset: 0, borderRadius: h / 2, background: d.c, border: wait ? '2.5px dashed rgba(42,26,14,0.42)' : '2.5px solid rgba(255,255,255,0.9)', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: fs * 0.36, boxShadow: wait ? 'none' : '0 8px 20px rgba(40,20,5,0.35)' }}>
      {!wait && <span style={{ marginTop: -fs * 0.06, transform: s === 'search' ? `translate(${Math.sin(t * 3) * 4}px, ${Math.cos(t * 3) * 3}px)` : undefined }}><Icon k={d.icon} s={fs * 0.95} c={s === 'search' ? C.goldHi : '#fff'} w={6} /></span>}
      <div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: fs, color: wait ? C.inkSoft : s === 'search' ? C.goldHi : '#fff', lineHeight: 1.35, whiteSpace: 'nowrap', marginTop: fs * 0.12 }}>{label ?? d.label}</div>
    </div>
  );
};

type PlacesBoardProps = {
  /** exactly three: పురాణం, దేవస్థానం పుస్తకాలు, బడ్జెట్ */ rows: PlaceRow[];
  /** three chips for a corner instead of the full board */ compact?: boolean;
  /** 0..1: the board arrives */ p?: number;
  /** 0..1 per place: each card arrives (default: all follow p, staggered) */ rp?: number[];
  /** index of the place being talked about: it lifts, the others dim */ focus?: number;
  /** seconds (sp.T): the lens of a `search` card and the slow parallax */ t?: number;
  /** full: top-left corner and width (default centred, 1700 wide, 722 tall with the title). compact: the point named by `anchor` */ x?: number; y?: number; w?: number;
  /** compact only: which corner of the chip row (x, y) is (default 'br' = bottom-right corner of the safe area) */ anchor?: 'tl' | 'tr' | 'bl' | 'br';
  /** compact only: the state words of one place, on a small card beside the chips (i: 0..2 which place) */ say?: { i: number; text: string; p?: number };
  /** full only: heading; null for none */ title?: string | null;
};
/** The three-places board: where we looked for the loan, and what each place gave. */
export const PlacesBoard: React.FC<PlacesBoardProps> = ({ rows, compact, p = 1, rp, focus, t = 0, x, y, w = 1700, anchor = 'br', say, title = 'మూడు చోట్లు వెతికాం' }) => {
  if (p <= 0) return null;
  const e = easeOut(p); const row = (i: number): PlaceRow => rows[i] ?? { s: 'wait' }; const arrive = (i: number) => (rp ? rp[i] ?? 1 : clamp(p * 1.7 - i * 0.35));
  if (compact) {
    const ax = x ?? SAFE.r, ay = y ?? SAFE.b;
    return (
      <div style={{ position: 'absolute', left: anchor[1] === 'l' ? ax : undefined, right: anchor[1] === 'r' ? W - ax : undefined, top: anchor[0] === 't' ? ay : undefined, bottom: anchor[0] === 'b' ? H - ay : undefined,
        display: 'flex', gap: 10, padding: 8, borderRadius: 42, background: 'rgba(24,14,8,0.86)', border: `1.5px solid ${GOLD_LINE}`, boxShadow: '0 12px 30px rgba(0,0,0,0.5)', opacity: clamp(p * 1.5), transform: `translateY(${(1 - e) * 26}px)` }}>
        {say && (say.p ?? 1) > 0 && <div style={{ position: 'absolute', ...(anchor[0] === 'b' ? { bottom: 96 } : { top: 96 }), left: 0, right: 0, display: 'flex', justifyContent: ['flex-start', 'center', 'flex-end'][say.i], opacity: clamp((say.p ?? 1) * 1.6) }}>
          <div style={{ flex: 'none', background: C.paper, color: C.ink, borderBottom: `5px solid ${PSTATE[row(say.i).s === 'wait' ? 'search' : row(say.i).s].c}`, borderRadius: 14, padding: '9px 26px 9px', fontFamily: FONT.ui, fontWeight: 800, fontSize: 36, lineHeight: 1.35, whiteSpace: 'nowrap', boxShadow: '0 12px 30px rgba(0,0,0,0.5)', transform: `translateY(${(1 - easeOut(say.p ?? 1)) * (anchor[0] === 'b' ? 20 : -20)}px)` }}>{say.text}</div></div>}
        {PLACES.map((pl, i) => {
          const r = row(i); const cp = r.p ?? 1; const from = r.from ?? r.s; const cur = cp >= 0.5 ? r.s : from; const pulse = from !== r.s && cp > 0 && cp < 1 ? Math.sin(cp * Math.PI) : 0;
          const wait = cur === 'wait'; const q = arrive(i);
          return (
            <div key={pl.k} style={{ height: 64, borderRadius: 32, padding: '0 22px 0 14px', display: 'flex', alignItems: 'center', gap: 10, boxSizing: 'border-box', background: wait ? 'rgba(255,246,226,0.08)' : PSTATE[cur].c, border: wait ? '2px dashed rgba(231,178,74,0.6)' : '2px solid rgba(255,255,255,0.8)',
              opacity: clamp(q * 1.6) * (focus !== undefined && focus !== i ? 0.5 : 1), transform: `scale(${(0.7 + 0.3 * backOut(q)) * (1 + 0.14 * pulse)})`, boxShadow: pulse > 0 ? `0 0 ${32 * pulse}px rgba(255,217,138,${0.8 * pulse})` : focus === i ? '0 0 0 3px rgba(255,217,138,0.9)' : 'none' }}>
              <Icon k={wait ? (['leaf', 'book', 'coin'] as const)[i] : PSTATE[cur].icon} s={34} c={wait ? C.gold : '#fff'} w={5.5} />
              <div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: 30, color: wait ? C.cream : '#fff', lineHeight: 1.35, whiteSpace: 'nowrap', marginTop: 5 }}>{pl.short}</div>
            </div>
          );
        })}
      </div>
    );
  }
  const headH = title ? 128 : 0, cardH = 594, gap = 34, cw = (w - gap * 2) / 3, artH = 236; const bx = x ?? (W - w) / 2, by = y ?? 535 - (headH + cardH) / 2;
  return (
    <div style={{ position: 'absolute', left: bx, top: by, width: w, opacity: clamp(p * 1.5), transform: `translateY(${(1 - e) * 40}px)` }}>
      {title && <BoardHead e={e} h={headH} up={8}>{title}</BoardHead>}
      {/* the thread that joins the three cards */}
      <div style={{ position: 'absolute', left: cw * 0.4, top: headH + artH - 2, width: (w - cw * 0.8) * e, height: 5, background: C.gold, opacity: 0.7, borderRadius: 3 }} />
      {PLACES.map((pl, i) => {
        const r = row(i); const cp = r.p ?? 1; const from = r.from ?? 'wait'; const changed = from !== r.s; const f = flip(changed ? cp : 1); const q = arrive(i);
        const glow = changed && cp > 0 && cp < 1 ? Math.sin(cp * Math.PI) : 0; const cur = changed && cp < 0.45 ? from : r.s; const lit = focus === i, dim = focus !== undefined && !lit; const sway = Math.sin(t * 0.55 + i * 1.7) * 5;
        const lens = cur === 'search'; const lx = cw / 2 + Math.sin(t * 1.15 + i) * cw * 0.24, ly = artH * 0.52 + Math.sin(t * 1.9 + i) * artH * 0.14;
        const done = cur !== 'wait' && cur !== 'search'; const mainOp = changed ? clamp((cp - 0.45) / 0.4) : 1;
        return (
          <div key={pl.k} style={{ position: 'absolute', left: i * (cw + gap), top: headH, width: cw, height: cardH, borderRadius: 20, overflow: 'hidden', background: `linear-gradient(170deg, ${C.paper}, ${C.paper2})`, color: C.ink,
            opacity: clamp(q * 1.6), transform: `translateY(${(1 - backOut(q)) * 90 - (lit ? 8 : 0)}px) rotate(${(1 - easeOut(q)) * (i - 1) * 4}deg) scale(${1 + 0.02 * glow})`, filter: dim ? 'brightness(0.55)' : undefined,
            boxShadow: `0 26px 60px rgba(0,0,0,0.5), 0 0 0 ${lit ? 5 : 2}px ${lit ? C.goldHi : 'rgba(231,178,74,0.6)'}, 0 0 ${70 * glow}px rgba(255,217,138,${glow})` }}>
            <div style={{ position: 'absolute', left: 0, top: 0, width: cw, height: artH, background: `radial-gradient(${cw * 0.75}px ${artH}px at ${50 + sway}% 40%, ${pl.ground[0]}, ${pl.ground[1]})` }}>
              <div style={{ position: 'absolute', left: (cw - 400) / 2, top: 14 }}><PlaceArt k={pl.k} w={400} sway={sway} /></div>
              {lens && <svg width={150} height={150} viewBox="0 0 150 150" style={{ position: 'absolute', left: lx - 60, top: ly - 60, filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.5))' }}><circle cx={60} cy={60} r={44} fill="rgba(255,248,220,0.28)" stroke={C.goldHi} strokeWidth={9} /><path d="M34 48 a30 30 0 0 1 22 -16" stroke="rgba(255,255,255,0.8)" strokeWidth={5} fill="none" strokeLinecap="round" /><path d="M93 93 L134 134" stroke="#5B3513" strokeWidth={15} strokeLinecap="round" /></svg>}
            </div>
            <div style={{ position: 'absolute', left: 0, top: artH, height: 7, width: `${(done ? mainOp : 0) * 100}%`, background: PSTATE[cur].c }} />
            <div style={{ position: 'absolute', left: 0, right: 0, top: artH + 22, textAlign: 'center', fontFamily: FONT.head, fontSize: Math.min(56, cw * 0.1), lineHeight: 1.4, color: C.ink, whiteSpace: 'nowrap' }}>{pl.name}</div>
            <div style={{ position: 'absolute', left: 36, right: 36, top: artH + 124, height: 72 }}>
              {changed && f.out < 1 && <div style={{ position: 'absolute', inset: 0, transform: f.old, opacity: 1 - f.out * 0.5 }}><PlacePill s={from} label={r.fromLabel} h={72} fs={38} t={t} /></div>}
              {(!changed || f.inn > 0) && <div style={{ position: 'absolute', inset: 0, transform: changed ? f.neu : undefined }}><PlacePill s={r.s} label={r.label} h={72} fs={38} t={t} /></div>}
            </div>
            <div style={{ position: 'absolute', left: 34, right: 34, top: artH + 218, height: 140, display: 'flex', justifyContent: 'center', textAlign: 'center', fontFamily: FONT.ui, fontWeight: 700, fontSize: 38, lineHeight: 1.34, color: C.ink }}>
              {changed && r.fromLine && cp < 0.45 && <div style={{ opacity: 1 - clamp(cp / 0.4) }}>{r.fromLine}</div>}
              {r.line && (!changed || cp >= 0.45) && <div style={{ opacity: mainOp, transform: `translateY(${(1 - easeOut(mainOp)) * 14}px)` }}>{r.line}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------- the four answers
/** yes: it is there · no: it is not in that text · name: not under that name (in what was published) · unk: we do not know. */
export type AnswerState = 'yes' | 'no' | 'name' | 'unk';
export const ASTATE: Record<AnswerState, { c: string; icon: IconKind }> = { yes: { c: C.rec, icon: 'ok' }, no: { c: C.maroon, icon: 'blank' }, name: { c: '#8A5A0E', icon: 'doc' }, unk: { c: C.unk, icon: 'q' } };
/** q: the question · a: the short answer · s: its state · note: a small second line · p: 0..1 the question arrives · ap: 0..1 the answer arrives. */
export type AnswerRow = { q: string; a: string; s: AnswerState; note?: string; p?: number; ap?: number };
type AnswersBoardProps = { /** up to four rows */ rows: AnswerRow[]; /** 0..1: the board arrives */ p?: number; /** row being talked about */ focus?: number;
  /** top-left corner and width (default centred, 1720) */ x?: number; y?: number; w?: number; /** heading; null for none */ title?: string | null };
/** Four questions and their answers, for the recap. A question slides in; its answer opens from the left like a drawer. */
export const AnswersBoard: React.FC<AnswersBoardProps> = ({ rows, p = 1, focus, x, y, w = 1720, title = 'నాలుగు జవాబులు' }) => {
  if (p <= 0) return null;
  const e = easeOut(p); const rowH = 172, headH = title ? 112 : 0; const bx = x ?? (W - w) / 2, by = y ?? 535 - (headH + rowH * rows.length) / 2; const aw = Math.round(w * 0.47);
  return (
    <div style={{ position: 'absolute', left: bx, top: by, width: w, opacity: clamp(p * 1.5), transform: `translateY(${(1 - e) * 40}px)` }}>
      {title && <BoardHead e={e} h={headH}>{title}</BoardHead>}
      <div style={{ ...panelBg, borderRadius: 22, overflow: 'hidden', height: rowH * rows.length, boxSizing: 'border-box' }}>
        {rows.map((r, i) => {
          const q = r.p ?? 1, a = r.ap ?? 1; const d = ASTATE[r.s]; const lit = focus === i, dim = focus !== undefined && !lit; const o = easeOut(a); const pulse = a > 0 && a < 1 ? Math.sin(a * Math.PI) : 0;
          return (
            <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: headH + i * rowH, height: rowH, borderTop: i ? '1.5px solid rgba(231,178,74,0.28)' : undefined, opacity: dim ? 0.5 : 1, background: lit ? 'rgba(255,217,138,0.08)' : undefined }}>
              <div style={{ position: 'absolute', left: 36, top: 0, bottom: 0, width: w - aw - 90, display: 'flex', alignItems: 'center', gap: 26, opacity: clamp(q * 1.6), transform: `translateX(${(1 - easeOut(q)) * -46}px)` }}>
                <div style={{ flex: 'none', width: 66, height: 66, borderRadius: '50%', border: `3px solid ${C.gold}`, color: C.goldHi, fontFamily: FONT.ui, fontWeight: 800, fontSize: 38, lineHeight: '70px', textAlign: 'center', boxSizing: 'border-box', transform: `scale(${backOut(q)})` }}>{i + 1}</div>
                <div style={{ fontFamily: FONT.head, fontSize: 46, color: C.cream, lineHeight: 1.42, marginTop: 8 }}>{r.q}</div>
              </div>
              {a > 0 && (
                <div style={{ position: 'absolute', right: 26, top: 20, width: aw, height: rowH - 40, borderRadius: 16, background: `linear-gradient(100deg, ${d.c}, ${d.c}D9)`, border: '2.5px solid rgba(255,255,255,0.8)', boxSizing: 'border-box', clipPath: `inset(-30px ${(1 - o) * 100}% -30px -30px round 16px)`,
                  boxShadow: `0 10px 26px rgba(0,0,0,0.4), 0 0 ${50 * pulse}px rgba(255,217,138,${0.8 * pulse})`, display: 'flex', alignItems: 'center', gap: 24, padding: '0 26px' }}>
                  <div style={{ flex: 'none', width: 72, height: 72, borderRadius: '50%', background: 'rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${backOut(clamp(a * 1.6 - 0.5))})` }}><Icon k={d.icon} s={46} c="#fff" /></div>
                  <div style={{ opacity: clamp(a * 2 - 0.6), transform: `translateX(${(1 - o) * -30}px)` }}>
                    <div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: r.a.length > 26 && r.note ? 36 : 42, color: '#fff', lineHeight: 1.3, marginTop: 6 }}>{r.a}</div>
                    {r.note && <div style={{ fontFamily: FONT.ui, fontWeight: 500, fontSize: 30, color: 'rgba(255,255,255,0.92)', lineHeight: 1.3, marginTop: 2 }}>{r.note}</div>}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- the loan paper
/** A sheet of old handmade paper with a rough edge, fibres and stains, drawn at any size (nothing random moves when h changes). */
export const OldSheet: React.FC<{ w: number; h: number; seed?: number; style?: React.CSSProperties }> = ({ w, h, seed = 5, style }) => {
  const id = `os${seed}`;
  const g = React.useMemo(() => {
    const r = seeded(seed); const jit = Array.from({ length: 600 }, () => r()); const fib = Array.from({ length: 130 }, () => ({ x: r(), y: r() * 900, l: 14 + r() * 60, a: (r() - 0.5) * 0.9, b: (r() - 0.5) * 18, o: 0.06 + r() * 0.16, d: r() > 0.4 }));
    const spots = Array.from({ length: 9 }, () => ({ x: r(), y: r() * 900, r: 40 + r() * 130, o: 0.05 + r() * 0.09 })); return { jit, fib, spots };
  }, [seed]);
  const st = 17; const j = (i: number) => 1 + g.jit[i % 600] * 6 + (g.jit[(i * 7 + 3) % 600] > 0.93 ? 5 : 0);
  const pts: string[] = []; const nx = Math.floor(w / st), ny = Math.floor(h / st);
  for (let i = 1; i < nx; i++) pts.push(`${i * st} ${j(i).toFixed(1)}`);
  for (let i = 1; i < ny; i++) pts.push(`${(w - j(i + 200)).toFixed(1)} ${i * st}`);
  for (let i = nx - 1; i > 0; i--) pts.push(`${i * st} ${(h - j(i + 320)).toFixed(1)}`);
  for (let i = ny - 1; i > 0; i--) pts.push(`${j(i + 450).toFixed(1)} ${i * st}`);
  const d = `M${pts.join(' L')} Z`;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', filter: 'drop-shadow(0 26px 34px rgba(0,0,0,0.55))', ...style }}>
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stopColor="#F1DDB0" /><stop offset="0.55" stopColor="#E8CD97" /><stop offset="1" stopColor="#D9B678" /></linearGradient>
        <radialGradient id={`${id}b`} cx="0.5" cy="0.47" r="0.74"><stop offset="0.6" stopColor="#7A4A16" stopOpacity="0" /><stop offset="1" stopColor="#7A4A16" stopOpacity="0.5" /></radialGradient>
        <radialGradient id={`${id}s`}><stop offset="0" stopColor="#8A5A20" stopOpacity="0.9" /><stop offset="0.5" stopColor="#8A5A20" stopOpacity="0.55" /><stop offset="1" stopColor="#8A5A20" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}c`}><path d={d} /></clipPath>
      </defs>
      <path d={d} fill={`url(#${id}a)`} />
      <g clipPath={`url(#${id}c)`}>
        {g.spots.map((s, i) => <ellipse key={i} cx={s.x * w} cy={s.y} rx={s.r * 1.7} ry={s.r} fill={`url(#${id}s)`} opacity={s.o * 1.6} />)}
        {g.fib.map((f, i) => <path key={i} d={`M${f.x * w} ${f.y} q${f.l / 2} ${f.b} ${f.l * Math.cos(f.a)} ${f.l * Math.sin(f.a)}`} fill="none" stroke={f.d ? '#6B4315' : '#FFF6DC'} strokeWidth={1.3} opacity={f.o * (f.d ? 1 : 2)} />)}
        {/* two old folds */}
        <path d={`M${w / 3} 0 V${h} M${(w * 2) / 3} 0 V${h}`} stroke="#7A4A16" strokeWidth={1.6} opacity={0.2} /><path d={`M${w / 3 + 2} 0 V${h} M${(w * 2) / 3 + 2} 0 V${h}`} stroke="#FFF6DC" strokeWidth={2} opacity={0.35} />
        <rect width={w} height={h} fill={`url(#${id}b)`} />
      </g>
      <path d={d} fill="none" stroke="#7A4A16" strokeWidth={2.4} opacity={0.55} />
    </svg>
  );
};

export type LoanKey = 'who' | 'lender' | 'date' | 'sum' | 'term' | 'wit';
/** The six fields of the paper, in order: labels, and the values fixed by the shot plan (the defaults; short is for the compact and the narrow form). */
export const LOAN_FIELDS: { k: LoanKey; label: string; v: string; short: string }[] = [
  { k: 'who', label: 'అప్పు తీసుకున్నవారు', v: 'శ్రీనివాసుడు', short: 'శ్రీనివాసుడు' },
  { k: 'lender', label: 'ఇచ్చినవాడు', v: 'ధనేశ్వరుడు (కుబేరుడు)', short: 'కుబేరుడు' },
  { k: 'date', label: 'కాలం', v: 'కలియుగం · విలంబి నామ సంవత్సరం · వైశాఖ శుద్ధ సప్తమి', short: 'వైశాఖ శుద్ధ సప్తమి' },
  { k: 'sum', label: 'మొత్తం', v: 'రామ ముద్ర ఉన్న నిష్కాలు 14,00,000', short: '14,00,000 నిష్కాలు' },
  { k: 'term', label: 'గడువు', v: 'పెళ్లి జరిగిన సంవత్సరం నుంచి వెయ్యి చివర, వడ్డీతో సహా', short: 'వెయ్యి చివర' },
  { k: 'wit', label: 'సాక్షులు', v: 'చతుర్ముఖ బ్రహ్మ · త్రినేత్రుడైన శివుడు · అశ్వత్థ రాజం (రావి చెట్టు)', short: 'బ్రహ్మ, శివుడు, రావి చెట్టు' },
];
/** The three things that are not in the paper (labels of the empty lines). */
export const LOAN_MISSING = ['వడ్డీ రేటు', 'హుండీ', 'కలియుగం ముగిసే వరకు'] as const;
const INK = '#3A1C0A';

/** A word or line that writes itself: the ink appears from the left behind a small warm point of light (no hand, no moving stylus). */
export const WriteIn: React.FC<{ p: number; s: number; c?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ p, s, c = INK, style, children }) => {
  if (p <= 0) return null;
  const k = clamp(p); const run = k < 1;
  return (
    <div style={{ position: 'relative', display: 'inline-block', whiteSpace: 'nowrap', ...style }}>
      <div style={{ fontFamily: FONT.body, fontWeight: 900, fontSize: s, lineHeight: 1.5, color: c, clipPath: run ? `inset(-30% ${(1 - k) * 100}% -40% -4px)` : undefined }}>{children}</div>
      {run && (
        <div style={{ position: 'absolute', left: `${k * 100}%`, top: s * 0.78, width: 0, height: 0 }}><div style={{ position: 'absolute', left: -s * 1.1, top: -s * 1.1, width: s * 2.2, height: s * 2.2, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,250,225,0.95) 0%, rgba(255,205,95,0.75) 14%, rgba(255,170,50,0.28) 38%, rgba(255,160,40,0) 70%)', opacity: clamp((1 - k) * 8) * (0.85 + 0.15 * Math.sin(k * 60)) }} /></div>
      )}
    </div>
  );
};

/** A calm ink mark in slate blue: "ఈ పత్రంలో లేదు". It says "not in this paper", never "false". */
export const NotHere: React.FC<{ p: number; s?: number; rot?: number; children?: React.ReactNode }> = ({ p, s = 34, rot = -1.6, children = 'ఈ పత్రంలో లేదు' }) => p <= 0 ? null : (
  <div style={{ display: 'inline-block', fontFamily: FONT.ui, fontWeight: 800, fontSize: s, lineHeight: 1.35, color: '#33485E', border: `${Math.max(2, s * 0.075)}px solid #33485E`, outline: `${Math.max(1, s * 0.03)}px solid #33485E`, outlineOffset: s * 0.09, borderRadius: s * 0.3,
    padding: `${s * 0.16}px ${s * 0.6}px ${s * 0.02}px`, whiteSpace: 'nowrap', opacity: clamp(p * 1.8) * 0.94, transform: `rotate(${rot}deg) scale(${1 + (1 - easeOut(p)) * 0.35})`, background: 'rgba(255,246,226,0.38)' }}>{children}</div>
);

type LoanPaperProps = {
  /** 0..1: the sheet arrives */ p?: number;
  /** values of the fields; a field left out keeps the default of LOAN_FIELDS */ v?: Partial<Record<LoanKey, string>>;
  /** 0..1 per field: the value writes itself in. A number means all six, one after the other (default 1 = all written) */ fp?: number | Partial<Record<LoanKey, number>>;
  /** field being read: marked with turmeric */ hl?: LoanKey;
  /** 0..1: the sheet grows by three empty lines (the six fields move closer together) */ extra?: number;
  /** labels of the empty lines (default LOAN_MISSING) */ missing?: readonly string[];
  /** 0..1 per empty line: the line and its label arrive (default: with extra) */ mp?: number[];
  /** 0..1 per empty line: the calm mark "ఈ పత్రంలో లేదు" */ np?: number[];
  /** heading of the sheet */ title?: string;
  /** small sheet for a corner: 610 wide, 356 tall (504 with the empty lines) */ compact?: boolean;
  /** top-left corner (default centred; compact: 1246, 130) */ x?: number; y?: number; /** width of the full form (1400; under 1100 it becomes a narrow sheet with the short values, 700 is the least) */ w?: number;
  rot?: number;
};
/** The loan paper: one old sheet with six fields that fill in as the narrator reads them, and later three lines that stay empty.
 *  It is a story picture: set META.story for the scene. Never add a rate, a rupee value or a running balance to it. */
export const LoanPaper: React.FC<LoanPaperProps> = ({ p = 1, v, fp = 1, hl, extra = 0, missing = LOAN_MISSING, mp, np, title = 'అప్పు పత్రం', compact, x, y, w = 1400, rot }) => {
  if (p <= 0) return null;
  const nar = !compact && w < 1100; const e = easeOut(p); const ex = smooth(extra); const val = (f: (typeof LOAN_FIELDS)[number]) => v?.[f.k] ?? (compact || nar ? f.short : f.v);
  const prog = (k: LoanKey, i: number) => (typeof fp === 'number' ? clamp(fp * 6 - i) : fp[k] ?? 0);
  const m = missing.length; const mpp = (i: number) => mp?.[i] ?? clamp(extra * 1.8 - i * 0.3);
  const sw = compact ? 610 : w; const top = compact ? 68 : 122, rh = compact ? 44 : lerp(98, 63, ex), s = compact ? 27 : lerp(43, 35, ex), mh = compact ? 46 : 84, gapM = compact ? 10 : 20, bot = compact ? 24 : 40;
  const h = top + rh * 6 + ex * (mh * m + gapM) + bot; const padX = compact ? 32 : nar ? 46 : 74; const lw = compact ? 272 : nar ? lerp(284, 326, ex) : 372; const ls = compact ? 24 : nar ? 30 : lerp(35, 31, ex);
  const fit = (tx: string) => Math.min(s, (sw - padX * 2 - lw) / (Math.max(1, tx.length) * (tx.length > 56 ? 0.42 : 0.47))); // long values get smaller, never longer than the sheet
  const bx = x ?? (compact ? SAFE.r - sw - 8 : (W - sw) / 2), by = y ?? (compact ? 130 : 535 - h / 2);
  return (
    <div style={{ position: 'absolute', left: bx, top: by, width: sw, height: h, opacity: clamp(p * 1.6), transform: `translateY(${(1 - e) * 80}px) rotate(${(rot ?? (compact ? 1 : -0.5)) + (1 - e) * -3}deg)` }}>
      <OldSheet w={sw} h={h} seed={compact ? 8 : 5} />
      <div style={{ position: 'absolute', left: padX, right: padX, top: compact ? 14 : 24, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: compact ? 14 : 28 }}>
        <Flourish w={compact ? 90 : nar ? 120 : 280} p={clamp(p * 1.6 - 0.5)} /><div style={{ fontFamily: FONT.head, fontSize: compact ? 34 : 60, lineHeight: 1.35, color: C.maroon, whiteSpace: 'nowrap' }}>{title}</div><Flourish w={compact ? 90 : nar ? 120 : 280} p={clamp(p * 1.6 - 0.5)} flipX />
      </div>
      {LOAN_FIELDS.map((f, i) => {
        const q = prog(f.k, i); const on = hl === f.k;
        return (
          <div key={f.k} style={{ position: 'absolute', left: padX, right: padX, top: top + i * rh, height: rh, display: 'flex', alignItems: 'center' }}>
            {on && <div style={{ position: 'absolute', left: -16, right: -16, top: 3, bottom: 1, borderRadius: 8, background: 'rgba(226,166,28,0.34)' }} />}
            <div style={{ position: 'relative', width: lw, flex: 'none', fontFamily: FONT.ui, fontWeight: 800, fontSize: ls, lineHeight: 1.35, color: C.maroon, whiteSpace: 'nowrap', marginTop: s * 0.16 }}>{f.label}</div>
            <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', alignItems: 'center' }}>
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: rh * 0.07, borderBottom: '2px dotted rgba(90,50,12,0.5)' }} />
              <WriteIn p={q} s={fit(val(f))}>{val(f)}</WriteIn>
            </div>
          </div>
        );
      })}
      {ex > 0 && <div style={{ position: 'absolute', left: padX, right: padX, top: top + rh * 6 + gapM * 0.6 * ex, height: 3, background: C.maroon, opacity: 0.55 * ex, transform: `scaleX(${ex})` }} />}
      {ex > 0 && missing.map((lab, i) => {
        const q = clamp(mpp(i)) * clamp(extra * 2 - 0.8);
        return (
          <div key={lab} style={{ position: 'absolute', left: padX, right: padX, top: top + rh * 6 + gapM + i * mh, height: mh, display: 'flex', alignItems: 'center', opacity: clamp(q * 1.5), transform: `translateX(${(1 - easeOut(q)) * -24}px)` }}>
            <div style={{ width: lw, flex: 'none', fontFamily: FONT.ui, fontWeight: 800, fontSize: ls * 1.02, lineHeight: 1.35, color: INK, whiteSpace: 'nowrap', marginTop: s * 0.16 }}>{lab}</div>
            <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', alignItems: 'center', paddingLeft: compact ? 6 : nar ? 14 : 40 }}>
              <div style={{ position: 'absolute', left: 0, bottom: mh * 0.16, width: `${easeOut(q) * 100}%`, borderBottom: '2.5px dashed rgba(90,50,12,0.55)' }} />
              <div style={{ marginTop: -mh * 0.08 }}><NotHere p={np?.[i] ?? 0} s={compact ? 22 : 34} rot={compact ? 0 : [-1.6, 1.1, -0.8][i % 3]} /></div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
const Flourish: React.FC<{ w: number; p: number; flipX?: boolean }> = ({ w, p, flipX }) => (
  <svg width={w} height={22} viewBox={`0 0 ${w} 22`} style={{ transform: flipX ? 'scaleX(-1)' : undefined, flex: 'none' }}>
    <path d={`M0 11 H${w - 34}`} stroke={C.maroon} strokeWidth={2.4} opacity={0.7} strokeDasharray={w} strokeDashoffset={(1 - easeOut(p)) * w} /><path d={`M${w - 20} 2 l9 9 l-9 9 l-9 -9 z`} fill={C.maroon} opacity={clamp(p * 2 - 1)} /><circle cx={w - 4} cy={11} r={3} fill={C.maroon} opacity={clamp(p * 2 - 1)} />
  </svg>
);

// ---------------------------------------------------------------- the six books
/** year · lang (language) · kind (what sort of book) · c: cloth colour (default by position). Never a real title, cover, logo or emblem. */
export type BookInfo = { year: string; lang: string; kind: string; c?: string };
/** The six temple books of paragraphs 21-26, oldest first, with neutral typeset labels. */
export const BOOKS: BookInfo[] = [
  { year: '1981', lang: 'ఇంగ్లీషు', kind: 'ఆలయ చరిత్ర' }, { year: '1995', lang: 'తెలుగు', kind: 'వచన గ్రంథం' }, { year: '2015', lang: 'ఇంగ్లీషు', kind: 'ఆధునిక రచన' },
  { year: '2023', lang: 'ఇంగ్లీషు', kind: 'అనువాదం' }, { year: '2024', lang: 'ఇంగ్లీషు', kind: 'ఆలయ గ్రంథం' }, { year: '2025', lang: 'ఇంగ్లీషు', kind: 'ఆలయ గ్రంథం' },
];
export const CLOTH = ['#7A1F35', '#27425F', '#2F6B4A', '#94600F', '#5A2D4A', '#2C6268'] as const;

/** One plain cloth-bound volume, seen from the front, with a pasted typeset label. h = 1.32 x w. */
export const Volume: React.FC<{ b: BookInfo; w?: number; c?: string; style?: React.CSSProperties }> = ({ b, w = 200, c, style }) => {
  const col = c ?? b.c ?? CLOTH[0]; const h = w * 1.32;
  return (
    <div style={{ position: 'relative', width: w, height: h, ...style }}>
      <div style={{ position: 'absolute', left: w * 0.06, top: w * 0.045, width: w * 0.975, height: h - w * 0.02, borderRadius: w * 0.02, background: 'repeating-linear-gradient(90deg, #EBD9B2 0px, #EBD9B2 2px, #C9AF7C 3px)', boxShadow: '0 18px 30px rgba(0,0,0,0.5)' }} />
      <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, borderRadius: `${w * 0.02}px ${w * 0.045}px ${w * 0.045}px ${w * 0.02}px`, overflow: 'hidden', background: col }}>
        <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.07) 0px, rgba(0,0,0,0.05) 2px, rgba(255,255,255,0) 4px), repeating-linear-gradient(90deg, rgba(0,0,0,0.10) 0px, rgba(255,255,255,0.05) 2px, rgba(0,0,0,0) 4px)' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(115deg, rgba(255,240,205,0.28) 0%, rgba(255,240,205,0) 42%, rgba(0,0,0,0.28) 100%)' }} />
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: w * 0.1, background: 'linear-gradient(90deg, rgba(0,0,0,0.38), rgba(255,255,255,0.12) 55%, rgba(0,0,0,0.42))' }} />
        <div style={{ position: 'absolute', left: w * 0.15, right: w * 0.05, top: w * 0.05, bottom: w * 0.05, border: `${Math.max(1.5, w * 0.008)}px solid rgba(231,178,74,0.55)`, borderRadius: w * 0.02 }} />
        <div style={{ position: 'absolute', left: w * 0.19, width: w * 0.73, top: h * 0.17, padding: `${w * 0.05}px 0 ${w * 0.045}px`, background: '#F6E8C6', boxShadow: '0 2px 5px rgba(0,0,0,0.45), inset 0 0 0 3px #F6E8C6, inset 0 0 0 4.5px rgba(90,50,12,0.55)', textAlign: 'center', color: C.ink }}>
          <div style={{ fontFamily: FONT.head, fontSize: w * 0.2, lineHeight: 1.12 }}>{b.year}</div>
          <div style={{ width: w * 0.3, height: 2, background: C.red, margin: `${w * 0.005}px auto ${w * 0.035}px` }} />
          <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: w * 0.118, lineHeight: 1.35 }}>{b.lang}</div>
          <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: w * 0.118, lineHeight: 1.35, color: C.maroon }}>{b.kind}</div>
        </div>
      </div>
    </div>
  );
};

/** t: words of the cell (up to two short lines; '\n' breaks a line) · k: how it is drawn (yes green · no soft grey · hi maroon, bold · plain) · p: 0..1. */
export type BookCell = { t: string; k?: 'yes' | 'no' | 'hi' | 'plain'; p?: number };
/** h: name of the row (వడ్డీ) · cells: one per book, in order · p: 0..1 the row's name arrives. */
export type BookRow = { h: string; cells: (BookCell | string)[]; p?: number };
type BookTableProps = { /** the volumes, left to right (default BOOKS) */ books?: BookInfo[]; /** 0..1 per volume (default: all follow p, staggered) */ bp?: number[]; rows?: BookRow[]; /** 0..1: books and table arrive */ p?: number;
  /** column (book) that is lit */ hl?: number; /** column the light comes from */ hlFrom?: number; /** 0..1: the light arrives, or slides from hlFrom to hl */ hlP?: number; /** 0..1 how far the other columns dim (0.5) */ dim?: number;
  /** top-left corner and width (default centred, 1780); height = 337 + rows x rowH */ x?: number; y?: number; w?: number; /** height of a row (104) */ rowH?: number;
  /** one topic row that is lit (0 = the first), the others dim */ hlRow?: number; /** 0..1 that light */ hlRowP?: number; /** small line under the table (what an empty cell means) */ foot?: string; footP?: number };
/** Books side by side, and under each its cells in a table. Cells arrive one by one, each with its own p. */
export const BookTable: React.FC<BookTableProps> = ({ books = BOOKS, bp, rows = [], p = 1, hl, hlFrom, hlP = 1, dim = 0.5, x, y, w = 1780, rowH = 104, hlRow, hlRowP = 1, foot, footP = 1 }) => {
  if (p <= 0) return null;
  const rk = hlRow === undefined ? 0 : easeOut(clamp(hlRowP)), rowFade = (i: number) => (i === hlRow ? 1 : 1 - 0.55 * rk);
  const n = books.length, hw = rows.length ? 210 : 0; const cw = (w - hw) / n; const bw = Math.min(222, cw * 0.84), bh = bw * 1.32; const tTop = bh + 44; const h = tTop + rows.length * rowH; const bx = x ?? (W - w) / 2, by = y ?? 535 - (h + (foot ? 58 : 0)) / 2;
  const hk = hl === undefined ? 0 : hlFrom === undefined ? easeOut(hlP) : 1; const pos = hl === undefined ? 0 : hlFrom === undefined ? hl : lerp(hlFrom, hl, smooth(hlP));
  const near = (i: number) => (hl === undefined ? 1 : clamp(1 - Math.abs(i - pos))); const fade = (i: number) => 1 - dim * hk * (1 - near(i)); const e = easeOut(clamp(p * 1.5 - 0.4));
  return (
    <div style={{ position: 'absolute', left: bx, top: by, width: w, height: h, opacity: clamp(p * 1.6) }}>
      {rows.length > 0 && <div style={{ position: 'absolute', left: 0, top: tTop, width: w, height: rows.length * rowH, borderRadius: 14, background: `linear-gradient(175deg, ${C.paper}, ${C.paper2})`, boxShadow: '0 24px 50px rgba(0,0,0,0.5)', transform: `translateY(${(1 - e) * 60}px)`, opacity: e }} />}
      {hl !== undefined && hk > 0 && <div style={{ position: 'absolute', left: hw + pos * cw + 3, top: -14, width: cw - 6, height: h + 22, borderRadius: 18, background: `linear-gradient(180deg, rgba(255,217,138,${0.22 * hk}), rgba(226,166,28,${0.3 * hk}))`, boxShadow: `0 0 0 4px rgba(255,217,138,${0.95 * hk}), 0 0 46px rgba(255,205,100,${0.45 * hk})` }} />}
      {rk > 0 && hlRow !== undefined && <div style={{ position: 'absolute', left: 6, top: tTop + hlRow * rowH + 5, width: w - 12, height: rowH - 10, borderRadius: 12, background: `rgba(226,166,28,${0.2 * rk})`, boxShadow: `inset 0 0 0 4px rgba(200,140,20,${0.8 * rk})` }} />}
      {foot && footP > 0 && <div style={{ position: 'absolute', left: 28, top: h + 14, opacity: clamp(footP), fontFamily: FONT.ui, fontWeight: 700, fontSize: 30, lineHeight: 1.4, color: C.cream, whiteSpace: 'nowrap', textShadow: shadow }}>{foot}</div>}
      {books.map((b, i) => {
        const q = bp ? bp[i] ?? 1 : clamp(p * 2.2 - i * 0.22); const nr = hl === undefined ? 0 : near(i) * hk; if (q <= 0) return null;
        return (
          <div key={i} style={{ position: 'absolute', left: hw + i * cw + (cw - bw) / 2 - 3, top: 0, opacity: clamp(q * 1.8), filter: fade(i) < 1 ? `brightness(${fade(i)})` : undefined, transform: `translateY(${(1 - backOut(q)) * -70 - nr * 5}px) rotate(${(1 - easeOut(q)) * (i % 2 ? 7 : -7)}deg) scale(${1 + 0.045 * nr})`, transformOrigin: '50% 100%' }}>
            <Volume b={b} w={bw} c={b.c ?? CLOTH[i % CLOTH.length]} />
          </div>
        );
      })}
      {rows.map((r, ri) => {
        const q = r.p ?? clamp(p * 2 - 0.8 - ri * 0.15); const ty = tTop + ri * rowH;
        return (
          <React.Fragment key={ri}>
            {ri > 0 && <div style={{ position: 'absolute', left: 20, top: ty - 1, width: (w - 40) * easeOut(q), height: 2, background: 'rgba(42,26,14,0.2)' }} />}
            <div style={{ position: 'absolute', left: 28, top: ty, width: hw - 30, height: rowH, display: 'flex', alignItems: 'center', fontFamily: FONT.head, fontSize: 40, lineHeight: 1.4, color: C.maroon, opacity: clamp(q * 1.6) * rowFade(ri), transform: `translateX(${(1 - easeOut(q)) * -24}px)`, whiteSpace: 'nowrap', paddingTop: 8, boxSizing: 'border-box' }}>{r.h}</div>
            {r.cells.map((cell, i) => {
              const ce: BookCell = typeof cell === 'string' ? { t: cell } : cell; const k = ce.k ?? 'plain'; const cq = ce.p ?? 1; if (cq <= 0 || !ce.t) return null;
              const col = k === 'yes' ? C.rec : k === 'hi' ? C.maroon : k === 'no' ? 'rgba(42,26,14,0.6)' : C.ink;
              return (
                <div key={i} style={{ position: 'absolute', left: hw + i * cw + 6, top: ty + 5, width: cw - 12, height: rowH - 10, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: clamp(cq * 1.8) * rowFade(ri) * lerp(0.62, 1, clamp((fade(i) - 0.5) * 2)), transform: `scale(${0.82 + 0.18 * backOut(cq)})` }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: k === 'hi' ? '8px 14px 2px' : '6px 4px 0', borderRadius: 10, background: k === 'hi' ? 'rgba(122,31,53,0.11)' : undefined }}>
                    {k === 'yes' && <span style={{ marginTop: -6 }}><Icon k="ok" s={28} c={col} /></span>}
                    <div style={{ fontFamily: FONT.ui, fontWeight: k === 'no' ? 700 : 800, fontSize: 31 * Math.min(1, 13.4 / Math.max(...ce.t.split('\n').map((q) => q.length))), lineHeight: 1.24, color: col, textAlign: 'center', whiteSpace: 'pre' }}>{ce.t}</div>
                  </div>
                </div>
              );
            })}
          </React.Fragment>
        );
      })}
    </div>
  );
};

type BookCardProps = { /** 0..1: the volume arrives */ p: number; /** 0..1: the page slides out from behind it (default: follows p) */ op?: number; b: BookInfo; /** cloth colour */ c?: string;
  /** small line at the head of the page (what the passage is) */ kicker?: string; /** the words of the book, without quotation marks */ text: string; /** part of text to mark */ hl?: string; mark?: number;
  /** line under the words (which book, whose words) */ foot?: string; tag?: TagKind; tagLabel?: string; /** top-left corner and width (default centred, 1560) */ x?: number; y?: number; w?: number; /** font size of the words (50) */ s?: number };
/** One volume and an open page beside it with the words the narrator reads. About 500 tall (the page grows with the text). */
export const BookCard: React.FC<BookCardProps> = ({ p, op, b, c, kicker, text, hl, mark = 0, foot, tag, tagLabel, x, y = 270, w = 1560, s = 50 }) => {
  if (p <= 0) return null;
  const o = op ?? clamp(p * 1.8 - 0.8), e = easeOut(p), oe = easeOut(o); const i = hl ? text.indexOf(hl) : -1; const bw = 350; const bx = x ?? (W - w) / 2;
  const body = i < 0 || !hl ? text : <>{text.slice(0, i)}<Mark p={mark}>{hl}</Mark>{text.slice(i + hl.length)}</>;
  return (
    <div style={{ position: 'absolute', left: bx, top: y, width: w }}>
      {o > 0 && (
        <div style={{ marginLeft: bw - 40, minHeight: 440, marginTop: 14, boxSizing: 'border-box', padding: '54px 64px 40px 130px', color: C.ink, borderRadius: '4px 14px 14px 4px', opacity: clamp(o * 2), transform: `translateX(${(1 - oe) * -260}px)`,
          background: `linear-gradient(90deg, rgba(90,55,15,0.5) 0px, rgba(90,55,15,0.14) 60px, rgba(255,255,255,0) 150px), linear-gradient(170deg, #FBF2DC, ${C.paper2})`, boxShadow: `7px 7px 0 -1px #D9C393, 13px 13px 0 -2px #C7AE79, 0 30px 60px rgba(0,0,0,0.5)`, display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'relative' }}>
          {tag && <div style={{ position: 'absolute', right: 36, top: -26 }}><Tag k={tag} label={tagLabel} s={34} p={clamp(o * 2 - 1)} /></div>}
          {kicker && <Ui s={34} w={800} c={C.maroon} style={{ marginBottom: 10 }}>{kicker}</Ui>}
          <Rv p={clamp(o * 1.6 - 0.5)} dy={16} hold><Bd s={s} w={700} style={{ lineHeight: 1.56 }}>{body}</Bd></Rv>
          {foot && <Rv p={clamp(o * 1.8 - 0.8)} dy={10} hold style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 22 }}><div style={{ width: 46, height: 4, background: C.maroon, marginTop: -6 }} /><Ui s={33} c={C.inkSoft} w={700}>{foot}</Ui></Rv>}
        </div>
      )}
      <div style={{ position: 'absolute', left: 0, top: 0, opacity: clamp(p * 1.8), transform: `translateX(${(1 - e) * -120}px) perspective(1600px) rotateY(${14 * (1 - e) + 5 * oe}deg) rotate(${-2.2 * backOut(p)}deg)`, transformOrigin: '100% 50%' }}><Volume b={b} w={bw} c={c ?? b.c ?? CLOTH[1]} /></div>
    </div>
  );
};

// ---------------------------------------------------------------- the budget
/** 1880 -> "₹1,880 కోట్లు" · 1859.75 -> "₹1,859.75 కోట్లు" (dp: number of decimals; default 0 for a whole number, else 2). */
export const crore = (n: number, dp?: number) => `₹${grouped(n, dp ?? (Math.abs(n - Math.round(n)) < 1e-6 ? 0 : 2))} కోట్లు`;
const grouped = (n: number, dp: number) => { const t = n.toFixed(dp); const [a, f] = t.split('.'); return inr(Number(a)) + (f ? `.${f}` : ''); };
const Rupees: React.FC<{ n: number; full: number; s: number; c: string }> = ({ n, full, s, c }) => (
  <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: s * 0.24, whiteSpace: 'nowrap' }}><Digits text={`₹${grouped(n, Number.isInteger(full) ? 0 : 2)}`} s={s} c={c} /><span style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: s * 0.72, lineHeight: 1.2, color: c }}>కోట్లు</span></span>
);
/** label: the head as the papers print it · crore: value in crore rupees · p: 0..1 its bar grows. */
export type BudgetItem = { label: string; crore: number; p?: number; /** BalanceCheck only: count it in the sum but do not print the figure */ hide?: boolean };
type BudgetBarsProps = { items: BudgetItem[]; /** 'in' రాబడి (hill green) · 'out' ఖర్చు (turmeric brown) */ mode?: 'in' | 'out'; /** 0..1: the sheet arrives */ p?: number; /** heading (default రాబడి or ఖర్చు) */ title?: string; /** small words after the heading */ sub?: string;
  /** index of the lit bar, the others go quiet */ hl?: number; /** value at the full length of a bar (default: the largest item; give two charts the same max to compare them) */ max?: number;
  /** small line under the chart; null for none */ note?: string | null; /** top-left corner and width (default centred, 1640); height = 200 + 94 x bars */ x?: number; y?: number; w?: number; /** width of the label column (500) */ lw?: number };
/** Horizontal bars for budget heads. The value counts up with its bar. All bars start at zero and share one scale. */
export const BudgetBars: React.FC<BudgetBarsProps> = ({ items, mode = 'in', p = 1, title, sub, hl, max, note = 'అంచనాలు · పత్రికల్లో వచ్చిన పద్దులు', x, y, w = 1640, lw = 500 }) => {
  if (p <= 0) return null;
  const col = mode === 'in' ? C.hill : '#B0730F', deep = mode === 'in' ? C.hillDeep : '#6E4506'; const rowH = 94, top = 118, bot = note ? 78 : 36; const h = top + rowH * items.length + bot; const mx = max ?? Math.max(...items.map((i) => i.crore)); const bw = w - lw - 60 - 40 - 370;
  return (
    <Paper x={x ?? (W - w) / 2} y={y ?? 535 - h / 2} w={w} h={h} p={p} pad={0} style={{ borderRadius: 14 }}>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 18, display: 'flex', alignItems: 'baseline', gap: 26 }}><div style={{ fontFamily: FONT.head, fontSize: 62, lineHeight: 1.35, color: deep }}>{title ?? (mode === 'in' ? 'రాబడి' : 'ఖర్చు')}</div>{sub && <Ui s={34} c={C.inkSoft} w={700}>{sub}</Ui>}</div>
      <div style={{ position: 'absolute', left: 60 + lw, top: top, width: 2.5, height: rowH * items.length * easeOut(clamp(p * 1.4 - 0.3)), background: 'rgba(42,26,14,0.4)' }} />
      {items.map((it, i) => {
        const q = it.p ?? clamp(p * 3 - 1 - i * 0.3); const g = easeOut(q); const lit = hl === i, quiet = hl !== undefined && !lit; const len = Math.max(0, bw * (it.crore / mx) * g);
        return (
          <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: top + i * rowH, height: rowH, opacity: quiet ? 0.42 : 1 }}>
            {lit && <div style={{ position: 'absolute', left: 20, right: 20, top: 3, bottom: 3, borderRadius: 12, background: 'rgba(226,166,28,0.26)', boxShadow: 'inset 0 0 0 2.5px rgba(166,110,12,0.55)' }} />}
            {q > 0 && <>
              <div style={{ position: 'absolute', left: 60, width: lw - 24, top: 0, height: rowH, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', textAlign: 'right', fontFamily: FONT.ui, fontWeight: 700, fontSize: 35, lineHeight: 1.22, color: C.ink, opacity: clamp(q * 3), transform: `translateX(${(1 - g) * -18}px)`, paddingTop: 7, boxSizing: 'border-box' }}>{it.label}</div>
              <div style={{ position: 'absolute', left: 60 + lw + 2, top: (rowH - 42) / 2, width: len, height: 42, borderRadius: '0 6px 6px 0', background: `linear-gradient(180deg, ${col}, ${deep})`, boxShadow: '0 5px 12px rgba(40,20,5,0.3), inset 0 2px 0 rgba(255,255,255,0.28)' }} />
              <div style={{ position: 'absolute', left: 60 + lw + 2 + len + 20, top: 0, height: rowH, display: 'flex', alignItems: 'center', opacity: clamp(q * 3) }}><Rupees n={it.crore * g} full={it.crore} s={lit ? 48 : 43} c={C.ink} /></div>
            </>}
          </div>
        );
      })}
      {note && <div style={{ position: 'absolute', left: 60, right: 60, bottom: 14, borderTop: '1.5px solid rgba(42,26,14,0.22)', paddingTop: 10 }}><Ui s={30} c={C.inkSoft} w={700}>{note}</Ui></div>}
    </Paper>
  );
};

/** One side of the balance: its heading and its figures. */
export type BalanceSide = { head: string; items: BudgetItem[] };
type BalanceCheckProps = { l: BalanceSide; r: BalanceSide; /** 0..1: the sheet arrives */ p?: number; /** 0..1: the left and the right sum appear */ sl?: number; sr?: number; /** 0..1: the "=" between the sums (drawn only if the sums really are equal) */ eq?: number;
  /** line under the sums */ note?: string; /** claim tag at the top right (default own = మా లెక్క; null for none) */ tag?: TagKind | null; /** top-left corner and width (default centred, 1640) */ x?: number; y?: number; w?: number };
/** Two columns of figures that come to the same total. The sums are added here from the items, so a wrong figure shows itself. */
export const BalanceCheck: React.FC<BalanceCheckProps> = ({ l, r, p = 1, sl = 0, sr = 0, eq = 0, note, tag = 'own', x, y, w = 1640 }) => {
  if (p <= 0) return null;
  const n = Math.max(l.items.length, r.items.length); const rh = n <= 3 ? 104 : 72, fs = n <= 3 ? 38 : 32, top = 152; const h = top + n * rh + 176 + (note ? 72 : 0); const sum = (b: BalanceSide) => b.items.reduce((a, i) => a + Math.round(i.crore * 100), 0); const L = sum(l), R = sum(r); const same = L === R;
  const col = (b: BalanceSide, tot: number, q: number, right: boolean, c: string) => (
    <div style={{ position: 'absolute', left: right ? '50%' : 0, width: '50%', top: 0, height: '100%', boxSizing: 'border-box', padding: right ? '30px 60px 0 84px' : '30px 84px 0 60px' }}>
      <div style={{ fontFamily: FONT.head, fontSize: 54, lineHeight: 1.35, color: c }}>{b.head}</div><div style={{ height: 5, marginTop: 14, borderRadius: 3, background: c, width: `${easeOut(clamp(p * 1.5 - 0.3)) * 100}%` }} />
      <div style={{ position: 'absolute', left: right ? 84 : 60, right: right ? 60 : 84, top }}>
        {b.items.map((it, i) => { const a = it.p ?? clamp(p * 3 - 1 - i * 0.4); return (
          <div key={i} style={{ height: rh, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, borderBottom: '1.5px solid rgba(42,26,14,0.18)', boxSizing: 'border-box', opacity: clamp(a * 1.6), transform: `translateY(${(1 - easeOut(a)) * 18}px)` }}>
            <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: fs, lineHeight: 1.25, color: C.ink, paddingTop: 6 }}>{it.label}</div>{!it.hide && <Digits text={grouped(it.crore, 2)} s={fs * 1.24} c={C.ink} />}</div>); })}
      </div>
      <div style={{ position: 'absolute', left: right ? 84 : 60, right: right ? 60 : 84, top: top + n * rh + 16, opacity: clamp(q * 2) }}>
        <div style={{ height: 9, borderTop: `3px solid ${C.ink}`, borderBottom: `3px solid ${C.ink}`, width: `${easeOut(q) * 100}%`, marginLeft: 'auto' }} />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}><Rupees n={(tot / 100) * easeOut(q)} full={0.5} s={78} c={c} /></div>
      </div>
    </div>
  );
  return (
    <Paper x={x ?? (W - w) / 2} y={y ?? 535 - h / 2} w={w} h={h} p={p} pad={0} style={{ borderRadius: 14 }}>
      {col(l, L, sl, false, C.hill)}{col(r, R, sr, true, '#965F0A')}
      <div style={{ position: 'absolute', left: '50%', top: 40, width: 3, height: (top + n * rh - 40) * easeOut(p), marginLeft: -1.5, background: C.gold }} />
      {same && eq > 0 && <div style={{ position: 'absolute', left: '50%', top: top + n * rh + 50, width: 96, height: 96, marginLeft: -48, borderRadius: '50%', background: C.maroon, boxShadow: `0 0 0 5px ${C.paper}, 0 0 0 9px ${C.gold}, 0 12px 26px rgba(0,0,0,0.4)`, color: C.cream, fontFamily: FONT.ui, fontWeight: 800, fontSize: 74, lineHeight: '108px', textAlign: 'center', transform: `scale(${backOut(eq)})` }}>=</div>}
      {note && <div style={{ position: 'absolute', left: 60, right: 60, bottom: 14, textAlign: 'center' }}><Ui s={32} c={C.inkSoft} w={700}>{note}</Ui></div>}
      {tag && <div style={{ position: 'absolute', right: 44, top: -28 }}><Tag k={tag} s={38} p={clamp(p * 2 - 1)} /></div>}
    </Paper>
  );
};

// ---------------------------------------------------------------- the year ribbon
/** The years of the film, in order. */
export const YEARS: readonly number[] = [966, 1491, 1514, 1803, 1821, 1843, 1881, 1933, 1953, 1987, 2014, 2022, 2026];
type YearRibbonProps = {
  /** the year we are in now (must be in `years`) */ at: number; /** the year the marker comes from (default: no slide) */ from?: number;
  /** 0..1 progress of the slide */ p?: number; /** 0..1: the ribbon arrives */ appear?: number;
  /** top-left corner and width; 112 tall (default 100, 836, 1720: along the bottom of the safe area; y 136 for the top) */ x?: number; y?: number; w?: number;
  /** small text in a pill under the lit year (needs 60 px more below the ribbon) */ note?: string; /** other years, in order (default YEARS) */ years?: readonly number[];
};
/** The year ribbon: the current year is lit and a marker slides to it. Steps are even, not to scale; long gaps carry a break mark. */
export const YearRibbon: React.FC<YearRibbonProps> = ({ at, from, p = 1, appear = 1, x = 100, y = 836, w = 1720, note, years = YEARS }) => {
  if (appear <= 0) return null;
  const n = years.length; const ia = Math.max(0, years.indexOf(at)), ifr = from === undefined ? ia : Math.max(0, years.indexOf(from));
  const pos = lerp(ifr, ia, smooth(p)); const pad = 84; const step = (w - pad * 2) / Math.max(1, n - 1); const px = (i: number) => pad + i * step; const lineY = 82; const e = easeOut(appear);
  const moving = ifr !== ia && p > 0 && p < 1 ? Math.sin(p * Math.PI) : 0; const tight = step < 150;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: 112, borderRadius: 18, background: 'rgba(24,14,8,0.94)', border: `1.5px solid ${GOLD_LINE}`, boxShadow: '0 14px 36px rgba(0,0,0,0.5)', opacity: clamp(appear * 1.5), transform: `translateY(${(1 - e) * 40}px)` }}>
      <div style={{ position: 'absolute', left: px(0), top: lineY, width: (w - pad * 2) * e, height: 3, background: 'rgba(255,246,226,0.28)' }} />
      <div style={{ position: 'absolute', left: px(0), top: lineY, width: Math.max(0, px(pos) - px(0)) * e, height: 3, background: C.gold }} />
      {years.slice(1).map((yr, i) => yr - years[i] > 200 && <div key={yr} style={{ position: 'absolute', left: (px(i) + px(i + 1)) / 2 - 9, top: lineY - 11, width: 18, height: 25, background: 'rgb(26,16,10)', transform: 'skewX(-20deg)', borderLeft: '3px solid rgba(255,246,226,0.5)', borderRight: '3px solid rgba(255,246,226,0.5)', boxSizing: 'border-box' }} />)}
      {years.map((yr, i) => {
        const near = clamp(1 - Math.abs(i - pos)); const past = i <= pos + 0.01; const k = smooth(near); const push = tight ? clamp(1.6 - Math.abs(i - pos)) * Math.sign(i - pos) * 9 * (1 - k) : 0;
        return (
          <React.Fragment key={yr}>
            <div style={{ position: 'absolute', left: px(i) - 80 + push, top: 15 - 8 * k, width: 160, textAlign: 'center', fontFamily: FONT.ui, fontWeight: 800, fontSize: lerp(tight ? 32 : 33, 52, k), lineHeight: 1.2, color: k > 0.5 ? C.goldHi : past ? 'rgba(255,246,226,0.92)' : 'rgba(255,246,226,0.52)', textShadow: k > 0.5 ? '0 0 24px rgba(255,200,90,0.6)' : 'none', opacity: clamp(appear * 2.2 - i * 0.08) }}>{yr}</div>
            <div style={{ position: 'absolute', left: px(i) - 1.5, top: lineY - 7, width: 3, height: 17, borderRadius: 2, background: past ? C.gold : 'rgba(255,246,226,0.45)' }} />
          </React.Fragment>
        );
      })}
      <div style={{ position: 'absolute', left: px(pos) - 13, top: lineY - 11.5, width: 26, height: 26, background: C.goldHi, transform: `rotate(45deg) scale(${1 + 0.35 * moving})`, borderRadius: 4, boxShadow: `0 0 ${18 + 26 * moving}px rgba(255,205,100,0.95), 0 0 0 4px rgba(24,14,8,0.9)` }} />
      {note && <div style={{ position: 'absolute', left: clamp(px(ia) - 300, 0, w - 600), top: 119, width: 600, textAlign: px(ia) < 300 ? 'left' : px(ia) > w - 300 ? 'right' : 'center', opacity: clamp((p - 0.6) / 0.4), transform: `translateY(${(1 - easeOut((p - 0.6) / 0.4)) * -12}px)` }}><span style={{ display: 'inline-block', fontFamily: FONT.ui, fontWeight: 700, fontSize: 31, lineHeight: 1.35, color: C.goldHi, background: 'rgba(24,14,8,0.94)', border: `1.5px solid ${GOLD_LINE}`, borderRadius: 24, padding: '5px 22px 7px', whiteSpace: 'nowrap' }}>{note}</span></div>}
    </div>
  );
};

// ---------------------------------------------------------------- 1,000 years against 4,32,000
type KaliScaleProps = { /** 0..1: the board and the short bar arrive */ p?: number; /** 0..1: the long bar runs out of the picture to the right */ lp?: number; /** 0..1: the view pulls back until the long bar fits (give it 3 to 5 s) */ z?: number; /** 0..1: "×432" with the tag మా లెక్క */ xp?: number;
  /** label of the short and of the long bar */ short?: string; long?: string; /** top-left corner and width (default centred, 1720); 700 tall */ x?: number; y?: number; w?: number };
/** 1,000 years against 4,32,000 years, to scale all the way: both bars always share one scale, and the marks thin out as the view pulls back. */
export const KaliScale: React.FC<KaliScaleProps> = ({ p = 1, lp = 1, z = 0, xp = 0, short = 'పత్రంలోని గడువు · వెయ్యి', long = 'కలియుగం · 4,32,000 సంవత్సరాలు', x, y = 180, w = 1720 }) => {
  if (p <= 0) return null;
  const e = easeOut(p), iw = w - 120; const u0 = iw * 0.68, u1 = iw / 432; const u = Math.exp(lerp(Math.log(u0), Math.log(u1), smooth(z))); // px for 1,000 years
  const full = 432 * u, vis = Math.min(full, iw) * easeOut(lp); const over = clamp((full - iw) / 60); const barY = 356, sw = u * e; const steps = [1, 10, 100];
  const ruler = (step: number) => { const gap = u * step; const a = clamp((gap - 9) / 22); if (a <= 0) return null; const n = Math.min(Math.floor(432 / step), Math.floor(iw / gap)); return Array.from({ length: n }, (_, i) => (i + 1) % 10 === 0 && step < 100 && u * step * 10 >= 9 ? null : <div key={`${step}-${i}`} style={{ position: 'absolute', left: (i + 1) * gap - 1.25, top: 0, width: 2.5, height: step === 100 ? 100 : step === 10 ? 68 : 40, background: 'rgba(255,246,226,0.85)', opacity: a * clamp((vis - (i + 1) * gap) / 20) * (step === 1 ? 0.65 : 0.9) }} />); };
  return (
    <div style={{ position: 'absolute', left: x ?? (W - w) / 2, top: y, width: w, height: 700, ...panelBg, borderRadius: 24, boxSizing: 'border-box', opacity: clamp(p * 1.5), transform: `translateY(${(1 - e) * 50}px)` }}>
      <div style={{ position: 'absolute', left: 58, top: 0, width: iw, height: 700 }}>
        <div style={{ position: 'absolute', left: 0, top: 44, fontFamily: FONT.head, fontSize: 50, lineHeight: 1.4, color: C.hillHi, whiteSpace: 'nowrap', opacity: clamp(p * 2 - 0.6) }}>{short}</div>
        <div style={{ position: 'absolute', left: 0, top: 134, width: Math.max(sw, 3.6), height: 78, borderRadius: u > 30 ? '0 8px 8px 0' : 0, background: `linear-gradient(180deg, #63AE74, ${C.hill})`, boxShadow: `0 0 ${24 + 20 * z}px rgba(140,220,150,${0.35 + 0.4 * z})` }} />
        {/* the same length carried down to the long bar */}
        <div style={{ position: 'absolute', left: Math.max(sw, 3.6) - 2, top: 212, height: (barY - 212 + 100) * clamp(lp * 2), borderLeft: `3px dashed ${C.hillHi}`, opacity: 0.8 }} />
        {z > 0.75 && <div style={{ position: 'absolute', left: 22, top: 146, display: 'flex', alignItems: 'center', gap: 14, opacity: clamp((z - 0.75) * 4) }}><div style={{ width: 0, height: 0, borderTop: '14px solid transparent', borderBottom: '14px solid transparent', borderRight: `24px solid ${C.hillHi}`, transform: `translateX(${(1 - easeOut((z - 0.75) * 4)) * 60}px)` }} /><Ui s={34} c={C.hillHi} w={800} style={{ marginTop: 8 }}>వెయ్యి ఇంతే</Ui></div>}
        <div style={{ position: 'absolute', left: 0, top: barY - 92, paddingLeft: 26, fontFamily: FONT.head, fontSize: 50, lineHeight: 1.4, color: C.goldHi, whiteSpace: 'nowrap', opacity: clamp(lp * 2.4 - 0.4) }}>{long}</div>
        <div style={{ position: 'absolute', left: 0, top: barY, width: iw + 1, height: 100, overflow: 'hidden', maskImage: over > 0 ? `linear-gradient(90deg, #000 84%, rgba(0,0,0,${1 - over}) 100%)` : undefined }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: vis, height: 100, borderRadius: over > 0 ? 0 : '0 10px 10px 0', background: `linear-gradient(180deg, ${C.turm}, ${C.turmDeep})` }} />
          <div style={{ position: 'absolute', left: 0, top: 0, width: Math.min(sw, vis), height: 100, background: C.hill }} />
          {steps.map(ruler)}
        </div>
        {over > 0 && lp > 0.8 && <div style={{ position: 'absolute', right: -34, top: barY + 26, opacity: clamp((lp - 0.8) * 5) * over }}><svg width={60} height={48} viewBox="0 0 60 48"><path d="M6 6 L26 24 L6 42 M30 6 L50 24 L30 42" fill="none" stroke={C.goldHi} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" /></svg></div>}
        <div style={{ position: 'absolute', left: 0, top: barY + 112, opacity: clamp(lp * 2 - 1) }}><Ui s={30} c="rgba(255,246,226,0.75)" w={700}>{u > 60 ? 'ఒక్కో గీత = 1,000' : u * 10 > 60 ? 'ఒక్కో గీత = 10,000' : 'పెద్ద గీత = 1,00,000'}</Ui></div>
        {xp > 0 && <div style={{ position: 'absolute', right: 0, top: barY + 116, display: 'flex', alignItems: 'center', gap: 34 }}>
          <Tag k="own" s={44} p={clamp(xp * 2 - 0.9)} />
          <div style={{ fontFamily: FONT.head, fontSize: 190, lineHeight: 1.12, color: C.goldHi, textShadow: '0 6px 40px rgba(255,190,70,0.5)', opacity: clamp(xp * 2), transform: `scale(${0.5 + 0.5 * backOut(xp)})`, transformOrigin: '100% 60%' }}>×{Math.round(lerp(1, 432, easeOut(xp)))}</div>
        </div>}
      </div>
    </div>
  );
};

type KaliDotsProps = { /** 0..1: the board and the first dot (1,000) */ p?: number; /** 0..1: the view pulls back until all 432 dots are in the picture (give it 3 to 5 s) */ z?: number; /** 0..1: "×432" with the tag మా లెక్క */ xp?: number;
  /** words for one dot, for all the dots, and the small line over the second */ one?: string; all?: string; kicker?: string; /** top-left corner (default centred, 125); 1720 x 800 */ x?: number; y?: number };
/** 1 against 432 as dots (24 x 18, exactly 432). One dot is 1,000 years; the first one stays bright. */
export const KaliDots: React.FC<KaliDotsProps> = ({ p = 1, z = 0, xp = 0, one = '1,000 సంవత్సరాలు', all = '4,32,000 సంవత్సరాలు', kicker = 'కలియుగం · సంప్రదాయం ప్రకారం', x = 100, y = 125 }) => {
  if (p <= 0) return null;
  const e = easeOut(p), g = 39.5, k = Math.exp(lerp(Math.log(11), 0, smooth(z))); const col = 1040;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 1720, height: 800, ...panelBg, borderRadius: 24, boxSizing: 'border-box', overflow: 'hidden', opacity: clamp(p * 1.5), transform: `translateY(${(1 - e) * 50}px)` }}>
      <svg width={960} height={726} viewBox="0 0 960 726" style={{ position: 'absolute', left: 40, top: 36 }}>
        <g transform={`scale(${k})`}>
          {Array.from({ length: 432 }, (_, i) => { const cx = (i % 24 + 0.5) * g, cy = (Math.floor(i / 24) + 0.5) * g; if (i && (cx - 14) * k > 960) return null; return <circle key={i} cx={cx} cy={cy} r={i ? 12 : 12 * backOut(p)} fill={i ? C.turmDeep : '#FFF0B8'} opacity={i ? clamp(z * 12) * 0.92 : 1} />; })}
          <circle cx={g / 2} cy={g / 2} r={17} fill="none" stroke={C.goldHi} strokeWidth={2.6} opacity={clamp(p * 2 - 1)} />
        </g>
      </svg>
      <div style={{ position: 'absolute', left: col, top: 70, width: 630 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 22, opacity: clamp(p * 2 - 0.8) }}><div style={{ flex: 'none', width: 34, height: 34, borderRadius: '50%', background: '#FFF0B8', boxShadow: `0 0 0 5px #2A1A0E, 0 0 0 9px ${C.goldHi}` }} /><div style={{ fontFamily: FONT.head, fontSize: 58, lineHeight: 1.45, color: '#FFF0B8', whiteSpace: 'nowrap' }}>{one}</div></div>
        <div style={{ marginTop: 40, opacity: clamp(z * 4 - 1.6), transform: `translateX(${(1 - easeOut(clamp(z * 4 - 1.6))) * 30}px)` }}><Ui s={34} c="rgba(255,246,226,0.82)" w={700}>{kicker}</Ui><div style={{ fontFamily: FONT.head, fontSize: 58, lineHeight: 1.45, color: C.goldHi, whiteSpace: 'nowrap' }}>{all}</div></div>
        {xp > 0 && <div style={{ marginTop: 44 }}><div style={{ fontFamily: FONT.head, fontSize: 190, lineHeight: 1.12, color: C.goldHi, whiteSpace: 'nowrap', opacity: clamp(xp * 2), transform: `scale(${0.5 + 0.5 * backOut(xp)})`, transformOrigin: '0 60%' }}>{Math.round(lerp(1, 432, easeOut(xp)))}<span style={{ fontSize: 88 }}> రెట్లు</span></div><div style={{ marginTop: 26 }}><Tag k="own" s={44} p={clamp(xp * 2 - 0.9)} /></div></div>}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- the two rivers
const LON = [77.55, 81.0], LAT = [12.2, 14.45];
const RM = { w: 1300, h: 830 };
const geo = (lon: number, lat: number): [number, number] => [((lon - LON[0]) / (LON[1] - LON[0])) * RM.w, ((LAT[1] - lat) / (LAT[1] - LAT[0])) * RM.h];
/** Smooth hand-like line through points (Catmull-Rom). */
const curve = (pts: [number, number][]) => { let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(pts.length - 1, i + 2)]; d += ` C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`; } return d; };
// Rough courses (longitude, latitude). On the ground the Suvarnamukhi is the NORTHERN river (past Tirupati and Srikalahasti) and the
// Palar the SOUTHERN one (Vellore, Kanchipuram). Tirupati stands just north of the Suvarnamukhi.
const SUV: [number, number][] = ([[79.02, 13.4], [79.18, 13.52], [79.33, 13.57], [79.47, 13.58], [79.6, 13.66], [79.72, 13.77], [79.88, 13.9], [80.02, 14.0], [80.15, 14.08]] as [number, number][]).map(([a, b]) => geo(a, b));
const PAL: [number, number][] = ([[77.78, 13.36], [78.05, 13.12], [78.3, 12.88], [78.58, 12.68], [78.75, 12.8], [79.0, 12.93], [79.3, 12.92], [79.6, 12.83], [79.88, 12.66], [80.15, 12.47]] as [number, number][]).map(([a, b]) => geo(a, b));
const COAST: [number, number][] = ([[80.02, 14.55], [80.13, 14.25], [80.15, 14.08], [80.22, 13.8], [80.24, 13.55], [80.33, 13.35], [80.3, 13.08], [80.25, 12.8], [80.15, 12.47], [80.0, 12.1]] as [number, number][]).map(([a, b]) => geo(a, b));
type RiverMapProps = { /** 0..1: the sheet and the coast arrive */ p?: number; /** 0..1: each river draws itself from its source to the sea, then its name */ palar?: number; suvarna?: number; /** 0..1: the land between them fills with pencil hatching */ land?: number; /** 0..1: the dot for తిరుపతి */ dot?: number;
  /** words on the land between (up to two short lines, '\n' breaks) */ landLabel?: string; /** top-left corner and width (default centred, 1300; height = 0.638 x w) */ x?: number; y?: number; w?: number; rot?: number };
/** A pencil sketch of two rivers and the land between them. A schematic, not a survey map: no borders, no scale, and it says నమూనా పటం. */
export const RiverMap: React.FC<RiverMapProps> = ({ p = 1, palar = 1, suvarna = 1, land = 0, dot = 1, landLabel = 'రెండు నదుల మధ్య దేశం', x, y = 120, w = 1300, rot = -0.6 }) => {
  if (p <= 0) return null;
  const k = w / RM.w; const e = easeOut(p); const s1 = curve(SUV), s2 = curve(PAL), co = curve(COAST); const river = '#2E6C93'; const T = geo(79.42, 13.67);
  const between = `${s2} L${COAST[7][0]} ${COAST[7][1]} L${COAST[6][0]} ${COAST[6][1]} L${COAST[5][0]} ${COAST[5][1]} L${COAST[4][0]} ${COAST[4][1]} L${COAST[3][0]} ${COAST[3][1]} L${SUV.slice().reverse().map((q) => q.map((n) => n.toFixed(1)).join(' ')).join(' L')} Q${(SUV[0][0] + PAL[0][0]) / 2} ${SUV[0][1] + 34} ${PAL[0][0]} ${PAL[0][1]} Z`;
  const hatch = Array.from({ length: 78 }, (_, i) => i); const dash = (q: number) => ({ pathLength: 1, strokeDasharray: 1.001, strokeDashoffset: 1 - easeOut(q) }); const lab = (q: number) => clamp(q * 2.4 - 1.4); const de = backOut(dot);
  const txt = (s: number, c: string): React.CSSProperties => ({ fontFamily: FONT.head, fontSize: s, fill: c, paintOrder: 'stroke', stroke: '#EFDDB4', strokeWidth: 9, strokeLinejoin: 'round' });
  const hills: [number, number, number][] = [[79.36, 13.83, 1.15], [79.2, 13.86, 0.95], [79.04, 13.83, 0.8], [78.9, 13.9, 0.65]];
  return (
    <div style={{ position: 'absolute', left: x ?? (W - w) / 2, top: y, width: w, height: RM.h * k, opacity: clamp(p * 1.6), transform: `translateY(${(1 - e) * 60}px) rotate(${rot}deg)` }}>
      <OldSheet w={w} h={RM.h * k} seed={12} />
      <svg width={w} height={RM.h * k} viewBox={`0 0 ${RM.w} ${RM.h}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        <defs><clipPath id="rmLand"><path d={between} /></clipPath><linearGradient id="rmFade" x1="0" y1="0" x2="1" y2="0"><stop offset="0.07" stopColor="#fff" stopOpacity="0" /><stop offset="0.42" stopColor="#fff" stopOpacity="1" /></linearGradient><mask id="rmMask"><rect width={RM.w} height={RM.h} fill="url(#rmFade)" /></mask><clipPath id="rmSheet"><rect x={12} y={12} width={RM.w - 24} height={RM.h - 24} /></clipPath></defs>
        <g clipPath="url(#rmSheet)">
          {/* sea: short pencil waves off the coast */}
          <g opacity={clamp(p * 2 - 0.8)}>{Array.from({ length: 34 }, (_, i) => { const r = seeded(i + 40); const yy = 34 + (i % 12) * 66 + r() * 22, xx = 1108 + Math.floor(i / 12) * 62 + r() * 24; return <path key={i} d={`M${xx} ${yy} q8 -9 16 0 t16 0`} fill="none" stroke={river} strokeWidth={2.4} opacity={0.42} strokeLinecap="round" />; })}</g>
          <path d={co} fill="none" stroke="#5B3513" strokeWidth={4.5} strokeLinecap="round" {...dash(clamp(p * 1.4 - 0.3))} /><path d={co} transform="translate(5 3)" fill="none" stroke="#5B3513" strokeWidth={1.6} opacity={0.5} {...dash(clamp(p * 1.4 - 0.4))} />
          {land > 0 && <g mask="url(#rmMask)"><g clipPath="url(#rmLand)"><path d={between} fill={C.turm} opacity={0.3 * clamp(land * 1.4)} />{hatch.map((i) => { const a = clamp(land * 2.2 - i / 66); return a <= 0 ? null : <path key={i} d={`M${146 + i * 20} ${90 + (i % 3) * 4} l${-506 * easeOut(a)} ${770 * easeOut(a)}`} stroke={C.turmDeep} strokeWidth={2.2} opacity={0.5} />; })}</g></g>}
          <g stroke="#5B3513" fill="none" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" opacity={clamp(p * 2 - 1) * 0.75}>{hills.map(([a, b, s], i) => { const [hx, hy] = geo(a, b); return <path key={i} transform={`translate(${hx} ${hy}) scale(${s})`} d="M-40 16 Q-22 -26 -6 -24 Q12 -22 34 16 M-14 -14 q-6 14 -4 22 M4 -14 q8 12 8 22" />; })}</g>
          {([[s2, palar], [s1, suvarna]] as [string, number][]).map(([d, q], i) => q > 0 && <g key={i} fill="none" strokeLinecap="round" stroke={river}><path d={d} strokeWidth={11} opacity={0.95} {...dash(q)} /><path d={d} strokeWidth={3} stroke="#A9D3E6" transform="translate(-1 -2)" {...dash(q)} /><path d={d} strokeWidth={1.8} opacity={0.6} transform="translate(5 9)" {...dash(q)} /></g>)}
        </g>
        <g opacity={lab(suvarna)}><text x={806} y={118} textAnchor="end" style={txt(54, '#1F4F70')} transform={`translate(${(1 - lab(suvarna)) * -14} 0)`}>సువర్ణముఖి</text><path d="M806 132 Q842 150 850 190" fill="none" stroke="#1F4F70" strokeWidth={3} strokeDasharray="7 7" /></g>
        <g opacity={lab(palar)}><text x={600} y={706} textAnchor="middle" style={txt(56, '#1F4F70')} transform={`translate(${(1 - lab(palar)) * -14} 0)`}>పాలారు</text></g>
        {land > 0 && <g opacity={clamp(land * 2.4 - 1.4)}>{landLabel.split('\n').map((ln, i, a) => <text key={i} x={690} y={456 + (i - (a.length - 1) / 2) * 62} textAnchor="middle" style={txt(50, C.maroon)}>{ln}</text>)}</g>}
        <text transform="translate(1222 560) rotate(-90)" textAnchor="middle" style={{ ...txt(34, '#1F4F70'), fontFamily: FONT.ui, fontWeight: 700, opacity: clamp(p * 2 - 1) }}>బంగాళాఖాతం</text>
        {dot > 0 && <g transform={`translate(${T[0]} ${T[1]})`}><circle r={13 + 34 * clamp(dot)} fill="none" stroke={C.red} strokeWidth={3} opacity={dot < 1 ? 1 - dot : 0} /><g transform={`scale(${de})`}><circle r={14} fill={C.red} stroke="#FFF3D6" strokeWidth={4} /></g><text x={-26} y={16} textAnchor="end" style={txt(50, C.red)} opacity={clamp(dot * 2 - 0.8)}>తిరుపతి</text></g>}
        {/* north */}
        <g transform="translate(92 104)" opacity={clamp(p * 2 - 1)} stroke="#5B3513" fill="none" strokeWidth={3.6} strokeLinecap="round"><path d="M0 46 V-34 M-13 -14 L0 -36 L13 -14" /><text x={0} y={92} textAnchor="middle" style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: 32, fill: '#5B3513', stroke: 'none' }}>ఉత్తరం</text></g>
        <text x={48} y={RM.h - 40} style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 33, fill: 'rgba(60,32,8,0.82)' }}>నమూనా పటం · కొలతలకు కాదు</text>
      </svg>
    </div>
  );
};

// ---------------------------------------------------------------- what the coins would weigh
/** A plain gold coin (rings, dots and a small diamond: no figure, no letters). */
export const PlainCoin: React.FC<{ d: number; style?: React.CSSProperties }> = ({ d, style }) => (
  <svg width={d} height={d} viewBox="0 0 100 100" style={{ display: 'block', overflow: 'visible', filter: `drop-shadow(0 ${d * 0.06}px ${d * 0.07}px rgba(0,0,0,0.55))`, ...style }}>
    <defs><linearGradient id="pcg" x1="0.1" y1="0" x2="0.8" y2="1"><stop offset="0" stopColor="#FFF0B8" /><stop offset="0.35" stopColor="#F2C14E" /><stop offset="0.75" stopColor="#C98A1C" /><stop offset="1" stopColor="#8F5C0C" /></linearGradient><linearGradient id="pcf" x1="0.9" y1="1" x2="0.1" y2="0"><stop offset="0" stopColor="#FFE59A" /><stop offset="0.5" stopColor="#E8B23C" /><stop offset="1" stopColor="#B87A14" /></linearGradient></defs>
    <circle cx={50} cy={53} r={49} fill="#7A4C08" /><circle cx={50} cy={50} r={49} fill="url(#pcg)" /><circle cx={50} cy={50} r={42} fill="url(#pcf)" stroke="#8F5C0C" strokeWidth={1.2} />
    {Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return <circle key={i} cx={50 + Math.cos(a) * 36.5} cy={50 + Math.sin(a) * 36.5} r={1.9} fill="#8F5C0C" opacity={0.75} />; })}
    <circle cx={50} cy={50} r={29} fill="none" stroke="#8F5C0C" strokeWidth={1.6} /><path d="M50 32 L68 50 L50 68 L32 50 Z" fill="none" stroke="#8F5C0C" strokeWidth={2.4} /><path d="M50 41 L59 50 L50 59 L41 50 Z" fill="#8F5C0C" opacity={0.7} /><path d="M16 34 A38 38 0 0 1 42 13" fill="none" stroke="#FFF9DC" strokeWidth={4} strokeLinecap="round" opacity={0.85} />
  </svg>
);
type CoinWeighProps = { /** 0..1: the board, the tag and both coins arrive */ p?: number; /** 0..1: the left result (about 4,760 kg) counts up */ a?: number; /** 0..1: the right result (about 21,000 kg) counts up */ b?: number; /** 0..1: the bracket "4 రెట్లకు పైగా" */ br?: number;
  /** line under the board's heading; null for none */ note?: string | null; /** top-left corner and width (default centred, 1720); 800 tall */ x?: number; y?: number; w?: number };
/** What fourteen lakh coins would weigh if the coin were small, and if it were large. The figures are fixed on purpose: both results
 *  always stand on one board under the tag మా లెక్క, and there is no money value anywhere. One small bar stands for 1,000 kg. */
export const CoinWeigh: React.FC<CoinWeighProps> = ({ p = 1, a = 0, b = 0, br = 0, note = 'నాణెం బరువు ఎంతో మాకు దొరికిన ఏ గ్రంథమూ చెప్పలేదు', x, y = 135, w = 1720 }) => {
  if (p <= 0) return null;
  const e = easeOut(p); const cw = w / 2;
  const cols = [{ d: 112, cap: 'విజయనగర కాలపు మామూలు నాణెం', g: 'సుమారు 3.4 గ్రాములు', pre: 'సుమారు', kg: 4760, q: a, c: '#F2C14E' }, { d: 184, cap: 'బ్రిటిష్ మ్యూజియం రామ టంకా', g: 'దాదాపు 15 గ్రాములు', pre: 'దాదాపు', kg: 21000, q: b, c: '#F2C14E' }];
  return (
    <div style={{ position: 'absolute', left: x ?? (W - w) / 2, top: y, width: w, height: 800, ...panelBg, borderRadius: 24, boxSizing: 'border-box', opacity: clamp(p * 1.5), transform: `translateY(${(1 - e) * 50}px)` }}>
      <div style={{ position: 'absolute', left: 50, right: 50, top: 22, height: 74, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><Tag k="own" s={42} p={clamp(p * 2 - 0.7)} />{note && <Ui s={34} c="rgba(255,246,226,0.9)" w={700} style={{ opacity: clamp(p * 2 - 1), marginTop: 8 }}>{note}</Ui>}</div>
      <div style={{ position: 'absolute', left: cw - 1.5, top: 122, width: 3, height: 540 * e, background: `linear-gradient(180deg, rgba(231,178,74,0), ${C.gold} 20%, ${C.gold} 80%, rgba(231,178,74,0))` }} />
      {cols.map((c, i) => {
        const q = c.q, arr = clamp(p * 1.8 - 0.5 - i * 0.25); const v = Math.round((c.kg * easeOut(q)) / 10) * 10; const n = c.kg / 1000;
        return (
          <div key={i} style={{ position: 'absolute', left: i * cw, top: 108, width: cw, height: 560, textAlign: 'center' }}>
            <div style={{ position: 'absolute', left: 60, right: 40, top: 0, height: 200, display: 'flex', alignItems: 'center', gap: 30, opacity: clamp(arr * 1.8) }}>
              <div style={{ width: 190, flex: 'none', display: 'flex', justifyContent: 'center' }}><PlainCoin d={c.d} style={{ transform: `translateY(${(1 - backOut(arr)) * -120}px) rotate(${(1 - easeOut(arr)) * -160}deg)` }} /></div>
              <div style={{ textAlign: 'left' }}><Ui s={35} c={C.cream} w={700} style={{ whiteSpace: 'nowrap' }}>{c.cap}</Ui><div style={{ fontFamily: FONT.head, fontSize: 56, lineHeight: 1.4, color: C.goldHi, whiteSpace: 'nowrap' }}>{c.g}</div></div>
            </div>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 208, fontFamily: FONT.head, fontSize: 52, lineHeight: 1.3, color: C.cream, opacity: clamp(q * 3) }}>× 14,00,000 నాణేలు</div>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 284, display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 18, opacity: clamp(q * 2.4 - 0.3), transform: `scale(${0.85 + 0.15 * backOut(q)})` }}>
              <Ui s={42} c={C.goldHi} w={800}>{c.pre}</Ui><Digits text={inr(v)} s={112} c={C.goldHi} /><span style={{ fontFamily: FONT.head, fontSize: 54, lineHeight: 1.2, color: C.goldHi }}>కిలోలు</span>
            </div>
            <div style={{ position: 'absolute', left: 60, right: 60, top: 446, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '10px 7px' }}>
              {Array.from({ length: Math.ceil(n) }, (_, j) => { const part = Math.min(1, n - j); const g = clamp(q * (Math.ceil(n) + 6) / 2.2 - j * 0.45); return (
                <svg key={j} width={56 * part} height={28} viewBox={`0 0 ${56 * part} 28`} style={{ opacity: clamp(g * 2), transform: `translateY(${(1 - backOut(g)) * -34}px)`, overflow: 'hidden' }}><path d="M2 27 L9 9 H47 L54 27 Z" fill="#C98A1C" /><path d="M9 9 L15 2 H41 L47 9 Z" fill="#FFE59A" /><path d="M9 9 H47 L50 17 H6 Z" fill="#F2C14E" /></svg>); })}
            </div>
            {i === 0 && <Ui s={30} c="rgba(255,246,226,0.82)" w={700} style={{ position: 'absolute', left: 0, right: 0, top: 492, opacity: clamp(q * 2 - 1) }}>ఒక్కో కడ్డీ = 1,000 కిలోలు</Ui>}
          </div>
        );
      })}
      {br > 0 && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 664, height: 130 }}>
          <svg width={w} height={60} style={{ position: 'absolute', left: 0, top: 0 }}><path d={`M${cw / 2} 6 V34 H${cw * 1.5} V6`} fill="none" stroke={C.goldHi} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1.001} strokeDashoffset={1 - easeOut(br)} /></svg>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, textAlign: 'center' }}><span style={{ display: 'inline-block', background: C.turm, color: C.ink, fontFamily: FONT.head, fontSize: 54, lineHeight: 1.36, padding: '10px 40px 4px', borderRadius: 16, boxShadow: '0 12px 30px rgba(0,0,0,0.5)', opacity: clamp(br * 2 - 0.5), transform: `scale(${0.6 + 0.4 * backOut(clamp(br * 1.5 - 0.5))})` }}>4 రెట్లకు పైగా తేడా</span></div>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- one day in numbers, and two seals
/** n: the value · dp: decimals (0) · pre: before it (₹) · unit: after it, smaller (కోట్లు) · cap: what it counts · more: small words under the number (కి పైగా) · c: colour of the number · p: 0..1. */
export type DayNumber = { n: number; dp?: number; pre?: string; unit?: string; cap: string; more?: string; icon?: IconKind; c?: string; p?: number };
type DayNumbersProps = { /** the day, as a line (2026 డిసెంబరు 27) */ date: string; /** small words before the date */ kicker?: string; items: DayNumber[]; /** 0..1: the date line arrives */ p?: number; /** seconds (sp.T): a slow breath in the cards */ t?: number; /** top-left corner and width (default centred, 1740) */ x?: number; y?: number; w?: number };
/** Two to four big numbers of one day side by side under a date line. 620 tall. */
export const DayNumbers: React.FC<DayNumbersProps> = ({ date, kicker, items, p = 1, t = 0, x, y = 210, w = 1740 }) => {
  if (p <= 0) return null;
  const e = easeOut(p), n = items.length, gap = 32, cw = (w - gap * (n - 1)) / n; const cols = [C.goldHi, C.hillHi, '#FFB98A', C.cream];
  const finOf = (it: DayNumber) => `${it.pre ?? ''}${grouped(it.n, it.dp ?? 0)}`; const fs = Math.min(136, ...items.map((it) => (cw - 70) / (finOf(it).length * 0.555 + (it.unit ? 1.35 : 0)))); // one size, one baseline
  return (
    <div style={{ position: 'absolute', left: x ?? (W - w) / 2, top: y, width: w }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 28, height: 120, opacity: clamp(p * 1.6) }}>
        <div style={{ flex: 1, height: 3, background: C.gold, transform: `scaleX(${e})`, transformOrigin: '100% 50%', opacity: 0.8 }} />
        <div style={{ textAlign: 'center' }}>{kicker && <Ui s={34} c={C.goldHi} w={700} style={{ textShadow: shadow }}>{kicker}</Ui>}<div style={{ fontFamily: FONT.head, fontSize: 68, lineHeight: 1.3, color: C.cream, textShadow: shadow, whiteSpace: 'nowrap', clipPath: `inset(-20% ${(1 - e) * 50}% -20% ${(1 - e) * 50}%)` }}>{date}</div></div>
        <div style={{ flex: 1, height: 3, background: C.gold, transform: `scaleX(${e})`, transformOrigin: '0 50%', opacity: 0.8 }} />
      </div>
      {items.map((it, i) => {
        const q = it.p ?? 1; if (q <= 0) return null; const col = it.c ?? cols[i % 4]; const g = easeOut(q); const txt = `${it.pre ?? ''}${grouped(it.n * g, it.dp ?? 0)}`;
        return (
          <div key={i} style={{ position: 'absolute', left: i * (cw + gap), top: 172, width: cw, height: 430, ...panelBg, borderRadius: 22, boxSizing: 'border-box', overflow: 'hidden', textAlign: 'center', opacity: clamp(q * 2), transform: `translateY(${(1 - backOut(clamp(q * 1.4))) * 80 + Math.sin(t * 0.8 + i * 2) * 3}px)` }}>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 9, background: col, transform: `scaleX(${g})` }} />
            <div style={{ position: 'absolute', left: 0, right: 0, top: 40, display: 'flex', justifyContent: 'center' }}><div style={{ width: 84, height: 84, borderRadius: '50%', border: `3px solid ${col}`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box' }}><Icon k={it.icon ?? 'people'} s={48} c={col} /></div></div>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 140, height: 156, display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: fs * 0.13, lineHeight: '156px' }}><Digits text={txt} s={fs} c={col} />{it.unit && <span style={{ fontFamily: FONT.head, fontSize: fs * 0.42, color: col }}>{it.unit}</span>}</div>
            <div style={{ position: 'absolute', left: 24, right: 24, top: 292, opacity: clamp(q * 2 - 0.8) }}>{it.more && <Ui s={33} c={col} w={700}>{it.more}</Ui>}<div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: 40, lineHeight: 1.35, color: C.cream, marginTop: it.more ? 0 : 20 }}>{it.cap}</div></div>
          </div>
        );
      })}
    </div>
  );
};

/** One round seal impression in lac: rings and a letter-less device. k 'petal': eight petals · 'lattice': crossed lines. d: diameter. */
export const SealMark: React.FC<{ k?: 'petal' | 'lattice'; d?: number; c?: string; p?: number }> = ({ k = 'petal', d = 320, c = '#A3221C', p = 1 }) => {
  if (p <= 0) return null;
  const press = clamp(p / 0.45), after = clamp((p - 0.45) / 0.55); const id = `sm${k}${c.replace('#', '')}`;
  const blob = React.useMemo(() => { const r = seeded(k === 'petal' ? 3 : 9); const n = 22; const pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, q = 92 + r() * 7; return [100 + Math.cos(a) * q, 100 + Math.sin(a) * q] as [number, number]; }); return `${pts.map((a, i) => { const b = pts[(i + 1) % n]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return i ? `Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}` : `M${m[0].toFixed(1)} ${m[1].toFixed(1)}`; }).join(' ')} Q${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} ${((pts[0][0] + pts[1][0]) / 2).toFixed(1)} ${((pts[0][1] + pts[1][1]) / 2).toFixed(1)} Z`; }, [k]);
  const device = (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round"><circle cx={100} cy={100} r={76} strokeWidth={4.5} /><circle cx={100} cy={100} r={66} strokeWidth={2} />
      {Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return <circle key={i} cx={100 + Math.cos(a) * 71} cy={100 + Math.sin(a) * 71} r={1.2} strokeWidth={1.8} />; })}
      {k === 'petal' ? <><g strokeWidth={3}>{Array.from({ length: 8 }, (_, i) => <path key={i} transform={`rotate(${i * 45} 100 100)`} d="M100 82 Q86 62 100 42 Q114 62 100 82 Z" />)}</g><circle cx={100} cy={100} r={12} strokeWidth={3.4} /><circle cx={100} cy={100} r={4} strokeWidth={3} /></>
        : <g strokeWidth={3}><path d="M100 44 L156 100 L100 156 L44 100 Z" /><path d="M81.3 62.7 L137.3 118.7 M62.7 81.3 L118.7 137.3 M118.7 62.7 L62.7 118.7 M137.3 81.3 L81.3 137.3" strokeWidth={2.4} />{[[100, 62.7], [100, 137.3], [62.7, 100], [137.3, 100], [81.3, 81.3], [118.7, 81.3], [81.3, 118.7], [118.7, 118.7], [100, 100]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r={2} strokeWidth={3} />)}</g>}
    </g>
  );
  return (
    <svg width={d} height={d} viewBox="0 0 200 200" style={{ display: 'block', overflow: 'visible', opacity: clamp(p * 5), transform: `scale(${1 + (1 - easeOut(press)) * 0.55 - Math.sin(after * Math.PI) * 0.025})`, filter: `drop-shadow(0 ${lerp(34, 9, press)}px ${lerp(34, 10, press)}px rgba(0,0,0,0.5))` }}>
      <defs><radialGradient id={id} cx="0.36" cy="0.3" r="0.85"><stop offset="0" stopColor="#fff" stopOpacity="0.42" /><stop offset="0.4" stopColor="#fff" stopOpacity="0.06" /><stop offset="1" stopColor="#000" stopOpacity="0.45" /></radialGradient></defs>
      <path d={blob} fill={c} /><path d={blob} fill={`url(#${id})`} /><circle cx={100} cy={100} r={81} fill="rgba(0,0,0,0.16)" /><path d="M43 43 A81 81 0 0 1 157 43" fill="none" stroke="rgba(0,0,0,0.3)" strokeWidth={2.4} strokeLinecap="round" /><path d="M157 157 A81 81 0 0 1 43 157" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={1.8} strokeLinecap="round" />
      <g stroke="rgba(255,225,205,0.55)" transform="translate(1.3 1.5)">{device}</g><g stroke="rgba(50,4,2,0.72)">{device}</g>
    </svg>
  );
};
type SealPairProps = { /** 0..1: each seal is pressed (0.6 to 0.8 s; the hit is at 0.45) */ a?: number; b?: number; /** caption and small line of each */ ca: string; cb: string; na?: string; nb?: string; /** centre of the pair, top of the seals (default 960, 210) */ x?: number; y?: number; /** diameter of a seal (390) and distance between the centres (760) */ d?: number; gap?: number; /** caption colour: light on a dark ground, ink on paper */ tone?: 'light' | 'ink' };
/** Two seal impressions side by side with captions. The devices are abstract: never a picture of the real seals. */
export const SealPair: React.FC<SealPairProps> = ({ a = 1, b = 1, ca, cb, na, nb, x = 960, y = 210, d = 390, gap = 760, tone = 'light' }) => (
  <>{([[a, ca, na, 'petal', '#A3221C', -1], [b, cb, nb, 'lattice', '#7A1F35', 1]] as [number, string, string | undefined, 'petal' | 'lattice', string, number][]).map(([q, cap, note, k, c, sg]) => q > 0 && (
    <div key={k} style={{ position: 'absolute', left: x + (sg * gap) / 2 - gap / 2, top: y, width: gap, textAlign: 'center' }}>
      <div style={{ width: d, margin: '0 auto', transform: `rotate(${sg * 5}deg)` }}><SealMark k={k} c={c} d={d} p={q} /></div>
      <Rv p={clamp(q * 2 - 1)} dy={18}><div style={{ fontFamily: FONT.head, fontSize: 56, lineHeight: 1.4, marginTop: 26, color: tone === 'light' ? C.cream : C.ink, textShadow: tone === 'light' ? shadow : undefined }}>{cap}</div>{note && <Ui s={36} w={700} c={tone === 'light' ? C.goldHi : C.inkSoft} style={{ textShadow: tone === 'light' ? shadow : undefined }}>{note}</Ui>}</Rv>
    </div>
  ))}</>
);

// ---------------------------------------------------------------- demo: one page per component, 6 seconds each
// research/tirumala/stills.sh src/tirumala.entry.tsx TirumalaKitDemo <outDir> 2,5.5,8,11.5,…   (page n runs from 6n to 6n + 6)
const PAGE = 6;
type DemoPage = { name: string; r: (t: number, T: number, at: (s: number, d?: number) => number) => React.ReactNode };
const DEMO: DemoPage[] = [
  { name: 'PlacesBoard', r: (t, T, at) => <><Ground t={T} tone="maroon" /><PlacesBoard t={T} p={at(0.1, 0.7)} focus={t > 1.2 && t < 3.2 ? 0 : undefined} rows={[
    { s: 'found', from: 'search', p: at(2.2, 0.9), line: 'భవిష్యోత్తర పురాణ భాగం, పదకొండో అధ్యాయం' }, { s: 'part', label: 'కొన్నింటిలో ఉంది', from: 'search', p: at(3.4, 0.9), line: 'ఆరు పుస్తకాలు, ఒక్కో దాంట్లో ఒక్కో రూపం' }, { s: 'none', from: 'wait', p: at(4.4, 0.9), line: 'ప్రచురితమైన పద్దుల్లో ఆ పేరుతో ఏదీ కనిపించలేదు' }]} /></> },
  { name: 'PlacesBoard compact · YearRibbon · Lower', r: (t, T, at) => <><Art id="01_hills_dawn" from={[0.4, 0.5, 1.05]} to={[0.5, 0.45, 1.2]} u={t / PAGE} scrim="B" />
    <YearRibbon at={1881} from={1803} appear={at(0.1, 0.6)} p={at(1.2, 1.5)} y={136} note="కనీసం 145 ఏళ్లుగా అచ్చులో ఉంది" /><Lower p={at(0.4, 0.6)} title="రావి చెట్టు" sub="స్వామి పుష్కరిణి దగ్గర" tag="bel" x={90} y={800} />
    <PlacesBoard compact p={at(0.5)} focus={t > 2 ? 0 : undefined} say={{ i: 0, text: 'పత్రం దొరికింది', p: at(3) }} rows={[{ s: 'found', from: 'wait', p: at(2.6, 1) }, { s: 'wait' }, { s: 'wait' }]} /><PlacesBoard compact anchor="tr" x={1864} y={420} rows={[{ s: 'found' }, { s: 'part' }, { s: 'none' }]} /></> },
  { name: 'AnswersBoard', r: (t, T, at) => <><Ground t={T} tone="hill" /><AnswersBoard p={at(0.1, 0.6)} focus={t > 4.6 ? 3 : undefined} rows={[
    { q: 'పురాణంలో ఉందా?', a: 'ఉంది', note: 'భవిష్యోత్తర పురాణ భాగం, అధ్యాయం 11', s: 'yes', p: at(0.4), ap: at(0.9, 0.7) }, { q: 'హుండీ, కలియుగాంతం ఆ పత్రంలో ఉన్నాయా?', a: 'లేవు', note: 'ఆ మాటలు వేరే రచనల్లో ఉన్నాయి', s: 'no', p: at(1.5), ap: at(2, 0.7) },
    { q: 'దేవస్థానం లెక్కల్లో ఉందా?', a: 'ప్రచురితమైన పద్దుల్లో ఆ పేరుతో లేదు', s: 'name', p: at(2.6), ap: at(3.1, 0.7) }, { q: 'ఆ పత్రం ఎక్కడైనా భద్రంగా ఉందా?', a: 'మాకు తెలియదు', s: 'unk', p: at(3.7), ap: at(4.2, 0.7) }]} /></> },
  { name: 'LoanPaper: the six fields write in', r: (t, T, at) => <><Ground t={T} tone="desk" /><LoanPaper p={at(0.1, 0.7)} fp={at(0.8, 4.4)} hl={t > 5.3 ? 'term' : undefined} /></> },
  { name: 'LoanPaper: three empty lines', r: (_t, T, at) => <><Ground t={T} tone="desk" /><LoanPaper extra={at(0.6, 1)} mp={[at(1.2), at(2.2), at(3.2)]} np={[at(1.7, 0.35), at(2.7, 0.35), at(4, 0.35)]} /></> },
  { name: 'LoanPaper compact · Quote', r: (t, T, at) => <><Art id="04_palm_leaf_desk" dim={0.35} from={[0.5, 0.5, 1.05]} to={[0.46, 0.5, 1.15]} u={t / PAGE} />
    <LoanPaper compact p={at(0.1, 0.6)} fp={{ who: 1, lender: 1, date: 1, sum: 1, term: at(1, 1), wit: at(2, 1) }} hl={t < 2.4 ? 'term' : undefined} extra={at(3.2, 0.7)} np={[at(4), at(4.3), at(4.6)]} />
    <Quote p={at(0.3, 0.7)} x={90} y={300} w={1140} text="ఈ ధనమంతా నీదే స్వామీ. నేను నీ ధనాన్ని కాపాడుతున్నవాడిని మాత్రమే." hl="ఈ ధనమంతా నీదే స్వామీ." mark={at(1.5, 0.9)} who="కుబేరుడి మాట" date="దేవస్థానం పుస్తకం, 2023" tag="rec" /></> },
  // the cells are exactly those of "The six-book table" in SEGMENTS.md, S03: nothing else may be written in it, and what is empty there stays empty
  { name: 'BookTable', r: (t, T, at) => <><Ground t={T} tone="teak" /><BookTable p={at(0.1, 1)} hl={t > 4.6 ? 2 : t > 3.4 ? 3 : undefined} hlFrom={t > 4.6 ? 3 : undefined} hlP={t > 4.6 ? at(4.6, 0.7) : at(3.4, 0.5)} foot="ఖాళీ గడి: ఈ వీడియోలో చెప్పని విషయం" footP={at(2.8, 0.6)} rows={[
    { h: 'హుండీ', cells: [{ t: 'లేదు', k: 'no', p: at(1.2) }, { t: 'లేదు', k: 'no', p: at(1.3) }, '', { t: 'ఉంది', k: 'yes', p: at(1.4) }, { t: 'భక్తుల\nముడుపులు', k: 'yes', p: at(1.5) }, ''] },
    { h: 'వడ్డీ', cells: ['', '', { t: 'యుగం ముగిసే వరకు\nవడ్డీ మాత్రమే', p: at(1.7) }, { t: 'చక్రవడ్డీ', k: 'hi', p: at(1.8) }, { t: 'నెలకు\n100కి 1', k: 'hi', p: at(1.9) }, { t: 'ఉంది ·\nరేటు లేదు', p: at(2) }] },
    { h: 'గడువు', cells: [{ t: 'వెయ్యేళ్లు', p: at(2.1) }, { t: 'వెయ్యేళ్ల\nలోపున', p: at(2.2) }, { t: 'కలియుగాంతం', k: 'hi', p: at(2.3) }, { t: 'వెయ్యేళ్లు', p: at(2.4) }, { t: 'లేదు', k: 'no', p: at(2.5) }, { t: 'వెయ్యేళ్లు', p: at(2.6) }] }]} /></> },
  { name: 'BookCard', r: (_t, T, at) => <><Ground t={T} tone="hill" /><BookCard p={at(0.2, 0.7)} op={at(0.9, 0.8)} b={BOOKS[3]} c={CLOTH[3]} kicker="అప్పు కథను ఎలా చూడాలి" text="ఇదంతా భగవంతుడి లీల. సమాజంలో మనుషులు ఎలా నడుచుకుంటారో చూపించడానికి." hl="ఇదంతా భగవంతుడి లీల." mark={at(2.4, 0.9)} foot="2023 పుస్తకంలోని మాట, మా తెలుగులో" tag="rec" /></> },
  { name: 'BudgetBars: in', r: (_t, T, at) => <><Ground t={T} tone="teak" /><BudgetBars p={at(0.1, 0.6)} sub="2026-27" items={[{ label: 'హుండీ, ఇతర మూలధన రాబడులు', crore: 1880, p: at(0.7, 1.1) }, { label: 'బ్యాంకు డిపాజిట్ల మీద వడ్డీ', crore: 1205, p: at(1.6, 1) }, { label: 'ప్రసాదాలు', crore: 650, p: at(2.4, 0.9) }, { label: 'దర్శనం టికెట్లు', crore: 310, p: at(3.1, 0.8) }, { label: 'తలనీలాలు', crore: 175, p: at(3.7, 0.8) }]} /></> },
  { name: 'BudgetBars: out, one lit', r: (t, T, at) => <><Ground t={T} tone="teak" /><BudgetBars mode="out" p={at(0.1, 0.6)} sub="2026-27" hl={t > 3 ? 0 : undefined} items={[{ label: 'సిబ్బందికి చెల్లింపులు', crore: 1859.75, p: at(0.7, 1.1) }, { label: 'సామగ్రి', crore: 974.5, p: at(1.4, 1) }, { label: 'మూలనిధి, ఇతర పెట్టుబడులు', crore: 700, p: at(2, 0.9) }]} /></> },
  { name: 'BalanceCheck', r: (_t, T, at) => <><Ground t={T} tone="stone" /><BalanceCheck p={at(0.1, 0.7)} sl={at(2.2, 1.1)} sr={at(3.2, 1.1)} eq={at(4.4, 0.5)} note="పత్రికల్లో వచ్చిన పద్దులన్నీ కూడితే" l={{ head: 'రాబడి వైపు', items: [{ label: 'రాబడి పద్దులన్నీ', crore: 4962.89, p: at(0.8) }, { label: 'ప్రారంభ నిల్వ', crore: 493.37, hide: true, p: at(1.2) }] }} r={{ head: 'ఖర్చు వైపు', items: [{ label: 'ఖర్చు పద్దులన్నీ', crore: 5162.65, p: at(1.5) }, { label: 'ముగింపు నిల్వ', crore: 293.61, hide: true, p: at(1.9) }] }} /></> },
  { name: 'YearRibbon', r: (t, T, at) => <><Ground t={T} tone="night" /><YearRibbon at={1491} from={966} appear={at(0.1, 0.6)} p={at(1, 1.4)} y={200} note="తిరువేంగడ మాహాత్మ్యం చదివే ఏర్పాటు" /><YearRibbon at={1803} appear={at(0.3, 0.6)} y={440} /><YearRibbon at={2026} from={1987} appear={at(0.5, 0.6)} p={at(2, 1.4)} y={680} note="ఈనాటి బడ్జెట్" />{t < 0 && null}</> },
  { name: 'KaliScale', r: (_t, T, at) => <><Ground t={T} tone="night" /><KaliScale p={at(0.1, 0.7)} lp={at(0.8, 0.8)} z={at(1.7, 2.6)} xp={at(4.6, 0.9)} /></> },
  { name: 'KaliDots', r: (_t, T, at) => <><Ground t={T} tone="night" /><KaliDots p={at(0.1, 0.7)} z={at(1, 3)} xp={at(4.4, 0.9)} /></> },
  { name: 'LoanPaper narrow (hook form)', r: (t, T, at) => <><Art id="04_palm_leaf_desk" u={t / PAGE} /><LoanPaper w={760} x={1060} p={at(0.1, 0.7)} v={{ sum: '14,00,000 బంగారు నాణేలు' }} fp={{ who: at(0.8, 0.8), lender: at(1.6, 0.8), sum: at(2.4, 1), wit: at(3.6, 1) }} /></> },
  { name: 'RiverMap', r: (_t, T, at) => <><Ground t={T} tone="desk" /><RiverMap p={at(0.1, 0.8)} palar={at(0.9, 1.4)} suvarna={at(2, 1.4)} land={at(3.4, 1.4)} landLabel="ఈ దేశాన్ని ఎవరు ఏలితే వారికి" dot={at(4.8, 0.6)} /></> },
  { name: 'CoinWeigh', r: (_t, T, at) => <><Ground t={T} tone="teak" /><CoinWeigh p={at(0.1, 0.9)} a={at(1.2, 1.3)} b={at(2.7, 1.5)} br={at(4.6, 0.8)} /></> },
  { name: 'DayNumbers', r: (_t, T, at) => <><Ground t={T} tone="maroon" /><DayNumbers t={T} p={at(0.1, 0.8)} kicker="ఒక్క రోజు" date="2026 డిసెంబరు 27" items={[{ n: 92000, more: 'మందికి పైగా', cap: 'దర్శనం చేసుకున్నారు', p: at(0.9, 1.2) }, { n: 21000, more: 'మందికి పైగా', cap: 'తలనీలాలు సమర్పించారు', icon: 'lamp', p: at(2, 1.2) }, { n: 4.76, dp: 2, pre: '₹', unit: 'కోట్లు', cap: 'హుండీ కానుకలు', icon: 'coin', p: at(3.1, 1.2) }]} /></> },
  { name: 'SealPair', r: (_t, T, at) => <><Ground t={T} tone="desk" /><SealPair a={at(0.6, 0.7)} b={at(2, 0.7)} ca="హనుమంత ముద్ర" na="జీయరు గారిది" cb="శ్రీనివాస ముద్ర" nb="ప్రభుత్వం వారిది" /></> },
  { name: 'Legend · Tag', r: (_t, T, at) => <><Ground t={T} tone="teak" /><Legend p={at(0.2, 2)} x={150} y={190} s={50} /><Legend dir="row" p={at(2.4, 1)} x={120} y={680} s={38} hi="own" /><Paper x={120} y={790} w={1500} pad={30}><div style={{ height: 90 }}><Legend dir="row" x={36} y={24} s={34} tone="ink" /></div></Paper></> },
  { name: 'DocCard · Stamp · NotHere', r: (t, T, at) => <><Ground t={T} tone="desk" /><DocCard p={at(0.2, 0.7)} x={150} y={140} w={1180} kicker="కలెక్టర్ నివేదిక · 1803" title="లెక్కలు చదివే ఆచారం" n={t * 1.2 - 0.6} hl={2} hlP={at(3.6, 0.9)} foot="దేవస్థానం ప్రచురించిన చరిత్ర గ్రంథంలో చదివాం"
    lines={['రంగమండపంలో ఒక కొప్పెర కట్టి ఉంది', 'డబ్బు సంచికి రెండు ముద్రలు', 'లెక్కలన్నీ శ్రీనివాస మూర్తి సన్నిధిలో చదువుతారు']}><div style={{ position: 'absolute', right: 60, top: 60 }}><Stamp p={at(4.4, 0.3)} s={56} c={C.maroon}>1803</Stamp></div></DocCard>
    <Box x={1380} y={240} w={460}><Chk p={at(1)} ok c={C.cream}>కొప్పెర ఉంది</Chk><Chk p={at(1.6)} ok c={C.cream}>రెండు ముద్రలు</Chk><div style={{ marginTop: 40 }}><Tag k="rec" p={at(2.4)} s={38} /></div></Box><Box x={1380} y={640}><div style={{ background: C.paper, padding: '30px 40px', borderRadius: 10 }}><NotHere p={at(3)} s={38} /></div></Box></> },
  { name: 'DateStamp · Stat · Counter · Chip', r: (t, _T, at) => <><Art id="12_collector_desk" dim={0.35} scrim="L" u={t / PAGE} to={[0.5, 0.5, 1.1]} /><DateStamp p={at(0.2, 1.1)} date="1803 జనవరి 31" day="సోమవారం" x={110} y={150} s={110} />
    <Stat p={at(2)} n={1400000} count cp={at(2.2, 1.4)} unit="నిష్కాలు" kicker="అప్పు పత్రం · మొత్తం" cap="రామ ముద్ర ఉన్నవి" x={110} y={520} w={1000} s={170} /><Box x={1240} y={620}><Counter to={1213} p={at(3, 1.2)} s={150} unit="నాణేలు" /></Box><Box x={1240} y={840}><Chip p={at(3.4)}>హుండీ నుంచి వచ్చినవి</Chip></Box></> },
  { name: 'Compare', r: (_t, T, at) => <><Ground t={T} tone="maroon" /><Compare p={at(0.2, 0.8)} y={240} h={560} lh="మొక్కు వడ్డీ" rh="అప్పు వడ్డీ" lc={C.hill} rc={C.maroon} pl={at(1)} pr={at(2.2)} l={<Bd s={46}>మొక్కు ఆలస్యమైతే వడ్డీతో సహా వసూలు చేసే స్వామి</Bd>} r={<><Bd s={46}>తన అప్పుకు వడ్డీ కట్టే స్వామి</Bd><div style={{ marginTop: 34 }}><Tag k="bel" s={38} p={at(3.2)} /></div></>} /></> },
  { name: 'Ground tones · Panel · TRow · Rule', r: (_t, T, at) => <>{(['teak', 'desk', 'stone', 'night', 'hill', 'maroon'] as const).map((tone, i) => <div key={tone} style={{ position: 'absolute', left: (i % 3) * 640, top: Math.floor(i / 3) * 540, width: 640, height: 540, overflow: 'hidden' }}><div style={{ width: W, height: H, transform: 'scale(0.5)', transformOrigin: '0 0', position: 'absolute', left: -160, top: 0 }}><Ground t={T} tone={tone} /></div><div style={{ position: 'absolute', left: 40, top: 130 }}><Chip s={36}>{tone}</Chip></div></div>)}
    <Panel p={at(0.5)} side="R" y={600} w={860} pad={36}><TRow p={at(1)} y="1843" s={36} yw={150}>నిర్వహణ మఠం మహంతు చేతికి</TRow><TRow p={at(1.6)} y="1933" s={36} yw={150}>ఒక కమిటీ చేతికి</TRow><Rule p={at(2)} m={10} /><Sub>Panel + TRow + Rule + Sub</Sub></Panel></> },
];
export const KIT_DEMO_LEN = DEMO.length * PAGE * 30;
export const KitDemo: React.FC = () => {
  const T = useCurrentFrame() / 30; const n = Math.min(DEMO.length - 1, Math.floor(T / PAGE)); const t = T - n * PAGE; const at = (s: number, d = 0.45) => clamp((t - s) / d);
  return (
    <AbsoluteFill>{DEMO[n].r(t, T, at)}<SafeGuide />
      <div style={{ position: 'absolute', left: 56, top: 40, fontFamily: FONT.ui, fontWeight: 700, fontSize: 26, color: '#9ff', background: 'rgba(0,0,0,0.6)', padding: '4px 14px', borderRadius: 8 }}>kit demo {n} · {DEMO[n].name} · t {t.toFixed(1)}</div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- data (keep this last: one very long line)
/** Ramabhadra (SIL Open Font License), Telugu letters only, with the La below the line from Noto Serif Telugu 900. See the loader near the top. */
function headLaFix() { return 'data:font/woff2;base64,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'; }
