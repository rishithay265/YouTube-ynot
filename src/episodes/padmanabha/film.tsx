import React from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from 'remotion';
import TL from './timeline.json';
import { W, H, FPS, FONT, C, clamp, lerp, easeOut, backOut, Painting, Rv, Paper, Hd, Bd, Ui, En, shadow, Mark, Tag, Stamp, Row, Kicker, Icon } from './kit';

// ఆరో తలుపు (Padmanabhaswamy Vault B, Telugu). 1920×1080, 30 fps.
// Every beat starts on a paragraph of the narration and every reveal on its spoken phrase (research/padmanabha/build.py).
// Paintings are illustrations and are labelled so on screen. Every quoted line names its source in the strip at the bottom.

type Beat = { scene: string; p: number; s: number; e: number; last: number; ch: number; cues: Record<string, number> };
type Chapter = { n: number; title: string; s: number; beat: number };
const tl = TL as unknown as { total: number; len: number; audio: string; beats: Beat[]; chapters: Chapter[] };
export const PADMA_LEN = tl.len;

type SP = { t: number; d: number; T: number; bt: Beat; on: (k: string, dur?: number, delay?: number) => number };
type Cam = [number, number, number];
type BGDef = { id: string; a: Cam; b?: Cam; dim?: number; scrim?: 'L' | 'R' | 'B' };

const door: Cam = [0.34, 0.5, 1.12];
const BG: Record<string, BGDef> = {
  hook: { id: '01_door', a: [0.44, 0.5, 1.02], b: [0.38, 0.5, 1.1], scrim: 'R' },
  hookDates: { id: '01_door', a: [0.38, 0.5, 1.1], b: [0.36, 0.5, 1.14], dim: 0.3, scrim: 'R' },
  question: { id: '01_door', a: [0.25, 0.45, 1.5], b: [0.25, 0.45, 1.62], dim: 0.6 },
  method: { id: '08_guidebook', a: [0.5, 0.5, 1.0], b: [0.47, 0.52, 1.06], scrim: 'R' },
  temple: { id: '02_temple', a: [0.5, 0.45, 1.0], b: [0.42, 0.4, 1.12], scrim: 'B' },
  idol: { id: '03_anantha', a: [0.5, 0.5, 1.0] },
  katu: { id: '03_anantha', a: [0.2, 0.45, 1.35], b: [0.24, 0.45, 1.45], scrim: 'R' },
  dedication: { id: '04_dedication', a: [0.62, 0.5, 1.1], b: [0.64, 0.55, 1.16], scrim: 'R' },
  chest: { id: '05_chest', a: [0.55, 0.5, 1.0], b: [0.62, 0.55, 1.1], scrim: 'L' },
  plan: { id: '01_door', a: [0.3, 0.5, 1.2], dim: 0.8 },
  hatch: { id: '08_guidebook', a: [0.3, 0.6, 1.25], b: [0.26, 0.62, 1.32], scrim: 'R' },
  torches: { id: '06_torches', a: [0.5, 0.5, 1.0], b: [0.42, 0.5, 1.12], scrim: 'B' },
  nextLine: { id: '08_guidebook', a: [0.2, 0.7, 1.6], b: [0.2, 0.7, 1.7], dim: 0.55 },
  reopened: { id: '07_floodlights', a: [0.5, 0.5, 1.0], b: [0.55, 0.5, 1.08], scrim: 'B' },
  twoThings: { id: '08_guidebook', a: [0.3, 0.6, 1.3], dim: 0.3, scrim: 'R' },
  hindu: { id: '07_floodlights', a: [0.5, 0.5, 1.08], dim: 0.5 },
  y1931: { id: '07_floodlights', a: [0.4, 0.5, 1.05], b: [0.34, 0.55, 1.14], scrim: 'R' },
  names: { id: '10_registers', a: [0.5, 0.5, 1.05], dim: 0.6 },
  petition: { id: '09_court', a: [0.5, 0.4, 1.0], b: [0.46, 0.38, 1.08], scrim: 'R' },
  order2011: { id: '09_court', a: [0.5, 0.4, 1.1], dim: 0.62 },
  lakh: { id: '15_treasure', a: [0.6, 0.5, 1.0], b: [0.66, 0.5, 1.08], scrim: 'L' },
  noValue: { id: '15_treasure', a: [0.66, 0.5, 1.08], dim: 0.6 },
  inventory: { id: '15_treasure', a: [0.6, 0.5, 1.12], dim: 0.66 },
  attempt: { id: '01_door', a: [0.3, 0.5, 1.15], b: [0.28, 0.5, 1.22], scrim: 'R' },
  locks: { id: '01_door', a: [0.25, 0.52, 1.75], b: [0.25, 0.52, 1.86], scrim: 'R' },
  july: { id: '09_court', a: [0.5, 0.36, 1.2], dim: 0.6 },
  sundar: { id: '12_sea', a: [0.5, 0.5, 1.0], b: [0.56, 0.5, 1.06], dim: 0.25, scrim: 'L' },
  amicus: { id: '09_court', a: [0.42, 0.4, 1.1], b: [0.4, 0.38, 1.16], dim: 0.2, scrim: 'R' },
  rai: { id: '10_registers', a: [0.36, 0.55, 1.1], b: [0.34, 0.56, 1.14], scrim: 'R' },
  dna: { id: '10_registers', a: [0.34, 0.56, 1.14], b: [0.3, 0.6, 1.22], scrim: 'R' },
  dates: { id: '10_registers', a: [0.3, 0.6, 1.22], dim: 0.66 },
  mahazar: { id: '10_registers', a: [0.3, 0.6, 1.22], dim: 0.66 },
  admit: { id: '08_guidebook', a: [0.4, 0.5, 1.1], dim: 0.62 },
  family: { id: '01_door', a: door, dim: 0.66 },
  verdict: { id: '01_door', a: door, dim: 1 },
  audit2: { id: '15_treasure', a: [0.6, 0.5, 1.1], dim: 0.66 },
  reason: { id: '01_door', a: [0.32, 0.5, 1.1], b: [0.3, 0.5, 1.16], scrim: 'R' },
  legends: { id: '01_door', a: [0.3, 0.5, 1.16], b: [0.28, 0.5, 1.22], dim: 0.15, scrim: 'R' },
  respect: { id: '03_anantha', a: [0.5, 0.5, 1.08], b: [0.5, 0.5, 1.14], dim: 0.66 },
  judgment: { id: '09_court', a: [0.5, 0.35, 1.25], b: [0.5, 0.33, 1.36], scrim: 'B' },
  shebait: { id: '09_court', a: [0.5, 0.35, 1.36], dim: 0.62 },
  both: { id: '09_court', a: [0.5, 0.35, 1.3], dim: 0.62 },
  sentence: { id: '09_court', a: [0.5, 0.35, 1.3], dim: 0.66 },
  neither: { id: '09_court', a: [0.5, 0.35, 1.3], dim: 0.62 },
  meeting: { id: '16_meeting', a: [0.5, 0.5, 1.0], b: [0.56, 0.54, 1.08], scrim: 'L' },
  status: { id: '01_door', a: [0.3, 0.5, 1.14], b: [0.28, 0.5, 1.2], dim: 0.2, scrim: 'R' },
  whose: { id: '15_treasure', a: [0.66, 0.5, 1.05], b: [0.7, 0.5, 1.12], scrim: 'L' },
  affidavit: { id: '15_treasure', a: [0.7, 0.5, 1.12], dim: 0.66 },
  legal: { id: '03_anantha', a: [0.5, 0.5, 1.0], b: [0.5, 0.5, 1.05], dim: 0.6 },
  callback: { id: '04_dedication', a: [0.5, 0.55, 1.1], b: [0.5, 0.6, 1.2], scrim: 'B' },
  repair: { id: '13_sculptors', a: [0.5, 0.5, 1.0], b: [0.56, 0.5, 1.08], scrim: 'L' },
  ghee: { id: '13_sculptors', a: [0.6, 0.55, 1.2], b: [0.64, 0.56, 1.3], scrim: 'L' },
  contrast: { id: '13_sculptors', a: [0.6, 0.55, 1.2], dim: 1 },
  nammalvar: { id: '14_sweeping', a: [0.5, 0.5, 1.0], b: [0.44, 0.54, 1.1], scrim: 'B' },
  seva: { id: '14_sweeping', a: [0.4, 0.6, 1.3], b: [0.38, 0.62, 1.42], scrim: 'B' },
  close: { id: '01_door', a: [0.26, 0.5, 1.3], b: [0.24, 0.5, 1.42], dim: 0.35, scrim: 'R' },
  sources: { id: '02_temple', a: [0.45, 0.42, 1.08], dim: 0.68 },
  om: { id: '02_temple', a: [0.45, 0.4, 1.08], b: [0.4, 0.34, 1.2], dim: 0.3 },
};

// The source named under each scene.
const SRC: Record<string, string> = {
  hookDates: 'ఆధారం: ఆడిట్ నివేదికను ఉటంకించిన DNA కథనం · 2015 మార్చి 11',
  temple: 'ఆధారం: ఎమిలీ హ్యాచ్, Travancore: A Guide Book for the Visitor (1933)',
  idol: 'ఊహాచిత్రం · విగ్రహ వివరాలు: కేరళ టూరిజం',
  katu: 'ఆధారం: సుప్రీంకోర్టు తీర్పు (2020 జూలై 13), పేరా 29',
  dedication: 'ఆధారం: సుప్రీంకోర్టు తీర్పు (2020 జూలై 13), పేరా 5',
  chest: 'ఆధారం: ఎమిలీ హ్యాచ్, Travancore: A Guide Book for the Visitor (1933)',
  plan: 'ఆధారం: సుప్రీంకోర్టు తీర్పు (2020 జూలై 13), పేరాలు 26, 29',
  hatch: 'ఆధారం: Emily Hatch, Travancore: A Guide Book for the Visitor, Oxford University Press, 1933',
  torches: 'ఆధారం: హ్యాచ్ (1933), పేజీలు 173–174',
  reopened: 'ఆధారం: హ్యాచ్ (1933), పేజీలు 173–174',
  twoThings: 'ఆధారం: హ్యాచ్ (1933), పేజీలు 173–174',
  hindu: 'ఆధారం: ది హిందూ, 2011 జూలై (1931 నాటి పత్రికా వార్తల ఆధారంగా)',
  y1931: 'ఆధారం: ది హిందూ, 2011 జూలై (1931 నాటి పత్రికా వార్తల ఆధారంగా)',
  names: 'ఆధారం: ది హిందూ, 2011 జూలై · DNA, 2015 మార్చి 11',
  petition: 'ఆధారం: సుప్రీంకోర్టు తీర్పు (2020 జూలై 13)',
  order2011: 'ఆధారం: సుప్రీంకోర్టు ఆదేశం · 2011 మే 2',
  lakh: 'ఆధారం: The Week, 2020 జూలై 13 (కాలక్రమం)',
  noValue: 'ఆధారం: సుప్రీంకోర్టు తీర్పు (2020), ఆలయం తరఫు ప్రమాణ పత్రం',
  inventory: 'ఆధారం: సుప్రీంకోర్టు తీర్పు (2020), పేరా 28',
  attempt: 'ఆధారం: Outlook, 2019 జూన్ 26 · Onmanorama, 2017 జూలై 6',
  locks: 'ఆధారం: Outlook, 2019 జూన్ 26 · Onmanorama, 2017 జూలై 6',
  july: 'ఆధారం: DNA · 2011 జూలై 9',
  sundar: 'ఆధారం: Oneindia, 2011 జూలై 17 · Outlook, 2011 జూలై 22',
  amicus: 'ఆధారం: సుప్రీంకోర్టు తీర్పు (2020) · Deccan Chronicle, 2014 ఏప్రిల్ 20',
  rai: 'ఆధారం: సుప్రీంకోర్టు తీర్పు (2020), పేరా 36',
  dna: 'ఆధారం: DNA · 2015 మార్చి 11',
  dates: 'ఆధారం: ఆడిట్ నివేదికను ఉటంకించిన DNA కథనం · 2015 మార్చి 11',
  mahazar: 'ఆధారం: ఆడిట్ నివేదికను ఉటంకించిన DNA కథనం · 2015 మార్చి 11',
  admit: 'లెక్కలు: The Week, 2017 (3) · The News Minute, 2014 (6) · DNA, 2015 (7)',
  family: 'ఆధారం: The Week · 2017 ఆగస్టు 13',
  verdict: 'ఆధారం: DNA, 2015 మార్చి 11 · The Week, 2017 ఆగస్టు 13',
  audit2: 'ఆధారం: DNA, 2015 మార్చి 11 · The News Minute, 2016 ఆగస్టు 16 · సుప్రీంకోర్టు తీర్పు (2020)',
  reason: 'ఆధారం: The Week, 2017 ఆగస్టు 13 · The News Minute, 2017 జూలై 10',
  legends: 'సముద్రం కథ: DNA, 2011 జూలై 9',
  judgment: 'ఆధారం: సుప్రీంకోర్టు తీర్పు · 2020 జూలై 13',
  shebait: 'ఆధారం: సుప్రీంకోర్టు తీర్పు · 2020 జూలై 13',
  both: 'ఆధారం: సుప్రీంకోర్టు తీర్పు · 2020 జూలై 13',
  sentence: 'ఆధారం: సుప్రీంకోర్టు తీర్పు (2020 జూలై 13), పేరా 116(i)',
  neither: 'ఆధారం: సుప్రీంకోర్టు తీర్పు (2020 జూలై 13), పేరా 116',
  meeting: 'ఆధారం: Onmanorama · 2025 ఆగస్టు 8',
  affidavit: 'ఆధారం: రాష్ట్ర ప్రభుత్వ ప్రమాణ పత్రం, 2011 జూలై 14 (సుప్రీంకోర్టు తీర్పులో)',
  legal: 'ఆధారం: సుప్రీంకోర్టు తీర్పు · 2020 జూలై 13',
  callback: 'ఆధారం: సుప్రీంకోర్టు తీర్పు (2020 జూలై 13), పేరా 5',
  repair: 'ఆధారం: LiveLaw · 2025 నవంబర్ 19',
  ghee: 'ఆధారం: Metro Vaartha · 2026 డిసెంబర్ 22',
  nammalvar: 'ఆధారం: నమ్మాళ్వార్ తిరువాయ్మొళి 10.2.7 (భావం)',
};

// ---------------------------------------------------------------- small parts
const Box: React.FC<{ x?: number; y?: number; r?: number; b?: number; w?: number; h?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ x, y, r, b, w, h, style, children }) => (
  <div style={{ position: 'absolute', left: x, top: y, right: r, bottom: b, width: w, height: h, ...style }}>{children}</div>
);
const DARK = 'rgba(24,14,8,0.88)';
const Chip: React.FC<{ p?: number; s?: number; bg?: string; c?: string; hold?: boolean; style?: React.CSSProperties; children: React.ReactNode }> = ({ p = 1, s = 36, bg = DARK, c = C.cream, hold, style, children }) => p <= 0 && !hold ? null : (
  <div style={{ visibility: p <= 0 ? 'hidden' : undefined, display: 'inline-block', fontFamily: FONT.ui, fontWeight: 700, fontSize: s, lineHeight: 1.35, color: c, background: bg, border: '1.5px solid rgba(231,178,74,0.7)', borderRadius: 12,
    padding: `${s * 0.3}px ${s * 0.6}px ${s * 0.18}px`, boxShadow: '0 10px 28px rgba(0,0,0,0.5)', opacity: clamp(p * 1.6), transform: `translateY(${(1 - easeOut(p)) * 22}px)`, ...style }}>{children}</div>
);
const Panel: React.FC<{ p: number; side?: 'L' | 'R' | 'C'; y?: number; w?: number; h?: number; pad?: number | string; children: React.ReactNode }> = ({ p, side = 'R', y = 130, w = 840, h, pad = 46, children }) => (
  <Paper x={side === 'R' ? W - 60 - w : side === 'L' ? 60 : (W - w) / 2} y={y} w={w} h={h} p={p} pad={pad} from={side === 'R' ? 'R' : side === 'L' ? 'L' : 'B'}>{children}</Paper>
);
/** A line with a tick or a cross in front. */
const Chk: React.FC<{ p: number; ok?: boolean; s?: number; c?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ p, ok = false, s = 42, c = C.ink, style, children }) => (
  <Rv p={p} dy={16} style={{ display: 'flex', alignItems: 'flex-start', gap: s * 0.4, marginBottom: s * 0.3, ...style }}>
    <div style={{ marginTop: s * 0.22, transform: `scale(${backOut(p)})` }}><Icon k={ok ? 'ok' : 'x'} s={s * 0.95} c={ok ? C.rec : C.red} /></div>
    <Bd s={s} c={c} style={{ flex: 1 }}>{children}</Bd>
  </Rv>
);
/** Year on the left, what happened on the right. */
const TRow: React.FC<{ p: number; y: string; s?: number; yw?: number; children: React.ReactNode }> = ({ p, y, s = 40, yw = 250, children }) => (
  <Rv p={p} dy={16} style={{ display: 'flex', gap: 22, alignItems: 'baseline', marginBottom: s * 0.4 }}>
    <div style={{ flex: 'none', width: yw, fontFamily: FONT.head, fontSize: s * 1.12, color: C.red, lineHeight: 1.3 }}>{y}</div>
    <Bd s={s} style={{ flex: 1 }}>{children}</Bd>
  </Rv>
);
const Sub: React.FC<{ s?: number; c?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({ s = 30, c = C.inkSoft, style, children }) => <Ui s={s} c={c} w={500} style={style}>{children}</Ui>;
const Rule: React.FC<{ p?: number; m?: number }> = ({ p = 1, m = 22 }) => <div style={{ height: 2, background: C.line, margin: `${m}px 0`, width: `${easeOut(p) * 100}%` }} />;
/** Shows the latest line whose cue has passed (one at a time). */
const Seq: React.FC<{ sp: SP; items: [string, React.ReactNode][]; render: (n: React.ReactNode, p: number) => React.ReactNode }> = ({ sp, items, render }) => {
  let cur = -1;
  items.forEach(([k], i) => { if (sp.on(k, 0.01) > 0) cur = i; });
  if (cur < 0) return null;
  return <>{render(items[cur][1], sp.on(items[cur][0], 0.4))}</>;
};
const light: React.CSSProperties = { textShadow: shadow };

// The register page with the seven dates (an illustration of what the audit is reported to have listed).
const D7: [string, string, string][] = [['d1', '1990', 'జూన్ 8'], ['d2', '1990', 'జూలై 9'], ['d3', '2002', 'మార్చి 9'], ['d4', '2002', 'ఏప్రిల్ 17'], ['d5', '2002', 'ఏప్రిల్ 27'], ['d6', '2002', 'డిసెంబర్ 16'], ['d7', '2002', 'డిసెంబర్ 21']];
const Register: React.FC<{ on: (k: string, dur?: number, delay?: number) => number; p: number; moves?: boolean }> = ({ on, p, moves = true }) => {
  const n = D7.filter(([k]) => on(k, 0.01) > 0).length;
  const col = (yr: string, head: string, sub: string) => (
    <div style={{ flex: 1 }}>
      <Rv p={on(head, 0.4)} dy={14} style={{ display: 'flex', alignItems: 'baseline', gap: 20, borderBottom: `3px solid ${C.red}`, paddingBottom: 2, marginBottom: 10 }}>
        <Hd s={86} c={C.red}>{yr}</Hd><Ui s={34} c={C.inkSoft}>{sub}</Ui>
      </Rv>
      {D7.filter((d) => d[1] === yr).map(([k, , txt]) => (
        <div key={k} style={{ height: 78, borderBottom: `1.5px solid ${C.line}`, display: 'flex', alignItems: 'center' }}>
          <Rv p={on(k, 0.35)} dy={0} dx={-24}><Bd s={50} w={900}><Mark p={on(k, 0.5, 0.1)}>{txt}</Mark></Bd></Rv>
        </div>
      ))}
    </div>
  );
  return (
    <Paper x={230} y={92} w={1460} h={868} p={p} pad="34px 56px" rot={-0.6}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <Kicker s={28}>ఆలయ రిజిస్టర్లలో నమోదైనట్టు ఆడిట్ చెప్పిన తేదీలు</Kicker>
          <Hd s={62} c={C.ink}>బి నేలమాళిగ <span style={{ fontFamily: FONT.ui, fontWeight: 500, fontSize: 34, color: C.inkSoft }}>(భరతకోణ్ కల్లర)</span></Hd>
        </div>
        <div style={{ width: 150, height: 150, borderRadius: '50%', border: `6px solid ${C.red}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: n ? 1 : 0.25, transform: `scale(${1 + 0.12 * (1 - clamp(Math.min(...D7.map(([k]) => { const v = on(k, 0.3); return v > 0 && v < 1 ? v : 1; }))))})` }}>
          <div style={{ fontFamily: FONT.head, fontSize: 96, color: C.red, lineHeight: 1, marginTop: 14 }}>{n}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 80, marginTop: 4 }}>
        {col('1990', 'y1990', 'రెండుసార్లు')}
        {col('2002', 'y2002', 'ఐదుసార్లు')}
      </div>
      {moves && (
        <div style={{ position: 'absolute', left: 56, bottom: 74, width: 600 }}>
          <Rv p={on('silver')} dy={12}><Bd s={36}>వెండి కడ్డీలు → <b style={{ color: C.red }}>బయటికి</b></Bd></Rv>
          <Rv p={on('gold')} dy={12}><Bd s={36}>బంగారు పాత్రలు → <b style={{ color: C.rec }}>లోపలికి</b></Bd></Rv>
          <Rv p={on('again')} dy={12}><Bd s={36}>తర్వాత మళ్లీ → <b style={{ color: C.red }}>బయటికి</b></Bd></Rv>
        </div>
      )}
      <Ui s={23} c={C.inkSoft} w={500} style={{ position: 'absolute', left: 56, right: 56, bottom: 22 }}>ఇది ఊహాచిత్రం, అసలు రిజిస్టర్ పేజీ కాదు. తేదీలు: ఆడిట్ నివేదికను ఉటంకించిన DNA కథనం (2015 మార్చి 11).</Ui>
    </Paper>
  );
};

// Outer door, ante-room, inner door: a diagram of the two accounts. Not a picture of the real vault.
const DOORX = 250, DOORY = 150, DOORS = 0.74;
const Diagram: React.FC<{ sp: SP }> = ({ sp }) => {
  const { on, bt, T } = sp;
  const w = W * DOORS, h = H * DOORS;
  const px = (fx: number) => DOORX + fx * w, py = (fy: number) => DOORY + fy * h;
  const hold = clamp((T - bt.last - 0.25) / 0.5);
  const ring = on('inner', 0.6);
  return (
    <>
      <AbsoluteFill style={{ background: '#FBF8F0' }} />
      <Img src={staticFile('padmanabha/11_inner_door.jpg')} style={{ position: 'absolute', left: DOORX, top: DOORY, width: w, height: h }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(251,248,240,0) 52%, rgba(232,214,178,0.9) 100%)' }} />
      {/* outer door: used */}
      <Box x={px(0.295)} y={py(0.245)} w={0.15 * w} h={0.5 * h} style={{ border: `6px solid ${C.rec}`, borderRadius: 8, opacity: on('part', 0.5) * (1 - 0.5 * on('q', 0.5)), boxShadow: '0 0 30px rgba(31,107,74,0.6)' }} />
      <Box x={px(0.66)} y={py(0.27)} w={0.115 * w} h={0.45 * h} style={{ border: `6px solid ${ring > 0 ? C.red : C.unk}`, borderRadius: 8, opacity: Math.max(on('q', 0.5), ring), boxShadow: ring > 0 ? `0 0 ${30 + 30 * Math.sin(T * 4) ** 2}px rgba(179,38,30,0.8)` : '0 0 26px rgba(86,104,122,0.7)', transform: `scale(${1 + 0.25 * (1 - easeOut(ring)) * (ring > 0 ? 1 : 0)})` }} />
      <Box x={0} y={112} w={W} style={{ textAlign: 'center' }}><Chip p={clamp(sp.t / 0.5)} s={24}>ఊహాచిత్రం · అసలు గది ఆకారం ఇది కాదు</Chip></Box>
      <Paper x={50} y={118} w={560} p={on('part', 0.5)} pad="26px 32px" from="L">
        <Kicker c={C.rec} s={28}>మొదటి తలుపు · ముందుగది</Kicker>
        <Bd s={40}>కొంత భాగం <b>2002 డిసెంబర్</b> దాకా వాడుకలో</Bd>
        <div style={{ height: 12 }} />
        <Chk p={on('audit')} ok s={34}>ఆడిట్ చెప్పిన మాట</Chk>
        <Chk p={on('fam')} ok s={34}>కుటుంబం కూడా కాదనని మాట</Chk>
        <Tag k="rec" s={28} p={on('fam', 0.4, 0.6)} />
      </Paper>
      <Paper x={1372} y={118} w={500} p={on('q', 0.5)} pad="26px 30px" from="R">
        <Kicker c={C.unk} s={28}>లోపలి గది</Kicker>
        <Bd s={38}>మన కాలంలో ఎవరైనా వెళ్లారా?</Bd>
        <div style={{ height: 12 }} />
        <Chk p={on('yes')} s={32}>వెళ్లారని చెప్పే పత్రం దొరకలేదు</Chk>
        <Chk p={on('no')} s={32}>వెళ్లలేదని చెప్పే పత్రమూ దొరకలేదు</Chk>
        <Tag k="unk" s={28} p={on('no', 0.4, 0.9)} />
      </Paper>
      <Paper x={170} y={786} w={1580} p={on('so', 0.5)} pad="22px 44px 20px" from="B">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 30 }}>
          <Bd s={40} c={C.inkSoft}>“ఎప్పుడూ తెరవలేదు” అని చెప్పగలిగే తలుపు…</Bd>
          <Tag k="unk" s={30} p={hold} label="ఇది కూడా ఇంకా రుజువైన మాట కాదు" />
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 30, whiteSpace: 'nowrap' }}>
          <Rv p={on('first')} dy={10}><Bd s={44}><span style={{ textDecoration: 'line-through', textDecorationColor: C.red, textDecorationThickness: 5 }}>బి గది మొదటి తలుపు</span> కాదు.</Bd></Rv>
          <Rv p={on('inner')} dy={10}><Hd s={56} c={C.red}>దాని లోపల ఉన్న ఇంకో తలుపు.</Hd></Rv>
        </div>
      </Paper>
    </>
  );
};

// ---------------------------------------------------------------- scenes
const S: Record<string, React.FC<SP>> = {
  hook: ({ on, t }) => (
    <Box x={990} y={150} w={880}>
      <Rv p={clamp(t / 0.8)}><Ui s={32} c={C.goldHi} style={{ ...light, letterSpacing: 1 }}>శ్రీ అనంత పద్మనాభస్వామి ఆలయం · తిరువనంతపురం</Ui></Rv>
      <Rv p={clamp((t - 0.25) / 0.8)}><Hd s={156} style={{ ...light, marginTop: 4, marginBottom: 20 }}>ఆరో తలుపు</Hd></Rv>
      {([['never', '“ఎప్పుడూ తెరవలేదు”'], ['naga', '“దాని మీద నాగబంధం ఉంది”'], ['garuda', '“గరుడ మంత్రం తెలిసిన సిద్ధుడే తెరవగలడు”'], ['sea', '“బలవంతంగా తెరిస్తే సముద్రం ఊరిని ముంచేస్తుంది”']] as const).map(([k, s]) => (
        <Rv key={k} p={on(k)} dx={50} dy={0} style={{ marginBottom: 16 }}>
          <div style={{ background: 'rgba(24,14,8,0.82)', borderLeft: `7px solid ${C.gold}`, borderRadius: 8, padding: '14px 26px 8px' }}><Bd s={42} c={C.cream} w={700}>{s}</Bd></div>
        </Rv>
      ))}
      <Rv p={on('sea', 0.5, 1.6)}><Ui s={30} c={C.goldHi} style={light}>…అని మనం ఎన్నోసార్లు విన్నాం.</Ui></Rv>
    </Box>
  ),

  hookDates: ({ on, t }) => {
    const bar = (k: string, i: number) => (
      <Rv key={i} p={on(k, 0.35, i * 0.12)} dy={0} dx={-20} style={{ height: 58, borderBottom: `1.5px solid ${C.line}`, display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ width: 150, height: 26, borderRadius: 6, background: 'rgba(42,26,14,0.82)' }} /><div style={{ width: 54, height: 26, borderRadius: 6, background: 'rgba(42,26,14,0.82)' }} />
      </Rv>
    );
    return (
      <Paper x={960} y={104} w={900} h={860} p={clamp(t / 0.6)} rot={1.2} from="R" pad="40px 52px">
        <Kicker>ఆలయం సొంత రిజిస్టర్లలో · ఈ గది పేరు పక్కన</Kicker>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 24 }}>
          <div style={{ fontFamily: FONT.head, fontSize: 250, lineHeight: 1.1, color: C.red, transform: `scale(${0.6 + 0.4 * backOut(on('seven', 0.5))})`, transformOrigin: '0 80%', opacity: on('seven', 0.3) }}>7</div>
          <Rv p={on('seven', 0.5, 0.15)}><Hd s={110} c={C.ink}>తేదీలు</Hd></Rv>
        </div>
        <div style={{ display: 'flex', gap: 60, marginTop: -8 }}>
          <div style={{ flex: 1 }}>
            <Rv p={on('y1990')}><Hd s={70} c={C.red} style={{ borderBottom: `3px solid ${C.red}` }}>1990</Hd></Rv>
            {[0, 1].map((i) => bar('y1990', i))}
          </div>
          <div style={{ flex: 1 }}>
            <Rv p={on('y2002')}><Hd s={70} c={C.red} style={{ borderBottom: `3px solid ${C.red}` }}>2002</Hd></Rv>
            {[0, 1, 2, 3, 4].map((i) => bar('y2002', i))}
          </div>
        </div>
        <Ui s={24} c={C.inkSoft} w={500} style={{ position: 'absolute', left: 52, right: 52, bottom: 26 }}>ఇది ఊహాచిత్రం, అసలు రిజిస్టర్ పేజీ కాదు. ఆ తేదీలేవో ఈ వీడియోలోనే చూస్తాం.</Ui>
      </Paper>
    );
  },

  question: ({ t }) => (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <Rv p={clamp(t / 0.5)}><Hd s={104} style={light}>మరి ఎప్పుడూ తెరవని</Hd></Rv>
      <Rv p={clamp((t - 0.9) / 0.5)}><Hd s={190} c={C.goldHi} style={{ ...light, lineHeight: 1.2 }}>తలుపు ఏది?</Hd></Rv>
    </AbsoluteFill>
  ),

  method: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} w={860} y={112}>
      <Kicker>ఈ వీడియోలో మేము ఊహలు చెప్పడం లేదు</Kicker>
      <Hd s={64} c={C.ink} style={{ marginBottom: 14 }}><Mark p={on('these', 0.7)}>మా ఆధారాలు</Mark></Hd>
      {([['sc', 'doc', 'సుప్రీంకోర్టు తీర్పు'], ['book', 'book', '1933లో అచ్చయిన ఒక పుస్తకం'], ['audit', 'news', 'ఆడిట్ మీద వచ్చిన పత్రికా వార్తలు']] as const).map(([k, ic, s]) => (
        <Rv key={k} p={on(k)} dy={16} style={{ display: 'flex', alignItems: 'center', gap: 22, marginBottom: 12 }}><Icon k={ic} s={58} c={C.red} /><Bd s={42}>{s}</Bd></Rv>
      ))}
      <Rule p={on('rec', 0.5)} />
      <Rv p={on('rec', 0.4)}><Sub style={{ marginBottom: 14 }}>ఈ మూడింటినీ విడివిడిగా చెబుతాం</Sub></Rv>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'flex-start' }}>
        <Tag k="rec" s={38} p={on('rec')} /><Tag k="bel" s={38} p={on('bel')} /><Tag k="unk" s={38} p={on('unk')} />
      </div>
      <Rv p={on('respect')} style={{ marginTop: 22 }}><Bd s={38} c={C.redDeep}>నమ్మకాన్ని నమ్మకంగానే గౌరవిస్తాం.</Bd></Rv>
    </Panel>
  ),

  ch: ({ t, bt }) => {
    const c = tl.chapters[bt.ch];
    return (
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <Rv p={clamp(t / 0.4)} dy={0}>
          <div style={{ width: 96, height: 96, borderRadius: '50%', border: `4px solid ${C.gold}`, color: C.goldHi, fontFamily: FONT.head, fontSize: 56, lineHeight: '104px', margin: '0 auto 18px' }}>{c.n + 1}</div>
        </Rv>
        <Rv p={clamp((t - 0.15) / 0.5)}><Hd s={112} style={light}>{c.title}</Hd></Rv>
        <div style={{ height: 5, width: 520 * easeOut(clamp((t - 0.3) / 0.8)), background: C.gold, borderRadius: 3, marginTop: 18 }} />
      </AbsoluteFill>
    );
  },

  temple: ({ on, t }) => (
    <>
      <Box x={80} b={130} w={1300}>
        <Rv p={clamp(t / 0.6)}><Ui s={34} c={C.goldHi} style={light}>తిరువనంతపురం · కేరళ రాజధాని</Ui></Rv>
        <Rv hold p={clamp((t - 0.2) / 0.6)}><Hd s={96} style={light}>శ్రీ పద్మనాభస్వామి ఆలయం</Hd></Rv>
      </Box>
      <Box r={70} y={150} style={{ textAlign: 'right' }}>
        <div><Chip p={on('desam')} s={44}>108 దివ్యదేశాల్లో ఒకటి</Chip></div>
        <div style={{ marginTop: 18 }}><Chip p={on('inscr')} s={44}>అతి పాత శాసనం: <b style={{ color: C.goldHi }}>1165</b> నాటిది</Chip></div>
        <div style={{ marginTop: 12 }}><Chip p={on('inscr', 0.5, 2.2)} s={28}>1933 నాటి గైడ్ పుస్తకం ప్రకారం</Chip></div>
      </Box>
    </>
  ),

  idol: ({ on, t }) => {
    const doors: [string, number, number, string][] = [['d1', 0.068, 0.212, '1 · శిరస్సు, వక్షస్థలం'], ['d2', 0.398, 0.205, '2 · హస్తాలు'], ['d3', 0.716, 0.208, '3 · పాదాలు']];
    const act = doors.map(([k]) => on(k, 0.4));
    const any = Math.max(...act);
    return (
      <>
        {doors.map(([k, x, w, label], i) => {
          const later = i < 2 ? act[i + 1] : 0;
          return (
            <React.Fragment key={k}>
              <Box x={x * W} y={0.115 * H} w={w * W} h={0.71 * H} style={{ background: `rgba(10,6,3,${0.55 * any * (1 - act[i])})` }} />
              <Box x={x * W} y={0.115 * H} w={w * W} h={0.71 * H} style={{ border: `7px solid ${C.goldHi}`, borderRadius: 6, boxShadow: '0 0 40px rgba(255,217,138,0.75)', opacity: act[i] * (1 - 0.6 * later) }} />
              <Box x={x * W - 40} y={0.845 * H} w={w * W + 80} style={{ textAlign: 'center' }}><Chip p={act[i]} s={38}>{label}</Chip></Box>
            </React.Fragment>
          );
        })}
        <Box x={402} y={30} w={1198} style={{ textAlign: 'center' }}>
          <Chip p={clamp((t - 0.4) / 0.5) * (1 - on('len', 0.3))} s={32}>గర్భగుడిలో: అనంతుడి మీద శయనించిన స్వామి</Chip>
        </Box>
        <Box x={402} y={30} w={1198} style={{ textAlign: 'center' }}>
          <Chip p={on('len')} s={32}>విగ్రహం పొడవు: సుమారు <b style={{ color: C.goldHi }}>18 అడుగులు</b> · దర్శనం మూడు ద్వారాల గుండా</Chip>
        </Box>
      </>
    );
  },

  katu: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} w={800} y={170}>
      <Kicker>మూల విగ్రహం</Kicker>
      <Bd s={50}>ఈ విగ్రహం రాతిది కాదు.</Bd>
      <Rv p={on('katu')}><Hd s={78} c={C.red} style={{ marginTop: 8 }}>కటు శర్కర యోగం</Hd></Rv>
      <Row p={on('eight')} s={42} style={{ marginTop: 12 }}><b>8</b> సహజ పదార్థాల మిశ్రమం</Row>
      <Row p={on('sal')} s={42}>లోపల <b>12,008</b> సాలగ్రామాలు</Row>
      <Rv p={on('sal', 0.4, 1.4)}><Sub>సుప్రీంకోర్టుకు అందిన నివేదిక ప్రకారం</Sub><div style={{ height: 14 }} /><Tag k="rec" s={30} /></Rv>
    </Panel>
  ),

  dedication: ({ on }) => (
    <Panel p={on('date', 0.5)} w={780} y={112}>
      <Kicker s={34}>1750 జనవరి</Kicker>
      <Rv p={on('king')}><Bd s={48}>మార్తాండ వర్మ</Bd><Sub>ట్రావెన్‌కోర్ రాజు · రాజ్యం మొత్తాన్ని దానపత్రం రాసి స్వామికి సమర్పించాడు</Sub></Rv>
      <Rv p={on('name')}><Hd s={86} c={C.red} style={{ margin: '10px 0 6px' }}>త్రిప్పడిదానం</Hd></Rv>
      <Row p={on('owner')} s={42}>రాజ్యానికి యజమాని: <b>స్వామి</b></Row>
      <Row p={on('dasa')} s={42}>రాజులు: <b>పద్మనాభదాసులు</b><br /><span style={{ fontSize: 34, color: C.inkSoft }}>అంటే స్వామికి సేవకులు</span></Row>
      <div style={{ textAlign: 'right', marginTop: 4 }}><Stamp p={on('remember', 0.35)} s={44} rot={-5}>ఈ మాట గుర్తుపెట్టుకోండి</Stamp></div>
    </Panel>
  ),

  chest: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} side="L" w={600} y={150} pad={38}>
      <Kicker>కానుకల పెట్టెలు</Kicker>
      <Bd s={40}>శతాబ్దాల పాటు రాజులు, భక్తులు సమర్పించిన కానుకలు ఆలయంలోనే పోగయ్యాయి.</Bd>
      <Rule />
      <Row p={on('slot')} s={38}>పైన నాణెం వేసే <b>చిన్న రంధ్రం</b> మాత్రమే</Row>
      <Row p={on('lower')} s={38}>నిండగానే <b>నేలమాళిగల్లోకి</b> దించేవారు</Row>
    </Panel>
  ),

  plan: ({ on, t }) => {
    const groups: [string, [string, string][], string][] = [['ab', [['ఎ', 'A'], ['బి', 'B']], 'నరసింహస్వామి సన్నిధి పక్కన'], ['cd', [['సి', 'C'], ['డి', 'D']], 'రోజువారీ పూజలకు వాడే వస్తువులు'], ['ef', [['ఇ', 'E'], ['ఎఫ్', 'F']], 'అర్చకుల ఆధీనంలో']];
    const b = on('b', 0.5);
    return (
      <Paper x={150} y={104} w={1620} h={850} p={clamp(t / 0.5)} pad="40px 60px">
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 30 }}>
          <Rv p={on('kallara')}><Hd s={72} c={C.ink}>కల్లరలు <span style={{ fontFamily: FONT.ui, fontWeight: 500, fontSize: 38, color: C.inkSoft }}>= నేలమాళిగలు (మలయాళంలో)</span></Hd></Rv>
        </div>
        <Rv p={on('six')}><Bd s={44}>కోర్టు కాగితాల్లో వాటి సంఖ్య <b style={{ color: C.red, fontSize: 60 }}>ఆరు</b> · పేర్లు ఎ నుంచి ఎఫ్</Bd></Rv>
        <div style={{ display: 'flex', gap: 46, marginTop: 34 }}>
          {groups.map(([k, boxes, cap], gi) => (
            <div key={k} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ display: 'flex', gap: 22, justifyContent: 'center' }}>
                {boxes.map(([te, en], i) => {
                  const isB = en === 'B'; const p = on('names', 0.4, (gi * 2 + i) * 0.12); const hi = on(k, 0.4);
                  return (
                    <div key={en} style={{ width: 200, height: 230, borderRadius: 14, border: `5px solid ${isB && b > 0 ? C.red : C.ink}`, background: isB ? `rgba(179,38,30,${0.16 * b + 0.75 * on('story', 0.6)})` : `rgba(231,178,74,${0.35 * hi})`,
                      opacity: clamp(p * 1.5), transform: `translateY(${(1 - easeOut(p)) * 30}px) scale(${isB ? 1 + 0.1 * b : 1})`, position: 'relative', boxShadow: isB && b > 0 ? '0 14px 36px rgba(179,38,30,0.45)' : 'none' }}>
                      <div style={{ fontFamily: FONT.head, fontSize: 104, lineHeight: '210px', color: isB && on('story', 0.6) > 0.5 ? C.cream : C.ink }}>{te}</div>
                      <div style={{ position: 'absolute', right: 14, top: 8, fontFamily: FONT.en, fontWeight: 700, fontSize: 34, color: isB && on('story', 0.6) > 0.5 ? C.cream : C.inkSoft }}>{en}</div>
                    </div>
                  );
                })}
              </div>
              <Rv p={on(k)} dy={14} style={{ marginTop: 20 }}><Bd s={36}>{cap}</Bd></Rv>
            </div>
          ))}
        </div>
        <Rv p={b} style={{ marginTop: 26, display: 'flex', alignItems: 'center', gap: 22 }}>
          <Icon k="lock" s={70} c={C.red} />
          <Hd s={64} c={C.red}>బి గది = మనం పిలుచుకునే “ఆరో తలుపు”</Hd>
        </Rv>
        <Ui s={24} c={C.inkSoft} w={500} style={{ position: 'absolute', left: 60, right: 60, bottom: 24 }}>ఇది పేర్ల పట్టిక మాత్రమే. గదుల అసలు స్థానాలు, కొలతలు ఇవి కావు.</Ui>
      </Paper>
    );
  },

  hatch: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} w={860} y={170}>
      <Rv p={on('only')}><Kicker>మేము వెతికినంతలో దొరికిన ఒకే ఒక పాత ఆధారం</Kicker></Rv>
      <div style={{ fontFamily: FONT.en, fontWeight: 700, fontSize: 62, lineHeight: 1.15, color: C.ink, margin: '8px 0 14px' }}>Travancore:<br /><span style={{ fontStyle: 'italic', fontWeight: 600, fontSize: 48 }}>A Guide Book for the Visitor</span></div>
      <Rv p={on('name')}><Bd s={48}>రచయిత్రి: ఎమిలీ హ్యాచ్</Bd></Rv>
      <Rv p={on('year')}><Bd s={48} c={C.red}>1933</Bd><Sub>ట్రావెన్‌కోర్ చూడటానికి వచ్చే యాత్రికుల కోసం రాసిన పుస్తకం</Sub></Rv>
    </Panel>
  ),

  torches: (sp) => (
    <>
      <Box x={70} y={130}><Tag k="bel" s={36} p={clamp(sp.t / 0.5)} label="1933 పుస్తకం చెప్పిన కథ" /></Box>
      <Box x={90} b={120} w={1740}>
        <Seq sp={sp} items={[['ago', 'సుమారు 25 ఏళ్ల క్రితం రాజ్యానికి డబ్బు అవసరం పడింది.'], ['torch', 'కొందరు కాగడాలు పట్టుకుని లోపలికి వెళ్లారు.'], ['cobra', 'అక్కడ నాగుపాములు కనిపించాయి.'], ['ran', 'ప్రాణభయంతో బయటికి పరుగెత్తారు.'], ['gods', '“సంపదకు కాపలాగా దేవతలే ఆ పాములను పెట్టారు.”']]}
          render={(n, p) => <Rv p={p}><Hd s={72} style={light}>{n}</Hd></Rv>} />
      </Box>
    </>
  ),

  nextLine: ({ on, t }) => (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <Rv p={clamp(t / 0.5)}><Bd s={56} c={C.cream} style={light}>ఇక్కడి వరకు చాలాసార్లు విన్నాం.</Bd></Rv>
      <Rv p={on('next')}><Hd s={128} c={C.goldHi} style={light}>ఆ తర్వాతి వాక్యం...</Hd></Rv>
    </AbsoluteFill>
  ),

  reopened: ({ on, t }) => (
    <>
      <Paper x={70} y={560} w={1180} p={clamp(t / 0.6)} pad="34px 44px" from="L">
        <Kicker>అదే పుస్తకం · ఆ తర్వాతి వాక్యాలు</Kicker>
        <En s={40} c={C.ink}>“The treasure was left undisturbed until a year or two ago when the vaults were <Mark p={on('again', 0.6)}>again opened</Mark>. This time elaborate arrangements were made with <Mark p={on('light', 0.6)}>electric lights</Mark> and a <Mark p={on('fan', 0.6)}>system of fans</Mark>…”</En>
        <Sub s={26} style={{ marginTop: 10 }}>Emily Hatch, 1933, pp. 173–174</Sub>
      </Paper>
      <Box r={70} y={150} style={{ textAlign: 'right' }}>
        {([['again', 'ఒకటి రెండేళ్ల క్రితం మళ్లీ తెరిచారు'], ['light', 'కరెంటు దీపాలు పెట్టారు'], ['fan', 'గాలి కోసం ఫ్యాన్లు పెట్టారు'], ['out', 'కొంత సంపదను క్షేమంగా బయటికి తీశారు']] as const).map(([k, s]) => (
          <div key={k} style={{ marginBottom: 16 }}><Chip p={on(k, 0.45, k === 'out' ? -0.75 : 0)} s={40}>{s}</Chip></div>
        ))}
      </Box>
    </>
  ),

  twoThings: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} w={900} y={112}>
      <Kicker>ఇక్కడ రెండు విషయాలు గమనించాలి</Kicker>
      <Row p={on('one')} mark="1" s={42}>ఆమె ఎక్కడా <b>“బి గది”</b> అని రాయలేదు.
        <Rv p={on('only')} dy={10}><span style={{ fontSize: 36, color: C.inkSoft }}>“నేలమాళిగలు” (the vaults) అని మాత్రమే రాసింది.</span></Rv></Row>
      <Row p={on('touch')} mark="2" s={42}>పాముల సంగతిని ఆమే <b>“కథకు అందం తెచ్చే ముచ్చట”</b> అని పిలిచింది.
        <En s={32} style={{ marginTop: 6 }}>“Here the picturesque touch enters the story…”</En></Row>
      <Rv p={on('so')} style={{ background: C.red, borderRadius: 10, padding: '20px 28px 12px', marginTop: 8 }}>
        <Bd s={40} c={C.cream}>పాముల కథకు ఆధారమైన పుస్తకమే, ఆ తర్వాత నేలమాళిగలు <b>తెరిచారని</b> చెబుతోంది.</Bd>
      </Rv>
    </Panel>
  ),

  hindu: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} side="C" w={1160} y={300} pad={50}>
      <div style={{ display: 'flex', gap: 34, alignItems: 'center' }}>
        <Icon k="news" s={130} c={C.red} />
        <div>
          <Kicker>ఆ రెండోసారి తెరిచిన రోజు వివరాలు కూడా ఉన్నాయి</Kicker>
          <Rv p={on('hindu')}><Hd s={78} c={C.ink}>ది హిందూ · 2011 కథనం</Hd></Rv>
          <Sub s={34}>ఆ నాటి (1931) పత్రికా వార్తల ఆధారంగా</Sub>
        </div>
      </div>
    </Panel>
  ),

  y1931: ({ on }) => {
    const ph = on('chests', 0.5);
    const A: [string, React.ReactNode][] = [['ten', <><b>ఉదయం 10 గంటల ప్రాంతంలో:</b> మహారాజా చిత్తిర తిరునాళ్ సమక్షంలో పని మొదలు</>], ['amb', <>బయట ఒక అంబులెన్స్ సిద్ధం</>], ['rust', <>తుప్పు పట్టిన తాళాలు ఎంతకీ తెరుచుకోలేదు</>], ['broke', <>సుమారు <b>2½ గంటల</b> తర్వాత తలుపులు పగలగొట్టారు</>], ['flood', <>లోపల ఫ్లడ్ లైట్లు, ఫ్యాన్లు</>]];
    const Bv: [string, React.ReactNode][] = [['chests', <><b>4</b> ఇత్తడి పెట్టెలు · పాత నాణేలు</>], ['bin', <>గాదె లాంటి పాత్ర · బంగారు, వెండి నాణేలు</>], ['pots', <><b>300కు పైగా</b> బంగారు కుండలు</>], ['box', <><b>6</b> అరల చెక్క పెట్టె · నగలు</>], ['shut', <><b>మధ్యాహ్నం 3:30:</b> మళ్లీ మూసేశారు</>]];
    return (
      <Panel p={on('date', 0.5)} w={820} y={104} h={770}>
        <Hd s={78} c={C.red}>1931 డిసెంబర్ 6</Hd>
        <Sub s={32} style={{ marginBottom: 10 }}>ఆదివారం · నేలమాళిగలు తెరిచిన రోజు</Sub>
        <Rule m={10} />
        <div style={{ position: 'relative' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, opacity: 1 - ph }}>{A.map(([k, n]) => <Row key={k} p={on(k)} s={38}>{n}</Row>)}</div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, opacity: ph }}>
            <Kicker c={C.rec}>లోపల కనిపించినవి</Kicker>
            {Bv.map(([k, n]) => <Row key={k} p={on(k)} s={38} c={k === 'shut' ? C.red : C.rec}>{n}</Row>)}
          </div>
        </div>
      </Panel>
    );
  },

  names: ({ on }) => (
    <>
      <Paper x={110} y={170} w={800} p={on('n1', 0.5)} from="L">
        <Kicker>1931 వార్తల్లో ఒక గది పేరు</Kicker>
        <Hd s={66} c={C.ink}>మహాభారత కోణత్తు కల్లర</Hd>
      </Paper>
      <Paper x={1010} y={170} w={800} p={on('n2', 0.5)} from="R">
        <Kicker>ఆడిట్ నివేదికలో బి గది పేరు</Kicker>
        <Hd s={66} c={C.ink}>భరతకోణ్ కల్లర</Hd>
      </Paper>
      <Box x={0} y={470} w={W} style={{ textAlign: 'center' }}><Chip p={on('close')} s={44}>పేర్లు దగ్గరగా ఉన్నాయి</Chip></Box>
      <Box x={0} y={600} w={W} style={{ textAlign: 'center' }}><Tag k="unk" s={46} p={on('but')} label="ఆ రోజు తెరిచింది బి గదేనా? వార్తలు స్పష్టంగా చెప్పవు" style={{ transformOrigin: '50% 50%' }} /></Box>
      <Box x={0} y={750} w={W} style={{ textAlign: 'center' }}><Rv p={on('so')}><Bd s={52} c={C.cream} style={light}>అందుకే మేమూ అలా చెప్పడం లేదు.</Bd></Rv></Box>
    </>
  ),

  petition: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} w={880} y={120}>
      <TRow p={on('y2009')} y="2009">టీపీ సుందరరాజన్ అనే న్యాయవాది పిటిషన్
        <Rv p={on('hc')} dy={8}><span style={{ fontSize: 34, color: C.inkSoft }}>కేరళ హైకోర్టులో · ఆలయ నిర్వహణ మీద</span></Rv></TRow>
      <TRow p={on('jan')} y="2011 జనవరి">హైకోర్టు తీర్పు</TRow>
      <Rv p={on('museum', 0.5, -1.6)} style={{ borderLeft: `6px solid ${C.gold}`, paddingLeft: 24, margin: '6px 0 18px' }}>
        <Bd s={38}>“సంపదను రహస్యంగా ఉంచడంలో ప్రయోజనం లేదు… గదులన్నీ తెరిచి <b>మ్యూజియంలో</b> ప్రదర్శించవచ్చు”</Bd>
        <Sub s={26}>తీర్పు అభిప్రాయం (సారాంశం)</Sub>
      </Rv>
      <Rv p={on('sc')}><Hd s={54} c={C.red}>→ విషయం సుప్రీంకోర్టుకు</Hd></Rv>
    </Panel>
  ),

  order2011: ({ on, t }) => (
    <Paper x={190} y={108} w={1540} p={clamp(t / 0.5)} pad="42px 60px">
      <Rv p={on('date')}><Kicker s={34}>సుప్రీంకోర్టు ఆదేశం · 2011 మే 2</Kicker></Rv>
      <Rv p={on('list')}><Bd s={44}>ఎ నుంచి ఎఫ్ వరకు గదుల్లోని వస్తువులన్నింటికీ <b>వివరమైన జాబితా</b></Bd></Rv>
      <Rule p={on('small', 0.5)} />
      <Rv p={on('small')}><Sub s={32}>ఆ ఆదేశంలో ఒక చిన్న మాట</Sub></Rv>
      <Rv p={on('quote')} style={{ margin: '10px 0 8px' }}>
        <En s={46} c={C.ink}>“…Kallaras (a) and (b), which is <Mark p={on('said', 0.7)}>reportedly</Mark> not opened for more than a century…”</En>
        <Bd s={44} style={{ marginTop: 8 }}>“ఎ, బి గదులను వందేళ్లకు పైగా తెరవలేదని <Mark p={on('said', 0.7)}>చెబుతున్నారు</Mark>”</Bd>
      </Rv>
      <div style={{ display: 'flex', gap: 50, marginTop: 18 }}>
        <Chk p={on('no')} s={40} style={{ flex: 1 }}>“తెరవలేదు” అని కోర్టు రాయలేదు</Chk>
        <Chk p={on('said')} ok s={40} style={{ flex: 1 }}>“అలా చెబుతున్నారు” అని మాత్రమే రాసింది</Chk>
      </div>
    </Paper>
  ),

  lakh: ({ on }) => (
    <>
      <Box x={70} y={140}>
        <div><Chip p={on('june')} s={42}>2011 జూన్ 27 · లెక్కింపు మొదలు</Chip></div>
        <div style={{ marginTop: 16 }}><Chip p={on('a')} s={42}>ఎ గది తెరిచారు</Chip></div>
      </Box>
      <Paper x={70} y={430} w={900} p={on('news', 0.5)} rot={-2} from="L" style={{ background: '#F4F1E8' }}>
        <Kicker c={C.inkSoft}>దేశమంతా ఒకటే వార్త</Kicker>
        <Rv p={on('lakh')}><Hd s={104} c={C.ink} style={{ lineHeight: 1.22 }}>లక్ష కోట్ల రూపాయల నిధి!</Hd></Rv>
      </Paper>
    </>
  ),

  noValue: ({ on, t }) => (
    <Paper x={150} y={104} w={1620} p={clamp(t / 0.5)} pad="40px 60px">
      <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
        <Hd s={70} c={C.ink}>ఈ సంపదకు అధికారిక విలువ?</Hd>
        <Stamp p={on('no', 0.35)} s={52}>ఎక్కడా లేదు</Stamp>
      </div>
      <Rv p={on('est')} style={{ marginTop: 6 }}><Bd s={42}>“లక్ష కోట్లు” = పత్రికల్లో వచ్చిన <b style={{ color: C.red }}>అనధికారిక అంచనా</b></Bd></Rv>
      <Rule p={on('aff', 0.5)} />
      <Rv p={on('aff')}><Kicker>ఆలయం తరఫున కోర్టుకు ఇచ్చిన ప్రమాణ పత్రంలో</Kicker></Rv>
      <Rv p={on('know')}><Bd s={44}>“జాబితా ఉద్దేశం అక్కడ ఏముందో తెలుసుకోవడమే, అమ్మడం కాదు.</Bd></Rv>
      <Rv p={on('need')}><Bd s={44}><Mark p={on('need', 0.7, 0.2)}>కాబట్టి విలువ కట్టాల్సిన అవసరం లేదు.</Mark>”</Bd></Rv>
      <Rv p={on('know', 0.5, 0.4)}><En s={31} style={{ marginTop: 14 }}>“As the primary object of the inventory is to ascertain what is available and not disposal or sale, there is no need to have a valuation.”</En></Rv>
    </Paper>
  ),

  inventory: ({ on }) => (
    <>
      <Box x={0} y={112} w={W} style={{ textAlign: 'center' }}><Chip p={on('full')} s={46}>పూర్తి జాబితా: ఇప్పటి వరకు <b style={{ color: C.goldHi }}>బయటపెట్టలేదు</b></Chip></Box>
      <Paper x={110} y={270} w={820} h={450} p={on('idol', 0.5)} from="L">
        <Kicker c={C.bel} s={34}>పత్రికా కథనాల్లో వచ్చినవి</Kicker>
        <div style={{ height: 14 }} />
        <Row p={on('idol')} c={C.bel}>నాలుగడుగుల బంగారు విగ్రహం</Row>
        <Row p={on('chain')} c={C.bel}>పద్దెనిమిది అడుగుల బంగారు గొలుసు</Row>
        <Rv p={on('press')} style={{ marginTop: 16 }}><Tag k="unk" s={32} label="అధికారిక జాబితాలో ఉన్నాయో లేదో తెలియదు" /></Rv>
      </Paper>
      <Paper x={990} y={270} w={820} h={450} p={on('rec', 0.5)} from="R">
        <Kicker c={C.rec} s={34}>కోర్టు రికార్డులో ఉన్నది</Kicker>
        <div style={{ height: 14 }} />
        <Row p={on('id')} c={C.rec}>ప్రతి వస్తువుకూ ఒక <b>గుర్తింపు సంఖ్య</b></Row>
        <Row p={on('d3')} c={C.rec}>ఒక <b>త్రీడీ చిత్రం</b></Row>
        <Rv p={on('d3', 0.4, 0.8)}><Sub s={30}>ఈ ప్రణాళికను సుప్రీంకోర్టు ఆమోదించింది</Sub><div style={{ height: 14 }} /><Tag k="rec" s={32} /></Rv>
      </Paper>
    </>
  ),

  attempt: ({ on, t }) => {
    const two = on('two', 0.5), third = on('third', 0.4);
    return (
      <>
        <Box x={990} y={112}><Chip p={clamp(t / 0.5)} s={40}>బి గది: తెరవడానికి <b style={{ color: C.goldHi }}>ప్రయత్నం జరిగింది</b></Chip></Box>
        <Paper x={990} y={206} w={870} p={on('one', 0.5)} pad="28px 36px" from="R">
          <Kicker s={28}>ఒక కథనం ప్రకారం</Kicker>
          <Rv p={on('three')}><Bd s={38}>ముందుగది దాటాక <b>మూడు తాళాలున్న</b> కిటికీ</Bd><En s={27} style={{ marginTop: -4, marginBottom: 6 }}>“…a window secured by three locks”</En></Rv>
          <div style={{ display: 'flex', gap: 26, margin: '10px 0 8px', alignItems: 'center' }}>
            {[0, 1, 2].map((i) => {
              const open = i < 2 ? clamp(two * 2 - i * 0.8) : 0;
              const c = i < 2 ? (open > 0.5 ? C.rec : C.ink) : third > 0 ? C.red : C.ink;
              return <div key={i} style={{ opacity: on('three', 0.3, i * 0.15), transform: `translateX(${i === 2 && third > 0 && third < 1 ? Math.sin(third * 30) * 8 : 0}px) rotate(${open * -14}deg)` }}><Icon k="lock" s={84} c={c} /></div>;
            })}
            <div style={{ marginLeft: 12 }}>
              <Rv p={on('grill')} dy={8}><Sub s={30} c={C.ink}>ఇనుప గ్రిల్ తీశారు</Sub></Rv>
              <Rv p={two} dy={8}><Sub s={30} c={C.rec}>రెండు తాళాలు తీశారు</Sub></Rv>
              <Rv p={third} dy={8}><Sub s={30} c={C.red}>మూడోది తెరుచుకోలేదు</Sub></Rv>
            </div>
          </div>
        </Paper>
        <Paper x={990} y={590} w={870} p={on('other', 0.5)} pad="28px 36px" from="R">
          <Kicker s={28}>ఇంకో కథనం ప్రకారం</Kicker>
          <Bd s={38}>పెద్ద <b>గ్రానైట్ తలుపులు</b></Bd>
          <Rv p={on('leg')}><Bd s={38}>ఆ ప్రయత్నంలో ఒకరి కాలికి గాయమైంది</Bd></Rv>
        </Paper>
        <Box x={990} y={866}><Tag k="unk" s={34} p={on('nodoc')} label="ఏది సరైనదో తేల్చే అధికారిక పత్రం దొరకలేదు" /></Box>
      </>
    );
  },

  locks: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} w={860} y={170}>
      <Kicker>అయితే ఒక్కటి గమనించండి</Kicker>
      <Rv p={on('every')}><Bd s={46}>ఈ కథనాల్లో…</Bd></Rv>
      <div style={{ display: 'flex', gap: 40, margin: '8px 0 10px' }}>
        <Chk p={on('every', 0.4, 0.9)} ok s={46}>తాళాలున్నాయి</Chk>
        <Chk p={on('every', 0.4, 1.7)} ok s={46}>తలుపులున్నాయి</Chk>
      </div>
      <Rule p={on('nokey', 0.5)} />
      <Rv p={on('nokey')}><Bd s={42}>తాళం చెవి రంధ్రం కూడా లేని, మంత్రానికి మాత్రమే తెరుచుకునే తలుపు?</Bd></Rv>
      <div style={{ marginTop: 22 }}><Stamp p={on('none', 0.35)} s={56}>ఏ కథనంలోనూ లేదు</Stamp></div>
    </Panel>
  ),

  july: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} side="C" w={1380} y={270} pad={56}>
      <Kicker s={34}>సుప్రీంకోర్టు · 2011 జూలై రెండో వారం</Kicker>
      <Rv p={on('said')}><Bd s={60}>భద్రతా ఏర్పాట్లు పూర్తయ్యే వరకు బి గది “తెరవాల్సిన అవసరం లేదు.”</Bd></Rv>
    </Panel>
  ),

  sundar: ({ on }) => (
    <Panel p={on('died', 0.5, -1.2)} side="L" w={980} y={150}>
      <Kicker s={34}>2011 జూలై 17</Kicker>
      <Bd s={48}>పిటిషనర్ టీపీ సుందరరాజన్ కన్నుమూశారు</Bd>
      <Rv p={on('curse')} style={{ margin: '16px 0', display: 'flex', alignItems: 'center', gap: 24 }}>
        <div style={{ background: '#F4F1E8', border: `1px solid ${C.line}`, padding: '10px 24px 2px', transform: 'rotate(-1.5deg)' }}><Hd s={54} c={C.ink}>“దైవాగ్రహమేనా?”</Hd></div>
        <div><Sub s={30}>అన్న శీర్షిక వచ్చింది</Sub><En s={28}>“divine wrath at play?”</En></div>
      </Rv>
      <Row p={on('age')}>ఆయన వయసు: <b>70 ఏళ్లు</b></Row>
      <Row p={on('natural')}>“మరణం సహజమైనదే” <span style={{ fontSize: 34, color: C.inkSoft }}>· ఆయన బంధువు ఒకరు</span></Row>
    </Panel>
  ),

  amicus: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} w={880} y={112}>
      <Kicker>సుప్రీంకోర్టు తనకు సహాయంగా నియమించిన సీనియర్ న్యాయవాది</Kicker>
      <Rv p={on('name')}><Hd s={66} c={C.ink}>గోపాల్ సుబ్రమణియం</Hd></Rv>
      <Rv p={on('amicus')}><Bd s={38} c={C.red}>ఇలాంటి వారిని <b>అమికస్ క్యూరీ</b> అంటారు</Bd></Rv>
      <Rule p={on('y2014', 0.5)} />
      <Rv p={on('y2014')}><Kicker s={34}>2014 · ఆయన నివేదిక</Kicker></Rv>
      <Row p={on('audit', 0.45, -1.5)} s={38}>గత 25 ఏళ్ల ఆలయ లెక్కలకు <b>ప్రత్యేక ఆడిట్</b> జరగాలి</Row>
      <Row p={on('more', 0.45, -1.2)} s={38}>బి గదిని <b>ఒకటి కంటే ఎక్కువసార్లు</b> తెరిచినట్టు కనిపిస్తోంది
        <br /><span style={{ fontSize: 30, color: C.inkSoft }}>అని నివేదికలో ఉందని పత్రికలు రాశాయి</span></Row>
    </Panel>
  ),

  rai: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} w={820} y={300}>
      <Kicker>ఆ ఆడిట్ చేసింది</Kicker>
      <Rv p={on('name', 0.5, -0.6)}><Hd s={92} c={C.ink}>వినోద్ రాయ్</Hd></Rv>
      <Sub s={34}>దేశ మాజీ కంప్ట్రోలర్ అండ్ ఆడిటర్ జనరల్ (CAG)</Sub>
    </Panel>
  ),

  dna: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} w={820} y={270}>
      <div style={{ display: 'flex', gap: 30, alignItems: 'center' }}>
        <Icon k="news" s={120} c={C.red} />
        <div>
          <Kicker s={34}>2015 మార్చి 11</Kicker>
          <div style={{ fontFamily: FONT.en, fontWeight: 700, fontSize: 104, lineHeight: 1, color: C.ink }}>DNA</div>
        </div>
      </div>
      <Rv p={on('quoted', 0.5, -1.4)} style={{ marginTop: 16 }}><Bd s={42}>ఆడిట్ నివేదికలోని ఒక భాగాన్ని <b>ఉటంకించింది</b></Bd></Rv>
      <Rv p={on('quoted', 0.5, 1.0)}><Hd s={52} c={C.red} style={{ marginTop: 6 }}>అందులో ఉన్నది ఇది →</Hd></Rv>
    </Panel>
  ),

  dates: ({ on, t }) => <Register on={on} p={clamp(t / 0.5)} />,

  mahazar: ({ on }) => (
    <>
      <Register on={() => 1} p={1} moves={false} />
      <AbsoluteFill style={{ background: 'rgba(24,14,6,0.5)', opacity: clamp(on('mud', 0.5, -2.2)) }} />
      <Paper x={300} y={640} w={1320} p={clamp(on('mud', 0.5, -2.2))} pad="30px 44px" style={{ boxShadow: '0 -8px 60px rgba(0,0,0,0.55), 0 26px 60px rgba(0,0,0,0.5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 36 }}>
          <div style={{ flex: 1 }}>
            <Kicker>ఈ వివరాలు ఎక్కడివి?</Kicker>
            <Rv p={on('mud')}><Bd s={42}><b>ముదల్‌పడి</b> <span style={{ fontSize: 34, color: C.inkSoft }}>(ఆలయ ఖజానా)</span> నిర్వహించే</Bd></Rv>
            <Rv p={on('books')}><Bd s={42}><b>మహజరు పుస్తకాలు</b>, ఇతర రిజిస్టర్లు</Bd></Rv>
          </div>
          <Stamp p={on('own', 0.35)} c={C.rec} s={54} rot={-4}>ఆలయం సొంత రికార్డులు</Stamp>
        </div>
      </Paper>
    </>
  ),

  admit: ({ on, t }) => {
    const cnt = (k: string, n: string, lab: string, hot = false) => (
      <div style={{ opacity: clamp(on(k, 0.35) * 1.5), transform: `scale(${(0.7 + 0.3 * backOut(on(k, 0.35))) * (hot ? 1.12 : 1)})`, border: `4px solid ${hot ? C.red : C.line}`, background: hot ? 'rgba(179,38,30,0.1)' : 'transparent', borderRadius: 14, padding: '8px 30px 0', textAlign: 'center', minWidth: 210 }}>
        <div style={{ fontFamily: FONT.head, fontSize: hot ? 104 : 84, lineHeight: 1.15, color: hot ? C.red : C.inkSoft }}>{n}</div>
        <Sub s={28} c={hot ? C.red : C.inkSoft}>{lab}</Sub>
      </div>
    );
    return (
      <Paper x={170} y={100} w={1580} p={clamp(t / 0.5)} pad="38px 58px">
        <Kicker s={34}>ఇక్కడ మేము రెండు విషయాలు ఒప్పుకోవాలి</Kicker>
        <Row p={on('one')} mark="1" s={42}>ఆ ఆడిట్ నివేదిక <b>అసలు పేజీ మా చేతికి రాలేదు.</b>
          <Rv p={on('read')} dy={8}><span style={{ fontSize: 36, color: C.inkSoft }}>మేము చదివింది దాన్ని ఉటంకించిన పత్రికా వార్త.</span></Rv></Row>
        <Row p={on('two')} mark="2" s={42}>ఇదే నివేదిక గురించి వేర్వేరు పత్రికలు <b>వేర్వేరు లెక్కలు</b> రాశాయి.</Row>
        <div style={{ display: 'flex', gap: 44, alignItems: 'flex-end', margin: '6px 0 16px 66px' }}>
          {cnt('three', '3', 'సార్లు')}{cnt('six', '6', 'సార్లు')}{cnt('seven', '7', 'తేదీలతో సహా', true)}
        </div>
        <Rv p={on('so')}><Bd s={42} c={C.redDeep}>అందుకే మేము ఆ ఏడు తేదీలనే మీ ముందు పెడుతున్నాం.</Bd></Rv>
      </Paper>
    );
  },

  family: ({ on, t }) => {
    const q = (k: string, te: string, en: string) => (
      <Rv key={k} p={on(k)} style={{ borderLeft: `6px solid ${C.gold}`, paddingLeft: 26, marginBottom: 16 }}>
        <Bd s={46}>{te}</Bd><En s={30}>{en}</En>
      </Rv>
    );
    return (
      <Paper x={170} y={100} w={1580} p={clamp(t / 0.5)} pad="38px 58px">
        <Kicker s={34}>దీనికి రాజ కుటుంబం ఏమంది?</Kicker>
        <div style={{ display: 'flex', alignItems: 'center', gap: 30, marginBottom: 6 }}>
          <Rv p={on('notdeny', 0.5, -0.8)}><Bd s={48}>వాళ్లు ఆ తేదీలను <b style={{ color: C.red }}>కాదనలేదు.</b></Bd></Rv>
        </div>
        <Rv p={on('y2017')}><Sub s={32} style={{ marginBottom: 16 }}>2017లో The Week పత్రికతో వాళ్లు చెప్పిన మాట</Sub></Rv>
        {q('ante', '“ఆ సందర్భాల్లో తెరిచింది ముందుగది మాత్రమే.”', '“On those occasions, only the ante-room of the vault was opened.”')}
        {q('main', '“ప్రధాన గదిని ఎవరూ ముట్టుకోలేదు.”', '“The main chamber of the vault B went untouched.”')}
        {q('proof', '“దానికి ఆలయ పత్రాలే సాక్ష్యం.”', '“The temple documents is proof to this.”')}
      </Paper>
    );
  },

  verdict: (sp) => (
    <>
      <Diagram sp={sp} />
      <Box x={0} y={30} w={W} style={{ textAlign: 'center' }}>
        <Chip p={sp.on('side', 0.5, -1.5) * (1 - sp.on('so', 0.4))} s={40}>ఆడిట్ మాట, కుటుంబం మాట: <b style={{ color: C.goldHi }}>పక్కపక్కన</b> పెట్టి చూస్తే</Chip>
      </Box>
    </>
  ),

  audit2: ({ on, t }) => (
    <Paper x={170} y={100} w={1580} p={clamp(t / 0.5)} pad="38px 58px">
      <Kicker s={34}>ఆడిట్ చేసిన ఇంకొన్ని పరిశీలనలు</Kicker>
      <div style={{ display: 'flex', gap: 50 }}>
        <div style={{ flex: 1 }}>
          <Rv p={on('pots')}><Sub s={30} c={C.red}>ఆడిట్</Sub><Bd s={42}>బంగారు కుండల లెక్కలో <b>తేడాలు</b> ఉన్నాయి</Bd></Rv>
        </div>
        <div style={{ flex: 1.25 }}>
          <Rv p={on('fam')}><Sub s={30} c={C.red}>కుటుంబం జవాబు</Sub><Bd s={42}><b>ఒప్పుకోలేదు</b></Bd></Rv>
          <Rv p={on('nums')}><Bd s={36} c={C.inkSoft}>ఆ లెక్క కుండల మీద రాసిన సంఖ్యల ఆధారంగా వేసినది; దాని విశ్వసనీయతను నిర్ధారించలేం.</Bd></Rv>
        </div>
      </div>
      <Rule p={on('sc', 0.5)} />
      <Rv p={on('sc')}><Kicker s={32}>సుప్రీంకోర్టు తీర్పు · 2020</Kicker></Rv>
      <div style={{ display: 'flex', alignItems: 'center', gap: 36 }}>
        <Rv p={on('sc', 0.5, 1.2)}><Bd s={44}>కుటుంబం మీద దొంగతనం లాంటి నిర్ధారణ</Bd></Rv>
        <Stamp p={on('no', 0.35)} s={50}>ఏదీ చేయలేదు</Stamp>
      </div>
      <Rv p={on('we')} style={{ marginTop: 10 }}><Bd s={42} c={C.redDeep}>కాబట్టి మేమూ ఆ మాట అనడం లేదు.</Bd></Rv>
    </Paper>
  ),

  reason: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} w={880} y={112}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 12 }}><Kicker s={34} style={{ marginBottom: 0 }}>కుటుంబం చెప్పే కారణం</Kicker><Tag k="bel" s={28} label="భక్తికి సంబంధించినది" p={clamp((t - 1.5) / 0.4)} /></div>
      <Row p={on('sacred')} c={C.bel} s={42}>అది రహస్యమైన, పవిత్రమైన స్థలం</Row>
      <Row p={on('astro')} c={C.bel} s={42}>జ్యోతిష ప్రశ్నలో తేలింది:
        <Rv p={on('energy')} dy={8}><b>ఆ గదిలో ఒక ప్రత్యేకమైన శక్తి ప్రవాహం</b></Rv></Row>
      <Rv p={on('tantri')} style={{ borderLeft: `6px solid ${C.gold}`, paddingLeft: 24, marginTop: 6 }}>
        <Bd s={40}>“తంత్రి తెరవమంటే మాకు అభ్యంతరం లేదు.</Bd>
        <Rv p={on('against')} dy={8}><Bd s={40}>లేకపోతే మేము <b style={{ color: C.red }}>పూర్తిగా వ్యతిరేకం.</b>”</Bd></Rv>
        <Rv p={on('name')} dy={8}><Sub s={30}>అశ్వతి తిరునాళ్ గౌరీ లక్ష్మీబాయి</Sub></Rv>
      </Rv>
    </Panel>
  ),

  legends: ({ on }) => {
    const bel = on('belief', 0.5);
    return (
      <Box x={990} y={112} w={870}>
        {([['naga', 'నాగబంధం'], ['garuda', 'గరుడ మంత్రం'], ['sea', 'సముద్రం']] as const).map(([k, s], i) => (
          <Rv key={k} p={on(k)} dx={40} dy={0} style={{ marginBottom: 14 }}>
            <div style={{ background: 'rgba(24,14,8,0.86)', borderLeft: `7px solid ${C.gold}`, borderRadius: 8, padding: '10px 26px 4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Hd s={56}>{s}</Hd><Tag k="bel" s={30} p={clamp(bel * 1.6 - i * 0.3)} />
            </div>
          </Rv>
        ))}
        <Paper x={0} y={330} w={870} p={on('none', 0.5, -1.2)} pad="26px 36px" from="R">
          <Kicker s={28}>వీటికి మాకు కనిపించిన ఆధారం</Kicker>
          <div style={{ display: 'flex', gap: 30 }}>
            <Chk p={on('none')} s={36}>శాసనం</Chk><Chk p={on('grantha')} s={36}>గ్రంథం</Chk><Chk p={on('witness')} s={36}>పేరు చెప్పగలిగే సాక్షి</Chk>
          </div>
          <Rv p={on('seastory')}><Bd s={34}>సముద్రం కథ: <b>2011 జూలైలో</b> ఒక పత్రికలో,</Bd></Rv>
          <Rv p={on('unnamed')}><Bd s={34}>పేరు చెప్పని కొందరి మాటగా వచ్చింది.</Bd></Rv>
          <Rv p={on('mal')}><Sub s={30} style={{ marginTop: 10 }}>మలయాళంలో మాకు అందని ఆధారాలు ఉండవచ్చు.</Sub></Rv>
          <Rv p={bel}><Bd s={38} c={C.bel} style={{ marginTop: 8 }}>ఇప్పటికి ఇవి నమ్మకాలు, చరిత్ర కాదు.</Bd></Rv>
        </Paper>
      </Box>
    );
  },

  respect: ({ on, t }) => (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <Rv p={clamp(t / 0.5)}><Hd s={92} style={light}>నమ్మకాన్ని గౌరవించడానికి</Hd></Rv>
      <Rv p={on('need', 0.5, -1.0)}><Hd s={92} c={C.goldHi} style={light}>దాన్ని చరిత్రగా మార్చాల్సిన అవసరం లేదు.</Hd></Rv>
    </AbsoluteFill>
  ),

  judgment: ({ on, t }) => (
    <Box x={80} b={120} w={1500}>
      <Rv hold p={clamp(t / 0.5)}><Ui s={40} c={C.goldHi} style={light}>సుప్రీంకోర్టు తుది తీర్పు</Ui></Rv>
      <Rv hold p={on('date', 0.5, -0.9)}><Hd s={140} style={{ ...light, lineHeight: 1.2 }}>2020 జూలై 13</Hd></Rv>
      <div style={{ marginTop: 8 }}><Chip hold p={on('nine')} s={40}>మొదటి ఆదేశం వచ్చిన <b style={{ color: C.goldHi }}>9 ఏళ్ల</b> తర్వాత</Chip></div>
      <div style={{ marginTop: 14 }}><Chip hold p={on('judges', 0.5, -1.2)} s={36}>న్యాయమూర్తులు యూయూ లలిత్, ఇందూ మల్హోత్రా</Chip></div>
    </Box>
  ),

  shebait: ({ on, t }) => {
    const cm = (k: string, name: string, n: string) => (
      <div style={{ flex: 1, opacity: clamp(on(k) * 1.5), transform: `translateY(${(1 - easeOut(on(k))) * 26}px)`, border: `4px solid ${C.ink}`, borderRadius: 14, padding: '18px 30px 8px', textAlign: 'center' }}>
        <Hd s={60} c={C.ink}>{name}</Hd><Sub s={32}>{n}</Sub>
      </div>
    );
    return (
      <Paper x={190} y={110} w={1540} p={clamp(t / 0.5)} pad="42px 60px">
        <Rv p={on('family', 0.5, -1.0)}><Bd s={50}>ఆలయ నిర్వహణ బాధ్యత: <b style={{ color: C.red }}>రాజ కుటుంబానిదే</b></Bd></Rv>
        <Rv p={on('sheb', 0.5, -0.8)}><Bd s={42}>ఈ బాధ్యతను <b>షెబైత్ హక్కు</b> అంటారు</Bd></Rv>
        <Rule p={on('two', 0.5)} />
        <Rv p={on('two')}><Kicker s={34}>నిర్వహణ కోసం రెండు కమిటీలు</Kicker></Rv>
        <div style={{ display: 'flex', gap: 50, marginTop: 14 }}>{cm('adm', 'పాలనా కమిటీ', '5 మంది సభ్యులు')}{cm('adv', 'సలహా కమిటీ', '3 మంది సభ్యులు')}</div>
      </Paper>
    );
  },

  both: ({ on, t }) => {
    const say = (k: string, x: number, s: string, rot: number) => (
      <Paper x={x} y={300} w={760} p={on(k, 0.5)} rot={rot} from={x < 900 ? 'L' : 'R'}>
        <Sub s={30}>కొందరు అంటారు</Sub>
        <Bd s={52} style={{ textDecoration: on('wrong', 0.4) > 0.5 ? 'line-through' : 'none', textDecorationColor: C.red, textDecorationThickness: 6 }}>{s}</Bd>
      </Paper>
    );
    return (
      <>
        <Box x={0} y={130} w={W} style={{ textAlign: 'center' }}><Chip p={clamp(t / 0.5)} s={48}>బి గది గురించి తీర్పు ఏం చెప్పింది?</Chip></Box>
        {say('dont', 150, '“సుప్రీంకోర్టు తెరవద్దని చెప్పింది”', -2)}
        {say('do', 1010, '“సుప్రీంకోర్టు తెరవమని చెప్పింది”', 2)}
        <Box x={0} y={640} w={W} style={{ textAlign: 'center' }}><Stamp p={on('wrong', 0.35)} s={96}>రెండూ సరికాదు</Stamp></Box>
      </>
    );
  },

  sentence: ({ on, t }) => (
    <Paper x={190} y={130} w={1540} p={clamp(t / 0.5)} pad="46px 64px">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><Kicker s={34}>తీర్పులో ఉన్న వాక్యం</Kicker><Tag k="rec" s={30} p={on('quote', 0.4, 1.0)} /></div>
      <Rv p={on('quote', 0.5, -0.4)}>
        <En s={52} c={C.ink} style={{ margin: '14px 0 22px' }}>“We deem it appropriate to leave this issue to the <Mark p={on('quote', 0.9, 3.0)}>best judgement and discretion of the Committees.</Mark>”</En>
        <Bd s={50}>“ఈ విషయాన్ని కమిటీల ఉత్తమ నిర్ణయానికి, విచక్షణకు వదిలేయడం సముచితమని మేము భావిస్తున్నాం.”</Bd>
      </Rv>
    </Paper>
  ),

  neither: ({ on, t }) => {
    const bx = (k: string, s: string) => (
      <div style={{ position: 'relative', width: 420, height: 190, border: `5px solid ${C.ink}`, borderRadius: 16, textAlign: 'center' }}>
        <Hd s={96} c={C.ink} style={{ lineHeight: '196px' }}>{s}</Hd>
        <div style={{ position: 'absolute', top: -46, right: -46, width: 104, height: 104, borderRadius: '50%', background: C.paper, border: `5px solid ${C.red}`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: on(k, 0.3), transform: `scale(${2 - backOut(on(k, 0.3))})` }}><Icon k="x" s={84} c={C.red} /></div>
      </div>
    );
    return (
      <Paper x={190} y={110} w={1540} p={clamp(t / 0.5)} pad="42px 60px">
        <Kicker s={34}>అంటే కోర్టు…</Kicker>
        <div style={{ display: 'flex', gap: 60, justifyContent: 'center', margin: '10px 0 22px' }}>{bx('yes', 'అవును')}{bx('no', 'కాదు')}</div>
        <Rv p={on('comm')}><Hd s={78} c={C.red} style={{ textAlign: 'center' }}>నిర్ణయం కమిటీలది</Hd></Rv>
        <Rv p={on('tantri', 0.5, -2.5)}><Bd s={40} style={{ textAlign: 'center', marginTop: 8 }}>ఆచారాలకు సంబంధించిన విషయాల్లో: <b>ప్రధాన తంత్రి మార్గదర్శకత్వం</b> ప్రకారం</Bd></Rv>
      </Paper>
    );
  },

  meeting: ({ on }) => (
    <Panel p={on('date', 0.5)} side="L" w={900} y={104}>
      <Kicker s={36}>2025 ఆగస్టు 7</Kicker>
      <Rv p={on('joint')}><Bd s={46} style={{ marginBottom: 14 }}>రెండు కమిటీల ఉమ్మడి సమావేశం</Bd></Rv>
      <Row p={on('nair', 0.45, -1.4)} s={38}>రాష్ట్ర ప్రభుత్వ ప్రతినిధి <b>ఎం వేలప్పన్ నాయర్</b></Row>
      <Row p={on('propose', 0.45, -1.2)} s={38} c={C.red}><b style={{ color: C.red }}>ప్రతిపాదన:</b> బి గది తెరవాలి</Row>
      <Row p={on('silent', 0.45, -1.6)} s={38}>మిగతా సభ్యులెవరూ స్పందించలేదు <span style={{ fontSize: 30, color: C.inkSoft }}>(పత్రికల ప్రకారం)</span></Row>
      <Row p={on('tantri', 0.45, -0.6)} s={38} c={C.rec}><b>నిర్ణయం:</b> ముందుగా తంత్రి అభిప్రాయం తీసుకోవాలి</Row>
      <Row p={on('absent', 0.45, -1.0)} s={38}>ఆ రోజు తంత్రి సమావేశంలో లేరు</Row>
    </Panel>
  ),

  status: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} w={860} y={150}>
      <Sub s={32}>ఆ తర్వాత ఏమైంది?</Sub>
      <Rv p={on('asof', 0.5, -1.4)}><Kicker s={36}>2026 డిసెంబర్ చివరి నాటికి</Kicker></Rv>
      <div style={{ height: 8 }} />
      <Row p={on('reply')} c={C.unk} s={42}>తంత్రి జవాబు ఏమిటో చెప్పే వార్త <b>మాకు దొరకలేదు</b></Row>
      <Row p={on('date')} c={C.unk} s={42}>తెరిచే తేదీ <b>ఏదీ ప్రకటించలేదు</b></Row>
      <div style={{ marginTop: 14 }}><Stamp p={on('closed', 0.35)} s={64}>గది మూసే ఉంది</Stamp></div>
    </Panel>
  ),

  whose: ({ on, t }) => (
    <Box x={80} y={220} w={900}>
      <Rv p={clamp(t / 0.5)}><Hd s={124} style={{ ...light, lineHeight: 1.2 }}>ఈ సంపద ఎవరిది?</Hd></Rv>
      <div style={{ marginTop: 26 }}><Chip p={on('fam')} s={56}>రాజ కుటుంబానిదా?</Chip></div>
      <div style={{ marginTop: 20 }}><Chip p={on('gov', 0.3, -0.8)} s={56}>ప్రభుత్వానిదా?</Chip></div>
    </Box>
  ),

  affidavit: ({ on }) => (
    <>
      <Paper x={130} y={100} w={800} p={on('state', 0.5, -1.4)} pad="26px 34px" from="L">
        <div style={{ display: 'flex', gap: 22, alignItems: 'center' }}><Icon k="doc" s={84} c={C.red} /><div><Bd s={40}>రాష్ట్ర ప్రభుత్వ ప్రమాణ పత్రం</Bd><Sub s={28}>సుప్రీంకోర్టుకు · 2011</Sub></div></div>
      </Paper>
      <Paper x={990} y={100} w={800} p={on('trustee', 0.5)} pad="26px 34px" from="R">
        <div style={{ display: 'flex', gap: 22, alignItems: 'center' }}><Icon k="doc" s={84} c={C.red} /><div><Bd s={40}>ఆలయ ధర్మకర్త తరఫు ప్రమాణ పత్రం</Bd><Sub s={28}>సుప్రీంకోర్టుకు</Sub></div></div>
      </Paper>
      <Box x={0} y={292} w={W} style={{ textAlign: 'center' }}><Chip p={on('same')} s={40}>రెండింట్లోనూ ఒకే మాట</Chip></Box>
      <Paper x={130} y={400} w={1660} p={on('god', 0.5)} pad="34px 56px">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><Hd s={104} c={C.red}>ఈ వస్తువులు దేవుడివి</Hd><Tag k="rec" s={34} p={on('god', 0.4, 0.8)} /></div>
        <Rv p={on('noright', 0.5, -3.2)}><Bd s={40}>రాష్ట్ర ప్రభుత్వానికి గానీ, మాజీ పాలకుల కుటుంబానికి గానీ వీటి మీద <b>ఎలాంటి హక్కూ లేదు.</b></Bd>
          <En s={30} style={{ marginTop: 10 }}>“…belong to the deity (Temple) and neither the State Government nor the family of ex-rulers of Travancore can have any claim over them.”</En></Rv>
      </Paper>
    </>
  ),

  legal: ({ on, t }) => (
    <Paper x={250} y={150} w={1420} p={clamp(t / 0.5)} pad="46px 64px">
      <Kicker s={34}>మన చట్టం ప్రకారం</Kicker>
      <Rv p={on('person', 0.5, -1.6)}><Bd s={54}>ఆలయంలోని దేవతా మూర్తి = <b style={{ color: C.red }}>ఒక న్యాయ వ్యక్తి</b></Bd></Rv>
      <div style={{ height: 14 }} />
      <Row p={on('name', 0.45, -0.5)}>ఆస్తి <b>ఆయన పేరు మీదే</b> ఉంటుంది</Row>
      <Row p={on('sheb', 0.45, -1.2)}>కుటుంబం: దాన్ని చూసుకునే <b>షెబైత్</b> మాత్రమే</Row>
      <Row p={on('pay', 0.45, -0.5)}>ఆ పనికి పారితోషికం కూడా తీసుకోరు <span style={{ fontSize: 34, color: C.inkSoft }}>· తీర్పులో నమోదు</span></Row>
    </Paper>
  ),

  callback: ({ on, t }) => (
    <Box x={80} b={116} w={1760}>
      <div><Chip hold p={clamp(t / 0.5)} s={40}>1750 · మార్తాండ వర్మ చేసిన దానం</Chip></div>
      <Rv hold p={on('owner')}><Hd s={104} style={{ ...light, marginTop: 10 }}>రాజ్యం స్వామిది, రాజు సేవకుడు</Hd></Rv>
      <div style={{ display: 'flex', alignItems: 'center', gap: 30, marginTop: 6 }}>
        <Chip hold p={on('later')} s={40}><b style={{ color: C.goldHi }}>270 ఏళ్ల</b> తర్వాత · సుప్రీంకోర్టు ముందు</Chip>
        <Rv hold p={on('same')}><Hd s={84} c={C.goldHi} style={light}>నిలబడింది అదే మాట</Hd></Rv>
      </div>
    </Box>
  ),

  repair: ({ on, t }) => (
    <Panel p={clamp(t / 0.5)} side="L" w={860} y={130}>
      <Kicker>నిధి గురించి కాదు</Kicker>
      <Rv p={on('repair', 0.5, -1.5)}><Bd s={48}>స్వామి మూల విగ్రహానికి <b style={{ color: C.red }}>మరమ్మతు పనులు</b></Bd></Rv>
      <div style={{ height: 12 }} />
      <Row p={on('trad', 0.45, -2.2)} s={38}>కటు శర్కర విగ్రహం కాబట్టి పని <b>సంప్రదాయ పద్ధతిలోనే</b> జరగాలి</Row>
      <Rv p={on('hc', 0.45, -2.2)}><Kicker s={32} style={{ marginTop: 6 }}>2025 నవంబర్ · కేరళ హైకోర్టు షరతు</Kicker></Rv>
      <Row p={on('five', 0.45, -0.8)} s={38}>గుర్తించిన <b>ఐదుగురు శిల్పుల</b> అంగీకారం లేకుండా పని మొదలు కాకూడదు</Row>
    </Panel>
  ),

  ghee: ({ on }) => (
    <Panel p={on('date', 0.5, -0.6)} side="L" w={800} y={170}>
      <Kicker s={36}>2026 డిసెంబర్ 22</Kicker>
      <Rv p={on('five')}><Hd s={128} c={C.red} style={{ lineHeight: 1.2 }}>5 కిలోలు</Hd><Bd s={40}>సంప్రదాయ పద్ధతిలో తయారు చేసిన నెయ్యిని ఆలయానికి సమర్పించారు</Bd></Rv>
      <Rv p={on('total')} style={{ marginTop: 20 }}>
        <div style={{ display: 'flex', gap: 5 }}>
          {Array.from({ length: 20 }, (_, i) => <div key={i} style={{ flex: 1, height: 46, borderRadius: 5, background: i < 5 ? C.gold : 'transparent', border: `2.5px solid ${i < 5 ? C.gold : C.inkSoft}` }} />)}
        </div>
        <Bd s={42} style={{ marginTop: 10 }}>మొత్తం కావలసింది: <b>20 కిలోలు</b></Bd>
      </Rv>
    </Panel>
  ),

  contrast: ({ on, t }) => {
    const half = (id: string, left: boolean, fx: number, dim: number) => (
      <div style={{ position: 'absolute', left: left ? 0 : W / 2, top: 0, width: W / 2, height: H, overflow: 'hidden' }}>
        <Img src={staticFile(`padmanabha/${id}.jpg`)} style={{ position: 'absolute', height: H * 1.1, width: W * 1.1, left: W / 4 - fx * W * 1.1, top: -H * 0.05 - t * 1.5 }} />
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(16,9,4,${dim}) 0%, rgba(16,9,4,${dim * 0.4}) 45%, rgba(16,9,4,0.9) 100%)` }} />
      </div>
    );
    return (
      <>
        {half('15_treasure', true, 0.68, 0.55)}
        {half('13_sculptors', false, 0.6, 0.35)}
        <div style={{ position: 'absolute', left: W / 2 - 3, top: 0, width: 6, height: H, background: C.gold }} />
        <Box x={60} b={150} w={840}>
          <Rv p={on('lakh', 0.5, -0.3)}><Ui s={36} c={C.goldHi} style={light}>లోకం చెప్పుకునేది</Ui><Hd s={112} style={{ ...light, lineHeight: 1.2 }}>లక్ష కోట్ల నిధి</Hd></Rv>
        </Box>
        <Box x={W / 2 + 60} b={150} w={840}>
          <Rv hold p={on('ghee', 0.5, -1.2)}><Ui s={36} c={C.goldHi} style={light}>ఆలయానికి ఇప్పుడు కావలసింది</Ui></Rv>
          <Rv hold p={on('ghee')}><Hd s={96} style={{ ...light, lineHeight: 1.2 }}>20 కిలోల నెయ్యి</Hd></Rv>
          <Rv hold p={on('hands')}><Hd s={96} style={{ ...light, lineHeight: 1.2 }}>ఐదుగురు శిల్పుల చేతులు</Hd></Rv>
        </Box>
      </>
    );
  },

  nammalvar: ({ on }) => (
    <>
      <Box x={70} y={130}>
        <div><Chip p={on('name', 0.5, -1.5)} s={44}>నమ్మాళ్వార్ · <b style={{ color: C.goldHi }}>తిరువాయ్మొళి</b></Chip></div>
        <div style={{ marginTop: 16 }}><Chip p={on('ten', 0.5, -2.4)} s={36}>తిరువనంతపురం స్వామి మీద ఒక పాశుర దశకం (10.2)</Chip></div>
      </Box>
      <Paper x={110} y={640} w={1700} p={on('seventh', 0.5)} pad="32px 56px 26px">
        <Kicker s={32}>ఏడో పాశురం (10.2.7) · భావం</Kicker>
        <Rv p={on('seventh', 0.5, 1.5)}><Bd s={50}>అనంతుడి మీద శయనించిన స్వామి ఆలయ <Mark p={on('sweep', 0.9)}>వాకిలిని ఊడ్చి శుభ్రం చేసే సేవ</Mark> చేస్తే,</Bd></Rv>
        <Rv p={on('sins')}><Bd s={50} c={C.red}>ఎంతటి పాపాలైనా తొలగిపోతాయి.</Bd></Rv>
      </Paper>
    </>
  ),

  seva: ({ on, t }) => (
    <Box x={90} b={120} w={1700}>
      <Rv hold p={clamp(t / 0.5)}><Ui s={46} c={C.goldHi} style={light}>ఆళ్వార్ గొప్పగా చెప్పిన సేవ</Ui></Rv>
      <Rv hold p={on('seva')}><Hd s={176} style={{ ...light, lineHeight: 1.2 }}>వాకిలి ఊడ్చడం</Hd></Rv>
    </Box>
  ),

  close: ({ on, t }) => (
    <Box x={960} y={150} w={900}>
      <Rv p={clamp(t / 0.5)}><Bd s={44} c={C.cream} style={light}>ఆ లోపలి తలుపు తెరవాలా, వద్దా?</Bd></Rv>
      <Rv p={on('decide')}><Bd s={44} c={C.goldHi} style={light}>తేల్చాల్సింది తంత్రి, కమిటీలు.</Bd></Rv>
      <Rv p={on('but')} style={{ marginTop: 40 }}><Bd s={50} c={C.cream} style={light}>కానీ ఇకపై ఎవరైనా<br />“ఆ గది ఎప్పుడూ తెరవలేదు” అంటే…</Bd></Rv>
      <Rv p={on('which')}><Hd s={200} c={C.goldHi} style={{ ...light, lineHeight: 1.25 }}>ఏ తలుపు?</Hd></Rv>
    </Box>
  ),

  sources: ({ on, t }) => (
    <Paper x={260} y={150} w={1400} p={clamp(t / 0.5)} pad="50px 64px">
      <div style={{ display: 'flex', gap: 30, alignItems: 'center' }}><Icon k="doc" s={96} c={C.red} /><Rv p={on('link', 0.5, -1.6)}><Bd s={48}>మేము వాడిన ప్రతి ఆధారం లింకు <b>డిస్క్రిప్షన్‌లో</b> ఉంది.</Bd></Rv></div>
      <Rule />
      <Rv p={on('wrong')}><Bd s={48}>ఎక్కడైనా తప్పు కనిపిస్తే కామెంట్‌లో చెప్పండి.</Bd></Rv>
      <Rv p={on('fix')}><Hd s={96} c={C.red}>సరిచేస్తాం.</Hd></Rv>
      <Sub s={27} style={{ marginTop: 26 }}>ఈ వీడియోలోని చిత్రాలన్నీ ఊహాచిత్రాలు. చిత్రాలు, గళం AI సాయంతో రూపొందించినవి.</Sub>
    </Paper>
  ),

  om: ({ t }) => (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <Rv p={clamp(t / 1.0)} dy={0}><Hd s={170} c={C.goldHi} style={{ textShadow: '0 0 60px rgba(255,200,90,0.55), 0 4px 22px rgba(0,0,0,0.9)' }}>ఓం నమో నారాయణాయ</Hd></Rv>
      <Rv p={clamp((t - 3.2) / 0.8)} dy={0} style={{ marginTop: 30 }}><Ui s={40} c={C.cream} style={{ ...light, letterSpacing: 3 }}>ఆరో తలుపు · TheGodmanFiles</Ui></Rv>
    </AbsoluteFill>
  ),
};

// ---------------------------------------------------------------- film
const NOFADE = new Set(['mahazar']);          // scenes that carry on from the one before without a dip
const NOCHROME = new Set(['hook', 'hookDates', 'question', 'ch', 'om']);

const bgOf = (i: number): BGDef => {
  const sc = tl.beats[i].scene;
  if (sc === 'ch') { const n = BG[tl.beats[Math.min(i + 1, tl.beats.length - 1)].scene]; return { id: n.id, a: n.a, dim: 0.74 }; }
  return BG[sc];
};
const Back: React.FC<{ def: BGDef; u: number }> = ({ def, u }) => {
  const b = def.b ?? def.a;
  const g = 'rgba(18,10,5,';
  return (
    <AbsoluteFill>
      {(def.dim ?? 0) < 1 && <Painting id={def.id} fx={lerp(def.a[0], b[0], u)} fy={lerp(def.a[1], b[1], u)} z={lerp(def.a[2], b[2], u)} />}
      {def.dim ? <AbsoluteFill style={{ background: `${g}${def.dim})` }} /> : null}
      {def.scrim === 'R' && <AbsoluteFill style={{ background: `linear-gradient(90deg, ${g}0) 36%, ${g}0.62) 62%, ${g}0.8) 100%)` }} />}
      {def.scrim === 'L' && <AbsoluteFill style={{ background: `linear-gradient(270deg, ${g}0) 40%, ${g}0.6) 68%, ${g}0.78) 100%)` }} />}
      {def.scrim === 'B' && <AbsoluteFill style={{ background: `linear-gradient(180deg, ${g}0.3) 0%, ${g}0) 26%, ${g}0) 48%, ${g}0.86) 100%)` }} />}
    </AbsoluteFill>
  );
};

export const PadmanabhaFilm: React.FC = () => {
  const f = useCurrentFrame(); const T = f / FPS;
  let i = tl.beats.findIndex((b) => T < b.e); if (i < 0) i = tl.beats.length - 1;
  const bt = tl.beats[i]; const t = T - bt.s; const d = bt.e - bt.s;
  const sp: SP = { t, d, T, bt, on: (k, dur = 0.45, delay = 0) => { const c = bt.cues[k]; return c === undefined ? 0 : clamp((T - c - delay) / dur); } };
  const Scene = S[bt.scene];
  const def = bgOf(i); const prev = i > 0 ? bgOf(i - 1) : null;
  const xf = i > 0 ? clamp(t / 0.7) : 1;
  const next = tl.beats[i + 1];
  const fin = NOFADE.has(bt.scene) ? 1 : clamp(t / 0.3);
  const fout = next && !NOFADE.has(next.scene) ? clamp((d - t) / 0.22) : 1;
  const chap = tl.chapters[bt.ch]; const chromeOn = !NOCHROME.has(bt.scene);
  const big = chromeOn && chap ? 1 - clamp((T - chap.s - 3.2) / 0.5) : 0;      // the chapter label is large for its first seconds
  const src = SRC[bt.scene];
  const black = Math.max(1 - clamp(T / 0.8), clamp((T - (tl.total - 1.4)) / 1.2));
  return (
    <AbsoluteFill style={{ background: C.teak, overflow: 'hidden' }}>
      {prev && xf < 1 && <Back def={prev} u={1} />}
      <AbsoluteFill style={{ opacity: xf }}><Back def={def} u={clamp(t / Math.max(d, 0.1))} /></AbsoluteFill>
      <AbsoluteFill style={{ opacity: Math.min(fin, fout) }}><Scene {...sp} /></AbsoluteFill>
      {/* chapter label */}
      {chromeOn && chap && !(chap.beat === i && bt.scene !== 'ch' && t < 0.3) && (
        <div style={{ position: 'absolute', left: 56, top: 36, display: 'flex', alignItems: 'center', gap: 14, background: big > 0 ? `rgba(179,38,30,${0.55 + 0.4 * big})` : 'rgba(24,14,8,0.78)', borderRadius: 40, padding: '6px 26px 2px 8px',
          border: '1.5px solid rgba(231,178,74,0.65)', transform: `scale(${1 + 0.42 * easeOut(big)})`, transformOrigin: '0 0', opacity: clamp((t - (chap.beat === i ? 0.3 : -1)) / 0.4) }}>
          <div style={{ width: 42, height: 42, borderRadius: '50%', background: C.gold, color: C.teak, fontFamily: FONT.ui, fontWeight: 800, fontSize: 26, lineHeight: '46px', textAlign: 'center', marginTop: -4 }}>{chap.n + 1}</div>
          <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 28, color: C.cream, lineHeight: 1.4 }}>{chap.title}</div>
        </div>
      )}
      {bt.scene !== 'ch' && bt.scene !== 'om' && (
        <div style={{ position: 'absolute', right: 56, top: 42, fontFamily: FONT.ui, fontWeight: 500, fontSize: 22, color: 'rgba(255,246,226,0.92)', background: 'rgba(24,14,8,0.6)', borderRadius: 20, padding: '4px 16px 0' }}>చిత్రాలు ఊహాచిత్రాలు</div>
      )}
      {src && (
        <div style={{ position: 'absolute', left: 56, bottom: 26, display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(24,14,8,0.84)', borderRadius: 8, padding: '8px 20px 3px 14px', borderLeft: `5px solid ${C.gold}`, opacity: Math.min(clamp((t - 0.5) / 0.4), fout) }}>
          <Icon k="doc" s={30} c={C.goldHi} />
          <div style={{ fontFamily: FONT.ui, fontWeight: 500, fontSize: 25, color: C.cream, lineHeight: 1.4 }}>{src}</div>
        </div>
      )}
      {/* progress line with a notch at each chapter */}
      <div style={{ position: 'absolute', left: 0, bottom: 0, width: W, height: 7, background: 'rgba(24,14,8,0.7)' }}>
        <div style={{ width: (T / tl.total) * W, height: 7, background: C.gold }} />
        {tl.chapters.slice(1).map((c) => <div key={c.n} style={{ position: 'absolute', left: (c.s / tl.total) * W - 1, top: 0, width: 3, height: 7, background: C.teak }} />)}
      </div>
      {black > 0 && <AbsoluteFill style={{ background: '#000', opacity: black }} />}
      <Audio src={staticFile(tl.audio)} />
    </AbsoluteFill>
  );
};
