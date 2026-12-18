import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { LAND, WATER, WATER_ISLES, PLACES, KEYS, T, flight, clockLabel, toXZ } from '../data';
import { C, F } from '../ui';
import { BOATS, boatWorld } from '../three/Effects';
import { poseAt } from '../three/attitude';

// Top-down map of New York drawn from the hand-simplified shorelines in data.ts. Camera = centre (lat, lon) + zoom
// (pixels per km), animated between two states. The track draws itself up to the current incident clock.

export type MapCam = { lat: number; lon: number; z: number }; // z = px per km
export type MapProps = {
  from: MapCam; to: MapCam; clock0: number; clock1: number; // clock advances linearly over the shot
  showTrack?: boolean; showPlane?: boolean; labels?: string[]; radarDots?: boolean; rings?: boolean; ferries?: boolean;
  runway4?: boolean; title?: string; arcs?: boolean; note?: string;
};

const clkS = (m: number, s: number) => (m - 24) * 60 + s;
const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

export const MapScene: React.FC<MapProps & { dur: number }> = (p) => {
  const frame = useCurrentFrame(), { fps, width: W, height: H } = useVideoConfig();
  const u = Math.min(1, frame / Math.max(1, p.dur * fps));
  const e = ease(u);
  const cam = { lat: p.from.lat + (p.to.lat - p.from.lat) * e, lon: p.from.lon + (p.to.lon - p.from.lon) * e, z: p.from.z * Math.pow(p.to.z / p.from.z, e) };
  const t = p.clock0 + (p.clock1 - p.clock0) * u;
  const [cx, cz] = toXZ(cam.lat, cam.lon);
  const P = (lat: number, lon: number) => { const [x, z] = toXZ(lat, lon); return [W / 2 + ((x - cx) / 1000) * cam.z, H / 2 + ((z - cz) / 1000) * cam.z] as const; };
  const path = (poly: [number, number][]) => poly.map(([la, lo], i) => { const [x, y] = P(la, lo); return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; }).join(' ') + 'Z';

  // track up to t
  const pts: string[] = [];
  if (p.showTrack) {
    for (let tt = T.thrust; tt <= Math.min(t, T.touchdown); tt += 1) { const f = flight(tt); const [x, y] = P(f.lat, f.lon); pts.push(`${x.toFixed(1)},${y.toFixed(1)}`); }
  }
  const f = flight(Math.min(t, T.touchdown + 20));
  const W2P = (x: number, z: number) => [W / 2 + ((x - cx) / 1000) * cam.z, H / 2 + ((z - cz) / 1000) * cam.z] as const;
  const pz = poseAt(t);
  const [px, py] = t > T.touchdown ? W2P(pz.x, pz.z) : P(f.lat, f.lon);
  const lab = (k: keyof typeof PLACES, text: string, dx = 14, dy = -14, anchor: 'start' | 'end' = 'start') => {
    const pl = PLACES[k]; const [x, y] = P(pl.lat, pl.lon);
    return (
      <g key={k}>
        <circle cx={x} cy={y} r={5} fill={C.amber} />
        <text x={x + dx} y={y + dy} fill={C.ink} fontFamily={F.ui} fontSize={22} letterSpacing={2} textAnchor={anchor}>{text}</text>
      </g>
    );
  };
  const km = cam.z; // px per km
  const grid = [] as React.ReactNode[];
  for (let i = -20; i <= 20; i++) {
    const x = W / 2 + ((Math.round(cx / 1000) + i) * 1000 - cx) / 1000 * km; grid.push(<line key={'v' + i} x1={x} x2={x} y1={0} y2={H} stroke={C.grid} strokeWidth={1} />);
    const y = H / 2 + ((Math.round(cz / 1000) + i) * 1000 - cz) / 1000 * km; grid.push(<line key={'h' + i} y1={y} y2={y} x1={0} x2={W} stroke={C.grid} strokeWidth={1} />);
  }
  // radar dots: a string of unidentified primary targets ahead of the jet (NTSB §1.10.3, 15:27:01)
  const dots = p.radarDots && t > T.strike - 30 ? Array.from({ length: 9 }, (_, i) => {
    const fs = flight(T.strike); const [x, y] = P(fs.lat + (i - 4) * 0.0009, fs.lon - 0.006 + (i - 4) * 0.0011);
    const blink = 0.5 + 0.5 * Math.sin(frame / 6 + i);
    return <circle key={i} cx={x} cy={y} r={4 + blink * 2} fill={C.green} opacity={0.35 + 0.5 * blink} />;
  }) : null;
  const [lx, ly] = P(PLACES.LGA.lat, PLACES.LGA.lon);
  return (
    <AbsoluteFill style={{ background: C.water }}>
      <svg width={W} height={H}>
        <defs>
          <radialGradient id="mapVig" cx="50%" cy="50%" r="75%"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.55" /></radialGradient>
          <filter id="glow"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        {grid}
        {/* shore line first (wide stroke), then fills on top: county borders inland disappear, only coast edges show */}
        {LAND.map((poly, i) => <path key={'s' + i} d={path(poly as [number, number][])} fill={C.shore} stroke={C.shore} strokeWidth={3} strokeLinejoin="round" />)}
        {LAND.map((poly, i) => <path key={i} d={path(poly as [number, number][])} fill={C.land} />)}
        {/* rivers and bays cut back out (islands inside them kept via even-odd) */}
        {/* shore-coloured, slightly dilated water first; then the water itself (its own thin stroke hides seams between
            adjacent water polygons, e.g. the state line down the middle of the Hudson) */}
        <path d={[...WATER, ...WATER_ISLES].map((r) => path(r as [number, number][])).join(' ')} fillRule="evenodd" fill={C.shore} stroke={C.shore} strokeWidth={3} strokeLinejoin="round" />
        <path d={[...WATER, ...WATER_ISLES].map((r) => path(r as [number, number][])).join(' ')} fillRule="evenodd" fill={C.water} stroke={C.water} strokeWidth={1} strokeLinejoin="round" />
        {/* runways */}
        {(() => { const [a, b] = [P(PLACES.RWY4_START.lat, PLACES.RWY4_START.lon), P(PLACES.RWY4_END.lat, PLACES.RWY4_END.lon)];
          return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={p.runway4 ? C.amber : '#9aa3ad'} strokeWidth={Math.max(3, km * 0.06)} strokeLinecap="round" />; })()}
        {(() => { const [a, b] = [P(40.7822, -73.8805), P(40.7716, -73.8579)]; return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#9aa3ad" strokeWidth={Math.max(3, km * 0.06)} strokeLinecap="round" />; })()}
        {/* George Washington Bridge */}
        {(() => { const [a, b] = [P(40.8514, -73.947), P(40.853, -73.9625)]; return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#c9ced4" strokeWidth={3} />; })()}
        {p.rings && t > T.strike && (() => {
          // shrinking glide reach: radius ≈ altitude × glide ratio (~17:1 shown as a teaching aid, not an NTSB figure)
          const r = (f.alt * 0.3048 * 17) / 1000 * km;
          return <circle cx={px} cy={py} r={Math.max(0, r)} fill={C.amber} fillOpacity={0.06} stroke={C.amber} strokeOpacity={0.6} strokeDasharray="8 8" strokeWidth={2} />;
        })()}
        {pts.length > 1 && <polyline points={pts.join(' ')} fill="none" stroke={C.track} strokeWidth={4} filter="url(#glow)" strokeLinejoin="round" />}
        {dots}
        {p.arcs && (() => {
          // Illustration of the NTSB simulator finding (§1.16.3): turning back after a realistic ~35 s delay, the
          // glide falls short. Arcs start where the jet was ~35 s after the strike and stop short of each runway.
          const s0 = flight(T.strike + 35); const [ax, ay] = P(s0.lat, s0.lon);
          const tgt = [{ k: 'LGA', lat: 40.7822, lon: -73.8805, label: 'LGA RWY 13' }, { k: 'TEB', lat: 40.8435, lon: -74.0626, label: 'TEB RWY 1' }];
          return tgt.map((g, i) => {
            const [bx, by] = P(g.lat, g.lon), mx = (ax + bx) / 2 + (i ? -60 : 40), my = (ay + by) / 2 - 120;
            const grow = Math.min(1, Math.max(0, (u - 0.08 - i * 0.18) / 0.45)) * 0.74; // stops at 74 % of the way
            const pt = (v: number) => [(1 - v) * (1 - v) * ax + 2 * (1 - v) * v * mx + v * v * bx, (1 - v) * (1 - v) * ay + 2 * (1 - v) * v * my + v * v * by];
            const d = Array.from({ length: 41 }, (_, j) => pt((j / 40) * grow)).map(([x, y], j) => `${j ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
            const [ex, ey] = pt(grow), done = grow >= 0.73;
            return (
              <g key={g.k}>
                <path d={d} fill="none" stroke={C.amber} strokeWidth={3} strokeDasharray="12 10" opacity={0.9} />
                {done && <g transform={`translate(${ex} ${ey})`}><path d="M-12,-12 L12,12 M12,-12 L-12,12" stroke={C.red} strokeWidth={5} /><text x={18} y={-14} fill={C.red} fontFamily={F.ui} fontSize={22} letterSpacing={3}>SHORT</text></g>}
                <circle cx={bx} cy={by} r={6} fill="none" stroke={C.ink} strokeWidth={2} />
                <text x={bx + (i ? -14 : 14)} y={by + 30} textAnchor={i ? 'end' : 'start'} fill={C.ink} fontFamily={F.ui} fontSize={20} letterSpacing={2}>{g.label}</text>
              </g>
            );
          });
        })()}
        {p.ferries && BOATS.map((b, i) => {
          const w = boatWorld(b, i, t); if (!w) return null;
          const [x, y] = W2P(w.x, w.z), col = b.kind === 'fire' ? C.red : b.kind === 'cg' ? C.cyan : '#e8edf2';
          return <g key={i} transform={`translate(${x} ${y}) rotate(${(-w.head * 180) / Math.PI})`}><path d="M0,-9 L5,-3 L5,8 L-5,8 L-5,-3 Z" fill={col} /></g>;
        })}
        {(p.labels || []).map((k) => lab(k as keyof typeof PLACES, PLACES[k as keyof typeof PLACES] && 'name' in PLACES[k as keyof typeof PLACES] ? (PLACES[k as keyof typeof PLACES] as any).name.toUpperCase() : k))}
        {p.showPlane && (
          <g transform={`translate(${px} ${py}) rotate(${f.heading})`}>
            <circle r={18} fill={C.track} opacity={0.18} />
            <path d="M0,-16 L4,-4 L15,3 L15,6 L4,3 L3,11 L7,15 L7,17 L0,15 L-7,17 L-7,15 L-3,11 L-4,3 L-15,6 L-15,3 L-4,-4 Z" fill="#fff" />
          </g>
        )}
        <rect width={W} height={H} fill="url(#mapVig)" />
      </svg>
      {/* readouts */}
      <div style={{ position: 'absolute', right: 70, top: 60, textAlign: 'right', fontFamily: F.ui, color: C.ink }}>
        <div style={{ fontSize: 22, letterSpacing: 4, opacity: 0.6 }}>EST · 15 JAN 2009</div>
        <div style={{ fontSize: 64, letterSpacing: 2 }}>{clockLabel(t)}</div>
        {p.showPlane && t > T.thrust && <div style={{ fontSize: 26, letterSpacing: 3, opacity: 0.85, marginTop: 6 }}>≈ {Math.round(f.alt / 10) * 10} FT</div>}
      </div>
      {p.ferries && (
        <div style={{ position: 'absolute', left: 70, top: 130, fontFamily: F.ui, color: C.ink, fontSize: 24, letterSpacing: 2, lineHeight: 1.8 }}>
          {[[T.touchdown, '15:30:43', 'touchdown'], [clkS(34, 0), '≈15:34', 'first ferry alongside'], [clkS(39, 0), '≈15:39', 'FDNY rescue boat'], [clkS(40, 0), '≈15:40', 'six more ferries'], [clkS(48, 0), '≈15:48', 'US Coast Guard']].map(([tt, a, b]) => (
            <div key={a as string} style={{ opacity: t >= (tt as number) ? 1 : 0.18 }}><span style={{ color: C.amber }}>{a}</span> · {b}</div>
          ))}
        </div>
      )}
      {p.note && <div style={{ position: 'absolute', left: 70, bottom: 90, fontFamily: F.ui, color: C.ink, fontSize: 18, letterSpacing: 2, opacity: 0.7 }}>{p.note}</div>}
      {p.title && <div style={{ position: 'absolute', left: 70, top: 64, fontFamily: F.ui, color: C.ink, fontSize: 24, letterSpacing: 5, opacity: 0.75 }}>{p.title}</div>}
      <div style={{ position: 'absolute', left: 70, bottom: 54, fontFamily: F.ui, color: C.ink, fontSize: 16, letterSpacing: 2, opacity: 0.45 }}>
        Simplified map · approximate track after NTSB/AAR-10/03 Fig. 1
      </div>
      {/* scale bar: 1 km */}
      <div style={{ position: 'absolute', right: 70, bottom: 54, fontFamily: F.ui, color: C.ink, fontSize: 16, opacity: 0.6, textAlign: 'right' }}>
        <div style={{ width: km * (km > 120 ? 1 : 5), height: 3, background: C.ink, marginLeft: 'auto' }} />{km > 120 ? '1 KM' : '5 KM'}
      </div>
      {void lx}{void ly}{void KEYS}
    </AbsoluteFill>
  );
};
