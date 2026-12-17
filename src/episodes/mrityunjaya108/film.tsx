import React from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadPlayfair } from '@remotion/google-fonts/PlayfairDisplay';
import { F } from '../raktabija/world';
import TL from './timeline.json';

// Maha Mrityunjaya Mantra 108 times (Ṛgveda 7.59.12). 1920×1080. One painting (the creator's, trident mark already in it): Shiva in meditation
// at Kailash on the left, a bordered blank scroll on the right. On the scroll: heading, japa counter (1 → 108), the mantra
// in four lines of Devanāgarī with easy English letters (filling with red as it is chanted) and its meaning.
// Mix and timeline: research/mrityunjaya108/build.py.

loadPlayfair('normal', { weights: ['700', '900'], subsets: ['latin'] });

type Rep = { n: number; take: string; s: number; e: number; vs: number; vm: number; ve: number };
const tl = TL as unknown as { total: number; len: number; chantEnd: number; audio: string; reps: Rep[] };
export const MRITYUNJAYA108_LEN = tl.len;

const FPS = 30;
const EN = "'Cormorant Garamond', serif";
const HEAD = "'Playfair Display', serif";
const INK = '#3B2210', RED = '#9E1A10', GOLD = '#B8860B', SOFT = 'rgba(59,34,16,0.34)';
const SX = 1075, SW = 600; // writing area inside the scroll's painted border (1920×1080 frame)
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));
// Four pādas. Syllable weights (Om counted with the first): 8 · 8 | 9 · 8. The chant pauses between the halves (vm).
const LINES = [
  { d: 'ॐ त्र्यम्बकं यजामहे', t: 'Om tryambakam yajamahe', w: 8 },
  { d: 'सुगन्धिं पुष्टिवर्धनम् ।', t: 'sugandhim pushtivardhanam', w: 8 },
  { d: 'उर्वारुकमिव बन्धनान्', t: 'urvarukamiva bandhanan', w: 9 },
  { d: 'मृत्योर्मुक्षीय माऽमृतात् ॥', t: 'mrityor mukshiya mamritat', w: 8 },
];

const Fill: React.FC<{ text: string; p: number; fs: number; font: string; weight?: number }> = ({ text, p, fs, font, weight = 400 }) => {
  const base: React.CSSProperties = { fontFamily: font, fontWeight: weight, fontSize: fs, lineHeight: 1.22, whiteSpace: 'nowrap' };
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <div style={{ ...base, color: SOFT }}>{text}</div>
      <div style={{ ...base, position: 'absolute', left: 0, top: 0, color: RED, clipPath: `inset(-20% ${(1 - p) * 100}% -20% -2%)` }}>{text}</div>
    </div>
  );
};

// progress of each line: first half (lines 0–1) runs vs → vm, second half (lines 2–3) runs vm → ve, split by syllables
const lineProgress = (t: number, r: Rep) => {
  const half = (a: number, b: number, w1: number, w2: number) => {
    const p = clamp((t - a) / (b - a)), s = w1 / (w1 + w2);
    return [clamp(p / s), clamp((p - s) / (1 - s))];
  };
  return [...half(r.vs, r.vm - 0.15, LINES[0].w, LINES[1].w), ...half(r.vm + 0.15, r.ve, LINES[2].w, LINES[3].w)];
};

export const Mrityunjaya108Film: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const z = 1 + 0.02 * smooth(t / tl.total);
  const reps = tl.reps;
  let cur = reps[0];
  for (const r of reps) if (t >= r.s - 0.2) cur = r;
  const ps = lineProgress(t, cur);
  const done = t > tl.chantEnd + 0.5;
  const mainO = 1 - smooth((t - (tl.chantEnd + 0.4)) / 0.8);
  const endO = smooth((t - (tl.chantEnd + 0.9)) / 1.2);
  const pop = 1 + 0.08 * (1 - smooth((t - (cur.s - 0.2)) / 0.35));
  const glow = 0.35 + 0.25 * Math.sin(t * 0.9);
  return (
    <AbsoluteFill style={{ background: '#120a06' }}>
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: '30% 50%' }}>
        <Img src={staticFile('mrityunjaya108/shiva.jpg')} style={{ position: 'absolute', inset: 0, width: 1920, height: 1080 }} />
        {/* soft breathing light behind Shiva's head */}
        <div style={{ position: 'absolute', left: 245, top: 45, width: 420, height: 420, borderRadius: '50%', opacity: glow,
          background: 'radial-gradient(circle, rgba(255,214,140,0.55) 0%, rgba(255,190,110,0.18) 45%, rgba(255,190,110,0) 70%)', mixBlendMode: 'screen' }} />
        <div style={{ position: 'absolute', left: SX, width: SW, top: 176, textAlign: 'center' }}>
          <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 42, lineHeight: 1.1, color: RED, whiteSpace: 'nowrap' }}>Maha Mrityunjaya Mantra</div>
          <div style={{ fontFamily: EN, fontStyle: 'italic', fontWeight: 700, fontSize: 24, color: INK, marginTop: 4 }}>The great death-conquering mantra · Ṛgveda 7.59.12</div>
        </div>
        {/* japa counter */}
        <div style={{ position: 'absolute', left: SX, width: SW, top: 268, textAlign: 'center', opacity: mainO }}>
          <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 19, letterSpacing: 5, color: INK, opacity: 0.8 }}>JAPA COUNT</div>
          <div style={{ display: 'inline-flex', alignItems: 'baseline', gap: 10, transform: `scale(${pop})` }}>
            <span style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 112, lineHeight: 1, color: GOLD, textShadow: '0 2px 0 #5A3A00, 0 0 24px rgba(255,200,80,0.45)' }}>{cur.n}</span>
            <span style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 36, color: INK }}>/ 108</span>
          </div>
        </div>
        {/* the mantra, four pādas */}
        <div style={{ position: 'absolute', left: SX - 6, width: SW + 12, top: 418, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: mainO }}>
          {LINES.map((l, i) => (
            <React.Fragment key={i}>
              <Fill text={l.d} p={ps[i]} fs={37} font={F.sanskrit} />
              <Fill text={l.t} p={ps[i]} fs={23} font={EN} weight={700} />
              {i === 1 && <div style={{ height: 10 }} />}
            </React.Fragment>
          ))}
        </div>
        {/* meaning */}
        <div style={{ position: 'absolute', left: SX + 8, width: SW - 16, top: 748, textAlign: 'center', opacity: mainO }}>
          <div style={{ width: 110, height: 2, margin: '0 auto 9px', background: 'rgba(158,26,16,0.5)' }} />
          <div style={{ fontFamily: EN, fontStyle: 'italic', fontWeight: 700, fontSize: 25, lineHeight: 1.18, color: INK }}>
            We worship the three-eyed One, fragrant, who nourishes all. As the ripe cucumber is freed from its vine, may he free us from death, and not from immortality.
          </div>
        </div>
        {done && (
          <div style={{ position: 'absolute', left: SX, width: SW, top: 370, opacity: endO, textAlign: 'center' }}>
            <div style={{ fontFamily: F.sanskrit, fontSize: 42, color: RED }}>॥ ॐ नमः शिवाय ॥</div>
            <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 56, color: GOLD, marginTop: 14, textShadow: '0 2px 0 #5A3A00' }}>108 complete</div>
            <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 32, lineHeight: 1.25, color: INK, marginTop: 24 }}>Share this mantra<br />with someone you pray for</div>
            <div style={{ fontFamily: EN, fontStyle: 'italic', fontWeight: 700, fontSize: 24, color: INK, opacity: 0.85, marginTop: 24 }}>Chant it on Mondays and on Maha Shivaratri</div>
          </div>
        )}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: '#000', opacity: smooth((t - (tl.total - 1.4)) / 1.3) }} />
      <Audio src={staticFile(tl.audio)} />
    </AbsoluteFill>
  );
};

// Thumbnail (1920×1080, scaled to 1280×720 on export): Shiva on the left, the title in large type on a dark panel right.
export const Mrityunjaya108Thumb: React.FC = () => (
  <AbsoluteFill style={{ background: '#120a06' }}>
    <Img src={staticFile('mrityunjaya108/shiva.jpg')} style={{ position: 'absolute', left: -60, top: -40, width: 2112, height: 1188 }} />
    <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(18,6,4,0) 38%, rgba(40,8,6,0.88) 54%, rgba(30,6,4,0.97) 100%)' }} />
    <div style={{ position: 'absolute', left: 990, width: 900, top: 120, textAlign: 'center' }}>
      <div style={{ fontFamily: F.sanskrit, fontSize: 62, color: '#FFD27A', textShadow: '0 3px 12px rgba(0,0,0,0.8)' }}>ॐ त्र्यम्बकं यजामहे</div>
      <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 150, lineHeight: 0.95, color: '#FFF4E0', marginTop: 30, letterSpacing: 2,
        textShadow: '0 6px 0 #5A1408, 0 0 40px rgba(255,170,80,0.45)' }}>MAHA</div>
      <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 112, lineHeight: 1.05, color: '#FFC94A', letterSpacing: 1,
        textShadow: '0 6px 0 #5A1408, 0 0 40px rgba(255,170,80,0.45)' }}>MRITYUNJAYA</div>
      <div style={{ display: 'inline-block', marginTop: 46, padding: '14px 48px', borderRadius: 18, background: '#B3160C',
        boxShadow: '0 8px 0 #5A0A04, 0 0 40px rgba(255,80,40,0.45)' }}>
        <span style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 104, color: '#FFFFFF', letterSpacing: 3 }}>108 TIMES</span>
      </div>
      <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 52, color: '#FFE7C2', marginTop: 40, letterSpacing: 6 }}>WITH MEANING</div>
    </div>
  </AbsoluteFill>
);
