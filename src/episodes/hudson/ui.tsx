import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, random } from 'remotion';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { loadFont as loadMono } from '@remotion/google-fonts/FragmentMono';

loadInter('normal', { weights: ['300', '400', '600', '800'], subsets: ['latin'] });
loadMono('normal', { weights: ['400'], subsets: ['latin'] });

export const F = { title: 'Inter', body: 'Inter', ui: 'Fragment Mono' };
export const C = {
  bg: '#0b0f14', ink: '#e8edf2', dim: '#8d99a6', amber: '#ffb347', red: '#ff5a4e', green: '#43e08c', cyan: '#5fd3ff',
  water: '#0a131b', land: '#242e39', shore: '#3b4a58', grid: 'rgba(120,150,180,0.07)', track: '#ff7a3d',
};

// Film grain + vignette + gentle grade over everything (cheap, deterministic).
export const Grade: React.FC<{ strength?: number }> = ({ strength = 1 }) => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 2);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)', opacity: strength }} />
      <svg width="100%" height="100%" style={{ position: 'absolute', opacity: 0.07 * strength, mixBlendMode: 'overlay' }}>
        <filter id={`grain${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed % 97} /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="100%" height="100%" filter={`url(#grain${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

// Letterbox bars for the cinematic 3D shots.
export const Bars: React.FC<{ h?: number }> = ({ h = 70 }) => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: h, background: '#000' }} />
    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: h, background: '#000' }} />
  </AbsoluteFill>
);

// Small persistent tag on reconstructed scenes.
export const ReconTag: React.FC = () => (
  <div style={{ position: 'absolute', left: 48, bottom: 92, fontFamily: F.ui, fontSize: 17, letterSpacing: 2, color: 'rgba(232,237,242,0.55)' }}>
    RECONSTRUCTION · based on NTSB/AAR-10/03
  </div>
);

// Lower-third caption (place / time / fact).
export const LowerThird: React.FC<{ kicker?: string; text: string; inAt?: number }> = ({ kicker, text, inAt = 0 }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const a = interpolate(frame - inAt, [0, 0.5 * fps], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 96, bottom: 150, opacity: a, transform: `translateY(${(1 - a) * 12}px)` }}>
      {kicker && <div style={{ fontFamily: F.ui, fontSize: 20, letterSpacing: 5, color: C.amber, marginBottom: 10 }}>{kicker}</div>}
      <div style={{ fontFamily: F.body, fontWeight: 600, fontSize: 46, color: C.ink, textShadow: '0 2px 18px rgba(0,0,0,0.6)' }}>{text}</div>
    </div>
  );
};

// A short camera shake / flash used on the impact.
export const Flash: React.FC<{ at: number; dur?: number; color?: string }> = ({ at, dur = 6, color = '#fff' }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [at, at + 1, at + dur], [0, 0.85, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ background: color, opacity: o, pointerEvents: 'none' }} />;
};

export const shake = (frame: number, at: number, amp = 14, decay = 0.12) => {
  if (frame < at) return { x: 0, y: 0 };
  const k = Math.exp(-(frame - at) * decay) * amp;
  return { x: (random(`sx${frame}`) - 0.5) * 2 * k, y: (random(`sy${frame}`) - 0.5) * 2 * k };
};
