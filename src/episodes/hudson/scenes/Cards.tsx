import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, random, Img, OffthreadVideo, staticFile } from 'remotion';
import { C, F } from '../ui';

const clampI = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Slow drifting light streaks on dark water: a quiet, code-made background for type.
const RiverLight: React.FC<{ seed?: number; tone?: string }> = ({ seed = 1, tone = '#9fc4e0' }) => {
  const frame = useCurrentFrame(), { width: W, height: H } = useVideoConfig();
  return (
    <svg width={W} height={H} style={{ position: 'absolute' }}>
      <defs><filter id="rlb"><feGaussianBlur stdDeviation="2.2" /></filter></defs>
      {Array.from({ length: 70 }, (_, i) => {
        const y = H * 0.45 + Math.pow(random(`ry${seed}${i}`), 1.6) * H * 0.55;
        const depth = (y - H * 0.45) / (H * 0.55);
        const len = 30 + depth * 260 * random(`rl${seed}${i}`);
        const x = ((random(`rx${seed}${i}`) * W * 1.4 + frame * (0.3 + depth * 1.4)) % (W * 1.4)) - W * 0.2;
        const a = 0.08 + 0.25 * depth * (0.5 + 0.5 * Math.sin(frame / 17 + i));
        return <rect key={i} x={x} y={y} width={len} height={1 + depth * 3} rx={2} fill={tone} opacity={a} filter="url(#rlb)" />;
      })}
    </svg>
  );
};

export const TitleCard: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const a = interpolate(frame, [8, 40], [0, 1], clampI);
  const b = interpolate(frame, [30, 60], [0, 1], clampI);
  const out = interpolate(frame, [dur * fps - 18, dur * fps], [1, 0], clampI);
  const line = interpolate(frame, [20, 70], [0, 620], clampI);
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, #05070a 0%, #0a121a 55%, #0d1822 100%)', opacity: out }}>
      <RiverLight />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
        <div style={{ fontFamily: F.title, fontWeight: 300, fontSize: 100, letterSpacing: 20, whiteSpace: 'nowrap', color: C.ink, opacity: a, transform: `translateY(${(1 - a) * 14}px)`, marginRight: -20 }}>
          MIRACLE ON THE HUDSON
        </div>
        <div style={{ width: line, height: 2, background: C.amber, margin: '30px 0 28px' }} />
        <div style={{ fontFamily: F.ui, fontSize: 30, letterSpacing: 8, color: C.dim, opacity: b }}>
          US AIRWAYS FLIGHT 1549 · 15 JANUARY 2009
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const ChapterCard: React.FC<{ num: string; title: string; dur: number }> = ({ num, title, dur }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const a = interpolate(frame, [4, 26], [0, 1], clampI);
  const out = interpolate(frame, [dur * fps - 14, dur * fps], [1, 0], clampI);
  return (
    <AbsoluteFill style={{ background: '#07090c', opacity: out }}>
      <RiverLight seed={Number(num) + 3} tone="#d9b27a" />
      <div style={{ position: 'absolute', left: 160, top: 420, opacity: a }}>
        <div style={{ fontFamily: F.ui, fontSize: 28, letterSpacing: 8, color: C.amber }}>CHAPTER {num}</div>
        <div style={{ fontFamily: F.title, fontWeight: 600, fontSize: 92, color: C.ink, marginTop: 14, transform: `translateX(${(1 - a) * -20}px)` }}>{title}</div>
      </div>
    </AbsoluteFill>
  );
};

// Black card with one verbatim CVR line, typed in.
export const CvrCard: React.FC<{ time: string; who: string; text: string; dur: number; note?: string }> = ({ time, who, text, dur, note }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  // long radio calls type faster and set smaller, so the whole line is up with time to read it
  const typeEnd = Math.min(10 + text.length * 2.2, dur * fps * 0.55);
  const n = Math.floor(interpolate(frame, [10, typeEnd], [0, text.length], clampI));
  const size = text.length > 90 ? 58 : text.length > 40 ? 74 : 104;
  const out = interpolate(frame, [dur * fps - 8, dur * fps], [1, 0], clampI);
  const caret = Math.floor(frame / 15) % 2 === 0 && n < text.length + 1;
  return (
    <AbsoluteFill style={{ background: '#000', alignItems: 'center', justifyContent: 'center', opacity: out }}>
      <div style={{ textAlign: 'left', minWidth: 760, maxWidth: 1560 }}>
        <div style={{ fontFamily: F.ui, fontSize: 26, letterSpacing: 6, color: C.amber }}>{time} · {who}</div>
        <div style={{ fontFamily: F.body, fontWeight: 600, fontSize: size, lineHeight: 1.18, color: C.ink, marginTop: 18 }}>
          “{text.slice(0, n)}{n >= text.length ? '”' : ''}<span style={{ opacity: caret ? 1 : 0, color: C.amber }}>▍</span>
        </div>
        <div style={{ fontFamily: F.ui, fontSize: 18, letterSpacing: 3, color: C.dim, marginTop: 26 }}>{note ?? 'COCKPIT VOICE RECORDER · NTSB TRANSCRIPT, VERBATIM'}</div>
      </div>
    </AbsoluteFill>
  );
};

// "≈ 3:32": strike to touchdown on the NTSB clock, counted down.
export const Countdown: React.FC<{ seconds: number; dur: number }> = ({ seconds, dur }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const a = interpolate(frame, [0, 14], [0, 1], clampI);
  const out = interpolate(frame, [dur * fps - 10, dur * fps], [1, 0], clampI);
  const left = Math.max(0, seconds - interpolate(frame, [20, dur * fps], [0, 3.2], clampI));
  const s = Math.ceil(left);
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 55%, #121a22 0%, #05070a 70%)', alignItems: 'center', justifyContent: 'center', opacity: Math.min(a, out) }}>
      <div style={{ fontFamily: F.ui, fontSize: 26, letterSpacing: 8, color: C.dim }}>BIRD STRIKE → WATER</div>
      <div style={{ fontFamily: F.ui, fontSize: 300, color: C.ink, lineHeight: 1.05, letterSpacing: 6 }}>
        {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}
      </div>
      <div style={{ fontFamily: F.ui, fontSize: 20, letterSpacing: 3, color: C.dim, opacity: 0.8 }}>15:27:11 → 15:30:43 · NTSB FLIGHT-RECORDER CLOCK</div>
    </AbsoluteFill>
  );
};

// 150 passengers + 2 pilots + 3 flight attendants = 155. Dots fill in; one passenger dot marks the lap-held infant.
export const PeopleCard: React.FC<{ dur: number; stage?: number[] }> = ({ dur, stage = [0, 5.4, 7.6] }) => {
  const frame = useCurrentFrame(), { fps, width: W } = useVideoConfig();
  const ts = frame / fps;
  const out = interpolate(frame, [dur * fps - 12, dur * fps], [1, 0], clampI);
  const cols = 25, gap = 34, r = 11;
  const gx = W / 2 - ((cols - 1) * gap) / 2, gy = 330;
  const dots: React.ReactNode[] = [];
  for (let i = 0; i < 150; i++) {
    const c = i % cols, row = Math.floor(i / cols);
    const appear = interpolate(ts - stage[0], [0.1 + i * 0.012, 0.35 + i * 0.012], [0, 1], clampI);
    const baby = i === 61;
    dots.push(<circle key={i} cx={gx + c * gap} cy={gy + row * gap} r={(baby ? r * 0.62 : r) * appear} fill={baby ? C.amber : '#cdd6df'} opacity={0.9} />);
  }
  const crewA = interpolate(ts - stage[1], [0, 0.4], [0, 1], clampI);
  const faA = interpolate(ts - stage[2], [0, 0.4], [0, 1], clampI);
  const total = Math.round(150 * interpolate(ts - stage[0], [0, 2], [0, 1], clampI)) + (crewA > 0.5 ? 2 : 0) + (faA > 0.5 ? 3 : 0);
  const babyA = interpolate(ts - stage[0], [2.6, 3.2], [0, 1], clampI);
  return (
    <AbsoluteFill style={{ background: '#080b0f', opacity: out }}>
      <div style={{ position: 'absolute', top: 120, width: '100%', textAlign: 'center', fontFamily: F.ui, fontSize: 28, letterSpacing: 8, color: C.dim }}>ON BOARD FLIGHT 1549</div>
      <div style={{ position: 'absolute', top: 160, width: '100%', textAlign: 'center', fontFamily: F.ui, fontSize: 110, color: C.ink }}>{total}</div>
      <svg width={W} height={1080} style={{ position: 'absolute' }}>
        {dots}
        {babyA > 0 && (() => { const c = 61 % cols, row = Math.floor(61 / cols); const x = gx + c * gap, y = gy + row * gap; return (
          <g opacity={babyA}><circle cx={x} cy={y} r={19} fill="none" stroke={C.amber} strokeWidth={2} />
            <circle cx={gx + (cols - 1) * gap - 252} cy={gy - 42} r={7} fill={C.amber} />
            <text x={gx + (cols - 1) * gap} y={gy - 34} textAnchor="end" fill={C.amber} fontFamily={F.ui} fontSize={22} letterSpacing={3}>LAP-HELD INFANT</text></g>); })()}
        {/* crew row */}
        {[0, 1].map((i) => <circle key={'p' + i} cx={W / 2 - 200 + i * 40} cy={640} r={r * crewA} fill={C.cyan} />)}
        {[0, 1, 2].map((i) => <circle key={'f' + i} cx={W / 2 + 120 + i * 40} cy={640} r={r * faA} fill={C.green} />)}
        <text x={gx} y={gy - 34} fill={C.dim} fontFamily={F.ui} fontSize={22} letterSpacing={3}>150 PASSENGERS</text>
        <text x={W / 2 - 220} y={690} fill={C.cyan} fontFamily={F.ui} fontSize={22} letterSpacing={3} opacity={crewA}>2 PILOTS</text>
        <text x={W / 2 + 100} y={690} fill={C.green} fontFamily={F.ui} fontSize={22} letterSpacing={3} opacity={faA}>3 FLIGHT ATTENDANTS</text>
      </svg>
      <div style={{ position: 'absolute', bottom: 120, width: '100%', textAlign: 'center', fontFamily: F.ui, fontSize: 16, letterSpacing: 2, color: C.dim, opacity: 0.6 }}>Source: NTSB/AAR-10/03 §1.2</div>
    </AbsoluteFill>
  );
};

// Ken-Burns still (AI-generated reconstruction art; generic people, no likenesses).
export const Still: React.FC<{ src: string; dur: number; from?: [number, number, number]; to?: [number, number, number]; grade?: string }> = ({ src, dur, from = [1.06, 0, 0], to = [1.16, -20, -8], grade }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const u = Math.min(1, frame / (dur * fps));
  const e = u * u * (3 - 2 * u);
  const s = from[0] + (to[0] - from[0]) * e, x = from[1] + (to[1] - from[1]) * e, y = from[2] + (to[2] - from[2]) * e;
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `translate(${x}px, ${y}px) scale(${s})`, filter: grade }} />
    </AbsoluteFill>
  );
};

// AI video clip (muted), optionally mirrored and cropped by zoom.
export const Clip: React.FC<{ src: string; startFrom?: number; zoom?: number; mirror?: boolean; grade?: string; origin?: string; rate?: number }> = ({ src, startFrom = 0, zoom = 1.06, mirror, grade, origin = '50% 50%', rate = 1 }) => (
  <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
    <OffthreadVideo src={staticFile(src)} muted startFrom={startFrom} playbackRate={rate}
      style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${mirror ? -zoom : zoom}, ${zoom})`, transformOrigin: origin, filter: grade }} />
  </AbsoluteFill>
);
