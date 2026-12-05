import React from 'react';

// A side view of an Airbus A350-900 in an Air India-style livery (white body, red and aubergine tail with a gold window
// motif, red wordmark), drawn in code. Units: 0.1 m. Origin: the main-gear contact point on the ground; +x = forward,
// +y = down (SVG). The aircraft pitches about the main gear, as a real one rotates.
export type PlaneState = {
  gear: number;      // 1 down … 0 retracted
  flaps: number;     // 0 clean … 1 landing flap
  spoiler: number;   // 0 stowed … 1 deployed
  reverser: number;  // 0 stowed … 1 deployed
  beacon: number;    // 0…1 brightness of the red anti-collision beacons
  strobe: number;    // 0…1 white strobes
  landingLights: number; // 0…1
  compress: number;  // 0…1 gear strut compression (on the ground)
};

const RED = '#C8102E', AUB = '#5B1A4C', GOLD = '#D9A441';

export const PlaneDefs: React.FC = () => (
  <defs>
    <linearGradient id="fBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#FFFFFF" />
      <stop offset="0.35" stopColor="#F7F6F3" />
      <stop offset="0.72" stopColor="#DCDCDC" />
      <stop offset="1" stopColor="#A9ABAE" />
    </linearGradient>
    <linearGradient id="fTail" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor={RED} />
      <stop offset="0.55" stopColor="#8E1538" />
      <stop offset="1" stopColor={AUB} />
    </linearGradient>
    <linearGradient id="fEngine" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#7A2C66" />
      <stop offset="0.5" stopColor={AUB} />
      <stop offset="1" stopColor="#2E0C27" />
    </linearGradient>
    <linearGradient id="fWing" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#E9EAEC" />
      <stop offset="1" stopColor="#9EA2A8" />
    </linearGradient>
    <radialGradient id="fGlowR"><stop offset="0" stopColor="#FF3B30" stopOpacity="1" /><stop offset="1" stopColor="#FF3B30" stopOpacity="0" /></radialGradient>
    <radialGradient id="fGlowW"><stop offset="0" stopColor="#FFFFFF" stopOpacity="1" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" /></radialGradient>
    <radialGradient id="fGlowG"><stop offset="0" stopColor="#3DFF7A" stopOpacity="1" /><stop offset="1" stopColor="#3DFF7A" stopOpacity="0" /></radialGradient>
    <linearGradient id="fBeam" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#FFF6D8" stopOpacity="0.55" /><stop offset="1" stopColor="#FFF6D8" stopOpacity="0" />
    </linearGradient>
  </defs>
);

const Wheel: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="#1B1B1D" />
    <circle cx={x} cy={y} r={r * 0.55} fill="#5E6166" />
    <circle cx={x} cy={y} r={r * 0.18} fill="#2A2B2E" />
  </g>
);

export const A350: React.FC<{ s: PlaneState }> = ({ s }) => {
  const g = Math.max(0, Math.min(1, s.gear));
  const c = s.compress * 3;
  // gear: struts shorten and swing up into the belly as g → 0
  const mainDrop = 36 - c;               // belly (y=-36) to wheel centre line
  const mainY = -36 + mainDrop * g;      // wheel centre y
  const noseY = -38 + (36 - c) * g;
  const showGear = g > 0.02;
  const flapA = s.flaps * 28;            // degrees of trailing-edge flap droop
  const spoA = s.spoiler * 42;
  const rev = s.reverser;
  return (
    <g>
      {/* far-side wing (a sliver above the fuselage line behind) and horizontal stabiliser */}
      <path d="M 60,-58 L -80,-104 L -96,-104 L -40,-56 Z" fill="#C9CCD1" opacity="0.9" />
      <path d="M -232,-80 L -300,-104 L -312,-104 L -286,-80 Z" fill="#C9CCD1" opacity="0.9" />
      {/* landing gear (behind the engine / wing, in front of the far side) */}
      {showGear && (
        <g opacity={Math.min(1, g * 3)}>
          {/* main bogie */}
          <path d={`M -4,-36 L -4,${mainY - 6} M 4,-36 L 4,${mainY - 6}`} stroke="#6A6E74" strokeWidth={5} />
          <path d={`M -26,${mainY - 4} L 26,${mainY - 4}`} stroke="#4A4D52" strokeWidth={5} strokeLinecap="round" />
          <Wheel x={-16} y={mainY + 3 - 6} r={9} />
          <Wheel x={16} y={mainY + 3 - 6} r={9} />
          {/* nose gear */}
          <path d={`M 300,-38 L 300,${noseY - 5}`} stroke="#6A6E74" strokeWidth={4.5} />
          <Wheel x={300} y={noseY - 6.5 + 0.5} r={7} />
        </g>
      )}
      {/* fuselage */}
      <path d="M 370,-62 C 368,-80 350,-93 316,-95 L -160,-95 C -222,-95 -272,-91 -304,-84 L -306,-76 C -272,-62 -222,-44 -160,-36 L 300,-36 C 346,-36 368,-48 370,-62 Z" fill="url(#fBody)" stroke="#8D9096" strokeWidth={0.8} />
      {/* belly line and subtle panel lines */}
      <path d="M 300,-36 L -160,-36" stroke="#9A9EA4" strokeWidth={0.8} />
      {/* cockpit windows */}
      <path d="M 334,-86 L 352,-86 L 358,-80 L 336,-79 Z" fill="#1E2A36" />
      <path d="M 318,-87 L 332,-87 L 333,-79 L 318,-79 Z" fill="#1E2A36" />
      {/* cabin windows */}
      {Array.from({ length: 44 }, (_, i) => 290 - i * 9.6).filter((x) => x > -150 && !(x > 292 || (x < 182 && x > 170) || (x < 48 && x > 36) || (x < -112 && x > -124))).map((x) => (
        <rect key={x} x={x - 2} y={-73} width={4} height={6.5} rx={1.8} fill="#2B3440" />
      ))}
      {/* doors */}
      {[300, 176, 42, -118].map((x) => <rect key={x} x={x - 5} y={-84} width={10} height={20} rx={2.5} fill="none" stroke="#B5B8BD" strokeWidth={0.9} />)}
      {/* wordmark */}
      <text x={230} y={-80} textAnchor="middle" fontFamily="'Arial Black', 'Helvetica Neue', Arial, sans-serif" fontWeight={900} fontSize={15} letterSpacing={1.2} fill={RED}>AIR INDIA</text>
      <text x={-210} y={-50} textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight={700} fontSize={6} fill="#5A5D63">VT-JRA</text>
      {/* vertical tail with livery */}
      <path d="M -176,-95 L -246,-172 L -284,-172 L -300,-86 C -262,-92 -222,-95 -176,-95 Z" fill="url(#fTail)" />
      {/* gold window motif on the tail */}
      <path d="M -222,-104 L -222,-138 C -222,-150 -232,-158 -244,-158 C -256,-158 -264,-150 -264,-138 L -264,-104" fill="none" stroke={GOLD} strokeWidth={3} />
      <path d="M -230,-104 L -230,-136 C -230,-144 -236,-149 -244,-149 C -252,-149 -256,-144 -256,-136 L -256,-104" fill="none" stroke={GOLD} strokeWidth={1.6} opacity={0.9} />
      <path d="M -246,-172 L -284,-172" stroke={GOLD} strokeWidth={2} />
      {/* near-side horizontal stabiliser */}
      <path d="M -238,-74 L -308,-64 L -318,-64 L -292,-78 Z" fill="url(#fWing)" stroke="#8D9096" strokeWidth={0.6} />
      {/* near-side wing: root fairing + swept wing coming toward the camera */}
      <path d="M 70,-40 C 40,-30 -40,-30 -70,-40 L -70,-44 L 70,-44 Z" fill="#CFD2D6" />
      <path d="M 96,-46 L -60,-46 L -110,-34 L 40,-30 Z" fill="url(#fWing)" stroke="#8D9096" strokeWidth={0.6} />
      {/* spoiler panel on the wing top */}
      <g transform={`rotate(${-spoA} -20 -45)`}><rect x={-46} y={-47} width={28} height={3} fill="#B9BCC1" /></g>
      {/* trailing-edge flap */}
      <g transform={`rotate(${flapA} -60 -46)`}><path d="M -60,-47 L -108,-36 L -112,-33 L -60,-43 Z" fill="#AEB2B8" /></g>
      {/* engine (Rolls-Royce Trent XWB) under the wing */}
      <g>
        <path d="M 150,-36 L 130,-40 L 130,-24 Z" fill="#9EA2A8" />
        <path d="M 160,-46 C 166,-46 170,-40 170,-31 C 170,-22 166,-16 160,-16 L 112,-18 L 108,-31 L 112,-44 Z" fill="url(#fEngine)" />
        <ellipse cx={166} cy={-31} rx={5} ry={14} fill="#1A0A16" stroke="#C9CCD1" strokeWidth={1.4} />
        <path d="M 140,-45 L 140,-17" stroke={GOLD} strokeWidth={1.6} />
        {/* aft sleeve: slides back for reverse thrust */}
        <g transform={`translate(${-10 * rev} 0)`}>
          <path d="M 112,-44 L 86,-40 L 86,-22 L 112,-18 Z" fill="#3B1233" />
        </g>
        {rev > 0.05 && <path d="M 112,-44 L 102,-42 L 102,-20 L 112,-18 Z" fill="#6D7178" opacity={rev} />}
        <path d="M 86,-38 L 76,-34 L 76,-28 L 86,-24 Z" fill="#2A2B2E" />
      </g>
      {/* lights */}
      <circle cx={0} cy={-96} r={2.2} fill="#FF3B30" opacity={0.3 + 0.7 * s.beacon} />
      <circle cx={0} cy={-96} r={18} fill="url(#fGlowR)" opacity={s.beacon * 0.85} />
      <circle cx={10} cy={-35} r={2} fill="#FF3B30" opacity={0.3 + 0.7 * s.beacon} />
      <circle cx={10} cy={-35} r={16} fill="url(#fGlowR)" opacity={s.beacon * 0.8} />
      <circle cx={-306} cy={-80} r={2} fill="#FFFFFF" />
      <circle cx={-306} cy={-80} r={26} fill="url(#fGlowW)" opacity={s.strobe} />
      <circle cx={-108} cy={-33} r={1.8} fill="#3DFF7A" />
      <circle cx={-108} cy={-33} r={9} fill="url(#fGlowG)" opacity={0.7} />
      <circle cx={-110} cy={-33} r={30} fill="url(#fGlowW)" opacity={s.strobe * 0.9} />
      {s.landingLights > 0.01 && showGear && (
        <g opacity={s.landingLights}>
          <path d={`M 302,${noseY - 18} L 900,${noseY - 60} L 900,${noseY + 50} Z`} fill="url(#fBeam)" />
          <circle cx={302} cy={noseY - 18} r={10} fill="url(#fGlowW)" />
        </g>
      )}
    </g>
  );
};
