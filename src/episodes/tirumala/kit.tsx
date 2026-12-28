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
    padding: `${s * 0.3}px ${s * 0.6}px ${s * 0.18}px`, boxShadow: '0 10px 28px rgba(0,0,0,0.5)', opacity: clamp(p * 1.6), transform: `translateY(${(1 - easeOut(p)) * 22}px)`, ...style }}>{children}</div>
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
const BoardHead: React.FC<{ e: number; h: number; s?: number; children: React.ReactNode }> = ({ e, h, s = 70, children }) => (
  <div style={{ height: h, display: 'flex', alignItems: 'center', gap: 26 }}>
    <div style={{ fontFamily: FONT.head, fontSize: s, color: C.goldHi, lineHeight: 1.25, textShadow: shadow, whiteSpace: 'nowrap' }}>{children}</div>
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
          <div style={{ flex: 'none', background: C.paper, color: C.ink, borderBottom: `5px solid ${PSTATE[row(say.i).s === 'wait' ? 'search' : row(say.i).s].c}`, borderRadius: 14, padding: '12px 26px 4px', fontFamily: FONT.ui, fontWeight: 800, fontSize: 36, lineHeight: 1.35, whiteSpace: 'nowrap', boxShadow: '0 12px 30px rgba(0,0,0,0.5)', transform: `translateY(${(1 - easeOut(say.p ?? 1)) * (anchor[0] === 'b' ? 20 : -20)}px)` }}>{say.text}</div></div>}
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
      {title && <BoardHead e={e} h={headH}>{title}</BoardHead>}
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
      {note && <div style={{ position: 'absolute', left: clamp(px(ia) - 300, 0, w - 600), top: 122, width: 600, textAlign: px(ia) < 300 ? 'left' : px(ia) > w - 300 ? 'right' : 'center', opacity: clamp((p - 0.6) / 0.4), transform: `translateY(${(1 - easeOut((p - 0.6) / 0.4)) * -12}px)` }}><span style={{ display: 'inline-block', fontFamily: FONT.ui, fontWeight: 700, fontSize: 31, lineHeight: 1.35, color: C.goldHi, background: 'rgba(24,14,8,0.94)', border: `1.5px solid ${GOLD_LINE}`, borderRadius: 24, padding: '7px 22px 1px', whiteSpace: 'nowrap' }}>{note}</span></div>}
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
