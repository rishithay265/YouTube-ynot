import React from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadPlayfair } from '@remotion/google-fonts/PlayfairDisplay';
import { F } from '../raktabija/world';
import TL from './timeline.json';

// Kubera Mantra 108 times (Mantramahodadhi 16.105–107). 1920×1080. One painting (the creator's, watermark already in it):
// Kubera on the left, a bordered blank scroll on the right. On the scroll: the heading, a large japa counter (1 → 108),
// the mantra in Devanāgarī with easy English letters (filling with red as it is chanted) and its meaning.
// Mix and timeline: research/kubera108/build.py.

loadPlayfair('normal', { weights: ['700', '900'], subsets: ['latin'] });

type Rep = { n: number; take: number; s: number; e: number; vs: number; ve: number };
const tl = TL as unknown as { total: number; len: number; chantEnd: number; audio: string; reps: Rep[] };
export const KUBERA108_LEN = tl.len;

const FPS = 30;
const EN = "'Cormorant Garamond', serif";
const HEAD = "'Playfair Display', serif";
const INK = '#3B2210', RED = '#9E1A10', GOLD = '#B8860B', SOFT = 'rgba(59,34,16,0.36)';
const SX = 1100, SW = 655; // writing area inside the scroll's painted border (1920×1080 frame)
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));
const L1 = 'ॐ यक्षाय कुबेराय वैश्रवणाय धनधान्याधिपतये';
const L2 = 'धनधान्यसमृद्धिं मे देहि दापय स्वाहा ॥';
const T1 = 'Om yakshaya kuberaya vaishravanaya dhanadhanyadhipataye';
const T2 = 'Dhanadhanyasamriddhim me dehi dapaya svaha';
const SPLIT = 0.56; // share of the chanted line taken by the first half (by syllables: 19 of 35, with the pause)

const Fill: React.FC<{ text: string; p: number; fs: number; font: string; weight?: number }> = ({ text, p, fs, font, weight = 400 }) => {
  const base: React.CSSProperties = { fontFamily: font, fontWeight: weight, fontSize: fs, lineHeight: 1.25, whiteSpace: 'nowrap' };
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <div style={{ ...base, color: SOFT }}>{text}</div>
      <div style={{ ...base, position: 'absolute', left: 0, top: 0, color: RED, clipPath: `inset(-20% ${(1 - p) * 100}% -20% -2%)` }}>{text}</div>
    </div>
  );
};

export const Kubera108Film: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const z = 1 + 0.02 * smooth(t / tl.total);
  const reps = tl.reps;
  let cur = reps[0];
  for (const r of reps) if (t >= r.s - 0.2) cur = r;
  const p = clamp((t - cur.vs) / (cur.ve - cur.vs));
  const p1 = clamp(p / SPLIT), p2 = clamp((p - SPLIT) / (1 - SPLIT));
  const done = t > tl.chantEnd + 0.5;
  const mainO = 1 - smooth((t - (tl.chantEnd + 0.4)) / 0.8);
  const endO = smooth((t - (tl.chantEnd + 0.9)) / 1.2);
  const pop = 1 + 0.08 * (1 - smooth((t - (cur.s - 0.2)) / 0.35));
  return (
    <AbsoluteFill style={{ background: '#120a06' }}>
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: '50% 50%' }}>
        <Img src={staticFile('kubera108/kubera.jpg')} style={{ position: 'absolute', inset: 0, width: 1920, height: 1080 }} />
        <div style={{ position: 'absolute', left: SX, width: SW, top: 246, textAlign: 'center' }}>
          <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 46, color: RED }}>Kubera Mantra</div>
          <div style={{ fontFamily: EN, fontStyle: 'italic', fontWeight: 700, fontSize: 24, color: INK }}>The mantra of the god of wealth · Mantramahodadhi</div>
        </div>
        {/* japa counter */}
        <div style={{ position: 'absolute', left: SX, width: SW, top: 336, textAlign: 'center', opacity: mainO }}>
          <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 20, letterSpacing: 5, color: INK, opacity: 0.8 }}>JAPA COUNT</div>
          <div style={{ display: 'inline-flex', alignItems: 'baseline', gap: 12, transform: `scale(${pop})` }}>
            <span style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 118, lineHeight: 1, color: GOLD, textShadow: '0 2px 0 #5A3A00, 0 0 24px rgba(255,200,80,0.45)' }}>{cur.n}</span>
            <span style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 40, color: INK }}>/ 108</span>
          </div>
        </div>
        {/* the mantra */}
        <div style={{ position: 'absolute', left: SX - 10, width: SW + 20, top: 528, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: mainO }}>
          <Fill text={L1} p={p1} fs={35} font={F.sanskrit} />
          <Fill text={T1} p={p1} fs={23} font={EN} weight={700} />
          <div style={{ height: 8 }} />
          <Fill text={L2} p={p2} fs={35} font={F.sanskrit} />
          <Fill text={T2} p={p2} fs={23} font={EN} weight={700} />
        </div>
        {/* meaning */}
        <div style={{ position: 'absolute', left: SX + 10, width: SW - 20, top: 712, textAlign: 'center', opacity: mainO }}>
          <div style={{ width: 120, height: 2, margin: '0 auto 10px', background: 'rgba(158,26,16,0.5)' }} />
          <div style={{ fontFamily: EN, fontStyle: 'italic', fontWeight: 700, fontSize: 26, lineHeight: 1.2, color: INK }}>
            Om. To Kubera, the Yaksha, son of Viśravas, lord of wealth and grain: grant me abundance of wealth and grain, give it and cause it to be given. Svāhā.
          </div>
        </div>
        {done && (
          <div style={{ position: 'absolute', left: SX, width: SW, top: 380, opacity: endO, textAlign: 'center' }}>
            <div style={{ fontFamily: F.sanskrit, fontSize: 44, color: RED }}>॥ ॐ श्रीकुबेराय नमः ॥</div>
            <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 60, color: GOLD, marginTop: 14, textShadow: '0 2px 0 #5A3A00' }}>108 complete</div>
            <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 40, lineHeight: 1.25, color: INK, marginTop: 24 }}>Share this mantra with someone<br />you wish wealth for</div>
            <div style={{ fontFamily: EN, fontStyle: 'italic', fontWeight: 700, fontSize: 26, color: INK, opacity: 0.85, marginTop: 24 }}>Chant it on Fridays and on Dhanteras</div>
          </div>
        )}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: '#000', opacity: smooth((t - (tl.total - 1.4)) / 1.3) }} />
      <Audio src={staticFile(tl.audio)} />
    </AbsoluteFill>
  );
};
