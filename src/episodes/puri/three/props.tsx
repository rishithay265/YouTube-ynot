import React, { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  Stage3D, LampLight, SearchLight, Glow, Dust, ContactShadow, Block, Panel, Floor, Copies,
  boxGeo, camPath, handheld, flicker, mat, rng, TILE,
  type Copy, type MatName, type MatOpt, type V3,
} from './base';

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Puri film: the props. Locks, keys, containers, lamps, coins, balance, papers, ornaments, radar, repair parts.
// Units: metres, seconds, degrees in props. Everything is a pure function of its props. Each prop is a handful of merged
// meshes (one per material), so a scene can hold many. All meshes cast and receive shadows (free when shadows are off).
// API reference: KIT.md, section "3D props".
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const DEG = Math.PI / 180;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (e0: number, e1: number, x: number) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
type GroupProps = { position?: V3; rotation?: V3; scale?: number | V3 };

// ── geometry kit: small generators whose results are merged into one mesh per material ───────────────────────────────
type G = THREE.BufferGeometry;
const geos = new Map<string, G>();
const once = (key: string, make: () => G): G => { let g = geos.get(key); if (!g) { g = make(); geos.set(key, g); } return g; };

/** One piece of a merged mesh: geometry, place, turn (radians), scale (negative mirrors), brightness or colour factor. */
type Part = { g: G; p?: V3; r?: V3; s?: number | V3; c?: number | V3 };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3();
function bake(parts: Part[]): G {
  const list = parts.map(({ g: src, p = [0, 0, 0], r = [0, 0, 0], s = 1, c = 1 }) => {
    const g = src.index ? src.toNonIndexed() : src.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    g.clearGroups();
    const n = g.attributes.position.count;
    if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    const f: V3 = typeof c === 'number' ? [c, c, c] : c, col = g.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) col.setXYZ(i, col.getX(i) * f[0], col.getY(i) * f[1], col.getZ(i) * f[2]);
    const sc: V3 = typeof s === 'number' ? [s, s, s] : s;
    g.applyMatrix4(_m.compose(_v.set(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...sc)));
    if (sc[0] * sc[1] * sc[2] < 0) for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) {
      // a mirrored piece must have its triangles turned round again
      const w = a.itemSize, d = a.array as Float32Array;
      for (let i = 0; i < n; i += 3) for (let k = 0; k < w; k++) { const x = d[(i + 1) * w + k]; d[(i + 1) * w + k] = d[(i + 2) * w + k]; d[(i + 2) * w + k] = x; }
    }
    return g;
  });
  return mergeGeometries(list, false)!;
}
const build = (key: string, parts: () => Part[]) => once(key, () => bake(parts()));

type GO = {
  /** texture density (2 = pattern half as large) */ k?: number;
  /** how much lighter rubbed edges are (0 = none) */ wear?: number;
  seg?: number; seed?: number; crease?: number; grain?: 'x' | 'y' | 'z';
};
const flat = (g: G) => (g.index ? g.toNonIndexed() : g);
function shade(g: G, f: (p: THREE.Vector3, n: THREE.Vector3) => number): G {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, c = new Float32Array(p.count * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const v = f(a.fromBufferAttribute(p, i), b.fromBufferAttribute(n, i)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
/** UVs by projection along the main axis of each triangle, in metres / tile. */
function boxUV(g: G, m: MatName, k = 1, seed = 0, grain: 'x' | 'y' | 'z' = 'x'): G {
  const p = g.attributes.position as THREE.BufferAttribute, uv = new Float32Array(p.count * 2), [tu, tv] = TILE[m];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), r = rng(seed * 733 + 5), ou = r() * 3, ov = r() * 3, gi = 'xyz'.indexOf(grain);
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);
    const n = [Math.abs(b.x), Math.abs(b.y), Math.abs(b.z)], ax = n[2] >= n[0] && n[2] >= n[1] ? 2 : n[1] >= n[0] ? 1 : 0;
    let u = ax === 0 ? 2 : 0, v = ax === 1 ? 2 : 1;
    if (v === gi) [u, v] = [v, u];
    for (let j = 0; j < 3; j++) { const q = [p.getX(i + j), p.getY(i + j), p.getZ(i + j)]; uv[(i + j) * 2] = (q[u] * k) / tu + ou; uv[(i + j) * 2 + 1] = (q[v] * k) / tv + ov; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
const scaleUV = (g: G, su: number, sv: number) => { const u = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * su, u.getY(i) * sv); return g; };
const wearOf = (n: THREE.Vector3) => clamp01((1 - Math.max(Math.abs(n.x), Math.abs(n.y), Math.abs(n.z))) / 0.25);
/** box with rounded, rubbed edges */
const bx = (w: number, h: number, d: number, m: MatName, r = 0.003, o: GO = {}): G => {
  const k = o.k ?? 1, g = flat(boxGeo(w, h, d, m, { r, seed: o.seed, grain: o.grain, tile: [TILE[m][0] / k, TILE[m][1] / k] })).clone();
  return shade(g, (_, n) => 1 + (o.wear ?? 0.35) * wearOf(n));
};
/** plate cut from a 2D outline, bevelled, centred on z = 0 */
const ex = (shape: THREE.Shape, depth: number, bevel: number, m: MatName, o: GO = {}): G => {
  const b = Math.min(bevel, depth / 2 - 1e-5);
  let g: G = new THREE.ExtrudeGeometry(shape, { depth: Math.max(1e-5, depth - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: o.seg ?? 20 });
  g.translate(0, 0, -(depth - 2 * b) / 2);
  g = toCreasedNormals(flat(g), (o.crease ?? 34) * DEG);
  boxUV(g, m, o.k, o.seed, o.grain);
  return shade(g, (_, n) => 1 + (o.wear ?? 0.35) * (1 - Math.abs(Math.abs(n.z) - 0.6) / 0.6 > 0 ? 1 - Math.abs(Math.abs(n.z) - 0.6) / 0.6 : 0));
};
/** turned piece: profile as [radius, y] from bottom to top, around Y */
const lt = (prof: [number, number][], m: MatName, o: GO = {}): G => {
  const g0 = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-6), y)), o.seg ?? 32);
  let len = 0, R = 0;
  prof.forEach(([r, y], i) => { R = Math.max(R, r); if (i) len += Math.hypot(r - prof[i - 1][0], y - prof[i - 1][1]); });
  const k = o.k ?? 1;
  scaleUV(g0, Math.max(1, Math.round((2 * Math.PI * R * k) / TILE[m][0])), (len * k) / TILE[m][1]);
  return shade(toCreasedNormals(flat(g0), (o.crease ?? 32) * DEG), () => 1);
};
/** cylinder with softened rims */
const cy = (rt: number, rb: number, h: number, m: MatName, o: GO & { b?: number } = {}): G => {
  const b = Math.min(o.b ?? 0.0015, h / 2.2, rt, rb);
  return lt([[0, -h / 2], [rb - b, -h / 2], [rb - b * 0.3, -h / 2 + b * 0.3], [rb, -h / 2 + b], [rt, h / 2 - b], [rt - b * 0.3, h / 2 - b * 0.3], [rt - b, h / 2], [0, h / 2]], m, o);
};
/** round bar along a path */
const tb = (pts: V3[] | THREE.Curve<THREE.Vector3>, r: number, m: MatName, o: GO & { rs?: number; closed?: boolean } = {}): G => {
  const c = Array.isArray(pts) ? new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), !!o.closed, 'centripetal') : pts;
  const g = new THREE.TubeGeometry(c, o.seg ?? 32, r, o.rs ?? 10, !!o.closed), k = o.k ?? 1;
  scaleUV(g, Math.max(0.05, (c.getLength() * k) / TILE[m][0]), Math.max(0.12, (2 * Math.PI * r * k) / TILE[m][1]));
  return flat(g);
};
const ball = (r: number, m: MatName, o: GO = {}): G => {
  const seg = o.seg ?? 16, g = new THREE.SphereGeometry(r, seg, Math.max(5, Math.round(seg * 0.6))), k = o.k ?? 1;
  return flat(scaleUV(g, Math.max(0.1, (6.28 * r * k) / TILE[m][0]), Math.max(0.05, (3.14 * r * k) / TILE[m][1])));
};
const dome = (r: number, m: MatName, o: GO = {}): G => { // half ball standing on z = 0, facing +Z (rivets, nail heads)
  const seg = o.seg ?? 10, g = new THREE.SphereGeometry(r, seg, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  return shade(flat(scaleUV(g, 0.3, 0.1).rotateX(Math.PI / 2).scale(1, 1, 0.62)), (_, n) => 0.75 + 0.75 * clamp01(n.z));
};
const ring = (R: number, r: number, m: MatName, o: GO & { arc?: number; rs?: number } = {}): G => { // in the XY plane
  const g = new THREE.TorusGeometry(R, r, o.rs ?? 8, o.seg ?? 32, o.arc ?? Math.PI * 2), k = o.k ?? 1;
  return flat(scaleUV(g, Math.max(0.2, (6.28 * R * k) / TILE[m][0]), Math.max(0.1, (6.28 * r * k) / TILE[m][1])));
};
/** moves vertices, then recomputes normals */
const warp = (g0: G, f: (v: THREE.Vector3) => void, crease = 40): G => {
  const g = flat(g0).clone(), p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { f(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); }
  p.needsUpdate = true;
  const out = toCreasedNormals(g, crease * DEG);
  return out;
};
const poly = (pts: [number, number][]) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
const roundRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
};
const circle = (r: number, x = 0, y = 0) => { const s = new THREE.Shape(); s.absarc(x, y, r, 0, Math.PI * 2, false); return s; };
// smooth 3D wobble, about -1..1 (cheap sum of sines, seeded)
const wob = (x: number, y: number, z: number, seed = 0) =>
  (Math.sin(x * 1.7 + y * 2.3 + seed * 1.3) + Math.sin(y * 1.9 - z * 2.7 + seed * 2.1) + Math.sin(z * 2.1 + x * 3.1 + seed * 0.7) + 0.5 * Math.sin(x * 5.3 - z * 4.1 + seed) + 0.5 * Math.sin(y * 6.1 + x * 4.7 + seed * 3)) / 3.4;

// ── materials: the base recipes plus per-vertex wear, and a few painted ones of our own ──────────────────────────────
const pmats = new Map<string, THREE.Material>();
/** base material that also reads the wear baked into our geometry */
function pm(name: MatName, o: MatOpt = {}): THREE.Material {
  if (name.startsWith('velvet')) return mat(name, o);
  const key = `${name}|${JSON.stringify(o)}`, hit = pmats.get(key);
  if (hit) return hit;
  const b = mat(name, o);
  const m = new THREE.MeshStandardMaterial({
    map: b.map, normalMap: b.normalMap, roughnessMap: b.roughnessMap, metalnessMap: b.metalnessMap, aoMap: b.aoMap,
    roughness: b.roughness, metalness: b.metalness, envMapIntensity: b.envMapIntensity, color: b.color.clone(), vertexColors: true,
  });
  m.normalScale.copy(b.normalScale);
  const calm = name === 'iron' ? '0.62' : '0.0'; // small forged things: calm the orange rust freckles
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${name === 'teak' ? 'diffuseColor.rgb *= pow(clamp(dot(sampledDiffuseColor.rgb, vec3(0.3, 0.6, 0.1)) / 0.095, 0.2, 4.0), -0.42);' : '' /* finer, calmer grain on furniture */}
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.4, 0.45, 0.15))) * vec3(1.06, 1.0, 0.95), ${calm});`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * texelRoughness.b;')
      .replace('#include <aomap_fragment>', THREE.ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r', 'texelRoughness.r'));
  };
  m.customProgramCacheKey = () => `puri-prop${calm}${name === 'teak'}`;
  pmats.set(key, m);
  return m;
}
const plain = (key: string, make: () => THREE.Material) => { let m = pmats.get(key); if (!m) { m = make(); pmats.set(key, m); } return m; };
/** plain coloured material (thread, soot, glass): colour, roughness, metalness */
const paint = (color: string, rough = 0.8, metal = 0, side: THREE.Side = THREE.FrontSide) =>
  plain(`paint|${color}|${rough}|${metal}|${side}`, () => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, side, vertexColors: true }));
const HOLE = () => plain('hole', () => new THREE.MeshBasicMaterial({ color: '#040302' }));

type Ctx = CanvasRenderingContext2D;
function canvasMap(key: string, W: number, H: number, draw: (g: Ctx, W: number, H: number) => void, wrap = true): THREE.CanvasTexture {
  const k = `tex|${key}`, hit = pmats.get(k) as unknown as THREE.CanvasTexture | undefined;
  if (hit) return hit;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  draw(c.getContext('2d')!, W, H);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  pmats.set(k, t as unknown as THREE.Material);
  return t;
}
/** soft blotches over the whole canvas; wraps round the edges */
const blotch = (g: Ctx, W: number, H: number, r: () => number, n: number, rad: [number, number], col: (a: number) => string, a: [number, number]) => {
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, q = mix(rad[0], rad[1], r() * r()), al = mix(a[0], a[1], r());
    for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) {
      if (x + ox + q < 0 || x + ox - q > W || y + oy + q < 0 || y + oy - q > H) continue;
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q);
      gr.addColorStop(0, col(al)); gr.addColorStop(1, col(0));
      g.fillStyle = gr; g.fillRect(x + ox - q, y + oy - q, q * 2, q * 2);
    }
  }
};
/** rows of pen strokes that look like handwriting from a distance but spell nothing */
const scribble = (g: Ctx, x: number, y: number, w: number, size: number, r: () => number, color: string) => {
  g.strokeStyle = color; g.lineCap = 'round'; g.lineJoin = 'round';
  let cx = x;
  while (cx < x + w) {
    const word = size * (1.2 + r() * 3.2), end = Math.min(x + w, cx + word);
    g.lineWidth = size * (0.09 + r() * 0.05); g.beginPath(); g.moveTo(cx, y);
    while (cx < end) { const s = size * (0.24 + r() * 0.3); g.quadraticCurveTo(cx + s * r(), y - size * (r() * 0.9 - 0.1), cx + s, y - size * (r() - 0.5) * 0.3); cx += s; }
    g.stroke();
    cx += size * (0.4 + r() * 0.5);
  }
};

/** All our meshes: cast and receive shadows. */
const Me: React.FC<{ g: G; m: THREE.Material } & GroupProps & { order?: number; noCast?: boolean }> = ({ g, m, order, noCast, ...rest }) => (
  <mesh geometry={g} material={m} castShadow={!noCast} receiveShadow renderOrder={order} {...rest} />
);

// ── glowing streaks (sparks, radar waves): camera-facing ribbons with a colour per end, drawn additively ─────────────
export type Streak = { a: V3; b: V3; ca: V3; cb: V3; w: number };
const streakMat = () => plain('streak', () => new THREE.ShaderMaterial({
  vertexShader: `attribute vec3 other; attribute vec3 col; attribute vec2 ew; varying vec3 vC; varying float vS;
    void main(){ vec4 p = modelViewMatrix * vec4(position,1.0), q = modelViewMatrix * vec4(other,1.0);
      vec2 d = (q.xy - p.xy); float l = length(d); d = l > 1e-7 ? d / l : vec2(1.0,0.0); d *= ew.y;
      vec2 n = vec2(-d.y, d.x);
      p.xy += n * ew.x; vC = col; vS = sign(ew.x); gl_Position = projectionMatrix * p; }`,
  fragmentShader: 'varying vec3 vC; varying float vS; void main(){ float e = 1.0 - abs(vS); gl_FragColor = vec4(vC * (e * e * (3.0 - 2.0 * e)), 1.0); }',
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
}));
/** Additive glowing line pieces; w = width in metres, colours 0..1 display values. */
export const Streaks: React.FC<{ items: Streak[] }> = ({ items }) => {
  const g = new THREE.BufferGeometry(), n = items.length, pos = new Float32Array(n * 18), oth = new Float32Array(n * 18), col = new Float32Array(n * 18), ew = new Float32Array(n * 12);
  // six vertices each; ew = signed half width, end sign
  items.forEach((s, i) => {
    const V: [V3, V3, V3, number, number][] = [[s.a, s.b, s.ca, 1, 1], [s.a, s.b, s.ca, -1, 1], [s.b, s.a, s.cb, 1, -1], [s.b, s.a, s.cb, 1, -1], [s.a, s.b, s.ca, -1, 1], [s.b, s.a, s.cb, -1, -1]];
    V.forEach(([p, o, c, side, end], j) => { const k = (i * 6 + j) * 3; pos.set(p, k); oth.set(o, k); col.set(c, k); ew.set([(side * s.w) / 2, end], (i * 6 + j) * 2); });
  });
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('other', new THREE.BufferAttribute(oth, 3));
  g.setAttribute('col', new THREE.BufferAttribute(col, 3)); g.setAttribute('ew', new THREE.BufferAttribute(ew, 2));
  return n ? <mesh geometry={g} material={streakMat()} frustumCulled={false} renderOrder={19} /> : null;
};

// ── 6. sparks ────────────────────────────────────────────────────────────────────────────────────────────────────────
export type CutSparksProps = {
  /** point the sparks leave from */ pos?: V3;
  /** progress 0..1 of one burst (nothing is drawn at 0 and at 1) */ p: number;
  /** main direction of the jet (default forward, to the right and slightly up) */ dir?: V3;
  /** number of sparks (default 90) */ count?: number;
  /** seconds that p 0..1 stands for: sets how far the sparks fly (default 0.9) */ dur?: number;
  /** size multiplier for speed and spread (default 1 = sparks fly about 40 cm) */ size?: number;
  seed?: number;
};
/** A short burst of cutting sparks. */
export const CutSparks: React.FC<CutSparksProps> = ({ pos = [0, 0, 0], p, dir = [0.5, 0.25, 0.8], count = 90, dur = 0.9, size = 1, seed = 1 }) => {
  if (p <= 0 || p >= 1) return null;
  const r = rng(seed * 401 + 11), d = new THREE.Vector3(...dir).normalize(), items: Streak[] = [], T = p * dur;
  for (let i = 0; i < count; i++) {
    const born = r() * 0.5 * dur, life = (0.12 + r() * r() * 0.5) * dur, a = r() * 6.283, sp = r(), v = (0.6 + r() * 1.9) * size, w = 0.0011 + r() * 0.0013, up = r() * 2 - 1;
    const age = T - born;
    if (age <= 0 || age >= life) continue;
    const vel = new THREE.Vector3(Math.cos(a) * sp * 0.75, Math.sin(a) * sp * 0.75, up * 0.35).add(d).normalize().multiplyScalar(v);
    const at = (s: number): V3 => { const k = (1 - Math.exp(-2.6 * s)) / 2.6; return [pos[0] + vel.x * k, pos[1] + vel.y * k - 4.9 * s * s * 0.8, pos[2] + vel.z * k]; };
    const u = age / life, heat = 1 - u, b = Math.min(1, heat * 1.8);
    const c: V3 = [b, b * (0.35 + 0.6 * heat), b * (0.05 + 0.6 * heat * heat)];
    items.push({ a: at(Math.max(0, age - 0.02 - 0.012 * v)), b: at(age), ca: [c[0] * 0.15, c[1] * 0.06, 0], cb: c, w: w * (0.6 + 0.6 * heat) * Math.sqrt(size) });
  }
  const f = Math.sin(Math.min(1, p / 0.6) * Math.PI) * (0.75 + 0.25 * Math.sin(p * 97));
  return (
    <>
      <Streaks items={items} />
      {f > 0.01 && <Glow pos={pos} size={0.16 * size * (0.8 + 0.3 * f)} color="#ffb45a" opacity={f} />}
      {f > 0.01 && <Glow pos={pos} size={0.045 * size} color="#fff3d8" opacity={f} />}
    </>
  );
};

// ── 1. padlocks ──────────────────────────────────────────────────────────────────────────────────────────────────────
export type Metal = 'iron' | 'brass';
type LockDims = { w: number; h: number; d: number; leg: number; r: number; rise: number; hole: number; face: number };
/** Sizes in metres. w, h, d = body; leg = half distance between the shackle legs; r = bar radius; rise = straight leg above
 *  the body; hole = height of the keyhole relative to the body centre; face = front surface at the keyhole (z). */
export const LOCK: Record<'antique' | 'modern', LockDims> = {
  antique: { w: 0.112, h: 0.138, d: 0.046, leg: 0.035, r: 0.0094, rise: 0.042, hole: -0.012, face: 0.0305 },
  modern: { w: 0.074, h: 0.066, d: 0.031, leg: 0.0235, r: 0.0056, rise: 0.026, hole: -0.006, face: 0.0185 },
};
const hangY = (k: LockDims) => k.h / 2 + k.rise + k.leg - k.r; // inside top of the shackle above the body centre
const cutY = (k: LockDims) => k.h / 2 + k.rise * 0.42;
/** Where the keyhole is, relative to the Padlock's position (for hold 'shackle', no sway): put a Key there. */
export const keyholeAt = (style: 'antique' | 'modern' = 'antique'): V3 => [0, LOCK[style].hole - hangY(LOCK[style]), LOCK[style].face];
/** Height of a hanging padlock from the bar down to its lowest point. */
export const lockLength = (style: 'antique' | 'modern' = 'antique') => hangY(LOCK[style]) + LOCK[style].h / 2;

const bodyShape = (w: number, h: number) => {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + 0.012, y); s.lineTo(x - 0.012, y); s.quadraticCurveTo(x, y, x, y - 0.014);
  s.lineTo(x * 0.99, -y * 0.08); s.bezierCurveTo(x * 0.98, -y * 0.62, x * 0.55, -y, 0, -y);
  s.bezierCurveTo(-x * 0.55, -y, -x * 0.98, -y * 0.62, -x * 0.99, -y * 0.08); s.lineTo(-x, y - 0.014); s.quadraticCurveTo(-x, y, -x + 0.012, y);
  return s;
};
const antiqueBody = (m: MatName) => build(`lockA|${m}`, () => {
  const k = LOCK.antique, z = k.d / 2, out: Part[] = [];
  out.push({ g: ex(bodyShape(k.w, k.h), k.d, 0.007, m, { k: 1.3, wear: 0.5, seg: 14 }) });
  out.push({ g: ex(bodyShape(k.w * 0.83, k.h * 0.84), 0.006, 0.0016, m, { k: 1.5, wear: 0.6, seg: 14, seed: 2 }), p: [0, -0.0005, z + 0.0008], c: 0.86 });
  out.push({ g: ex(bodyShape(k.w * 0.83, k.h * 0.84), 0.006, 0.0016, m, { k: 1.5, wear: 0.6, seg: 14, seed: 3 }), p: [0, -0.0005, -z - 0.0008], c: 0.86 });
  // collars round the legs
  for (const sx of [-1, 1]) out.push({ g: lt([[k.r, -0.004], [k.r + 0.006, -0.004], [k.r + 0.0065, 0], [k.r + 0.005, 0.004], [k.r + 0.003, 0.0052], [k.r + 0.0003, 0.0055]], m, { k: 2 }), p: [sx * k.leg, k.h / 2 + 0.0035, 0] });
  // rivets along the edge of the front plate
  const pts = bodyShape(k.w * 0.7, k.h * 0.74).getSpacedPoints(14).slice(0, 14);
  for (const f of [1, -1]) for (const q of pts) out.push({ g: dome(0.0033, m), p: [q.x, q.y, f * (z + 0.0036)], r: [0, f > 0 ? 0 : Math.PI, 0], c: 1.15 });
  // side seams: two bands that run round the body
  return out;
});
const antiqueTrim = (m: MatName) => build(`lockAt|${m}`, () => {
  const k = LOCK.antique, z = k.d / 2 + 0.0036, y = k.hole;
  const lid = new THREE.Shape(); lid.absarc(0, 0, 0.0085, Math.PI * 0.12, Math.PI * 0.88, true); lid.lineTo(-0.0038, 0.021); lid.absarc(0, 0.0225, 0.0042, Math.PI * 0.9, Math.PI * 0.1, true); lid.closePath();
  return [
    { g: lt([[0, 0], [0.0215, 0], [0.0218, 0.0012], [0.0205, 0.0028], [0.0182, 0.003], [0.0172, 0.0018], [0.0125, 0.0018], [0.0112, 0.0034], [0, 0.0036]], m, { k: 2 }), p: [0, y, z], r: [Math.PI / 2, 0, 0] },
    { g: ex(lid, 0.0024, 0.0008, m, { k: 3, wear: 0.5 }), p: [0.0125, y + 0.0265, z + 0.0045], r: [0, 0, 2.15] },
    { g: dome(0.003, m), p: [-0.0063, y + 0.0143, z + 0.0055] },
    ...[0, 1, 2].map((i): Part => ({ g: dome(0.0016, m, { seg: 8 }), p: [Math.cos(i * 2.094 - 0.5) * 0.0193, y + Math.sin(i * 2.094 - 0.5) * 0.0193, z + 0.0026] })),
  ];
});
const holeGeo = (s: number) => build(`hole|${s}`, () => {
  const h = new THREE.Shape(); h.absarc(0, 0.0035, 0.0044, -Math.PI * 0.32, Math.PI * 1.32, false); h.lineTo(-0.0026, -0.0095); h.lineTo(0.0026, -0.0095); h.closePath();
  return [{ g: flat(new THREE.ShapeGeometry(h, 16)), s }];
});
const modernBody = (m: MatName) => build(`lockM|${m}`, () => {
  const k = LOCK.modern, n = 6, lh = k.h / n;
  const out: Part[] = [{ g: ex(roundRect(k.w - 0.002, k.h - 0.002, 0.007), k.d - 0.002, 0.003, m, { k: 2 }), c: 0.3 }];
  // plates pressed together, one above the other
  for (let i = 0; i < n; i++) out.push({ g: bx(k.w, lh * 0.93, k.d, m, 0.0016, { k: 2, seed: i + 1, wear: 0.4 }), p: [0, (i - (n - 1) / 2) * lh, 0], c: 0.97 + (i % 2) * 0.06 });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) out.push({ g: dome(0.0034, m), p: [sx * (k.w / 2 - 0.0085), sy * (k.h / 2 - 0.0085), k.d / 2] });
  out.push({ g: lt([[0, 0], [0.0125, 0], [0.0125, 0.0018], [0.0115, 0.0026], [0.0095, 0.0026], [0.009, 0.0016], [0, 0.0016]], m, { k: 2 }), p: [0, k.hole, k.d / 2 - 0.0002], r: [Math.PI / 2, 0, 0] });
  return out;
});
// The bar: free end at -X, captive end at +X, heights relative to the body centre. part: whole, or the pieces left by a cut.
const shackleGeo = (style: 'antique' | 'modern', part: 'whole' | 'top' | 'stubL' | 'stubR', m: MatName) => build(`shackle|${style}|${part}|${m}`, () => {
  const k = LOCK[style], top = k.h / 2, cy0 = top + k.rise, yc = cutY(k), gap = 0.0016;
  const u = (y0: number, y1: number): V3[] => {
    const a: V3[] = [];
    for (let i = 0; i <= 3; i++) a.push([-k.leg, mix(y0, cy0, i / 3), 0]);
    for (let i = 1; i < 12; i++) { const q = Math.PI * (1 - i / 12); a.push([Math.cos(q) * k.leg, cy0 + Math.sin(q) * k.leg, 0]); }
    for (let i = 0; i <= 3; i++) a.push([k.leg, mix(cy0, y1, i / 3), 0]);
    return a;
  };
  const cap = (x: number, y: number, up: boolean): Part => ({ g: flat(scaleUV(new THREE.CircleGeometry(k.r * 1.01, 16), 0.05, 0.05)), p: [x, y, 0], r: [up ? -Math.PI / 2 : Math.PI / 2, 0, 0], c: 3.2 });
  const leg = (x: number, y0: number, y1: number): Part => ({ g: tb([[x, y0, 0], [x, (y0 + y1) / 2, 0], [x, y1, 0]], k.r, m, { seg: 4, rs: 16, k: 2 }) });
  if (part === 'whole') return [{ g: tb(u(top - 0.02, top - k.h * 0.6), k.r, m, { seg: 60, rs: 16, k: 2 }) }, { ...cap(-k.leg, top - 0.02, false), c: 0.8 }];
  if (part === 'top') return [{ g: tb(u(yc + gap, yc + gap), k.r, m, { seg: 52, rs: 16, k: 2 }) }, cap(-k.leg, yc + gap, false), cap(k.leg, yc + gap, false)];
  return part === 'stubL' ? [leg(-k.leg, top - 0.02, yc - gap), cap(-k.leg, yc - gap, true)] : [leg(k.leg, top - k.h * 0.6, yc - gap), cap(k.leg, yc - gap, true)];
});
const lacGeo = (seed: number, R = 0.0175) => once(`lacblob|${seed}|${R}`, () => {
  const q = R / 0.0175;
  const g = lt([[0, 0.0034], [0.0095, 0.0034], [0.0102, 0.0036], [0.0108, 0.0052], [0.0128, 0.0062], [0.0152, 0.0052], [0.0172, 0.0024], [0.0176, 0]].map(([a, b]) => [a * q, b * q]).reverse() as [number, number][], 'lac', { k: 1.6, seg: 44, crease: 60 });
  return warp(g, (v) => {
    const a = Math.atan2(v.z, v.x), rr = Math.hypot(v.x, v.z) / R, w = rr > 0.66 ? 1 + 0.13 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 7 + seed * 2) + 0.05 * Math.sin(a * 11) : 1;
    v.x *= w; v.z *= w; v.y *= 1 + 0.12 * Math.sin(a * 5 + seed * 3) * (rr > 0.6 ? 1 : 0);
  }, 60);
});
/** a plain pressed mark (rings and dots, no emblem) */
const lacMark = (R = 0.0175) => build(`lacmark|${R}`, () => {
  const q = R / 0.0175;
  return [{ g: ring(0.0072 * q, 0.0005 * q, 'lac', { seg: 28, rs: 6 }), p: [0, 0, 0.0034 * q] }, { g: ring(0.0026 * q, 0.0005 * q, 'lac', { seg: 16, rs: 6 }), p: [0, 0, 0.0034 * q] },
    ...Array.from({ length: 8 }, (_, i): Part => ({ g: dome(0.0008 * q, 'lac', { seg: 6 }), p: [Math.cos(i * 0.785) * 0.0049 * q, Math.sin(i * 0.785) * 0.0049 * q, 0.0034 * q] }))];
});
/** Red sealing lac with a plain pressed mark, lying in the XY plane and facing +Z. r = radius in metres. */
export const LacSeal: React.FC<GroupProps & { r?: number; seed?: number }> = ({ r = 0.0175, seed = 1, ...rest }) => (
  <group {...rest}><Me g={lacGeo(seed, r)} m={pm('lac')} rotation={[Math.PI / 2, 0, 0]} /><Me g={lacMark(r)} m={pm('lac')} /></group>
);

// fall of a severed lock: height above the floor, tip angle and forward shift, as functions of seconds since release
function fallState(s: number, drop: number, H: number, D: number) {
  const g = 9.8, t1 = Math.sqrt((2 * drop) / g), v1 = g * t1 * 0.24, d1 = (2 * v1) / g, v2 = v1 * 0.36, d2 = (2 * v2) / g;
  let y = 0, a: number;
  if (s < t1) y = drop - 0.5 * g * s * s;
  else if (s < t1 + d1) { const q = s - t1; y = v1 * q - 0.5 * g * q * q; }
  else if (s < t1 + d1 + d2) { const q = s - t1 - d1; y = v2 * q - 0.5 * g * q * q; }
  const free = 0.14 * Math.min(1, s / t1), q = s - t1, tip = 0.46;
  if (q <= 0) a = free;
  else if (q < tip) { const u = q / tip; a = mix(0.14, 1, u * u * (0.35 + 0.65 * u)); }
  else { const e = q - tip; a = 1 - 0.09 * Math.exp(-7 * e) * Math.abs(Math.sin(e * 15)); }
  const A = a * Math.PI * 0.5;
  return { a: A, y: y + (H / 2) * Math.cos(A) + (D / 2) * Math.sin(A), z: Math.sin(A) * (H / 2 + 0.05), turn: ss(0, t1 + tip, s) };
}

export type PadlockProps = GroupProps & {
  /** iron (dark, forged) or brass; the keyhole plate takes the other metal */ metal?: Metal;
  /** 'antique' = large old lock (body 14 cm); 'modern' = plain new lock (body 6.6 cm; use scale 1.2 for a bigger one) */ style?: 'antique' | 'modern';
  /** 0 = locked .. 1 = open: the shackle comes up out of the body, then the two parts swing apart */ open?: number;
  /** 0..1: both legs are cut (0.04 and 0.14), the body falls `drop` metres, bounces and tips onto its back. Plan about cutDur seconds for it */ cut?: number;
  /** metres from the lowest point of the hanging body down to the floor (default 0.6) */ drop?: number;
  /** seconds that cut 0..1 stands for (default 2.2) */ cutDur?: number;
  /** draw sparks at the two cuts (default true) */ sparks?: boolean;
  /** red lac seal on a thread across the keyhole */ seal?: boolean;
  /** swing about the bar in degrees (sideways) */ sway?: number;
  /** what stays still while it opens: 'shackle' (hanging on a bar, default) or 'body' (lying or held) */ hold?: 'shackle' | 'body';
  seed?: number;
};
/** Padlock. Origin = where the shackle rests on its bar (inside top of the U); the body hangs below, the keyhole faces +Z.
 *  With hold="body" the origin is the centre of the body. */
export const Padlock: React.FC<PadlockProps> = ({ metal = 'iron', style = 'antique', open = 0, cut = 0, drop = 0.6, cutDur = 2.2, sparks = true, seal = false, sway = 0, hold = 'shackle', seed = 1, ...rest }) => {
  const k = LOCK[style], old = style === 'antique', HY = hangY(k);
  const bodyMat: MatName = old ? metal : metal === 'brass' ? 'brass' : 'steel', trimMat: MatName = metal === 'iron' ? 'brass' : 'iron', barMat: MatName = old ? 'iron' : 'steel';
  const B = pm(bodyMat, old ? {} : { rough: 0.85 }), S = pm(barMat, old ? { rough: 0.8 } : {});
  const body = (
    <>
      <Me g={old ? antiqueBody(bodyMat) : modernBody(bodyMat)} m={B} />
      {old && <Me g={antiqueTrim(trimMat)} m={pm(trimMat)} />}
      <Me g={holeGeo(old ? 1 : 0.62)} m={HOLE()} position={[0, k.hole, k.face + 0.0001]} noCast />
      {seal && (
        <>
          <Me g={build(`sealthread|${style}`, () => {
            const z = k.face + 0.001, y = k.h / 2;
            const loop: V3[] = [[-k.leg - 0.004, y + 0.012, k.r + 0.001], [-k.leg * 0.72, y * 0.7, z - 0.002], [-0.006, k.hole + 0.012, z], [0.003, k.hole - 0.012, z], [0.011, -k.h * 0.36, z - 0.001], [0.013, -k.h * 0.47, z - 0.01]];
            const back: V3[] = [[k.leg + 0.004, y + 0.012, k.r + 0.001], [k.leg * 0.72, y * 0.66, z - 0.002], [0.007, k.hole + 0.012, z], [-0.002, k.hole - 0.012, z], [-0.009, -k.h * 0.32, z], [-0.0085, -k.h * 0.4, z + 0.004]];
            return [loop, back].map((q): Part => ({ g: tb(q, 0.00085, 'paper', { seg: 40, rs: 6 }) }));
          })} m={paint('#b89a6a', 0.95)} />
          <LacSeal position={[0, k.hole, k.face + 0.0004]} r={old ? 0.0185 : 0.011} seed={seed} />
        </>
      )}
    </>
  );
  if (cut > 0) {
    const c1 = 0.04, c2 = 0.14, s = Math.max(0, (cut - c2) * cutDur), f = cut >= c2 ? fallState(s, drop, k.h, k.d) : null;
    const sag = ss(c1, c2, cut) * 2.6 * DEG, rock = s > 0 ? Math.exp(-3.4 * s) * Math.sin(s * 13) * 7 * DEG : -sag * 0.3, dirn = seed % 2 ? 1 : -1;
    const sp = (at: number) => clamp01((cut - at + 0.03) * cutDur / 0.62);
    return (
      <group {...rest}>
        <group rotation={[0, 0, sway * DEG]}>
          <group rotation={[0, 0, rock]}><Me g={shackleGeo(style, 'top', barMat)} m={S} position={[0, -HY, 0]} /></group>
          {sparks && <CutSparks pos={[-k.leg, cutY(k) - HY, k.r]} p={sp(c1)} dur={0.62} seed={seed * 3 + 1} />}
          {sparks && <CutSparks pos={[k.leg, cutY(k) - HY, k.r]} p={sp(c2)} dur={0.62} seed={seed * 3 + 2} dir={[-0.5, 0.2, 0.8]} />}
        </group>
        <group position={f ? [0.035 * dirn * f.turn, -HY - k.h / 2 - drop + f.y, f.z] : [0, -HY, 0]} rotation={f ? [-f.a, 0.42 * dirn * f.turn, 0, 'YXZ'] as unknown as V3 : [0, 0, sag + sway * DEG]}>
          {body}
          <Me g={shackleGeo(style, 'stubL', barMat)} m={S} /><Me g={shackleGeo(style, 'stubR', barMat)} m={S} />
        </group>
      </group>
    );
  }
  const lift = ss(0, 0.45, open) * (old ? 0.027 : 0.023), turn = ss(0.38, 1, open) * 118 * DEG;
  // relative motion of the body against the shackle: down by lift, round the captive leg by turn
  const bar = <Me g={shackleGeo(style, 'whole', barMat)} m={S} />;
  return (
    <group {...rest}>
      {hold === 'shackle' ? (
        <group rotation={[0, 0, sway * DEG]}>
          <group position={[0, -HY, 0]}>
            {bar}
            <group position={[k.leg, -lift, 0]} rotation={[0, -turn, 0]}><group position={[-k.leg, 0, 0]}>{body}</group></group>
          </group>
        </group>
      ) : (
        <group rotation={[0, 0, sway * DEG]}>
          {body}
          <group position={[k.leg, lift, 0]} rotation={[0, turn, 0]}><group position={[-k.leg, 0, 0]}>{bar}</group></group>
        </group>
      )}
    </group>
  );
};

// ── 2. keys ──────────────────────────────────────────────────────────────────────────────────────────────────────────
export type KeySize = 'large' | 'small';
export type KeyMetal = 'iron' | 'brass' | 'steel';
const KEY_IN = 0.036; // metres of the large key that go into the lock
const KEY_SCALE: Record<KeySize, number> = { large: 1, small: 0.36 };
/** Total length of each key in metres. */
export const KEY_LEN: Record<KeySize, number> = { large: 0.136, small: 0.049 };
// Axis along Z: tip at -KEY_IN, shoulder at 0, bow (handle) at about +0.08; the bit points to -Y.
const keyGeo = (size: KeySize, m: MatName) => build(`key|${size}|${m}`, () => {
  const o = { k: 3 }, X: V3 = [Math.PI / 2, 0, 0];
  const bit = size === 'large'
    ? poly([[-0.034, -0.002], [-0.034, -0.0148], [-0.0305, -0.0148], [-0.0305, -0.0108], [-0.0285, -0.0108], [-0.0285, -0.0158], [-0.0238, -0.0158], [-0.0238, -0.0088], [-0.0218, -0.0088], [-0.0218, -0.0142], [-0.0175, -0.0142], [-0.0175, -0.002]])
    : poly([[-0.034, -0.002], [-0.034, -0.0125], [-0.028, -0.0125], [-0.028, -0.0085], [-0.0245, -0.0085], [-0.0245, -0.0125], [-0.019, -0.0125], [-0.019, -0.002]]);
  const shaftR = size === 'large' ? 0.0036 : 0.0033;
  const parts: Part[] = [
    { g: cy(shaftR, shaftR, KEY_IN + 0.052, m, o), p: [0, 0, (0.052 - KEY_IN) / 2], r: X },
    { g: ex(bit, 0.0032, 0.0005, m, { k: 3, wear: 0.8 }), r: [0, -Math.PI / 2, 0], s: [1, 1, 1] },
  ];
  // Rotating by -90 degrees about Y takes the outline's x to +z, so the bit lies between z = -0.034 and -0.0175.
  if (size === 'large') {
    for (const [z, r, h] of [[0.0025, 0.0062, 0.0036], [0.0075, 0.005, 0.0026], [0.047, 0.0058, 0.004], [0.052, 0.0046, 0.003]] as [number, number, number][]) parts.push({ g: cy(r, r, h, m, { ...o, b: 0.0011 }), p: [0, 0, z], r: X });
    // bow: an oval ring with two small curls inside
    parts.push({ g: ring(0.0165, 0.0032, m, { seg: 40, rs: 12, k: 3 }), p: [0, 0, 0.0745], r: [0, Math.PI / 2, 0], s: [1.32, 1, 1] });
    for (const q of [-1, 1]) parts.push({ g: ring(0.0052, 0.0019, m, { seg: 20, rs: 8, k: 3 }), p: [0, q * 0.0056, 0.0605], r: [0, Math.PI / 2, 0] });
  } else {
    parts.push({ g: cy(0.0056, 0.0056, 0.003, m, o), p: [0, 0, 0.0025], r: X }, { g: cy(0.0052, 0.0052, 0.004, m, o), p: [0, 0, 0.049], r: X });
    const s = roundRect(0.046, 0.04, 0.017); s.holes.push(new THREE.Path(circle(0.0085).getPoints(20)));
    parts.push({ g: ex(s, 0.0052, 0.0014, m, { k: 3, wear: 0.7 }), p: [0, 0, 0.0725], r: [0, Math.PI / 2, 0] });
  }
  return parts;
});
export type KeyProps = GroupProps & {
  size?: KeySize; metal?: KeyMetal;
  /** 0 = tip `gap` metres in front of the keyhole .. 1 = pushed in to its shoulder (travels along -Z) */ insert?: number;
  /** 0..1 = 0..turnDeg degrees about its axis (clockwise as seen by the person holding it) */ turn?: number; turnDeg?: number;
  /** 0..1: how hard it is being wriggled; needs t */ jiggle?: number; t?: number;
  /** distance of the tip from the keyhole at insert 0 (default 0.03) */ gap?: number;
  /** degrees the handle droops: a small key hanging loose in a big hole (use 6 to 12) */ sag?: number;
  /** 'hole' (default): origin = the keyhole. 'centre': origin = middle of the key, for a key lying on a table or in a hand */ at?: 'hole' | 'centre';
};
/** Old lever key, axis along Z, handle toward +Z, bit pointing down. Put it at the keyhole (see keyholeAt). */
export const Key: React.FC<KeyProps> = ({ size = 'large', metal = size === 'large' ? 'iron' : 'steel', insert = 0, turn = 0, turnDeg = 90, jiggle = 0, t = 0, gap = 0.03, sag = 0, at = 'hole', ...rest }) => {
  const s = KEY_SCALE[size], IN = KEY_IN * s;
  const j = jiggle * (Math.sin(t * 17) * 0.6 + Math.sin(t * 29 + 1) * 0.4), j2 = jiggle * Math.sin(t * 23 + 2);
  const z = at === 'centre' ? -(0.032 * s) : (1 - insert) * (IN + gap) + Math.abs(j2) * 0.0025 * s;
  return (
    <group {...rest}>
      <group rotation={[(sag + j2 * 2.5) * DEG, j * 2.5 * DEG, 0]}>
        <group position={[0, 0, z]} rotation={[0, 0, -(turn * turnDeg + j * 11) * DEG]} scale={s}>
          <Me g={keyGeo(size, metal)} m={pm(metal, metal === 'iron' ? { rough: 0.75 } : {})} />
        </group>
      </group>
    </group>
  );
};

const slipMap = (seed: number) => canvasMap(`slip${seed}`, 256, 384, (g, W, H) => {
  const r = rng(seed * 19 + 4);
  g.fillStyle = '#e2cfa2'; g.fillRect(0, 0, W, H);
  blotch(g, W, H, r, 40, [20, 120], (a) => `rgba(150,105,50,${a})`, [0.03, 0.14]);
  for (let i = 0; i < 6; i++) scribble(g, 34, 110 + i * 42, i === 5 ? 90 : 150 + r() * 40, 26, r, i === 0 ? 'rgba(120,28,20,0.85)' : 'rgba(38,32,52,0.8)');
  g.strokeStyle = 'rgba(110,70,30,0.5)'; g.lineWidth = 3; g.strokeRect(14, 14, W - 28, H - 28);
}, false);
const slipGeo = () => once('slipgeo', () => {
  const s = poly([[-0.02, -0.03], [0.02, -0.03], [0.02, 0.023], [0.013, 0.03], [-0.013, 0.03], [-0.02, 0.023]]); s.holes.push(new THREE.Path(circle(0.002, 0, 0.0245).getPoints(10)));
  const g = flat(new THREE.ExtrudeGeometry(s, { depth: 0.0007, bevelEnabled: false, curveSegments: 6 })), p = g.attributes.position as THREE.BufferAttribute, u = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 0.04 + 0.5, p.getY(i) / 0.06 + 0.5);
  return shade(warp(g, (v) => { v.z += 0.0035 * Math.sin(v.y * 60 + 0.6) + 12 * v.x * v.x; }, 60), () => 1);
});
/** 9d. Small handwritten paper tag, 4 x 6 cm, standing in the XY plane, facing +Z, hole at the top. Marks only. Origin = its hole. */
export const Slip: React.FC<GroupProps & { seed?: number; /** draw the loop of thread (default true) */ thread?: boolean }> = ({ seed = 1, thread = true, ...rest }) => (
  <group {...rest}>
    <Me g={slipGeo()} position={[0, -0.0245, 0]} m={plain(`slip${seed}`, () => new THREE.MeshStandardMaterial({ map: slipMap(seed), roughness: 0.9, side: THREE.DoubleSide, vertexColors: true }))} />
    {thread && <Me g={once('slipthread', () => tb([[0, -0.001, -0.003], [0.004, 0.012, 0], [0.001, 0.026, 0.002], [-0.004, 0.012, 0.003], [0, -0.001, 0.004]], 0.0005, 'paper', { seg: 24, rs: 5 }))} m={paint('#8d1f1a', 0.95)} />}
  </group>
);

export type KeyPairProps = GroupProps & {
  /** swing in degrees */ sway?: number;
  /** angle between the two keys in degrees (default 26) */ spread?: number;
  metal?: KeyMetal; size?: KeySize;
  /** paper tag on the ring (default true) */ tag?: boolean;
};
/** Two keys on an iron ring with a paper tag. Origin = top of the ring; the keys hang down, flat sides toward +Z. */
export const KeyPair: React.FC<KeyPairProps> = ({ sway = 0, spread = 26, metal = 'steel', size = 'small', tag = true, ...rest }) => {
  const s = KEY_SCALE[size], R = 0.045 * s;
  const key = (a: number, z: number, m: KeyMetal) => (
    <group position={[0, -2 * R, z]} rotation={[0, 0, a * DEG]}>
      <group position={[0, -(size === 'small' ? 0.0725 : 0.0745) * s - 0.006 * s, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <group rotation={[0, 0, Math.PI / 2]} scale={s}><Me g={keyGeo(size, m)} m={pm(m)} /></group>
      </group>
    </group>
  );
  return (
    <group {...rest}>
      <group rotation={[0, 0, sway * DEG]}>
        <Me g={once(`kpring|${size}`, () => ring(R, 0.0032 * s, 'iron', { rs: 8, seg: 40, k: 3 }))} m={pm('iron')} position={[0, -R, 0]} rotation={[0, 0.5, 0]} />
        {key(-spread / 2 - sway * 0.3, 0.002, metal)}{key(spread / 2 - sway * 0.2, -0.002, metal)}
        {tag && <Slip position={[-0.9 * R, -1.6 * R, -0.006]} rotation={[0, 0, (-24 - sway * 0.6) * DEG]} scale={0.62} seed={7} />}
      </group>
    </group>
  );
};

// ── cloth bundles and velvet (used inside the containers too) ────────────────────────────────────────────────────────
// a piece gathered in cloth and tied at the neck; unit size: about 0.2 m wide, 0.19 m high
const bundleGeo = (seed: number, m: MatName) => once(`bundle|${seed}|${m}`, () => {
  const prof: [number, number][] = [[0, 0], [0.05, 0], [0.078, 0.004], [0.094, 0.018], [0.1, 0.04], [0.098, 0.062], [0.088, 0.084], [0.068, 0.103], [0.044, 0.117], [0.024, 0.127], [0.0165, 0.134], [0.016, 0.139], [0.022, 0.146], [0.033, 0.16], [0.043, 0.176], [0.04, 0.178], [0.026, 0.162], [0.008, 0.15]];
  const fine: [number, number][] = [];
  prof.forEach((p, i) => { if (i) for (let k = 0; k < 3; k++) fine.push([mix(prof[i - 1][0], p[0], k / 3), mix(prof[i - 1][1], p[1], k / 3)]); });
  fine.push(prof[prof.length - 1]);
  const g = new THREE.LatheGeometry(fine.map(([r, y]) => new THREE.Vector2(r, y)), 72), pos = g.attributes.position as THREE.BufferAttribute;
  const lump = rng(seed * 57 + 3), ax = lump() * 6, sx = 0.92 + lump() * 0.25, sz = 0.86 + lump() * 0.2, hh = 0.86 + lump() * 0.22, ax2 = lump() * 6;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const a = Math.atan2(z, x), R = Math.hypot(x, z), up = clamp01((y - 0.012) / 0.12), belly = Math.sin(Math.PI * clamp01(y / 0.13));
    const folds = Math.pow(Math.abs(Math.sin(a * 6.5 + ax + 0.8 * Math.sin(a * 3 + y * 22) + Math.sin(a) * 1.4)), 0.7) - 0.6;
    const k = 1 + folds * (0.05 + 0.34 * up * up) + 0.06 * belly * Math.sin(a * 2 + ax2) + 0.05 * belly * wob(x * 40, y * 40, z * 40, seed);
    x = Math.cos(a) * R * k * (y < 0.13 ? sx : 1); z = Math.sin(a) * R * k * (y < 0.13 ? sz : 1); y = y * hh + (y > 0.15 ? 0.008 * Math.sin(a * 4 + ax) : 0) + (up > 0 && y < 0.12 ? 0.004 * wob(x * 50, 3, z * 50, seed + 4) : 0);
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  // close the seam of the lathe: first and last column share their normals
  const n = g.attributes.normal as THREE.BufferAttribute, L = fine.length, v = new THREE.Vector3();
  for (let j = 0; j < L; j++) { const e = 72 * L + j; v.set(n.getX(j) + n.getX(e), n.getY(j) + n.getY(e), n.getZ(j) + n.getZ(e)).normalize(); n.setXYZ(j, v.x, v.y, v.z); n.setXYZ(e, v.x, v.y, v.z); }
  scaleUV(g, 0.62 / TILE[m][0], 0.3 / TILE[m][1]);
  return shade(flat(g), (p, nn) => (0.62 + 0.38 * clamp01(nn.y * 0.6 + 0.7)) * (p.y > 0.115 && p.y < 0.145 ? 0.7 : 1));
});
const tieGeo = () => build('bundletie', () => [0, 1, 2].map((i): Part => ({ g: ring(0.0172, 0.0016, 'paper', { seg: 24, rs: 6 }), p: [0, 0.127 + i * 0.0028, 0], r: [Math.PI / 2 + 0.06 * (i - 1), 0.05 * i, 0] }))
  .concat([{ g: tb([[0.012, 0.13, 0.012], [0.03, 0.118, 0.034], [0.036, 0.09, 0.062], [0.034, 0.07, 0.082]], 0.0013, 'paper', { seg: 16, rs: 5 }) }, { g: tb([[0.012, 0.13, 0.012], [0.022, 0.122, 0.036], [0.018, 0.096, 0.07], [0.012, 0.082, 0.082]], 0.0013, 'paper', { seg: 16, rs: 5 }) }]));
export type VelvetColor = 'yellow' | 'white' | 'red';
const VELVET: Record<VelvetColor, MatName> = { yellow: 'velvetYellow', white: 'velvetWhite', red: 'velvetRed' };
/** 10. A piece wrapped in velvet: gathered and tied. Origin = bottom centre; size 1 = 20 cm wide, 18 cm high (use 0.4 to 1). */
export const VelvetWrap: React.FC<GroupProps & { color?: VelvetColor; size?: number; seed?: number }> = ({ color = 'yellow', size = 0.7, seed = 1, ...rest }) => (
  <group {...rest}><group scale={size}><Me g={bundleGeo(seed, VELVET[color])} m={mat(VELVET[color])} /><Me g={tieGeo()} m={paint(color === 'red' ? '#d8c090' : '#8d1f1a', 0.9)} /></group></group>
);
/** Old cotton bundle (same shape as VelvetWrap). tint = cloth colour. */
export const ClothBundle: React.FC<GroupProps & { size?: number; seed?: number; tint?: string }> = ({ size = 1, seed = 1, tint = '#b8a284', ...rest }) => (
  <group {...rest}><group scale={size}><Me g={bundleGeo(seed, 'paper')} m={pm('paper', { tint })} /><Me g={tieGeo()} m={paint('#6d4a2a', 0.95)} /></group></group>
);
const CLOTHS = ['#b8a284', '#a4543a', '#c7a04a', '#8f8674', '#94503c'];
const Bundles: React.FC<{ w: number; d: number; y: number; n: number; seed: number; s?: number }> = ({ w, d, y, n, seed, s = 0.9 }) => {
  const r = rng(seed * 91 + 2);
  return <>{Array.from({ length: n }, (_, i) => <ClothBundle key={i} seed={1 + ((seed + i) % 4)} size={s * (0.85 + r() * 0.3)} tint={CLOTHS[Math.floor(r() * 5)]} position={[((i + 0.5) / n - 0.5) * w + (r() - 0.5) * 0.03, y, (r() - 0.5) * d * 0.25]} rotation={[0, r() * 6, 0]} />)}</>;
};

// ── 3. containers ────────────────────────────────────────────────────────────────────────────────────────────────────
export type ContainerProps = GroupProps & {
  /** 0 = shut .. 1 = doors or lid fully open */ open?: number;
  /** shows a small padlock on the hasp (default false). Do not combine with open > 0 */ locked?: boolean;
  /** cloth bundles inside (default true) */ full?: boolean;
  seed?: number;
};
/** Outside sizes in metres: width (X), height, depth (Z). All stand on their origin (bottom centre) and face +Z. */
export const BOX: Record<'woodCupboard' | 'steelCupboard' | 'woodChest' | 'ironChest' | 'triChest' | 'newTeakChest', V3> = {
  woodCupboard: [1.08, 1.86, 0.5], steelCupboard: [0.92, 1.96, 0.48], woodChest: [1.05, 0.6, 0.56], ironChest: [0.96, 0.64, 0.6], triChest: [1.3, 0.76, 0.84], newTeakChest: [1.372, 0.762, 0.762],
};
const OLDWOOD: MatOpt = { tint: '#8c7160', rough: 1.05 }, NEWWOOD: MatOpt = { tint: '#f2dcc0', rough: 0.85 }, OLDIRON: MatOpt = { tint: '#d0c9c0', bump: 0.6, rough: 0.9 };
/** long piece along X with a cross-section given as [z, y] points */
const along = (zy: [number, number][], len: number, m: MatName, bevel = 0.002, o: GO = {}): Part => ({ g: ex(poly(zy.map(([z, y]): [number, number] => [-z, y])), len, bevel, m, { grain: 'z', ...o }), r: [0, Math.PI / 2, 0] });
/** iron staple standing out of a wall that faces +Z, and the strap of a hasp over it */
const staple = (x: number, y: number, z: number, m: MatName = 'iron'): Part[] => [
  { g: bx(0.05, 0.05, 0.004, m, 0.0012, { k: 2 }), p: [x, y, z + 0.002] }, { g: ring(0.0105, 0.0028, m, { seg: 20, rs: 8, k: 2 }), p: [x, y, z + 0.009], r: [0, Math.PI / 2, 0], c: 1.2 },
  ...[-1, 1].flatMap((i) => [-1, 1].map((j): Part => ({ g: dome(0.003, m, { seg: 8 }), p: [x + i * 0.019, y + j * 0.019, z + 0.004] }))),
];
const haspStrap = (len: number, m: MatName = 'iron'): Part[] => { // hangs down from y = 0, slot at y = -len
  const s = roundRect(0.034, len + 0.022, 0.01);
  s.holes.push(new THREE.Path(roundRect(0.0085, 0.026, 0.004).getPoints(6).map((q) => new THREE.Vector2(q.x, q.y - len / 2 + 0.004))));
  return [{ g: ex(s, 0.0045, 0.0012, m, { k: 2, wear: 0.6 }), p: [0, -len / 2 + 0.002, 0] }];
};
const LOCKSCALE = 0.46;
/** the small lock of a container, hanging from a staple at (x, y, z = wall) */
const SmallLock: React.FC<{ at: V3; metal?: Metal; seed?: number; modern?: boolean }> = ({ at, metal = 'iron', seed = 1, modern }) => (
  <Padlock position={[at[0], at[1] - 0.003, at[2] + 0.0135]} scale={modern ? 0.8 : LOCKSCALE} metal={metal} seed={seed} sway={(seed % 3) - 1} style={modern ? 'modern' : 'antique'} />
);
const nails = (pts: V3[], r = 0.0045, m: MatName = 'iron', rot: V3 = [0, 0, 0]): Part[] => pts.map((p) => ({ g: dome(r, m, { seg: 8 }), p, r: rot }));
const row = (n: number, a: V3, b: V3): V3[] => Array.from({ length: n }, (_, i): V3 => { const u = n === 1 ? 0.5 : i / (n - 1); return [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]; });
/** drop handle on a plate, facing +Z */
const dropRing = (x: number, y: number, z: number, R: number, m: MatName, rot: V3 = [0, 0, 0]): Part[] => {
  const at = (q: V3): V3 => { const v = new THREE.Vector3(...q).applyEuler(new THREE.Euler(...rot)); return [x + v.x, y + v.y, z + v.z]; };
  return [{ g: lt([[0, 0], [R * 0.62, 0], [R * 0.64, 0.002], [R * 0.5, 0.005], [R * 0.26, 0.006], [R * 0.2, 0.011], [0, 0.013]], m, { k: 2 }).rotateX(Math.PI / 2), p: [x, y, z], r: rot }, { g: ring(R, R * 0.11, m, { seg: 30, rs: 9, k: 2 }), p: at([0, -R * 0.96, 0.0115]), r: rot, c: 1.15 }];
};

const CW = 0.98, CH = 1.7, CD = 0.42; // wooden cupboard body
const wcBody = () => build('wc|body', () => {
  const m: MatName = 'teak', o = (seed: number, grain: 'x' | 'y' | 'z' = 'y'): GO => ({ grain, seed, k: 1.3 }), y0 = 0.08, out: Part[] = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) out.push({ g: bx(0.028, CH, CD / 3 - 0.002, m, 0.003, o(i + 3 + s)), p: [s * (CW / 2 - 0.014), y0 + CH / 2, (i - 1) * (CD / 3)], c: 0.9 + 0.06 * i });
    out.push({ g: bx(0.058, CH, 0.034, m, 0.004, o(9 + s)), p: [s * (CW / 2 - 0.029), y0 + CH / 2, CD / 2 + 0.006] });
    // bracket feet
    const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(0.06, 0); f.quadraticCurveTo(0.075, 0.055, 0.15, 0.06); f.lineTo(0.15, 0.1); f.lineTo(0, 0.1); f.closePath();
    out.push({ g: ex(f, 0.03, 0.003, m, { k: 1.3 }), p: [s * (CW / 2 + 0.018), 0, CD / 2 + 0.016], s: [-s, 1, 1] }, { g: bx(0.05, 0.1, 0.05, m, 0.004, o(2)), p: [s * (CW / 2 - 0.025), 0.05, -CD / 2 + 0.03] });
  }
  for (let i = 0; i < 4; i++) out.push({ g: bx(CW / 4 - 0.003, CH, 0.014, m, 0.002, o(20 + i)), p: [(i - 1.5) * (CW / 4), y0 + CH / 2, -CD / 2 + 0.007], c: 0.55 });
  for (const [y, d, h] of [[y0 + 0.012, CD, 0.026], [y0 + CH - 0.012, CD, 0.026]]) out.push({ g: bx(CW - 0.01, h, d, m, 0.003, o(31, 'x')), p: [0, y, 0] });
  for (let i = 1; i < 4; i++) out.push({ g: bx(CW - 0.06, 0.022, CD - 0.05, m, 0.003, o(40 + i, 'x')), p: [0, y0 + (CH / 4) * i, -0.012], c: 0.72 });
  // rails, plinth and cornice
  out.push({ g: bx(CW - 0.11, 0.06, 0.032, m, 0.004, o(50, 'x')), p: [0, y0 + CH - 0.03, CD / 2 + 0.005] }, { g: bx(CW - 0.11, 0.05, 0.032, m, 0.004, o(51, 'x')), p: [0, y0 + 0.025, CD / 2 + 0.005] });
  out.push({ g: bx(CW + 0.036, 0.03, CD + 0.036, m, 0.006, o(52, 'x')), p: [0, y0 + 0.012, 0.004] });
  [[0.024, 0.022, 0], [0.05, 0.03, 0.026], [0.084, 0.02, 0.05], [0.066, 0.014, 0.067]].forEach(([e, h, y], i) => out.push({ g: bx(CW + e, h, CD + e * 0.8, m, 0.006, o(60 + i, 'x')), p: [0, y0 + CH + y + h / 2 - 0.004, 0.006] }));
  return out;
});
const DW = (CW - 0.116) / 2, DH = CH - 0.112; // one door; origin = its hinge edge, bottom, front frame face
const wcDoor = (side: 1 | -1) => build(`wc|door${side}`, () => {
  const m: MatName = 'teak', o = (seed: number, grain: 'x' | 'y' = 'y'): GO => ({ grain, seed: seed + side + 2, k: 1.4 }), out: Part[] = [], st = 0.062;
  for (const x of [st / 2, DW - st / 2]) out.push({ g: bx(st, DH, 0.026, m, 0.004, o(x > 0.1 ? 71 : 72)), p: [side * x, DH / 2, 0] });
  const rails = [0.045, DH * 0.36, DH * 0.67, DH - 0.045];
  rails.forEach((y, i) => out.push({ g: bx(DW - st * 2 + 0.002, i === 0 ? 0.09 : 0.066, 0.024, m, 0.004, o(80 + i, 'x')), p: [side * DW / 2, y, 0] }));
  for (let i = 0; i < 3; i++) {
    const a = rails[i] + (i === 0 ? 0.045 : 0.033), b = rails[i + 1] - 0.033, h = b - a, w = DW - st * 2;
    out.push({ g: bx(w, h, 0.008, m, 0.001, o(90 + i)), p: [side * DW / 2, (a + b) / 2, -0.004], c: 0.72 }, { g: bx(w - 0.052, h - 0.052, 0.018, m, 0.007, { ...o(95 + i), wear: 0.5 }), p: [side * DW / 2, (a + b) / 2, 0], c: 0.98 });
  }
  if (side === 1) out.push({ g: bx(0.03, DH, 0.012, m, 0.004, o(99)), p: [DW + 0.001, DH / 2, 0.016] }); // cover strip over the meeting edge
  return out;
});
const strapHinge = (len: number, m: MatName): G => {
  const s = new THREE.Shape(); s.moveTo(0, -0.019); s.lineTo(len * 0.78, -0.011); s.quadraticCurveTo(len * 0.86, -0.022, len * 0.93, -0.008); s.quadraticCurveTo(len * 0.97, -0.003, len, 0); s.quadraticCurveTo(len * 0.97, 0.003, len * 0.93, 0.008); s.quadraticCurveTo(len * 0.86, 0.022, len * 0.78, 0.011); s.lineTo(0, 0.019); s.closePath();
  return ex(s, 0.004, 0.001, m, { k: 1.6, wear: 0.6 });
};
const wcIron = (side: 1 | -1) => build(`wc|iron${side}`, () => {
  const m: MatName = 'iron', out: Part[] = [], z = 0.0135;
  for (const y of [0.17, DH * 0.67, DH - 0.13]) {
    out.push({ g: strapHinge(0.26, m), p: [side * 0.006, y, z + 0.002], s: [side, 1, 1] }, { g: cy(0.0075, 0.0075, 0.05, m, { k: 2 }), p: [0, y, z] });
    out.push(...nails([0.03, 0.09, 0.15, 0.2].map((x): V3 => [side * x, y, z + 0.004]), 0.0042));
  }
  out.push(...dropRing(side * (DW - 0.05), DH * 0.5 + 0.12, z + (side === 1 ? 0.009 : 0), 0.026, m));
  if (side === -1) out.push(...staple(side * (DW - 0.047), DH * 0.5, z));
  else out.push({ g: bx(0.085, 0.036, 0.005, m, 0.0012, { k: 2 }), p: [DW - 0.02, DH * 0.5, z + 0.0105] }, ...nails([[DW - 0.05, DH * 0.5 + 0.009, z + 0.012], [DW - 0.05, DH * 0.5 - 0.009, z + 0.012]], 0.003));
  return out;
});
const Doors: React.FC<{ open: number; hinge: number; y: number; z: number; max?: number; door: (side: 1 | -1) => React.ReactNode }> = ({ open, hinge, y, z, max = 112, door }) => (
  // the right leaf (with the cover strip) moves first, the left one follows
  <>
    <group position={[-hinge, y, z]} rotation={[0, -ss(0, 0.86, open) * max * DEG, 0]}>{door(1)}</group>
    <group position={[hinge, y, z]} rotation={[0, ss(0.12, 1, open) * (max - 9) * DEG, 0]}>{door(-1)}</group>
  </>
);
/** Old two-door teak almirah, about 1.86 m high. */
export const WoodCupboard: React.FC<ContainerProps> = ({ open = 0, locked = false, full = true, seed = 1, ...rest }) => {
  const W = pm('teak', OLDWOOD), I = pm('iron', OLDIRON), z = CD / 2 + 0.014;
  return (
    <group {...rest}>
      <Me g={wcBody()} m={W} />
      <Doors open={open} hinge={DW + 0.001} y={0.08 + 0.054} z={z} door={(s) => <><Me g={wcDoor(s)} m={W} /><Me g={wcIron(s)} m={I} /></>} />
      {full && open > 0.01 && [0, 1, 2, 3].map((i) => <Bundles key={i} w={CW - 0.12} d={CD - 0.1} y={0.104 + (CH / 4) * i + (i ? 0.004 : 0)} n={i === 2 ? 3 : 4} seed={seed * 5 + i} s={0.95} />)}
      {locked && <SmallLock at={[0.048, 0.134 + DH * 0.5, z + 0.022]} metal={seed % 2 ? 'iron' : 'brass'} seed={seed} />}
    </group>
  );
};

const enamelMap = () => canvasMap('enamel', 512, 512, (g, W, H) => {
  const r = rng(77);
  g.fillStyle = '#6d7b72'; g.fillRect(0, 0, W, H);
  blotch(g, W, H, r, 60, [40, 180], (a) => `rgba(38,44,38,${a})`, [0.02, 0.12]);
  blotch(g, W, H, r, 30, [30, 120], (a) => `rgba(150,160,140,${a})`, [0.02, 0.1]);
  for (let i = 0; i < 150; i++) { g.strokeStyle = `rgba(${r() < 0.6 ? '168,176,164' : '60,50,42'},${0.1 + r() * 0.3})`; g.lineWidth = 0.5 + r(); g.beginPath(); const x = r() * W, y = r() * H, a = r() * 6.3, l = 6 + r() * 50; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 26; i++) { const x = W * 0.3 + (r() - 0.5) * r() * W * 0.9, y = H * 0.62 + (r() - 0.5) * r() * H * 1.1, q = 0.8 + Math.pow(r(), 4) * 9; g.fillStyle = 'rgba(96,52,28,0.85)'; g.beginPath(); g.ellipse(x, y, q, q * (0.5 + r() * 0.6), r() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(50,30,20,0.7)'; g.beginPath(); g.arc(x, y, q * 0.45, 0, 7); g.fill(); }
});
const enamel = () => plain('enamel', () => new THREE.MeshStandardMaterial({ map: enamelMap(), roughness: 0.42, metalness: 0.25, vertexColors: true, envMapIntensity: 1.3 }));
const SW = 0.9, SH = 1.9, SD = 0.46, EK: GO = { k: 0.36, wear: 0.4 };
const scBody = () => build('sc|body', () => {
  const m: MatName = 'iron', out: Part[] = [], y0 = 0.06;
  for (const s of [-1, 1]) out.push({ g: bx(0.012, SH, SD, m, 0.004, { ...EK, seed: 2 + s }), p: [s * (SW / 2 - 0.006), y0 + SH / 2, 0] }, { g: bx(0.03, SH, 0.02, m, 0.004, EK), p: [s * (SW / 2 - 0.016), y0 + SH / 2, SD / 2 - 0.011] });
  out.push({ g: bx(SW - 0.01, SH, 0.008, m, 0.002, { ...EK, seed: 7 }), p: [0, y0 + SH / 2, -SD / 2 + 0.004], c: 0.6 });
  out.push({ g: bx(SW + 0.012, 0.045, SD + 0.014, m, 0.008, { ...EK, seed: 8 }), p: [0, y0 + SH - 0.018, 0.002] }, { g: bx(SW + 0.004, 0.07, SD + 0.004, m, 0.006, { ...EK, seed: 9 }), p: [0, y0 + 0.03, 0] });
  for (let i = 1; i < 5; i++) out.push({ g: bx(SW - 0.03, 0.018, SD - 0.04, m, 0.003, { ...EK, seed: 10 + i }), p: [0, y0 + (SH / 5) * i, -0.01], c: 0.8 });
  for (const s of [-1, 1]) for (const f of [-1, 1]) out.push({ g: cy(0.024, 0.018, 0.06, m, EK), p: [s * (SW / 2 - 0.06), 0.03, f * (SD / 2 - 0.06)], c: 0.5 });
  return out;
});
const SDW = (SW - 0.064) / 2, SDH = SH - 0.12;
const scDoor = (side: 1 | -1) => build(`sc|door${side}`, () => {
  const m: MatName = 'iron', out: Part[] = [], cx = side * SDW / 2;
  out.push({ g: bx(SDW - 0.003, SDH, 0.02, m, 0.005, { ...EK, seed: 20 + side }), p: [cx, SDH / 2, 0] });
  // pressed panels
  for (const [y, h] of [[SDH * 0.25, SDH * 0.42], [SDH * 0.72, SDH * 0.44]]) out.push({ g: bx(SDW - 0.08, h, 0.022, m, 0.007, { ...EK, seed: 24 + side }), p: [cx, y, 0.003], c: 1.04 });
  return out;
});
const scChrome = () => build('sc|chrome', () => {
  const m: MatName = 'steel', x = SDW - 0.032, y = SDH * 0.485;
  return [{ g: bx(0.034, 0.16, 0.006, m, 0.002, { k: 2, grain: 'y' }), p: [x, y, 0.0165] }, { g: cy(0.012, 0.012, 0.03, m, { k: 2 }), p: [x, y + 0.03, 0.03], r: [Math.PI / 2, 0, 0] },
    { g: bx(0.018, 0.115, 0.012, m, 0.005, { k: 2, grain: 'y' }), p: [x, y - 0.012, 0.046] }, { g: cy(0.0085, 0.0085, 0.006, m, { k: 2 }), p: [x, y - 0.064, 0.021], r: [Math.PI / 2, 0, 0], c: 1.2 },
    { g: ring(0.0105, 0.0028, m, { seg: 18, rs: 8 }), p: [x, y - 0.098, 0.018], r: [0, Math.PI / 2, 0] }, { g: bx(0.03, 0.03, 0.004, m, 0.001), p: [x, y - 0.098, 0.012] }];
});
/** Painted steel almirah, about 1.96 m high, chipped grey-green enamel, lever handle. */
export const SteelCupboard: React.FC<ContainerProps> = ({ open = 0, locked = false, full = true, seed = 1, ...rest }) => (
  <group {...rest}>
    <Me g={scBody()} m={enamel()} />
    <Doors open={open} hinge={SDW} y={0.13} z={SD / 2 - 0.004} door={(s) => <><Me g={scDoor(s)} m={enamel()} />{s === -1 && <group scale={[1, 1, 1]} position={[-SDW * 2 + 0.064, 0, 0]}><Me g={scChrome()} m={pm('steel')} /></group>}</>} />
    {full && open > 0.01 && [0, 1, 2, 3, 4].map((i) => <Bundles key={i} w={SW - 0.1} d={SD - 0.1} y={0.098 + (SH / 5) * i - (i ? 0.028 : 0)} n={4} seed={seed * 3 + i} s={0.88} />)}
    {locked && <SmallLock modern metal="brass" at={[0.032, 0.13 + SDH * 0.485 - 0.098, SD / 2 + 0.005]} seed={seed} />}
  </group>
);

// iron-strapped wooden chest with a barrel lid
const WL = 1.02, WB = 0.4, WD = 0.52, WA = 0.15; // length, body height, depth, rise of the lid
const arcPt = (a: number, k = 0): [number, number] => [WD / 2 - Math.cos(a) * -(WD / 2 + k) - WD / 2, Math.sin(a) * (WA + k)]; // [z, y] on the lid's ellipse; a = 0 at the front
const Chest: React.FC<ContainerProps & { hingeY: number; hingeZ: number; max?: number; body: React.ReactNode; lid: React.ReactNode; inside?: React.ReactNode; locks?: React.ReactNode }> = ({ open = 0, hingeY, hingeZ, max = 104, body, lid, inside, locks, locked: _l, full: _f, seed: _s, ...rest }) => (
  <group {...rest}>
    {body}
    <group position={[0, hingeY, hingeZ]} rotation={[-ss(0, 1, open) * max * DEG, 0, 0]}><group position={[0, 0, -hingeZ]}>{lid}</group></group>
    {inside}{locks}
  </group>
);
const wchWood = () => build('wch|wood', () => {
  const m: MatName = 'teak', out: Part[] = [], T = 0.028, n = 3, h = WB / n, y0 = 0.045, o = (seed: number, grain: 'x' | 'z' = 'x'): GO => ({ grain, seed, k: 1.2 });
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    out.push({ g: bx(WL, h - 0.003, T, m, 0.004, o(i * 2 + s + 3)), p: [0, y0 + h * (i + 0.5), s * (WD / 2 - T / 2)], c: 0.88 + 0.12 * ((i + (s > 0 ? 0 : 1)) % 2) });
    out.push({ g: bx(T, h - 0.003, WD - T * 2, m, 0.004, o(i * 2 + s + 20, 'z')), p: [s * (WL / 2 - T / 2), y0 + h * (i + 0.5), 0], c: 0.9 });
  }
  out.push({ g: bx(WL - 0.02, 0.024, WD - 0.02, m, 0.003, o(33)), p: [0, y0 + 0.012, 0], c: 0.7 });
  for (const s of [-1, 1]) out.push({ g: bx(0.09, 0.046, WD + 0.012, m, 0.005, o(40 + s, 'z')), p: [s * (WL / 2 - 0.12), 0.023, 0], c: 0.8 });
  return out;
});
const wchIron = () => build('wch|iron', () => {
  const m: MatName = 'iron', out: Part[] = [], y0 = 0.045, yc = y0 + WB / 2, zf = WD / 2, k: GO = { k: 1.5, wear: 0.6, grain: 'y' };
  for (const x of [-0.33, 0, 0.33]) for (const f of [1, -1]) { out.push({ g: bx(0.046, WB + 0.004, 0.004, m, 0.0012, { ...k, seed: x * 9 + f }), p: [x, yc, f * (zf + 0.002)] }); if (f > 0) out.push(...nails(row(x === 0 ? 3 : 6, [x, y0 + 0.02, zf + 0.004], [x, y0 + WB * (x === 0 ? 0.5 : 0.95), zf + 0.004]), 0.0052)); }
  // corner irons, top and bottom
  for (const sx of [-1, 1]) for (const f of [1, -1]) {
    out.push({ g: bx(0.07, WB, 0.004, m, 0.0012, k), p: [sx * (WL / 2 - 0.034), yc, f * (zf + 0.002)] }, { g: bx(0.004, WB, 0.07, m, 0.0012, k), p: [sx * (WL / 2 + 0.002), yc, f * (zf - 0.033)] });
    if (f > 0) out.push(...nails(row(6, [sx * (WL / 2 - 0.045), y0 + 0.025, zf + 0.004], [sx * (WL / 2 - 0.045), y0 + WB - 0.025, zf + 0.004]), 0.0048));
    out.push(...nails(row(6, [sx * (WL / 2 + 0.004), y0 + 0.025, f * (zf - 0.045)], [sx * (WL / 2 + 0.004), y0 + WB - 0.025, f * (zf - 0.045)]), 0.0048, m, [0, sx * Math.PI / 2, 0]));
  }
  for (const sx of [-1, 1]) out.push(...dropRing(sx * (WL / 2 + 0.001), yc + 0.07, 0, 0.055, m, [0, sx * Math.PI / 2, 0]));
  out.push(...staple(0, y0 + WB - 0.075, zf + 0.004));
  return out;
});
const wchLidWood = () => build('wch|lidw', () => {
  const m: MatName = 'teak', out: Part[] = [], n = 7, T = 0.024;
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * i) / n + 0.008, b = (Math.PI * (i + 1)) / n - 0.008;
    out.push({ ...along([arcPt(a), arcPt((a + b) / 2), arcPt(b), arcPt(b, -T), arcPt((a + b) / 2, -T), arcPt(a, -T)], WL, m, 0.002, { seed: i + 50, k: 1.2 }), c: 0.86 + 0.14 * (i % 2) });
  }
  const end: [number, number][] = Array.from({ length: 25 }, (_, i) => arcPt((Math.PI * i) / 24, -T * 0.7));
  for (const s of [-1, 1]) { const e = along(end, 0.026, m, 0.002, { seed: 60 + s, grain: 'x', k: 1.2 }); out.push({ ...e, p: [s * (WL / 2 - 0.014), 0.001, 0], c: 0.85 }); }
  return out;
});
const wchLidIron = () => build('wch|lidi', () => {
  const m: MatName = 'iron', out: Part[] = [], N = 16;
  const strap = (x: number, w: number, nail: number) => {
    const p: [number, number][] = [];
    for (let i = 0; i <= N; i++) p.push(arcPt((Math.PI * i) / N, 0.0045));
    for (let i = N; i >= 0; i--) p.push(arcPt((Math.PI * i) / N, -0.0005));
    out.push({ ...along(p, w, m, 0.0009, { k: 1.5, wear: 0.6 }), p: [x, 0, 0] });
    for (let i = 0; i < nail; i++) { const a = Math.PI * ((i + 0.6) / nail), [z, y] = arcPt(a, 0.0045), nz = Math.cos(a) / (WD / 2), ny = Math.sin(a) / WA; out.push({ g: dome(0.0052, m, { seg: 8 }), p: [x, y, z], r: [-Math.atan2(ny, nz), 0, 0] }); }
  };
  for (const x of [-0.33, 0, 0.33]) strap(x, 0.046, 9);
  for (const s of [-1, 1]) strap(s * (WL / 2 - 0.03), 0.062, 9);
  out.push(...haspStrap(0.085).map((q): Part => ({ ...q, p: [q.p![0], q.p![1] + 0.012, WD / 2 + 0.0105] })));
  return out;
});
/** Old iron-strapped wooden chest with a rounded lid. */
export const WoodChest: React.FC<ContainerProps> = (p) => {
  const W = pm('teak', OLDWOOD), I = pm('iron', OLDIRON), { open = 0, full = true, locked, seed = 1 } = p;
  return <Chest {...p} hingeY={0.446} hingeZ={-WD / 2} body={<><Me g={wchWood()} m={W} /><Me g={wchIron()} m={I} /></>} lid={<><Me g={wchLidWood()} m={W} /><Me g={wchLidIron()} m={I} /></>}
    inside={full && open > 0.01 && <><Bundles w={WL - 0.12} d={0.3} y={0.27} n={4} seed={seed + 8} s={1.05} /><Block size={[WL - 0.08, 0.2, WD - 0.08]} mat={mat('paper', { tint: '#6b5a48' })} tile={[0.3, 0.3]} r={0.04} position={[0, 0.18, 0]} receiveShadow /></>}
    locks={locked && <SmallLock at={[0, 0.045 + WB - 0.075, WD / 2 + 0.006]} seed={seed} />} />;
};

// heavy riveted iron chest, two hasps
const IL = 0.94, IH = 0.46, ID = 0.56, IX = 0.25;
const ichBody = () => build('ich|body', () => {
  const m: MatName = 'iron', out: Part[] = [], y0 = 0.07, yc = y0 + IH / 2, zf = ID / 2, xf = IL / 2, k = (s: number, grain: 'x' | 'y' | 'z' = 'x'): GO => ({ k: 1.1, seed: s, grain, wear: 0.6 });
  for (const f of [1, -1]) { out.push({ g: bx(IL, IH, 0.01, m, 0.002, k(2 + f)), p: [0, yc, f * (zf - 0.005)], c: 0.5 }, { g: bx(0.01, IH, ID - 0.02, m, 0.002, k(5 + f, 'z')), p: [f * (xf - 0.005), yc, 0], c: 0.5 }); }
  out.push({ g: bx(IL - 0.01, 0.012, ID - 0.01, m, 0.002, k(9)), p: [0, y0 + 0.006, 0], c: 0.6 });
  const B = 0.052, t = 0.007;
  for (const f of [1, -1]) {
    for (const y of [y0 + B / 2, y0 + IH - B / 2]) { out.push({ g: bx(IL + 0.012, B, t, m, 0.002, k(11 + f)), p: [0, y, f * (zf + t / 2)] }, { g: bx(t, B, ID + 0.012, m, 0.002, k(13 + f, 'z')), p: [f * (xf + t / 2), y, 0] }); out.push(...nails(row(11, [-xf + 0.03, y, f * (zf + t)], [xf - 0.03, y, f * (zf + t)]), 0.0088, m, [0, f > 0 ? 0 : Math.PI, 0]), ...nails(row(6, [f * (xf + t), y, -zf + 0.05], [f * (xf + t), y, zf - 0.05]), 0.0088, m, [0, f * Math.PI / 2, 0])); }
    for (const x of [-xf + B / 2, 0, xf - B / 2]) { out.push({ g: bx(B, IH - B * 2, t, m, 0.002, k(15 + x * 8, 'y')), p: [x, yc, f * (zf + t / 2)] }, ...nails(row(5, [x, y0 + B + 0.03, f * (zf + t)], [x, y0 + IH - B - 0.03, f * (zf + t)]), 0.0088, m, [0, f > 0 ? 0 : Math.PI, 0])); }
    for (const z of [-zf + B / 2, zf - B / 2]) out.push({ g: bx(t, IH - B * 2, B, m, 0.002, k(18, 'y')), p: [f * (xf + t / 2), yc, z] });
    out.push(...dropRing(f * (xf + 0.001), yc + 0.05, 0, 0.062, m, [0, f * Math.PI / 2, 0]));
    for (const z of [1, -1]) out.push({ g: cy(0.036, 0.028, 0.07, m, { k: 1.4 }), p: [f * (xf - 0.07), 0.035, z * (zf - 0.07)], c: 0.8 });
  }
  for (const x of [-IX, IX]) out.push(...staple(x, y0 + IH - 0.092, zf));
  return out;
});
const ichLid = () => build('ich|lid', () => {
  const m: MatName = 'iron', out: Part[] = [], t = 0.007, B = 0.055, W = IL + 0.03, D = ID + 0.03, k = (s: number, grain: 'x' | 'z' = 'x'): GO => ({ k: 1.1, seed: s, grain, wear: 0.6 });
  out.push({ g: bx(W, 0.045, D, m, 0.006, k(30)), p: [0, 0.0235, 0], c: 0.9 });
  for (const z of [-1, 0, 1]) out.push({ g: bx(W - 0.004, t, B, m, 0.002, k(31 + z)), p: [0, 0.046 + t / 2, z * (D / 2 - B / 2 - 0.003)] }, ...nails(row(11, [-W / 2 + 0.03, 0.046 + t, z * (D / 2 - B / 2 - 0.003)], [W / 2 - 0.03, 0.046 + t, z * (D / 2 - B / 2 - 0.003)]), 0.0088, m, [-Math.PI / 2, 0, 0]));
  for (const x of [-1, 1]) out.push({ g: bx(B, t, D - 0.004, m, 0.002, k(35 + x, 'z')), p: [x * (W / 2 - B / 2 - 0.002), 0.0463 + t / 2, 0] });
  out.push(...nails(row(12, [-W / 2 + 0.03, 0.024, D / 2], [W / 2 - 0.03, 0.024, D / 2]), 0.005));
  for (const x of [-IX, IX]) out.push(...haspStrap(0.125).map((q): Part => ({ ...q, p: [x, q.p![1] + 0.034, D / 2 + 0.003] })));
  return out;
});
/** Heavy riveted iron chest with two hasps. locked = both locks; locks = 0, 1 or 2 overrides it (one source says one of the two was open). */
export const IronChest: React.FC<ContainerProps & { locks?: 0 | 1 | 2 }> = ({ locks, ...p }) => {
  const I = pm('iron', { tint: '#d6d0c8', bump: 0.6, rough: 0.85 }), { open = 0, full = true, locked, seed = 1 } = p, n = locks ?? (locked ? 2 : 0);
  return <Chest {...p} hingeY={0.531} hingeZ={-ID / 2 - 0.012} max={98} body={<Me g={ichBody()} m={I} />} lid={<Me g={ichLid()} m={I} />}
    inside={full && open > 0.01 && <><Bundles w={IL - 0.12} d={0.3} y={0.33} n={4} seed={seed + 3} s={1.05} /><Block size={[IL - 0.05, 0.24, ID - 0.05]} mat={mat('paper', { tint: '#5a4c40' })} tile={[0.3, 0.3]} r={0.04} position={[0, 0.22, 0]} receiveShadow /></>}
    locks={<>{n > 0 && <SmallLock at={[-IX, 0.07 + IH - 0.092, ID / 2 + 0.006]} seed={seed} />}{n > 1 && <SmallLock at={[IX, 0.07 + IH - 0.092, ID / 2 + 0.006]} metal="brass" seed={seed + 1} />}</>} />;
};

// old chest whose cross-section is a triangle; only the ridge at the top opens
const TL = 1.24, TB = 0.4, TH = 0.7, TY = 0.05, TS = 0.455; // length, half base, height, lift of the runners, height at which the lid starts
const triZ = (y: number, inset = 0) => (TB - inset) * (1 - y / TH);
const triWood = () => build('tri|wood', () => {
  const m: MatName = 'teak', out: Part[] = [], n = 3, T = 0.034;
  for (const f of [1, -1]) for (let i = 0; i < n; i++) {
    const a = (TS * i) / n + 0.0015, b = (TS * (i + 1)) / n - 0.0015, q: [number, number][] = [[f * triZ(a), a], [f * triZ(b), b], [f * (triZ(b) - T), b], [f * (triZ(a) - T), a]];
    out.push({ ...along(f > 0 ? q : q.reverse(), TL - 0.01, m, 0.003, { seed: i + f + 3, k: 1.1 }), p: [0, TY, 0], c: 0.88 + 0.12 * ((i + (f > 0 ? 1 : 0)) % 2) });
  }
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { // end boards, laid flat like the sides
    const a = (TS * i) / n + 0.0015, b = (TS * (i + 1)) / n - 0.0015;
    out.push({ ...along([[triZ(a, 0.02), a], [triZ(b, 0.02), b], [-triZ(b, 0.02), b], [-triZ(a, 0.02), a]], 0.036, m, 0.003, { seed: 9 + s + i, grain: 'x', k: 1.1 }), p: [s * (TL / 2 - 0.022), TY, 0], c: 0.84 + 0.1 * (i % 2) });
  }
  out.push({ g: bx(TL - 0.06, 0.03, TB * 2 - 0.08, m, 0.003, { grain: 'x', seed: 5 }), p: [0, TY + 0.015, 0], c: 0.6 });
  for (const s of [-1, 1]) out.push({ g: bx(0.1, TY + 0.012, TB * 2 + 0.05, m, 0.008, { grain: 'z', seed: 14 + s }), p: [s * (TL / 2 - 0.17), (TY + 0.012) / 2, 0], c: 0.78 });
  return out;
});
const slopeA = Math.atan2(TB, TH); // lean of the sides from the vertical
const TXS = [-TL / 2 + 0.035, -TL / 6, TL / 6, TL / 2 - 0.035];
const triStraps = (y0: number, y1: number, nn: number): Part[] => {
  const m: MatName = 'iron', out: Part[] = [], len = (y1 - y0) / Math.cos(slopeA), ym = (y0 + y1) / 2;
  for (const f of [1, -1]) for (const x of TXS) {
    const w = Math.abs(x) > 0.4 ? 0.064 : 0.05;
    out.push({ g: bx(w, len, 0.006, m, 0.0018, { k: 1.4, seed: x * 7 + f, grain: 'y', wear: 0.6 }), p: [x, ym, f * (triZ(ym) + 0.003)], r: [f * -slopeA, 0, 0] });
    for (let i = 0; i < nn; i++) { const y = mix(y0 + 0.025, y1 - 0.025, nn === 1 ? 0.5 : i / (nn - 1)); out.push({ g: dome(0.0072, m, { seg: 8 }), p: [x, y + 0.0035, f * (triZ(y) + 0.0055)], r: [f > 0 ? -slopeA : Math.PI + slopeA, 0, 0] }); }
  }
  // iron edging on the ends
  for (const s of [-1, 1]) for (const f of [1, -1]) out.push({ g: bx(0.005, len, 0.05, m, 0.0015, { k: 1.4, grain: 'y', wear: 0.6 }), p: [s * (TL / 2 - 0.001), ym, f * (triZ(ym) - 0.026)], r: [f * -slopeA, 0, 0] });
  return out;
};
const triIron = () => build('tri|iron', () => {
  const m: MatName = 'iron', out = triStraps(0.002, TS - 0.004, 5).map((q): Part => ({ ...q, p: [q.p![0], q.p![1] + TY, q.p![2]] }));
  for (const f of [1, -1]) out.push({ g: bx(TL + 0.008, 0.05, 0.006, m, 0.0018, { k: 1.4, wear: 0.6 }), p: [0, TY + 0.03, f * (triZ(0.03) + 0.006)], r: [f * -slopeA, 0, 0] });
  for (const s of [-1, 1]) { out.push({ g: bx(0.005, 0.05, TB * 2 - 0.05, m, 0.0015, { k: 1.4, grain: 'z' }), p: [s * (TL / 2), TY + 0.03, 0] }, ...dropRing(s * (TL / 2 - 0.003), TY + 0.27, 0, 0.055, m, [0, s * Math.PI / 2, 0])); }
  const y = TS - 0.075, st = staple(0, 0, 0), e = new THREE.Euler(-slopeA, 0, 0);
  for (const q of st) { const v = new THREE.Vector3(...q.p!).applyEuler(e); out.push({ ...q, p: [v.x, v.y + y + TY, v.z + triZ(y)], g: q.g.clone().applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(q.r ?? [0, 0, 0])))), r: [-slopeA, 0, 0] }); }
  return out;
});
const triLidWood = () => build('tri|lidw', () => {
  const m: MatName = 'teak', out: Part[] = [], T = 0.03, top = TH - 0.045;
  for (const f of [1, -1]) for (let i = 0; i < 2; i++) {
    const a = mix(TS + 0.002, top, i / 2) + 0.001, b = mix(TS + 0.002, top, (i + 1) / 2) - 0.001, q: [number, number][] = [[f * triZ(a), a], [f * triZ(b), b], [f * Math.max(0.001, triZ(b) - T), b], [f * (triZ(a) - T), a]];
    out.push({ ...along(f > 0 ? q : q.reverse(), TL - 0.01, m, 0.0018, { seed: 30 + i + f, k: 1.1 }), c: 0.9 + 0.08 * i });
  }
  out.push(along([[0.03, top - 0.012], [0.026, TH - 0.012], [0.012, TH + 0.008], [-0.012, TH + 0.008], [-0.026, TH - 0.012], [-0.03, top - 0.012]], TL + 0.03, m, 0.004, { seed: 40, k: 1.1 }));
  for (const s of [-1, 1]) out.push({ ...along([[triZ(TS, 0.02), TS + 0.002], [triZ(top, 0.02), top], [-triZ(top, 0.02), top], [-triZ(TS, 0.02), TS + 0.002]], 0.036, m, 0.003, { seed: 44 + s, grain: 'x', k: 1.1 }), p: [s * (TL / 2 - 0.022), 0, 0], c: 0.86 });
  return out;
});
const triLidIron = () => build('tri|lidi', () => {
  const m: MatName = 'iron', out = triStraps(TS + 0.004, TH - 0.03, 3);
  for (const x of TXS) out.push({ ...along([[0.034, TH - 0.045], [0.03, TH - 0.012], [0.014, TH + 0.013], [-0.014, TH + 0.013], [-0.03, TH - 0.012], [-0.034, TH - 0.045], [-0.028, TH - 0.045], [-0.024, TH - 0.013], [-0.012, TH + 0.007], [0.012, TH + 0.007], [0.024, TH - 0.013], [0.028, TH - 0.045]], 0.05, m, 0.001, { k: 1.4, wear: 0.6 }), p: [x, 0, 0] });
  // hasp: lies on the front slope and reaches over the staple below
  const e = new THREE.Euler(-slopeA, 0, 0);
  for (const q of haspStrap(0.12)) { const v = new THREE.Vector3(0, q.p![1] + 0.035, 0.0085).applyEuler(e); out.push({ ...q, p: [0, v.y + TS, v.z + triZ(TS)], r: [-slopeA, 0, 0] }); }
  return out;
});
/** Old heavy chest with a triangular cross-section (ridge along X); only the top of the ridge lifts, hinged at the back.
 *  Turn it about 35 to 60 degrees so the triangular end shows. */
export const TriChest: React.FC<ContainerProps> = (p) => {
  const W = pm('teak', { tint: '#7d6455', rough: 1.05 }), I = pm('iron', OLDIRON), { locked, seed = 1 } = p, y = TS - 0.075;
  return <Chest {...p} hingeY={TY + TS} hingeZ={-triZ(TS)} max={118} body={<><Me g={triWood()} m={W} /><Me g={triIron()} m={I} /></>} lid={<group position={[0, -TY - TS + TY, 0]}><Me g={triLidWood()} m={W} /><Me g={triLidIron()} m={I} /></group>}
    locks={locked && <SmallLock at={[0, TY + y + 0.004, triZ(y) + 0.012]} seed={seed} />} />;
};

// new teak chest, 4.5 x 2.5 x 2.5 feet, brass lined
const NL = 1.372, NH = 0.762, ND = 0.762, NB = 0.6;
const ntWood = () => build('nt|wood', () => {
  const m: MatName = 'teak', out: Part[] = [], T = 0.03, y0 = 0.05, h = NB - y0, yc = y0 + h / 2, L = NL - 0.02, D = ND - 0.02, o = (s: number, grain: 'x' | 'y' | 'z' = 'x'): GO => ({ grain, seed: s, k: 1.9, wear: 0.15 });
  const face = (w: number, seed: number, n: number): Part[] => { // framed panels in the XY plane, facing +Z
    const st = 0.075, q: Part[] = [{ g: bx(w, st, T, m, 0.003, o(seed)), p: [0, h / 2 - st / 2, 0] }, { g: bx(w, st, T, m, 0.003, o(seed + 1)), p: [0, -h / 2 + st / 2, 0] }];
    for (let i = 0; i <= n; i++) q.push({ g: bx(st, h - st * 2, T, m, 0.003, o(seed + 2 + i, 'y')), p: [-w / 2 + st / 2 + (i * (w - st)) / n, 0, 0] });
    const pw = (w - st) / n - st;
    for (let i = 0; i < n; i++) { const x = -w / 2 + st + pw / 2 + i * (pw + st); q.push({ g: bx(pw + 0.004, h - st * 2 + 0.004, T * 0.45, m, 0.001, o(seed + 8 + i)), p: [x, 0, 0], c: 0.88 }, { g: bx(pw - 0.05, h - st * 2 - 0.05, T * 0.9, m, 0.007, o(seed + 12 + i)), p: [x, 0, 0], c: 0.97 }); }
    return q;
  };
  const put = (ps: Part[], pos: V3, ry: number) => { out.push({ g: bake(ps), p: pos, r: [0, ry, 0] }); };
  put(face(L, 1, 3), [0, yc, D / 2 - T / 2], 0); put(face(L, 21, 3), [0, yc, -D / 2 + T / 2], Math.PI);
  put(face(D - T * 2, 41, 2), [L / 2 - T / 2, yc, 0], Math.PI / 2); put(face(D - T * 2, 61, 2), [-L / 2 + T / 2, yc, 0], -Math.PI / 2);
  out.push({ g: bx(L - 0.02, 0.022, D - 0.02, m, 0.002, o(80)), p: [0, y0 + 0.011, 0] }, { g: bx(NL, 0.055, ND, m, 0.006, o(81)), p: [0, 0.0275, 0] });
  return out;
});
const ntBrass = () => build('nt|brass', () => {
  const m: MatName = 'brass', out: Part[] = [], L = NL - 0.02, D = ND - 0.02, T = 0.03, y0 = 0.072, h = NB - y0, k: GO = { k: 0.7, wear: 0.3 };
  // lining: thin sheets inside, folded over the rim
  for (const s of [-1, 1]) {
    out.push({ g: bx(L - T * 2, h, 0.0025, m, 0.0006, { ...k, seed: 3 + s }), p: [0, y0 + h / 2, s * (D / 2 - T - 0.0015)] }, { g: bx(0.0025, h, D - T * 2, m, 0.0006, { ...k, seed: 6 + s }), p: [s * (L / 2 - T - 0.0015), y0 + h / 2, 0] });
    out.push({ g: bx(L - 0.004, 0.0025, T + 0.002, m, 0.0008, k), p: [0, NB + 0.0008, s * (D / 2 - T / 2)] }, { g: bx(T + 0.002, 0.0025, D - 0.004, m, 0.0008, k), p: [s * (L / 2 - T / 2), NB + 0.0008, 0] });
    for (const f of [1, -1]) for (const y of [0.1, NB - 0.045]) { out.push({ g: bx(0.08, 0.08, 0.003, m, 0.001, k), p: [s * (L / 2 - 0.038), y, f * (D / 2 + 0.0015)] }, { g: bx(0.003, 0.08, 0.08, m, 0.001, k), p: [s * (L / 2 + 0.0015), y, f * (D / 2 - 0.038)] }, ...nails([[s * (L / 2 - 0.06), y, f * (D / 2 + 0.003)], [s * (L / 2 - 0.018), y + 0.022, f * (D / 2 + 0.003)], [s * (L / 2 - 0.018), y - 0.022, f * (D / 2 + 0.003)]], 0.0036, m, [0, f > 0 ? 0 : Math.PI, 0])); }
    out.push(...dropRing(s * (L / 2 + 0.001), 0.4, 0, 0.055, m, [0, s * Math.PI / 2, 0]));
  }
  out.push({ g: bx(L - T * 2, 0.0025, D - T * 2, m, 0.0006, { ...k, seed: 9 }), p: [0, y0 + 0.002, 0] }, ...staple(0, NB - 0.085, D / 2, m));
  return out;
});
const ntLidWood = () => build('nt|lidw', () => {
  const m: MatName = 'teak', out: Part[] = [], o = (s: number, grain: 'x' | 'z' = 'x'): GO => ({ grain, seed: s, k: 1.9, wear: 0.15 }), H = NH - NB;
  out.push({ g: bx(NL, 0.04, ND, m, 0.007, o(90)), p: [0, H - 0.02, 0] }, { g: bx(NL - 0.09, 0.012, ND - 0.09, m, 0.005, o(94)), p: [0, H + 0.002, 0], c: 1.05 });
  for (const s of [-1, 1]) out.push({ g: bx(NL - 0.014, H - 0.036, 0.03, m, 0.004, o(91 + s)), p: [0, (H - 0.036) / 2 + 0.002, s * (ND / 2 - 0.022)] }, { g: bx(0.03, H - 0.036, ND - 0.074, m, 0.004, o(96 + s, 'z')), p: [s * (NL / 2 - 0.022), (H - 0.036) / 2 + 0.002, 0] });
  return out;
});
const ntLidBrass = () => build('nt|lidb', () => {
  const m: MatName = 'brass', H = NH - NB;
  return [{ g: bx(NL - 0.076, 0.003, ND - 0.076, m, 0.0006, { k: 0.7 }), p: [0, H - 0.043, 0] }, ...haspStrap(0.13, m).map((q): Part => ({ ...q, p: [0, q.p![1] + 0.045, ND / 2 + 0.002] })),
    ...[-1, 1].flatMap((s) => [-1, 1].map((f): Part => ({ g: bx(0.085, 0.045, 0.085, m, 0.008, { k: 1 }), p: [s * (NL / 2 - 0.04), H - 0.0205, f * (ND / 2 - 0.04)] })))];
});
// new brass sheet: no tarnish, only the fine dents of the base brass
const NEWBRASS = () => plain('newbrass', () => { const b = mat('brass'); const m = new THREE.MeshStandardMaterial({ color: '#c79a4a', metalness: 1, roughness: 0.42, normalMap: b.normalMap, vertexColors: true, envMapIntensity: b.envMapIntensity }); m.normalScale.set(0.35, 0.35); return m; });
/** New teak chest, 4.5 ft long, 2.5 ft high and deep, lined with brass sheet. */
export const NewTeakChest: React.FC<ContainerProps> = (p) => {
  const W = pm('teak', NEWWOOD), B = NEWBRASS(), { open = 0, full = false, locked, seed = 1 } = p;
  return <Chest {...p} hingeY={NB + 0.003} hingeZ={-ND / 2 + 0.01} max={100} body={<><Me g={ntWood()} m={W} /><Me g={ntBrass()} m={B} /></>} lid={<><Me g={ntLidWood()} m={W} /><Me g={ntLidBrass()} m={B} /></>}
    inside={full && open > 0.01 && <Bundles w={NL - 0.2} d={0.4} y={0.077} n={5} seed={seed + 3} s={1.15} />}
    locks={locked && <SmallLock modern metal="brass" at={[0, NB - 0.085, ND / 2 - 0.004]} seed={seed} />} />;
};

// ── 4. earthen lamp ──────────────────────────────────────────────────────────────────────────────────────────────────
const clay = () => plain('clay', () => new THREE.MeshStandardMaterial({ map: canvasMap('clay', 256, 256, (g, W, H) => {
  const r = rng(31);
  g.fillStyle = '#a5603c'; g.fillRect(0, 0, W, H);
  blotch(g, W, H, r, 40, [15, 90], (a) => `rgba(60,28,14,${a})`, [0.04, 0.2]); blotch(g, W, H, r, 40, [8, 60], (a) => `rgba(214,150,104,${a})`, [0.04, 0.2]);
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? 'rgba(50,24,12,0.25)' : 'rgba(230,180,140,0.2)'; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1); }
  for (let y = 0; y < H; y += 5) { g.fillStyle = `rgba(50,22,10,${0.04 + r() * 0.09})`; g.fillRect(0, y, W, 1.5); } // finger marks of the wheel
}), roughness: 0.88, vertexColors: true }));
const diyaBowl = () => once('diya', () => {
  const pr = new THREE.SplineCurve(([[0.0005, 0], [0.02, 0], [0.024, 0.002], [0.036, 0.011], [0.0445, 0.022], [0.0468, 0.03], [0.0455, 0.0318], [0.0432, 0.03], [0.04, 0.022], [0.031, 0.0135], [0.016, 0.009], [0.0005, 0.0085]] as [number, number][]).map(([a, b]) => new THREE.Vector2(a, b))).getPoints(44).map((q): [number, number] => [q.x, q.y]);
  const g = lt(pr, 'iron', { seg: 96, k: 2 });
  const w = warp(g, (v) => { // the rim is pinched into a spout toward +Z
    const a = Math.atan2(v.x, v.z), R = Math.hypot(v.x, v.z), k = Math.exp(-(a * a) / 0.16) * ss(0.02, 0.046, R), sd = Math.exp(-((Math.abs(a) - 0.72) ** 2) / 0.09) * ss(0.02, 0.046, R);
    const m = 1 + 0.42 * k - 0.1 * sd + 0.012 * Math.sin(a * 5);
    v.x *= m * (1 - 0.35 * k); v.z *= m; v.y += 0.003 * k;
  }, 85);
  return shade(w, (p, n) => (1 - 0.5 * ss(-0.2, 0.5, n.y) * (1 - ss(0.026, 0.044, Math.hypot(p.x, p.z)))) * (1 - 0.72 * ss(0.045, 0.063, p.z)) * (0.75 + 0.25 * clamp01(p.y / 0.02)));
});
const flameMat = () => plain('flame', () => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uB: { value: 1 }, uS: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; vec4 c = modelViewMatrix * vec4(0.0,0.0,0.0,1.0); float s = length(modelMatrix[0].xyz); vec3 up = normalize((viewMatrix * vec4(0.0,1.0,0.0,0.0)).xyz); vec3 side = normalize(cross(up, vec3(0.0,0.0,1.0))); c.xyz += (side * position.x + up * position.y) * s; gl_Position = projectionMatrix * c; }',
  fragmentShader: `uniform float uT; uniform float uB; uniform float uS; varying vec2 vUv;
    void main(){ float y = vUv.y * 1.16 - 0.1; float x = (vUv.x - 0.5) * 1.7;
      x -= uS * y * y * 0.34 + 0.035 * sin(y * 7.0 - uT * 9.0) * y * y;
      float w = 0.34 * pow(max(0.0, y + 0.04), 0.42) * pow(max(0.0, 1.0 - y), 0.86) * 1.55;
      float d = abs(x) / max(w, 0.001); float inside = (y > -0.04 && y < 1.0) ? 1.0 - smoothstep(0.55, 1.05, d) : 0.0;
      float core = (1.0 - smoothstep(0.3, 0.95, d)) * smoothstep(0.04, 0.26, y) * (1.0 - smoothstep(0.62, 1.0, y));
      float dark = (1.0 - smoothstep(0.0, 0.55, d)) * (1.0 - smoothstep(0.0, 0.2, y));
      vec3 c = mix(vec3(1.0, 0.36, 0.05), vec3(1.0, 0.66, 0.2), 1.0 - smoothstep(0.1, 0.9, d)); c = mix(c, vec3(1.0, 0.93, 0.72), core);
      c = mix(c, vec3(0.16, 0.2, 0.55), (1.0 - smoothstep(0.02, 0.13, y)) * 0.75); float a = inside * (1.0 - 0.45 * dark) * smoothstep(1.0, 0.72, y);
      gl_FragColor = vec4(c * a * uB, a); }`,
  transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
}));
/** A living oil flame, standing on its origin, always turned to the camera. size = height in metres (default 0.034). */
export const Flame: React.FC<{ t: number; position?: V3; size?: number; on?: number; seed?: number }> = ({ t, position = [0, 0, 0], size = 0.034, on = 1, seed = 0 }) => {
  const m = useMemo(() => (flameMat() as THREE.ShaderMaterial).clone(), []), f = flicker(t, 0.1, seed), sway = Math.sin(t * 2.3 + seed) * 0.45 + Math.sin(t * 6.7 + seed * 2) * 0.3 + Math.sin(t * 12.1 + seed) * 0.12;
  m.uniforms.uT.value = t + seed * 3; m.uniforms.uB.value = Math.min(1.15, f) * Math.min(1, on * 1.4); m.uniforms.uS.value = sway;
  if (on <= 0.01) return null;
  const h = size * (0.35 + 0.65 * on);
  return (
    <group position={position}>
      <mesh geometry={once('flameq', () => new THREE.PlaneGeometry(0.8, 1).translate(0, 0.42, 0))} material={m} scale={h * (1 + (f - 1) * 1.4)} renderOrder={21} />
      <Glow pos={[0, h * 0.42, 0]} size={h * 9} color="#ff9a3c" opacity={0.3 * f * on} />
      <Glow pos={[0, h * 0.42, 0]} size={h * 3} color="#ffc070" opacity={0.42 * f * on} />
    </group>
  );
};
export type DiyaProps = GroupProps & {
  /** seconds: drives the flicker */ t: number;
  /** 0 = unlit .. 1 = burning (animate it to light the lamp) */ lit?: number;
  /** strength of its real light: 1 = like LampLight 1; 0 (default) = flame only, add your own LampLight flame={false} */ light?: number;
  castShadow?: boolean; seed?: number;
};
/** Small earthen oil lamp, about 10 cm across, spout and flame toward +Z. Origin = bottom centre. Flame at DIYA_FLAME. */
export const Diya: React.FC<DiyaProps> = ({ t, lit = 1, light = 0, castShadow = false, seed = 0, ...rest }) => (
  <group {...rest}>
    <Me g={diyaBowl()} m={clay()} noCast={light > 0} />
    <Me g={once('diyaoil', () => shade(flat(new THREE.CircleGeometry(0.0385, 40).rotateX(-Math.PI / 2)), () => 1))} m={plain('oil', () => new THREE.MeshStandardMaterial({ color: '#1f0f03', roughness: 0.08, metalness: 0.1, envMapIntensity: 2.2, vertexColors: true }))} position={[0, 0.0232, 0]} noCast />
    <Me g={once('diyawick', () => shade(tb([[0.012, 0.0225, -0.008], [0.004, 0.025, 0.018], [0, 0.0275, 0.044], [0, 0.034, 0.058]], 0.0022, 'paper', { seg: 24, rs: 7 }), (p) => (p.z > 0.053 ? 0.08 : p.z > 0.046 ? 0.5 : 1)))} m={paint('#d9c7a0', 0.95)} noCast />
    <Flame t={t} on={lit} seed={seed} position={[0, 0.0335, 0.058]} />
    {light > 0 && <LampLight pos={[0, 0.13, 0.045]} t={t} flame={false} intensity={light * lit} castShadow={castShadow} seed={seed} />}
  </group>
);
/** Position of the flame's bright centre relative to the Diya. */
export const DIYA_FLAME: V3 = [0, 0.055, 0.058];

// ── 5. search lamp and iron pipe ─────────────────────────────────────────────────────────────────────────────────────
const lampBody = () => build('slamp|body', () => {
  const m: MatName = 'iron', X: V3 = [Math.PI / 2, 0, 0]; // front toward +Z, glass at z = 0
  return [
    { g: lt([[0.03, -0.15], [0.036, -0.147], [0.038, -0.14], [0.038, -0.06], [0.046, -0.045], [0.062, -0.022], [0.064, -0.018], [0.064, 0.004], [0.062, 0.007], [0.056, 0.007], [0.055, -0.004]], m, { seg: 40, k: 2 }), r: X },
    { g: lt([[0, -0.151], [0.03, -0.151], [0.03, -0.149]], m, { seg: 32 }), r: X },
    ...[0, 1, 2, 3, 4].map((i): Part => ({ g: ring(0.0383, 0.0016, m, { seg: 32, rs: 6 }), p: [0, 0, -0.075 - i * 0.012], c: 0.7 })),
    { g: tb([[0, 0.036, -0.14], [0, 0.075, -0.13], [0, 0.082, -0.09], [0, 0.076, -0.045], [0, 0.05, -0.034]], 0.0085, m, { seg: 30, rs: 12, k: 2 }) }, { g: bx(0.012, 0.007, 0.02, m, 0.002), p: [0, 0.091, -0.075], c: 2 },
  ];
});
const reflector = () => build('slamp|refl', () => [{ g: lt([[0.0075, -0.03], [0.02, -0.026], [0.038, -0.016], [0.05, -0.004], [0.056, 0.002]], 'steel', { seg: 40 }), r: [Math.PI / 2, 0, 0] }, { g: ring(0.0592, 0.0042, 'steel', { seg: 40, rs: 10 }), p: [0, 0, 0.005] }]);
export type SearchLampProps = {
  /** position of the glass, and the point it shines at */ pos: V3; target: V3;
  /** 0 = off .. 1 = on */ on?: number;
  /** half angle of the beam in degrees (default 9), strength of light (1 = stone 6 m away), strength of the visible beam 0..1 */ angle?: number; intensity?: number; cone?: number;
  /** beam length in metres (default: to the target) */ length?: number;
  castShadow?: boolean; color?: string;
};
/** Hand-held electric search light, 21 cm long, with its beam. It turns itself to face the target. */
export const SearchLamp: React.FC<SearchLampProps> = ({ pos, target, on = 1, angle = 9, intensity = 1, cone = 0.3, length, castShadow = false, color = '#e8f0ff' }) => {
  const d = new THREE.Vector3(target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]).normalize();
  const f: V3 = [pos[0] + d.x * 0.012, pos[1] + d.y * 0.012, pos[2] + d.z * 0.012];
  return (
    <>
      <group position={pos} rotation={[-Math.asin(d.y), Math.atan2(d.x, d.z), 0, 'YXZ'] as unknown as V3}>
        <Me g={lampBody()} m={plain('lampblack', () => new THREE.MeshStandardMaterial({ color: '#4a4d4c', roughness: 0.42, metalness: 0.6, vertexColors: true }))} noCast />
        <Me g={reflector()} m={plain('refl', () => { const m = (pm('steel') as THREE.MeshStandardMaterial).clone(); m.side = THREE.DoubleSide; return m; })} noCast />
        <mesh position={[0, 0, -0.018]}><sphereGeometry args={[0.009, 16, 10]} /><meshBasicMaterial color={on > 0.02 ? color : '#777b80'} toneMapped={false} /></mesh>
        <mesh position={[0, 0, 0.004]}><circleGeometry args={[0.057, 40]} /><meshBasicMaterial color={color} transparent opacity={0.08 + 0.8 * on} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      </group>
      <SearchLight pos={f} target={target} angle={angle} intensity={intensity * on} cone={cone * on} length={length} castShadow={castShadow} color={color} />
      {on > 0.02 && <Glow pos={f} size={0.3} color={color} opacity={0.5 * on} />}
    </>
  );
};
export type IronPipeProps = GroupProps & {
  /** length in metres (default 3) */ length?: number; /** radius in metres (default 0.011) */ radius?: number;
  /** 0..1: slides `travel` metres along -Z (default travel = 0.8 x length) */ push?: number; travel?: number;
  /** chalk marks every half metre (default true) */ marks?: boolean;
};
/** Long thin iron pipe lying along Z. Origin = its front tip at push 0 (put it at the grille); the rest extends toward +Z. */
export const IronPipe: React.FC<IronPipeProps> = ({ length = 3, radius = 0.011, push = 0, travel = length * 0.8, marks = true, ...rest }) => (
  <group {...rest}>
    <group position={[0, 0, -push * travel]}>
      <Me g={build(`pipe|${length}|${radius}`, () => {
        const w = 0.0022, g = lt([[radius - w, -length / 2 + 0.05], [radius - w, -length / 2], [radius, -length / 2], [radius, length / 2], [radius - w, length / 2], [radius - w, length / 2 - 0.05]], 'iron', { seg: 20 });
        return [{ g, p: [0, 0, length / 2], r: [Math.PI / 2, 0, 0] }, { g: cy(radius * 1.35, radius * 1.35, 0.035, 'iron', { b: 0.002 }), p: [0, 0, length * 0.62], r: [Math.PI / 2, 0, 0] }];
      })} m={pm('iron', { rough: 0.8 })} />
      {marks && <Me g={build(`pipemarks|${length}|${radius}`, () => Array.from({ length: Math.floor(length / 0.5 - 0.01) }, (_, i): Part => ({ g: flat(new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, 0.014, 20, 1, true)), p: [0, 0, (i + 1) * 0.5], r: [Math.PI / 2, 0, 0] })))} m={paint('#d8d2c2', 0.95)} noCast />}
    </group>
  </group>
);

// ── 7. coins ─────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Coin radius and thickness in metres. */
export const COIN = { r: 0.012, h: 0.0021 };
const coinGeo = (fine: boolean) => build(`coin|${fine}`, () => {
  const { r, h } = COIN, m: MatName = 'gold', seg = fine ? 56 : 20, out: Part[] = [];
  const irregular = (g: G) => warp(g, (v) => { const a = Math.atan2(v.z, v.x), k = 1 + 0.018 * Math.sin(a * 2 + 1) + 0.012 * Math.sin(a * 5) + 0.008 * Math.sin(a * 9 + 2); v.x *= k; v.z *= k; }, 40);
  out.push({ g: irregular(boxUV(lt([[0, -h * 0.3], [r * 0.84, -h * 0.3], [r * 0.88, -h * 0.5], [r * 0.97, -h * 0.5], [r, -h * 0.32], [r, h * 0.32], [r * 0.97, h * 0.5], [r * 0.88, h * 0.5], [r * 0.84, h * 0.3], [0, h * 0.3]], m, { seg }), m, 3)) });
  if (fine) for (const f of [1, -1]) {
    const y = f * h * 0.3, up: V3 = [-f * Math.PI / 2, 0, 0];
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; out.push({ g: dome(0.00055, m, { seg: 7 }), p: [Math.cos(a) * r * 0.76, y, Math.sin(a) * r * 0.76], r: up }); }
    // worn marks: a sprig of leaves and dots, no emblem
    const stroke = (pts: [number, number][], w: number) => out.push({ g: tb(pts.map(([x, z]): V3 => [x * r, y, z * r]), w, m, { seg: 14, rs: 6 }), s: [1, 1, 1] });
    stroke([[-0.1, 0.48], [0.02, 0.2], [0, -0.1], [0.08, -0.46]], 0.00042);
    for (const [z, q] of [[0.26, 1], [0.08, -1], [-0.1, 1], [-0.26, -1]]) { stroke([[0.01, z], [q * 0.22, z - 0.07], [q * 0.38, z - 0.24]], 0.0004); stroke([[0.01, z], [q * 0.13, z - 0.19], [q * 0.38, z - 0.24]], 0.00034); }
    for (const [x, z] of [[-0.42, 0.3], [0.45, 0.32], [-0.48, -0.1], [0.5, 0.02], [-0.3, -0.42]]) out.push({ g: dome(0.0007, m, { seg: 8 }), p: [x * r, y, z * r], r: up });
  }
  else for (const f of [1, -1]) { // coins of a pile: a ring and a few worn strokes are enough
    const y = f * h * 0.3;
    out.push({ g: ring(r * 0.72, 0.00042, m, { seg: 16, rs: 4 }), p: [0, y, 0], r: [Math.PI / 2, 0, 0], c: 1.1 });
    for (const [x, z, a, l] of [[0, 0.02, 0, 0.9], [-0.2, 0.14, 0.7, 0.42], [0.2, -0.06, -0.7, 0.42], [-0.2, -0.24, 0.7, 0.36], [0.2, 0.3, -0.7, 0.3]]) out.push({ g: boxUV(shade(flat(new THREE.BoxGeometry(0.0009, 0.0007, l * r)), () => 1), m, 3), p: [x * r, y, z * r], r: [0, a, 0] });
  }
  return out;
});
/** One old gold coin, 24 mm, seen flat on (it faces +Z). turn 0..1 = one full turn about its upright axis. Origin = centre. Scale it up freely. */
export const Coin: React.FC<GroupProps & { turn?: number; lean?: number }> = ({ turn = 0, lean = 0, ...rest }) => (
  <group {...rest}><group rotation={[0, turn * Math.PI * 2, lean * DEG]}><Me g={coinGeo(true)} m={pm('gold')} rotation={[Math.PI / 2, 0, 0]} /></group></group>
);
const pileCache = new Map<string, Copy[]>();
const pileItems = (max: number, spread: number, seed: number): Copy[] => {
  const key = `${max}|${spread}|${seed}`, hit = pileCache.get(key);
  if (hit) return hit;
  // coins are dropped one by one on a height map; each comes to rest on the highest spots below it
  const r = rng(seed * 71 + 9), C = 0.004, N = 160, map = new Float32Array(N * N), items: Copy[] = [], R = COIN.r;
  const at = (x: number, z: number) => map[Math.min(N - 1, Math.max(0, Math.floor(z / C + N / 2))) * N + Math.min(N - 1, Math.max(0, Math.floor(x / C + N / 2)))];
  for (let i = 0; i < max; i++) {
    const grow = 0.35 + 0.65 * Math.sqrt(i / Math.max(60, max));
    let x = 0, z = 0, best = 9;
    for (let k = 0; k < 2; k++) { // of two tries the lowest place wins: the heap slumps
      const a = r() * 6.283, d = spread * grow * Math.sqrt(-Math.log(1 - r() * 0.97)) * 0.62, xx = Math.cos(a) * d, zz = Math.sin(a) * d, h = at(xx, zz) + d * 0.5;
      if (h < best) { best = h; x = xx; z = zz; }
    }
    const q = R * 0.72, h0 = at(x, z), hx1 = at(x + q, z), hx0 = at(x - q, z), hz1 = at(x, z + q), hz0 = at(x, z - q);
    const lim = (v: number) => Math.max(-0.75, Math.min(0.75, v)), rz = lim(Math.atan2(hx1 - hx0, 2 * q)) + (r() - 0.5) * (h0 > 0.002 ? 0.28 : 0), rx = lim(-Math.atan2(hz1 - hz0, 2 * q)) + (r() - 0.5) * (h0 > 0.002 ? 0.28 : 0);
    const y = Math.max(h0 * 0.6 + 0.1 * (hx0 + hx1 + hz0 + hz1), h0 * 0.8) + COIN.h / 2 + 0.0002;
    items.push({ p: [x, y + Math.abs(Math.sin(Math.max(Math.abs(rx), Math.abs(rz)))) * R * 0.12, z], r: [rx, r() * 6.283, rz], s: 0.9 + r() * 0.14 });
    const c = Math.ceil(R / C);
    for (let j = -c; j <= c; j++) for (let k = -c; k <= c; k++) {
      const dx = j * C, dz = k * C;
      if (dx * dx + dz * dz > R * R * 0.85) continue;
      const ix = Math.floor(x / C + N / 2) + j, iz = Math.floor(z / C + N / 2) + k;
      if (ix < 0 || iz < 0 || ix >= N || iz >= N) continue;
      const top = y + COIN.h * 0.5 + dx * Math.tan(rz) - dz * Math.tan(rx), id = iz * N + ix;
      map[id] = Math.max(map[id], mix(map[id], top, 0.8));
    }
  }
  pileCache.set(key, items);
  return items;
};
/** Heap of gold coins on its origin. count = coins shown now (may be animated down to 0 or 1: the last ones added leave first;
 *  a fraction shrinks the topmost coin), max = size of the full heap (default 400, keep fixed), spread = radius in metres. */
export const CoinPile: React.FC<GroupProps & { count: number; max?: number; spread?: number; seed?: number }> = ({ count, max = 400, spread = 0.1, seed = 1, ...rest }) => {
  const all = pileItems(max, spread, seed), n = Math.min(max, Math.max(0, count)), k = Math.floor(n), items = all.slice(0, k);
  if (n > k) items.push({ ...all[k], s: (all[k].s as number) * (n - k) });
  return <group {...rest}><Copies key={max} geometry={coinGeo(max <= 60)} material={pm('gold')} items={items.length ? items : [{ p: [0, -99, 0], s: 0.001 }]} castShadow receiveShadow /></group>;
};

// ── 8. balance, bars, weights ────────────────────────────────────────────────────────────────────────────────────────
const ARM = 0.185, BEAMY = 0.44, PAN = 0.235; // half beam, height of the pivot, pan surface below the beam end
const balStand = () => build('bal|stand', () => {
  const m: MatName = 'brass', o: GO = { k: 1.5, seg: 48 };
  return [
    { g: lt([[0, 0], [0.094, 0], [0.096, 0.004], [0.094, 0.012], [0.086, 0.015], [0.082, 0.021], [0.06, 0.027], [0.03, 0.033], [0.018, 0.042], [0.0135, 0.056], [0.018, 0.062], [0.018, 0.068], [0.0105, 0.075], [0.0095, 0.16], [0.0135, 0.18], [0.0135, 0.186], [0.0092, 0.195], [0.0075, 0.35], [0.0125, 0.36], [0.0145, 0.368], [0.0125, 0.376], [0.0075, 0.382], [0.007, 0.412], [0, 0.412]], m, o) },
    // fork that holds the knife edge
    ...[1, -1].map((f): Part => ({ g: ex(poly([[-0.0065, 0], [0.0065, 0], [0.0055, 0.045], [-0.0055, 0.045]]), 0.0035, 0.0008, m, { k: 2 }), p: [0, 0.405, f * 0.0105] })), { g: bx(0.014, 0.008, 0.0245, m, 0.002), p: [0, 0.408, 0] },
    { g: cy(0.0065, 0.0065, 0.032, m, { b: 0.0015 }), p: [0, BEAMY, 0], r: [Math.PI / 2, 0, 0], c: 1.2 },
  ];
});
const balBeam = () => build('bal|beam', () => {
  const m: MatName = 'brass', s = new THREE.Shape();
  s.moveTo(-ARM, 0.004); s.quadraticCurveTo(-ARM * 0.5, 0.006, -0.03, 0.013); s.quadraticCurveTo(0, 0.026, 0.03, 0.013); s.quadraticCurveTo(ARM * 0.5, 0.006, ARM, 0.004); s.lineTo(ARM, -0.003); s.quadraticCurveTo(ARM * 0.5, -0.005, 0.03, -0.01); s.quadraticCurveTo(0, -0.016, -0.03, -0.01); s.quadraticCurveTo(-ARM * 0.5, -0.005, -ARM, -0.003); s.closePath();
  const needle = poly([[-0.0028, 0], [0.0028, 0], [0.0004, 0.085], [-0.0004, 0.085]]);
  return [{ g: ex(s, 0.0075, 0.0015, m, { k: 2, wear: 0.5 }) }, { g: ex(needle, 0.0018, 0.0004, 'brass', { k: 2 }), p: [0, 0.018, 0.0052] },
    ...[-1, 1].flatMap((x): Part[] => [{ g: ball(0.0065, m, { seg: 18 }), p: [x * (ARM + 0.003), 0.0005, 0] }, { g: ring(0.0058, 0.0014, m, { seg: 20, rs: 7 }), p: [x * ARM, -0.0105, 0], r: [0, Math.PI / 2, 0] }]),
    { g: lt([[0, 0], [0.004, 0.001], [0.006, 0.006], [0.0035, 0.011], [0.0018, 0.013], [0, 0.0145]], m, { seg: 20 }), p: [0, 0.0185, 0] }];
});
const balPan = () => build('bal|pan', () => { // origin = beam end; the pan surface is at -PAN
  const m: MatName = 'brass', R = 0.074, out: Part[] = [], y0 = -0.019, link = ring(0.0021, 0.00052, m, { seg: 10, rs: 5 });
  out.push({ g: lt([[0, -0.0022], [0.05, -0.0012], [0.066, 0.005], [R, 0.0125], [R + 0.0016, 0.0138], [R + 0.0008, 0.0152], [R - 0.0015, 0.0142], [0.064, 0.0068], [0.049, 0.0006], [0, 0]], m, { seg: 56, k: 1.5 }), p: [0, -PAN, 0] });
  out.push({ g: ring(0.0042, 0.0011, m, { seg: 16, rs: 6 }), p: [0, y0 + 0.001, 0] }, { g: cy(0.0035, 0.006, 0.006, m, { b: 0.001 }), p: [0, y0 - 0.006, 0] });
  for (let c = 0; c < 3; c++) {
    const a = c * 2.0944 + 0.5236, end = new THREE.Vector3(Math.cos(a) * R, -PAN + 0.0145, Math.sin(a) * R), st = new THREE.Vector3(Math.cos(a) * 0.004, y0 - 0.008, Math.sin(a) * 0.004), d = end.clone().sub(st), n = Math.round(d.length() / 0.0033);
    const q0 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize());
    for (let i = 0; i <= n; i++) {
      const p = st.clone().addScaledVector(d, i / n), e = new THREE.Euler().setFromQuaternion(q0.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (i % 2) * Math.PI / 2)));
      out.push({ g: link, p: [p.x, p.y, p.z], r: [e.x, e.y, e.z], s: [1.25, 0.8, 1] });
    }
  }
  return out;
});
export type BalanceProps = GroupProps & {
  /** -1 = left pan down .. 0 = level .. 1 = right pan down */ tilt?: number;
  /** things lying in the pans: their origin is the centre of the pan's surface (radius 5 cm is flat) */ left?: React.ReactNode; right?: React.ReactNode;
  /** small swing of the pans in degrees */ swing?: number;
};
/** Brass balance with two hanging pans, 0.47 m high, 0.52 m wide. Origin = bottom centre, front toward +Z. */
export const Balance: React.FC<BalanceProps> = ({ tilt = 0, left, right, swing = 0, ...rest }) => {
  const a = -tilt * 11 * DEG, B = pm('brass', { rough: 0.8 });
  return (
    <group {...rest}>
      <Me g={balStand()} m={B} />
      <group position={[0, BEAMY, 0]} rotation={[0, 0, a]}><Me g={balBeam()} m={B} /></group>
      {[-1, 1].map((s) => (
        <group key={s} position={[Math.cos(a) * ARM * s, BEAMY + Math.sin(a) * ARM * s - 0.0105, 0]} rotation={[swing * 0.5 * DEG, 0, swing * s * DEG]}>
          <Me g={balPan()} m={B} />
          <group position={[0, -PAN + 0.0002, 0]}>{s < 0 ? left : right}</group>
        </group>
      ))}
    </group>
  );
};
/** Bar size in metres: length (X), height, depth (Z). */
export const BAR: V3 = [0.1, 0.02, 0.042];
const barGeo = (m: MatName) => build(`bar|${m}`, () => {
  const [L, H, D] = BAR, k = 0.006;
  const g = warp(bx(L, H, D, m, 0.0026, { k: 1.6, wear: 0.15 }), (v) => { const u = v.y / H + 0.5; v.x -= Math.sign(v.x) * u * k * clamp01(Math.abs(v.x) / (L / 2)); v.z -= Math.sign(v.z) * u * k * 0.8 * clamp01(Math.abs(v.z) / (D / 2)); if (u > 0.95 && Math.abs(v.x) < L * 0.4 && Math.abs(v.z) < D * 0.3) v.y -= 0.0006; }, 45);
  return [{ g, p: [0, H / 2, 0] }, { g: ring(0.0062, 0.0005, m, { seg: 26, rs: 5 }), p: [-0.028, H - 0.0006, 0], r: [Math.PI / 2, 0, 0] }, ...[0, 1, 2, 3].map((i): Part => ({ g: bx(0.0032, 0.0008, 0.009, m, 0.0003), p: [0.004 + i * 0.0085, H - 0.0006, 0], c: 0.9 }))];
});
/** One cast gold bar, 10 x 2 x 4.2 cm (scale it for a pan). Origin = bottom centre. metal: 'gold' | 'silver'. */
export const GoldBar: React.FC<GroupProps & { metal?: 'gold' | 'silver' }> = ({ metal = 'gold', ...rest }) => <group {...rest}><Me g={barGeo(metal)} m={pm(metal)} /></group>;
export type StackProps = GroupProps & {
  /** bars shown (may be fractional while animating: the last bar settles down into place) */ n: number;
  /** bars per row and rows per layer (default 3 x 1); layers cross each other */ per?: number;
  seed?: number;
};
const Stack: React.FC<StackProps & { metal: 'gold' | 'silver' }> = ({ n, per = 3, seed = 1, metal, ...rest }) => {
  const items: Copy[] = [], r = rng(seed * 17 + 3), [L, H, D] = BAR, N = Math.ceil(n - 1e-6), pitch = Math.max(D * 1.06, per > 1 ? (L - D) / (per - 1) : 0);
  for (let i = 0; i < N; i++) {
    const layer = Math.floor(i / per), o = (i % per) - (per - 1) / 2, cross = layer % 2 === 1, j = (r() - 0.5) * 0.004, f = i === N - 1 ? n - i : 1, e = 1 - Math.pow(1 - clamp01(f), 3);
    const q = o * (per > 2 && pitch * (per - 1) + D > L * 1.6 ? D * 1.06 : pitch);
    items.push({ p: [cross ? q : j, layer * H + (1 - e) * 0.05, cross ? j : q], r: [0, (cross ? Math.PI / 2 : 0) + (r() - 0.5) * 0.07, 0], s: Math.min(1, 0.4 + f * 1.2) });
  }
  return <group {...rest}><Copies key={Math.max(N, 1)} geometry={barGeo(metal)} material={pm(metal)} items={items.length ? items : [{ p: [0, -99, 0], s: 0.001 }]} castShadow receiveShadow /></group>;
};
/** n gold bars, stacked crosswise. */
export const GoldStack: React.FC<StackProps> = (p) => <Stack {...p} metal="gold" />;
/** n silver bars, stacked crosswise. */
export const SilverStack: React.FC<StackProps> = (p) => <Stack {...p} metal="silver" />;
const weightGeo = () => once('weight', () => lt([[0, 0], [0.0145, 0], [0.015, 0.0006], [0.015, 0.0225], [0.0142, 0.0238], [0.0075, 0.0245], [0.0045, 0.0262], [0.004, 0.0295], [0.0062, 0.0325], [0.0076, 0.0355], [0.0066, 0.0388], [0.003, 0.0402], [0, 0.0404]], 'brass', { seg: 36, k: 2 }));
/** One brass weight with a knob, 3 cm wide and 4 cm high at size 1. Origin = bottom centre. */
export const Weight: React.FC<GroupProps & { size?: number }> = ({ size = 1, ...rest }) => <group {...rest}><Me g={weightGeo()} m={pm('brass', { rough: 0.75 })} scale={size} /></group>;
/** Five weights from large to small in a row along X, in a grooved teak block (23 cm long). Origin = bottom centre. */
export const WeightSet: React.FC<GroupProps> = (p) => (
  <group {...p}><Block size={[0.235, 0.022, 0.056]} mat={mat('teak', { tint: '#a58a74' })} tile={[0.6, 0.2]} r={0.003} position={[0, 0.011, 0]} castShadow receiveShadow />
    {[1.25, 1.05, 0.85, 0.66, 0.5].map((s, i) => <Weight key={i} size={s} position={[[-0.09, -0.044, -0.0015, 0.0355, 0.0665][i], 0.021, 0]} />)}</group>
);

// ── 9. papers. All lie flat on their origin (bottom centre), top edge toward -Z. To face the camera: rotation [Math.PI / 2, 0, 0] ─────
/** UVs for a flat box: the top face takes the whole picture, sides show page edges */
const pageBlock = (w: number, h: number, d: number, seed: number, slabs: number): G => bake(Array.from({ length: slabs }, (_, i): Part => {
  const r = rng(seed * 100 + i), g = flat(new THREE.BoxGeometry(w, h / slabs, d)), n = g.attributes.normal as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute, u = g.attributes.uv as THREE.BufferAttribute, y0 = (i + 0.5) * (h / slabs);
  for (let k = 0; k < p.count; k++) { const side = Math.abs(n.getY(k)) < 0.5; u.setXY(k, side ? (Math.abs(n.getX(k)) > 0.5 ? p.getZ(k) : p.getX(k)) / 0.3 : p.getX(k) / 0.3, side ? (p.getY(k) + y0) / 0.02 : p.getZ(k) / 0.3 + 0.013); }
  return { g, p: [(r() - 0.5) * 0.003, y0, (r() - 0.5) * 0.0035], r: [0, (r() - 0.5) * 0.012, 0], c: 0.94 + r() * 0.1 };
}));
const edgeMat = () => plain('pageedge', () => new THREE.MeshStandardMaterial({ map: canvasMap('pageedge', 256, 256, (g, W, H) => {
  const r = rng(5); g.fillStyle = '#d8c79c'; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 1.6) { g.fillStyle = r() < 0.55 ? `rgba(84,58,26,${0.1 + r() * 0.42})` : `rgba(255,246,214,${r() * 0.5})`; g.fillRect(0, y, W, 0.6 + r() * 0.9); }
  blotch(g, W, H, r, 12, [20, 80], (a) => `rgba(120,78,30,${a})`, [0.04, 0.16]);
}), roughness: 0.92, vertexColors: true }));
type PageKind = 'typed' | 'ledgerL' | 'ledgerR';
const pageMat = (kind: PageKind) => plain(`page|${kind}`, () => new THREE.MeshStandardMaterial({ map: canvasMap(`page|${kind}`, 640, 920, (g, W, H) => {
  const r = rng(kind === 'typed' ? 8 : kind === 'ledgerL' ? 21 : 22);
  g.fillStyle = kind === 'typed' ? '#eadfc2' : '#dccb9f'; g.fillRect(0, 0, W, H);
  blotch(g, W, H, r, 40, [40, 200], (a) => `rgba(150,108,54,${a})`, [0.02, 0.1]);
  const ink = 'rgba(36,32,58,0.82)';
  if (kind === 'typed') { scribble(g, 200, 100, 240, 24, r, ink); for (let y = 170; y < 800; y += 27) scribble(g, 84, y, (y % 189 < 27 ? 260 : 460) + r() * 20, 13, r, ink); g.strokeStyle = 'rgba(120,30,60,0.5)'; g.lineWidth = 5; g.beginPath(); g.ellipse(470, 800, 62, 58, 0.2, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.ellipse(470, 800, 46, 43, 0.2, 0, 7); g.stroke(); return; }
  g.lineWidth = 1.4; g.strokeStyle = 'rgba(70,90,130,0.42)'; for (let y = 110; y < H - 40; y += 30) { g.beginPath(); g.moveTo(30, y); g.lineTo(W - 30, y); g.stroke(); }
  g.strokeStyle = 'rgba(150,40,34,0.55)'; g.lineWidth = 2; for (const x of [84, 372, 470, 556]) { g.beginPath(); g.moveTo(x, 60); g.lineTo(x, H - 40); g.stroke(); }
  for (let y = 134; y < (kind === 'ledgerL' ? 860 : 640); y += 30) { scribble(g, 44, y, 26, 13, r, ink); if (r() > 0.1) scribble(g, 96, y, 120 + r() * 140, 16, r, ink); if (r() > 0.25) scribble(g, 392, y, 50, 14, r, ink); if (r() > 0.4) scribble(g, 486, y, 48, 14, r, 'rgba(110,28,24,0.8)'); }
  // gutter shade
  const gr = g.createLinearGradient(kind === 'ledgerL' ? W : 0, 0, kind === 'ledgerL' ? W - 130 : 130, 0); gr.addColorStop(0, 'rgba(50,28,8,0.6)'); gr.addColorStop(1, 'rgba(50,28,8,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
}, false), roughness: 0.9, side: THREE.DoubleSide, vertexColors: true }));
const sheetGeo = (w: number, d: number, curl: number, flip = false) => once(`sheet|${w}|${d}|${curl}|${flip}`, () => {
  const g = new THREE.PlaneGeometry(w, d, 20, 6).rotateX(-Math.PI / 2);
  return shade(warp(g, (v) => { v.y += curl * (Math.pow(clamp01(v.x / w + 0.5), 3) * 0.6 + 0.25 * Math.pow(clamp01(0.5 - v.z / d), 4)); }, 80), () => 1);
});
const boardMat = (color: string) => plain(`board|${color}`, () => new THREE.MeshStandardMaterial({ map: canvasMap(`board|${color}`, 256, 256, (g, W, H) => {
  const r = rng(61); g.fillStyle = color; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,230,190,0.08)'; g.fillRect(r() * W, r() * H, 1, 1 + r() * 3); }
  blotch(g, W, H, r, 24, [15, 90], (a) => `rgba(20,8,2,${a})`, [0.05, 0.22]); blotch(g, W, H, r, 14, [10, 50], (a) => `rgba(220,170,120,${a})`, [0.03, 0.12]);
}), roughness: 0.78, vertexColors: true }));
/** Page size in metres: width (X) and height (Z). */
export const PAGE: [number, number] = [0.21, 0.32];
const leafT = 0.000135;
/** Thickness in metres of a PaperStack (covers included). */
export const stackHeight = (pages: number) => Math.max(0.0012, pages * leafT) + (pages > 60 ? 0.006 : 0);
export type PaperStackProps = GroupProps & {
  /** number of pages: 324 gives a report 5 cm thick, 12 a thin sheaf */ pages?: number;
  /** red tape tied both ways round it with a bow (default: when over 60 pages) */ tied?: boolean;
  cover?: string; seed?: number;
};
/** A paper report. Over 60 pages it gets card covers with a blank label of pen marks; below that the top page shows. */
export const PaperStack: React.FC<PaperStackProps> = ({ pages = 324, tied = pages > 60, cover = '#4b3a2c', seed = 1, ...rest }) => {
  const [W, D] = PAGE, h = Math.max(0.0012, pages * leafT), thick = pages > 60, y0 = thick ? 0.003 : 0, H = stackHeight(pages);
  return (
    <group {...rest}>
      <Me g={once(`pages|${pages}|${seed}`, () => pageBlock(W, h, D, seed, thick ? 9 : 2))} m={edgeMat()} position={[0, y0, 0]} />
      {thick ? (
        <>
          <Me g={build('stackcover', () => [{ g: bx(W + 0.008, 0.0028, D + 0.008, 'paper', 0.0011) }])} m={boardMat(cover)} position={[0, 0.0014, 0]} />
          <Me g={build('stackcover', () => [])} m={boardMat(cover)} position={[0.001, H - 0.0016, 0]} rotation={[0, 0.006, 0]} />
          <Me g={sheetGeo(0.105, 0.075, 0.0002)} m={plain('label', () => new THREE.MeshStandardMaterial({ map: canvasMap('label', 512, 366, (g, w2, h2) => { const r = rng(14); g.fillStyle = '#e6d8b2'; g.fillRect(0, 0, w2, h2); blotch(g, w2, h2, r, 20, [20, 120], (a) => `rgba(150,100,50,${a})`, [0.03, 0.12]); g.strokeStyle = 'rgba(120,30,24,0.8)'; g.lineWidth = 5; g.strokeRect(18, 18, w2 - 36, h2 - 36); scribble(g, 110, 110, 290, 34, r, 'rgba(36,32,58,0.9)'); scribble(g, 70, 190, 370, 26, r, 'rgba(36,32,58,0.85)'); scribble(g, 70, 246, 340, 26, r, 'rgba(36,32,58,0.85)'); scribble(g, 160, 306, 190, 24, r, 'rgba(120,28,20,0.85)'); }, false), roughness: 0.9, vertexColors: true }))} position={[0.001, H + 0.0004, -0.095]} noCast />
        </>
      ) : <Me g={sheetGeo(W, D, 0.006)} m={pageMat('typed')} position={[0.0015, h + 0.0004, 0]} rotation={[0, 0.012, 0]} />}
      {tied && <Me g={once(`tape|${pages}`, () => {
        const t = 0.0011, w = 0.011, y1 = H + 0.0006, X = W / 2 + 0.005, Z = D / 2 + 0.005, z0 = 0.02, o: GO = { wear: 0 };
        const parts: Part[] = [
          { g: bx(X * 2, t, w, 'paper', 0.0004, o), p: [0, y1, z0] }, { g: bx(w, t, Z * 2, 'paper', 0.0004, o), p: [0, y1 + 0.0006, 0] },
          ...[-1, 1].flatMap((s): Part[] => [{ g: bx(t, H + 0.002, w, 'paper', 0.0004, o), p: [s * X, H / 2, z0], c: 0.9 }, { g: bx(w, H + 0.002, t, 'paper', 0.0004, o), p: [0, H / 2, s * Z], c: 0.9 }]),
        ];
        // the bow: two loops and two ends, flat tape
        const strip = (pts: V3[], ww: number): Part => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = 26, g = new THREE.PlaneGeometry(1, 1, n, 1), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i <= n; i++) { const q = c.getPoint(i / n), tan = c.getTangent(i / n), side = new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(ww / 2); p.setXYZ(i, q.x - side.x, q.y, q.z - side.z); p.setXYZ(i + n + 1, q.x + side.x, q.y, q.z + side.z); } g.computeVertexNormals(); return { g: flat(g) }; };
        const y = y1 + 0.0015;
        parts.push(strip([[0, y + 0.003, z0], [0.022, y + 0.011, z0 - 0.012], [0.042, y + 0.008, z0 - 0.006], [0.036, y + 0.002, z0 + 0.008], [0.006, y + 0.003, z0 + 0.002]], 0.009), strip([[0, y + 0.003, z0], [-0.02, y + 0.012, z0 - 0.014], [-0.041, y + 0.008, z0 - 0.01], [-0.036, y + 0.002, z0 + 0.005], [-0.006, y + 0.003, z0 + 0.002]], 0.009),
          strip([[0, y + 0.003, z0], [0.014, y + 0.004, z0 + 0.022], [0.034, y + 0.0008, z0 + 0.05], [0.036, y + 0.0008, z0 + 0.075]], 0.0095), strip([[0, y + 0.003, z0], [-0.016, y + 0.004, z0 + 0.02], [-0.026, y + 0.0008, z0 + 0.052], [-0.042, y + 0.0008, z0 + 0.066]], 0.0095),
          { g: bx(0.0125, 0.0065, 0.0115, 'paper', 0.003, o), p: [0, y + 0.0025, z0] });
        return bake(parts);
      })} m={paint('#7c0f10', 0.9, 0, THREE.DoubleSide)} noCast />}
    </group>
  );
};

const ENV: [number, number] = [0.27, 0.13];
const kraft = () => plain('kraft', () => new THREE.MeshStandardMaterial({ map: canvasMap('kraft', 512, 512, (g, W, H) => {
  const r = rng(91); g.fillStyle = '#a9794a'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 5000; i++) { const x = r() * W, y = r() * H, a = r() * 3.14, l = 2 + r() * 9; g.strokeStyle = r() < 0.5 ? 'rgba(70,40,14,0.14)' : 'rgba(236,196,140,0.14)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  blotch(g, W, H, r, 40, [20, 140], (a) => `rgba(70,38,12,${a})`, [0.03, 0.14]); blotch(g, W, H, r, 20, [20, 120], (a) => `rgba(230,186,130,${a})`, [0.02, 0.1]);
  for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(60,32,10,0.22)'; g.lineWidth = 1.2; g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 90; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
}), roughness: 0.82, vertexColors: true }));
/** Brown paper envelope, 27 x 13 cm, flap side up, closed with a red lac seal. bulge = metres of contents (keys inside: 0.008). */
export const SealedEnvelope: React.FC<GroupProps & { bulge?: number; seal?: boolean; thread?: boolean; seed?: number }> = ({ bulge = 0.008, seal = true, thread = true, seed = 2, ...rest }) => {
  const [W, D] = ENV;
  const top = (x: number, z: number) => 0.0035 + bulge * Math.pow(Math.max(0, Math.cos((x / W) * Math.PI) * Math.cos((z / D) * Math.PI)), 0.55) * (0.86 + 0.14 * wob(x * 30, 2, z * 34, 5));
  return (
    <group {...rest}>
      <Me g={once(`env|${bulge}`, () => {
        const g = warp(boxUV(flat(new THREE.BoxGeometry(W, 0.004, D, 54, 1, 30)), 'paper', 1), (v) => { v.y = v.y > 0 ? top(v.x, v.z) : 0.0002; }, 70);
        // flap: a sheet that follows the bulge, edge a hair above it
        const tri = (x: number) => D * 0.6 * Math.pow(1 - clamp01((Math.abs(x) - 0.012) / (W / 2 - 0.012)), 0.9), n = 60, f = new THREE.PlaneGeometry(W, 1, n, 14).rotateX(-Math.PI / 2), p = f.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 0.998, u = p.getZ(i) + 0.5, z = -D / 2 + u * tri(x); p.setXYZ(i, x, top(x, z) + 0.0004 + 0.0011 * u, z); }
        f.computeVertexNormals();
        const under = f.clone(), q = under.attributes.position as THREE.BufferAttribute; // dark line under the edge
        for (let i = 0; i < q.count; i++) { const u = clamp01((q.getZ(i) + D / 2) / Math.max(0.001, tri(q.getX(i)))); q.setXYZ(i, q.getX(i), q.getY(i) - 0.0006 * u - 0.0002, q.getZ(i) + 0.0011 * u); }
        const side = [flat(g), boxUV(flat(f), 'paper', 1, 3), boxUV(flat(under), 'paper', 1)];
        return bake([{ g: shade(side[0], (_, m) => 0.8 + 0.2 * m.y) }, { g: shade(side[1], () => 1.05) }, { g: side[2], c: 0.32 }]);
      })} m={kraft()} />
      {thread && <Me g={once(`envthread|${bulge}`, () => { const T: Part[] = []; const line = (a: [number, number], b: [number, number]) => T.push({ g: tb(Array.from({ length: 22 }, (_, i): V3 => { const x = mix(a[0], b[0], i / 21), z = mix(a[1], b[1], i / 21); return [x, i === 0 || i === 21 ? 0.0012 : top(x, z) + 0.0018, z]; }), 0.0007, 'paper', { seg: 60, rs: 5 }) }); line([-W / 2 - 0.0005, 0.012], [W / 2 + 0.0005, 0.013]); line([0.002, -D / 2 - 0.0005], [-0.002, D / 2 + 0.0005]); return bake(T); })} m={paint('#d6c6a0', 0.95)} />}
      {seal && <LacSeal seed={seed} r={0.0165} position={[0, top(0, 0.012) + 0.0016, 0.0125]} rotation={[-Math.PI / 2, 0, 0.4]} />}
    </group>
  );
};

const RW = 0.25, RD = 0.36, RH = 0.056;
const halfBook = (up: boolean) => build(`reg|${up}`, () => { // one half of the binding; pages face y = RH / 2
  const s = up ? 1 : -1, y = up ? RH - 0.002 : 0.002, m: MatName = 'paper', o: GO = { wear: 0.5 };
  return [
    { g: bx(RW, 0.004, RD, m, 0.0015, o), p: [0, y, 0] }, { g: bx(0.004, RH / 2 - 0.005, RD, m, 0.0018, o), p: [-RW / 2, RH / 2 + s * (RH / 4 + 0.0025), 0], c: 0.7 },
    { g: bx(0.046, 0.0052, RD + 0.001, m, 0.002, o), p: [-RW / 2 + 0.021, y, 0], c: 0.55 },
    ...[-1, 1].map((f): Part => ({ g: ex(poly([[0, 0], [-0.055, 0], [0, 0.055]]), 0.0052, 0.0012, m, o), p: [RW / 2 + 0.0008, y, f * (RD / 2 + 0.0008)], r: [f > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0], c: 0.55 })),
  ];
});
const ledger = (left: boolean, h: number) => once(`ledger|${left}|${h}`, () => shade(warp(new THREE.PlaneGeometry(RW - 0.004, RD - 0.014, 28, 4).rotateX(-Math.PI / 2), (v) => { const u = left ? 0.5 - v.x / (RW - 0.004) : 0.5 + v.x / (RW - 0.004); v.y += h * Math.sin(Math.PI * Math.pow(clamp01(u), 0.55)) * (1 - 0.35 * u) - 0.002 * Math.exp(-u * 40); }, 80), () => 1));
/** A thick old ledger, 25 x 36 x 5.6 cm, spine on its left (-X). open 0..1 turns the front half over to the left;
 *  then it covers x -37 .. +12 cm. Pages carry ruled columns and pen marks only. */
export const Register: React.FC<GroupProps & { open?: number; color?: string }> = ({ open = 0, color = '#6e2a22', ...rest }) => {
  const o = ss(0, 1, open), C = boardMat(color), P = edgeMat(), block = () => once('regpages', () => pageBlock(RW - 0.007, RH / 2 - 0.0045, RD - 0.012, 4, 4)), turn = (a: number) => a * 180 * DEG;
  return (
    <group {...rest}>
      <Me g={halfBook(false)} m={C} /><Me g={block()} m={P} position={[-0.0008, 0.004, 0]} />
      <Me g={ledger(false, 0.006)} m={pageMat('ledgerR')} position={[-0.0024, RH / 2 + 0.0002, 0]} noCast />
      <group position={[-RW / 2 - 0.0021, RH / 2 + 0.0004, 0]}>
        <group rotation={[0, 0, turn(o)]}>
          <group position={[RW / 2 + 0.0021, -RH / 2, 0]}>
            <Me g={halfBook(true)} m={C} /><Me g={block()} m={P} position={[-0.0008, RH / 2 + 0.0005, 0]} />
            <group position={[-0.0024, RH / 2 + 0.0002, 0]} rotation={[Math.PI, 0, 0]}><group rotation={[0, Math.PI, 0]}><Me g={ledger(true, 0.006)} m={pageMat('ledgerL')} noCast /></group></group>
          </group>
        </group>
        {/* loose pages that follow the cover */}
        {o > 0.02 && o < 0.995 && [0.82, 0.64, 0.4].map((k, i) => <group key={i} rotation={[0, 0, turn(Math.pow(o, 1 + (1 - k) * 2.4)) - 0.02 * i]}><Me g={once('loose', () => shade(warp(new THREE.PlaneGeometry(RW - 0.014, RD - 0.016, 24, 4).rotateX(-Math.PI / 2).translate(RW / 2, 0, 0), (v) => { v.y -= 0.03 * Math.sin((v.x / RW) * Math.PI); }, 80), () => 1))} m={pageMat('ledgerR')} /></group>)}
      </group>
    </group>
  );
};

// ── 10. ornaments: generic shapes, lying on their origin unless noted ────────────────────────────────────────────────
export type OrnMetal = 'gold' | 'silver';
type OrnProps = GroupProps & { metal?: OrnMetal };
const gemMat = (c: string) => plain(`gem|${c}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.08, metalness: 0.1, envMapIntensity: 2.6, vertexColors: true }));
const neck = (w: number, len: number, inset: number) => new THREE.CatmullRomCurve3(([[-0.34, -0.5], [-0.47, -0.3], [-0.5, -0.02], [-0.4, 0.26], [-0.2, 0.44], [0, 0.5], [0.2, 0.44], [0.4, 0.26], [0.5, -0.02], [0.47, -0.3], [0.34, -0.5]] as [number, number][]).map(([x, z]) => new THREE.Vector3(x * (w - inset * 2), 0, z * len - (z > 0 ? inset * 2 * z : -inset * 0.1))));
/** Beaded necklace laid in a curve, flat on its origin (centre), pendant toward +Z. width and length in metres, strands 1..4. */
export const Necklace: React.FC<OrnProps & { width?: number; length?: number; strands?: number; pendant?: boolean; gem?: string; bead?: number }> = ({ metal = 'gold', width = 0.17, length = 0.22, strands = 2, pendant = true, gem = '#8e1020', bead = 0.0042, ...rest }) => {
  const key = `${width}|${length}|${strands}|${bead}`;
  const [round, spacer] = useMemo(() => {
    const a: Copy[] = [], b: Copy[] = [];
    for (let s = 0; s < strands; s++) {
      const c = neck(width, length, s * bead * 3.1), L = c.getLength();
      let d = 0, i = 0;
      while (d < L) {
        const u = d / L, mid = Math.sin(Math.PI * u), r = bead * (0.62 + 0.5 * mid), p = c.getPointAt(Math.min(1, u)), t = c.getTangentAt(Math.min(1, u)), ry = -Math.atan2(t.z, t.x);
        if (i % 4 === 3) { b.push({ p: [p.x, r * 0.86, p.z], r: [0, ry, 0], s: [r * 0.55, r * 0.86, r * 0.86] }); d += r * 1.6; } else { a.push({ p: [p.x, r, p.z], r: [i, ry, 0], s: r }); d += r * 1.98; }
        i++;
      }
    }
    return [a, b];
  }, [key]);
  const z = length * 0.5 + bead * 0.9;
  return (
    <group {...rest}>
      <Copies geometry={once(`bead|${metal}`, () => shade(ball(1, metal, { seg: 12, k: 0.02 }), () => 1))} material={pm(metal)} items={round} castShadow receiveShadow />
      <Copies geometry={once(`spacer|${metal}`, () => bake([{ g: cy(1, 1, 1.1, metal, { seg: 12, b: 0.25, k: 0.02 }), r: [0, 0, Math.PI / 2] }]))} material={pm(metal)} items={spacer} castShadow receiveShadow />
      {pendant && <group position={[0, 0, z]}>
        <Me g={build(`pend|${metal}`, () => [{ g: lt([[0, 0], [0.0135, 0], [0.0152, 0.0012], [0.015, 0.0032], [0.0125, 0.0036], [0.0115, 0.0024], [0.0088, 0.0024], [0.008, 0.0046], [0.0066, 0.005], [0, 0.004]], metal, { seg: 40, k: 2 }), p: [0, 0, 0.0135] },
          ...Array.from({ length: 16 }, (_, i): Part => ({ g: dome(0.0012, metal, { seg: 7 }), p: [Math.cos(i * 0.3927) * 0.0101, 0.0024, 0.0135 + Math.sin(i * 0.3927) * 0.0101], r: [-Math.PI / 2, 0, 0] })),
          ...[-1, 0, 1].map((i): Part => ({ g: ball(i ? 0.0027 : 0.0034, metal, { seg: 12 }), p: [i * 0.0078, 0.003, 0.0305 - Math.abs(i) * 0.0022] })), { g: ring(0.0026, 0.0008, metal, { seg: 14, rs: 6 }), p: [0, 0.0024, -0.002], r: [Math.PI / 2, 0, 0] }])} m={pm(metal)} />
        <Me g={once('cab', () => shade(ball(1, 'gold', { seg: 20 }), () => 1))} m={gemMat(gem)} position={[0, 0.0044, 0.0135]} scale={[0.0062, 0.0034, 0.0062]} />
      </group>}
    </group>
  );
};
/** Round bangle, 6.6 cm across, lying flat. Origin = bottom centre. */
export const Bangle: React.FC<OrnProps> = ({ metal = 'gold', ...rest }) => (
  <group {...rest}><Me m={pm(metal)} g={build(`bangle|${metal}`, () => [
    { g: lt([[0.0275, 0.0012], [0.0285, 0], [0.0315, 0], [0.0328, 0.0016], [0.0322, 0.0034], [0.0332, 0.006], [0.0322, 0.0086], [0.0328, 0.0104], [0.0315, 0.012], [0.0285, 0.012], [0.0275, 0.0108], [0.0275, 0.0012]], metal, { seg: 64, k: 2 }) },
    ...Array.from({ length: 36 }, (_, i): Part => { const a = (i / 36) * 6.283; return { g: dome(0.0019, metal, { seg: 7 }), p: [Math.sin(a) * 0.0327, 0.006, Math.cos(a) * 0.0327], r: [0, a, 0] }; }),
  ])} /></group>
);
/** Open arm band, 9 cm across and 3 cm high, standing on its lower edge, front toward +Z. Origin = bottom centre. */
export const Armlet: React.FC<OrnProps & { gem?: string }> = ({ metal = 'gold', gem = '#0f5a3a', ...rest }) => {
  const R = 0.044, H = 0.028;
  return (
    <group {...rest}>
      <Me m={pm(metal)} g={build(`armlet|${metal}`, () => {
        const prof = ([[R - 0.0016, 0.001], [R, 0], [R + 0.0022, 0.0008], [R + 0.0026, 0.0026], [R + 0.001, 0.0044], [R + 0.0008, H - 0.0044], [R + 0.0026, H - 0.0026], [R + 0.0022, H - 0.0008], [R, H], [R - 0.0016, H - 0.001], [R - 0.0016, 0.001]] as [number, number][]).map(([r, y]) => new THREE.Vector2(r, y));
        const g = new THREE.LatheGeometry(prof, 72, 0.42 + Math.PI, Math.PI * 2 - 0.84), out: Part[] = [{ g: toCreasedNormals(flat(scaleUV(g, 2, 0.4)), 0.5) }];
        for (let i = 0; i < 44; i++) { const a = Math.PI + 0.5 + (i / 43) * (Math.PI * 2 - 1); for (const y of [0.0068, H - 0.0068]) out.push({ g: dome(0.0014, metal, { seg: 6 }), p: [Math.sin(a) * (R + 0.0008), y, Math.cos(a) * (R + 0.0008)], r: [0, a, 0] }); if (i % 3 === 1 && Math.abs(i - 21.5) > 5) out.push({ g: dome(0.0036, metal, { seg: 10 }), p: [Math.sin(a) * (R + 0.0006), H / 2, Math.cos(a) * (R + 0.0006)], r: [0, a, 0] }); }
        out.push({ g: lt([[0, 0], [0.0175, 0], [0.0185, 0.0016], [0.0172, 0.0036], [0.014, 0.0034], [0.0128, 0.0052], [0.0095, 0.0064], [0, 0.0066]], metal, { seg: 40, k: 2 }), p: [0, H / 2, R + 0.0002], r: [Math.PI / 2, 0, 0] });
        for (let i = 0; i < 18; i++) out.push({ g: dome(0.0015, metal, { seg: 6 }), p: [Math.cos(i * 0.349) * 0.0157, H / 2 + Math.sin(i * 0.349) * 0.0157, R + 0.0036] });
        for (const s of [-1, 1]) out.push({ g: ball(0.0032, metal, { seg: 12 }), p: [s * Math.sin(0.42) * -R, H / 2, -Math.cos(0.42) * R] });
        return out;
      })} />
      <Me g={once('cab', () => shade(ball(1, 'gold', { seg: 20 }), () => 1))} m={gemMat(gem)} position={[0, H / 2, R + 0.0058]} scale={[0.0076, 0.0076, 0.0042]} />
    </group>
  );
};
/** Bell-shaped ear ornament with a round stud, 5 cm high. hang false (default): stands on the bell's rim, origin = bottom centre; hang true: origin = top. */
export const EarOrnament: React.FC<OrnProps & { hang?: boolean }> = ({ metal = 'gold', hang = false, ...rest }) => (
  <group {...rest}><Me m={pm(metal)} position={[0, hang ? -0.05 : 0, 0]} g={build(`ear|${metal}`, () => [
    { g: lt([[0.0145, 0.004], [0.0158, 0.0042], [0.0162, 0.0062], [0.015, 0.0078], [0.0148, 0.0096], [0.0128, 0.0146], [0.0092, 0.0184], [0.0052, 0.0204], [0.0042, 0.0214], [0.0052, 0.0226], [0.003, 0.0242], [0, 0.0246]], metal, { seg: 40, k: 2 }) }, { g: lt([[0.0145, 0.004], [0.012, 0.013], [0.004, 0.019], [0, 0.0194]].reverse() as [number, number][], metal, { seg: 32 }), c: 0.4 },
    ...Array.from({ length: 18 }, (_, i): Part => ({ g: ball(0.0021, metal, { seg: 9 }), p: [Math.cos(i * 0.349) * 0.0151, 0.0021, Math.sin(i * 0.349) * 0.0151] })),
    ...Array.from({ length: 24 }, (_, i): Part => { const a = i * 0.2618; return { g: dome(0.0011, metal, { seg: 6 }), p: [Math.sin(a) * 0.0141, 0.0112, Math.cos(a) * 0.0141], r: [0, a, 0] }; }),
    { g: ring(0.0024, 0.0007, metal, { seg: 14, rs: 6 }), p: [0, 0.0268, 0] }, { g: ring(0.0022, 0.0007, metal, { seg: 14, rs: 6 }), p: [0, 0.0298, 0], r: [0, Math.PI / 2, 0] },
    { g: lt([[0, 0], [0.0092, 0], [0.0104, 0.0012], [0.0096, 0.0026], [0.0066, 0.003], [0.0056, 0.0044], [0, 0.0058]], metal, { seg: 32, k: 2 }), p: [0, 0.0405, -0.0012], r: [Math.PI / 2, 0, 0] },
    ...Array.from({ length: 12 }, (_, i): Part => ({ g: dome(0.0012, metal, { seg: 6 }), p: [Math.cos(i * 0.5236) * 0.008, 0.0405 + Math.sin(i * 0.5236) * 0.008, 0.0016] })),
  ])} /></group>
);
/** Teak tray lined with velvet, 42 x 30 cm. Lay ornaments at y = TRAY_Y. Origin = bottom centre. */
export const TRAY_Y = 0.018;
export const VelvetTray: React.FC<GroupProps & { color?: VelvetColor; children?: React.ReactNode }> = ({ color = 'red', children, ...rest }) => (
  <group {...rest}>
    <Me g={build('tray', () => [{ g: bx(0.42, 0.008, 0.3, 'teak', 0.002, { k: 2 }), p: [0, 0.004, 0] }, ...[-1, 1].flatMap((s): Part[] => [{ g: bx(0.43, 0.034, 0.013, 'teak', 0.0035, { k: 2, seed: s + 2 }), p: [0, 0.018, s * 0.149] }, { g: bx(0.013, 0.034, 0.312, 'teak', 0.0035, { k: 2, seed: s + 5, grain: 'z' }), p: [s * 0.2095, 0.018, 0] }])])} m={pm('teak', { tint: '#b09280' })} />
    <Me g={once(`trayv|${color}`, () => { const m = VELVET[color], g = boxUV(flat(new THREE.BoxGeometry(0.402, 0.01, 0.282, 60, 1, 42)), m); return shade(warp(g, (v) => { if (v.y > 0) { const e = Math.min(0.201 - Math.abs(v.x), 0.141 - Math.abs(v.z)); v.y = 0.005 - 0.006 * Math.exp(-e / 0.006) + 0.0008 * wob(v.x * 40, 1, v.z * 40, 3) * ss(0, 0.03, e); } }, 80), () => 1); })} m={mat(VELVET[color])} position={[0, 0.013, 0]} />
    {children}
  </group>
);

// ── 11. radar ────────────────────────────────────────────────────────────────────────────────────────────────────────
const gprScreen = () => canvasMap('radargram', 384, 240, (g, W, H) => {
  const img = g.createImageData(W, H), r = rng(12), n = Array.from({ length: 40 }, () => r());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nn = (q: number) => { const i = Math.floor(q) % 39, f = q - Math.floor(q); return mix(n[i], n[i + 1], f * f * (3 - 2 * f)); };
    let v = Math.sin((y - 6 * nn(x / 40)) * 0.42) * Math.exp(-((y - 18) ** 2) / 260) * 1.2 + 0.5 * Math.sin((y - 74 - 12 * nn(x / 60 + 8)) * 0.4) * Math.exp(-((y - 74 - 12 * nn(x / 60 + 8)) ** 2) / 130);
    const hy = 118 + (Math.sqrt(1 + ((x - 210) / 34) ** 2) - 1) * 40;
    v += 1.15 * Math.sin((y - hy) * 0.44) * Math.exp(-((y - hy) ** 2) / 110) * Math.exp(-((x - 210) ** 2) / 7000) + (r() - 0.5) * 0.34 * (0.4 + y / H);
    const k = clamp01(0.42 + v * 0.44), j = (y * W + x) * 4;
    img.data[j] = 255 * Math.pow(k, 0.9); img.data[j + 1] = 215 * Math.pow(k, 1.3); img.data[j + 2] = 150 * Math.pow(k, 2); img.data[j + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}, false);
const gprPaint = () => plain('gprpaint', () => new THREE.MeshStandardMaterial({ map: canvasMap('gprpaint', 256, 256, (g, W, H) => { const r = rng(3); g.fillStyle = '#d2951f'; g.fillRect(0, 0, W, H); blotch(g, W, H, r, 30, [20, 90], (a) => `rgba(80,46,8,${a})`, [0.02, 0.12]); for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(60,40,16,${0.1 + r() * 0.3})`; g.lineWidth = 0.6 + r(); g.beginPath(); const x = r() * W, y = r() * H; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 16); g.stroke(); } }), roughness: 0.5, vertexColors: true }));
export type GprCartProps = GroupProps & {
  /** metres rolled along +X: moves the cart and turns the wheels */ travel?: number;
  /** 0..1: how much of the picture on its screen has been drawn */ scan?: number;
};
/** Small ground radar on four wheels, 0.62 m long, handle at 1 m. Rolls toward +X, the screen faces back (-X, up).
 *  Origin = floor under the centre of the antenna box. */
export const GprCart: React.FC<GprCartProps> = ({ travel = 0, scan = 0, ...rest }) => {
  const wr = 0.105, S = pm('steel', { rough: 1.1 });
  return (
    <group {...rest}><group position={[travel, 0, 0]}>
      <Me m={gprPaint()} g={build('gpr|box', () => [{ g: bx(0.4, 0.13, 0.32, 'iron', 0.018, { k: 0.8 }), p: [0, 0.1, 0] }, { g: bx(0.3, 0.05, 0.22, 'iron', 0.014, { k: 0.8 }), p: [0.02, 0.185, 0] }])} />
      <Me m={paint('#1b1b1c', 0.75)} g={build('gpr|dark', () => [{ g: bx(0.42, 0.018, 0.335, 'iron', 0.006), p: [0, 0.03, 0] }, { g: bx(0.06, 0.03, 0.05, 'iron', 0.006), p: [0.08, 0.222, 0] }, { g: bx(0.03, 0.02, 0.36, 'iron', 0.005), p: [-0.47, 0.985, 0], c: 1.4 },
        { g: tb([[0.08, 0.235, 0.012], [0, 0.29, 0.03], [-0.16, 0.38, 0.12], [-0.29, 0.6, 0.152], [-0.36, 0.76, 0.12], [-0.36, 0.8, 0.05]], 0.0055, 'iron', { seg: 50, rs: 8 }) }, { g: tb([[-0.47, 0.985, -0.17], [-0.47, 0.985, 0], [-0.47, 0.985, 0.17]], 0.0165, 'iron', { seg: 8, rs: 14 }), c: 1.3 }])} />
      <Me m={S} g={build('gpr|frame', () => [
        ...[-1, 1].flatMap((s): Part[] => [{ g: tb([[-0.12, 0.17, s * 0.172], [-0.2, 0.32, s * 0.172], [-0.38, 0.8, s * 0.168], [-0.45, 0.95, s * 0.162], [-0.47, 0.985, s * 0.15]], 0.0105, 'steel', { seg: 40, rs: 12 }) }, { g: bx(0.52, 0.022, 0.012, 'steel', 0.003), p: [0, 0.115, s * 0.168] }]),
        { g: cy(0.008, 0.008, 0.34, 'steel'), p: [-0.33, 0.66, 0], r: [Math.PI / 2, 0, 0] }, ...[-1, 1].map((s): Part => ({ g: cy(0.008, 0.008, 0.42, 'steel'), p: [s * 0.205, wr, 0], r: [Math.PI / 2, 0, 0] })),
      ])} />
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => (
        <group key={`${x}${z}`} position={[x * 0.205, wr, z * 0.2]} rotation={[0, 0, -travel / wr]}>
          <Me m={paint('#222120', 0.9)} g={build('gpr|tyre', () => [{ g: lt([[wr - 0.03, -0.017], [wr - 0.008, -0.019], [wr - 0.001, -0.012], [wr, 0], [wr - 0.001, 0.012], [wr - 0.008, 0.019], [wr - 0.03, 0.017]], 'iron', { seg: 44 }), r: [Math.PI / 2, 0, 0] }, ...Array.from({ length: 30 }, (_, i): Part => ({ g: bx(0.006, 0.004, 0.03, 'iron', 0.001), p: [Math.sin(i * 0.20944) * wr, Math.cos(i * 0.20944) * wr, 0], r: [0, 0, -i * 0.20944], c: 0.7 }))])} />
          <Me m={S} g={build('gpr|hub', () => [{ g: lt([[wr - 0.034, -0.012], [wr - 0.028, -0.014], [wr - 0.028, 0.014], [wr - 0.034, 0.012], [wr - 0.034, -0.012]], 'steel', { seg: 40 }), r: [Math.PI / 2, 0, 0] }, { g: cy(0.018, 0.018, 0.036, 'steel', { b: 0.003 }), r: [Math.PI / 2, 0, 0] }, ...[0, 1, 2, 3, 4].map((i): Part => ({ g: bx(0.013, wr - 0.04, 0.007, 'steel', 0.002), p: [Math.sin(i * 1.2566) * 0.042, Math.cos(i * 1.2566) * 0.042, 0], r: [0, 0, -i * 1.2566] }))])} />
        </group>
      )))}
      {/* screen: tilted up and back toward the person pushing */}
      <group position={[-0.4, 0.84, 0]} rotation={[0, -Math.PI / 2, 0]}><group rotation={[-0.62, 0, 0]}>
        <Me m={paint('#26282a', 0.5, 0.2)} g={build('gpr|tab', () => [{ g: bx(0.25, 0.17, 0.026, 'iron', 0.008) }, ...[0, 1, 2].map((i): Part => ({ g: cy(0.0055, 0.0055, 0.006, 'iron', { b: 0.001 }), p: [0.1135, 0.03 - i * 0.03, 0.014], r: [Math.PI / 2, 0, 0], c: 3 }))])} />
        <mesh position={[-0.008, 0, 0.0136]}><planeGeometry args={[0.212, 0.14]} /><meshBasicMaterial map={gprScreen()} toneMapped={false} /></mesh>
        <mesh position={[-0.008 + 0.106 - 0.106 * (1 - clamp01(scan)), 0, 0.0141]} scale={[Math.max(0.0001, 1 - clamp01(scan)), 1, 1]}><planeGeometry args={[0.212, 0.14]} /><meshBasicMaterial color="#0d1210" toneMapped={false} /></mesh>
        {scan > 0 && scan < 1 && <mesh position={[-0.008 - 0.106 + 0.212 * scan, 0, 0.0145]}><planeGeometry args={[0.0018, 0.14]} /><meshBasicMaterial color="#ffe2a0" toneMapped={false} /></mesh>}
      </group></group>
    </group></group>
  );
};

export type RadarWavesProps = {
  /** 0..1: the wave leaves (0), reaches `depth` (0.5), the echo is back at the start (1). Nothing is drawn at 0 and 1; loop it with p = (t / 2) % 1 */ p: number;
  /** where the wave leaves from, the direction it travels (default straight down) and a sideways direction: arcs are drawn in the plane of these two (default X) */
  origin?: V3; dir?: V3; side?: V3;
  /** metres to the boundary that sends the echo back */ depth?: number;
  /** strength of the echo 0..1 (0 = none: solid stone all the way) */ echo?: number;
  /** half width of the fan in degrees (default 46) */ spread?: number;
  /** number of wave crests in the pulse (default 3), and line width in metres (default 0.02 x depth) */ crests?: number; width?: number;
  color?: string; echoColor?: string; opacity?: number;
};
/** A radar pulse as glowing arcs: spreads from the surface into the material, and part of it returns from `depth`. */
export const RadarWaves: React.FC<RadarWavesProps> = ({ p, origin = [0, 0, 0], dir = [0, -1, 0], side = [1, 0, 0], depth = 1, echo = 1, spread = 46, crests = 3, width = depth * 0.02, color = '#ffc266', echoColor = '#8fe0ff', opacity = 1 }) => {
  if (p <= 0 || p >= 1) return null;
  const o = new THREE.Vector3(...origin), d = new THREE.Vector3(...dir).normalize(), s = new THREE.Vector3(...side), items: Streak[] = [], S = spread * DEG, lam = depth * 0.075, N = 26;
  s.addScaledVector(d, -s.dot(d)).normalize();
  const hex = (c: string): V3 => { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  const arc = (c: THREE.Vector3, axis: THREE.Vector3, rad: number, half: number, col: V3, k: number, w: number) => {
    if (rad <= 0.002 || k <= 0.005) return;
    const pt = (a: number): V3 => { const q = c.clone().addScaledVector(axis, Math.cos(a) * rad).addScaledVector(s, Math.sin(a) * rad); return [q.x, q.y, q.z]; };
    const cc = (a: number): V3 => { const f = k * Math.pow(Math.max(0, Math.cos((a / half) * Math.PI * 0.5)), 0.7); return [col[0] * f, col[1] * f, col[2] * f]; };
    for (let i = 0; i < N; i++) { const a = mix(-half, half, i / N), b = mix(-half, half, (i + 1) / N); items.push({ a: pt(a), b: pt(b), ca: cc(a), cb: cc(b), w }); }
  };
  const out = hex(color), back = hex(echoColor), front = p * 2 * depth, E = o.clone().addScaledVector(d, depth), nd = d.clone().negate();
  for (let k = 0; k < crests; k++) {
    const rad = front - k * lam, past = Math.max(0, rad - depth);
    const amp = opacity * (1 - 0.26 * k) * (1 - 0.45 * clamp01(rad / (depth * 1.4))) * Math.exp((-past * 5.5) / depth) * ss(0, lam, rad);
    arc(o, d, rad, S, out, amp * 0.95, width); arc(o, d, rad, S, out, amp * 0.34, width * 5);
    if (echo > 0) {
      const q = front - depth - k * lam, e = opacity * echo * (0.95 - 0.24 * k) * (1 - 0.35 * clamp01(q / depth)) * ss(0, lam, q) * (1 - ss(depth * 0.97, depth * 1.04, q));
      arc(E, nd, q, S * 0.82, back, e * 0.9, width); arc(E, nd, q, S * 0.82, back, e * 0.34, width * 5);
    }
  }
  const hit = echo * Math.exp(-(((p - 0.53) / 0.05) ** 2)), start = Math.exp(-((p / 0.06) ** 2)), home = echo * Math.exp(-(((p - 0.98) / 0.04) ** 2));
  return (
    <>
      <Streaks items={items} />
      {start > 0.02 && <Glow pos={origin} size={depth * 0.3} color={color} opacity={start * 0.8 * opacity} />}
      {hit > 0.02 && <Glow pos={[E.x, E.y, E.z]} size={depth * 0.42} color={echoColor} opacity={hit * 0.7 * opacity} />}
      {home > 0.02 && <Glow pos={origin} size={depth * 0.3} color={echoColor} opacity={home * 0.7 * opacity} />}
    </>
  );
};

// ── 12. repair parts ─────────────────────────────────────────────────────────────────────────────────────────────────
type Deform = (v: THREE.Vector3) => void;
const stoneDeform = (w: number, h: number, d: number, dmg: number, seed: number): Deform => {
  const r = rng(seed * 313 + 17), H = [w / 2, h / 2, d / 2], R = 0.008, m = Math.min(w, h, d);
  // chips: planes that cut corners and edges; each comes in at its own moment of the damage
  const chips = Array.from({ length: 11 }, (_, i) => {
    const s = [r() < 0.5 ? -1 : 1, r() < 0.62 ? 1 : -1, r() < 0.72 ? 1 : -1], edge = i % 3 === 2 ? Math.floor(r() * 3) : -1;
    const n = new THREE.Vector3(s[0] * (edge === 0 ? (r() - 0.5) * 0.3 : 0.5 + r()), s[1] * (edge === 1 ? (r() - 0.5) * 0.3 : 0.5 + r()), s[2] * (edge === 2 ? (r() - 0.5) * 0.3 : 0.5 + r())).normalize();
    const c = new THREE.Vector3(edge === 0 ? (r() - 0.5) * w * 0.7 : s[0] * H[0], edge === 1 ? (r() - 0.5) * h * 0.7 : s[1] * H[1], edge === 2 ? (r() - 0.5) * d * 0.7 : s[2] * H[2]);
    return { n, c, k: n.dot(c) - m * (0.09 + r() * r() * 0.27) * (edge >= 0 ? 0.45 : 1) * ss(i * 0.07, i * 0.07 + 0.3, dmg), full: n.dot(c), edge, rad: m * (0.25 + r() * 0.3) };
  });
  return (v) => {
    const c = [0, 1, 2].map((i) => { const q = v.getComponent(i), l = H[i] - R; return Math.max(-l, Math.min(l, q)); }), dx = v.x - c[0], dy = v.y - c[1], dz = v.z - c[2], l = Math.hypot(dx, dy, dz);
    if (l > 1e-6) v.set(c[0] + (dx / l) * R, c[1] + (dy / l) * R, c[2] + (dz / l) * R);
    const x0 = v.x, y0 = v.y, z0 = v.z, nz = 0.0016 + dmg * 0.003;
    v.x += nz * wob(y0 * 22, z0 * 22, x0 * 3, seed); v.y += nz * wob(x0 * 22, z0 * 22, y0 * 3, seed + 3); v.z += nz * wob(x0 * 22, y0 * 22, z0 * 3, seed + 6);
    for (const q of chips) {
      if (q.k >= q.full) continue;
      const over = v.dot(q.n) - q.k - (q.edge >= 0 ? Math.max(0, v.distanceTo(q.c) - q.rad) * 0.6 : 0);
      if (over > 0) v.addScaledVector(q.n, -over + 0.0045 * wob(x0 * 55, y0 * 55, z0 * 55, seed + 9) * Math.min(1, over / 0.012));
    }
  };
};
/** Khondalite block. size in metres [X, Y, Z]; damaged 0..1 chips corners and edges and opens cracks (works in steps of 0.05). Origin = bottom centre. */
export const StoneBlock: React.FC<GroupProps & { size?: V3; damaged?: number; seed?: number }> = ({ size = [0.6, 0.3, 0.36], damaged = 0, seed = 1, ...rest }) => {
  const [w, h, d] = size, D = Math.round(clamp01(damaged) * 20) / 20, f = () => stoneDeform(w, h, d, D, seed);
  return (
    <group {...rest}><group position={[0, h / 2, 0]}>
      <Me g={once(`stone|${size}|${D}|${seed}`, () => {
        const st = Math.max(0.011, Math.max(w, h, d) / 44), n = (x: number) => Math.max(6, Math.round(x / st));
        const g = flat(new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d))), src = g.clone(), p0 = src.attributes.position as THREE.BufferAttribute;
        boxUV(g, 'stoneBlock', 1.5, seed);
        const out = warp(g, f(), D > 0 ? 24 : 40), p1 = out.attributes.position as THREE.BufferAttribute, a = new THREE.Vector3(), b = new THREE.Vector3();
        let i = 0; // fresh breaks are lighter than the old skin
        return shade(out, () => { a.fromBufferAttribute(p0, i); b.fromBufferAttribute(p1, i); i++; return 1 + 0.4 * ss(0.012, 0.03, a.distanceTo(b)) - 0.12 * D * (0.5 + 0.5 * wob(b.x * 9, b.y * 9, b.z * 9, seed)); });
      })} m={pm('stoneBlock')} />
      {D > 0.1 && <Me noCast m={paint('#140c07', 1)} g={once(`cracks|${size}|${D}|${seed}`, () => {
        const fn = f(), r = rng(seed * 77 + 5), parts: Part[] = [], n = 2 + Math.round(D * 4);
        const walk = (face: number, x: number, y: number, a: number, len: number, wd: number, lvl: number) => {
          const pts: THREE.Vector3[] = []; let ang = a;
          const steps = Math.max(4, Math.round(len / 0.014));
          for (let i = 0; i <= steps; i++) {
            const u = Math.max(-0.5, Math.min(0.5, x)), v = Math.max(-0.5, Math.min(0.5, y)), q = face === 0 ? new THREE.Vector3(u * w, v * h, d / 2) : face === 1 ? new THREE.Vector3(u * w, h / 2, v * d) : new THREE.Vector3((face === 2 ? 1 : -1) * w / 2, v * h, u * d);
            fn(q); pts.push(q);
            if (Math.abs(x) > 0.5 || Math.abs(y) > 0.5) break;
            ang += (r() - 0.5) * 1.1; ang = mix(ang, a, 0.25);
            const fw = face === 2 || face === 3 ? d : w, fh = face === 1 ? d : h;
            x += (Math.cos(ang) * 0.014) / fw; y += (Math.sin(ang) * 0.014) / fh;
            if (lvl < 2 && r() < 0.1) walk(face, x, y, ang + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * 0.4, wd * 0.6, lvl + 1);
          }
          for (let i = 1; i < pts.length; i++) { const t = wd * (1 - 0.85 * (i / pts.length)) * (0.7 + r() * 0.6), a0 = pts[i - 1], b0 = pts[i], dir = b0.clone().sub(a0), L = dir.length(); if (L < 1e-5) continue; const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())); parts.push({ g: flat(new THREE.CylinderGeometry(t, t, L * 1.25, 5, 1)), p: [(a0.x + b0.x) / 2, (a0.y + b0.y) / 2, (a0.z + b0.z) / 2], r: [e.x, e.y, e.z] }); }
        };
        for (let i = 0; i < n; i++) { const face = [0, 1, 0, 2, 0, 3, 1][i % 7], edge = r(); walk(face, (r() - 0.5) * 0.8, 0.5, -Math.PI / 2 + (r() - 0.5) * 1.1, (0.16 + 0.5 * D * (0.5 + r() * 0.5)) * Math.max(h, 0.3) * (edge > 0.3 ? 1.5 : 1), 0.0011 + 0.0018 * D * (0.5 + r() * 0.5), 0); }
        return bake(parts);
      })} />}
    </group></group>
  );
};
const ibeam = (H: number, F: number, tw: number, tf: number, n = 1): THREE.Shape => {
  const y = H / 2, x = F / 2, w = tw / 2, q: [number, number][] = [], line = (a: [number, number], b: [number, number], k: number) => { for (let i = 0; i < k; i++) q.push([mix(a[0], b[0], i / k), mix(a[1], b[1], i / k)]); }, f = 0.008;
  line([-x, -y], [x, -y], 2 * n); line([x, -y], [x, -y + tf], 1); line([x, -y + tf], [w + f, -y + tf], n); q.push([w + f * 0.3, -y + tf + f * 0.3]); line([w, -y + tf + f], [w, y - tf - f], 2 * n); q.push([w + f * 0.3, y - tf - f * 0.3]); line([w + f, y - tf], [x, y - tf], n);
  line([x, y - tf], [x, y], 1); line([x, y], [-x, y], 2 * n); line([-x, y], [-x, y - tf], 1); line([-x, y - tf], [-w - f, y - tf], n); q.push([-w - f * 0.3, y - tf - f * 0.3]); line([-w, y - tf - f], [-w, -y + tf + f], 2 * n); q.push([-w - f * 0.3, -y + tf + f * 0.3]); line([-w - f, -y + tf], [-x, -y + tf], n); q.push([-x, -y + tf]);
  return poly(q);
};
type BeamProps = GroupProps & { /** metres along X */ length?: number; /** section height in metres (default 0.2); flange = 0.55 x height */ height?: number; seed?: number };
/** New stainless steel I-beam along X. Origin = its centre. */
export const SteelBeam: React.FC<BeamProps> = ({ length = 2, height = 0.2, seed: _s, ...rest }) => (
  <group {...rest}><Me m={pm('steel')} g={once(`beam|${length}|${height}`, () => bake([{ g: ex(ibeam(height, height * 0.55, height * 0.045, height * 0.07), length, 0.0014, 'steel', { grain: 'z', crease: 50, k: 0.8, wear: 0.3 }), r: [0, Math.PI / 2, 0] }]))} /></group>
);
/** Old corroded iron beam along X: flanges eaten away, scale and holes in its edges. Origin = its centre. */
export const RustBeam: React.FC<BeamProps> = ({ length = 2, height = 0.2, seed = 1, ...rest }) => (
  <group {...rest}><Me m={pm('rust', { tint: '#c4aa98' })} g={once(`rbeam|${length}|${height}|${seed}`, () => {
    const F = height * 0.55, g = flat(new THREE.ExtrudeGeometry(ibeam(height, F, height * 0.06, height * 0.085, 4), { depth: length, steps: Math.round(length / 0.022), bevelEnabled: false }));
    g.translate(0, 0, -length / 2); boxUV(g, 'rust', 0.42, seed, 'z');
    const eaten = (s: number, z: number) => 0.012 + 0.03 * Math.pow(clamp01(0.5 + 0.5 * wob(s * 3, z * 5, s, seed)), 2) + 0.075 * F / 0.11 * Math.pow(clamp01(wob(s * 5 + 2, z * 2.6, 1, seed + 5) - 0.12), 1.2);
    const w = warp(g, (v) => {
      const x = v.x, y = v.y, z = v.z, tip = clamp01((Math.abs(x) - F * 0.12) / (F * 0.38)), s = Math.sign(x) + Math.sign(y) * 2;
      v.x -= Math.sign(x) * tip * eaten(s, z); v.y += -Math.sign(y) * tip * 0.004 * (1 + wob(z * 14, x * 60, 2, seed)) + 0.0035 * wob(x * 60, z * 30, y * 40, seed + 1); v.x += 0.0032 * wob(y * 55, z * 34, x * 20, seed + 2);
      if (Math.abs(z) > length / 2 - 0.05) v.z += Math.sign(z) * -0.03 * clamp01(0.5 + 0.7 * wob(x * 40, y * 30, 3, seed));
      v.y -= 0.012 * length * 0.5 * (1 - (2 * z / length) ** 2); // a little sag
    }, 38);
    return bake([{ g: shade(w, (p) => 0.85 + 0.22 * wob(p.x * 30, p.y * 30, p.z * 12, seed + 8) + 0.25 * wob(1, p.y * 6, p.z * 3.1, seed + 11)), r: [0, Math.PI / 2, 0] }]);
  })} /></group>
);
/** New granite floor slab with a polished top. size [X, thickness, Z] in metres. Origin = bottom centre. */
export const GraniteSlab: React.FC<GroupProps & { size?: V3; seed?: number }> = ({ size = [0.9, 0.06, 0.6], seed = 1, ...rest }) => (
  <group {...rest}><Me m={pm('granite', { rough: 0.62 })} g={once(`slab|${size}|${seed}`, () => bx(size[0], size[1], size[2], 'granite', 0.004, { seed, wear: 0.15 }))} position={[0, size[1] / 2, 0]} /></group>
);

// ── 13. ivory ────────────────────────────────────────────────────────────────────────────────────────────────────────
const ivory = () => plain('ivory', () => new THREE.MeshStandardMaterial({ map: canvasMap('ivory', 1024, 256, (g, W, H) => { // U = along the tusk (0 = root), V = around
  const r = rng(44); g.fillStyle = '#dfcda2'; g.fillRect(0, 0, W, H);
  blotch(g, W, H, r, 50, [30, 170], (a) => `rgba(170,118,58,${a})`, [0.03, 0.16]); blotch(g, W, H, r, 30, [30, 140], (a) => `rgba(250,240,212,${a})`, [0.05, 0.2]);
  for (let i = 0; i < 520; i++) { g.strokeStyle = r() < 0.6 ? `rgba(120,80,36,${0.05 + r() * 0.16})` : `rgba(255,248,226,${0.05 + r() * 0.16})`; g.lineWidth = 0.6 + r(); const x = r() * W, y = r() * H, l = 40 + r() * 260; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (r() - 0.5) * 5, x + l, y + (r() - 0.5) * 6); g.stroke(); }
  for (let i = 0; i < 26; i++) { let x = r() * r() * W * 0.8, y = r() * H; g.strokeStyle = `rgba(58,32,12,${0.45 + r() * 0.4})`; g.lineWidth = 0.8 + r() * 1.5; g.beginPath(); g.moveTo(x, y); const n = 5 + Math.floor(r() * 16); for (let k = 0; k < n; k++) { x += 9 + r() * 12; y += (r() - 0.5) * 4; g.lineTo(x, y); } g.stroke(); }
  const a = g.createLinearGradient(0, 0, W, 0); a.addColorStop(0, 'rgba(88,54,22,0.72)'); a.addColorStop(0.1, 'rgba(120,78,34,0.4)'); a.addColorStop(0.24, 'rgba(140,96,44,0)'); a.addColorStop(0.86, 'rgba(120,80,36,0)'); a.addColorStop(1, 'rgba(96,62,28,0.5)'); g.fillStyle = a; g.fillRect(0, 0, W, H);
}), roughness: 0.36, metalness: 0, envMapIntensity: 1.2, vertexColors: true }));
/** An old elephant tusk lying on its side, about 60 cm from end to end, root at -X, tip at +X curving toward -Z. Origin = centre on the ground. */
export const Tusk: React.FC<GroupProps> = (p) => (
  <group {...p}><Me m={ivory()} g={once('tusk', () => {
    const A = 80, B = 28, c = new THREE.CatmullRomCurve3([[-0.29, 0, -0.03], [-0.16, 0, 0.045], [0.0, 0.002, 0.07], [0.15, 0.012, 0.035], [0.26, 0.03, -0.05], [0.3, 0.042, -0.115]].map((q) => new THREE.Vector3(...q))), rad = (u: number) => 0.043 * Math.pow(1 - u * 0.985, 0.62) * (1 + 0.03 * Math.sin(u * 17)) * (1 - 0.05 * Math.exp(-u * 30));
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= A; i++) { const u = i / A, q = c.getPointAt(u), t = c.getTangentAt(u), sd = new THREE.Vector3(-t.z, 0, t.x).normalize(), up = new THREE.Vector3().crossVectors(sd, t).normalize().multiplyScalar(-1); if (up.y < 0) up.negate(); for (let j = 0; j <= B; j++) { const a = (j / B) * Math.PI * 2, r = rad(u) * (1 + 0.012 * Math.sin(a * 3 + u * 6)); const v = q.clone().addScaledVector(sd, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r * 0.93); pos.push(v.x, v.y + 0.0405, v.z); uv.push(u, j / B); } }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + B + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // hollow root: a rim and a dark cone inside
    const root = c.getPointAt(0), t = c.getTangentAt(0), R = rad(0), ry = -Math.atan2(t.z, t.x), cone = (prof: [number, number][], k: number): Part => ({ g: bake([{ g: scaleUV(lt(prof, 'iron', { seg: 28, crease: 60 }), 0.02, 0.02), r: [0, 0, -Math.PI / 2], c: k }]), p: [root.x, root.y + 0.0405, root.z], r: [0, ry, 0] });
    return bake([{ g: shade(flat(g), () => 1) }, cone([[R * 0.99, 0.002], [R * 0.93, -0.0015], [R * 0.8, 0.0005]].reverse() as [number, number][], 1.1), cone([[R * 0.8, 0.0005], [R * 0.5, 0.05], [0, 0.11]].reverse() as [number, number][], 0.22)]);
  })} /></group>
);

// ── gallery ──────────────────────────────────────────────────────────────────────────────────────────────────────────
type Shot = React.FC<{ t: number }>;
const Room: React.FC<{ wallZ?: number; seed?: number }> = ({ wallZ = -1, seed = 0 }) => (
  <>
    <Panel size={[8, 4]} mat="stone" seed={seed} position={[0, 2, wallZ]} receiveShadow />
    <Floor size={[8, 6]} mat="stoneFloor" seed={seed} position={[0, 0, wallZ + 3]} receiveShadow />
  </>
);

// three padlocks on a bar: two small keys try and fail, then the middle lock is cut
const LocksShot: Shot = ({ t }) => {
  const Y = 0.62, X = [-0.17, 0, 0.17], kh = keyholeAt();
  const cam = handheld(camPath([
    { t: -1, pos: [-0.5, 0.56, 0.62], look: [-0.1, 0.47, 0.02], fov: 34 },
    { t: 3, pos: [-0.42, 0.53, 0.42], look: [-0.09, 0.47, 0.03], fov: 32 },
    { t: 5.2, pos: [0.14, 0.5, 0.74], look: [0.01, 0.42, 0], fov: 36 },
    { t: 8, pos: [0.24, 0.52, 1.0], look: [0.0, 0.29, 0], fov: 38 },
  ], t), t, 0.25);
  const lamp: V3 = [0.42, 0.78, 0.72];
  const a = ss(0.6, 1.6, t) * (1 - ss(3.3, 4.2, t)), b = ss(1.7, 2.6, t) * (1 - ss(3.8, 4.6, t));
  return (
    <Stage3D cam={cam} shadows exposure={1.25} q={0.85}>
      <LampLight pos={lamp} t={t} castShadow intensity={0.42} flame={false} />
      <Room wallZ={-0.5} />
      <Me g={once('lockdoor', () => bake([-3, -2, -1, 0, 1, 2, 3].map((i): Part => ({ g: bx(0.186, 1.1, 0.05, 'teak', 0.003, { seed: i + 9, k: 1.5, grain: 'y' }), p: [i * 0.188, 0.55, -0.075], c: 0.85 + 0.1 * ((i + 9) % 3) }))))} m={pm('teak', { tint: '#9a7f6c' })} />
      <Block size={[1.0, 0.026, 0.013]} mat="iron" r={0.003} position={[0, Y - 0.013, 0]} castShadow receiveShadow />
      {[-0.4, 0.4].map((x) => <Block key={x} size={[0.04, 0.05, 0.07]} mat="iron" r={0.004} position={[x, Y - 0.013, -0.03]} castShadow receiveShadow />)}
      <Padlock position={[X[0], Y, 0]} sway={1.2 * Math.sin(t * 1.9) * (0.3 + a)} />
      <Padlock position={[X[1], Y, 0]} metal="brass" seal={false} drop={Y - lockLength()} cut={clamp01((t - 5) / 2.2)} />
      <Padlock position={[X[2], Y, 0]} seal seed={3} sway={0.4 * Math.sin(t * 1.3)} />
      <Key size="small" position={[X[0] + kh[0], Y + kh[1], kh[2]]} insert={a} sag={9 * a} jiggle={ss(1.6, 1.8, t) * (1 - ss(3.1, 3.3, t))} t={t} gap={0.12} />
      <Key size="small" metal="brass" position={[X[1] + kh[0], Y + kh[1], kh[2]]} insert={b} sag={9 * b} jiggle={ss(2.6, 2.8, t) * (1 - ss(3.6, 3.8, t))} t={t + 3} gap={0.14} />
      <Dust t={t} light={lamp} centre={[0, 0.5, 0.2]} size={[1.4, 1, 0.5]} count={90} mote={0.004} reach={0.8} />
    </Stage3D>
  );
};
// key scale, a new lock opening, the ring of two keys
const KeysShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.16, 0.36, 0.52], look: [-0.03, 0.09, 0], fov: 32 }, { t: 8, pos: [0.16, 0.3, 0.46], look: [0.02, 0.085, 0] }], t), t, 0.2);
  return (
    <Stage3D cam={cam} shadows exposure={1.2} q={0.85}>
      <LampLight pos={[-0.35, 0.5, 0.35]} t={t} castShadow intensity={0.3} flame={false} />
      <Panel size={[3, 1.4]} mat="stone" position={[0, 0.5, -0.5]} receiveShadow />
      <Block size={[1.8, 0.04, 0.9]} mat="teak" r={0.004} position={[0, -0.0201, 0]} receiveShadow castShadow />
      <Padlock hold="body" open={ss(1, 3, t)} position={[-0.1, 0.0265, 0.03]} rotation={[-Math.PI / 2, 0, 0.2]} />
      <Key at="centre" position={[0.045, 0.006, 0.05]} rotation={[0, -0.35, Math.PI / 2]} />
      <Key at="centre" size="small" position={[0.1, 0.003, 0.055]} rotation={[0, -0.2, Math.PI / 2]} />
      <Block size={[0.5, 0.015, 0.02]} mat="iron" r={0.003} position={[0.1, 0.2, -0.12]} castShadow />
      <Padlock style="modern" metal="brass" open={ss(4, 6, t)} position={[0.0, 0.2075, -0.12]} />
      <Padlock style="modern" position={[0.12, 0.2075, -0.12]} />
      <KeyPair position={[0.24, 0.1925, -0.105]} sway={6 * Math.sin(t * 3) * Math.exp(-t * 0.3)} />
    </Stage3D>
  );
};

// the seven kinds of container; doors and lids open one after the other
const ContainersShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-2.2, 1.7, 4.4], look: [-0.7, 0.75, 0], fov: 40 }, { t: 8, pos: [1.9, 1.5, 4.2], look: [0.6, 0.72, 0] }], t), t, 0.6);
  const lamp: V3 = [0.1, 1.75, 1.75];
  return (
    <Stage3D cam={cam} shadows exposure={1.35}>
      <LampLight pos={lamp} t={t} castShadow intensity={1.5} flame={false} />
      <Room wallZ={-0.95} />
      <WoodCupboard position={[-1.75, 0, -0.65]} open={ss(1, 4, t)} />
      <SteelCupboard position={[1.95, 0, -0.67]} open={ss(3, 6, t)} />
      <WoodChest position={[-0.72, 0, -0.22]} open={ss(2, 4.5, t)} />
      <IronChest position={[0.5, 0, -0.2]} locked={t < 3.5} open={ss(4, 6.5, t)} />
      <TriChest position={[-0.95, 0, 1.0]} rotation={[0, 0.95, 0]} scale={0.85} locked={t < 5} open={ss(5, 7.5, t)} />
      <NewTeakChest position={[1.5, 0, 1.15]} rotation={[0, -0.6, 0]} open={ss(1.5, 4, t)} />
      <Dust t={t} light={lamp} centre={[0, 1.2, 0.8]} size={[4.5, 2, 2]} count={160} />
    </Stage3D>
  );
};
const ContainerClose: Shot = ({ t }) => {
  const i = Math.min(5, Math.floor(t)), u = t - i, C = [WoodCupboard, SteelCupboard, WoodChest, IronChest, TriChest, NewTeakChest][i], S = Object.values(BOX)[i];
  return (
    <Stage3D cam={{ pos: [i === 4 ? 1.1 : -0.75, S[1] * 0.75 + 0.35, S[1] > 1 ? 2.9 : 1.75], look: [0, S[1] * 0.5, 0], fov: 40 }} shadows exposure={1.3} q={0.85}>
      <LampLight pos={[0.9, S[1] * 0.7 + 0.7, 1.5]} t={t} castShadow intensity={0.95} flame={false} />
      <Room wallZ={-0.6} />
      <C locked={u < 0.5} open={u < 0.5 ? 0 : 1} />
    </Stage3D>
  );
};

// a teak table before a stone wall, for the small things
const Table: React.FC<{ children?: React.ReactNode; w?: number }> = ({ children, w = 2.2 }) => (
  <>
    <Panel size={[4, 2.4]} mat="stone" position={[0, 0.6, -0.9]} receiveShadow />
    <Me g={once(`table|${w}`, () => bake([0, 1, 2, 3, 4].map((i): Part => ({ g: bx(w, 0.04, 0.238, 'teak', 0.003, { seed: i + 3, k: 1.3 }), p: [0, -0.02, (i - 2) * 0.24], c: 0.85 + 0.15 * (i % 2) }))))} m={pm('teak', { tint: '#9a7f6c' })} />
    {children}
  </>
);
const LampsShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.12, 0.17, 0.42], look: [0, 0.045, 0], fov: 32 }, { t: 5, pos: [0.1, 0.13, 0.3], look: [0.01, 0.045, 0.01] }, { t: 8, pos: [0.3, 0.26, 0.8], look: [0.1, 0.08, -0.1] }], t), t, 0.15), lit = ss(0.4, 1.4, t);
  return (
    <Stage3D cam={cam} shadows exposure={1.3} q={0.85} envIntensity={0.25 + 0.4 * lit}>
      <Table />
      <Diya t={t} lit={lit} light={0.07} castShadow />
      <Diya t={t} lit={ss(2, 3, t)} seed={4} position={[0.17, 0, -0.1]} rotation={[0, 0.7, 0]} />
      <SearchLamp pos={[-0.3, 0.05, -0.2]} target={[0.6, 0.3, -0.85]} on={ss(5, 5.6, t)} intensity={0.02} cone={0.25} />
      <IronPipe length={1.2} position={[-0.15, 0.011, -0.3]} rotation={[0, 1.2, 0]} push={0.2 * ss(4, 7, t)} />
    </Stage3D>
  );
};
const CoinsShot: Shot = ({ t }) => {
  const n = t < 1 ? 420 : Math.max(1, 1 + 419 * Math.pow(1 - clamp01((t - 1) / 4), 1.6));
  const cam = handheld(camPath([{ t: -1, pos: [-0.2, 0.2, 0.42], look: [0, 0.03, 0], fov: 34 }, { t: 5, pos: [0.08, 0.13, 0.3], look: [0, 0.03, 0] }, { t: 8, pos: [0.02, 0.075, 0.12], look: [0, 0.048, 0] }], t), t, 0.15), u = ss(5, 6.2, t);
  return (
    <Stage3D cam={cam} shadows exposure={1.25} q={0.85} envRot={t * 9}>
      <LampLight pos={[0.24, 0.32, 0.22]} t={t} castShadow intensity={0.2} flame={false} />
      <Table />
      {t < 5.2 ? <CoinPile count={n} max={420} spread={0.085} /> : null}
      {t >= 5.2 && <Coin position={[0, 0.013 + 0.035 * u, 0]} scale={1.15} turn={t * 0.32} />}
    </Stage3D>
  );
};
const BalanceShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.42, 0.42, 0.95], look: [0, 0.23, 0], fov: 34 }, { t: 8, pos: [0.36, 0.34, 0.86], look: [0.02, 0.21, 0] }], t), t, 0.25);
  const drop = ss(1, 1.6, t), tilt = mix(-1, 0.06, ss(1.5, 2.6, t)) + 0.35 * Math.exp(-(Math.max(0, t - 2.4)) * 1.3) * Math.sin((t - 2.4) * 5) * ss(2.2, 2.6, t);
  return (
    <Stage3D cam={cam} shadows exposure={1.2} q={0.85}>
      <LampLight pos={[0.5, 0.62, 0.5]} t={t} castShadow intensity={0.45} flame={false} />
      <Table />
      <Balance tilt={tilt} swing={1.5 * Math.sin(t * 2.4) * Math.exp(-t * 0.25)}
        left={<><Weight size={1.2} position={[-0.012, 0, 0]} /><Weight size={0.7} position={[0.026, 0, 0.016]} /></>}
        right={<group position={[0, 0.12 * (1 - drop), 0]}><GoldStack n={4} per={2} scale={0.62} /></group>} />
      <GoldStack n={Math.min(15, t * 4)} per={3} position={[0.42, 0, -0.08]} rotation={[0, 0.4, 0]} />
      <SilverStack n={18} per={3} position={[-0.43, 0, -0.1]} rotation={[0, -0.35, 0]} seed={4} />
      <WeightSet position={[-0.16, 0, 0.24]} rotation={[0, 0.2, 0]} />
      <GoldBar position={[0.2, 0, 0.23]} rotation={[0, -0.5, 0]} />
    </Stage3D>
  );
};
const PapersShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.42, 0.55, 0.78], look: [-0.12, 0.02, 0.02], fov: 38 }, { t: 8, pos: [0.3, 0.5, 0.72], look: [0.1, 0.02, 0.02] }], t), t, 0.3);
  return (
    <Stage3D cam={cam} shadows exposure={1.15} q={0.85}>
      <LampLight pos={[-0.3, 0.62, 0.2]} t={t} castShadow intensity={0.36} flame={false} />
      <Table />
      <PaperStack pages={324} position={[-0.36, 0, 0.02]} rotation={[0, 0.25, 0]} />
      <PaperStack pages={12} position={[-0.08, 0, -0.16]} rotation={[0, -0.12, 0]} seed={3} />
      <Register open={ss(1.5, 5, t)} position={[0.42, 0, -0.06]} rotation={[0, -0.1, 0]} />
      <SealedEnvelope position={[-0.06, 0, 0.19]} rotation={[0, 0.15, 0]} />
      <Slip position={[0.2, 0.004, 0.24]} rotation={[-Math.PI / 2, 0, 0.4]} seed={2} />
    </Stage3D>
  );
};
const VelvetShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.3, 0.42, 0.56], look: [-0.06, 0.02, 0], fov: 36 }, { t: 8, pos: [0.24, 0.3, 0.46], look: [0.08, 0.02, 0] }], t), t, 0.2);
  return (
    <Stage3D cam={cam} shadows exposure={1.15} q={0.85}>
      <LampLight pos={[-0.42, 0.36, 0.22]} t={t} castShadow intensity={0.34} flame={false} />
      <Table />
      <VelvetTray color="red" position={[-0.12, 0, 0]}>
        <Necklace position={[-0.09, TRAY_Y, -0.02]} strands={3} />
        <Bangle position={[0.06, TRAY_Y, -0.07]} /><Bangle position={[0.075, TRAY_Y, 0.02]} metal="silver" />
        <Armlet position={[0.14, TRAY_Y, -0.05]} rotation={[0, -0.2, 0]} />
        <EarOrnament position={[0.115, TRAY_Y, 0.075]} rotation={[0, 0.1, 0]} /><EarOrnament position={[0.155, TRAY_Y, 0.07]} rotation={[0, -0.2, 0]} />
      </VelvetTray>
      <VelvetWrap color="yellow" position={[0.2, 0, 0.0]} size={0.62} /><VelvetWrap color="white" position={[0.33, 0, -0.06]} size={0.6} seed={2} /><VelvetWrap color="red" position={[0.3, 0, 0.09]} size={0.5} seed={3} />
      <Slip position={[0.2, 0.004, 0.17]} rotation={[-Math.PI / 2, 0, -0.3]} />
    </Stage3D>
  );
};
const RadarShot: Shot = ({ t }) => {
  const x = -0.7 + 1.1 * ss(0, 7, t), cam = handheld(camPath([{ t: -1, pos: [-1.4, 1.35, 3.3], look: [-0.2, 0.1, 0], fov: 40 }, { t: 8, pos: [0.9, 0.95, 3.2], look: [0, 0.05, 0] }], t), t, 0.5);
  return (
    <Stage3D cam={cam} shadows exposure={1.25}>
      <LampLight pos={[0.9, 1.7, 1.4]} t={t} castShadow intensity={1.1} flame={false} />
      <Panel size={[8, 3]} mat="stone" position={[0, 1.5, -1.1]} receiveShadow />
      <Floor size={[8, 1.4]} mat="stoneFloor" position={[0, 0, -0.4]} receiveShadow />
      <Panel size={[8, 1.4]} mat={mat('stoneBlock', { tint: '#6e625a' })} tile={[1.8, 1.8]} position={[0, -0.7, 0.3]} />
      <GprCart travel={x} scan={t / 7} position={[0, 0, 0]} />
      <RadarWaves p={(t / 2.4) % 1} origin={[x, -0.01, 0.31]} depth={0.7} />
    </Stage3D>
  );
};
const RadarBack: Shot = ({ t }) => (
  <Stage3D cam={handheld(camPath([{ t: -1, pos: [-1.5, 1.35, 0.8], look: [-0.2, 0.6, 0], fov: 36 }, { t: 8, pos: [-1.2, 1.3, 0.5], look: [-0.25, 0.65, 0] }], t), t, 0.4)} shadows exposure={1.2}>
    <LampLight pos={[-0.9, 1.7, 1.2]} t={t} castShadow intensity={0.8} flame={false} /><Room /><GprCart travel={t * 0.05} scan={t / 8} />
  </Stage3D>
);
const RepairShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-1.5, 1.1, 2.7], look: [-0.5, 0.3, 0], fov: 38 }, { t: 8, pos: [1.2, 1.0, 2.5], look: [0.4, 0.28, 0] }], t), t, 0.5);
  return (
    <Stage3D cam={cam} shadows exposure={1.25}>
      <LampLight pos={[0, 1.5, 1.5]} t={t} castShadow intensity={1.0} flame={false} />
      <Room wallZ={-0.9} />
      <StoneBlock position={[-1.05, 0, -0.1]} rotation={[0, 0.25, 0]} />
      <StoneBlock position={[-0.32, 0, 0.1]} rotation={[0, -0.2, 0]} damaged={0.95} seed={2} />
      <StoneBlock position={[-1.0, 0.3, -0.12]} rotation={[0, 0.1, 0]} size={[0.5, 0.26, 0.32]} damaged={0.5} seed={5} />
      <RustBeam length={1.9} position={[0.95, 0.1, -0.45]} /><SteelBeam length={1.9} position={[0.95, 0.3, -0.45]} />
      <GraniteSlab position={[0.75, 0, 0.35]} rotation={[0, -0.25, 0]} />
      <Tusk position={[0.75, 0.06, 0.33]} rotation={[0, 0.2, 0]} />
    </Stage3D>
  );
};

/** Test shots of the props (see three/gallery.tsx). */
export const GALLERY_PROPS: Record<string, Shot> = {
  locks: LocksShot,
  keys: KeysShot,
  containers: ContainersShot,
  lamps: LampsShot, coins: CoinsShot, balance: BalanceShot, papers: PapersShot, velvet: VelvetShot, radar: RadarShot, 'radar-screen': RadarBack, 'repair-parts': RepairShot,
  'containers-close': ContainerClose,
};
