import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  Stage3D, LampLight, DayLight, Glow, Dust, Panel, Floor, Copies,
  boxGeo, camPath, clamp01, handheld, mat, mix, rng, ss, TILE,
  type Copy, type MatName, type MatOpt, type V3,
} from './base';
import { Necklace, Bangle, EarOrnament, Diya } from '../../puri/three/props';

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Tirumala film: the props. Palm-leaf deed, coins, the old hundi, money bag, keys, account book, printed books, wedding
// goods, leaf plates, jewel bundle, gold bars. Units: metres, degrees in named props, radians in `rotation`.
// Everything is a pure function of its props. No deity, no human figure, no readable writing: script is abstract strokes,
// coin faces and seals carry plain geometric devices. API reference: research/tirumala/build-notes/KIT.md, "3D props".
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Props of the Puri film that this film also uses (documented in research/puri/build-notes/KIT.md, "3D props"). */
export {
  Diya, DIYA_FLAME, Flame, Balance, Weight, WeightSet, PaperStack, SealedEnvelope, Slip, Register, LacSeal,
  VelvetTray, TRAY_Y, VelvetWrap, ClothBundle, Necklace, Bangle, Armlet, EarOrnament, SilverStack, WoodChest, IronChest,
} from '../../puri/three/props';

const DEG = Math.PI / 180;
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
        ${name === 'teak' ? 'diffuseColor.rgb *= pow(clamp(dot(sampledDiffuseColor.rgb, vec3(0.3, 0.6, 0.1)) / 0.095, 0.2, 4.0), -0.25);' : '' /* finer, calmer grain on furniture */}
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.4, 0.45, 0.15))) * vec3(1.06, 1.0, 0.95), ${calm});`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * texelRoughness.b;')
      .replace('#include <aomap_fragment>', THREE.ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r', 'texelRoughness.r'));
  };
  m.customProgramCacheKey = () => `tiru-prop${calm}${name === 'teak'}`;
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


// ── more tools of this film: grids, relief textures, cloth, instances ────────────────────────────────────────────────
/** Surface through f(u, v). u runs left to right, v front-to-back or bottom-to-top; faces up for (x, z) and outward for (angle, height). */
function grid(nu: number, nv: number, f: (u: number, v: number) => V3, o: { closed?: boolean; uv?: [number, number]; ao?: (u: number, v: number, p: V3) => number | V3 } = {}): G {
  const N = (nu + 1) * (nv + 1), P = new Float32Array(N * 3), U = new Float32Array(N * 2), C = new Float32Array(N * 3), I: number[] = [], [su, sv] = o.uv ?? [1, 1];
  for (let j = 0, q = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, q++) {
    const u = i / nu, v = j / nv, p = f(u, v), c = o.ao ? o.ao(u, v, p) : 1;
    P[q * 3] = p[0]; P[q * 3 + 1] = p[1]; P[q * 3 + 2] = p[2]; U[q * 2] = u * su; U[q * 2 + 1] = v * sv;
    if (typeof c === 'number') C[q * 3] = C[q * 3 + 1] = C[q * 3 + 2] = c; else { C[q * 3] = c[0]; C[q * 3 + 1] = c[1]; C[q * 3 + 2] = c[2]; }
    if (i < nu && j < nv) { const a = q, b = q + 1, d = q + nu + 1; I.push(a, d, b, b, d, d + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setIndex(I); g.computeVertexNormals();
  if (o.closed) {
    const n = g.attributes.normal as THREE.BufferAttribute, v = new THREE.Vector3();
    for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), e = a + nu; v.set(n.getX(a) + n.getX(e), n.getY(a) + n.getY(e), n.getZ(a) + n.getZ(e)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(e, v.x, v.y, v.z); }
  }
  return g;
}
/** geometry that changes with the frame: rebuilt when deps change, freed afterwards */
function useGeo(make: () => G, deps: React.DependencyList): G {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(make, deps);
  useEffect(() => () => g.dispose(), [g]);
  return g;
}
/** smooth curve through a list of numbers, x = 0..1 */
const curve = (ks: number[], x: number) => {
  const n = ks.length - 1, q = clamp01(x) * n, i = Math.min(n - 1, Math.floor(q)), f = q - i, k = (j: number) => ks[Math.max(0, Math.min(n, j))], a = k(i - 1), b = k(i), c = k(i + 1), d = k(i + 2);
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
};
const hash = (x: number, y: number, s = 0) => { const q = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); };
/** tileable value noise, 0..1; x, y in 0..1, n cells */
const vnoise = (x: number, y: number, n: number, s = 0) => {
  const fx = x * n, fy = y * n, i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), h = (p: number, q: number) => hash(((p % n) + n) % n, ((q % n) + n) % n, s);
  return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v);
};
type Relief = {
  /** size in pixels (square) */ N?: number;
  /** paint the height: black = low, 50 % grey = field, white = high */ draw?: (g: Ctx, N: number) => void;
  /** or give it as a function of x, y in 0..1 -> 0..1 */ h?: (x: number, y: number) => number;
  /** relief strength */ k?: number;
  /** soften the painted height by this many pixels */ blur?: number;
  /** colours of low places, of the field and of rubbed high places (0..255) */ low: V3; mid: V3; high: V3;
  /** speckle of the colour 0..1 */ mottle?: number;
  wrap?: boolean;
  rough?: number; metal?: number; env?: number; side?: THREE.Side;
};
const boxBlur = (a: Float32Array, N: number, r: number): Float32Array => {
  let src = a;
  for (const horiz of [true, false]) {
    const out = new Float32Array(N * N), w = 2 * r + 1;
    for (let j = 0; j < N; j++) {
      const at = (i: number) => { const q = (i + N) % N; return horiz ? src[j * N + q] : src[q * N + j]; };
      let s = 0; for (let i = -r; i <= r; i++) s += at(i);
      for (let i = 0; i < N; i++) { out[horiz ? j * N + i : i * N + j] = s / w; s += at(i + r + 1) - at(i - r); }
    }
    src = out;
  }
  return src;
};
/** Material whose colour, relief and shine all come from one height picture: dirt stays in the low places, high places are rubbed bright. */
const relief = (key: string, o: Relief): THREE.MeshStandardMaterial => plain(`relief|${key}`, () => {
  const N = o.N ?? 512; let H = new Float32Array(N * N);
  if (o.draw) {
    const c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#808080'; g.fillRect(0, 0, N, N); g.lineCap = g.lineJoin = 'round'; o.draw(g, N);
    const d = g.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) H[i] = d[i * 4] / 255;
  } else for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = o.h!((i + 0.5) / N, (j + 0.5) / N);
  const b = o.blur ?? 0; if (b > 0) H = boxBlur(boxBlur(H, N, b), N, b) as Float32Array<ArrayBuffer>;
  const W = boxBlur(H, N, Math.max(3, Math.round(N / 64))), nor = new Uint8Array(N * N * 4), rgb = new Uint8Array(N * N * 4), k = (o.k ?? 1) * (N / 128), mo = o.mottle ?? 0.15;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const id = j * N + i, x0 = H[j * N + ((i + N - 1) % N)], x1 = H[j * N + ((i + 1) % N)], y0 = H[((j + N - 1) % N) * N + i], y1 = H[((j + 1) % N) * N + i];
    // rows are stored top row first and flipY stays false, so v grows with j
    let nx = (x0 - x1) * k, ny = (y0 - y1) * k; const l = Math.hypot(nx, ny, 1); nx /= l; ny /= l;
    nor[id * 4] = 127.5 + nx * 127.5; nor[id * 4 + 1] = 127.5 + ny * 127.5; nor[id * 4 + 2] = 127.5 + 127.5 / l; nor[id * 4 + 3] = 255;
    const e = clamp01(0.5 + (H[id] - W[id]) * 2.6 + (H[id] - 0.5) * 0.35), n = 1 + mo * (vnoise(i / N, j / N, 7, 3) * 0.9 + vnoise(i / N, j / N, 29, 5) * 0.6 + hash(i, j) * 0.5 - 1), c = e < 0.5 ? [0, 1, 2].map((q) => mix(o.low[q], o.mid[q], e * 2)) : [0, 1, 2].map((q) => mix(o.mid[q], o.high[q], e * 2 - 1));
    for (let q = 0; q < 3; q++) rgb[id * 4 + q] = Math.max(0, Math.min(255, c[q] * n)); rgb[id * 4 + 3] = 255;
  }
  const tex = (d: Uint8Array<ArrayBuffer>, srgb: boolean) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (o.wrap ?? true) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
  return new THREE.MeshStandardMaterial({ map: tex(rgb, true), normalMap: tex(nor, false), roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, envMapIntensity: o.env ?? 1, side: o.side ?? THREE.FrontSide, vertexColors: true });
}) as THREE.MeshStandardMaterial;

const rgbOf = (hex: string): V3 => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const tone = (c: V3, k: number): V3 => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
/** Woven cloth. One repeat of the picture = 32 x 32 threads: choose the geometry's UV so that this is 2 to 8 cm.
 *  kind: 'coarse' (sacking, money bags), 'plain' (cotton, book cloth), 'silk' (fine, with a sheen). */
const cloth = (hex: string, kind: 'coarse' | 'plain' | 'silk' = 'plain'): THREE.Material => {
  const c = rgbOf(hex), T = kind === 'coarse' ? 24 : 32;
  return relief(`cloth|${hex}|${kind}`, {
    N: 384, wrap: true, side: THREE.DoubleSide, rough: kind === 'silk' ? 0.46 : 0.94, k: kind === 'coarse' ? 0.75 : kind === 'plain' ? 0.38 : 0.12, mottle: kind === 'coarse' ? 0.13 : 0.08, low: tone(c, kind === 'silk' ? 0.8 : 0.52), mid: c, high: tone(c, kind === 'silk' ? 1.18 : 1.14),
    h: (x, y) => {
      const a = x * T, b = y * T, i = Math.floor(a), j = Math.floor(b), fa = a - i, fb = b - j, over = (i + j) % 2 === 0;
      const ta = Math.sin(Math.PI * fa) * (0.75 + 0.5 * hash(i, 1)), tb2 = Math.sin(Math.PI * fb) * (0.75 + 0.5 * hash(j, 2));
      return 0.12 + 0.62 * (over ? Math.pow(ta, 0.7) * (0.55 + 0.45 * Math.sin(Math.PI * fb)) : Math.pow(tb2, 0.7) * (0.55 + 0.45 * Math.sin(Math.PI * fa))) + 0.04 * (vnoise(x, y, 9, 8) - 0.5);
    },
  });
};

/** Many copies with a fixed capacity, so the number shown can change on every frame. Optional colour per copy. */
const _io = new THREE.Object3D(), _ic = new THREE.Color();
type Inst = Copy & { c?: V3 };
const Many: React.FC<{ g: G; m: THREE.Material; items: Inst[]; max?: number; noCast?: boolean }> = ({ g, m, items, max = items.length, noCast }) => {
  const mesh = useMemo(() => { const im = new THREE.InstancedMesh(g, m, Math.max(1, max)); im.receiveShadow = true; return im; }, [g, m, max]);
  useEffect(() => () => { mesh.dispose(); }, [mesh]);
  mesh.castShadow = !noCast;
  const n = Math.min(items.length, max);
  for (let i = 0; i < n; i++) {
    const it = items[i];
    _io.position.set(...it.p); _io.rotation.set(it.r?.[0] ?? 0, it.r?.[1] ?? 0, it.r?.[2] ?? 0);
    if (typeof it.s === 'object') _io.scale.set(...it.s); else _io.scale.setScalar(it.s ?? 1);
    _io.updateMatrix(); mesh.setMatrixAt(i, _io.matrix);
    if (it.c) mesh.setColorAt(i, _ic.setRGB(...it.c));
  }
  mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  if (n > 0) mesh.computeBoundingSphere();
  return <primitive object={mesh} />;
};
/** smooth settle: 0 -> 1 with one small overshoot-free ease */
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
/** A swing that dies away: seconds since the push, first swing (any unit), swings per second, seconds to fade to a third. */
export const ringDown = (since: number, amp = 1, hz = 0.8, fade = 1.6) => (since <= 0 ? 0 : amp * Math.exp(-since / fade) * Math.sin(since * hz * Math.PI * 2));

// ── abstract writing: strokes with a length, so that they can be drawn as if being written ───────────────────────────
type Pen = { /** x, y pairs */ p: number[]; /** start along the whole text and own length */ s: number; l: number; w: number; c?: string };
const arcPts = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, out: number[]) => { const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 0.42)); for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n); out.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); } };
/** One made-up round letter in a box about 1 high; returns strokes and the width used. It belongs to no script. */
const letter = (r: () => number): { st: number[][]; w: number } => {
  const st: number[][] = [], k = Math.floor(r() * 7), P = Math.PI, a: number[] = []; let w = 0.95;
  if (k === 0) { arcPts(0.42, 0.5, 0.36, 0.42, -0.7 * P, 0.95 * P, a); arcPts(0.3, 0.52, 0.17, 0.2, P, 2.6 * P, a); }
  else if (k === 1) { arcPts(0.3, 0.55, 0.26, 0.36, -0.9 * P, 0.55 * P, a); arcPts(0.82, 0.55, 0.26, 0.36, 0.95 * P, -0.8 * P, a); w = 1.2; }
  else if (k === 2) { arcPts(0.4, 0.62, 0.34, 0.3, 1.7 * P, 0.1 * P, a); a.push(0.86, 0.3, 0.8, 1.12); }
  else if (k === 3) { arcPts(0.26, 0.4, 0.2, 0.24, 0, 1.8 * P, a); a.push(0.52, 0.86); arcPts(0.76, 0.6, 0.22, 0.32, 0.8 * P, -0.7 * P, a); w = 1.12; }
  else if (k === 4) { arcPts(0.42, 0.38, 0.34, 0.28, 0.8 * P, 2.25 * P, a); arcPts(0.44, 0.78, 0.26, 0.24, -0.4 * P, 0.9 * P, a); w = 0.9; }
  else if (k === 5) { a.push(0.06, 0.24, 0.62, 0.2); arcPts(0.44, 0.6, 0.34, 0.34, -0.35 * P, 1.2 * P, a); }
  else { arcPts(0.3, 0.6, 0.24, 0.28, 1.4 * P, -0.5 * P, a); arcPts(0.66, 0.6, 0.2, 0.34, 1.15 * P, 2.3 * P, a); w = 1.05; }
  st.push(a);
  if (r() < 0.34) { const x = 0.2 + r() * 0.5, b: number[] = []; arcPts(x, -0.14, 0.17, 0.12, 1.1 * P, 2.2 * P, b); st.push(b); }
  if (r() < 0.2) { const b: number[] = []; arcPts(0.55, 1.2, 0.2, 0.13, -0.4 * P, 1.1 * P, b); st.push(b); }
  return { st, w };
};
/** writes one line from x0 to x1 at height y (top of the letters), returns the x where it really ends */
const lineOf = (out: Pen[], r: () => number, x0: number, x1: number, y: number, h: number, wd: number, skip?: [number, number], col?: string, slant = 0): number => {
  let x = x0, word = 3 + Math.floor(r() * 5), end = x0;
  while (x < x1 - h * 1.1) {
    if (skip && x + h * 1.2 > skip[0] && x < skip[1]) { x = skip[1]; continue; }
    const q = letter(r), sz = h * (0.9 + r() * 0.16), dy = (r() - 0.5) * h * 0.09;
    for (const s of q.st) { const p = s.map((v, i) => (i % 2 ? y + dy + v * sz : x + v * sz * 0.94 - (slant ? s[i + 1] * slant * sz : 0))); out.push({ p, s: 0, l: 0, w: wd * (0.85 + r() * 0.35), c: col }); }
    end = x + q.w * sz; x = end + h * (0.1 + r() * 0.1);
    if (--word === 0) { word = 3 + Math.floor(r() * 6); x += h * 0.42; }
  }
  return end;
};
/** measures all strokes and strings them on one length; `gap` = pen travel between strokes */
const measure = (pens: Pen[], gap = 0): number => { let s = 0; for (const q of pens) { let l = 0; for (let i = 2; i < q.p.length; i += 2) l += Math.hypot(q.p[i] - q.p[i - 2], q.p[i + 1] - q.p[i - 1]); q.s = s; q.l = l; s += l + gap; } return s; };
const trace = (g: Ctx, q: Pen, upto: number, ox = 0, oy = 0) => {
  g.beginPath(); g.moveTo(q.p[0] + ox, q.p[1] + oy); let l = 0;
  for (let i = 2; i < q.p.length; i += 2) {
    const d = Math.hypot(q.p[i] - q.p[i - 2], q.p[i + 1] - q.p[i - 1]);
    if (l + d >= upto) { const f = (upto - l) / Math.max(d, 1e-6); g.lineTo(mix(q.p[i - 2], q.p[i], f) + ox, mix(q.p[i - 1], q.p[i + 1], f) + oy); break; }
    g.lineTo(q.p[i] + ox, q.p[i + 1] + oy); l += d;
  }
  g.stroke();
};
/** a canvas that belongs to one component and is painted again whenever deps change */
function useCanvas(W: number, H: number, paintIt: (g: Ctx) => void, deps: React.DependencyList): THREE.CanvasTexture {
  const t = useMemo(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x; }, [W, H]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useMemo(() => { paintIt((t.image as HTMLCanvasElement).getContext('2d')!); t.needsUpdate = true; }, [t, ...deps]);
  useEffect(() => () => t.dispose(), [t]);
  return t;
}
const offscreen = new Map<string, HTMLCanvasElement>();
const still = (key: string, W: number, H: number, f: (g: Ctx) => void): HTMLCanvasElement => { let c = offscreen.get(key); if (!c) { c = document.createElement('canvas'); c.width = W; c.height = H; f(c.getContext('2d')!); offscreen.set(key, c); } return c; };

// ── 1. the palm-leaf deed ────────────────────────────────────────────────────────────────────────────────────────────
/** Size of one palm leaf in metres: length (X), width (Z), thickness. */
export const LEAF = { l: 0.45, w: 0.05, t: 0.0009 };
const LPX = 3072, LPY = 341, PPM = LPX / LEAF.l; // pixels of the leaf's picture; pixels per metre
const HOLE_X = -0.118; // string hole, metres from the centre
/** one strip as a flat tube; planar picture seen from above */
const leafStrip = (curl: number, seed: number, nx = 90, k = 1): G => {
  const { l: L, w: W, t: T } = LEAF, r = rng(seed * 91 + 7), a = r() * 6, b = r() * 6, lift = 0.75 + r() * 0.5, ends = [0.72 + r() * 0.2, 0.8 + r() * 0.16];
  const g = grid(nx, 20, (u, v) => {
    const x = (u - 0.5) * L, e = Math.abs(u - 0.5) * 2, top = v <= 0.5, q = top ? v * 2 : (1 - v) * 2, side = u < 0.5 ? 0 : 1;
    const taper = 1 - (1 - ends[side]) * Math.pow(clamp01((e - 0.93) / 0.07), 2) - 0.03 * Math.pow(e, 4) + 0.012 * Math.sin(u * 23 + a) + 0.006 * Math.sin(u * 71 + b);
    const z = (q - 0.5) * W * taper, c = (z / (W / 2)) ** 2;
    const wave = 0.0011 * (1 + Math.sin(u * 9 + a)) * 0.5 * k + 0.0016 * c * k * (0.6 + 0.4 * Math.sin(u * 6 + b));
    const up = curl * (side ? 0.034 * lift : 0.027) * Math.pow(clamp01((e - 0.35) / 0.65), 2.2) * (1 + 0.16 * (z / W));
    return [x, wave + up + (top ? T : 0), z];
  }, { ao: (u, v) => { const q = v <= 0.5 ? v * 2 : (1 - v) * 2, ed = Math.min(q, 1 - q), e = Math.min(u, 1 - u); return (v > 0.5 ? 0.62 : 1) * mix(0.72, 1, ss(0, 0.05, ed)) * mix(0.7, 1, ss(0, 0.012, e)); } });
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / L + 0.5, 0.5 - p.getZ(i) / W);
  return g;
};
/** the bare leaf: tan, long fibres, two paler ribs, stains, a hole with a dark rim */
const leafSkin = (seed: number, W = LPX, H = LPY) => still(`leafskin|${seed}|${W}`, W, H, (g) => {
  const r = rng(seed * 311 + 17), k = W / LPX;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#b38a4e'); gr.addColorStop(0.16, '#cda768'); gr.addColorStop(0.5, '#d8b679'); gr.addColorStop(0.86, '#c9a261'); gr.addColorStop(1, '#a87f45');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  blotch(g, W, H, r, 46, [60 * k, 420 * k], (a) => `rgba(126,82,34,${a})`, [0.03, 0.16]); blotch(g, W, H, r, 26, [50 * k, 300 * k], (a) => `rgba(246,224,170,${a})`, [0.04, 0.16]);
  for (let i = 0; i < 1500; i++) { // fibres along the leaf
    const y = r() * H, x = r() * W, l = (160 + r() * 1500) * k, d = (r() - 0.5) * 3 * k, dark = r() < 0.6;
    g.strokeStyle = dark ? `rgba(96,60,22,${0.04 + r() * 0.15})` : `rgba(255,238,190,${0.04 + r() * 0.14})`; g.lineWidth = (0.6 + r() * 1.3) * k; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + d, x + l, y + d * 0.5); g.stroke();
  }
  for (let i = 1; i < 9; i++) { // the veins proper, evenly spaced, slightly wavy
    const y = (i / 9) * H + (r() - 0.5) * 8 * k; g.lineWidth = (2 + r() * 1.6) * k;
    g.strokeStyle = `rgba(104,66,26,${0.2 + r() * 0.16})`; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 120 * k) g.lineTo(x, y + Math.sin(x * 0.0021 / k + i) * 2.4 * k); g.stroke();
    g.strokeStyle = 'rgba(255,240,196,0.16)'; g.beginPath(); g.moveTo(0, y + 2.6 * k); for (let x = 0; x <= W; x += 120 * k) g.lineTo(x, y + 2.6 * k + Math.sin(x * 0.0021 / k + i) * 2.4 * k); g.stroke();
  }
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(92,56,20,${0.05 + r() * 0.1})`; g.lineWidth = 0.9 * k; const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 5 * k, y + (8 + r() * 22) * k); g.stroke(); }
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(70,38,12,${0.12 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * W, r() * H, (0.8 + r() * 3.4) * k, (0.8 + r() * 1.8) * k, r() * 3, 0, 7); g.fill(); }
  for (const [x0, x1, n] of [[0, 150, 22], [W - 130 * k, W, 18]]) for (let i = 0; i < n; i++) { const y = r() * H, l = (30 + r() * 120) * k; g.strokeStyle = `rgba(74,42,14,${0.15 + r() * 0.3})`; g.lineWidth = (1 + r() * 2.5) * k; g.beginPath(); g.moveTo(x0 === 0 ? 0 : x1, y); g.lineTo(x0 === 0 ? l : x1 - l, y + (r() - 0.5) * 6 * k); g.stroke(); }
  const hx = (HOLE_X / LEAF.l + 0.5) * W, hy = H / 2, R = 0.0027 * PPM * k, hg = g.createRadialGradient(hx, hy, R * 0.8, hx, hy, R * 2.6); hg.addColorStop(0, 'rgba(60,32,10,0.75)'); hg.addColorStop(1, 'rgba(60,32,10,0)'); g.fillStyle = hg; g.fillRect(hx - R * 3, hy - R * 3, R * 6, R * 6);
  g.fillStyle = '#0d0703'; g.beginPath(); g.arc(hx, hy, R, 0, 7); g.fill(); g.strokeStyle = 'rgba(248,226,170,0.35)'; g.lineWidth = 2 * k; g.beginPath(); g.arc(hx, hy, R * 1.06, 0.3, 2.4); g.stroke();
});
const deedCache = new Map<string, { pens: Pen[]; total: number; end: [number, number] }>();
const deedText = (lines: number, seed: number) => {
  const key = `${lines}|${seed}`; let d = deedCache.get(key);
  if (!d) {
    const pens: Pen[] = [], r = rng(seed * 57 + lines), pitch = LPY * 0.86 / Math.max(lines, 3.4), h = Math.min(34, pitch * 0.56), y0 = LPY / 2 - ((lines - 1) / 2) * pitch - h * 0.5, hx = (HOLE_X / LEAF.l + 0.5) * LPX, x0 = 96;
    let end: [number, number] = [0, 0];
    for (let i = 0; i < lines; i++) { const y = y0 + i * pitch, last = i === lines - 1 && lines > 1, x1 = last ? LPX * 0.7 : LPX - 110 - r() * 30, near = Math.abs(y + h / 2 - LPY / 2) < 40; const e = lineOf(pens, r, x0 + r() * 12, x1, y, h, 3.4, near ? [hx - 46, hx + 46] : undefined); end = [e / PPM - LEAF.l / 2, (y + h * 0.5) / PPM - LEAF.w / 2]; }
    const total = measure(pens, 10); d = { pens, total, end }; deedCache.set(key, d);
  }
  return d;
};
/** where the last written line ends, in the deed's own metres [x, y, z] (aim a camera here, or lay something down) */
export const deedEnd = (lines = 5, seed = 1): V3 => { const e = deedText(lines, seed).end; return [e[0], 0.002, e[1]]; };
/** where the writing has got to for a given write value, in the deed's own metres (a camera can follow it) */
export const deedHead = (write: number, lines = 5, seed = 1): V3 => {
  const d = deedText(lines, seed), head = clamp01(write) * d.total; let q = d.pens[0];
  for (const p of d.pens) { if (p.s > head) break; q = p; }
  return [q.p[0] / PPM - LEAF.l / 2, 0.002, q.p[1] / PPM - LEAF.w / 2];
};
/** A flat iron stylus 17 cm long. Its point is the origin, the shaft runs along +X. */
const stylusGeo = () => build('stylus', () => {
  const X: V3 = [0, 0, -Math.PI / 2];
  const blade = new THREE.Shape(); blade.moveTo(0, -0.0022); blade.bezierCurveTo(0.008, -0.0085, 0.02, -0.0085, 0.027, 0); blade.bezierCurveTo(0.02, 0.0085, 0.008, 0.0085, 0, 0.0022); blade.closePath();
  return [
    { g: lt([[0, 0], [0.0006, 0.003], [0.0013, 0.012], [0.0021, 0.03], [0.0026, 0.05], [0.0024, 0.09], [0.0027, 0.124], [0, 0.125]], 'iron', { seg: 18, k: 2 }), r: X, c: 1.5 },
    ...[0.05, 0.054, 0.058, 0.108, 0.112].map((x): Part => ({ g: lt([[0.002, -0.0012], [0.0034, -0.0006], [0.0036, 0], [0.0034, 0.0006], [0.002, 0.0012]], 'iron', { seg: 18, k: 2 }), p: [x, 0, 0], r: X, c: 1.9 })),
    { g: ball(0.0046, 'iron', { seg: 16, k: 2 }), p: [0.127, 0, 0], c: 1.5 },
    { g: ex(blade, 0.0026, 0.0009, 'iron', { k: 2, wear: 1.4 }), p: [0.13, 0, 0], r: [Math.PI / 2, 0, 0], c: 1.6 },
  ];
});
const cordMat = () => paint('#8c7048', 0.95);
/** twisted cord along points */
const cordGeo = (pts: V3[], r: number, seg = 60): G => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), g = new THREE.TubeGeometry(c, seg, r, 7, false), p = g.attributes.position as THREE.BufferAttribute, col = new Float32Array(p.count * 3), L = c.getLength();
  for (let i = 0; i < p.count; i++) { const s = Math.floor(i / 8), a = i % 8, k = 0.72 + 0.4 * Math.pow(Math.abs(Math.sin((a / 7) * Math.PI + (s / seg) * L * 260)), 0.8); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
};
export type PalmLeafDeedProps = GroupProps & {
  /** 0..1: the lines are cut stroke by stroke, left to right, line after line; fresh cuts are pale, then darken (1 = all written and dark) */ write?: number;
  /** how many lines, 1..6 (whole number) */ lines?: number;
  /** 0..1: 0 = the stylus lies on the table in front of the leaf, 1 = it lies with its point at the end of the last line */ stylus?: number;
  /** 0..1 lift of the two ends (about 3 cm at 1) */ curl?: number;
  /** a small red mark after the last line */ seal?: boolean;
  /** the short cord through the string hole (default true) */ cord?: boolean;
  seed?: number;
};
/** One long palm leaf being written, with its iron stylus. Origin = centre of the leaf, on the table. Reads from the +Z side. */
export const PalmLeafDeed: React.FC<PalmLeafDeedProps> = ({ write = 1, lines = 5, stylus = 0, curl = 0.25, seal = false, cord = true, seed = 1, ...rest }) => {
  const N = Math.max(1, Math.min(6, Math.round(lines))), d = deedText(N, seed);
  const geo = useGeo(() => leafStrip(curl, seed), [curl, seed]);
  const map = useCanvas(LPX, LPY, (g) => {
    g.drawImage(leafSkin(seed), 0, 0); g.lineCap = g.lineJoin = 'round';
    const fade = d.total * 0.1, head = clamp01(write) * (d.total + fade);
    for (const q of d.pens) {
      if (q.s >= head) break;
      const age = clamp01((head - q.s - q.l) / fade), dark = ss(0.12, 0.95, age), upto = head - q.s;
      if (dark > 0.05) { g.strokeStyle = `rgba(52,30,12,${0.13 * dark})`; g.lineWidth = q.w * 4.6; trace(g, q, upto); } // lamp-black left on the skin
      g.strokeStyle = `rgba(255,243,205,${mix(0.85, 0.34, dark)})`; g.lineWidth = q.w * 1.15; trace(g, q, upto, 1.6, 2);
      g.strokeStyle = `rgb(${Math.round(mix(250, 34, dark))},${Math.round(mix(232, 18, dark))},${Math.round(mix(184, 9, dark))})`; g.lineWidth = q.w * (dark < 0.3 ? 0.95 : 1.05); trace(g, q, upto);
    }
    if (seal) {
      const x = (d.end[0] + LEAF.l / 2) * PPM + 120, y = (d.end[1] + LEAF.w / 2) * PPM - 14, r = rng(5);
      g.fillStyle = 'rgba(168,26,16,0.9)'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.2832, R = 50 * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 8)); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R * 0.96); } g.fill();
      g.strokeStyle = 'rgba(226,186,120,0.75)'; g.lineWidth = 3.4; g.beginPath(); g.arc(x, y, 37, 0, 7); g.stroke(); g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * 0.7854, R = i % 2 ? 11 : 27; g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } g.stroke();
      for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(214,170,104,${r() * 0.5})`; const a = r() * 6.28, R = Math.sqrt(r()) * 52; g.fillRect(x + Math.cos(a) * R, y + Math.sin(a) * R, 1 + r() * 3, 1 + r() * 2); }
    }
  }, [write, N, seal, seed]);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map, roughness: 0.62, bumpMap: map, bumpScale: 0.6, vertexColors: true, envMapIntensity: 0.8 }), [map]);
  useEffect(() => () => m.dispose(), [m]);
  const s = clamp01(stylus), e = ss(0, 1, s), hop = Math.sin(Math.PI * e) * 0.045, a: V3 = [-0.09, 0.0045, 0.058], b: V3 = [d.end[0] + 0.004, 0.0036, d.end[1] + 0.001];
  return (
    <group {...rest}>
      <mesh geometry={once('leafshade', () => new THREE.PlaneGeometry(0.5, 0.09).rotateX(-Math.PI / 2))} material={plain('leafshade', () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap('leafshade', 512, 96, (g, W, H) => { const d = g.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = Math.min(i, W - 1 - i) / W * 0.5, z = Math.min(j, H - 1 - j) / H * 0.09, k = (j * W + i) * 4; d.data[k] = 8; d.data[k + 1] = 4; d.data[k + 2] = 2; d.data[k + 3] = 190 * ss(0.006, 0.05, x) * ss(0.004, 0.026, z); } g.putImageData(d, 0, 0); }, false) }))} position={[0, 0.0004, 0.004]} />
      <Me g={geo} m={m} />
      <group position={[mix(a[0], b[0], e), mix(a[1], b[1], e) + hop, mix(a[2], b[2], e)]} rotation={[0, mix(-0.07, -0.62, e), mix(0, 0.012, e) + 0.25 * Math.sin(Math.PI * e)]}><Me g={stylusGeo()} m={pm('iron', { rough: 0.72 })} /></group>
      {cord && <Me g={once('deedcord', () => cordGeo([[HOLE_X + 0.002, 0.0002, 0.001], [HOLE_X, 0.0052, -0.001], [HOLE_X - 0.006, 0.0058, -0.014], [HOLE_X - 0.012, 0.0034, -0.027], [HOLE_X - 0.028, 0.0011, -0.043], [HOLE_X - 0.062, 0.0011, -0.05], [HOLE_X - 0.078, 0.0011, -0.068], [HOLE_X - 0.055, 0.0011, -0.083], [HOLE_X - 0.02, 0.0011, -0.076], [HOLE_X + 0.012, 0.0011, -0.09]], 0.0011, 110))} m={cordMat()} />}
    </group>
  );
};

/** Palm-leaf manuscript between two boards. open 0 = tied, 1 = the cord lies loose and the top board leans beside it. Origin = bottom centre, 47 cm long, 3 cm high. */
export const PalmBundle: React.FC<GroupProps & { open?: number; /** 0..1: the top leaf slides toward +Z and settles on the leaning board (needs open = 1) */ slip?: number; /** number of leaves, 6..24 */ leaves?: number; seed?: number }> = ({ open = 0, slip = 0, leaves = 15, seed = 1, ...rest }) => {
  const n = Math.max(3, Math.min(24, Math.round(leaves))), bh = 0.0085, bw = 0.058, pitch = 0.00125, top = bh + n * pitch + 0.0012, H = top + bh;
  const loose = ss(0, 0.5, open), slide = ss(0.35, 1, open), stack = useMemo(() => { const r = rng(seed * 37); return Array.from({ length: n }, (_, i): Inst => ({ p: [(r() - 0.5) * 0.006, bh + i * pitch, (r() - 0.5) * 0.0026], r: [0, (r() - 0.5) * 0.012, 0], c: [0.8 + r() * 0.25, 0.78 + r() * 0.25, 0.74 + r() * 0.25] })); }, [n, seed]);
  const skinMat = plain(`leafold|${seed}`, () => { const c = still(`leafold|${seed}`, 2048, 228, (g) => { g.drawImage(leafSkin(seed + 40, 2048, 228), 0, 0); const d = deedText(5, seed + 3); g.scale(2048 / LPX, 2048 / LPX); g.lineCap = g.lineJoin = 'round'; for (const q of d.pens) { g.strokeStyle = 'rgba(255,243,205,0.3)'; g.lineWidth = q.w; trace(g, q, 1e9, 1.6, 2); g.strokeStyle = 'rgba(34,18,9,0.92)'; trace(g, q, 1e9); } }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.65, vertexColors: true }); });
  const tie = (x: number, i: number): G => {
    const z = bw / 2 + 0.0016, y1 = H + 0.0014, y0 = 0.0012, side = (s: number): V3[] => {
      const T: V3[] = [[x, y0, 0], [x, y0, s * z * 0.8], [x, y0 + 0.004, s * z], [x, H * 0.55, s * (z + 0.0004)], [x, y1 - 0.003, s * z], [x, y1, s * z * 0.72], [x + s * 0.003, y1 + 0.0006, s * 0.006], [x + s * 0.006, y1 + 0.004, s * -0.004], [x + s * 0.014, y1 + 0.002, s * -0.014], [x + s * 0.024, y1 - 0.0002, s * -0.02]];
      const q = i * 1.3, L: V3[] = [[x, y0, 0], [x, y0, s * z * 0.8], [x + 0.002, y0, s * (z + 0.004)], [x + 0.006, y0, s * (z + 0.014)], [x + 0.018 + 0.006 * Math.sin(q), y0, s * (z + 0.024)], [x + 0.034, y0, s * (z + 0.026 + 0.01 * Math.sin(q))], [x + 0.046, y0, s * (z + 0.042)], [x + 0.036, y0, s * (z + 0.058)], [x + 0.014, y0, s * (z + 0.056)], [x - 0.004 - 0.02 * i, y0, s * (z + 0.07)]];
      return T.map((p, k): V3 => { const f = ss(0, 1, clamp01(loose * 1.8 - 0.8 * (1 - k / 9))), b = Math.sin(Math.PI * f); return [mix(p[0], L[k][0], f), Math.max(y0, mix(p[1], L[k][1], f)) + b * 0.012 * (k / 9), mix(p[2], L[k][2], f) + s * b * 0.03]; });
    };
    return cordGeo([...side(-1).reverse(), ...side(1).slice(1)], 0.0013, 90);
  };
  const c0 = useGeo(() => tie(-0.115, 0), [loose, H]), c1 = useGeo(() => tie(0.115, 1), [loose, H]);
  const board = (s: number) => build(`palmboard|${s}`, () => [{ g: bx(0.468, bh, bw, 'teak', 0.0026, { k: 3, seed: s, wear: 0.6 }), p: [0, bh / 2, 0] }, ...(s === 9 ? [-0.115, 0.115].map((x): Part => ({ g: ring(0.0042, 0.0012, 'teak', { seg: 20, rs: 6 }), p: [x, bh, 0], r: [Math.PI / 2, 0, 0], c: 0.4 })) : [])]);
  const lean = 0.42; // radians when it rests against the bundle
  return (
    <group {...rest}>
      <Me g={board(4)} m={pm('teak', { tint: '#a08368' })} />
      <Many g={once(`leafflat|${seed}`, () => leafStrip(0.03, seed, 40, 0.25))} m={skinMat} items={slip > 0 ? stack.map((q, i) => { if (i < n - 1) return q; const f = ss(0, 1, slip), tip = ss(0.35, 0.95, slip); return { ...q, p: [q.p[0] + 0.03 * f, mix(q.p[1], 0.0212, tip) + 0.007 * Math.sin(Math.PI * f), mix(q.p[2], 0.063, f)], r: [0.42 * tip, 0.07 * f, 0] }; }) : stack} />
      <group position={[mix(0, 0.022, slide), mix(top, 0.0118, ss(0.35, 1, slide)) + 0.03 * Math.sin(Math.PI * ss(0, 0.9, slide)), mix(0, 0.056, ss(0.1, 0.9, slide))]} rotation={[lean * ss(0.45, 1, slide), 0.06 * slide, 0]}><Me g={board(9)} m={pm('teak', { tint: '#a08368' })} /></group>
      <Me g={c0} m={cordMat()} /><Me g={c1} m={cordMat()} />
    </group>
  );
};

// ── 2. coins ─────────────────────────────────────────────────────────────────────────────────────────────────────────
export type CoinKind = 'tanka' | 'varaha' | 'roman' | 'modern' | 'blank';
/** Radius and thickness of each kind, metres. */
export const COINS: Record<CoinKind, { r: number; h: number }> = { tanka: { r: 0.015, h: 0.0032 }, varaha: { r: 0.006, h: 0.0027 }, roman: { r: 0.0095, h: 0.0015 }, modern: { r: 0.0125, h: 0.0019 }, blank: { r: 0.015, h: 0.0032 } };
type Face = CoinKind | 'steel';
const dots = (g: Ctx, c: number, R: number, n: number, r: number) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; g.beginPath(); g.arc(c + Math.cos(a) * R, c + Math.sin(a) * R, r, 0, 7); g.fill(); } };
const petals = (g: Ctx, c: number, r0: number, r1: number, w: number, n: number, fill = true) => { for (let i = 0; i < n; i++) { g.save(); g.translate(c, c); g.rotate((i / n) * 6.2832); g.beginPath(); g.moveTo(r0, 0); g.quadraticCurveTo((r0 + r1) / 2, w, r1, 0); g.quadraticCurveTo((r0 + r1) / 2, -w, r0, 0); if (fill) g.fill(); else g.stroke(); g.restore(); } };
/** plain geometric devices only: rings of dots, petals, bosses, bars */
const FACE: Record<Face, (g: Ctx, N: number) => void> = {
  blank: (g, N) => { const c = N / 2, r = rng(77); g.fillStyle = '#8a8a8a'; g.beginPath(); g.arc(c, c, N * 0.44, 0, 7); g.fill(); for (let i = 0; i < 46; i++) { const a = r() * 6.2832, d = Math.sqrt(r()) * N * 0.38, q = N * (0.05 + r() * 0.07), x = c + Math.cos(a) * d, y = c + Math.sin(a) * d, h = g.createRadialGradient(x, y, 0, x, y, q); h.addColorStop(0, r() < 0.5 ? 'rgba(150,150,150,0.5)' : 'rgba(112,112,112,0.5)'); h.addColorStop(1, 'rgba(138,138,138,0)'); g.fillStyle = h; g.fillRect(x - q, y - q, q * 2, q * 2); } },
  tanka: (g, N) => { const c = N / 2; g.fillStyle = '#6c6c6c'; g.beginPath(); g.arc(c, c, N * 0.43, 0, 7); g.fill(); g.fillStyle = g.strokeStyle = '#e8e8e8'; dots(g, c, N * 0.385, 38, N * 0.0135); g.lineWidth = N * 0.011; g.beginPath(); g.arc(c, c, N * 0.34, 0, 7); g.stroke(); petals(g, c, N * 0.13, N * 0.3, N * 0.075, 8); g.fillStyle = '#6c6c6c'; petals(g, c, N * 0.165, N * 0.262, N * 0.032, 8); g.fillStyle = '#e8e8e8'; dots(g, c, N * 0.295, 0, 1); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * 0.7854; g.beginPath(); g.arc(c + Math.cos(a) * N * 0.268, c + Math.sin(a) * N * 0.268, N * 0.016, 0, 7); g.fill(); } g.beginPath(); g.arc(c, c, N * 0.07, 0, 7); g.fill(); g.beginPath(); g.arc(c, c, N * 0.105, 0, 7); g.stroke(); },
  varaha: (g, N) => { const c = N / 2; g.fillStyle = '#707070'; g.beginPath(); g.arc(c, c, N * 0.4, 0, 7); g.fill(); g.fillStyle = g.strokeStyle = '#f0f0f0'; dots(g, c, N * 0.33, 14, N * 0.026); g.lineWidth = N * 0.035; for (const s of [-1, 0, 1]) { g.beginPath(); g.moveTo(c - N * 0.17, c + s * N * 0.1); g.quadraticCurveTo(c, c + s * N * 0.1 - N * 0.03, c + N * 0.17, c + s * N * 0.1); g.stroke(); } dots(g, c, N * 0.215, 4, N * 0.022); },
  roman: (g, N) => { const c = N / 2; g.fillStyle = '#747474'; g.beginPath(); g.arc(c, c, N * 0.45, 0, 7); g.fill(); g.fillStyle = '#d8d8d8'; dots(g, c, N * 0.42, 60, N * 0.008); const h = g.createRadialGradient(c - N * 0.03, c - N * 0.05, N * 0.02, c, c, N * 0.27); h.addColorStop(0, '#ffffff'); h.addColorStop(0.75, '#d0d0d0'); h.addColorStop(1, '#a0a0a0'); g.fillStyle = h; g.beginPath(); g.ellipse(c, c, N * 0.17, N * 0.245, 0, 0, 7); g.fill(); g.strokeStyle = '#d0d0d0'; g.lineWidth = N * 0.013; for (let i = 0; i < 34; i++) { const a = (i / 34) * 6.2832 + 0.05; if (Math.abs(Math.cos(a)) < 0.28) continue; const R = N * 0.345; g.beginPath(); g.moveTo(c + Math.cos(a) * (R - N * 0.024), c + Math.sin(a) * (R - N * 0.024)); g.lineTo(c + Math.cos(a + (i % 3) * 0.02) * (R + N * 0.024), c + Math.sin(a + (i % 3) * 0.02) * (R + N * 0.024)); g.stroke(); } },
  modern: (g, N) => { const c = N / 2; g.strokeStyle = g.fillStyle = '#ececec'; g.lineWidth = N * 0.022; g.beginPath(); g.arc(c, c, N * 0.37, 0, 7); g.stroke(); for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.2832; g.lineWidth = N * 0.007; g.beginPath(); g.moveTo(c + Math.cos(a) * N * 0.385, c + Math.sin(a) * N * 0.385); g.lineTo(c + Math.cos(a) * N * 0.425, c + Math.sin(a) * N * 0.425); g.stroke(); } petals(g, c, N * 0.05, N * 0.3, N * 0.05, 6); g.beginPath(); g.arc(c, c, N * 0.06, 0, 7); g.fill(); },
  steel: (g, N) => { const c = N / 2; g.strokeStyle = g.fillStyle = '#ececec'; g.lineWidth = N * 0.014; g.beginPath(); g.arc(c, c, N * 0.4, 0, 7); g.stroke(); g.lineWidth = N * 0.05; g.beginPath(); for (let i = 0; i <= 4; i++) { const a = i * 1.5708; g.lineTo(c + Math.cos(a) * N * 0.24, c + Math.sin(a) * N * 0.24); } g.stroke(); g.beginPath(); g.arc(c, c, N * 0.07, 0, 7); g.fill(); g.lineWidth = N * 0.016; for (let i = 0; i < 4; i++) for (const k of [-1, 0, 1]) { const a = i * 1.5708 + 0.7854 + k * 0.13; g.beginPath(); g.moveTo(c + Math.cos(a) * N * 0.25, c + Math.sin(a) * N * 0.25); g.lineTo(c + Math.cos(a) * N * 0.34, c + Math.sin(a) * N * 0.34); g.stroke(); } },
};
const coinMat = (f: Face): THREE.Material => {
  const gold = f !== 'steel' && f !== 'modern';
  return relief(`coin|${f}`, { N: 512, wrap: false, draw: FACE[f], blur: 2, k: f === 'steel' || f === 'modern' ? 0.9 : 1.5, metal: 1, rough: gold ? 0.36 : 0.33, env: gold ? 1.5 : 1.35, mottle: gold ? 0.16 : 0.1,
    low: gold ? [128, 72, 18] : f === 'steel' ? [96, 94, 90] : [112, 78, 30], mid: gold ? [226, 158, 58] : f === 'steel' ? [186, 184, 178] : [200, 152, 74], high: gold ? [255, 208, 112] : f === 'steel' ? [226, 224, 218] : [236, 196, 116] });
};
/** The coin material that also shines by itself (glow 0..1, in steps of 0.05). It is lit from the upper front left inside the shader, so that tilted
 *  coins still differ from each other and the relief stays readable. glow 0 gives the normal material itself, untouched. */
const coinMatGlow = (f: Face, glow = 0): THREE.Material => {
  const q = Math.round(clamp01(glow) * 20) / 20, base = coinMat(f) as THREE.MeshStandardMaterial; if (q <= 0) return base;
  return plain(`coinglow|${f}|${q}`, () => {
    const m = base.clone(); m.emissive = new THREE.Color(f === 'steel' ? '#e9e4da' : '#ffe2a2'); m.emissiveMap = base.map; m.emissiveIntensity = 0.9 * q; m.envMapIntensity = base.envMapIntensity * (1 + 0.6 * q);
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 gL = normalize((viewMatrix * vec4(-0.45, 0.8, 0.5, 0.0)).xyz), gV = normalize(vViewPosition); float gD = max(dot(normal, gL), 0.0), gS = pow(max(dot(reflect(-gV, normal), gL), 0.0), 14.0);
        totalEmissiveRadiance *= 0.16 + 0.95 * gD * gD + 1.7 * gS; }`); };
    m.customProgramCacheKey = () => 'coinglow'; return m;
  });
};
const coinGeo = (f: Face, fine: boolean) => once(`coin|${f}|${fine}`, () => {
  const { r, h } = COINS[f === 'steel' ? 'modern' : f], old = f !== 'steel' && f !== 'modern', seg = fine ? 72 : 22, cup = f === 'tanka' ? 0.0007 : 0;
  const prof: [number, number][] = fine
    ? [[0, -h * 0.34 - cup], [r * 0.5, -h * 0.34 - cup * 0.7], [r * 0.86, -h * 0.36], [r * 0.9, -h * 0.48], [r * 0.96, -h * 0.5], [r * 0.99, -h * 0.4], [r, -h * 0.2], [r, h * 0.2], [r * 0.99, h * 0.4], [r * 0.96, h * 0.5], [r * 0.9, h * 0.48], [r * 0.86, h * 0.36], [r * 0.5, h * 0.34 - cup * 0.7], [0, h * 0.34 - cup]]
    : [[0, -h * 0.38], [r * 0.9, -h * 0.4], [r * 0.96, -h * 0.5], [r, -h * 0.28], [r, h * 0.28], [r * 0.96, h * 0.5], [r * 0.9, h * 0.4], [0, h * 0.38]];
  const g0 = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(Math.max(a, 1e-6), b)), seg);
  const g = warp(g0, (v) => { if (!old) return; const a = Math.atan2(v.z, v.x), e = f === 'varaha' ? 2.2 : 1, k = 1 + e * (0.014 * Math.sin(a * 2 + 1) + 0.01 * Math.sin(a * 5) + 0.007 * Math.sin(a * 9 + 2)); v.x *= k; v.z *= k; }, 38);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * r) * 0.985, 0.5 + p.getZ(i) / (2 * r) * 0.985);
  if (!old && fine) return bake([{ g }, ...Array.from({ length: 90 }, (_, i): Part => { const a = (i / 90) * 6.2832; return { g: new THREE.BoxGeometry(0.00022, h * 0.62, 0.0005), p: [Math.cos(a) * r, 0, Math.sin(a) * r], r: [0, -a, 0], c: 1.1 }; })]);
  return shade(g, () => 1);
});
export type GoldCoinProps = GroupProps & {
  /** 'tanka' 3 cm thick gold, 'varaha' 1.2 cm thick gold, 'roman' 1.9 cm thin gold, 'modern' 2.5 cm, 'blank' an unstruck gold disc, 3 cm */ kind?: CoinKind;
  /** modern only: 'brass' (default) or 'steel' */ metal?: 'brass' | 'steel';
  /** turn about its own upright axis, degrees */ spin?: number;
  /** degrees: 0 = lying flat, 90 = standing on its edge with the face toward +Z */ tilt?: number;
  /** 0..1 (0): the coins also shine by themselves, so that gold stays bright and warm in weak light (dark hall 0.5 to 0.8, daylit counting hall 0.6 to 0.9). Not a light: it does not light what is around */ glow?: number;
};
/** One coin. It rests on the origin at every tilt (the lowest point of its rim touches y = 0). */
export const GoldCoin: React.FC<GoldCoinProps> = ({ kind = 'tanka', metal = 'brass', spin = 0, tilt = 0, glow = 0, ...rest }) => {
  const f: Face = kind === 'modern' && metal === 'steel' ? 'steel' : kind, { r, h } = COINS[kind], a = tilt * DEG;
  return <group {...rest}><group position={[0, Math.abs(Math.sin(a)) * r + Math.abs(Math.cos(a)) * h * 0.5, 0]} rotation={[0, spin * DEG, 0]}><Me g={coinGeo(f, true)} m={coinMatGlow(f, glow)} rotation={[a, 0, 0]} /></group></group>;
};
const heaps = new Map<string, Copy[]>();
/** coins dropped one by one on a height map; each comes to rest on what lies below it, so any first part of the list is a proper heap */
const heap = (kind: CoinKind, max: number, spread: number, seed: number): Copy[] => {
  const key = `${kind}|${max}|${spread}|${seed}`, hit = heaps.get(key); if (hit) return hit;
  const { r: R, h: T } = COINS[kind], r = rng(seed * 71 + 9), C = R / 3, N = Math.min(420, Math.ceil((spread * 4.4 + R * 8) / C)), map = new Float32Array(N * N), out: Copy[] = [];
  const at = (x: number, z: number) => map[Math.min(N - 1, Math.max(0, Math.floor(z / C + N / 2))) * N + Math.min(N - 1, Math.max(0, Math.floor(x / C + N / 2)))];
  for (let i = 0; i < max; i++) {
    const grow = 0.62 + 0.38 * Math.sqrt(i / Math.max(60, max)); let x = 0, z = 0, best = 1e9;
    for (let k = 0; k < 5; k++) { const a = r() * 6.2832, d = spread * grow * Math.sqrt(-Math.log(1 - r() * 0.97)) * 0.62, xx = Math.cos(a) * d, zz = Math.sin(a) * d, h = at(xx, zz) + d * 0.42; if (h < best) { best = h; x = xx; z = zz; } }
    const q = R * 0.72, h0 = at(x, z), a = at(x + q, z), b = at(x - q, z), c = at(x, z + q), d = at(x, z - q), lim = (v: number) => Math.max(-0.7, Math.min(0.7, v)), j = h0 > T * 0.8 ? 0.26 : 0;
    const rz = lim(Math.atan2(a - b, 2 * q)) + (r() - 0.5) * j, rx = lim(-Math.atan2(c - d, 2 * q)) + (r() - 0.5) * j;
    const y = Math.max(h0 * 0.6 + 0.1 * (a + b + c + d), h0 * 0.8) + T / 2 + 0.0002;
    out.push({ p: [x, y + Math.sin(Math.max(Math.abs(rx), Math.abs(rz))) * R * 0.14, z], r: [rx, r() * 6.2832, rz], s: 0.94 + r() * 0.1 });
    const n = Math.ceil(R / C);
    for (let e = -n; e <= n; e++) for (let k = -n; k <= n; k++) { const dx = e * C, dz = k * C; if (dx * dx + dz * dz > R * R * 0.85) continue; const ix = Math.floor(x / C + N / 2) + e, iz = Math.floor(z / C + N / 2) + k; if (ix < 0 || iz < 0 || ix >= N || iz >= N) continue; const id = iz * N + ix; map[id] = Math.max(map[id], mix(map[id], y + T * 0.5 + dx * Math.tan(rz) - dz * Math.tan(rx), 0.8)); }
  }
  heaps.set(key, out); return out;
};
/** draws a list of coins; modern ones are split into brass and steel (every third is steel) */
const CoinSet: React.FC<{ kind: CoinKind; items: Copy[]; max: number; glow?: number }> = ({ kind, items, max, glow = 0 }) => {
  const fine = max <= 40;
  if (kind !== 'modern') return <Many g={coinGeo(kind, fine)} m={coinMatGlow(kind, glow)} items={items} max={max} />;
  return <><Many g={coinGeo('modern', fine)} m={coinMatGlow('modern', glow)} items={items.filter((_, i) => i % 5 < 2)} max={max} /><Many g={coinGeo('steel', fine)} m={coinMatGlow('steel', glow)} items={items.filter((_, i) => i % 5 >= 2)} max={max} /></>;
};
export type CoinPileProps = GroupProps & {
  /** coins shown now; may be animated from 0 up to max */ count?: number;
  /** size of the full heap; keep it constant during a shot (default: count rounded up when count is fixed) */ max?: number;
  kind?: CoinKind;
  /** radius of the heap in metres (default follows count and kind) */ spread?: number;
  /** 0..1 (0): the coins also shine by themselves, so that gold stays bright and warm in weak light (dark hall 0.5 to 0.8, daylit counting hall 0.6 to 0.9). Not a light: it does not light what is around */ glow?: number;
  seed?: number;
};
/** A natural heap of coins on its origin. */
export const CoinPile: React.FC<CoinPileProps> = ({ count = 200, max, kind = 'tanka', spread, glow = 0, seed = 1, ...rest }) => {
  const M = Math.max(1, Math.round(max ?? Math.ceil(count))), all = heap(kind, M, spread ?? COINS[kind].r * 0.62 * Math.sqrt(M), seed), n = Math.min(M, Math.max(0, count)), k = Math.floor(n), items = all.slice(0, k);
  if (n > k && all[k]) items.push({ ...all[k], p: [all[k].p[0], all[k].p[1] + (1 - (n - k)) * 0.02, all[k].p[2]] });
  return <group {...rest}><CoinSet kind={kind} items={items} max={M} glow={glow} /></group>;
};
/** A stack of n coins (a fraction lets the last one come down). lean = degrees the whole stack leans toward +X. Origin = bottom centre. */
export const CoinStack: React.FC<GroupProps & { n?: number; max?: number; lean?: number; kind?: CoinKind; seed?: number }> = ({ n = 12, max, lean = 0, kind = 'tanka', seed = 1, ...rest }) => {
  const { r: R, h: T } = COINS[kind], r = rng(seed * 29 + 1), N = Math.ceil(n - 1e-6), M = Math.max(N, Math.round(max ?? N)), items: Copy[] = [];
  for (let i = 0; i < N; i++) { const f = i === N - 1 ? clamp01(n - i) : 1, y = (i + 0.5) * T * 0.99; items.push({ p: [(r() - 0.5) * R * 0.14 + Math.tan(lean * DEG) * y, y + (1 - easeOut(f)) * 0.03, (r() - 0.5) * R * 0.14], r: [(r() - 0.5) * 0.02, r() * 6.2832, (r() - 0.5) * 0.02], s: 1 }); }
  const fine = M <= 40, G = (f: Face) => coinGeo(f, fine);
  return <group {...rest}>{kind === 'modern' ? <CoinSet kind="modern" items={items} max={M} /> : <Many g={G(kind)} m={coinMat(kind)} items={items} max={M} />}</group>;
};
export type CoinPourProps = GroupProps & {
  /** 0..1: nothing yet .. every coin at rest */ u: number;
  /** number of coins; keep constant */ count?: number;
  /** point the coins come from, and centre of the heap on the surface (metres, in the prop's own space) */ from?: V3; to?: V3;
  kind?: CoinKind; spread?: number;
  /** part of u that one coin needs to fall (default 0.14; for a real-looking fall choose 0.45 s / length of the pour in seconds) */ fall?: number;
  /** 0..1 (0): the coins also shine by themselves, so that gold stays bright and warm in weak light (dark hall 0.5 to 0.8, daylit counting hall 0.6 to 0.9). Not a light: it does not light what is around */ glow?: number;
  seed?: number;
};
/** Coins falling in an arc from `from`, bouncing and coming to rest as a growing heap at `to`. A pure function of u. */
export const CoinPour: React.FC<CoinPourProps> = ({ u, count = 220, from = [0.1, 0.4, 0], to = [0, 0, 0], kind = 'tanka', spread, fall = 0.14, glow = 0, seed = 1, ...rest }) => {
  const M = Math.max(1, Math.round(count)), all = heap(kind, M, spread ?? COINS[kind].r * 0.62 * Math.sqrt(M), seed), R = COINS[kind].r, items: Copy[] = [], span = 1 - fall * 1.75;
  for (let i = 0; i < M; i++) {
    const r = rng(seed * 1009 + i * 13), t0 = span * ((i + r() * 0.9) / M), s = (u - t0) / fall, e = all[i];
    if (s < 0) continue;
    const E: V3 = [to[0] + e.p[0], to[1] + e.p[1], to[2] + e.p[2]], rot = e.r!;
    if (s >= 1.75) { items.push({ p: E, r: rot, s: e.s }); continue; }
    const S: V3 = [from[0] + (r() - 0.5) * R * 1.8, from[1] + (r() - 0.5) * R, from[2] + (r() - 0.5) * R * 1.8], sk = (r() - 0.5) * 2, hit: V3 = [mix(E[0], to[0], 0.3) + sk * R * 0.9, E[1] + R * 0.12, mix(E[2], to[2], 0.3) + (r() - 0.5) * 1.8 * R];
    const spin: V3 = [(r() - 0.5) * 16, (r() - 0.5) * 8, (r() - 0.5) * 16], drop = S[1] - hit[1]; let p: V3, k: number;
    if (s < 1) { const q = s, y = S[1] + drop * 0.16 * q - drop * 1.16 * q * q; p = [mix(S[0], hit[0], q), y, mix(S[2], hit[2], q)]; k = 0.16 + 0.84 * (1 - q); }
    else if (s < 1.45) { const q = (s - 1) / 0.45; p = [mix(hit[0], E[0], q * 0.8), mix(hit[1], E[1], q) + (0.05 * drop * (0.5 + r()) + R * 0.3) * 4 * q * (1 - q), mix(hit[2], E[2], q * 0.8)]; k = 0.16 * (1 - q) + 0.02 * (1 - q); }
    else { const q = (s - 1.45) / 0.3; p = [mix(mix(hit[0], E[0], 0.8), E[0], easeOut(q)), E[1] + R * 0.16 * 4 * q * (1 - q), mix(mix(hit[2], E[2], 0.8), E[2], easeOut(q))]; k = 0; }
    const wob2 = s > 1 ? 0.3 * Math.max(0, 1.75 - s) * Math.sin(s * 40 + i) : 0;
    items.push({ p, r: [rot[0] + spin[0] * k + wob2, rot[1] + spin[1] * k, rot[2] + spin[2] * k + wob2 * 0.6], s: e.s });
  }
  return <group {...rest}><CoinSet kind={kind} items={items} max={M} glow={glow} /></group>;
};

// ── 3. the old hundi and its gongs ───────────────────────────────────────────────────────────────────────────────────
/** Beaten brass: shallow hammer marks, dark in the hollows. One repeat = about 24 marks. */
const beaten = (key: string, mid: V3, k = 0.5, rough = 0.42): THREE.Material => relief(`beaten|${key}`, {
  N: 512, wrap: true, metal: 1, rough, env: 1.35, k, mottle: 0.34, low: tone(mid, 0.55), mid, high: tone(mid, 1.22),
  h: (x, y) => { const T = 12; let d1 = 9, d2 = 9; const a = x * T, b = y * T, i = Math.floor(a), j = Math.floor(b); for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) { const ci = ((i + q) % T + T) % T, cj = ((j + w) % T + T) % T, dx = i + q + 0.15 + 0.7 * hash(ci, cj, 1) - a, dy = j + w + 0.15 + 0.7 * hash(ci, cj, 2) - b, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return 0.36 + 0.3 * Math.min(1, d1 * d1 * 1.3) + 0.12 * (vnoise(x, y, 5, 4) - 0.5) + 0.05 * (vnoise(x, y, 60, 6) - 0.5); },
});
const BRASS: V3 = [190, 138, 62], BRONZE: V3 = [150, 98, 52];
/** Sizes of the old hundi, metres: radius of the rim, height of the rim, height of the bag's hoop, radius of the hoop, height of the bag's open foot. */
export const HUNDI = { rim: 0.4, height: 0.66, hoop: 1.42, hoopR: 0.25, foot: 0.5 };
const vesselGeo = () => once('hundi', () => {
  const pr: [number, number][] = [[0, 0.03], [0.2, 0.03], [0.225, 0.018], [0.24, 0], [0.262, 0], [0.268, 0.012], [0.258, 0.03], [0.244, 0.042], [0.252, 0.056], [0.3, 0.084], [0.362, 0.138], [0.408, 0.21], [0.428, 0.29], [0.424, 0.37], [0.398, 0.44], [0.366, 0.488], [0.346, 0.518], [0.342, 0.536], [0.35, 0.542], [0.352, 0.552], [0.343, 0.56], [0.35, 0.585], [0.374, 0.624], [0.396, 0.644], [0.408, 0.648], [0.415, 0.658], [0.408, 0.668], [0.394, 0.668], [0.38, 0.655], [0.352, 0.618], [0.332, 0.57], [0.33, 0.53], [0.352, 0.49], [0.388, 0.43], [0.41, 0.36], [0.414, 0.29], [0.394, 0.21], [0.35, 0.145], [0.29, 0.095], [0.2, 0.06], [0, 0.052]];
  const g = new THREE.LatheGeometry(pr.map(([a, b]) => new THREE.Vector2(Math.max(a, 1e-6), b)), 112), uv = g.attributes.uv as THREE.BufferAttribute, p0 = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 8);
  const v = new THREE.Vector3(); // dents, a little out of round
  for (let i = 0; i < p0.count; i++) { v.fromBufferAttribute(p0, i); const a = Math.atan2(v.z, v.x), R = Math.hypot(v.x, v.z), k = 1 + 0.006 * Math.sin(a * 2 + 0.6) + 0.004 * wob(v.x * 14, v.y * 12, v.z * 14, 3) * ss(0.06, 0.2, v.y) - 0.016 * Math.exp(-(((a - 1.1) / 0.13) ** 2 + ((v.y - 0.24) / 0.05) ** 2)) - 0.012 * Math.exp(-(((a - 2.3) / 0.1) ** 2 + ((v.y - 0.36) / 0.04) ** 2)); p0.setXYZ(i, Math.cos(a) * R * k, v.y, Math.sin(a) * R * k); }
  g.computeVertexNormals(); { const n = g.attributes.normal as THREE.BufferAttribute, L = pr.length; for (let j = 0; j < L; j++) { const e = 112 * L + j; v.set(n.getX(j) + n.getX(e), n.getY(j) + n.getY(e), n.getZ(j) + n.getZ(e)).normalize(); n.setXYZ(j, v.x, v.y, v.z); n.setXYZ(e, v.x, v.y, v.z); } }
  return shade(flat(g), (p, n) => { const R = Math.hypot(p.x, p.z), inn = n.x * p.x + n.z * p.z < 0 && R < 0.39 && p.y > 0.05; return inn ? mix(0.22, 0.75, ss(0.35, 0.66, p.y)) : mix(0.62, 1, ss(0, 0.16, p.y)) * (Math.abs(p.y - 0.55) < 0.025 ? 0.86 : 1) * (p.y > 0.63 ? 1.16 : 1); });
});
const vesselTrim = () => build('hunditrim', () => {
  const out: Part[] = [], o = { k: 1.5 };
  for (const [y, R, n, r] of [[0.523, 0.3465, 0, 0.0055], [0.462, 0.3855, 0, 0.003], [0.452, 0.3925, 0, 0.003]] as V4[]) { void n; out.push({ g: ring(R, r, 'brass', { seg: 96, rs: 8, ...o }), p: [0, y, 0], r: [Math.PI / 2, 0, 0], c: 1.1 }); }
  for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.2832; out.push({ g: dome(0.0068, 'brass', { seg: 8 }), p: [Math.sin(a) * 0.404, 0.422, Math.cos(a) * 0.404], r: [0, a, 0], c: 1.05 }); }
  for (const s of [0, Math.PI]) { // two swinging ring handles on cast lugs
    const S = Math.sin(s + 0.9), C = Math.cos(s + 0.9), a = s + 0.9;
    out.push({ g: lt([[0, 0], [0.036, 0], [0.038, 0.004], [0.03, 0.01], [0.012, 0.014], [0, 0.0145]], 'brass', { seg: 28, ...o }), p: [S * 0.4, 0.4, C * 0.4], r: [Math.PI / 2, a, 0].map((q, i) => (i === 0 ? q : q)) as V3, c: 0.9 });
    out.push({ g: ring(0.014, 0.005, 'brass', { seg: 20, rs: 8, ...o }), p: [S * 0.422, 0.4, C * 0.422], r: [0, a + Math.PI / 2, 0], c: 1.1 }, { g: ring(0.052, 0.0062, 'brass', { seg: 40, rs: 10, ...o }), p: [S * 0.434, 0.345, C * 0.434], r: [0.09 * C, a, -0.09 * S], c: 1.15 });
  }
  return out;
});
type V4 = [number, number, number, number];
/** the cloth bag: hung from a hoop at y = 0, down to y = -len. bulge = height (0..-len) of something passing inside, or null */
const bagSkin = (len: number, bulge: number | null, lag: number, inner: boolean): G => grid(120, 46, (u, v0) => {
  const v = 1 - v0, a = u * 6.2832, y = -v * len, R0 = curve([0.25, 0.236, 0.216, 0.2, 0.188, 0.178, 0.172, 0.17, 0.176], v), f = ss(0.02, 0.35, v);
  const folds = 0.05 * (Math.pow(Math.abs(Math.sin(a * 5.5 + 0.7 * Math.sin(v * 3 + 1) + Math.sin(a * 2) * 0.8)), 0.8) - 0.55) + 0.022 * Math.sin(a * 17 + v * 2.4) + 0.012 * Math.sin(a * 31 + 2);
  let R = R0 * (1 + folds * (0.25 + 0.95 * f) * (1 + 0.5 * ss(0.8, 1, v))) + 0.004 * wob(a * 2, v * 9, 1, 2);
  if (bulge !== null) R += 0.034 * Math.exp(-(((y - bulge) / 0.1) ** 2)) * (0.8 + 0.2 * Math.sin(a * 2 + 1));
  if (inner) R -= 0.004;
  return [Math.cos(a) * R, y + (v > 0.97 ? 0.006 * Math.sin(a * 7) : 0), Math.sin(a) * R + lag * v * v * 0.1];
}, { closed: true, uv: [22, 22 * len / 1.35], ao: (u, v0, p) => {
  const v = 1 - v0, a = u * 6.2832, crease = Math.pow(Math.abs(Math.sin(a * 5.5 + 0.7 * Math.sin(v * 3 + 1) + Math.sin(a * 2) * 0.8)), 0.8), s = mix(0.62, 1, crease) * (inner ? 0.42 : 1), dirt = mix(1, 0.8, ss(0.6, 1, v)); void p;
  const band = (v > 0.035 && v < 0.062) || (v > 0.072 && v < 0.08) || (v > 0.945 && v < 0.96); return band ? [s * 0.62, s * 0.2, s * 0.13] : [s * dirt, s * dirt * 0.985, s * dirt * 0.95];
} });
export type OldHundiProps = GroupProps & {
  /** height of the hook above the floor, metres (default 2.7): set it to the underside of the hall's beam */ hook?: number;
  /** the bag swings about the hook: degrees now (-3..3), for example 1.2 * Math.sin(t * 1.6) */ sway?: number;
  /** 0..1: a small yellow cloth bundle falls from above through the bag into the vessel (0 and 1 = not to be seen) */ drop?: number;
  /** 0..1: a glint travels along the rim */ glint?: number;
};
/** The hundi as a book of 1881 describes it: a brass vessel, and in it a cloth bag, open below, hung from the roof. Origin = floor under the vessel. */
export const OldHundi: React.FC<OldHundiProps> = ({ hook = 2.7, sway = 0, drop = 0, glint = 0, ...rest }) => {
  const { hoop, hoopR, foot } = HUNDI, len = hoop - foot, up = hook - hoop, falling = drop > 0 && drop < 1;
  // the bundle: free fall from 0.75 m above the hoop, slowed by the cloth, then gone in the dark of the vessel
  const yB = falling ? (drop < 0.35 ? mix(hoop + 0.75, hoop + 0.02, (drop / 0.35) ** 2) : mix(hoop + 0.02, 0.16, Math.pow((drop - 0.35) / 0.65, 1.15))) : 0, bulge = falling && yB < hoop + 0.15 ? yB - hoop : null, hit = Math.exp(-(((drop - 0.4) / 0.1) ** 2)) * (falling ? 1 : 0);
  const outer = useGeo(() => bagSkin(len, bulge, sway * 0.3, false), [len, bulge, sway]), inner = useGeo(() => bagSkin(len, bulge, sway * 0.3, true), [len, bulge, sway]);
  const cl = cloth('#d9c7a0', 'coarse');
  const ga = -0.9 + glint * 1.8;
  return (
    <group {...rest}>
      <Me g={vesselGeo()} m={beaten('brass', BRASS)} /><Me g={vesselTrim()} m={pm('brass', { rough: 0.8 })} />
      <group position={[0, hook, 0]} rotation={[0, 0, sway * DEG + hit * 0.004 * Math.sin(drop * 90)]}>
        <Me g={build('hundihook', () => [{ g: cy(0.05, 0.05, 0.012, 'iron', { b: 0.003 }), p: [0, -0.006, 0] }, { g: tb([[0, 0, 0], [0, -0.05, 0], [0.012, -0.066, 0], [0.034, -0.09, 0], [0.03, -0.122, 0], [0, -0.134, 0], [-0.026, -0.116, 0]], 0.0085, 'iron', { seg: 40, rs: 10 }), c: 1.3 }])} m={pm('iron')} />
        <Me g={build(`hundicords|${up}`, () => [
          ...[0, 1, 2, 3].map((i): Part => { const a = 0.7854 + i * 1.5708, x = Math.cos(a) * hoopR, z = Math.sin(a) * hoopR; return { g: cordGeo([[0, -0.13, 0], [x * 0.03, -0.17, z * 0.03], [x * 0.46, -mix(0.17, up, 0.46), z * 0.46], [x, -up + 0.012, z], [x * 1.02, -up - 0.01, z * 1.02]], 0.0058, 70) }; }),
          { g: ring(0.013, 0.0062, 'paper', { seg: 18, rs: 8 }), p: [0, -0.168, 0], r: [Math.PI / 2, 0, 0], c: 0.9 }, { g: ring(0.0125, 0.0062, 'paper', { seg: 18, rs: 8 }), p: [0, -0.179, 0], r: [Math.PI / 2, 0, 0.3], c: 0.8 },
        ])} m={paint('#9a7c50', 0.95)} />
        <group position={[0, -up, 0]}>
          <Me g={outer} m={cl} /><Me g={inner} m={cl} noCast />
          <Me g={once('hundihoop', () => grid(110, 12, (u, v) => { const a = u * 6.2832, b = -v * 6.2832, r = 0.0135 * (1 + 0.12 * Math.sin(a * 23) + 0.08 * Math.sin(a * 9 + 1)); return [Math.cos(a) * (0.249 + Math.cos(b) * r), Math.sin(b) * r, Math.sin(a) * (0.249 + Math.cos(b) * r)]; }, { closed: true, uv: [26, 1.5], ao: (u) => { const a = u * 6.2832, near = Math.min(...[0, 1, 2, 3].map((i) => Math.abs(((a - 0.7854 - i * 1.5708 + 9.4248) % 6.2832) - Math.PI))); return near < 0.05 ? [0.5, 0.36, 0.2] : 0.82 + 0.16 * Math.sin(a * 23); } }))} m={cl} />
        </group>
      </group>
      {falling && yB > 0.2 && <group position={[0.03 * (1 - drop), yB, 0.02]} rotation={[drop * 5, 1 + drop * 2, drop * 3]}><Mudupu /></group>}
      {glint > 0 && glint < 1 && <><Glow pos={[Math.sin(ga) * 0.408, 0.672, Math.cos(ga) * 0.408]} size={0.2} color="#ffd890" opacity={0.55 * Math.sin(Math.PI * glint)} /><Glow pos={[Math.sin(ga) * 0.41, 0.672, Math.cos(ga) * 0.41]} size={0.05} color="#fff4d8" opacity={0.95 * Math.sin(Math.PI * glint)} /></>}
    </group>
  );
};
/** A small offering tied in turmeric-yellow cloth (mudupu), 8 cm across. Origin = its middle. */
export const Mudupu: React.FC<GroupProps> = (p) => <group {...p}><group position={[0, -0.045, 0]}><Me g={once('mudupu', () => sackGeo(1, 11, 0.36, 0.2))} m={cloth('#dd9d1c', 'plain')} /><Me g={once('mudtie', () => bake([0, 1].map((i): Part => ({ g: ring(0.0085, 0.0014, 'paper', { seg: 20, rs: 6 }), p: [0, 0.0602 + i * 0.0022, 0], r: [Math.PI / 2, 0, 0] }))))} m={paint('#9a1c12', 0.9)} /></group></group>;

const gongGeo = () => once('gong', () => {
  const g = new THREE.LatheGeometry(([[0, 0.0], [0.036, 0.0], [0.043, -0.004], [0.047, -0.013], [0.056, -0.017], [0.12, -0.0155], [0.17, -0.0135], [0.196, -0.0135], [0.207, -0.018], [0.211, -0.03], [0.209, -0.046], [0.205, -0.046], [0.204, -0.03], [0.198, -0.021], [0.12, -0.0195], [0.05, -0.021], [0.04, -0.008], [0, -0.005]] as [number, number][]).map(([a, b]) => new THREE.Vector2(Math.max(a, 1e-6), b)).reverse(), 80), uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 0.2, p.getZ(i) / 0.2);
  return shade(toCreasedNormals(flat(g), 0.6), (q) => { const R = Math.hypot(q.x, q.z), rings = Math.exp(-(((R - 0.085) / 0.0022) ** 2)) + Math.exp(-(((R - 0.15) / 0.0022) ** 2)) + Math.exp(-(((R - 0.157) / 0.0018) ** 2)); return (q.y < -0.0178 && R < 0.2 ? 0.45 : 1) * (R < 0.05 ? 1.35 : 0.92) * (1 - 0.5 * Math.min(1, rings)); }).rotateX(Math.PI / 2);
});
/** where the gong hangs: height of its centre and of its cords */
const GY = 0.72, GTOP = 1.075;
export type GongProps = GroupProps & {
  /** 0..1: the striker draws back (to 0.18), hits (0.26), and the gong swings and shivers, dying away to 1. Give it 4 to 6 seconds */ swing?: number;
  /** soft light on the gong at the blow, 0..1 (default 1) */ flash?: number;
};
/** A bronze gong 42 cm across in a wooden stand with a padded striker hung on the stand. Origin = floor, middle. The gong faces +Z. 1.18 m high, 0.72 wide. */
export const Gong: React.FC<GongProps> = ({ swing = 0, flash = 1, ...rest }) => {
  const s = clamp01(swing), after = Math.max(0, s - 0.26), dec = Math.exp(-after * 4.6) * (1 - ss(0.8, 0.97, s));
  const g = after > 0 ? -0.17 * dec * Math.sin(after * 26) : 0, shiver = after > 0 ? 0.012 * Math.exp(-after * 9) * Math.sin(after * 420) : 0;
  const rest0 = 0.32, st = s < 0.18 ? mix(rest0, 0.86, ss(0, 0.18, s)) : s < 0.26 ? mix(0.86, 0.005, ((s - 0.18) / 0.08) ** 2) : rest0 - (rest0 - 0.005) * Math.exp(-after * 9) * Math.cos(after * 24);
  const wood = pm('teak', { tint: '#8a6a52' });
  return (
    <group {...rest}>
      <Me g={build('gongstand', () => {
        const o = { k: 1.4, wear: 0.5 }, out: Part[] = [];
        for (const x of [-1, 1]) {
          out.push({ g: lt([[0, 0], [0.021, 0], [0.023, 0.01], [0.023, 0.09], [0.028, 0.1], [0.03, 0.112], [0.024, 0.126], [0.019, 0.16], [0.0185, 0.5], [0.021, 0.62], [0.028, 0.636], [0.03, 0.65], [0.023, 0.664], [0.019, 0.7], [0.0185, 0.9], [0.024, 0.93], [0.024, 1.03], [0, 1.03]], 'teak', { seg: 26, k: 1.6 }), p: [x * 0.3, 0.05, 0] });
          out.push({ g: bx(0.07, 0.05, 0.4, 'teak', 0.011, { ...o, seed: x + 3, grain: 'z' }), p: [x * 0.3, 0.025, 0] }, { g: ball(0.022, 'teak', { seg: 18, k: 2 }), p: [x * 0.3, 1.16, 0] }, { g: lt([[0, 0], [0.02, 0], [0.014, 0.012], [0.01, 0.02], [0, 0.022]], 'teak', { seg: 20 }), p: [x * 0.3, 1.13, 0] });
        }
        out.push({ g: bx(0.74, 0.056, 0.046, 'teak', 0.012, { ...o, seed: 7 }), p: [0, 1.1, 0] }, { g: bx(0.58, 0.036, 0.03, 'teak', 0.008, { ...o, seed: 8 }), p: [0, 0.2, 0] });
        return out;
      })} m={wood} />
      <group position={[0, GTOP, 0]} rotation={[g, shiver * 0.6, 0]}>
        <Me g={once('gongcords', () => bake([-1, 1].map((x): Part => ({ g: cordGeo([[x * 0.082, 0.052, 0.022], [x * 0.082, 0.03, 0.03], [x * 0.083, 0, 0.012], [x * 0.0845, GY - GTOP + 0.186, 0.004], [x * 0.0845, GY - GTOP + 0.182, -0.03], [x * 0.083, 0, -0.012], [x * 0.082, 0.03, -0.03], [x * 0.082, 0.052, -0.022], [x * 0.082, 0.0575, 0], [x * 0.082, 0.052, 0.022]], 0.0052, 90) }))))} m={paint('#7c1f16', 0.92)} />
        <Me g={gongGeo()} m={beaten('bronze', BRONZE, 0.42, 0.4)} position={[0, GY - GTOP, 0.012]} rotation={[shiver * 1.5, shiver, 0]} />
      </group>
      {/* the striker hangs on a peg at the top rail and swings in to the boss */}
      <group position={[0, 1.085, 0.036]} rotation={[-(st + 0.012), 0, 0]}>
        <Me g={build('striker', () => [{ g: ring(0.013, 0.0042, 'paper', { seg: 18, rs: 8 }), p: [0, -0.01, 0], r: [0, Math.PI / 2, 0], c: [0.5, 0.16, 0.12] }])} m={paint('#d8c3a0', 0.95)} />
        <Me g={build('strikerw', () => [{ g: lt([[0, -0.35], [0.0095, -0.35], [0.0085, -0.2], [0.0095, -0.06], [0.013, -0.045], [0.0085, -0.03], [0.009, -0.018], [0, -0.016]], 'teak', { seg: 18, k: 3 }) }])} m={wood} />
        <Me g={once('strikerpad', () => shade(warp(new THREE.SphereGeometry(0.043, 36, 24), (v) => { const a = Math.atan2(v.z, v.x), k = 1 + 0.03 * Math.sin(a * 12 + v.y * 60); v.x *= k * 0.92; v.z *= k * 0.92; v.y *= 1.12; }, 80), (p) => 0.75 + 0.25 * Math.sin(Math.atan2(p.z, p.x) * 12 + p.y * 60)))} m={cloth('#a8452c', 'coarse')} position={[0, -0.364, 0.012]} />
        <Me g={once('strikertie', () => bake([0, 1, 2].map((i): Part => ({ g: ring(0.0125, 0.0024, 'paper', { seg: 18, rs: 6 }), p: [0, -0.318 + i * 0.0044, 0], r: [Math.PI / 2, 0, 0] }))))} m={paint('#d8c3a0', 0.95)} />
      </group>
      {after > 0 && after < 0.2 && flash > 0 && <Glow pos={[0, GY, 0.06]} size={0.5} color="#ffc070" opacity={0.35 * flash * Math.exp(-after * 22)} />}
    </group>
  );
};

// ── 4. the money bag ─────────────────────────────────────────────────────────────────────────────────────────────────
/** Sack or bag, gathered at the neck by tie 0..1. s = size (1 = 25 cm wide, about 24 high when tied), lumps = how much its contents show */
const sackGeo = (tie: number, seed: number, s = 1, lumps = 1, nu = 132, nv = 64): G => {
  const Ro = [0, 0.07, 0.108, 0.122, 0.125, 0.12, 0.113, 0.106, 0.103, 0.106, 0.112, 0.118], Yo = [0, 0, 0.012, 0.04, 0.075, 0.108, 0.138, 0.164, 0.188, 0.211, 0.23, 0.247];
  const Rt = [0, 0.07, 0.11, 0.128, 0.13, 0.115, 0.082, 0.044, 0.0195, 0.0235, 0.046, 0.066], Yt = [0, 0, 0.01, 0.036, 0.07, 0.106, 0.134, 0.152, 0.17, 0.186, 0.212, 0.226];
  const r = rng(seed * 57 + 3), p1 = r() * 6, p2 = r() * 6, sx = 0.97 + r() * 0.1, sz = 0.88 + r() * 0.1;
  return grid(nu, nv, (u, v) => {
    const a = u * 6.2832, R = mix(curve(Ro, v), curve(Rt, v), tie), y = mix(curve(Yo, v), curve(Yt, v), tie), up = ss(0.42, 0.74, v), belly = Math.sin(Math.PI * clamp01(v / 0.7));
    const f = Math.pow(Math.abs(Math.sin(a * 7.5 + p1 + 0.7 * Math.sin(a * 3 + v * 5) + Math.sin(a) * 1.3)), 0.75) - 0.6;
    const pinch = Math.exp(-(((v - 0.727) / 0.05) ** 2)) * tie;
    let k = 1 + f * (0.03 + (0.05 + 0.4 * tie) * up * up) * (1 - 0.6 * pinch) + 0.05 * belly * Math.sin(a * 2 + p2) + (1 - tie) * up * 0.05 * Math.sin(a * 4 + p2);
    const c = Math.cos(a) * R, d = Math.sin(a) * R;
    const L = lumps * belly * (1 - up); k += L * (0.05 * wob(c * 30, y * 34, d * 30, seed) + 0.03 * Math.max(0, wob(c * 95, y * 95, d * 95, seed + 5)));
    const sag = -0.004 * Math.max(0, Math.sin(a * 3 + p2)) * up * (1 - tie);
    return [c * k * mix(sx, 1, up) * s, Math.max(0, y + sag + (v > 0.95 ? 0.006 * Math.sin(a * 5 + p1) : 0)) * s, d * k * mix(sz, 1, up) * s];
  }, { closed: true, uv: [Math.max(1, Math.round(14 * s)), 10 * s], ao: (u, v) => {
    const a = u * 6.2832, f = Math.pow(Math.abs(Math.sin(a * 7.5 + p1 + 0.7 * Math.sin(a * 3 + v * 5) + Math.sin(a) * 1.3)), 0.75), up = ss(0.42, 0.74, v), k = mix(1, mix(0.45, 1.05, f), up * (0.35 + 0.65 * tie)) * mix(0.55, 1, ss(0, 0.22, v)) * (0.9 + 0.12 * wob(Math.cos(a) * 1.6, v * 4.5, Math.sin(a) * 1.6, seed)); // broad stains, never repeating
    return [k, k * mix(0.97, 1, v), k * mix(0.92, 1, v)];
  } });
};
const LAC: Relief = { N: 320, wrap: false, blur: 1, k: 0.55, low: [58, 6, 6], mid: [116, 14, 11], high: [164, 40, 28], rough: 0.36, env: 1.3, mottle: 0.16 };
/** two plain devices: 1 = an eight-pointed star in a ring of dots, 2 = a lozenge in a square with four bars */
const lacFace = (d: 1 | 2) => relief(`lac|${d}`, { ...LAC, draw: (g, N) => {
  const c = N / 2; g.fillStyle = '#a8a8a8'; g.fillRect(0, 0, N, N); g.fillStyle = '#4c4c4c'; g.beginPath(); if (d === 1) g.arc(c, c, N * 0.36, 0, 7); else g.rect(c - N * 0.27, c - N * 0.27, N * 0.54, N * 0.54); g.fill();
  g.strokeStyle = g.fillStyle = '#e6e6e6';
  if (d === 1) { dots(g, c, N * 0.31, 20, N * 0.014); g.lineWidth = N * 0.016; g.beginPath(); g.arc(c, c, N * 0.26, 0, 7); g.stroke(); g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * 0.3927 - 1.5708, R = i % 2 ? N * 0.1 : N * 0.215; g.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R); } g.closePath(); g.fill(); g.fillStyle = '#4c4c4c'; g.beginPath(); g.arc(c, c, N * 0.045, 0, 7); g.fill(); }
  else { g.lineWidth = N * 0.018; g.strokeRect(c - N * 0.235, c - N * 0.235, N * 0.47, N * 0.47); g.beginPath(); for (let i = 0; i <= 4; i++) g.lineTo(c + Math.cos(i * 1.5708) * N * 0.17, c + Math.sin(i * 1.5708) * N * 0.17); g.fill(); g.fillStyle = '#4c4c4c'; g.beginPath(); for (let i = 0; i <= 4; i++) g.lineTo(c + Math.cos(i * 1.5708) * N * 0.09, c + Math.sin(i * 1.5708) * N * 0.09); g.fill(); g.fillStyle = '#e6e6e6'; dots(g, c, N * 0.262, 4, N * 0.022); }
} });
const pressedLac = (d: 1 | 2) => once(`lacpress|${d}`, () => {
  const sd = d * 3.3; // unit radius 1, thickness about 0.3, lies in XZ with its face up
  const prof: [number, number][] = [[0, 0.17], [0.4, 0.17], [0.7, 0.17], [0.74, 0.19], [0.79, 0.3], [0.88, 0.32], [0.97, 0.24], [1.03, 0.1], [1.0, 0]];
  const g = warp(new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(Math.max(a, 1e-6), b)).reverse(), 64), (v) => { const a = Math.atan2(v.z, v.x), R = Math.hypot(v.x, v.z), w = R > 0.76 ? 1 + 0.1 * Math.sin(a * 3 + sd) + 0.06 * Math.sin(a * 5 + sd * 2) + 0.03 * Math.sin(a * 11) : 1; v.x *= w; v.z *= w; if (R > 0.76) v.y *= 1 + 0.22 * Math.sin(a * 4 + sd); }, 60);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 2.05, 0.5 + p.getZ(i) / 2.05);
  return shade(g, () => 1);
});
/** One lac seal being pressed: p 0..0.3 the soft drop grows, 0.3..0.5 the stamp comes down, 0.6..1 it lifts away and leaves its mark. Lies in XZ facing +Y; r = radius in metres. */
export const LacPress: React.FC<GroupProps & { p?: number; r?: number; device?: 1 | 2; stamp?: boolean }> = ({ p = 1, r = 0.024, device = 1, stamp = true, ...rest }) => {
  if (p <= 0) return null;
  const grow = ss(0, 0.3, p), done = p >= 0.49, y = p < 0.5 ? mix(0.09, 0, ss(0.28, 0.5, p)) : p < 0.62 ? 0 : 0.34 * Math.pow((p - 0.62) / 0.38, 1.8);
  return (
    <group {...rest}><group scale={r}>
      {done ? <Me g={pressedLac(device)} m={lacFace(device)} /> : <Me g={once(`lacdrop|${device}`, () => shade(warp(new THREE.SphereGeometry(0.8, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), (v) => { const a = Math.atan2(v.z, v.x); const w = 1 + 0.07 * Math.sin(a * 3 + device * 3.3); v.x *= w; v.z *= w; v.y *= 0.6; }, 80), () => 1))} m={plain('softlac', () => new THREE.MeshStandardMaterial({ color: '#6e0f0a', roughness: 0.16, envMapIntensity: 1.6, vertexColors: true }))} scale={[mix(0.2, 1, grow), mix(0.3, 1, grow), mix(0.2, 1, grow)]} />}
      {stamp && p > 0.2 && p < 0.985 && <group position={[0, 0.17 + y / r, 0]}><Me g={build(`stamp|${device}`, () => [{ g: lt([[0, 0], [0.68, 0], [0.7, 0.06], [0.7, 0.3], [0.62, 0.36], [0.34, 0.5], [0.26, 0.9], [0.3, 1.5], [0.42, 2.1], [0.46, 2.5], [0.36, 2.85], [0, 2.95]], 'brass', { seg: 36, k: 0.05 }) }])} m={pm('brass', { rough: 0.7 })} /></group>}
    </group></group>
  );
};
export type MoneyBagProps = GroupProps & {
  /** 0..1: the open mouth (coins showing) is gathered (to 0.55), bound round with cord (to 0.85) and knotted (1) */ tie?: number;
  /** 0..1 each: a drop of red lac is put on the knot (seal1) and on the joined cord ends below it (seal2), stamped, and the stamp lifts away */ seal1?: number; seal2?: number;
  /** show the brass stamps while pressing (default true) */ stamps?: boolean;
  /** size: 1 = 26 cm wide, 23 cm high */ size?: number; seed?: number;
};
/** A coarse cloth bag of coin. Origin = bottom centre; knot and seals face +Z. */
export const MoneyBag: React.FC<MoneyBagProps> = ({ tie = 1, seal1 = 0, seal2 = 0, stamps = true, size = 1, seed = 1, ...rest }) => {
  const g = ss(0, 0.55, tie), wrap = clamp01((tie - 0.5) / 0.35), ends = ss(0.82, 1, tie), sk = useGeo(() => sackGeo(g, seed), [g, seed]), cl = cloth('#b99a68', 'coarse');
  const cord = useGeo(() => { const T = 4.6, n = 60, pts: V3[] = []; for (let i = 0; i <= n; i++) { const q = (i / n) * Math.max(0.02, wrap), a = 1.35 - q * T * 6.2832; pts.push([Math.cos(a) * 0.0262, 0.1635 + q * 0.015 + 0.0012 * Math.sin(a), Math.sin(a) * 0.0262]); } return cordGeo(pts, 0.0024, 170); }, [wrap]);
  const tail = useGeo(() => { // from the knot down over the shoulder of the bag, the two ends laid together
    const e = Math.max(0.03, ends), full = (s: number): V3[] => [[0.003 * s, 0.171, 0.028], [0.008 * s, 0.163, 0.0315], [0.011 * s, 0.153, 0.039], [0.0115 * s, 0.144, 0.066], [0.008 * s, 0.135, 0.0905], [0.004 * s, 0.119, 0.1125], [0.004 * s, 0.098, 0.1262], [0.012 * s, 0.072, 0.1335], [0.02 * s + 0.004, 0.05, 0.133]];
    const cut = (P: V3[]) => { const c = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); return Array.from({ length: 12 }, (_, i): V3 => { const v = c.getPointAt((i / 11) * e); return [v.x, v.y, v.z]; }); };
    return bake([{ g: cordGeo(cut(full(1)), 0.0023, 50) }, { g: cordGeo(cut(full(-1)), 0.0023, 50) }]);
  }, [ends]);
  const jute = paint('#7a5a34', 0.95);
  return (
    <group {...rest}><group scale={size}>
      <Me g={sk} m={cl} />
      {g < 0.75 && <CoinPile count={150} max={150} kind="varaha" spread={0.05} position={[0, mix(0.128, 0.09, g), 0]} scale={[1.5 * (1 - 0.5 * g), 1.3 * (1 - 0.5 * g), 1.5 * (1 - 0.5 * g)]} />}
      {wrap > 0 && <Me g={cord} m={jute} />}
      {ends > 0 && <><Me g={tail} m={jute} /><Me g={once('bagknot', () => bake([{ g: cordGeo([[-0.012, 0.004, 0.001], [-0.004, 0.009, 0.006], [0.008, 0.004, 0.008], [0.01, -0.006, 0.004], [-0.002, -0.008, 0.008], [-0.01, 0.001, 0.009], [0.002, 0.007, 0.011], [0.012, -0.002, 0.004]], 0.0026, 90) }]))} m={jute} position={[0, 0.1695, 0.0265]} scale={mix(0.5, 1, ends) * (1 - 0.3 * ss(0, 0.25, seal1))} /></>}
      <LacPress p={seal1} r={0.021} device={1} stamp={stamps} position={[0, 0.168, 0.0365]} rotation={[1.05, 0, 0]} />
      {seal1 > 0 && <Me g={once('lacback', () => shade(new THREE.SphereGeometry(1, 28, 18), () => 0.8))} m={plain('softlac2', () => new THREE.MeshStandardMaterial({ color: '#6e0f0a', roughness: 0.3, vertexColors: true }))} position={[0, 0.1675, 0.0335]} rotation={[1.05, 0, 0]} scale={[0.0165 * ss(0, 0.3, seal1), 0.0052 * ss(0, 0.3, seal1), 0.0165 * ss(0, 0.3, seal1)]} />}
      <LacPress p={seal2} r={0.0165} device={2} stamp={stamps} position={[0.001, 0.106, 0.1225]} rotation={[1.17, 0.18, 0]} />
    </group></group>
  );
};

// ── 5. the bunch of keys ─────────────────────────────────────────────────────────────────────────────────────────────
/** One old key hanging down from the origin (the inside top of its bow); bow in the YZ plane; total 13 cm. */
const oldKey = (style: number) => build(`oldkey|${style}`, () => {
  const o = { k: 2.5 }, R = style === 1 ? 0.0155 : 0.0175, cyB = -R + 0.0034, sh = -2 * R + 0.002, parts: Part[] = [], m: MatName = 'iron', side: V3 = [0, Math.PI / 2, 0];
  if (style === 2) for (const [y, z] of [[-0.0065, 0], [-0.021, 0.0095], [-0.021, -0.0095]]) parts.push({ g: ring(0.0098, 0.003, m, { seg: 28, rs: 10, ...o }), p: [0, y, z], r: side });
  else if (style === 3) { parts.push({ g: ring(R, 0.0033, m, { seg: 40, rs: 10, ...o }), p: [0, cyB, 0], r: side, s: [1.18, 1, 1] }); parts.push({ g: ring(R * 0.34, 0.0018, m, { seg: 20, rs: 8, ...o }), p: [0, cyB - R * 0.6, 0], r: side }); }
  else parts.push({ g: ring(R, 0.0036, m, { seg: 40, rs: 10, ...o }), p: [0, cyB, 0], r: side, s: [style === 1 ? 1.35 : 1, 1, 1] });
  for (const [y, r, h] of [[sh, 0.0075, 0.005], [sh - 0.006, 0.0058, 0.0035], [-0.1, 0.0056, 0.003]] as V3[]) parts.push({ g: cy(r, r, h, m, { ...o, b: 0.0012, seg: 20 }), p: [0, y, 0], c: 1.25 });
  parts.push({ g: lt([[0, -0.13], [0.0022, -0.13], [0.0022, -0.127], [0.0038, -0.13], [0.0043, -0.1285], [0.0043, sh - 0.004], [0, sh - 0.003]], m, { seg: 18, ...o }), c: 1.05 });
  const w = [0.026, 0.021, 0.024, 0.028][style], tooth = ([[[0.003, -0.126], [w, -0.126], [w, -0.12], [w - 0.008, -0.12], [w - 0.008, -0.1165], [w, -0.1165], [w, -0.106], [0.003, -0.106]], [[0.003, -0.127], [w, -0.127], [w, -0.108], [w - 0.006, -0.108], [w - 0.006, -0.1135], [w - 0.011, -0.1135], [w - 0.011, -0.108], [0.003, -0.108]], [[0.003, -0.127], [w - 0.008, -0.127], [w - 0.008, -0.123], [w, -0.123], [w, -0.118], [w - 0.006, -0.118], [w - 0.006, -0.112], [w, -0.112], [w, -0.107], [0.003, -0.107]], [[0.003, -0.126], [w, -0.126], [w, -0.106], [w - 0.005, -0.106], [w - 0.005, -0.121], [w - 0.01, -0.121], [w - 0.01, -0.106], [0.003, -0.106]]] as [number, number][][])[style];
  parts.push({ g: ex(poly(tooth), 0.0042, 0.0007, m, { k: 2.5, wear: 0.9 }), r: [0, -Math.PI / 2, 0], c: 1.15 });
  return parts;
});
const marigold = (big = 1) => once(`marigold|${big}`, () => {
  const r = rng(77), out: Part[] = [], petal = grid(3, 3, (u, v) => { const w = 0.0062 * Math.sin(Math.PI * (0.22 + 0.7 * v)); return [(u - 0.5) * 2 * w * (1 + 0.1 * Math.sin(v * 9)), 0.0035 * Math.sin(v * 2.6) + 0.0014 * Math.cos(u * 6.28) * v, v * 0.0135]; }, { ao: (_, v) => 0.5 + 0.55 * v });
  for (let k = 0; k < 5; k++) { const n = 15 - k * 2; for (let i = 0; i < n; i++) out.push({ g: petal, p: [0, 0.0035 + k * 0.0026, 0], r: [-(0.12 + k * 0.29 + r() * 0.16), 0, 0], s: 1 - k * 0.1, c: 0.88 + r() * 0.24 }); let j = out.length - n; for (let i = 0; i < n; i++, j++) { const a = (i / n) * 6.2832 + k * 0.4 + r() * 0.2, e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...out[j].r!)))); out[j].r = [e.x, e.y, e.z]; } }
  return bake(out);
});
/** A loose marigold head, about 3 cm across. color 'orange' | 'yellow' | 'red'. Origin = bottom centre. */
export const Marigold: React.FC<GroupProps & { color?: 'orange' | 'yellow' | 'red' }> = ({ color = 'orange', ...rest }) => <group {...rest}><Me g={marigold()} m={paint({ orange: '#d65a06', yellow: '#dd9608', red: '#a51a18' }[color], 0.75, 0, THREE.DoubleSide)} /></group>;
/** Broad round brass tray with a raised rim. r = radius in metres (0.27). Origin = bottom centre; lay things at y = 0.008. */
export const BrassTray: React.FC<GroupProps & { r?: number }> = ({ r = 0.27, ...rest }) => (
  <group {...rest}><Me g={once(`thali|${r}`, () => { const g = new THREE.LatheGeometry(([[0, 0], [r * 0.9, 0], [r * 0.95, 0.004], [r * 0.985, 0.026], [r * 1.005, 0.03], [r * 1.012, 0.034], [r, 0.037], [r * 0.985, 0.034], [r * 0.972, 0.029], [r * 0.935, 0.0085], [r * 0.9, 0.006], [r * 0.7, 0.0062], [0, 0.0055]] as [number, number][]).map(([a, b]) => new THREE.Vector2(Math.max(a, 1e-6), b)), 120), p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.2, p.getZ(i) / 0.2 + p.getY(i) * 5); return shade(toCreasedNormals(flat(g), 0.5), (q) => { const R = Math.hypot(q.x, q.z) / r; return (1 - 0.4 * Math.exp(-(((R - 0.8) / 0.006) ** 2)) - 0.4 * Math.exp(-(((R - 0.77) / 0.004) ** 2))) * (R > 0.97 ? 1.2 : 1); }); })} m={beaten('tray', [202, 150, 70], 0.16, 0.36)} /></group>
);
/** Folded silk with a gold-thread border, w x d metres, about 2.4 cm thick. Origin = bottom centre. */
export const FoldedSilk: React.FC<GroupProps & { w?: number; d?: number; h?: number; color?: string; seed?: number }> = ({ w = 0.34, d = 0.3, h = 0.022, color = '#6e1019', seed = 1, ...rest }) => {
  const zari = plain('zari', () => relief('zari0', { N: 256, metal: 0.85, rough: 0.42, env: 1.5, k: 0.5, low: [120, 74, 20], mid: [214, 158, 62], high: [250, 206, 116], h: (x, y) => 0.5 + 0.25 * Math.sin(x * 32 * 6.2832) * Math.sin(y * 32 * 6.2832) + 0.2 * Math.sign(Math.sin((x + Math.abs((y * 4) % 1 - 0.5) * 0.25) * 8 * 6.2832)) }));
  const fold = (i: number, n: number, border: boolean) => once(`silk|${w}|${d}|${h}|${seed}|${i}|${border}`, () => {
    const hh = h / n, r = rng(seed * 19 + i), a = r() * 6, W = w * (1 - i * 0.012) / 2, D = d * (1 - i * 0.02) / 2;
    const g = grid(70, 36, (u, v) => { // superellipse roll: the left edge is the rounded fold
      const x = (u * 2 - 1), t = v * 2 - 1, ex2 = 1 - Math.pow(Math.abs(x), 14), ez = 1 - Math.pow(Math.abs(t), 12), e = Math.pow(Math.max(0, Math.min(ex2, ez)), 0.5);
      const y = i * hh + hh * (0.35 + 0.65 * e) + 0.0012 * e * wob(x * 5, i, t * 5, seed + i) + 0.0008 * Math.sin(x * 9 + a + t * 2) * e;
      return [x * W + 0.002 * Math.sin(t * 5 + a), y, t * D + 0.002 * Math.sin(x * 6 + a)];
    }, { uv: [w / 0.04, d / 0.04], ao: (u, v) => mix(0.62, 1.03, ss(0, 0.03, Math.min(u, 1 - u, v, 1 - v))) });
    const strip = (rx: number, side: 'x' | 'z') => bx(side === 'x' ? 0.002 : W * 2 - 0.006, hh * 0.92, side === 'x' ? D * 2 - 0.006 : 0.002, 'velvetRed', 0.0008); void strip;
    if (!border) return bake([{ g }, { g: grid(70, 4, (u, v) => [(u * 2 - 1) * W, i * hh + v * hh * 0.4, D - 0.0004 + 0.0014 * Math.sin(v * 3.14)], { uv: [w / 0.04, 0.3], ao: () => 0.55 }), s: [1, 1, 1] }, { g: grid(4, 40, (u, v) => [W - 0.0004 + 0.0014 * Math.sin(u * 3.14), i * hh + (1 - u) * hh * 0.4, (v * 2 - 1) * D], { uv: [0.3, d / 0.04], ao: () => 0.55 }) }]);
    return grid(60, 6, (u, v) => { const x = u * 2 - 1, z0 = D * 0.72 + v * 0.03, e = 1 - Math.pow(Math.abs(x), 14); return [x * W * 0.996 + 0.002 * Math.sin((z0 / D) * 5 + a), i * hh + hh * (0.35 + 0.65 * Math.sqrt(Math.max(0, Math.min(e, 1 - Math.pow(z0 / D, 12))))) + 0.0012 * wob(x * 5, i, (z0 / D) * 5, seed + i) + 0.0008 * Math.sin(x * 9 + a + (z0 / D) * 2) + 0.0009, z0 + 0.002 * Math.sin(x * 6 + a)]; }, { uv: [w / 0.03, 1] });
  });
  return <group {...rest}>{[0, 1, 2].map((i) => <Me key={i} g={fold(i, 3, false)} m={cloth(color, 'silk')} />)}<Me g={fold(2, 3, true)} m={zari} noCast /></group>;
};
export type KeyBunchProps = GroupProps & {
  /** 0..1: the bunch is raised by its red cord until the ring hangs 36 cm up and the keys hang from it */ lift?: number;
  /** swing of the hanging bunch, degrees now (use ringDown); the keys follow a little later */ sway?: number;
  /** 12..15 */ keys?: number;
  /** tray, silk and flowers (default true) */ tray?: boolean; seed?: number;
};
/** A 20 cm iron ring with old keys, on folded silk on a brass tray. Origin = bottom centre of the tray (54 cm across). */
export const KeyBunch: React.FC<KeyBunchProps> = ({ lift = 0, sway = 0, keys = 14, tray = true, seed = 1, ...rest }) => {
  const L = clamp01(lift), rise = ss(0.0, 1, L), stand = ss(0, 0.42, L), hang = ss(0.1, 0.62, L), R = 0.1, RR = 0.0046, base = tray ? 0.031 : 0.003, n = Math.max(3, Math.min(15, Math.round(keys)));
  const poses = useMemo(() => {
    const r = rng(seed * 43 + 5), sizes = [1.3, 0.92, 1.12, 0.8, 1.2, 0.95, 0.74, 1.05, 0.86, 1.25, 0.78, 1, 0.9, 1.1, 0.72];
    return Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n; return { s: sizes[i % 15], style: (i * 3 + (i > 7 ? 1 : 0)) % 4, brass: i === 3 || i === 9, th0: -Math.PI / 2 + (u - 0.5) * 5.1, th1: -Math.PI / 2 + (u - 0.5) * 0.92, dev: (r() - 0.5) * 0.9 + (i % 5 === 2 ? Math.PI * 0.9 : 0), roll: (i % 2 ? 1 : -1) * (1.08 + r() * 0.12), fan: (u - 0.5) * 0.5 + (r() - 0.5) * 0.08, ph: r(), back: (r() - 0.5) * 0.12 }; });
  }, [n, seed]);
  const swing = sway * DEG, C = new THREE.Vector3(0, Math.max(mix(base + RR, 0.375, rise), base + RR + R * Math.sin((stand * Math.PI) / 2)), mix(-0.035, -0.02, rise)), top = 1.2;
  // the whole bunch swings about a point on the cord above it
  const Qs = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), swing), piv = new THREE.Vector3(0, top, C.z);
  const Qr = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 * (1 - stand), 0.28 * Math.sin(L * 2.2) * (1 - hang * 0.4), 0)); // ring in its XY plane
  const place = (v: THREE.Vector3) => (L > 0 ? v.sub(piv).applyQuaternion(Qs).add(piv) : v);
  const items = poses.map((k, i) => {
    const th = mix(k.th0, k.th1, hang), on = new THREE.Vector3(Math.cos(th) * R, Math.sin(th) * R, 0).applyQuaternion(Qr).add(C);
    // a key hangs as far as the cloth below lets it: the steeper, the higher its eye
    const drop = Math.min(1, Math.max(0.05 + 0.02 * (i % 3), (on.y - base - 0.004) / (0.128 * k.s))), out = Math.sqrt(1 - drop * drop), free = ss(0.8, 1, drop);
    const a = k.th0 + k.dev, flatDir = new THREE.Vector3(Math.cos(a) * out, -drop, -Math.sin(a) * out).normalize(), lag = sway * DEG * 0.5 * Math.cos(k.ph * 2) + 0.25 * Math.sin(Math.PI * hang) * Math.sin(k.ph * 7);
    const down = new THREE.Vector3(Math.sin(k.fan + lag), -Math.cos(k.fan + lag), k.back).normalize(), dir = flatDir.clone().lerp(down, Math.max(free, ss(0.5, 0.7, L))).normalize();
    // key's -Y goes along dir; its bow plane (YZ) stands upright, rolled nearly flat while it lies
    const y = dir.clone().negate(), ref = Math.abs(y.y) > 0.96 ? new THREE.Vector3(1, 0, 0).applyQuaternion(Qr) : new THREE.Vector3(0, 1, 0).cross(y).normalize(), x0 = ref.sub(y.clone().multiplyScalar(ref.dot(y))).normalize(), hx = new THREE.Vector3(1, 0, 0).sub(y.clone().multiplyScalar(y.x)).normalize();
    const x = x0.lerp(hx, ss(0.4, 0.95, hang)).normalize(), z = x.clone().cross(y), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), k.roll * (1 - hang) + (k.ph - 0.5) * 0.9 * hang));
    const p = place(on.clone().addScaledVector(y, RR + 0.0015)); p.y += (1 - hang) * (0.002 + 0.0045 * (i % 3) + (Math.abs(k.dev) > 1 ? 0.009 : 0)); p.z += hang * ((i % 3) - 1) * 0.004;
    return { ...k, p, q: Qs.clone().multiply(q) };
  });
  const ringTop = place(new THREE.Vector3(0, R, 0).applyQuaternion(Qr).add(C)), ringPos = place(C.clone());
  const cord = useGeo(() => { const a: V3[] = [[0, 0, 0], [0.03, 0.003, -0.03], [0.09, -0.003, -0.035], [0.14, -0.004, 0], [0.17, -0.002, 0.05], [0.215, 0.012, 0.075], [0.27, 0.012, 0.09], [0.33, -0.026, 0.12]]; return cordGeo(a.map((p, i): V3 => { const f = ss(0, 0.45, clamp01(L * 1.25 - (i / 7) * 0.12)), y = ringTop.y + (i / 7) * 0.9, up: V3 = [ringTop.x + Math.sin(swing) * -(i / 7) * 0.9, y, ringTop.z]; return [mix(ringTop.x + p[0], up[0], f), Math.max(0.004, mix(ringTop.y + p[1], up[1], f)), mix(ringTop.z + p[2], up[2], f)]; }), 0.0034, 90); }, [L, sway]);
  return (
    <group {...rest}>
      {tray && <><BrassTray /><FoldedSilk position={[0, 0.006, 0]} rotation={[0, 0.12, 0]} /><Marigold position={[-0.185, 0.008, 0.1]} /><Marigold position={[0.19, 0.008, 0.09]} color="yellow" rotation={[0, 1, 0]} scale={0.95} /><Marigold position={[-0.205, 0.008, 0.02]} color="yellow" rotation={[0.2, 2, 0]} scale={0.85} /><Marigold position={[0.04, 0.008, 0.205]} rotation={[0, 0.5, 0.2]} /><Marigold position={[0.2, 0.008, -0.1]} color="red" rotation={[0, 0.5, 0]} scale={0.9} /></>}
      <mesh geometry={once('keyring', () => shade(ring(0.1, 0.0046, 'iron', { seg: 90, rs: 12, k: 2 }), (_, nn) => 1.1 + 0.5 * Math.max(0, nn.z)))} material={pm('iron', { rough: 0.7 })} position={ringPos} quaternion={Qs.clone().multiply(Qr)} castShadow receiveShadow />
      <Me g={once('keyringknot', () => bake([-1, 0, 1].map((i): Part => ({ g: ring(0.0072, 0.003, 'paper', { seg: 18, rs: 8 }), p: [i * 0.0052, 0, 0], r: [0, Math.PI / 2, 0] }))))} m={paint('#a01c18', 0.8)} position={[ringTop.x, ringTop.y, ringTop.z]} />
      <Me g={cord} m={paint('#a01c18', 0.8)} />
      {items.map((k, i) => <mesh key={i} geometry={oldKey(k.style)} material={k.brass ? pm('brass', { rough: 0.8 }) : pm('iron', { rough: 0.72, tint: '#e8ddd0' })} position={k.p} quaternion={k.q} scale={k.s} castShadow receiveShadow />)}
    </group>
  );
};

// ── 6 and 7. books: one engine for the account book, the printed report and the six volumes ──────────────────────────
type PageLook = 'ledger' | 'report' | 'print';
const PW = 1024, PH = 1448;
type Sheet = { pens: Pen[]; total: number };
const sheets = new Map<string, Sheet>();
/** ink of one page, in writing order */
const sheet = (look: PageLook, seed: number): Sheet => {
  const key = `${look}|${seed}`; let s = sheets.get(key); if (s) return s;
  const r = rng(seed * 419 + 11), pens: Pen[] = [], ink = look === 'ledger' ? 'rgba(30,26,52,0.9)' : 'rgba(34,32,34,0.86)', red = 'rgba(138,28,20,0.88)';
  /** stands where an amount would stand: made-up marks (ripple, dash over a dot, cup with a dot, two short dashes, flat zigzag). None is a digit of any script. */
  const tick = (x: number, y: number, h: number, n: number, c: string) => { for (let i = 0; i < n; i++) {
    const a = x + i * h * 0.78, m = y + h * (0.5 + (r() - 0.5) * 0.1), k = Math.floor(r() * 5), put = (p: number[], w = 0.105) => pens.push({ p, s: 0, l: 0, w: h * w, c }), wave = (y0: number, amp: number, turns: number) => { const p: number[] = []; for (let e = 0; e <= 14; e++) p.push(a + (h * 0.56 * e) / 14, y0 + Math.sin((e / 14) * 6.2832 * turns) * h * amp); return p; };
    if (k === 0) put(wave(m, 0.1, 1)); else if (k === 1) { put([a, m, a + h * 0.54, m - h * 0.03]); put([a + h * 0.26, m + h * 0.26, a + h * 0.29, m + h * 0.27], 0.17); }
    else if (k === 2) { const p: number[] = []; for (let e = 0; e <= 10; e++) p.push(a + (h * 0.56 * e) / 10, m + Math.sin((e / 10) * Math.PI) * h * 0.2); put(p); put([a + h * 0.27, m - h * 0.16, a + h * 0.3, m - h * 0.15], 0.17); }
    else if (k === 3) { put([a, m - h * 0.13, a + h * 0.36, m - h * 0.15]); put([a + h * 0.18, m + h * 0.13, a + h * 0.56, m + h * 0.12]); } else put(wave(m + h * 0.05, 0.075, 2));
  } };
  if (look === 'ledger') {
    lineOf(pens, r, 330, 690, 58, 30, 3.6, undefined, ink, 0.12);
    for (let i = 0; i < 26; i++) { const y = 152 + i * 47, head = i % 9 === 0; tick(62, y + 6, 22, 1 + Math.floor(r() * 2), ink); lineOf(pens, r, head ? 210 : 144, head ? 460 : 330 + r() * 210, y, head ? 28 : 24, head ? 3.5 : 2.9, undefined, head ? red : ink, 0.12); if (!head) { if (r() > 0.18) tick(622, y + 5, 24, 2 + Math.floor(r() * 4), ink); if (r() > 0.4) tick(812, y + 5, 24, 3 + Math.floor(r() * 3), i % 5 === 3 ? red : ink); } }
  } else if (look === 'print') {
    lineOf(pens, r, 330, 700, 150, 30, 4.2, undefined, ink);
    for (let i = 0; i < 27; i++) { const y = 236 + i * 38; if (i % 9 === 8) continue; lineOf(pens, r, i % 9 === 0 ? 190 : 140, i % 9 === 7 ? 520 : 890, y, 18, 2.7, undefined, ink); }
  } else { for (let i = 0; i < 3; i++) lineOf(pens, r, 120, i === 2 ? 560 : 900, 200 + i * 34, 17, 3.2, undefined, ink); for (let i = 0; i < 20; i++) { const y = 366 + i * 44; lineOf(pens, r, 136, 280 + r() * 240, y, 18, 3.4, undefined, ink); tick(640, y, 20, 4, ink); tick(790, y, 20, 4, ink); } }
  s = { pens, total: measure(pens, 14) }; sheets.set(key, s); return s;
};
const paper = (look: PageLook, seed: number) => still(`paper|${look}|${seed}`, PW, PH, (g) => {
  const r = rng(seed * 71 + 3), old = look !== 'report';
  g.fillStyle = look === 'ledger' ? '#e2d2a8' : old ? '#e9dcbc' : '#cfccc1'; g.fillRect(0, 0, PW, PH);
  if (old) { blotch(g, PW, PH, r, 40, [60, 320], (a) => `rgba(156,112,56,${a})`, [0.02, 0.1]); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(110,74,34,${r() * 0.16})`; g.fillRect(r() * PW, r() * PH, 1 + r() * 3, 1); } const e = g.createRadialGradient(PW / 2, PH / 2, PH * 0.38, PW / 2, PH / 2, PH * 0.72); e.addColorStop(0, 'rgba(120,76,30,0)'); e.addColorStop(1, 'rgba(120,76,30,0.4)'); g.fillStyle = e; g.fillRect(0, 0, PW, PH); }
  if (look === 'ledger') { g.lineWidth = 1.8; g.strokeStyle = 'rgba(66,92,136,0.42)'; for (let y = 134; y < PH - 50; y += 47) { g.beginPath(); g.moveTo(36, y + 47); g.lineTo(PW - 36, y + 47); g.stroke(); } g.strokeStyle = 'rgba(166,44,34,0.6)'; g.lineWidth = 2.6; for (const x of [122, 128, 600, 784, 960]) { g.beginPath(); g.moveTo(x, 118); g.lineTo(x, PH - 40); g.stroke(); } g.beginPath(); g.moveTo(36, 118); g.lineTo(PW - 36, 118); g.moveTo(36, 124); g.lineTo(PW - 36, 124); g.stroke(); }
  if (look === 'report') { g.fillStyle = '#31506b'; g.fillRect(120, 108, 520, 30); g.fillStyle = 'rgba(49,80,107,0.35)'; g.fillRect(120, 150, 300, 14); g.fillStyle = 'rgba(49,80,107,0.16)'; g.fillRect(120, 312, 790, 40); for (let i = 0; i < 20; i += 2) { g.fillStyle = 'rgba(49,80,107,0.055)'; g.fillRect(120, 356 + i * 44, 790, 44); } g.strokeStyle = 'rgba(49,80,107,0.4)'; g.lineWidth = 2; for (const y of [312, 352, 1238]) { g.beginPath(); g.moveTo(120, y); g.lineTo(910, y); g.stroke(); } for (const x of [600, 755]) { g.beginPath(); g.moveTo(x, 312); g.lineTo(x, 1238); g.stroke(); } }
});
const drawPage = (g: Ctx, look: PageLook, seed: number, write: number, gutter: 'l' | 'r') => {
  g.drawImage(paper(look, seed % 3), 0, 0); g.lineCap = g.lineJoin = 'round';
  const s = sheet(look, seed), head = clamp01(write) * s.total;
  for (const q of s.pens) { if (q.s >= head) break; g.strokeStyle = q.c ?? '#222'; g.lineWidth = q.w; trace(g, q, head - q.s); }
  const x0 = gutter === 'l' ? 0 : PW, x1 = gutter === 'l' ? 150 : PW - 150, gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(40,22,8,0.62)'); gr.addColorStop(0.3, 'rgba(40,22,8,0.22)'); gr.addColorStop(1, 'rgba(40,22,8,0)'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
};
const pageStill = (look: PageLook, seed: number, gutter: 'l' | 'r', blank = false) => plain(`pg|${look}|${seed}|${gutter}|${blank}`, () => { const c = still(`pgc|${look}|${seed}|${gutter}|${blank}`, PW, PH, (g) => drawPage(g, look, seed, blank ? 0 : 1, gutter)), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: look === 'report' ? 0.7 : 0.92, vertexColors: true }); });
const edges = (look: PageLook) => plain(`edges|${look}`, () => new THREE.MeshStandardMaterial({ map: canvasMap(`edges|${look}`, 256, 256, (g, W, H) => { const r = rng(5), old = look !== 'report'; g.fillStyle = old ? '#d9c79b' : '#e6e3da'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 1.7) { g.fillStyle = r() < 0.55 ? `rgba(${old ? '84,58,26' : '90,90,96'},${0.1 + r() * (old ? 0.4 : 0.26)})` : `rgba(255,250,232,${r() * 0.5})`; g.fillRect(0, y, W, 0.6 + r()); } if (old) blotch(g, W, H, r, 12, [20, 80], (a) => `rgba(120,78,30,${a})`, [0.04, 0.16]); }), roughness: 0.92, vertexColors: true }));

type BindingProps = {
  w: number; d: number; h: number; /** board thickness */ ct: number; /** square: board overhang */ sq: number;
  open: number; /** share of the pages that goes over with the cover */ lf: number; turn: number; write: number;
  look: PageLook; seed: number; board: THREE.Material; spine: THREE.Material; corners?: THREE.Material; round: number; spiral?: boolean; ribbon?: number; bands?: number; boardUV: number; blank?: boolean;
  front?: React.ReactNode; spineFace?: React.ReactNode;
};
/** Closed book lying on its back: spine edge at x = 0, pages toward +X, head toward -Z, y = 0..h. Opens to the left about the spine. */
const Binding: React.FC<BindingProps> = ({ w, d, h, ct, sq, open, lf, turn, write, look, seed, board, spine, corners, round, spiral, ribbon = 0, bands = 0, boardUV, front, spineFace, blank }) => {
  const o = clamp01(open), e = ss(0, 1, o), blk = h - 2 * ct, hR = blk * (1 - lf), hL = blk * lf, pw = w - sq, pd = d - 2 * sq, yR = ct + hR, yL = ct + hL, flat01 = ss(0.35, 1, o), x0 = spiral ? 0.008 : 0.002;
  const page = useCanvas(PW, PH, (g) => drawPage(g, look, seed + Math.ceil(turn - 1e-6) * 2, write, 'l'), [look, seed, Math.ceil(turn - 1e-6), write]);
  const pm1 = useMemo(() => new THREE.MeshStandardMaterial({ map: page, roughness: look === 'report' ? 0.7 : 0.92, vertexColors: true }), [page, look]);
  useEffect(() => () => pm1.dispose(), [pm1]);
  // height of an open page over the flat of the block: dips into the gutter, swells next to it
  const dip = spiral ? 0 : Math.min(0.011, Math.min(hR, hL) * 0.7 + 0.002), swell = (x: number, H: number) => (spiral ? 0 : flat01 * (-dip * Math.exp(-x / (w * 0.045)) + Math.min(0.007, H * 0.3) * Math.exp(-(((x / w - 0.24) / 0.2) ** 2))));
  const face = (side: 1 | -1, H: number) => grid(36, 3, (u, v) => { const x = x0 + (side > 0 ? u : 1 - u) * (pw - x0); return [side * x, swell(x, H) + 0.0004, (v - 0.5) * pd]; }, { ao: (u) => { const x = side > 0 ? u : 1 - u; return mix(1, mix(0.72, 1, ss(0, 0.12, x)), flat01); } });
  const fixV = (g: G) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); return g; };
  const right = useGeo(() => fixV(face(1, hR)), [w, d, h, flat01, hR]), left = useGeo(() => fixV(face(-1, hL)), [w, d, h, flat01, hL]);
  const k = Math.floor(turn), p = clamp01(turn - k), rising = p > 0.0005 && p < 0.9995 ? p : 0;
  const leaf = (under: boolean): G => {
    const n = 34, X: number[] = [], Y: number[] = []; let x = 0, y = 0; const mid = ss(0, 1, p);
    for (let i = 0; i <= n; i++) { const s = i / n; X.push(x); Y.push(y); const a = Math.PI * ss(0, 1, clamp01(p * 1.5 - 0.5 * (1 - Math.pow(s, 0.8)))) ; x += Math.cos(a) * (pw - x0) / n; y += Math.sin(a) * (pw - x0) / n; }
    const g = grid(n, 6, (u, v) => { const i = Math.round(u * n), s = u * (pw - x0) + x0, z = v - 0.5, base = mix(yR + swell(s, hR), yL + swell(s, hL), mid) + 0.0008; return [X[i] + mix(x0, -x0, mid), base + Y[i] * (1 + 0.05 * z * Math.sin(Math.PI * p)) + 0.006 * Math.sin(u * 3.1) * Math.sin(Math.PI * p) * z, z * pd]; });
    const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, under ? 1 - uv.getX(i) : uv.getX(i), 1 - uv.getY(i));
    if (under) { const ix = g.index!.array as Uint16Array | Uint32Array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); }
    return g;
  };
  const up = useGeo(() => leaf(false), [p, w, d, h, flat01]), dn = useGeo(() => leaf(true), [p, w, d, h, flat01]);
  const block = (H: number, name: string) => once(`blk|${w}|${d}|${H.toFixed(5)}|${name}`, () => { const g = flat(new THREE.BoxGeometry(pw - 0.001, H, pd, 1, 1, 1)), n = g.attributes.normal as THREE.BufferAttribute, q = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { const sd = Math.abs(n.getY(i)) < 0.5; uv.setXY(i, sd ? (Math.abs(n.getX(i)) > 0.5 ? q.getZ(i) : q.getX(i)) / 0.3 : q.getX(i) / 0.3, sd ? q.getY(i) / 0.02 : 0.5); } return shade(g, () => 1); });
  const cover = (nm: string) => once(`cover|${w}|${d}|${ct}|${nm}|${boardUV}`, () => { const g = flat(boxGeo(w - 0.004, ct, d, undefined, { r: Math.min(ct * 0.42, 0.0016) })).clone(), n = g.attributes.normal as THREE.BufferAttribute, q = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { const ax = Math.abs(n.getY(i)) > 0.5; uv.setXY(i, (ax ? q.getX(i) : Math.abs(n.getX(i)) > 0.5 ? q.getY(i) : q.getX(i)) / boardUV, (ax || Math.abs(n.getX(i)) > 0.5 ? q.getZ(i) : q.getY(i)) / boardUV); } return shade(g, (a, nn) => mix(0.7, 1, ss(0, 0.005, Math.min(w / 2 - 0.002 - Math.abs(a.x), d / 2 - Math.abs(a.z)))) + 0.25 * wearOf(nn)); });
  const cornerGeo = once(`corner|${w}|${ct}`, () => bake([-1, 1].flatMap((s): Part[] => { const c = Math.min(w, d) * 0.16; return [{ g: ex(poly(s > 0 ? [[0, 0], [-c, 0], [0, c]] : [[0, 0], [0, -c], [-c, 0]]), ct + 0.0012, 0.0005, 'velvetRed', { k: 2 }), p: [w - 0.0015, ct / 2, s * (d / 2 + 0.0006)], r: [-Math.PI / 2, 0, 0] }]; })));
  const strip = !spiral && once(`half|${w}|${d}|${ct}`, () => bx(w * 0.2, ct + 0.0014, d + 0.0012, 'velvetRed', 0.0006, { k: 2 }));
  const spineGeo = useGeo(() => grid(14, 40, (u, v) => { // closed: a rounded back; open: flattens under the gutter
    const a = u - 0.5, bulge = round * (1 - 4 * a * a), z = (v - 0.5) * d, band = bands ? 0.0016 * [...Array(bands)].reduce((s: number, _, i) => s + Math.exp(-(((v - (i + 1) / (bands + 1)) / 0.012) ** 2)), 0) * (1 - Math.pow(Math.abs(a * 2), 6)) : 0;
    const cl: V3 = [-bulge - band - 0.0004, h / 2 + a * h, z], op: V3 = [a * h * 1.1, 0.0016, z];
    return [mix(cl[0], op[0], e), mix(cl[1], op[1], e) , cl[2]];
  }, { uv: [h / boardUV, d / boardUV], ao: (u, v) => mix(0.78, 1, ss(0, 0.2, Math.min(u, 1 - u))) * mix(0.8, 1, ss(0, 0.02, Math.min(v, 1 - v))) }), [e, h, d, round, bands]);
  const ringN = 34;
  return (
    <group>
      <Me g={cover('b')} m={board} position={[w / 2 + 0.002, ct / 2, 0]} />
      {strip && corners && <><Me g={strip} m={corners} position={[w * 0.1, ct / 2, 0]} /><Me g={cornerGeo} m={corners} /></>}
      <Me g={block(hR, 'r')} m={edges(look)} position={[pw / 2, ct + hR / 2 - 0.0002, 0]} />
      <Me g={right} m={pm1} position={[0, yR, 0]} noCast />
      {o > 0.02 && <Me g={left} m={pageStill(look, seed + 1 + k * 2, 'r', blank)} position={[0, yL, 0]} scale={o > 0.985 ? 1 : 0.0001} noCast />}
      {!spiral && <Me g={spineGeo} m={spine} />}
      {o < 0.4 && spineFace}
      <group position={[0, h / 2, 0]} rotation={[0, 0, Math.PI * e]}><group position={[0, -h / 2, 0]}>
        <Me g={cover('f')} m={board} position={[w / 2 + 0.002, h - ct / 2, 0]} />
        {strip && corners && <><Me g={strip} m={corners} position={[w * 0.1, h - ct / 2, 0]} /><Me g={cornerGeo} m={corners} position={[0, h - ct, 0]} /></>}
        <Me g={block(hL, 'l')} m={edges(look)} position={[pw / 2, h - ct - hL / 2, 0]} />
        {o <= 0.985 && o > 0.02 && <group position={[0, h - ct - hL, 0]} rotation={[Math.PI, 0, 0]}><Me g={once(`under|${w}|${d}`, () => { const g = grid(2, 2, (u, v) => [u * pw, 0.0004, (v - 0.5) * pd]); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getX(i), uv.getY(i)); return g; })} m={pageStill(look, seed + 1, 'r', blank)} noCast /></group>}
        {front}
      </group></group>
      {rising > 0 && <><Me g={up} m={pageStill(look, seed + k * 2, 'l', blank)} /><Me g={dn} m={pageStill(look, seed + 3 + k * 2, 'r', blank)} noCast /></>}
      {spiral && <Copies geometry={once(`coil|${h}`, () => shade(ring(h * 0.5 + 0.0045, 0.0009, 'steel', { seg: 30, rs: 7, k: 2 }), () => 1))} material={pm('steel')} castShadow items={Array.from({ length: ringN * 2 }, (_, i): Copy => ({ p: [0, h / 2, ((Math.floor(i / 2) + 0.5) / ringN - 0.5) * d * 0.94 + (i % 2 ? 0.0011 : -0.0011)] }))} />}
      {ribbon > 0 && <Me g={once(`ribbon|${w}|${d}|${h}`, () => { const P: V3[] = [[0.004, 0.0012, -pd / 2], [w * 0.2, 0.0066, -pd * 0.2], [w * 0.3, 0.0056, pd * 0.12], [w * 0.34, 0.003, pd * 0.42], [w * 0.345, 0.0012, pd / 2 + 0.004], [w * 0.35, -hR * 0.6, pd / 2 + 0.016], [w * 0.37, -yR + 0.003, pd / 2 + 0.032], [w * 0.43, -yR + 0.0014, pd / 2 + 0.062]], c = new THREE.CatmullRomCurve3(P.map((q) => new THREE.Vector3(...q)), false, 'centripetal'); return grid(5, 80, (u, v) => { const q = c.getPointAt(v), a = u - 0.5, x = q.x + a * 0.011, dp = Math.min(0.011, Math.min(hR, hL) * 0.7 + 0.002), page0 = -dp * Math.exp(-x / (w * 0.045)) + Math.min(0.007, hR * 0.3) * Math.exp(-(((x / w - 0.24) / 0.2) ** 2)) + 0.0004, on = 1 - ss(pd / 2 - 0.004, pd / 2 + 0.006, q.z); return [x, mix(q.y, page0, on) + 0.0011 + 0.0006 * (1 + Math.sin(v * 21)), q.z + a * 0.003]; }, { uv: [0.4, 9], ao: (u) => 0.8 + 0.5 * Math.min(u, 1 - u) }); })} m={cloth('#8a1216', 'silk')} position={[0, yR, 0]} scale={[ribbon, 1, 1]} />}
    </group>
  );
};
export type LedgerProps = GroupProps & {
  /** 0..1: the cover (with a third of the pages) swings over to the left */ open?: number;
  /** pages turned so far: 0..n, fractions = a page in the air. Needs open = 1 */ turn?: number;
  /** 0..1: rows of ink appear on the right-hand page, top to bottom */ write?: number;
  /** every page except the right-hand one stays ruled but empty (with write = 0: a wholly blank spread) */ blank?: boolean;
  /** show the red silk bookmark on the right-hand page */ ribbon?: boolean;
  /** 'old' = thick cloth and leather account book, 'modern' = printed report */ kind?: 'old' | 'modern';
  /** modern only: 'spiral' wire or 'glued' back */ back?: 'spiral' | 'glued';
  /** cloth of the old book / cover of the report */ color?: string; seed?: number;
};
/** Size when closed: width (X), depth (Z), height. */
export const LEDGER = { old: [0.27, 0.38, 0.062] as V3, modern: [0.21, 0.297, 0.013] as V3 };
/** Account book. Origin = bottom centre of the CLOSED book; open, it reaches from x = -1.5 w to +0.5 w, spine at x = -w / 2. */
export const Ledger: React.FC<LedgerProps> = ({ open = 0, turn = 0, write = 0, blank = false, ribbon = false, kind = 'old', back = 'spiral', color, seed = 1, ...rest }) => {
  const [w, d, h] = LEDGER[kind], old = kind === 'old';
  return (
    <group {...rest}><group position={[-w / 2, 0, 0]}>
      {old ? <Binding w={w} d={d} h={h} ct={0.0036} sq={0.006} open={open} lf={0.36} turn={turn} write={write} blank={blank} look="ledger" seed={seed} board={cloth(color ?? '#7a1f1a', 'plain')} spine={leather()} corners={leather()} round={0.012} bands={4} ribbon={ribbon ? ss(0.98, 1, open) : 0} boardUV={0.07} />
        : <Binding w={w} d={d} h={h} ct={0.0009} sq={0.001} open={open} lf={0.3} turn={turn} write={write} blank={blank} look="report" seed={seed} board={card(color ?? '#cbc7ba')} spine={card(color ?? '#cbc7ba')} round={0.0008} spiral={back === 'spiral'} ribbon={0} boardUV={0.2}
          front={<Me g={once('repband', () => bake([{ g: shade(flat(new THREE.PlaneGeometry(0.21 - 0.03, 0.05)), () => 1), p: [0.112, h + 0.0004, -0.04], r: [-Math.PI / 2, 0, 0] }, { g: shade(flat(new THREE.PlaneGeometry(0.11, 0.004)), () => 1), p: [0.077, h + 0.0004, 0.004], r: [-Math.PI / 2, 0, 0] }]))} m={paint('#2f5a49', 0.6)} noCast />} />}
    </group></group>
  );
};
const leather = () => plain('leather', () => relief('leather0', { N: 384, k: 0.35, low: [34, 14, 8], mid: [74, 34, 20], high: [122, 66, 40], rough: 0.58, mottle: 0.4, side: THREE.DoubleSide, h: (x, y) => 0.42 + 0.3 * vnoise(x, y, 40, 1) + 0.22 * vnoise(x, y, 90, 2) + 0.1 * vnoise(x, y, 6, 3) }));
const card = (hex: string) => relief(`card|${hex}`, { N: 128, k: 0.1, low: tone(rgbOf(hex), 0.9), mid: rgbOf(hex), high: tone(rgbOf(hex), 1.05), rough: 0.5, mottle: 0.05, side: THREE.DoubleSide, h: (x, y) => 0.4 + 0.2 * vnoise(x, y, 30, 1) });

export type BookVolumeProps = GroupProps & {
  color?: string; /** metres (default 0.034) */ thickness?: number;
  /** blank paper labels on the front and on the spine (put the words over them in 2D) */ label?: boolean;
  /** 0..1 */ open?: number;
  /** 0 = lying on its back, front cover up; 1 = upright with the spine toward +Z */ stand?: number;
  /** pages turned, as in Ledger */ turn?: number; seed?: number;
};
/** Width (X), height (Z when lying) of a volume, and its labels: front label centre and size; spine label centre measured from the foot, and size. */
export const BOOK = { w: 0.15, h: 0.225, frontLabel: { x: 0.008, z: -0.035, w: 0.092, d: 0.062 }, spineLabel: { up: 0.158, h: 0.05 } };
/** A plain cloth-bound printed book. Origin = bottom centre, lying or standing. */
export const BookVolume: React.FC<BookVolumeProps> = ({ color = '#4c1a1b', thickness = 0.034, label = true, open = 0, stand = 0, turn = 0, seed = 1, ...rest }) => {
  const { w, h: H, frontLabel: F, spineLabel: S } = BOOK, T = thickness, s = clamp01(stand), e = ss(0, 1, s), cl = cloth(color, 'plain'), lab = plain('booklabel', () => new THREE.MeshStandardMaterial({ map: canvasMap('booklabel', 384, 256, (g, W, Q) => { const r = rng(3); g.fillStyle = '#eadfc0'; g.fillRect(0, 0, W, Q); blotch(g, W, Q, r, 18, [20, 120], (a) => `rgba(140,96,44,${a})`, [0.03, 0.13]); g.strokeStyle = 'rgba(110,40,26,0.8)'; g.lineWidth = 4; g.strokeRect(16, 16, W - 32, Q - 32); g.lineWidth = 1.6; g.strokeRect(25, 25, W - 50, Q - 50); }, false), roughness: 0.85, vertexColors: true, side: THREE.DoubleSide }));
  // lying -> standing: first onto its tail (x turn), then the spine comes round to the front
  const Q = useMemo(() => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.PI / 2) * e).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (Math.PI / 2) * e)), [e]);
  const low = Math.min(...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [0, 1].map((c) => new THREE.Vector3(a * w / 2, c * T, b * H / 2).applyQuaternion(Q).y)))), mid = new THREE.Vector3(0, T / 2, 0).applyQuaternion(Q);
  return (
    <group {...rest}><group position={[-mid.x, -low, -mid.z]} quaternion={Q}><group position={[-w / 2, 0, 0]}>
      <Binding w={w} d={H} h={T} ct={0.0026} sq={0.004} open={open} lf={0.4} turn={turn} write={1} look="print" seed={seed + 20} board={cl} spine={cl} round={Math.min(0.007, T * 0.2)} boardUV={0.045}
        front={<><Me g={once(`tool|${T}`, () => bake([[0.012, 0], [0.0155, 0]].flatMap(([i]) => [-1, 1].flatMap((q): Part[] => [{ g: bx(w - 0.012 - 2 * i, 0.0004, 0.0009, 'gold', 0.0001), p: [w / 2 + 0.004, T + 0.0001, q * (H / 2 - i)] }, { g: bx(0.0009, 0.0004, H - 2 * i, 'gold', 0.0001), p: [w / 2 + 0.004 + q * (w / 2 - 0.006 - i), T + 0.0001, 0] }]))))} m={pm('gold')} noCast />
          {label && <Me g={once(`flabel|${T}`, () => shade(flat(new THREE.PlaneGeometry(F.w, F.d)).rotateX(-Math.PI / 2), () => 1))} m={lab} position={[w / 2 + F.x, T + 0.0006, F.z]} noCast />}</>}
        spineFace={<>{label && <Me g={once(`slabel|${T}`, () => { const R = Math.min(0.007, T * 0.2); return fixUp(grid(10, 2, (u, v) => { const a = (u - 0.5) * 0.86; return [-R * (1 - 4 * a * a) - 0.0009, T / 2 - a * T, (v - 0.5) * S.h]; })); })} m={lab} position={[0, 0, H / 2 - S.up]} noCast />}
          <Me g={once(`sgold|${T}`, () => { const R = Math.min(0.007, T * 0.2); return bake([0.018, 0.022, 0.12, 0.196, 0.2].map((u): Part => ({ g: grid(10, 1, (a0, v) => { const a = (a0 - 0.5) * 0.96; return [-R * (1 - 4 * a * a) - 0.0008, T / 2 - a * T, (v - 0.5) * 0.0011]; }), p: [0, 0, H / 2 - u] }))); })} m={plain('spinegold', () => new THREE.MeshStandardMaterial({ color: '#c89a48', metalness: 0.9, roughness: 0.4, side: THREE.DoubleSide, vertexColors: true }))} noCast /></>} />
    </group></group></group>
  );
};
const fixUp = (g: G) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); g.computeVertexNormals(); return g; };
export type BookRowProps = GroupProps & {
  /** 0..1 for each of the six books, left to right: it slides 13 cm out of the row toward +Z */ pull?: number[];
  /** cloth colours, left to right */ colors?: string[]; label?: boolean; /** draw the shelf (default true) */ shelf?: boolean;
};
const SIX = [['#4c1a1b', 0.04, 1], ['#1f352a', 0.032, 0.97], ['#64441c', 0.046, 1.03], ['#242e44', 0.03, 0.94], ['#5a2c17', 0.037, 1.01], ['#382238', 0.05, 0.98]] as [string, number, number][];
/** x of the middle of each book in BookRow, metres; shelf board top is y = 0, spines at z = 0 */
export const BOOK_ROW_X = (() => { const total = SIX.reduce((s, b) => s + b[1] * b[2] + 0.004, 0); let x = -total / 2; return SIX.map(([, t, s]) => { const m = x + (t * s + 0.004) / 2; x += t * s + 0.004; return m; }); })();
/** Six cloth-bound volumes on a teak shelf 62 cm wide. Origin = top of the shelf board, middle, in the plane of the spines. */
export const BookRow: React.FC<BookRowProps> = ({ pull = [], colors, label = true, shelf = true, ...rest }) => (
  <group {...rest}>
    {SIX.map(([c, t, s], i) => <BookVolume key={i} color={colors?.[i] ?? c} thickness={t} scale={s} stand={1} label={label} seed={i + 1} position={[BOOK_ROW_X[i], 0, -(BOOK.w * s) / 2 - 0.004 * ((i * 7) % 3) + 0.13 * easeOut(pull[i] ?? 0) * ss(0, 0.2, pull[i] ?? 0)]} />)}
    {shelf && <Me g={build('bookshelf', () => { const o = { k: 1.4, wear: 0.5 }; return [{ g: bx(0.62, 0.024, 0.24, 'teak', 0.004, { ...o, seed: 2 }), p: [0, -0.012, -0.08] }, { g: bx(0.66, 0.024, 0.25, 'teak', 0.004, { ...o, seed: 5 }), p: [0, 0.312, -0.08] }, { g: bx(0.62, 0.32, 0.012, 'teak', 0.002, { ...o, seed: 6 }), p: [0, 0.15, -0.195], c: 0.6 }, ...[-1, 1].map((q): Part => ({ g: bx(0.024, 0.36, 0.24, 'teak', 0.004, { ...o, seed: q + 8, grain: 'y' }), p: [q * 0.322, 0.144, -0.08] })), { g: bx(0.03, 0.21, 0.15, 'teak', 0.004, { ...o, seed: 12, grain: 'y' }), p: [0.17, 0.105, -0.08], c: 0.9 }]; })} m={pm('teak', { tint: '#9c7c64' })} />}
  </group>
);

// ── 8. the wedding goods ─────────────────────────────────────────────────────────────────────────────────────────────
/** grains strewn over a mound: height(r01) of the mound in metres, R = radius */
const strewn = (n: number, R: number, H: number, size: number, seed: number, flatK = 1): Inst[] => { const r = rng(seed * 7 + 1); return Array.from({ length: n }, () => { const q = Math.sqrt(r()), a = r() * 6.2832, c = 0.82 + r() * 0.3; return { p: [Math.cos(a) * q * R, H * (1 - q * q) + size * (0.1 + r() * 0.5), Math.sin(a) * q * R], r: [r() * 1.2 * flatK, r() * 6.28, r() * 1.2 * flatK], s: size * (0.8 + r() * 0.4), c: [c, c, c] } as Inst; }); };
const mound = (R: number, H: number, seed: number, rough = 0.03) => grid(48, 12, (u, v) => { const a = -u * 6.2832, q = Math.max(1e-4, v), k = 1 + 0.05 * Math.sin(a * 3 + seed); return [Math.cos(a) * q * R * k, H * (1 - q * q) * (1 + rough * wob(Math.cos(a) * q * 9, seed, Math.sin(a) * q * 9, seed)), Math.sin(a) * q * R * k]; }, { closed: true, uv: [6, 2], ao: (_, v) => mix(1, 0.62, ss(0.7, 1, v)) });
const grainM = (hex: string) => paint(hex, 0.7);
const Grain: React.FC<{ R: number; H: number; color: string; size: number; n: number; shape: 'rice' | 'round' | 'lentil'; seed: number; y: number }> = ({ R, H, color, size, n, shape, seed, y }) => (
  <group position={[0, y, 0]}><Me g={once(`mound|${R}|${H}|${seed}`, () => mound(R, H, seed))} m={grainM(color)} noCast />
    <Many g={once(`grain|${shape}`, () => shade(flat(new THREE.SphereGeometry(1, 7, 5).scale(...({ rice: [0.32, 0.32, 1], round: [0.62, 0.62, 0.62], lentil: [0.75, 0.34, 0.75] } as Record<string, V3>)[shape])), (_, nn) => 0.75 + 0.3 * nn.y))} m={grainM(color)} items={useMemo(() => strewn(n, R * 0.97, H, size, seed), [n, R, H, size, seed])} noCast /></group>
);
/** woven cane, for baskets */
const cane = () => plain('cane', () => relief('cane0', { N: 512, k: 0.8, low: [74, 42, 16], mid: [176, 122, 58], high: [222, 174, 100], rough: 0.72, mottle: 0.35, side: THREE.DoubleSide, h: (x, y) => { const a = x * 16, b = y * 24, i = Math.floor(a), j = Math.floor(b), over = (i + j) % 2 === 0, fa = a - i, fb = b - j; return over ? 0.25 + 0.7 * Math.pow(Math.sin(Math.PI * fb), 0.6) * (0.5 + 0.5 * Math.sin(Math.PI * fa)) : 0.1 + 0.5 * Math.sin(Math.PI * fa) * Math.pow(Math.sin(Math.PI * fb), 0.6) * 0.8; } }));
/** Round cane basket heaped with pulses. r = radius of the mouth (0.17). Origin = bottom centre. */
export const Basket: React.FC<GroupProps & { r?: number; fill?: string; seed?: number }> = ({ r = 0.17, fill = '#d8982a', seed = 1, ...rest }) => { const h = r * 0.72; return (
  <group {...rest}>
    <Me g={once(`basket|${r}`, () => { const f = (R0: number, R1: number) => (u: number, v: number): V3 => { const a = u * 6.2832, R = mix(R0, R1, Math.pow(v, 0.62)) * (1 + 0.006 * Math.sin(a * 5)); return [Math.cos(a) * R, v * h, Math.sin(a) * R]; }; return bake([{ g: grid(64, 12, f(r * 0.68, r), { closed: true, uv: [4, 0.9], ao: (_, v) => mix(0.55, 1, ss(0, 0.35, v)) }) }, { g: grid(64, 4, f(r * 0.64, r * 0.95), { closed: true, uv: [4, 0.9], ao: () => 0.5 }) }, ...[0, 1].map((i): Part => ({ g: grid(90, 8, (u, v) => { const a = u * 6.2832, b = -v * 6.2832, q = 0.0088 * (1 + 0.2 * Math.sin(a * 34 + b)); return [Math.cos(a) * (r * 0.99 + Math.cos(b) * q), h - 0.002 + i * 0.012 + Math.sin(b) * q, Math.sin(a) * (r * 0.99 + Math.cos(b) * q)]; }, { closed: true, uv: [5, 0.12], ao: (u) => 0.85 + 0.2 * Math.sin(u * 6.2832 * 34) }) }))]); })} m={cane()} />
    <Grain R={r * 0.93} H={r * 0.42} color={fill} size={0.0062} n={520} shape={seed % 2 ? 'lentil' : 'round'} seed={seed} y={h - 0.006} />
  </group>
); };
/** Sack of rice, 46 cm high. open = mouth rolled back with rice heaped in it, otherwise tied. Origin = bottom centre. */
export const RiceSack: React.FC<GroupProps & { open?: boolean; seed?: number }> = ({ open = false, seed = 1, ...rest }) => (
  <group {...rest}>
    <Me g={once(`ricesack|${open}|${seed}`, () => {
      const g = sackGeo(open ? 0 : 1, seed + 20, 1, 0.55), p = g.attributes.position as THREE.BufferAttribute; const S = 1.72;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * S * 0.94, p.getY(i) * S * (open ? 1.12 : 1.18), p.getZ(i) * S * 0.94);
      const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.5, uv.getY(i) * 1.6); g.computeVertexNormals(); return g;
    })} m={cloth('#b79c70', 'coarse')} />
    {open ? <><Me g={once('sackroll', () => grid(80, 12, (u, v) => { const a = u * 6.2832, b = -v * 6.2832, q = 0.019 * (1 + 0.2 * Math.sin(a * 5) + 0.1 * Math.sin(a * 13)); return [Math.cos(a) * (0.188 + 0.004 * Math.sin(a * 4) + Math.cos(b) * q * 0.8), 0.452 + 0.008 * Math.sin(a * 3 + 1) + Math.sin(b) * q * 1.3, Math.sin(a) * (0.182 + Math.cos(b) * q * 0.8)]; }, { closed: true, uv: [20, 2], ao: (_, v) => 0.75 + 0.25 * Math.cos(v * 6.28 + 1.2) }))} m={cloth('#b79c70', 'coarse')} /><Grain R={0.176} H={0.075} color="#efe6d0" size={0.0058} n={1100} shape="rice" seed={seed} y={0.446} /></>
      : <Me g={once('sacktie', () => bake([0, 1, 2].map((i): Part => ({ g: ring(0.034, 0.0046, 'paper', { seg: 28, rs: 7 }), p: [0, 0.338 + i * 0.008, 0], r: [Math.PI / 2, 0.06 * (i - 1), 0] }))))} m={paint('#7a5a34', 0.95)} />}
  </group>
);
/** Brass pot, 20 cm across; full = ghee stands in it, golden and still. Origin = bottom centre. */
export const GheePot: React.FC<GroupProps & { full?: boolean }> = ({ full = true, ...rest }) => (
  <group {...rest}><Me g={once('gheepot', () => { const g = new THREE.LatheGeometry(([[0, 0], [0.045, 0], [0.05, 0.004], [0.052, 0.01], [0.085, 0.032], [0.101, 0.07], [0.099, 0.102], [0.078, 0.13], [0.06, 0.142], [0.057, 0.152], [0.062, 0.164], [0.075, 0.172], [0.079, 0.176], [0.075, 0.18], [0.066, 0.176], [0.053, 0.164], [0.05, 0.152], [0.053, 0.143], [0.07, 0.13]] as [number, number][]).map(([a, b]) => new THREE.Vector2(Math.max(a, 1e-6), b)), 72); scaleUV(g, 3, 2); return shade(toCreasedNormals(flat(g), 0.7), (q, n) => (n.x * q.x + n.z * q.z < -0.0005 && q.y > 0.12 ? 0.5 : mix(0.7, 1, ss(0, 0.05, q.y))) * (Math.abs(q.y - 0.118) < 0.003 ? 0.6 : 1)); })} m={beaten('pot', [206, 150, 66], 0.28, 0.32)} />
    {full && <mesh geometry={once('ghee', () => shade(new THREE.CircleGeometry(0.0525, 40).rotateX(-Math.PI / 2), () => 1))} material={plain('gheem', () => new THREE.MeshStandardMaterial({ color: '#e8a62a', roughness: 0.1, envMapIntensity: 1.6, vertexColors: true }))} position={[0, 0.16, 0]} receiveShadow />}</group>
);
const jaggery = () => plain('jag', () => relief('jag0', { N: 256, k: 0.4, low: [44, 20, 8], mid: [104, 54, 22], high: [160, 96, 44], rough: 0.5, mottle: 0.5, h: (x, y) => 0.3 + 0.35 * vnoise(x, y, 14, 2) + 0.3 * vnoise(x, y, 40, 3) }));
/** One bolt of folded cloth with a gold border. */
const Bolt: React.FC<GroupProps & { color: string; seed: number }> = ({ color, seed, ...rest }) => <FoldedSilk w={0.3} d={0.2} h={0.036} color={color} seed={seed} {...rest} />;
/** Betel leaf, 11 cm, lying flat, tip toward +Z. */
const betel = () => once('betel', () => { const g = grid(18, 22, (u, v) => { const s = (u - 0.5) * 2, w = v < 0.02 ? 0 : 0.043 * Math.pow(Math.sin(Math.PI * Math.pow(clamp01(v * 0.985 + 0.012), 0.58)), 0.8) * (1 - 0.35 * v * v), x = s * w, z = (v - 0.12) * 0.11 - 0.012 * Math.abs(s) * (1 - v) * (v < 0.3 ? 1 : 0.3); return [x, 0.003 + 0.007 * Math.abs(s) ** 1.6 + 0.004 * Math.sin(v * 3.1) + 0.0012 * Math.sin(v * 24 + Math.abs(s) * 9) * Math.abs(s), z]; }, { ao: (u, v) => { const s = Math.abs(u - 0.5) * 2, vein = Math.exp(-((s / 0.035) ** 2)) + 0.5 * Math.pow(Math.max(0, Math.sin((v - s * 0.32) * 26)), 14) * s; const k = 0.82 + 0.2 * Math.sin(v * 5 + 1); return [k + vein * 0.7, k + vein * 0.38, k + vein * 0.5]; } }); return flat(g); });
const pop = (n: number, i: number) => clamp01(n - i);
/** drop-and-settle for item i when n of them are present: scale and height */
const Item: React.FC<{ n: number; i: number; at: V3; turn?: number; h?: number; children: React.ReactNode }> = ({ n, i, at, turn = 0, h = 0.16, children }) => { const p = pop(n, i); if (p <= 0) return null; const fallen = p < 0.6 ? 1 - (p / 0.6) ** 2 : 0, b = p > 0.6 ? 0.06 * Math.sin((p - 0.6) / 0.4 * Math.PI) * (1 - p) : 0, sq = p > 0.6 ? 1 - 0.035 * Math.sin((p - 0.6) / 0.4 * Math.PI) : 1; return <group position={[at[0], at[1] + fallen * h + b * h, at[2]]} rotation={[0, turn, 0]} scale={[mix(0.86, 1, ss(0, 0.4, p)) * (2 - sq), mix(0.86, 1, ss(0, 0.4, p)) * sq, mix(0.86, 1, ss(0, 0.4, p)) * (2 - sq)]}>{children}</group>; };
export type WeddingGoodsProps = GroupProps & {
  /** 0..8, animate it up: 1 rice sacks, 2 pulse baskets, 3 jaggery, 4 ghee pots, 5 cloth, 6 betel and areca, 7 camphor, 8 turmeric plate with the mangala sutra */ n?: number;
  /** 0..1 warm glow on the mangala sutra */ glow?: number; /** the red spread under everything (default true) */ spread?: boolean;
};
/** Goods for the wedding on a spread 2 m x 1.2 m. Origin = floor, middle; seen from +Z. Highest thing 0.55 m. */
export const WeddingGoods: React.FC<WeddingGoodsProps> = ({ n = 8, glow = 0, spread = true, ...rest }) => {
  const areca = useMemo(() => { const r = rng(9); return Array.from({ length: 17 }, (_, i): Inst => { const a = r() * 6.28, q = Math.sqrt(r()) * 0.036, c = 0.8 + r() * 0.35; return { p: [Math.cos(a) * q, 0.011 + (i > 11 ? 0.016 : 0), Math.sin(a) * q], r: [r() * 3, r() * 3, 0], s: 0.0115 + r() * 0.002, c: [c, c, c] }; }); }, []);
  const camphor = useMemo(() => { const r = rng(21); return Array.from({ length: 64 }, (_, i): Inst => { const a = r() * 6.28, q = Math.sqrt(r()) * 0.055 * (1 - i / 90); return { p: [Math.cos(a) * q, 0.0055 + 0.034 * (i / 64) * (1 - q / 0.08), Math.sin(a) * q], r: [r() * 3, r() * 3, r() * 3], s: 0.7 + r() * 0.6 }; }); }, []);
  return (
    <group {...rest}>
      {spread && <Me g={once('spread', () => grid(120, 72, (u, v) => { const x = (u - 0.5) * 2.1, z = (v - 0.5) * 1.3, e = Math.min(u, 1 - u, v, 1 - v); return [x + 0.01 * Math.sin(v * 17), 0.003 + 0.0017 * (1 + wob(x * 5, 2, z * 7, 2)) * ss(0, 0.05, e) + 0.0015 * Math.max(0, Math.sin(x * 9 + z * 3)) ** 6, z + 0.012 * Math.sin(u * 13)]; }, { uv: [26, 16], ao: (u, v) => { const e = Math.min(u * 2.1, (1 - u) * 2.1, v * 1.3, (1 - v) * 1.3); return e < 0.012 ? 0.7 : e > 0.045 && e < 0.09 ? [1.45, 3.1, 0.9] : e > 0.105 && e < 0.115 ? [1.45, 3.1, 0.9] : 1; } }))} m={cloth('#6f1712', 'plain')} noCast />}
      <Item n={n} i={0} at={[-0.72, 0.006, -0.26]}><RiceSack seed={1} position={[0, 0, 0]} /><RiceSack seed={2} position={[0.34, 0, -0.14]} rotation={[0, 1, 0]} /><RiceSack open seed={3} position={[0.3, 0, 0.24]} scale={0.86} /></Item>
      <Item n={n} i={1} at={[0.1, 0.006, -0.27]}><Basket fill="#dc9426" seed={1} /><Basket fill="#5f6d24" seed={2} position={[0.33, 0, 0.07]} r={0.15} /><Basket fill="#3a2a22" seed={3} position={[0.2, 0, -0.27]} r={0.15} /></Item>
      <Item n={n} i={2} at={[0.79, 0.006, -0.22]} turn={-0.25}><Many g={once('jagblock', () => { const g = warp(bx(0.13, 0.075, 0.095, 'teak', 0.012, { k: 2, wear: 0.3 }), (v) => { v.addScaledVector(v.clone().normalize(), 0.0028 * wob(v.x * 60, v.y * 60, v.z * 60, 3)); }, 50); return scaleUV(g, 2.2, 0.8); })} m={jaggery()} items={[[-0.07, 0, 0.05, 0.05], [0.07, 0, 0.05, -0.06], [-0.07, 0, -0.06, 0.02], [0.075, 0, -0.055, 0.1], [0, 1, 0.045, 1.5], [-0.06, 1, -0.055, 0.05], [0.07, 1, -0.05, -0.1], [0.01, 2, -0.02, 0.4]].map(([x, l, z, a], i): Inst => ({ p: [x, 0.037 + l * 0.074, z], r: [0, a, 0], c: [0.85 + (i % 3) * 0.12, 0.85 + (i % 3) * 0.12, 0.85 + (i % 3) * 0.12] }))} /></Item>
      <Item n={n} i={3} at={[0.63, 0.006, 0.12]}><GheePot /><GheePot position={[0.22, 0, 0.05]} rotation={[0, 1, 0]} scale={0.9} /><GheePot position={[0.12, 0, 0.2]} rotation={[0, 2, 0]} scale={0.72} /></Item>
      <Item n={n} i={4} at={[-0.66, 0.006, 0.36]} turn={0.18}>{['#a3141e', '#e0a11c', '#8a1230', '#e8b52c'].map((c, k) => <Bolt key={k} color={c} seed={k + 3} position={[0.006 * (k % 2 ? 1 : -1), k * 0.037, 0.004 * (k % 3)]} rotation={[0, 0.03 * (k % 2 ? 1 : -1), 0]} />)}</Item>
      <Item n={n} i={5} at={[-0.08, 0.006, 0.2]}><BrassTray r={0.14} />{Array.from({ length: 10 }, (_, i) => <Me key={i} g={betel()} m={plain('betelm', () => new THREE.MeshStandardMaterial({ color: '#2f6a22', roughness: 0.42, side: THREE.DoubleSide, vertexColors: true }))} position={[i < 5 ? -0.05 + i * 0.024 : -0.068 + (i - 5) * 0.023, 0.009 + (i < 5 ? 0 : 0.006) + (i % 5) * 0.0012, (i < 5 ? -0.085 : -0.035) + 0.004 * ((i * 3) % 4)]} rotation={[0.05, -0.18 + 0.07 * ((i * 5) % 6), 0.17]} />)}<group position={[0.088, 0.006, 0.03]}><Many g={once('areca', () => shade(flat(new THREE.SphereGeometry(1, 14, 10).scale(1, 0.86, 1)), (p) => 0.8 + 0.25 * Math.sin(p.x * 9 + p.y * 14)))} m={paint('#a5703c', 0.7)} items={areca} /></group></Item>
      <Item n={n} i={6} at={[0.27, 0.006, 0.31]}><BrassTray r={0.085} /><group position={[0, 0.006, 0]}><Many g={once('camph', () => bake([{ g: bx(0.0145, 0.008, 0.0145, 'plaster', 0.0022, { wear: 0.1 }) }]))} m={plain('camphm', () => new THREE.MeshStandardMaterial({ color: '#f4f6f4', roughness: 0.35, vertexColors: true }))} items={camphor} /></group></Item>
      <Item n={n} i={7} at={[0.09, 0.006, 0.47]}><MangalaPlate glow={glow} /></Item>
    </group>
  );
};
/** Turmeric-rubbed plate, 26 cm, with rice grains and a mangala sutra: a yellow thread with two small gold discs. glow 0..1. Origin = bottom centre. */
export const MangalaPlate: React.FC<GroupProps & { glow?: number }> = ({ glow = 0, ...rest }) => (
  <group {...rest}><BrassTray r={0.13} />
    <Me g={once('turm', () => grid(64, 16, (u, v) => { const a = -u * 6.2832, R = Math.max(1e-4, v) * 0.112 * (1 + 0.025 * Math.sin(a * 5) + 0.015 * Math.sin(a * 11)); return [Math.cos(a) * R, 0.0076 + 0.0005 * wob(Math.cos(a) * v * 9, 1, Math.sin(a) * v * 9) * (1 - v), Math.sin(a) * R]; }, { closed: true, uv: [5, 2], ao: (u, v) => 0.86 + 0.16 * wob(Math.cos(u * 6.28) * v * 6, 4, Math.sin(u * 6.28) * v * 6) }))} m={paint('#dd9a14', 0.9)} noCast />
    <Me g={once('sutra', () => bake([0, 1, 2].map((k): Part => ({ g: cordGeo(Array.from({ length: 22 }, (_, i): V3 => { const a = -2.2 + (i / 21) * 4.4 + Math.PI / 2 * -1, w = 0.0016 * (k - 1); return [Math.cos(a) * (0.066 + w) * (1 + 0.05 * Math.sin(i * 1.3)), 0.0101 + 0.0007 * k, Math.sin(a) * (0.052 + w) - 0.012 + (i === 0 || i === 21 ? 0.004 : 0)]; }), 0.0012, 120) }))))} m={paint('#f0b51a', 0.8)} />
    <Me g={once('sutraends', () => bake([-1, 1].map((s): Part => ({ g: cordGeo([[s * 0.0545, 0.0106, 0.021], [s * 0.048, 0.0104, 0.0315], [s * 0.032, 0.0106, 0.041], [s * 0.0125, 0.0118, 0.0452]], 0.0018, 40) }))))} m={paint('#f0b51a', 0.8)} />
    {[-1, 1].map((s) => <group key={s} position={[s * 0.0118, 0.0098, 0.0565]} rotation={[-0.06, s * 0.12, s * 0.05]}><Me g={build('tali', () => [{ g: lt([[0, 0], [0.0098, 0], [0.0108, 0.0008], [0.0106, 0.002], [0.0092, 0.0023], [0.0082, 0.0017], [0.006, 0.0021], [0.003, 0.0042], [0, 0.0048]], 'gold', { seg: 40, k: 2 }) }, ...Array.from({ length: 16 }, (_, i): Part => ({ g: dome(0.0008, 'gold', { seg: 6 }), p: [Math.cos(i * 0.3927) * 0.0072, 0.0019, Math.sin(i * 0.3927) * 0.0072], r: [-Math.PI / 2, 0, 0] })), { g: ring(0.0026, 0.0008, 'gold', { seg: 16, rs: 7 }), p: [0, 0.002, -0.0118], r: [Math.PI / 2, 0, 0] }])} m={plain('taligold', () => new THREE.MeshStandardMaterial({ color: '#e8b04a', metalness: 0.62, roughness: 0.34, envMapIntensity: 1.6, vertexColors: true }))} /></group>)}
    {glow > 0 && <><Glow pos={[0, 0.02, 0.05]} size={0.34} color="#ffb84a" opacity={0.4 * glow} depthTest={false} /><Glow pos={[0.012, 0.018, 0.056]} size={0.05} color="#fff0c4" opacity={0.4 * glow} depthTest={false} /></>}
  </group>
);

// ── 9. leaf plates ───────────────────────────────────────────────────────────────────────────────────────────────────
const leafTex = () => plain('banana', () => { const t = canvasMap('banana', 512, 320, (g, W, H) => {
  const r = rng(12), gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3d7a26'); gr.addColorStop(0.48, '#69a83a'); gr.addColorStop(0.52, '#5f9d34'); gr.addColorStop(1, '#3a7324'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (const s of [-1, 1]) for (let i = -30; i < 130; i++) { const x = i * 5 + r() * 2; g.strokeStyle = r() < 0.5 ? `rgba(20,54,10,${0.1 + r() * 0.2})` : `rgba(190,226,120,${0.06 + r() * 0.16})`; g.lineWidth = 0.7 + r(); g.beginPath(); g.moveTo(x, H / 2); g.quadraticCurveTo(x + 26, H / 2 + s * H * 0.28, x + 38, H / 2 + s * H * 0.52); g.stroke(); }
  g.fillStyle = '#b9cf7e'; g.fillRect(0, H / 2 - 4, W, 8); g.fillStyle = 'rgba(60,90,30,0.5)'; g.fillRect(0, H / 2 + 4, W, 2);
  blotch(g, W, H, r, 16, [16, 90], (a) => `rgba(190,170,60,${a})`, [0.03, 0.14]);
}, false); return new THREE.MeshStandardMaterial({ map: t, color: '#e6cfa0', roughness: 0.5, envMapIntensity: 0.7, side: THREE.DoubleSide, vertexColors: true }); });
/** banana-leaf plate 52 x 27 cm, long side along X */
const plateLeaf = (lod: number) => once(`pleaf|${lod}`, () => flat(grid(lod ? 8 : 40, lod ? 4 : 16, (u, v) => { const x = (u - 0.5) * 0.52, z = (v - 0.5) * 0.27 * (1 - 0.3 * Math.pow(u, 5)) * (1 + 0.012 * Math.sin(u * 31)), q = Math.abs(v - 0.5) * 2; return [x, 0.004 + 0.012 * q * q + 0.0035 * Math.sin(u * 17 + (v > 0.5 ? 2 : 0)) * q + 0.006 * Math.pow(Math.abs(u - 0.5) * 2, 4) - 0.002 * Math.exp(-((q / 0.06) ** 2)), z]; }, { ao: (u, v) => mix(0.72, 1.05, ss(0, 0.1, Math.min(u, 1 - u, v, 1 - v))) })));
const FOOD: Record<string, V3> = { rice: [0.8, 0.75, 0.62], dal: [0.62, 0.3, 0.05], green: [0.24, 0.36, 0.08], brown: [0.4, 0.17, 0.05], red: [0.62, 0.09, 0.03], gold: [0.8, 0.44, 0.1], cream: [0.72, 0.62, 0.42] };
const helping = (lod: number) => once(`food|${lod}`, () => {
  const heapG = (R: number, H: number, c: V3, sd: number, bumpy: number, sx = 1): G => { const nu = lod ? 9 : 26, nv = lod ? 3 : 8; return grid(nu, nv, (u, v) => { const a = -u * 6.2832, q = Math.max(1e-4, v), k = 1 + 0.07 * Math.sin(a * 3 + sd) + 0.04 * Math.sin(a * 7 + sd), b = lod ? 0 : bumpy * (hash(Math.floor(u * nu) % nu, Math.floor(v * nv), sd) - 0.4) * (1 - v * v); return [Math.cos(a) * q * R * k * sx, Math.max(0, H * Math.pow(1 - q * q, 0.8) + b), Math.sin(a) * q * R * k]; }, { closed: true, ao: (u, v) => { const n = lod ? 1 : 0.86 + 0.26 * hash(Math.floor(u * nu) % nu, Math.floor(v * nv), sd + 2), e = mix(1, 0.7, ss(0.75, 1, v)) * n; return [c[0] * e, c[1] * e, c[2] * e]; } }); };
  const out: Part[] = [{ g: heapG(0.07, 0.042, FOOD.rice, 1, 0.006, 1.15), p: [-0.035, 0.006, 0.022] }, { g: heapG(0.036, 0.013, FOOD.dal, 2, 0.002, 0.85), p: [0.075, 0.008, 0.005] }, { g: heapG(0.031, 0.02, FOOD.green, 3, 0.007), p: [-0.15, 0.008, -0.05] }, { g: heapG(0.031, 0.019, FOOD.brown, 4, 0.007), p: [-0.075, 0.008, -0.068] }, { g: heapG(0.018, 0.012, FOOD.red, 5, 0.003), p: [-0.195, 0.009, 0.015] }, { g: heapG(0.028, 0.02, FOOD.cream, 6, 0.003), p: [0.0, 0.008, -0.072] }];
  if (!lod) { out.push({ g: flat(new THREE.TorusGeometry(0.0175, 0.0098, 10, 22)).rotateX(Math.PI / 2), p: [0.088, 0.016, -0.062], c: [0.62, 0.32, 0.08] }, { g: warp(new THREE.SphereGeometry(0.0225, 20, 14), (v) => { v.multiplyScalar(1 + 0.045 * wob(v.x * 260, v.y * 260, v.z * 260, 4)); }, 60), p: [0.152, 0.026, -0.05], c: [0.84, 0.5, 0.1] }); } else out.push({ g: heapG(0.028, 0.02, FOOD.gold, 7, 0), p: [0.125, 0.008, -0.05] });
  const ban = flat(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.12, 0.02, 0.075], [0.155, 0.024, 0.06], [0.185, 0.022, 0.03], [0.198, 0.017, 0.0]].map((p) => new THREE.Vector3(...(p as V3)))), lod ? 4 : 12, 0.013, lod ? 5 : 8)); out.push({ g: ban, c: [0.86, 0.6, 0.08] });
  return bake(out);
});
export type LeafPlatesProps = GroupProps & {
  /** number of straight rows (they run away along -Z), default 6 */ rows?: number;
  /** length of the rows in metres, default 40 */ length?: number;
  /** 0..1: from near to far, first the leaves are laid, then the food is served a little behind */ fill?: number;
  /** false: clean, empty leaves only (default true) */ food?: boolean;
  /** metres between plates in a row, and between rows (a wider lane is left between each pair of rows) */ step?: number; lane?: number;
};
/** x of every row for a given count, metres */
export const leafRowX = (rows: number, lane = 0.95): number[] => { const xs = Array.from({ length: rows }, (_, i) => Math.floor(i / 2) * (lane * 2.05) + (i % 2) * lane * 0.62); const m = (xs[0] + xs[rows - 1]) / 2; return xs.map((x) => x - m); };
/** Rows of banana-leaf plates. Origin = floor at the near end, middle of the rows; plates run to z = -length. */
export const LeafPlates: React.FC<LeafPlatesProps> = ({ rows = 6, length = 40, fill = 1, food = true, step = 0.72, lane = 0.95, ...rest }) => {
  const xs = leafRowX(rows, lane), per = Math.floor(length / step), near: Inst[] = [], far: Inst[] = [], nearF: Inst[] = [], farF: Inst[] = [];
  const front = clamp01(fill) * (length * 1.12 + 3); // metres reached by the leaves; food follows 2.5 m behind
  for (let j = 0; j < per; j++) for (let i = 0; i < rows; i++) {
    const r = rng(j * 131 + i * 17 + 5), z = -(j + 0.5) * step, d = -z, a = front - d - r() * 0.9, b = a - 2.2 - r() * 0.8; if (a <= 0) continue;
    const e = easeOut(a / 1.1), f = easeOut(b / 0.9), t = (i % 2 ? Math.PI / 2 : -Math.PI / 2) + (r() - 0.5) * 0.09, x = xs[i] + (r() - 0.5) * 0.035, c = 0.86 + r() * 0.26, L = d < 7;
    (L ? near : far).push({ p: [x, 0.002 + (1 - e) * 0.16, z], r: [(1 - e) * 0.35, t, 0], s: mix(0.6, 1, e), c: [c, c, c * 0.95] });
    if (food && b > 0) (L ? nearF : farF).push({ p: [x, 0.003, z], r: [0, t, 0], s: [mix(0.5, 1, f), Math.max(0.02, f), mix(0.5, 1, f)] });
  }
  const nN = Math.ceil(7 / step + 1) * rows, nF = per * rows, fm = paint('#ffffff', 0.72);
  return (
    <group {...rest}>
      <Many g={plateLeaf(0)} m={leafTex()} items={near} max={nN} /><Many g={plateLeaf(1)} m={leafTex()} items={far} max={nF} noCast />
      <Many g={helping(0)} m={fm} items={nearF} max={nN} /><Many g={helping(1)} m={fm} items={farF} max={nF} noCast />
    </group>
  );
};

// ── 10. the jewel bundle ─────────────────────────────────────────────────────────────────────────────────────────────
/** the square of cloth: k 0 = lying open (44 cm), 1 = gathered into a bundle 12 cm across */
const wrapGeo = (k: number, seed: number): G => {
  const S = 0.22, r = rng(seed * 31), q0 = r() * 6;
  // profile of the closed bundle along the cloth from its middle: distance -> [radius, height]
  const cr = [0, 0.036, 0.057, 0.061, 0.044, 0.0125, 0.015, 0.03, 0.044, 0.05], ch = [0.001, 0.002, 0.018, 0.044, 0.072, 0.09, 0.104, 0.122, 0.128, 0.12], L = 0.3;
  return grid(64, 64, (u, v) => {
    const x = (u - 0.5) * 2 * S, z = (v - 0.5) * 2 * S, d = Math.hypot(x, z), a = Math.atan2(z, x), f = clamp01(d / L), edge = Math.max(Math.abs(x), Math.abs(z)) / S;
    const oy = 0.0025 + 0.0036 * (1 + wob(x * 16, 1, z * 16, seed)) * ss(0, 0.05, d) + 0.007 * Math.max(0, Math.sin(a * 4 + q0 + d * 9)) ** 4 * ss(0.08, 0.2, d) + 0.004 * ss(0.94, 1, edge) * (1 + Math.sin(a * 9));
    const fold = Math.pow(Math.abs(Math.sin(a * 6 + q0 + 0.6 * Math.sin(a * 3))), 0.7) - 0.55, up = ss(0.3, 0.52, f), R = curve(cr, f) * (1 + fold * (0.1 + 0.5 * up)), y = curve(ch, f) + 0.004 * Math.sin(a * 4 + q0) * up;
    // corners rise first, then everything draws in
    const m = ss(0, 1, clamp01(k * 1.25 - 0.25 * (1 - f))), lift = Math.sin(Math.PI * m) * 0.05 * f, rr = mix(d, R, m);
    return [Math.cos(a) * rr, Math.max(0.001, mix(oy, y, m) + lift), Math.sin(a) * rr];
  }, { uv: [9, 9], ao: (u, v) => { const x = (u - 0.5) * 2 * S, z = (v - 0.5) * 2 * S, d = Math.hypot(x, z), a = Math.atan2(z, x), f = clamp01(d / L), fold = Math.pow(Math.abs(Math.sin(a * 6 + q0 + 0.6 * Math.sin(a * 3))), 0.7), e = Math.max(Math.abs(x), Math.abs(z)) / S; const b = e > 0.9 && e < 0.955 ? [1.02, 0.5, 0.3] : [1, 1, 1], s = mix(1, mix(0.55, 1.05, fold), k * ss(0.28, 0.5, f)); return [b[0] * s, b[1] * s, b[2] * s]; } });
};
export type JewelBundleProps = GroupProps & {
  /** 1 = the cloth lies open with the ornaments on it, 0 = gathered and knotted. Animate 1 -> 0 over about 4 s */ open?: number; seed?: number;
};
/** Turmeric-yellow cloth with bangles, a chain and ear ornaments. Origin = bottom centre. Open 44 cm square; closed 13 cm wide, 13 high. */
export const JewelBundle: React.FC<JewelBundleProps> = ({ open = 0, seed = 1, ...rest }) => {
  const c = 1 - clamp01(open), k = ss(0, 0.8, c), knot = ss(0.72, 1, c), g = useGeo(() => wrapGeo(k, seed), [k, seed]), q = mix(1, 0.34, ss(0.1, 0.6, k)), cl = cloth('#d9951a', 'plain');
  return (
    <group {...rest}>
      <Me g={g} m={cl} />
      {k < 0.66 && <group position={[0, 0.008 + 0.012 * k + 0.028 * Math.sin(Math.PI * ss(0, 1, clamp01(k * 1.25 - 0.13))), 0]} scale={q}>
        <Necklace position={[-0.066, 0.001, 0.0]} width={0.15} length={0.17} strands={2} rotation={[0, 0.25, 0]} />
        <Bangle position={[0.085, 0.001, -0.055]} /><Bangle position={[0.098, 0.0085, -0.04]} rotation={[0.24, 0.4, 0.1]} /><Bangle position={[0.075, 0.001, 0.035]} rotation={[0, 1, 0]} />
        <EarOrnament position={[0.075, 0.001, 0.098]} rotation={[0, 0.2, 0]} scale={0.8} /><EarOrnament position={[0.118, 0.001, 0.09]} rotation={[0, -0.4, 0]} scale={0.8} />
      </group>}
      {knot > 0 && <group position={[0, 0.0905, 0]} scale={[mix(1.5, 1, knot), mix(0.6, 1, knot), mix(1.5, 1, knot)]}>
        <Me g={once('jknot', () => { const c1 = new THREE.CatmullRomCurve3(([[-0.05, 0.022, 0.012], [-0.03, 0.014, 0.014], [-0.012, 0.006, 0.012], [0.004, 0.002, 0.016], [0.016, 0.0, 0.004], [0.01, -0.002, -0.012], [-0.008, -0.002, -0.013], [-0.016, 0.002, 0.002], [-0.004, 0.008, 0.018], [0.014, 0.013, 0.02], [0.034, 0.012, 0.022], [0.054, 0.004, 0.026]] as V3[]).map((p) => new THREE.Vector3(...p)), false, 'centripetal');
          const fr = c1.computeFrenetFrames(90, false); // a strip of the cloth's corners, twisted, thick at the ends
          return grid(16, 90, (u, v) => { const p = c1.getPointAt(v), i = Math.round(v * 90), a = u * 6.2832, e = Math.pow(Math.abs(v - 0.5) * 2, 3), R = (0.0068 + 0.007 * e * (1 - 0.7 * ss(0.95, 1, Math.abs(v - 0.5) * 2))) * (1 + 0.16 * Math.sin(a * 3 + v * 26)), n = fr.normals[i], b = fr.binormals[i]; return [p.x + (n.x * Math.cos(a) + b.x * Math.sin(a) * 0.72) * R, p.y + (n.y * Math.cos(a) + b.y * Math.sin(a) * 0.72) * R, p.z + (n.z * Math.cos(a) + b.z * Math.sin(a) * 0.72) * R]; }, { closed: true, uv: [2, 9], ao: (u, v) => 0.8 + 0.24 * Math.sin(u * 6.2832 * 3 + v * 26) }); })} m={cl} />
      </group>}
    </group>
  );
};

// ── 11. gold bars ────────────────────────────────────────────────────────────────────────────────────────────────────
/** One bar: length (X), height, width (Z) at the base, metres. */
export const GBAR: V3 = [0.25, 0.037, 0.08];
const gbar = () => once('gbar', () => {
  const [L, H, W] = GBAR, body = warp(boxGeo(L, H, W, 'gold', { r: 0.0042, seg: 4 }), (v) => { const u = v.y / H + 0.5; v.x -= Math.sign(v.x) * u * 0.0095 * clamp01(Math.abs(v.x) / (L / 2)); v.z -= Math.sign(v.z) * u * 0.0085 * clamp01(Math.abs(v.z) / (W / 2)); }, 50);
  boxUV(body, 'gold', 0.9, 3);
  const top = H / 2, fr = (w: number, d: number, x: number, r: number): Part[] => [-1, 1].flatMap((s): Part[] => [{ g: bx(w, 0.0011, r, 'gold', 0.0005), p: [x, top, s * d / 2], c: 1.05 }, { g: bx(r, 0.0011, d, 'gold', 0.0005), p: [x + s * w / 2, top, 0], c: 1.05 }]);
  const parts: Part[] = [{ g: shade(body, (_, n) => 0.95 + 0.4 * wearOf(n)) }, ...fr(0.07, 0.034, -0.055, 0.0013), ...[0, 1, 2, 3, 4].map((i): Part => ({ g: bx(0.0022, 0.0009, i % 2 ? 0.02 : 0.03, 'gold', 0.0004), p: [0.026 + i * 0.013, top, 0], c: 0.9 })), { g: ring(0.0095, 0.0008, 'gold', { seg: 30, rs: 6 }), p: [-0.055, top, 0], r: [Math.PI / 2, 0, 0], c: 1.05 }];
  return bake(parts.map((q): Part => ({ ...q, p: [q.p?.[0] ?? 0, (q.p?.[1] ?? 0) + H / 2, q.p?.[2] ?? 0] })));
});
export type GoldBarsProps = GroupProps & {
  /** bars shown; animate it up, a fraction lets the last bar settle down */ n?: number;
  /** most bars this stack will reach in the shot (keep constant; default n rounded up) */ max?: number;
  /** bars in a layer. 3 (default) gives square layers laid crosswise; other numbers give straight layers, each set in by half a bar */ perLayer?: number;
  /** 0..1 a soft gleam passes over the stack from left to right */ sheen?: number; seed?: number;
};
/** A neat stack of plain gold bars (25 x 8 x 3.7 cm each). Origin = bottom centre. */
export const GoldBars: React.FC<GoldBarsProps> = ({ n = 12, max, perLayer = 3, sheen = 0, seed = 1, ...rest }) => {
  const [L, H, W] = GBAR, items: Inst[] = [], r = rng(seed * 23 + 1), N = Math.ceil(n - 1e-6), M = Math.max(1, N, Math.round(max ?? N)), P = Math.max(1, Math.round(perLayer)), cross = P === 3; let layer = 0, idx = 0, cnt = P;
  for (let i = 0; i < N; i++) {
    if (idx >= cnt) { idx = 0; layer++; if (!cross && cnt > 1) cnt--; }
    const f = i === N - 1 ? clamp01(n - i) : 1, e = 1 - Math.pow(1 - f, 2.6), q = (idx - (cnt - 1) / 2) * (W + 0.0035), turn = cross && layer % 2 === 1, j = (r() - 0.5) * 0.003, a = (r() - 0.5) * 0.016, y = layer * (H + 0.0002) + (1 - e) * 0.09, c = 0.94 + r() * 0.12; idx++;
    items.push({ p: turn ? [q, y, j] : [j, y, q], r: [0, (turn ? Math.PI / 2 : 0) + a, (1 - e) * 0.05], c: [c, c, c] });
  }
  const topY = (layer + 1) * H, gx = mix(-L * 0.6, L * 0.6, sheen);
  return <group {...rest}><Many g={gbar()} m={pm('gold', { rough: 0.82, env: 1.15 })} items={items} max={M} />{sheen > 0 && sheen < 1 && <Glow pos={[gx, topY + 0.004, L * 0.42]} size={0.16} color="#ffe2a0" opacity={0.5 * Math.sin(Math.PI * sheen)} />}</group>;
};

// ── gallery ──────────────────────────────────────────────────────────────────────────────────────────────────────────
type Shot = React.FC<{ t: number }>;
const Table: React.FC<{ w?: number; wall?: number; children?: React.ReactNode }> = ({ w = 2.4, wall = -0.95, children }) => (
  <>
    <Panel size={[5, 2.6]} mat="stone" position={[0, 0.6, wall]} receiveShadow />
    <Me g={once(`ttable|${w}`, () => bake([0, 1, 2, 3, 4, 5].map((i): Part => ({ g: bx(w, 0.04, 0.238, 'teak', 0.003, { seed: i + 3, k: 1.3 }), p: [0, -0.02, (i - 2.5) * 0.24], c: 0.8 + 0.16 * (i % 2) }))))} m={pm('teak', { tint: '#8d7260' })} />
    {children}
  </>
);
const Hall: React.FC<{ wall?: number }> = ({ wall = -1.6 }) => <><Panel size={[9, 4.5]} mat="stone" position={[0, 2.25, wall]} receiveShadow /><Floor size={[9, 7]} mat="stoneFloor" position={[0, 0, wall + 3.5]} receiveShadow /></>;

const DeedWrite: Shot = ({ t }) => {
  const w = clamp01((t - 0.4) / 5.4), h = deedHead(w, 5);
  const cam = handheld(camPath([{ t: -1, pos: [h[0] * 0.6 - 0.05, 0.15, 0.2], look: [h[0] * 0.75, 0, h[2] * 0.5], fov: 30 }, { t: 5.4, pos: [h[0] * 0.6 + 0.02, 0.19, 0.24], look: [h[0] * 0.7, 0, 0.004] }, { t: 8, pos: [0.06, 0.34, 0.4], look: [0, 0, 0.012], fov: 34 }], t), t, 0.08);
  return (
    <Stage3D cam={cam} shadows exposure={1.15} q={0.9}>
      <LampLight pos={[-0.34, 0.24, -0.16]} t={t} castShadow intensity={0.17} flame={false} />
      <Table />
      <PalmLeafDeed write={w} lines={5} stylus={ss(5.6, 7, t)} seal={t > 7} curl={0.35} />
      <Diya t={t} position={[-0.3, 0, -0.13]} rotation={[0, 0.8, 0]} />
      <Dust t={t} centre={[0, 0.15, 0]} size={[0.8, 0.3, 0.4]} count={60} mote={0.0022} light={[-0.3, 0.2, -0.1]} reach={0.4} />
    </Stage3D>
  );
};
const DeedClose: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.13, 0.05, 0.12], look: [-0.06, 0, 0.005], fov: 28 }, { t: 9, pos: [0.12, 0.075, 0.13], look: [0.06, 0, 0.005] }], t), t, 0.05);
  return <Stage3D cam={cam} shadows exposure={1.15} q={1}><LampLight pos={[0.3, 0.14, -0.16]} t={t} castShadow intensity={0.1} flame={false} /><Table /><PalmLeafDeed write={mix(0.45, 0.9, t / 8)} lines={4} stylus={0} curl={0.2} /></Stage3D>;
};
const BundleShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.34, 0.2, 0.42], look: [0, 0.01, 0.01], fov: 34 }, { t: 9, pos: [0.22, 0.28, 0.42], look: [0, 0.01, 0.03] }], t), t, 0.1);
  return <Stage3D cam={cam} shadows exposure={1.15} q={0.85}><LampLight pos={[-0.36, 0.36, 0.14]} t={t} castShadow intensity={0.24} flame={false} /><Table /><PalmBundle open={clamp01((t - 0.8) / 4)} slip={clamp01((t - 5) / 2)} /></Stage3D>;
};
const CoinKinds: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.05, 0.06, 0.15], look: [-0.028, 0.008, 0], fov: 32 }, { t: 9, pos: [0.045, 0.075, 0.145], look: [0.022, 0.008, 0] }], t), t, 0.05), a = 78, sw = (k: number) => 24 * Math.sin(t * 0.9 + k);
  return (
    <Stage3D cam={cam} shadows exposure={1.2} q={1} envRot={t * 10}>
      <LampLight pos={[0.12, 0.17, 0.13]} t={t} castShadow intensity={0.055} flame={false} /><Table />
      <GoldCoin kind="tanka" position={[-0.06, 0, -0.006]} tilt={a} spin={sw(0)} /><GoldCoin kind="tanka" position={[-0.046, 0, 0.03]} spin={40} />
      <GoldCoin kind="roman" position={[-0.012, 0, -0.004]} tilt={a} spin={sw(1)} /><GoldCoin kind="roman" position={[-0.002, 0, 0.026]} spin={-20} />
      <GoldCoin kind="varaha" position={[0.02, 0, 0]} tilt={a} spin={sw(2)} /><GoldCoin kind="varaha" position={[0.03, 0, 0.022]} />
      <GoldCoin kind="modern" position={[0.054, 0, -0.004]} tilt={a} spin={sw(3)} /><GoldCoin kind="modern" metal="steel" position={[0.086, 0, 0.002]} tilt={a} spin={sw(4)} /><GoldCoin kind="modern" metal="steel" position={[0.066, 0, 0.028]} />
    </Stage3D>
  );
};
const CoinsPour: Shot = ({ t }) => {
  const u = clamp01((t - 0.4) / 5.2), cam = handheld(camPath([{ t: -1, pos: [-0.3, 0.13, 0.46], look: [0.01, 0.07, 0], fov: 36 }, { t: 9, pos: [0.16, 0.16, 0.36], look: [0.02, 0.035, 0] }], t), t, 0.12);
  return (
    <Stage3D cam={cam} shadows exposure={1.2} q={0.85} envRot={t * 6}>
      <LampLight pos={[0.3, 0.42, 0.3]} t={t} castShadow intensity={0.28} flame={false} /><Table />
      <CoinPour u={u} count={260} from={[0.1, 0.42, -0.02]} to={[0, 0, 0]} fall={0.09} />
      <CoinStack n={Math.min(14, 1 + t * 2.4)} max={14} lean={2} position={[-0.17, 0, 0.03]} /><CoinStack n={9} lean={-3} position={[-0.21, 0, -0.02]} seed={3} />
      <CoinPile kind="varaha" count={140} position={[0.2, 0, 0.05]} />
    </Stage3D>
  );
};
const CoinsModern: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.22, 0.2, 0.36], look: [0, 0.02, 0], fov: 34 }, { t: 9, pos: [0.18, 0.13, 0.27], look: [0, 0.02, 0] }], t), t, 0.1);
  return <Stage3D cam={cam} shadows exposure={1.15} q={0.85} envRot={t * 6}><LampLight pos={[-0.3, 0.42, 0.24]} t={t} castShadow intensity={0.28} flame={false} color="#ffe6c8" /><Table /><CoinPile kind="modern" count={mix(60, 320, ss(0, 7, t))} max={320} /><CoinPile kind="roman" count={40} position={[0.2, 0, 0.06]} /><CoinStack kind="modern" n={16} position={[-0.17, 0, 0.05]} lean={1} /></Stage3D>;
};
const HundiShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-1.9, 1.35, 3.3], look: [0, 1.05, 0], fov: 38 }, { t: 5, pos: [0.5, 1.45, 2.7], look: [0, 0.95, 0] }, { t: 8, pos: [0.9, 1.3, 1.7], look: [0, 0.8, 0], fov: 36 }], t), t, 0.4);
  return (
    <Stage3D cam={cam} shadows exposure={1.25} q={0.85} envRot={-20 + t * 5}>
      <LampLight pos={[1.3, 1.9, 1.5]} t={t} castShadow intensity={1.1} flame={false} /><Hall />
      <mesh geometry={boxGeo(5, 0.2, 0.26, 'teak', { r: 0.012 })} material={mat('teak')} position={[0, 2.8, 0]} castShadow receiveShadow />
      <OldHundi hook={2.7} sway={1.3 * Math.sin(t * 1.5) * Math.exp(-t * 0.08)} drop={clamp01((t - 1.4) / 1.5)} glint={clamp01((t - 5) / 2.4)} />
      <Gong position={[-1.08, 0, 0.05]} rotation={[0, 0.35, 0]} swing={clamp01((t - 2.4) / 5)} /><Gong position={[1.08, 0, 0.05]} rotation={[0, -0.35, 0]} swing={clamp01((t - 3.6) / 5)} />
      <Dust t={t} light={[1.3, 1.9, 1.5]} centre={[0, 1.2, 0]} />
    </Stage3D>
  );
};
const HundiClose: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [0.75, 1.12, 1.35], look: [0, 0.62, 0], fov: 36 }, { t: 9, pos: [-0.5, 0.95, 1.3], look: [0, 0.6, 0] }], t), t, 0.25);
  return <Stage3D cam={cam} shadows exposure={1.25} q={0.9} envRot={t * 6}><LampLight pos={[1.1, 1.6, 1.1]} t={t} castShadow intensity={0.75} flame={false} /><Hall /><OldHundi sway={0.8 * Math.sin(t * 1.5)} drop={clamp01((t - 1) / 1.5)} glint={clamp01((t - 3) / 3)} /></Stage3D>;
};
const GongShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.75, 1.0, 1.25], look: [0, 0.72, 0], fov: 38 }, { t: 9, pos: [0.55, 0.9, 1.15], look: [0, 0.7, 0] }], t), t, 0.2);
  return <Stage3D cam={cam} shadows exposure={1.25} q={0.85} envRot={t * 5}><LampLight pos={[0.9, 1.5, 1]} t={t} castShadow intensity={0.6} flame={false} /><Hall wall={-0.9} /><Gong swing={clamp01((t - 0.8) / 5)} /></Stage3D>;
};
const BagShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.28, 0.4, 0.55], look: [0, 0.12, 0], fov: 34 }, { t: 3.2, pos: [0.02, 0.29, 0.5], look: [0, 0.13, 0.02] }, { t: 8, pos: [0.13, 0.215, 0.33], look: [0, 0.135, 0.06], fov: 32 }], t), t, 0.1);
  return <Stage3D cam={cam} shadows exposure={1.2} q={0.9}><LampLight pos={[-0.42, 0.52, 0.42]} t={t} castShadow intensity={0.36} flame={false} /><Table /><MoneyBag tie={clamp01((t - 0.3) / 2.7)} seal1={clamp01((t - 3.2) / 2)} seal2={clamp01((t - 5) / 2)} /><CoinPile count={26} position={[0.2, 0, 0.06]} spread={0.04} /><CoinStack n={7} position={[-0.2, 0, 0.1]} /></Stage3D>;
};
const KeyShot: Shot = ({ t }) => {
  const L = ss(2.4, 5, t), cam = handheld(camPath([{ t: -1, pos: [-0.36, 0.34, 0.5], look: [0, 0.03, 0.02], fov: 36 }, { t: 3, pos: [-0.05, 0.36, 0.52], look: [0, 0.05, 0] }, { t: 8, pos: [0.34, 0.36, 0.66], look: [0, 0.22, 0], fov: 38 }], t), t, 0.15);
  return <Stage3D cam={cam} shadows exposure={1.25} q={0.9} envRot={t * 5}><LampLight pos={[-0.4, 0.62, 0.45]} t={t} castShadow intensity={0.5} flame={false} /><Table /><KeyBunch lift={L} sway={ringDown(t - 3.2, 9, 0.75, 1.9)} /></Stage3D>;
};
const LedgerShot: Shot = ({ t }) => {
  const o = clamp01((t - 0.3) / 2), turn = ss(2.6, 3.9, t) + ss(3.6, 4.9, t), w = t < 2.6 ? 1 : clamp01((t - 4.7) / 3.1);
  const cam = handheld(camPath([{ t: -1, pos: [-0.42, 0.34, 0.6], look: [-0.06, 0.03, 0], fov: 38 }, { t: 5, pos: [-0.06, 0.56, 0.5], look: [-0.08, 0.02, 0] }, { t: 8, pos: [0.06, 0.4, 0.34], look: [0.0, 0.03, -0.02], fov: 34 }], t), t, 0.15);
  return <Stage3D cam={cam} shadows exposure={1.1} q={0.9}><LampLight pos={[0.46, 0.6, -0.1]} t={t} castShadow intensity={0.42} flame={false} /><Table w={2.6} /><Ledger open={o} turn={turn} write={w} ribbon /></Stage3D>;
};
const ReportShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.4, 0.4, 0.56], look: [-0.05, 0, 0], fov: 38 }, { t: 9, pos: [0.14, 0.5, 0.44], look: [-0.02, 0, 0] }], t), t, 0.15);
  return <Stage3D cam={cam} shadows exposure={1.05} q={0.85}><LampLight pos={[-0.4, 0.7, 0.1]} t={t} castShadow intensity={0.5} flame={false} color="#ffe8cc" /><Table w={2.6} /><Ledger kind="modern" open={clamp01((t - 0.6) / 1.8)} turn={ss(2.8, 4.2, t) + ss(3.6, 5, t)} write={t < 2.8 ? 1 : clamp01((t - 4.6) / 2.6)} /><Ledger kind="modern" back="glued" color="#d8dfe4" position={[0.34, 0, -0.1]} rotation={[0, -0.3, 0]} /></Stage3D>;
};
const RowShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.5, 0.26, 0.72], look: [-0.02, 0.12, 0], fov: 34 }, { t: 9, pos: [0.3, 0.22, 0.66], look: [0.0, 0.12, 0] }], t), t, 0.15);
  return <Stage3D cam={cam} shadows exposure={1.25} q={0.9}><LampLight pos={[-0.5, 0.55, 0.75]} t={t} castShadow intensity={0.55} flame={false} /><Panel size={[3, 2]} mat="plaster" position={[0, 0.3, -0.22]} receiveShadow /><BookRow pull={[0, 1, 2, 3, 4, 5].map((i) => clamp01((t - 0.8 - i * 0.9) / 0.9) * (1 - clamp01((t - 2.6 - i * 0.9) / 0.9)))} /></Stage3D>;
};
const VolumeShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.3, 0.32, 0.46], look: [0, 0.04, 0], fov: 36 }, { t: 9, pos: [0.22, 0.36, 0.44], look: [0, 0.04, 0] }], t), t, 0.12);
  return <Stage3D cam={cam} shadows exposure={1.2} q={0.85}><LampLight pos={[0.42, 0.52, 0.2]} t={t} castShadow intensity={0.36} flame={false} /><Table /><BookVolume position={[-0.08, 0, 0.05]} open={clamp01((t - 1) / 2)} turn={ss(3.4, 4.8, t)} /><BookVolume color="#23483a" position={[0.2, 0, -0.06]} rotation={[0, -0.2, 0]} stand={ss(2, 5, t)} /><BookVolume color="#8a5a1c" position={[-0.33, 0, -0.16]} rotation={[0, 0.3, 0]} /></Stage3D>;
};
const GoodsShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.7, 0.95, 1.75], look: [-0.1, 0.14, -0.02], fov: 38 }, { t: 5.5, pos: [0.25, 0.9, 1.55], look: [0.05, 0.12, 0.02] }, { t: 8, pos: [0.22, 0.46, 1.02], look: [0.07, 0.04, 0.38], fov: 34 }], t), t, 0.25);
  return <Stage3D cam={cam} shadows exposure={1.25} q={0.9}><LampLight pos={[-0.9, 1.35, 1.0]} t={t} castShadow intensity={0.85} flame={false} /><Hall wall={-1.1} /><WeddingGoods n={clamp01((t - 0.1) / 5.4) * 8} glow={ss(6, 7.4, t)} /><Dust t={t} light={[-0.9, 1.35, 1]} centre={[0, 0.7, 0]} size={[2.4, 1.2, 1.4]} count={120} mote={0.006} /></Stage3D>;
};
const RowsShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.5, 0.75, 1.3], look: [0, 0.1, -2.6], fov: 42 }, { t: 9, pos: [0.35, 1.45, 0.4], look: [0, 0.1, -5.5] }], t), t, 0.4);
  return <Stage3D cam={cam} shadows exposure={0.85} q={0.85} env="day" bg="#e7b98a" fog={['#e7b98a', 10, 46]} vignette={0.35}><DayLight azimuth={-128} elevation={24} intensity={0.95} sky={0.7} color="#ffd7a0" castShadow target={[0, 0, -3]} area={6} /><Floor size={[60, 90]} mat="stoneFloor" position={[0, 0, -30]} receiveShadow /><LeafPlates rows={6} length={42} fill={clamp01((t - 0.2) / 6.5)} /></Stage3D>;
};
const EmptyRowsShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.55, 0.42, 0.9], look: [-0.2, 0.02, -1.6], fov: 40 }, { t: 9, pos: [0.25, 0.5, -0.5], look: [0.05, 0.02, -3.4] }], t), t, 0.3);
  return <Stage3D cam={cam} shadows exposure={0.85} q={0.85} env="day" bg="#e7c79c" fog={['#e7c79c', 8, 40]} vignette={0.35}><DayLight azimuth={-128} elevation={22} intensity={0.95} sky={0.7} color="#ffdca8" castShadow target={[0, 0, -2]} area={4} /><Floor size={[60, 90]} mat="stoneFloor" position={[0, 0, -30]} receiveShadow /><LeafPlates food={false} rows={4} length={36} fill={1} /></Stage3D>;
};
const BlankLedger: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.3, 0.4, 0.6], look: [-0.1, 0.02, 0], fov: 38 }, { t: 9, pos: [-0.02, 0.46, 0.46], look: [-0.12, 0.02, 0] }], t), t, 0.15);
  return <Stage3D cam={cam} shadows exposure={1.05} q={0.85}><LampLight pos={[-0.5, 0.75, 0.2]} t={t} castShadow intensity={0.5} flame={false} color="#ffe8cc" /><Table w={2.6} /><Ledger open={clamp01((t - 0.5) / 2.4)} blank ribbon /></Stage3D>;
};
const JewelShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.24, 0.3, 0.42], look: [0, 0.02, 0], fov: 34 }, { t: 9, pos: [0.16, 0.2, 0.36], look: [0, 0.05, 0] }], t), t, 0.1);
  return <Stage3D cam={cam} shadows exposure={1.2} q={0.9} envRot={t * 5}><LampLight pos={[-0.4, 0.44, 0.24]} t={t} castShadow intensity={0.32} flame={false} /><Table /><JewelBundle open={1 - clamp01((t - 1.6) / 4.2)} /></Stage3D>;
};
const BarsShot: Shot = ({ t }) => {
  const cam = handheld(camPath([{ t: -1, pos: [-0.6, 0.42, 0.85], look: [0.03, 0.08, 0], fov: 36 }, { t: 9, pos: [0.5, 0.36, 0.75], look: [0.05, 0.11, 0] }], t), t, 0.2);
  return <Stage3D cam={cam} shadows exposure={1.15} q={0.85} envRot={t * 9}><LampLight pos={[0.6, 0.8, 0.6]} t={t} castShadow intensity={0.6} flame={false} /><Table w={3} /><GoldBars n={Math.min(21, 1 + t * 3)} max={21} sheen={clamp01((t - 5.6) / 2.2)} position={[-0.04, 0, 0]} rotation={[0, 0.3, 0]} /><GoldBars n={10} perLayer={4} position={[0.5, 0, -0.2]} rotation={[0, -0.25, 0]} seed={4} /></Stage3D>;
};

/** Test shots of the props (see three/gallery.tsx). */
export const GALLERY_PROPS: Record<string, Shot> = {
  'deed-write': DeedWrite, 'deed-close': DeedClose, 'palm-bundle': BundleShot, 'coin-kinds': CoinKinds, 'coins-pour': CoinsPour, 'coins-modern': CoinsModern,
  'old-hundi': HundiShot, 'hundi-close': HundiClose, gong: GongShot, 'money-bag-seals': BagShot, 'key-bunch': KeyShot, ledger: LedgerShot, report: ReportShot,
  'book-row': RowShot, 'book-volume': VolumeShot, 'wedding-goods': GoodsShot, 'leaf-rows': RowsShot, 'leaf-empty': EmptyRowsShot, 'ledger-blank': BlankLedger, 'jewel-bundle': JewelShot, 'gold-bars': BarsShot,
};
