import React from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from 'remotion';
import { F } from '../raktabija/world';
import TL from './timeline.json';

// Śrī Lalitā Sahasranāmam, chanted in full by Vāgdhenu (speed 0.65). 1920×1080.
// Visuals are only the creator's 8 paintings with slow motion; the text lights up as each line is sung.
// Timeline and mix: research/lalita/build.py.

type Name = { iast: string; en: string };
type Line = { id: string; verse: number; half: number; deva: string; s: number; e: number; vs: number; ve: number; names: Name[]; en?: string; first: number; last: number };
type Verse = { n: number; s: number; e: number; deva: string[] };
type Scene = { img: number; s: number; e: number; zin: boolean; fx: number; fy: number };
const tl = TL as unknown as { total: number; len: number; intro: number; chantEnd: number; audio: string; lines: Line[]; verses: Verse[]; scenes: Scene[] };
export const LALITA_LEN = tl.len;

const FPS = 30;
const EN = "'Cormorant Garamond', serif";
const MARC = "'Marcellus', serif";
const GOLD = '#F6D27A', CREAM = '#FBEFD9';
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));
const DIGITS = '०१२३४५६७८९';
const devaNum = (n: number) => String(n).replace(/\d/g, (d) => DIGITS[+d]);
const XF = 1.6; // painting cross-fade (s)

const Paintings: React.FC<{ t: number }> = ({ t }) => (
  <>
    {tl.scenes.map((sc, i) => {
      if (t < sc.s || t > sc.e + XF) return null;
      const o = i === 0 ? 1 : smooth((t - sc.s) / XF);
      const p = smooth((t - sc.s) / (sc.e + XF - sc.s));
      const z = sc.zin ? 1.03 + 0.1 * p : 1.13 - 0.1 * p;
      return (
        <AbsoluteFill key={i} style={{ opacity: o, overflow: 'hidden' }}>
          <Img src={staticFile(`lalita/scene${sc.img}.jpg`)}
            style={{ width: 1920, height: 1080, objectFit: 'cover', transform: `scale(${z})`, transformOrigin: `${sc.fx * 100}% ${sc.fy * 100}%` }} />
        </AbsoluteFill>
      );
    })}
  </>
);

// One Devanāgarī line: dim, with gold filling left to right while it is being sung.
const SungLine: React.FC<{ text: string; p: number; fs: number; active: boolean }> = ({ text, p, fs, active }) => {
  const base: React.CSSProperties = { fontFamily: F.sanskrit, fontSize: fs, lineHeight: 1.25, whiteSpace: 'nowrap', letterSpacing: 0 };
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <div style={{ ...base, color: 'rgba(251,239,217,0.42)', textShadow: '0 2px 10px rgba(0,0,0,0.9)' }}>{text}</div>
      <div style={{ ...base, position: 'absolute', left: 0, top: 0, color: GOLD, clipPath: `inset(-20% ${(1 - p) * 100}% -20% -2%)`,
        textShadow: active ? '0 0 18px rgba(246,190,90,0.55), 0 2px 8px rgba(0,0,0,0.9)' : '0 2px 8px rgba(0,0,0,0.9)' }}>{text}</div>
    </div>
  );
};

const devaSize = (s: string) => Math.max(34, Math.min(58, 1700 / (s.length * 0.62)));

const VerseBlock: React.FC<{ v: Verse; t: number; o: number }> = ({ v, t, o }) => {
  const ls = tl.lines.filter((l) => l.verse === v.n);
  const texts = v.deva.map((d, h) => (h === v.deva.length - 1 ? `${d} ॥${v.n ? ' ' + devaNum(v.n) + ' ॥' : ''}` : `${d} ।`));
  const fs = Math.min(...texts.map(devaSize));
  return (
    <div style={{ opacity: o, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      {v.n === 0 && <div style={{ fontFamily: EN, fontWeight: 700, fontSize: 27, letterSpacing: 6, color: GOLD, opacity: 0.9, marginBottom: 6, textShadow: '0 2px 8px #000' }}>DHYĀNAM  ·  MEDITATION</div>}
      {texts.map((txt, h) => {
        const l = ls[h];
        const p = l ? clamp((t - l.vs) / (l.ve - l.vs)) : 0;
        return <SungLine key={h} text={txt} p={p} fs={fs} active={!!l && t >= l.vs && t <= l.ve + 0.2} />;
      })}
    </div>
  );
};

const Meaning: React.FC<{ l: Line; o: number }> = ({ l, o }) => {
  const plain = !l.names.length;
  const len = plain ? (l.en || '').length : l.names.reduce((a, n) => a + n.iast.length + n.en.length + 6, 0);
  const fs = len > 260 ? 25 : len > 200 ? 27 : 30;
  return (
    <div style={{ opacity: o, maxWidth: 1680, textAlign: 'center', lineHeight: 1.42, textShadow: '0 2px 10px rgba(0,0,0,0.95)' }}>
      {plain ? (
        <span style={{ fontFamily: EN, fontStyle: 'italic', fontWeight: 600, fontSize: fs + 4, color: CREAM }}>{l.en}</span>
      ) : l.names.map((n, i) => (
        <span key={i} style={{ whiteSpace: i === 0 && l.names.length === 1 ? 'normal' : 'normal' }}>
          {i > 0 && <span style={{ color: GOLD, opacity: 0.7, fontFamily: MARC, fontSize: fs }}>{'  ·  '}</span>}
          <span style={{ fontFamily: EN, fontStyle: 'italic', fontWeight: 700, fontSize: fs + 5, color: GOLD }}>{n.iast}</span>
          <span style={{ fontFamily: MARC, fontSize: fs, color: CREAM }}>{' ' + n.en}</span>
        </span>
      ))}
    </div>
  );
};

export const LalitaFilm: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const vs = tl.verses;
  // verse on screen (with a short cross-fade in the breath before the next one)
  const shownVerses = vs.map((v, i) => {
    const next = vs[i + 1];
    const oin = clamp((t - (v.s - 0.55)) / 0.4);
    const oout = next ? 1 - clamp((t - (next.s - 0.55)) / 0.4) : 1 - clamp((t - (tl.chantEnd + 0.6)) / 0.8);
    return { v, o: Math.min(oin, oout) };
  }).filter((x) => x.o > 0.001);
  const ls = tl.lines;
  const shownLines = ls.map((l, i) => {
    const next = ls[i + 1];
    const oin = clamp((t - (l.s - 0.35)) / 0.3);
    const oout = next ? 1 - clamp((t - (next.s - 0.35)) / 0.3) : 1 - clamp((t - (tl.chantEnd + 0.6)) / 0.8);
    return { l, o: Math.min(oin, oout) };
  }).filter((x) => x.o > 0.001);
  const cur = shownLines.length ? shownLines[shownLines.length - 1].l : null;
  const introO = Math.min(smooth((t - 0.8) / 1.4), 1 - smooth((t - (tl.intro - 1.6)) / 1.2));
  const outroO = smooth((t - (tl.chantEnd + 1.6)) / 1.6);
  const counterO = cur && cur.first ? Math.min(...shownLines.map((x) => x.o)) : 0;

  return (
    <AbsoluteFill style={{ background: '#0A0303' }}>
      <Paintings t={t} />
      {/* soft vignette, and a dark floor for the text */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 100%)' }} />
      <AbsoluteFill style={{ background: 'linear-gradient(to bottom, rgba(12,3,3,0) 46%, rgba(12,3,3,0.62) 60%, rgba(10,2,2,0.9) 72%, rgba(8,2,2,0.95) 100%)', opacity: Math.max(1 - introO, 0.0) * (1 - outroO * 0.4) }} />

      {/* title */}
      {introO > 0.001 && (
        <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 110, opacity: introO,
          background: `linear-gradient(to bottom, rgba(10,2,2,0) 45%, rgba(10,2,2,${0.85 * introO}) 85%)` }}>
          <div style={{ fontFamily: F.sanskrit, fontSize: 96, color: GOLD, textShadow: '0 0 30px rgba(246,190,90,0.5), 0 3px 12px #000' }}>श्रीललितासहस्रनामस्तोत्रम्</div>
          <div style={{ fontFamily: EN, fontStyle: 'italic', fontWeight: 600, fontSize: 58, color: CREAM, marginTop: 4, textShadow: '0 3px 12px #000' }}>Śrī Lalitā Sahasranāmam</div>
          <div style={{ fontFamily: MARC, fontSize: 28, letterSpacing: 3, color: CREAM, opacity: 0.85, marginTop: 14, textShadow: '0 2px 10px #000' }}>THE THOUSAND NAMES OF THE DIVINE MOTHER · CHANTED IN FULL</div>
        </AbsoluteFill>
      )}

      {/* the verse and its names */}
      <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 34 }}>
        <div style={{ display: 'grid', justifyItems: 'center', width: 1800 }}>
          <div style={{ display: 'grid', justifyItems: 'center' }}>
            {shownVerses.map(({ v, o }) => <div key={v.n} style={{ gridArea: '1 / 1', alignSelf: 'end' }}><VerseBlock v={v} t={t} o={o} /></div>)}
          </div>
          <div style={{ display: 'grid', justifyItems: 'center', marginTop: 16, minHeight: 124, alignItems: 'start' }}>
            {shownLines.map(({ l, o }) => <div key={l.id} style={{ gridArea: '1 / 1' }}><Meaning l={l} o={o} /></div>)}
          </div>
        </div>
      </AbsoluteFill>

      {/* name counter */}
      {cur && cur.first > 0 && (
        <div style={{ position: 'absolute', right: 48, top: 40, padding: '6px 18px', borderRadius: 22, background: 'rgba(10,2,2,0.55)', border: '1px solid rgba(246,210,122,0.35)', fontFamily: MARC, fontSize: 24, letterSpacing: 2, color: GOLD, opacity: 0.9 * counterO }}>
          {cur.first === cur.last ? `${cur.first}` : `${cur.first}–${cur.last}`}<span style={{ opacity: 0.6 }}> / 1000</span>
        </div>
      )}

      {/* closing */}
      {outroO > 0.001 && (
        <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 120, opacity: outroO * (1 - smooth((t - (tl.total - 2.5)) / 2.2)) }}>
          <div style={{ fontFamily: F.sanskrit, fontSize: 64, color: GOLD, textShadow: '0 0 26px rgba(246,190,90,0.5), 0 3px 12px #000' }}>॥ इति श्रीललितासहस्रनामस्तोत्रं सम्पूर्णम् ॥</div>
          <div style={{ fontFamily: EN, fontStyle: 'italic', fontWeight: 600, fontSize: 46, color: CREAM, marginTop: 10, textShadow: '0 3px 12px #000' }}>śrī mātre namaḥ</div>
        </AbsoluteFill>
      )}
      {/* channel watermark, throughout */}
      <Img src={staticFile('lalita/watermark.png')} style={{ position: 'absolute', left: -10, top: -12, height: 230, opacity: 0.95 }} />
      <AbsoluteFill style={{ background: '#000', opacity: smooth((t - (tl.total - 1.5)) / 1.4) }} />
      <Audio src={staticFile(tl.audio)} />
    </AbsoluteFill>
  );
};
