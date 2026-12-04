import React from 'react';
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadPlayfair } from '@remotion/google-fonts/PlayfairDisplay';
import { loadFont as loadAbril } from '@remotion/google-fonts/AbrilFatface';
import { F } from '../raktabija/world';
import TL from './timeline.json';

// Mahālakṣmī Stotram (Indra's prayer, Brahmavaivarta Purāṇa, Prakṛti Khaṇḍa 39). 1920×1080.
// One painting (the creator's): Lakṣmī on the left, a blank scroll on the right. On the scroll: an English heading, each
// verse in Devanāgarī with easy English letters under every line (the line being chanted fills with red), and the
// meaning beneath. The chant starts at once (no title card). The same painting makes the thumbnail (MahalakshmiThumb).
// Mix and timeline: research/mahalakshmi/build.py.

loadPlayfair('normal', { weights: ['700', '900'], subsets: ['latin'] });
loadAbril('normal', { subsets: ['latin'] });

type Line = { id: string; verse: number; half: number; deva: string; tr: string; en: string; s: number; e: number; vs: number; ve: number };
type Verse = { n: number; s: number; e: number; deva: string[] };
const tl = TL as unknown as { total: number; len: number; chantEnd: number; audio: string; lines: Line[]; verses: Verse[] };
export const MAHALAKSHMI_LEN = tl.len;

const FPS = 30;
const EN = "'Cormorant Garamond', serif";
const HEAD = "'Playfair Display', serif";
const HOOK = "'Abril Fatface', serif";
const INK = '#3B2210', RED = '#9E1A10', SOFT = 'rgba(59,34,16,0.36)';
// the blank scroll's writing area in the 1920×1080 frame (measured on the painting)
const SX = 1062, SW = 718, SY0 = 196;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));
const DIGITS = '०१२३४५६७८९';
const devaNum = (n: number) => String(n).replace(/\d/g, (d) => DIGITS[+d]);

const Painting: React.FC<{ z?: number; ox?: string }> = ({ z = 1, ox = '50% 50%' }) => (
  <Img src={staticFile('mahalakshmi/lakshmi.jpg')} style={{ position: 'absolute', inset: 0, width: 1920, height: 1080, objectFit: 'cover', transform: `scale(${z})`, transformOrigin: ox }} />
);

export const Watermark: React.FC = () => (
  <Img src={staticFile('lalita/watermark.png')} style={{ position: 'absolute', left: -10, top: -12, height: 230, opacity: 0.95 }} />
);

const SungLine: React.FC<{ text: string; p: number; fs: number; active: boolean }> = ({ text, p, fs, active }) => {
  const base: React.CSSProperties = { fontFamily: F.sanskrit, fontSize: fs, lineHeight: 1.22, whiteSpace: 'nowrap' };
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <div style={{ ...base, color: SOFT }}>{text}</div>
      <div style={{ ...base, position: 'absolute', left: 0, top: 0, color: active ? RED : INK, clipPath: `inset(-20% ${(1 - p) * 100}% -20% -2%)`,
        textShadow: active ? '0 0 14px rgba(255,200,120,0.55)' : 'none' }}>{text}</div>
    </div>
  );
};

const fit = (s: string) => Math.max(36, Math.min(56, 690 / (s.length * 0.47)));
const fitTr = (s: string) => Math.max(22, Math.min(30, 700 / (s.length * 0.5)));

export const MahalakshmiFilm: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const z = 1 + 0.025 * smooth(t / tl.total);
  const vs = tl.verses;
  const shown = vs.map((v, i) => {
    const next = vs[i + 1];
    const oin = i === 0 ? 1 : clamp((t - (v.s - 0.5)) / 0.4);
    const oout = next ? 1 - clamp((t - (next.s - 0.5)) / 0.4) : 1 - clamp((t - (tl.chantEnd + 0.4)) / 0.6);
    return { v, o: Math.min(oin, oout) };
  }).filter((x) => x.o > 0.001);
  const lines = tl.lines;
  const curLine = (() => { let c = lines[0]; for (const l of lines) if (t >= l.s - 0.3) c = l; return c; })();
  const enO = Math.min(clamp((t - (curLine.s - 0.3)) / 0.3), t > tl.chantEnd ? 1 - clamp((t - (tl.chantEnd + 0.4)) / 0.6) : 1);
  const endO = smooth((t - (tl.chantEnd + 0.8)) / 1.2);
  return (
    <AbsoluteFill style={{ background: '#120a06' }}>
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: '50% 50%' }}>
        <Painting />
        {/* heading on the scroll, in English */}
        <div style={{ position: 'absolute', left: SX, width: SW, top: SY0 + 2, textAlign: 'center' }}>
          <div style={{ fontFamily: HEAD, fontWeight: 900, fontSize: 44, color: RED, letterSpacing: 1 }}>Sri Mahalakshmi Stotram</div>
          <div style={{ fontFamily: EN, fontStyle: 'italic', fontWeight: 700, fontSize: 25, color: INK, marginTop: 0 }}>The mantra Indra chanted to Lakshmi · Brahmavaivarta Purana</div>
          <div style={{ margin: '10px auto 0', width: 440, height: 2, background: 'linear-gradient(90deg, rgba(158,26,16,0), rgba(158,26,16,0.55), rgba(158,26,16,0))' }} />
        </div>
        {/* the verse: Devanāgarī with English letters under each line */}
        {shown.map(({ v, o }) => {
          const ls = lines.filter((l) => l.verse === v.n);
          const texts = v.deva.map((d, h) => (h === 0 ? `${d} ।` : `${d} ॥ ${devaNum(v.n)} ॥`));
          const fs = Math.min(...texts.map(fit));
          const ft = Math.min(...ls.map((l) => fitTr(l.tr)));
          const phala = v.n === 78;
          return (
            <div key={v.n} style={{ position: 'absolute', left: SX - 10, width: SW + 20, top: 316, opacity: o, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 21, letterSpacing: 3, color: RED, marginBottom: 6, height: 26 }}>
                {phala ? 'THE PROMISE OF THIS MANTRA' : v.n === 52 ? 'INDRA SAID' : `VERSE ${v.n - 51} OF 21`}
              </div>
              {texts.map((txt, h) => {
                const l = ls[h];
                const p = l ? clamp((t - l.vs) / (l.ve - l.vs)) : 0;
                const act = !!l && t >= l.vs - 0.1 && t <= l.ve + 0.25;
                return (
                  <div key={h} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 10 }}>
                    <SungLine text={txt} p={p} fs={fs} active={act} />
                    <div style={{ fontFamily: EN, fontWeight: 700, fontSize: ft, color: act ? RED : INK, opacity: act ? 1 : 0.75, marginTop: -4, whiteSpace: 'nowrap' }}>{l?.tr}</div>
                  </div>
                );
              })}
            </div>
          );
        })}
        {/* the meaning of the line being sung */}
        <div style={{ position: 'absolute', left: SX + 16, width: SW - 32, top: 650, textAlign: 'center', opacity: enO }}>
          <div style={{ width: 120, height: 2, margin: '0 auto 14px', background: 'rgba(158,26,16,0.5)' }} />
          <div style={{ fontFamily: EN, fontStyle: 'italic', fontWeight: 700, fontSize: 38, lineHeight: 1.22, color: INK }}>{curLine.en}</div>
        </div>
        {/* closing on the scroll */}
        {endO > 0.001 && (
          <div style={{ position: 'absolute', left: SX, width: SW, top: 360, opacity: endO, textAlign: 'center' }}>
            <div style={{ fontFamily: F.sanskrit, fontSize: 40, color: RED }}>॥ इति श्रीमहालक्ष्मीस्तोत्रम् ॥</div>
            <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 42, lineHeight: 1.25, color: INK, marginTop: 34 }}>Share this mantra with someone<br />you wish wealth for</div>
            <div style={{ fontFamily: EN, fontStyle: 'italic', fontWeight: 700, fontSize: 27, color: INK, opacity: 0.85, marginTop: 30 }}>Recite it at dawn, noon and dusk<br />Brahmavaivarta Purana, Prakriti Khanda 39.78</div>
          </div>
        )}
      </AbsoluteFill>
      <Watermark />
      <AbsoluteFill style={{ background: '#000', opacity: smooth((t - (tl.total - 1.4)) / 1.3) }} />
      <Audio src={staticFile(tl.audio)} />
    </AbsoluteFill>
  );
};

// Thumbnail: the painting pushed in so Lakṣmī is large, the hook in heavy red / gold / blue type on the scroll.
export const MahalakshmiThumb: React.FC = () => {
  const stroke = (c: string, w: number) => ({ WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill' as const });
  const big: React.CSSProperties = { fontFamily: HOOK, lineHeight: 0.98, textAlign: 'center', textTransform: 'uppercase' };
  return (
    <AbsoluteFill style={{ background: '#120a06', overflow: 'hidden' }}>
      <Painting z={1.12} ox="22% 55%" />
      {/* warm glow behind the text so it pops */}
      <div style={{ position: 'absolute', left: 1010, top: 120, width: 860, height: 860, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,236,190,0.75) 0%, rgba(255,226,170,0.35) 45%, rgba(255,226,170,0) 70%)' }} />
      <div style={{ position: 'absolute', left: 1000, width: 880, top: 70, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ background: '#9E1A10', color: '#FFE9B0', fontFamily: HEAD, fontWeight: 900, fontSize: 40, letterSpacing: 3, padding: '8px 30px', borderRadius: 6, boxShadow: '0 6px 18px rgba(0,0,0,0.45)', border: '3px solid #E8B84A' }}>INDRA'S MANTRA TO LAKSHMI</div>
        <div style={{ height: 22 }} />
        <div style={{ ...big, fontSize: 150, color: '#B3120F', ...stroke('#FFF3D6', 10), textShadow: '0 6px 0 rgba(60,20,0,0.35)' }}>When</div>
        <div style={{ ...big, fontSize: 176, color: '#E0A100', ...stroke('#5A1600', 12), textShadow: '0 0 40px rgba(255,200,60,0.85), 0 6px 0 rgba(60,20,0,0.4)' }}>Money</div>
        <div style={{ ...big, fontSize: 132, color: '#B3120F', ...stroke('#FFF3D6', 10), textShadow: '0 6px 0 rgba(60,20,0,0.35)' }}>Is Coming</div>
        <div style={{ height: 10 }} />
        <div style={{ ...big, fontSize: 104, color: '#14227F', ...stroke('#FFF3D6', 9), textShadow: '0 5px 0 rgba(0,0,40,0.3)' }}>This Mantra</div>
        <div style={{ ...big, fontSize: 104, color: '#14227F', ...stroke('#FFF3D6', 9), textShadow: '0 5px 0 rgba(0,0,40,0.3)' }}>Finds You</div>
      </div>
      <Watermark />
    </AbsoluteFill>
  );
};
