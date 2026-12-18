import React, { useMemo } from 'react';
import * as THREE from 'three';
import { T } from '../data';
import { poseAt, D, smooth, clamp } from './attitude';
import { usePtScale } from './World';

// Effects that live in world space and are pure functions of the incident clock t:
// engine smoke after the strike, the water sheet and foam at touchdown, people on the wings, rafts and the boats.

const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function puffTexture() {
  const S = 128, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d')!;
  for (let i = 0; i < 18; i++) {
    const a = rnd(i * 2.9 + 1) * Math.PI * 2, r = Math.sqrt(rnd(i * 4.3 + 2)) * S * 0.2;
    const x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r, R = S * (0.14 + rnd(i * 7.7) * 0.16);
    const gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }
  // round mask so no blob is clipped into a square edge
  g.globalCompositeOperation = 'destination-in';
  const m = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.6, 'rgba(0,0,0,0.8)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = m; g.fillRect(0, 0, S, S);
  return new THREE.CanvasTexture(c);
}
let PUFF: THREE.Texture | null = null;
const puff = () => (PUFF ??= puffTexture());

// body-frame point -> world at clock t
export function bodyToWorld(t: number, x: number, y: number, z: number) {
  const p = poseAt(t);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.pitch * D, p.yaw, p.roll * D, 'YXZ'));
  return new THREE.Vector3(x, y, z).applyQuaternion(q).add(new THREE.Vector3(p.x, p.y, p.z));
}

// ---------------- engine smoke ----------------
// After the strike both damaged engines trail thin grey smoke: heavy for the first seconds, then a faint wisp that
// fades. Particles have identity (birth time k·dt), so the trail stays put in the air while the jet flies on.
const SMOKE_BINS = [{ a0: 0, a1: 0.7, size: 4.5, op: 0.8 }, { a0: 0.7, a1: 2.6, size: 11, op: 0.55 }, { a0: 2.6, a1: 8, size: 22, op: 0.3 }];
export const EngineSmoke: React.FC<{ t: number; strength?: number }> = ({ t, strength = 1 }) => {
  const dt = 0.035, maxAge = 8, ks = usePtScale();
  const bins = useMemo(() => SMOKE_BINS.map((b) => {
    const n = Math.ceil((b.a1 - b.a0) / dt) * 2 + 4, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 4), 4));
    return { ...b, n, g };
  }), []);
  if (t < T.strike || t > T.touchdown + 2) return null;
  const inten = (tb: number) => { const s = tb - T.strike; if (s < 0) return 0; return s < 2.5 ? 1 : 0.14 + 0.86 * Math.exp(-(s - 2.5) / 9); };
  const wind = new THREE.Vector3(3.6, 0.3, 1.3); // 290° at 8 kt blows toward the east-south-east
  for (const b of bins) {
    const pos = b.g.getAttribute('position') as THREE.BufferAttribute, col = b.g.getAttribute('color') as THREE.BufferAttribute;
    let i = 0;
    const k0 = Math.ceil((t - b.a1) / dt), k1 = Math.floor((t - b.a0) / dt);
    for (let k = k0; k <= k1 && i < b.n - 1; k++) {
      const tb = k * dt, age = t - tb, I = inten(tb) * strength;
      for (const sd of [-1, 1]) {
        if (i >= b.n) break;
        const seed = k * 2 + (sd > 0 ? 1 : 0);
        if (I <= 0.01 || rnd(seed * 1.31) > 0.35 + 0.65 * I) { pos.setXYZ(i, 0, -1e5, 0); col.setXYZW(i, 0, 0, 0, 0); i++; continue; }
        const p = bodyToWorld(tb, sd * 5.75 + (rnd(seed) - 0.5) * 0.6, -2.25 + (rnd(seed * 2.1) - 0.5) * 0.6, -1.6);
        const spread = 0.8 + Math.sqrt(age) * 3.0;
        p.add(wind.clone().multiplyScalar(age)).add(new THREE.Vector3((rnd(seed * 3.3) - 0.5) * spread, (rnd(seed * 4.7) - 0.4) * spread, (rnd(seed * 5.9) - 0.5) * spread));
        const fade = clamp(1 - age / maxAge) * clamp(age / 0.08);
        const v = 0.24 + rnd(seed * 6.1) * 0.08 + clamp(age / 6) * 0.2; // dark grey near the engine, paler as it spreads
        pos.setXYZ(i, p.x, p.y, p.z); col.setXYZW(i, v, v, v * 1.02, b.op * fade * (0.4 + 0.6 * I));
        i++;
      }
    }
    for (; i < b.n; i++) { pos.setXYZ(i, 0, -1e5, 0); col.setXYZW(i, 0, 0, 0, 0); }
    pos.needsUpdate = true; col.needsUpdate = true;
  }
  return (
    <>
      {bins.map((b, j) => (
        <points key={j} geometry={b.g} frustumCulled={false} renderOrder={3}>
          <pointsMaterial map={puff()} size={b.size * ks} sizeAttenuation transparent depthWrite={false} vertexColors fog />
        </points>
      ))}
    </>
  );
};

// Brief orange flicker in both exhausts as the damaged cores surge (first ~3 s after the strike).
export const EngineFlicker: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const s = t - T.strike;
  if (s < 0 || s > 3.2) return null;
  return (
    <>
      {[-1, 1].map((sd) => {
        const f = rnd(frame * 1.7 + sd * 13), k = (1 - s / 3.2) * (f > 0.45 ? f : 0.1);
        const p = bodyToWorld(t, sd * 5.75, -2.25, -1.9);
        return (
          <sprite key={sd} position={p} scale={[2.2 + 2 * k, 2.2 + 2 * k, 1]} renderOrder={4}>
            <spriteMaterial map={puff()} color={new THREE.Color(1, 0.55, 0.18)} transparent opacity={0.85 * k} depthWrite={false} blending={THREE.AdditiveBlending} />
          </sprite>
        );
      })}
    </>
  );
};

// ---------------- touchdown: water sheets and foam ----------------
function streakTexture() {
  const W = 256, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(0,0,0,1)'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { // soft blotches of white water, denser and brighter low down
    const y = H * Math.pow(rnd(i * 3.3), 0.6), x = W * (0.06 + 0.88 * rnd(i * 1.9)), R = 6 + rnd(i * 2.7) * 22 * (y / H + 0.3);
    const a = (0.16 + rnd(i * 4.1) * 0.4) * (0.35 + 0.65 * (y / H));
    const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  for (let i = 0; i < 200; i++) { const x = W * (0.05 + 0.9 * rnd(i * 5.3)), y = H * Math.pow(rnd(i * 6.7), 1.4); g.fillStyle = `rgba(255,255,255,${0.15 + rnd(i) * 0.35})`; g.beginPath(); g.arc(x, y, 0.8 + rnd(i * 8.1) * 2.2, 0, Math.PI * 2); g.fill(); }
  // fade the top edge and both ends to black (alphaMap reads the colour) so the curtain has no hard border
  const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(0,0,0,0.95)'); v.addColorStop(0.3, 'rgba(0,0,0,0.15)'); v.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  for (const [x0, x1] of [[0, 0.15], [1, 0.85]]) { const hg = g.createLinearGradient(x0 * W, 0, x1 * W, 0); hg.addColorStop(0, 'rgba(0,0,0,1)'); hg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = hg; g.fillRect(0, 0, W, H); }
  return new THREE.CanvasTexture(c);
}
function foamTexture() {
  const S = 512, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1600; i++) {
    const x = rnd(i * 1.13) * S, y = rnd(i * 2.17) * S;
    const dx = (x - S / 2) / (S / 2), dy = (y - S / 2) / (S / 2), d = Math.sqrt(dx * dx + dy * dy);
    if (d > 1) continue;
    const a = (1 - d) * (0.25 + rnd(i * 3.7) * 0.5), R = 2 + rnd(i * 4.9) * 14;
    const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  return new THREE.CanvasTexture(c);
}
let STREAK: THREE.Texture | null = null, FOAM: THREE.Texture | null = null;

// A curved curtain of water thrown up along each side of the fuselage as it ploughs in, tail first.
function sheetGeometry(sd: number) {
  const NU = 24, NV = 10, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { pos.push(0, 0, 0); uv.push(i / NU, j / NV); }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.userData = { NU, NV, sd };
  return g;
}
export const TouchdownWater: React.FC<{ t: number }> = ({ t }) => {
  const te = t - T.touchdown;
  const geos = useMemo(() => [sheetGeometry(-1), sheetGeometry(1), sheetGeometry(0)], []);
  STREAK ??= streakTexture(); FOAM ??= foamTexture();
  if (te < -0.05) return null;
  const p = poseAt(t), yaw = p.yaw;
  const qY = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
  const base = new THREE.Vector3(p.x, 0, p.z);
  const sheets = te < 6 ? geos.map((g) => {
    const { NU, NV, sd } = g.userData as { NU: number; NV: number; sd: number };
    const arr = g.getAttribute('position') as THREE.BufferAttribute;
    const rise = 1 - Math.exp(-Math.max(0, te) * 6), fall = Math.exp(-Math.max(0, te - 0.6) * 0.9);
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
      const u = i / NU, v = j / NV;
      let x: number, z: number, H: number;
      if (sd === 0) { // rooster tail behind the aft fuselage: a fan opening backwards
        const a = (u - 0.5) * 1.6; x = Math.sin(a) * (3 + v * 9 * rise); z = 17 + te * 6 + Math.cos(a) * v * 10 * rise; H = 13 * rise * fall * (1 - Math.abs(u - 0.5) * 1.2);
      } else {
        const zz = -9 + u * 27; // from the wing root back to the tail
        const along = clamp((zz + 9) / 27);
        H = (5 + 9 * along) * rise * fall * (0.75 + 0.25 * Math.sin(u * 9 + te * 3));
        x = sd * (2.3 + v * (3 + 5 * along) * rise); z = zz + te * 4 * v;
      }
      const y = v * H - 4.9 * Math.max(0, te - 0.8) * Math.max(0, te - 0.8) * v * 0.5;
      const w = new THREE.Vector3(x, Math.max(0, y), z).applyQuaternion(qY).add(base);
      arr.setXYZ(i * (NV + 1) + j, w.x, w.y, w.z);
    }
    arr.needsUpdate = true; g.computeBoundingSphere();
    const op = clamp(te * 8) * clamp(1.15 - te / 4.5);
    return { g, op };
  }) : [];
  // foam: a long scar from the touchdown point to the airplane, fading over minutes, and a ring around the hull
  const td = poseAt(T.touchdown + 0.01), dx = p.x - td.x, dz = p.z - td.z, len = Math.hypot(dx, dz) + 60;
  const scarA = 0.85 * clamp(te * 3) * (0.35 + 0.65 * Math.exp(-te / 90));
  return (
    <>
      {sheets.map(({ g, op }, i) => (
        <mesh key={i} geometry={g} frustumCulled={false} renderOrder={5}>
          <meshBasicMaterial color="#e6ecef" alphaMap={STREAK!} transparent opacity={op * 0.95} side={THREE.DoubleSide} depthWrite={false} fog />
        </mesh>
      ))}
      <mesh position={[(p.x + td.x) / 2, 0.08, (p.z + td.z) / 2]} rotation={[-Math.PI / 2, 0, Math.atan2(-dx, -dz)]} renderOrder={1}>
        <planeGeometry args={[34, len]} />
        <meshBasicMaterial color="#cfd6d8" alphaMap={FOAM!} transparent opacity={scarA} depthWrite={false} fog />
      </mesh>
      <mesh position={[p.x, 0.1, p.z]} rotation={[-Math.PI / 2, 0, yaw]} renderOrder={1}>
        <planeGeometry args={[26, 52]} />
        <meshBasicMaterial color="#d4dadc" alphaMap={FOAM!} transparent opacity={0.6 * clamp(te * 2)} depthWrite={false} fog />
      </mesh>
    </>
  );
};

// ---------------- people on the wings, rafts at the front doors ----------------
// Generic small figures in dark winter clothes (distant, no faces). Counts are a picture of the evacuation, not data:
// doors open ~20 s after touchdown (NTSB §1.15.5), the wings fill, then people are taken off from ~15:34.
const COATS = ['#1d2228', '#2b2f36', '#3a3027', '#23292f', '#4a4038', '#2e3540', '#5b2f2a', '#20242a'];
export const People: React.FC<{ t: number }> = ({ t }) => {
  const sinceTD = t - T.touchdown;
  const spots = useMemo(() => {
    const out: { x: number; y: number; z: number; c: string; h: number; on: number; off: number }[] = [];
    for (let i = 0; i < 64; i++) { // wings, both sides, standing along the upper surface, more near the roots
      const sd = i % 2 ? 1 : -1, b = 1.6 + Math.pow(rnd(i * 3.1), 1.3) * 10.5;
      const zLE = -5.6 + Math.tan(27 * D) * b, c = 6.2 - (4.6 * b) / 16.2;
      out.push({ x: sd * (1.4 + b), y: -1.25 + Math.tan(5 * D) * b + 0.0022 * b * b + 0.35, z: zLE + c * (0.25 + rnd(i * 5.7) * 0.4), c: COATS[i % COATS.length], h: 1.55 + rnd(i * 7.3) * 0.3,
        on: 28 + rnd(i * 9.1) * 120, off: 200 + 180 + rnd(i * 11.3) * 900 });
    }
    for (let i = 0; i < 36; i++) { // in the two forward slide-rafts, sitting (shorter)
      const sd = i % 2 ? 1 : -1;
      out.push({ x: sd * (4.6 + (rnd(i * 2.3) - 0.5) * 2.2), y: -0.2, z: -10.6 + (rnd(i * 4.4) - 0.5) * 5.5, c: COATS[(i + 3) % COATS.length], h: 1.0,
        on: 25 + rnd(i * 6.6) * 80, off: 200 + 120 + rnd(i * 8.8) * 600 });
    }
    return out;
  }, []);
  if (sinceTD < 20) return null;
  return (
    <group>
      {spots.map((s, i) => (sinceTD > s.on && sinceTD < s.off ? (
        <group key={i} position={[s.x, s.y, s.z]}>
          <mesh position={[0, s.h * 0.45, 0]}><capsuleGeometry args={[0.24, s.h * 0.55, 3, 6]} /><meshStandardMaterial color={s.c} roughness={0.95} /></mesh>
          <mesh position={[0, s.h * 0.92, 0]}><sphereGeometry args={[0.13, 8, 6]} /><meshStandardMaterial color={rnd(i * 13) > 0.5 ? '#2a221d' : '#6b5546'} roughness={0.9} /></mesh>
        </group>
      ) : null))}
    </group>
  );
};
export const Rafts: React.FC<{ t: number }> = ({ t }) => {
  const sinceTD = t - T.touchdown;
  if (sinceTD < 22) return null;
  const inflate = smooth((sinceTD - 22) / 5);
  return (
    <group>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 4.4, -0.35, -10.6]} scale={[inflate, inflate, inflate]}>
          {/* slide-raft: a yellow inflatable ring with a grey floor, still attached at the door */}
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 2.1, 1]}><torusGeometry args={[1.35, 0.42, 10, 24]} /><meshStandardMaterial color="#e8b22c" roughness={0.6} /></mesh>
          <mesh position={[0, -0.15, 0]} scale={[1.35, 0.1, 2.9]}><sphereGeometry args={[1, 12, 6]} /><meshStandardMaterial color="#6a6a62" roughness={0.9} /></mesh>
          <mesh position={[-sd * 1.6, 0.9, 0]} rotation={[0, 0, sd * 0.55]}><boxGeometry args={[2.4, 0.5, 1.6]} /><meshStandardMaterial color="#d9a52a" roughness={0.6} /></mesh>
        </group>
      ))}
    </group>
  );
};

// ---------------- boats ----------------
// Generic commuter ferries (white, dark window band, no names), a red fire-department boat and Coast Guard boats.
// Arrival times after NTSB §1.15.6: first ferry ~15:34, six more by ~15:40, FDNY ~15:39, USCG ~15:48.
type BoatDef = { kind: 'ferry' | 'fire' | 'cg'; at: number; from: [number, number]; station: [number, number] };
const clock = (m: number, s = 0) => (15 - 15) * 3600 + (m - 24) * 60 + s;
export const BOATS: BoatDef[] = [
  { kind: 'ferry', at: clock(34, 0), from: [-900, -500], station: [-26, -8] },
  { kind: 'ferry', at: clock(35, 10), from: [-1100, 300], station: [24, -14] },
  { kind: 'ferry', at: clock(36, 0), from: [700, -900], station: [-30, 22] },
  { kind: 'ferry', at: clock(37, 0), from: [900, 400], station: [30, 18] },
  { kind: 'ferry', at: clock(38, 0), from: [-600, 1200], station: [-12, -46] },
  { kind: 'ferry', at: clock(39, 0), from: [1000, -300], station: [44, -30] },
  { kind: 'ferry', at: clock(40, 0), from: [-1300, -1000], station: [-50, 40] },
  { kind: 'fire', at: clock(39, 0), from: [1200, 1500], station: [14, 44] },
  { kind: 'cg', at: clock(48, 0), from: [600, 2000], station: [52, 6] },
  { kind: 'cg', at: clock(48, 30), from: [-400, 2200], station: [-56, 8] },
];
// where boat i is at clock t (world x/z, heading, speed 0..1), or null before it sets off
export function boatWorld(b: BoatDef, i: number, t: number) {
  const p = poseAt(t), qY = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.yaw, 0));
  const travel = 140 + i * 8, u = clamp((t - (b.at - travel)) / travel);
  if (u <= 0) return null;
  const st = new THREE.Vector3(b.station[0], 0, b.station[1]).applyQuaternion(qY).add(new THREE.Vector3(p.x, 0, p.z));
  const fx = b.from[0] + p.x, fz = b.from[1] + p.z, e = smooth(u);
  const x = fx + (st.x - fx) * e, z = fz + (st.z - fz) * e;
  const dirx = st.x - fx, dirz = st.z - fz;
  const head = u < 0.97 ? Math.atan2(-dirx, -dirz) : Math.atan2(-(p.x - x), -(p.z - z)) * 0.6 + Math.atan2(-dirx, -dirz) * 0.4;
  return { x, z, head, speed: u < 1 ? 1 - smooth((u - 0.75) / 0.25) : 0 };
}
const BoatMesh: React.FC<{ kind: BoatDef['kind'] }> = ({ kind }) => {
  const L = kind === 'ferry' ? 30 : kind === 'fire' ? 20 : 14, W = kind === 'ferry' ? 9 : 6, hull = kind === 'fire' ? '#b3261e' : kind === 'cg' ? '#e9ebec' : '#eef0f1';
  const hullGeo = useMemo(() => {
    const sh = new THREE.Shape(); // plan view: pointed bow toward −z
    sh.moveTo(-W / 2, L / 2); sh.lineTo(W / 2, L / 2); sh.lineTo(W / 2, -L * 0.2); sh.quadraticCurveTo(W / 2, -L * 0.42, 0, -L / 2); sh.quadraticCurveTo(-W / 2, -L * 0.42, -W / 2, -L * 0.2); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, 2.0, 0);
    return g;
  }, [L, W]);
  const deck = kind === 'fire' ? '#d0d0cc' : '#f2f3f3', glass = '#151c23';
  return (
    <group>
      <mesh geometry={hullGeo}><meshStandardMaterial color={hull} roughness={0.5} metalness={0.1} /></mesh>
      {/* dark boot-top at the waterline and a rub rail */}
      <mesh position={[0, 0.15, 0]} scale={[W * 0.5, 0.35, L * 0.47]}><boxGeometry args={[2, 1, 2]} /><meshStandardMaterial color={kind === 'ferry' ? '#1f2a3a' : '#3a2a28'} roughness={0.7} /></mesh>
      <mesh position={[0, 2.05, 0]} scale={[W * 0.5 + 0.05, 0.12, L * 0.47]}><boxGeometry args={[2, 1, 2]} /><meshStandardMaterial color="#2b3036" roughness={0.6} /></mesh>
      {kind === 'cg' && <mesh position={[W / 2 + 0.02, 1.2, -L * 0.15]}><boxGeometry args={[0.05, 1.4, 1.2]} /><meshStandardMaterial color="#d8562a" /></mesh>}
      {/* main cabin with a continuous window band, upper deck, wheelhouse; railings as thin dark lines */}
      <mesh position={[0, 3.3, L * 0.04]}><boxGeometry args={[W * 0.9, 2.4, L * 0.66]} /><meshStandardMaterial color={deck} roughness={0.45} /></mesh>
      <mesh position={[0, 3.45, L * 0.04]}><boxGeometry args={[W * 0.92, 1.0, L * 0.64]} /><meshStandardMaterial color={glass} roughness={0.15} metalness={0.5} /></mesh>
      {[...Array(8)].map((_, i) => <mesh key={i} position={[0, 3.45, L * 0.04 - L * 0.3 + (i * L * 0.6) / 7]}><boxGeometry args={[W * 0.93, 1.02, 0.18]} /><meshStandardMaterial color={deck} /></mesh>)}
      <mesh position={[0, 4.6, L * 0.04]}><boxGeometry args={[W * 0.95, 0.15, L * 0.7]} /><meshStandardMaterial color="#8d9399" roughness={0.6} /></mesh>
      {kind === 'ferry' && <mesh position={[0, 5.3, L * 0.14]}><boxGeometry args={[W * 0.86, 1.3, L * 0.34]} /><meshStandardMaterial color={deck} roughness={0.45} /></mesh>}
      <mesh position={[0, kind === 'ferry' ? 6.3 : 5.3, -L * 0.1]}><boxGeometry args={[W * 0.5, 1.6, L * 0.16]} /><meshStandardMaterial color={deck} roughness={0.45} /></mesh>
      <mesh position={[0, kind === 'ferry' ? 6.5 : 5.5, -L * 0.1]}><boxGeometry args={[W * 0.52, 0.6, L * 0.17]} /><meshStandardMaterial color={glass} roughness={0.15} metalness={0.5} /></mesh>
      <mesh position={[0, kind === 'ferry' ? 7.6 : 6.6, -L * 0.08]}><cylinderGeometry args={[0.06, 0.06, 2.2, 6]} /><meshStandardMaterial color="#444" /></mesh>
      {kind === 'fire' && <mesh position={[0, 6.6, L * 0.15]}><cylinderGeometry args={[0.25, 0.3, 1.6, 8]} /><meshStandardMaterial color="#b3261e" /></mesh>}
    </group>
  );
};
export const Boats: React.FC<{ t: number }> = ({ t }) => {
  STREAK ??= streakTexture(); FOAM ??= foamTexture();
  return (
    <group>
      {BOATS.map((b, i) => {
        const w = boatWorld(b, i, t);
        if (!w) return null;
        const { x, z, head, speed } = w;
        const bob = Math.sin(t * 1.1 + i) * 0.15;
        return (
          <group key={i}>
            <group position={[x, bob, z]} rotation={[Math.sin(t * 0.9 + i) * 0.01, head, Math.sin(t * 0.7 + i * 2) * 0.015]}><BoatMesh kind={b.kind} /></group>
            {speed > 0.05 && (
              <mesh position={[x - Math.sin(head) * -40, 0.09, z - Math.cos(head) * -40]} rotation={[-Math.PI / 2, 0, head]} renderOrder={1}>
                <planeGeometry args={[14, 80]} />
                <meshBasicMaterial color="#d6dcde" alphaMap={FOAM!} transparent opacity={0.7 * speed} depthWrite={false} fog />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
};
