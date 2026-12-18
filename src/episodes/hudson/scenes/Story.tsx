import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import { C, F } from '../ui';

const cl = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const fadeInOut = (frame: number, dur: number, fps: number, a = 12, b = 12) =>
  Math.min(interpolate(frame, [0, a], [0, 1], cl), interpolate(frame, [dur * fps - b, dur * fps], [1, 0], cl));

// Chapter title laid over the picture (no black card, no extra silence): number, title, a thin rule.
export const ChapterTitle: React.FC<{ num: string; title: string; dur: number }> = ({ num, title, dur }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const a = fadeInOut(frame, dur, fps, 16, 22);
  const line = interpolate(frame, [6, 40], [0, 340], cl);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.25) 45%, rgba(0,0,0,0) 70%)', opacity: a }} />
      <div style={{ position: 'absolute', left: 130, top: 430, opacity: a }}>
        <div style={{ fontFamily: F.ui, fontSize: 26, letterSpacing: 8, color: C.amber }}>CHAPTER {num}</div>
        <div style={{ width: line, height: 2, background: C.amber, margin: '16px 0 18px', opacity: 0.8 }} />
        <div style={{ fontFamily: F.title, fontWeight: 600, fontSize: 84, color: C.ink, textShadow: '0 4px 30px rgba(0,0,0,0.6)', transform: `translateX(${(1 - a) * -16}px)` }}>{title}</div>
      </div>
    </AbsoluteFill>
  );
};

// NTSB simulator study (§1.16.3): 15 immediate-turn runs, 8 reached a runway; the run with a realistic 35 s delay
// before turning did not.
export const SimCard: React.FC<{ dur: number; stage2: number }> = ({ dur, stage2 }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const ts = frame / fps;
  const a = fadeInOut(frame, dur, fps);
  const b = interpolate(ts - stage2, [0, 0.6], [0, 1], cl);
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, #121a22 0%, #05070a 75%)', opacity: a }}>
      <div style={{ position: 'absolute', left: 200, top: 150, fontFamily: F.ui, fontSize: 26, letterSpacing: 8, color: C.dim }}>NTSB SIMULATOR STUDY · DUAL ENGINE FAILURE AT THE STRIKE POINT</div>
      <div style={{ position: 'absolute', left: 200, top: 280 }}>
        <div style={{ fontFamily: F.body, fontSize: 46, fontWeight: 600, color: C.ink }}>Turn back to an airport immediately</div>
        <div style={{ display: 'flex', gap: 22, marginTop: 30 }}>
          {Array.from({ length: 15 }, (_, i) => {
            const on = interpolate(ts, [0.5 + i * 0.12, 0.8 + i * 0.12], [0, 1], cl), ok = i < 8;
            return <div key={i} style={{ width: 46, height: 46, borderRadius: 23, background: ok ? C.green : 'transparent', border: `3px solid ${ok ? C.green : C.red}`, opacity: on, transform: `scale(${0.6 + 0.4 * on})` }} />;
          })}
        </div>
        <div style={{ fontFamily: F.ui, fontSize: 28, letterSpacing: 3, color: C.green, marginTop: 24, opacity: interpolate(ts, [2.4, 2.9], [0, 1], cl) }}>8 OF 15 RUNS REACHED A RUNWAY</div>
      </div>
      <div style={{ position: 'absolute', left: 200, top: 620, opacity: b }}>
        <div style={{ fontFamily: F.body, fontSize: 46, fontWeight: 600, color: C.ink }}>Turn back after a 35-second delay to recognise the problem</div>
        <div style={{ display: 'flex', gap: 22, marginTop: 30, alignItems: 'center' }}>
          <div style={{ width: 46, height: 46, borderRadius: 23, border: `3px solid ${C.red}` }} />
          <div style={{ fontFamily: F.ui, fontSize: 28, letterSpacing: 3, color: C.red }}>DID NOT REACH A RUNWAY</div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 200, bottom: 110, fontFamily: F.ui, fontSize: 18, letterSpacing: 2, color: C.dim, opacity: 0.7 }}>Source: NTSB/AAR-10/03 §1.16.3 and §2.5</div>
    </AbsoluteFill>
  );
};

// The six reasons, ticking on one by one; the current one is bright, the earlier ones stay, dimmed.
export const REASONS = [
  ['The crew', 'professionalism and crew resource management', 'Finding 19'],
  ['The A.P.U.', 'started early: normal law and the flight envelope protections kept', 'Finding 14'],
  ['The decision', 'the Hudson gave the highest probability of survival', 'Finding 15'],
  ['The airplane', 'equipped for extended overwater flight, though not required', 'Finding 36'],
  ['The cabin crew', 'difficulties at every exit, still an effective and timely evacuation', '§3.1'],
  ['The river', 'the emergency response was timely and efficient', '§3.1'],
] as const;
export const ReasonsCard: React.FC<{ dur: number; at: number[] }> = ({ dur, at }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const ts = frame / fps;
  const a = fadeInOut(frame, dur, fps);
  const cur = at.filter((x) => ts >= x).length - 1;
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 30% 40%, #121a22 0%, #05070a 80%)', opacity: a }}>
      <div style={{ position: 'absolute', left: 170, top: 110, fontFamily: F.ui, fontSize: 26, letterSpacing: 8, color: C.dim }}>WHY EVERYONE SURVIVED · WHAT THE NTSB FOUND</div>
      {REASONS.map(([h, sub, ref], i) => {
        const on = interpolate(ts - at[i], [0, 0.5], [0, 1], cl);
        const bright = i === cur ? 1 : 0.45;
        return (
          <div key={i} style={{ position: 'absolute', left: 170, top: 200 + i * 128, opacity: on * bright, transform: `translateX(${(1 - on) * -24}px)`, display: 'flex', alignItems: 'baseline', gap: 34 }}>
            <div style={{ fontFamily: F.ui, fontSize: 40, color: C.amber, width: 50 }}>{i + 1}</div>
            <div>
              <div style={{ fontFamily: F.body, fontSize: 52, fontWeight: 600, color: C.ink }}>{h}</div>
              <div style={{ fontFamily: F.ui, fontSize: 22, letterSpacing: 2, color: C.dim, marginTop: 4 }}>{sub} · <span style={{ color: C.amber, opacity: 0.8 }}>NTSB {ref}</span></div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// The investigation's follow-ups, listed (narrated in the same order).
export const ChangesCard: React.FC<{ dur: number; first?: number; step?: number }> = ({ dur, first = 0.6, step = 1.9 }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const ts = frame / fps, a = fadeInOut(frame, dur, fps);
  const items = ['Tougher bird-ingestion tests for engines', 'Checklists for a dual-engine failure at low altitude', 'Better training for ditching', 'Better life vests', 'Better passenger safety briefings'];
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, #121a22 0%, #05070a 75%)', opacity: a }}>
      <div style={{ position: 'absolute', left: 200, top: 170, fontFamily: F.ui, fontSize: 26, letterSpacing: 8, color: C.dim }}>WHAT CHANGED AFTERWARDS · NTSB RECOMMENDATIONS</div>
      {items.map((x, i) => {
        const on = interpolate(ts, [first + i * step, first + 0.5 + i * step], [0, 1], cl);
        return <div key={i} style={{ position: 'absolute', left: 200, top: 280 + i * 110, fontFamily: F.body, fontSize: 50, fontWeight: 600, color: C.ink, opacity: on, transform: `translateY(${(1 - on) * 12}px)` }}><span style={{ color: C.amber, fontFamily: F.ui, marginRight: 30 }}>—</span>{x}</div>;
      })}
      <div style={{ position: 'absolute', left: 200, bottom: 110, fontFamily: F.ui, fontSize: 18, letterSpacing: 2, color: C.dim, opacity: 0.7 }}>Source: NTSB/AAR-10/03 §4 (recommendations)</div>
    </AbsoluteFill>
  );
};

// End card: sources and what the pictures are.
export const EndCard: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const a = interpolate(frame, [0, 20], [0, 1], cl), out = interpolate(frame, [dur * fps - 24, dur * fps], [1, 0], cl);
  return (
    <AbsoluteFill style={{ background: '#05070a', alignItems: 'center', justifyContent: 'center', opacity: Math.min(a, out) }}>
      <div style={{ textAlign: 'center', maxWidth: 1400 }}>
        <div style={{ fontFamily: F.title, fontWeight: 300, fontSize: 60, letterSpacing: 12, color: C.ink }}>US AIRWAYS FLIGHT 1549</div>
        <div style={{ fontFamily: F.ui, fontSize: 24, letterSpacing: 6, color: C.dim, marginTop: 16 }}>15 JANUARY 2009 · 155 ON BOARD · 155 SURVIVED</div>
        <div style={{ width: 420, height: 2, background: C.amber, margin: '50px auto' }} />
        <div style={{ fontFamily: F.ui, fontSize: 22, letterSpacing: 2, color: C.ink, lineHeight: 1.8, opacity: 0.85 }}>
          Source: National Transportation Safety Board, Aircraft Accident Report NTSB/AAR-10/03 (2010).<br />
          Cockpit and radio words are quoted verbatim from its transcripts.<br />
          All scenes are reconstructions: computer-generated or AI-generated, not actual footage.<br />
          No real crew member or passenger is depicted. Map data: US Census Bureau.
        </div>
      </div>
    </AbsoluteFill>
  );
};

// Big radio-altimeter / airspeed callout over the instrument view for the last minute.
export const Callouts: React.FC<{ items: { at: number; text: string }[]; dur: number }> = ({ items, dur }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const ts = frame / fps;
  const cur = [...items].reverse().find((x) => ts >= x.at);
  if (!cur) return null;
  const k = interpolate(ts - cur.at, [0, 0.25, 2.0, 2.4], [0, 1, 1, 0.0], cl) * interpolate(frame, [dur * fps - 8, dur * fps], [1, 0], cl);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 210, textAlign: 'center', opacity: k }}>
      <span style={{ fontFamily: F.ui, fontSize: 72, letterSpacing: 6, color: C.amber, background: 'rgba(0,0,0,0.75)', padding: '10px 36px', borderRadius: 8 }}>{cur.text}</span>
    </div>
  );
};

// A short fact line over the picture (temperatures, the flight, a time).
export const FactTag: React.FC<{ lines: string[]; dur: number; kicker?: string }> = ({ lines, dur, kicker }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const a = fadeInOut(frame, dur, fps, 14, 14);
  return (
    <div style={{ position: 'absolute', right: 96, top: 118, textAlign: 'right', opacity: a, background: 'rgba(4,6,9,0.55)', padding: '14px 22px', borderRadius: 8, borderRight: `2px solid ${C.amber}` }}>
      {kicker && <div style={{ fontFamily: F.ui, fontSize: 20, letterSpacing: 5, color: C.amber, marginBottom: 8 }}>{kicker}</div>}
      {lines.map((l, i) => <div key={i} style={{ fontFamily: F.ui, fontSize: 40, letterSpacing: 2, color: C.ink, textShadow: '0 2px 16px rgba(0,0,0,0.7)', lineHeight: 1.35 }}>{l}</div>)}
    </div>
  );
};
