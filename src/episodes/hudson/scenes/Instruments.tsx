import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import { flight, T, clockLabel } from '../data';
import { attitudeAt } from '../three/attitude';
import { C, F } from '../ui';

// Instrument view: a simplified, generic glass-cockpit display driven by the reconstructed profile (data.ts).
// Left: primary flight display (speed tape, attitude, altitude tape, vertical speed).
// Centre: engine display (N1 % for both engines). Right: the CVR transcript, verbatim, typed in on its own clock.
// It is a teaching display, not a replica of the A320's screens.

export type CvrLine = { t: number; who: string; text: string; at?: number }; // t = incident clock (s after 15:24:00); at = local s to type it (else when the display clock reaches t)
export type InstrumentsProps = { clock0: number; rate?: number; lines?: CvrLine[]; dur: number; focus?: 'all' | 'engines' };

const box: React.CSSProperties = { position: 'absolute', background: '#05080c', border: '2px solid #1c2630', borderRadius: 14, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.5), inset 0 0 40px rgba(0,0,0,0.6)' };
const mono = (size: number, color = C.ink): React.CSSProperties => ({ fontFamily: F.ui, fontSize: size, color, fill: color, letterSpacing: 1 });

const Tape: React.FC<{ value: number; step: number; label: number; pxPer: number; w: number; h: number; side: 'l' | 'r'; fmt?: (v: number) => string }> = ({ value, step, label, pxPer, w, h, side, fmt = (v) => String(v) }) => {
  const ticks: React.ReactNode[] = [];
  const lo = Math.floor((value - h / 2 / pxPer) / step) * step, hi = value + h / 2 / pxPer;
  for (let v = lo; v <= hi; v += step) {
    if (v < 0) continue;
    const y = h / 2 - (v - value) * pxPer;
    const major = Math.round(v) % label === 0;
    ticks.push(<line key={'t' + v} x1={side === 'l' ? w - (major ? 22 : 12) : 0} x2={side === 'l' ? w : major ? 22 : 12} y1={y} y2={y} stroke="#cfd6dd" strokeWidth={2} />);
    if (major) ticks.push(<text key={'l' + v} x={side === 'l' ? w - 30 : 30} y={y + 9} textAnchor={side === 'l' ? 'end' : 'start'} style={mono(26, '#cfd6dd')}>{fmt(v)}</text>);
  }
  return (
    <svg width={w} height={h} style={{ position: 'absolute', background: '#3a4652' }}>
      {ticks}
      <rect x={side === 'l' ? 4 : 10} y={h / 2 - 24} width={w - 14} height={48} fill="#000" stroke={C.amber} strokeWidth={2} />
      <text x={side === 'l' ? w - 18 : w / 2 + 2} y={h / 2 + 11} textAnchor={side === 'l' ? 'end' : 'middle'} style={mono(32, C.green)}>{fmt(Math.round(value))}</text>
    </svg>
  );
};

const Dial: React.FC<{ v: number; label: string; x: number; y: number; r: number; warn: boolean }> = ({ v, label, x, y, r, warn }) => {
  const a0 = -210, a1 = 30; // degrees, arc from 0% to 110%
  const ang = (p: number) => ((a0 + (a1 - a0) * (p / 110)) * Math.PI) / 180;
  const arc = (p0: number, p1: number) => {
    const s = ang(p0), e = ang(p1);
    return `M${x + r * Math.cos(s)},${y + r * Math.sin(s)} A${r},${r} 0 ${p1 - p0 > 55 ? 1 : 0} 1 ${x + r * Math.cos(e)},${y + r * Math.sin(e)}`;
  };
  const n = ang(v);
  return (
    <g>
      <path d={arc(0, 110)} stroke="#c9d1d8" strokeWidth={4} fill="none" />
      <path d={arc(100, 110)} stroke={C.red} strokeWidth={7} fill="none" />
      {[0, 20, 40, 60, 80, 100].map((p) => { const a = ang(p); return <line key={p} x1={x + (r - 14) * Math.cos(a)} y1={y + (r - 14) * Math.sin(a)} x2={x + r * Math.cos(a)} y2={y + r * Math.sin(a)} stroke="#c9d1d8" strokeWidth={3} />; })}
      <path d={`M${x},${y} L${x + (r - 6) * Math.cos(n)},${y + (r - 6) * Math.sin(n)}`} stroke={warn ? C.amber : C.green} strokeWidth={6} strokeLinecap="round" />
      <circle cx={x} cy={y} r={8} fill="#c9d1d8" />
      <rect x={x - 4} y={y + 18} width={124} height={54} fill="#000" stroke="#56626e" strokeWidth={2} />
      <text x={x + 110} y={y + 58} textAnchor="end" style={mono(38, warn ? C.amber : C.green)}>{v.toFixed(1)}</text>
      <text x={x} y={y + r + 46} textAnchor="middle" style={mono(18, C.dim)}>{label}</text>
    </g>
  );
};

export const Instruments: React.FC<InstrumentsProps> = ({ clock0, rate = 1, lines = [], dur, focus = 'all' }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const t = clock0 + (frame / fps) * rate;
  const { f, pitch, bank } = attitudeAt(t);
  const inA = interpolate(frame, [0, 12], [0, 1], { extrapolateRight: 'clamp' });
  const outA = interpolate(frame, [dur * fps - 10, dur * fps], [1, 0], { extrapolateLeft: 'clamp' });
  // small instrument jitter after the strike (vibration was reported; keep it subtle)
  const jit = t > T.strike && t < T.strike + 4 ? Math.sin(frame * 2.3) * 2 * (1 - (t - T.strike) / 4) : 0;

  // ---- PFD ----
  const PW = 760, PH = 640;
  const ahW = 430, ahH = 460, cx = ahW / 2, cy = ahH / 2, ppd = 9; // px per degree pitch
  const horizonY = cy + pitch * ppd;
  const pitchMarks = [-20, -10, -5, 5, 10, 15, 20].map((p) => {
    const y = horizonY - p * ppd, wl = Math.abs(p) % 10 === 0 ? 90 : 46;
    return <g key={p}><line x1={cx - wl / 2} x2={cx + wl / 2} y1={y} y2={y} stroke="#fff" strokeWidth={2.5} />{Math.abs(p) % 10 === 0 && <text x={cx + wl / 2 + 10} y={y + 8} style={mono(20, '#fff')}>{Math.abs(p)}</text>}</g>;
  });
  const vs = Math.max(-2000, Math.min(2000, f.vs));

  // ---- transcript ----
  const ls = frame / fps;
  const since = (l: CvrLine) => (l.at !== undefined ? ls - l.at : (t - l.t) / rate);
  const shown = lines.filter((l) => since(l) >= 0);
  const typed = (l: CvrLine) => {
    const n = Math.floor(Math.max(0, since(l)) * 28); // ~28 chars per second of screen time
    return l.text.slice(0, Math.max(1, n));
  };
  const sinceStrike = t - T.strike;

  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, #141b23 0%, #070a0e 75%)', opacity: Math.min(inA, outA) }}>
      {/* PFD */}
      <div style={{ ...box, left: 80, top: 150, width: PW, height: PH, transform: `translate(${jit}px, ${jit * 0.6}px)`, opacity: focus === 'engines' ? 0.35 : 1 }}>
        <div style={{ position: 'absolute', left: 165, top: 70, width: ahW, height: ahH, overflow: 'hidden', borderRadius: 8 }}>
          <svg width={ahW} height={ahH}>
            <g transform={`rotate(${bank} ${cx} ${cy})`}>
              <rect x={-400} y={horizonY - 1600} width={ahW + 800} height={1600} fill="#2b8fd6" />
              <rect x={-400} y={horizonY} width={ahW + 800} height={1600} fill="#8a5a2b" />
              <line x1={-400} x2={ahW + 400} y1={horizonY} y2={horizonY} stroke="#fff" strokeWidth={3} />
              {pitchMarks}
            </g>
            {/* fixed aircraft symbol */}
            <path d={`M${cx - 120},${cy} h70 v16 h-12 v-8 h-58 z`} fill="#000" stroke={C.amber} strokeWidth={3} />
            <path d={`M${cx + 120},${cy} h-70 v16 h12 v-8 h58 z`} fill="#000" stroke={C.amber} strokeWidth={3} />
            <rect x={cx - 7} y={cy - 7} width={14} height={14} fill="#000" stroke={C.amber} strokeWidth={3} />
            {/* bank scale */}
            <path d={`M${cx - 150},${70} Q${cx},${-10} ${cx + 150},${70}`} stroke="#fff" strokeWidth={2} fill="none" opacity={0.6} />
            <path d={`M${cx},${34} l-10,-18 h20 z`} fill={C.amber} />
          </svg>
        </div>
        <div style={{ position: 'absolute', left: 24, top: 70, width: 130, height: ahH }}><Tape value={f.kt} step={10} label={20} pxPer={4.2} w={130} h={ahH} side="l" /></div>
        <div style={{ position: 'absolute', left: 606, top: 70, width: 130, height: ahH }}><Tape value={f.alt} step={100} label={500} pxPer={0.42} w={130} h={ahH} side="r" fmt={(v) => String(Math.round(v / 10) * 10)} /></div>
        <div style={{ position: 'absolute', left: 24, top: 22, ...mono(22, C.dim) }}>SPEED KT</div>
        <div style={{ position: 'absolute', left: 606, top: 22, ...mono(22, C.dim) }}>ALT FT</div>
        <div style={{ position: 'absolute', left: 165, top: 548, width: ahW, textAlign: 'center', ...mono(24, vs < -300 ? C.amber : C.ink) }}>
          V/S {vs >= 0 ? '+' : '−'}{Math.abs(Math.round(vs / 50) * 50)} FT/MIN
        </div>
      </div>

      {/* Engine display */}
      <div style={{ ...box, left: 870, top: 150, width: 440, height: 640, transform: `translate(${jit * 0.7}px, 0)`, ...(focus === 'engines' ? { borderColor: C.amber } : {}) }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 22, textAlign: 'center', ...mono(22, C.dim) }}>ENGINES · N1 %</div>
        <svg width={440} height={600} style={{ position: 'absolute', top: 40 }}>
          <Dial v={f.n1L} label="ENG 1 (LEFT)" x={120} y={150} r={86} warn={t > T.strike} />
          <Dial v={f.n1R} label="ENG 2 (RIGHT)" x={320} y={150} r={86} warn={t > T.strike} />
          {t > T.strike + 2 && (
            <g opacity={0.6 + 0.4 * Math.sin(frame / 4)}>
              <rect x={30} y={420} width={380} height={56} fill="none" stroke={C.amber} strokeWidth={2} />
              <text x={220} y={456} textAnchor="middle" style={mono(22, C.amber)}>THRUST LOST · BOTH ENGINES</text>
            </g>
          )}
          <text x={220} y={540} textAnchor="middle" style={mono(18, C.dim)}>takeoff/climb ≈ 82–85 %</text>
        </svg>
      </div>

      {/* Transcript */}
      <div style={{ ...box, left: 1340, top: 150, width: 500, height: 640, padding: '26px 30px', boxSizing: 'border-box' }}>
        <div style={{ ...mono(20, C.dim), marginBottom: 18 }}>COCKPIT VOICE RECORDER · NTSB TRANSCRIPT</div>
        {shown.slice(-6).map((l) => (
          <div key={l.t + l.who} style={{ marginBottom: 20 }}>
            <div style={mono(18, C.amber)}>{clockLabel(l.t)}{(l.t % 1) ? '.' + String(Math.round((l.t % 1) * 10)) : ''} · {l.who}</div>
            <div style={{ fontFamily: F.body, fontSize: 32, fontWeight: 600, color: C.ink, lineHeight: 1.25, marginTop: 4 }}>“{typed(l)}”</div>
          </div>
        ))}
        {!shown.length && <div style={{ ...mono(22, C.dim), opacity: 0.6 }}>…</div>}
      </div>

      {/* clock / elapsed */}
      <div style={{ position: 'absolute', left: 80, top: 62, ...mono(22, C.dim), letterSpacing: 4 }}>EST · 15 JAN 2009</div>
      <div style={{ position: 'absolute', left: 80, top: 86, ...mono(48) }}>{clockLabel(t)}</div>
      {sinceStrike > 0 && (
        <div style={{ position: 'absolute', right: 80, top: 62, textAlign: 'right' }}>
          <div style={{ ...mono(22, C.dim), letterSpacing: 4 }}>SINCE BIRD STRIKE</div>
          <div style={{ ...mono(48, C.amber) }}>+{Math.floor(sinceStrike / 60)}:{String(Math.floor(sinceStrike % 60)).padStart(2, '0')}</div>
        </div>
      )}
      <div style={{ position: 'absolute', left: 80, bottom: 120, ...mono(16, C.dim), opacity: 0.7 }}>
        Simplified display · values approximate, after NTSB/AAR-10/03 FDR data · transcript verbatim from the NTSB CVR transcript
      </div>
    </AbsoluteFill>
  );
};
