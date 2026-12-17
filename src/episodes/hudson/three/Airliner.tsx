import React, { useMemo } from 'react';
import * as THREE from 'three';

// A generic A320-family narrow-body built from code (no downloaded or branded model). Metres. Nose toward −z,
// y up, right wing toward +x. Origin roughly at the wing's mean aerodynamic chord on the fuselage axis.
// Proportions: length 37.6 m, span 34.1 m, fuselage Ø ~3.95 m, CFM56-class nacelles. Neutral livery, no logos.

const L = 37.6;
// fuselage radius and centre-height along s (0 = nose, 1 = tail)
function fus(s: number): { r: number; h: number } {
  if (s < 0.115) { // nose: blunt ogive, slightly drooped
    const u = s / 0.115, r = 1.98 * Math.pow(Math.sin((u * Math.PI) / 2), 0.62);
    return { r: Math.max(0.03, r), h: -0.28 * (1 - u) * (1 - u) };
  }
  if (s < 0.73) return { r: 1.98, h: 0 };
  const u = (s - 0.73) / 0.27; // tail cone: belly sweeps up, top stays nearly level
  const r = 1.98 * (1 - 0.86 * Math.pow(u, 1.25));
  return { r: Math.max(0.12, r), h: 1.98 - r - 0.05 * u };
}

function fuselageGeometry() {
  const NS = 120, NA = 48, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NS; i++) {
    const s = i / NS, { r, h } = fus(s), z = -L * 0.42 + s * L; // nose at z ≈ −15.8
    for (let j = 0; j <= NA; j++) {
      const a = (j / NA) * Math.PI * 2; // 0 = top, increasing toward the right side
      const x = Math.sin(a) * r, y = Math.cos(a) * r * 1.03 + h;
      pos.push(x, y, z); uv.push(s, 1 - j / NA); // canvas x = nose→tail, canvas y = around (flipY)
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NA; j++) {
    const a = i * (NA + 1) + j, b = a + NA + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Livery painted into a canvas mapped on the fuselage (u = around from the top, v = nose→tail).
function liveryTexture() {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  // v (0..1 nose→tail) is the canvas x axis; u (around) the y axis
  const X = (s: number) => s * W, Y = (u: number) => u * H;
  g.fillStyle = '#f4f5f6'; g.fillRect(0, 0, W, H);
  // lower body light grey (around the bottom: u 0.36..0.64)
  const grd = g.createLinearGradient(0, Y(0.3), 0, Y(0.5));
  grd.addColorStop(0, '#f4f5f6'); grd.addColorStop(1, '#c9cdd3');
  g.fillStyle = grd; g.fillRect(0, Y(0.3), W, Y(0.4));
  const grd2 = g.createLinearGradient(0, Y(0.5), 0, Y(0.7));
  grd2.addColorStop(0, '#c9cdd3'); grd2.addColorStop(1, '#f4f5f6');
  g.fillStyle = grd2; g.fillRect(0, Y(0.5), W, Y(0.2));
  // a neutral slate cheat-line on each side
  for (const u of [0.305, 0.695]) { g.fillStyle = '#3d4a5c'; g.fillRect(X(0.1), Y(u) - 5, X(0.75), 10); }
  // cabin windows: both sides (u ≈ 0.22 right, 0.78 left)
  for (const u of [0.222, 0.778]) {
    for (let k = 0; k < 30; k++) {
      const s = 0.2 + k * 0.0172; if (s > 0.355 && s < 0.375) continue; // overwing exits gap
      g.fillStyle = '#1b222b'; g.beginPath();
      (g as any).roundRect ? (g as any).roundRect(X(s) - 7, Y(u) - 11, 14, 22, 6) : g.rect(X(s) - 7, Y(u) - 11, 14, 22); g.fill();
    }
    // doors (outlines)
    g.strokeStyle = '#9aa2ac'; g.lineWidth = 3;
    for (const s of [0.155, 0.36, 0.375, 0.86]) g.strokeRect(X(s) - 12, Y(u) - 26, s > 0.35 && s < 0.38 ? 14 : 24, s > 0.35 && s < 0.38 ? 34 : 56);
  }
  // cockpit windows (front, u 0.12..0.26 and 0.74..0.88 at the nose)
  g.fillStyle = '#111820';
  for (const [u0, u1] of [[0.035, 0.125], [0.13, 0.215], [0.785, 0.87], [0.875, 0.965]]) {
    g.beginPath(); g.moveTo(X(0.088), Y(u0)); g.lineTo(X(0.108), Y(u0)); g.lineTo(X(0.106), Y(u1)); g.lineTo(X(0.09), Y(u1)); g.closePath(); g.fill();
  }
  // subtle panel lines
  g.strokeStyle = 'rgba(120,128,138,0.35)'; g.lineWidth = 1;
  for (let k = 0; k < 40; k++) { const x = X(0.12 + k * 0.02); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// A tapered, swept lifting surface with a lens-shaped section. Built in its own frame: span along +x (or +y when
// `vertical`), chord along +z (LE at z = 0), thickness along y.
function surface(o: { span: number; root: number; tip: number; sweep: number; dihedral: number; t: number; vertical?: boolean; mirror?: boolean }) {
  const N = 10, pos: number[] = [], idx: number[] = [];
  const sec = [[0, 0], [0.12, 0.75], [0.35, 1], [0.7, 0.55], [1, 0], [0.7, -0.35], [0.35, -0.5], [0.12, -0.4]];
  const P = sec.length;
  for (let i = 0; i <= N; i++) {
    const f = i / N, c = o.root + (o.tip - o.root) * f, b = f * o.span;
    const zLE = Math.tan((o.sweep * Math.PI) / 180) * b, yb = Math.tan((o.dihedral * Math.PI) / 180) * b;
    const th = o.t * c;
    for (const [cx, cy] of sec) {
      const z = zLE + cx * c, y = yb + cy * th;
      if (o.vertical) pos.push(y, b, z); else pos.push(o.mirror ? -b : b, y, z);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < P; j++) {
    const a = i * P + j, b2 = i * P + ((j + 1) % P), c = a + P, d = b2 + P;
    if (o.mirror) idx.push(a, b2, c, b2, d, c); else idx.push(a, c, b2, b2, c, d);
  }
  // tip cap
  const base = N * P; for (let j = 1; j < P - 1; j++) o.mirror ? idx.push(base, base + j + 1, base + j) : idx.push(base, base + j, base + j + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function nacelleGeometry() {
  const pts: THREE.Vector2[] = [];
  const prof: [number, number][] = [[0.92, 0], [1.05, 0.12], [1.12, 0.6], [1.12, 1.8], [1.0, 3.0], [0.82, 3.6], [0.62, 4.3]];
  for (const [r, y] of prof) pts.push(new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(pts, 40); g.rotateX(Math.PI / 2); // axis along +z (y → z)
  return g;
}

export type AirlinerState = {
  fan: [number, number];  // fan rotation angle (rad) left/right
  gear: number;           // 0 up … 1 down
  flaps: number;          // 0 … 1
  damageSmoke?: number;   // unused visual hook
  beacon?: number;
};

export const Airliner: React.FC<{ s: AirlinerState; envMap?: THREE.Texture | null }> = ({ s, envMap }) => {
  const geo = useMemo(() => {
    const fuselage = fuselageGeometry();
    const wingR = surface({ span: 16.2, root: 6.2, tip: 1.6, sweep: 27, dihedral: 5.5, t: 0.11 });
    const wingL = surface({ span: 16.2, root: 6.2, tip: 1.6, sweep: 27, dihedral: 5.5, t: 0.11, mirror: true });
    const hR = surface({ span: 6.1, root: 3.6, tip: 1.4, sweep: 31, dihedral: 4, t: 0.09 });
    const hL = surface({ span: 6.1, root: 3.6, tip: 1.4, sweep: 31, dihedral: 4, t: 0.09, mirror: true });
    const fin = surface({ span: 6.4, root: 5.6, tip: 2.0, sweep: 36, dihedral: 0, t: 0.1, vertical: true });
    const nac = nacelleGeometry();
    const fence = surface({ span: 1.3, root: 1.2, tip: 0.5, sweep: 30, dihedral: 0, t: 0.06, vertical: true });
    return { fuselage, wingR, wingL, hR, hL, fin, nac, fence };
  }, []);
  const mats = useMemo(() => {
    const livery = liveryTexture();
    const paint = (c: string, rough = 0.38) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0.15, envMapIntensity: 0.9 });
    return {
      body: new THREE.MeshStandardMaterial({ map: livery, roughness: 0.32, metalness: 0.12, envMapIntensity: 1.0 }),
      wing: new THREE.MeshStandardMaterial({ color: '#c3c8ce', roughness: 0.42, metalness: 0.35, envMapIntensity: 0.9 }),
      tail: paint('#2f3b4c', 0.35), white: paint('#eef0f2', 0.33), nacelle: paint('#e9ebee', 0.3),
      dark: new THREE.MeshStandardMaterial({ color: '#15181c', roughness: 0.6, metalness: 0.4 }),
      fan: new THREE.MeshStandardMaterial({ color: '#8f959d', roughness: 0.35, metalness: 0.8 }),
      spinner: new THREE.MeshStandardMaterial({ color: '#2a2e33', roughness: 0.3, metalness: 0.6 }),
      metal: new THREE.MeshStandardMaterial({ color: '#9aa0a7', roughness: 0.3, metalness: 0.9 }),
      red: new THREE.MeshBasicMaterial({ color: '#ff2a1a' }),
    };
  }, []);
  useMemo(() => {
    if (!envMap) return;
    for (const m of Object.values(mats)) if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) (m as THREE.MeshStandardMaterial).envMap = envMap;
  }, [envMap, mats]);

  const engine = (side: 1 | -1, fanA: number) => (
    <group position={[side * 5.75, -2.25, -6.9]}>
      <mesh geometry={geo.nac} material={mats.nacelle} castShadow />
      {/* inlet: dark duct, spinner and fan blades */}
      <mesh position={[0, 0, 0.35]} rotation={[Math.PI / 2, 0, 0]} material={mats.dark}><cylinderGeometry args={[0.93, 0.93, 0.6, 32, 1, true]} /></mesh>
      <group position={[0, 0, 0.6]} rotation={[0, 0, fanA]}>
        {Array.from({ length: 24 }, (_, i) => (
          <mesh key={i} rotation={[0, 0.5, (i / 24) * Math.PI * 2]} position={[Math.cos((i / 24) * Math.PI * 2 + Math.PI / 2) * 0.5, Math.sin((i / 24) * Math.PI * 2 + Math.PI / 2) * 0.5, 0]} material={mats.fan}>
            <boxGeometry args={[0.16, 0.82, 0.03]} />
          </mesh>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.15]} material={mats.spinner}><coneGeometry args={[0.32, 0.6, 24]} /></mesh>
      </group>
      {/* exhaust plug */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 4.6]} material={mats.metal}><coneGeometry args={[0.42, 1.1, 24]} /></mesh>
      {/* pylon */}
      <mesh position={[0, 1.35, 3.0]} material={mats.white}><boxGeometry args={[0.34, 1.2, 4.0]} /></mesh>
    </group>
  );
  const flapA = s.flaps * 0.35;
  return (
    <group>
      <mesh geometry={geo.fuselage} material={mats.body} castShadow />
      {/* wings, rooted low on the fuselage */}
      <group position={[1.4, -1.25, -5.6]}><mesh geometry={geo.wingR} material={mats.wing} castShadow /></group>
      <group position={[-1.4, -1.25, -5.6]}><mesh geometry={geo.wingL} material={mats.wing} castShadow /></group>
      {/* wing-to-body fairing */}
      <mesh position={[0, -1.55, -2.6]} scale={[1.7, 0.55, 5.0]} material={mats.white}><sphereGeometry args={[1, 24, 12]} /></mesh>
      {/* trailing-edge flaps (simple slabs that droop) */}
      {[1, -1].map((sd) => (
        <group key={sd} position={[sd * 3.3, -1.1, 0.25]} rotation={[flapA, 0, 0]}>
          <mesh position={[sd * 3.3, -0.05 + 0.33 * 0, 0.6]} rotation={[0, sd * -0.25, 0]} material={mats.wing}><boxGeometry args={[6.4, 0.12, 1.4]} /></mesh>
        </group>
      ))}
      {/* wingtip fences */}
      {[1, -1].map((sd) => (
        <group key={sd} position={[sd * (1.4 + 16.2), -1.25 + Math.tan(0.096) * 16.2 - 0.6, -5.6 + Math.tan(0.471) * 16.2 + 0.2]}>
          <mesh geometry={geo.fence} material={mats.tail} />
          <mesh position={[0, 0.0, 0.3]} material={mats.red}><sphereGeometry args={[0.08, 8, 8]} /></mesh>
        </group>
      ))}
      {engine(1, s.fan[1])}
      {engine(-1, s.fan[0])}
      {/* tail */}
      <group position={[0, 1.55, 13.0]}><mesh geometry={geo.fin} material={mats.tail} castShadow /></group>
      <group position={[0.6, 0.55, 15.6]}><mesh geometry={geo.hR} material={mats.white} /></group>
      <group position={[-0.6, 0.55, 15.6]}><mesh geometry={geo.hL} material={mats.white} /></group>
      {/* APU exhaust */}
      <mesh position={[0, 0.7, 21.75]} rotation={[Math.PI / 2, 0, 0]} material={mats.dark}><cylinderGeometry args={[0.12, 0.14, 0.3, 12]} /></mesh>
      {/* belly beacon */}
      <mesh position={[0, -2.05, 1.0]} material={mats.red} scale={1 + 2 * (s.beacon ?? 0)}><sphereGeometry args={[0.08, 8, 8]} /></mesh>
      {/* main and nose gear */}
      {s.gear > 0.02 && (
        <group>
          {[1, -1].map((sd) => (
            <group key={sd} position={[sd * 3.8, -2.0 - 1.8 * s.gear, -1.4]}>
              <mesh material={mats.metal} position={[0, 0.9 * s.gear, 0]}><cylinderGeometry args={[0.12, 0.12, 1.8 * s.gear, 8]} /></mesh>
              {[0.3, -0.3].map((dx) => <mesh key={dx} position={[sd * dx, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.dark}><cylinderGeometry args={[0.58, 0.58, 0.36, 18]} /></mesh>)}
            </group>
          ))}
          <group position={[0, -1.9 - 1.6 * s.gear, -12.4]}>
            <mesh material={mats.metal} position={[0, 0.8 * s.gear, 0]}><cylinderGeometry args={[0.09, 0.09, 1.6 * s.gear, 8]} /></mesh>
            {[0.18, -0.18].map((dx) => <mesh key={dx} position={[dx, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.dark}><cylinderGeometry args={[0.38, 0.38, 0.22, 16]} /></mesh>)}
          </group>
        </group>
      )}
    </group>
  );
};
