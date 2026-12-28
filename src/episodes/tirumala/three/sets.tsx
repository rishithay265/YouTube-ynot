import React, { useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import {
  Block, ContactShadow, Copies, Cyl, DayLight, Dust, Floor, Glow, LampLight, Panel, Stage3D, boxGeo, camPath, clamp01, cylGeo, flicker, handheld, mat, mix, rng, ss,
  type Cam, type Copy, type Stage3DProps, type V3,
} from './base';
import { CoinPile, CoinPour, GoldCoin } from './props'; // only for two gallery shots

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Tirumala film: the 3D sets. HillsDawn, TreeTank, PillaredHall, DeskTop, CanalFields, CountingFloor.
// All of them are illustrations / reconstructions of our own. None shows a deity, an idol, a carved figure or a person.
// Every component is a pure function of its props (t in seconds). API reference: research/tirumala/build-notes/KIT.md, "3D sets".
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const DEG = Math.PI / 180, TAU = Math.PI * 2;
const store = new Map<string, unknown>();
const once = <T,>(key: string, make: () => T): T => { if (!store.has(key)) store.set(key, make()); return store.get(key) as T; };
const C3 = (hex: string) => new THREE.Color(hex);
const mixHex = (a: string, b: string, k: number) => C3(a).lerp(C3(b), k);

// ── geometry builder: many shapes merged into one mesh, each with its own colour and texture offset (from the Puri sets) ──
type ColFn = (x: number, y: number, z: number) => V3;
type BoxO = { ch?: number; col?: V3; grain?: 'x' | 'y' | 'z'; seed?: number; tile?: [number, number] };
class Builder {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = [];
  constructor(public tile: [number, number] = [1.8, 1.8], public shade?: ColFn) {}
  vert(p: V3, n: V3, u: number, v: number, col: V3) {
    const s = this.shade ? this.shade(p[0], p[1], p[2]) : null;
    this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(u, v);
    this.c.push(col[0] * (s ? s[0] : 1), col[1] * (s ? s[1] : 1), col[2] * (s ? s[2] : 1));
  }
  /** flat polygon (fan), wound so that it faces along n */
  face(pts: V3[], n: V3, uv: (p: V3) => [number, number], col: V3) {
    const a = pts[0], b = pts[1], c = pts[2];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const flip = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0;
    for (let i = 1; i < pts.length - 1; i++) for (const k of flip ? [0, i + 1, i] : [0, i, i + 1]) { const [uu, vv] = uv(pts[k]); this.vert(pts[k], n, uu, vv, col); }
  }
  /** axis-aligned box with chamfered edges */
  box(c: V3, s: V3, o: BoxO = {}) {
    const h: V3 = [s[0] / 2, s[1] / 2, s[2] / 2], ch = Math.min(o.ch ?? 0, h[0] * 0.8, h[1] * 0.8, h[2] * 0.8);
    const col = o.col ?? [1, 1, 1], tile = o.tile ?? this.tile, gi = o.grain === 'y' ? 1 : o.grain === 'z' ? 2 : 0;
    const r = rng((o.seed ?? 0) * 7919 + 3), ou = o.seed ? r() * 7 : 0, ov = o.seed ? r() * 5 : 0;
    const uvFor = (ax: number) => {
      let [a, b] = ax === 0 ? [2, 1] : ax === 1 ? [0, 2] : [0, 1];
      if (b === gi) [a, b] = [b, a];
      return (p: V3): [number, number] => [(p[a] - c[a]) / tile[0] + ou, (p[b] - c[b]) / tile[1] + ov];
    };
    const at = (sg: V3, f: number): V3 => [0, 1, 2].map((k) => c[k] + sg[k] * (h[k] - (k === f ? 0 : ch))) as V3;
    for (let ax = 0; ax < 3; ax++) for (const sd of [-1, 1]) {
      const [i, j] = [(ax + 1) % 3, (ax + 2) % 3], n: V3 = [0, 0, 0]; n[ax] = sd;
      this.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const g: V3 = [0, 0, 0]; g[ax] = sd; g[i] = a; g[j] = b; return at(g, ax); }), n, uvFor(ax), col);
    }
    if (ch > 0) {
      const q = Math.SQRT1_2, t = 1 / Math.sqrt(3);
      for (let k = 0; k < 3; k++) for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const [i, j] = [(k + 1) % 3, (k + 2) % 3], n: V3 = [0, 0, 0]; n[i] = a * q; n[j] = b * q;
        const g0: V3 = [0, 0, 0], g1: V3 = [0, 0, 0]; g0[i] = g1[i] = a; g0[j] = g1[j] = b; g0[k] = -1; g1[k] = 1;
        this.face([at(g0, i), at(g1, i), at(g1, j), at(g0, j)], n, uvFor(i), col);
      }
      for (const a of [-1, 1]) for (const b of [-1, 1]) for (const d of [-1, 1]) this.face([at([a, b, d], 0), at([a, b, d], 1), at([a, b, d], 2)], [a * t, b * t, d * t], uvFor(0), col);
    }
    return this;
  }
  /** any three.js geometry, placed */
  add(g: THREE.BufferGeometry, pos: V3, o: { rot?: V3; scale?: number | V3; col?: V3 | ColFn; uv?: number } = {}) {
    const sc = typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : (o.scale ?? [1, 1, 1]);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]))), new THREE.Vector3(sc[0], sc[1], sc[2]));
    const nm = new THREE.Matrix3().getNormalMatrix(m), ng = g.index ? g.toNonIndexed() : g;
    const P = ng.attributes.position, N = ng.attributes.normal, U = ng.attributes.uv, v = new THREE.Vector3(), w = new THREE.Vector3(), k = o.uv ?? 1;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const lc = typeof o.col === 'function' ? o.col(v.x, v.y, v.z) : (o.col ?? [1, 1, 1]);
      v.applyMatrix4(m); w.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      this.vert([v.x, v.y, v.z], [w.x, w.y, w.z], U ? U.getX(i) * k : 0, U ? U.getY(i) * k : 0, lc as V3);
    }
    return this;
  }
  /** tapered tube through points; radii may differ per point; flute(angle, i) scales the radius */
  tube(pts: V3[], rad: number[], seg = 10, o: { col?: V3; tile?: [number, number]; flute?: (a: number, i: number) => number } = {}) {
    const col = o.col ?? [1, 1, 1], [tu, tv] = o.tile ?? this.tile, P = pts.map((p) => new THREE.Vector3(...p));
    const rings: { p: V3; n: V3; u: number; v: number }[][] = [];
    const side = new THREE.Vector3(1, 0, 0.001); let len = 0;
    const around = Math.max(1, Math.round((TAU * Math.max(...rad)) / tu));
    P.forEach((p, i) => {
      const d = (P[i + 1] ?? p).clone().sub(P[i - 1] ?? p).normalize();
      side.addScaledVector(d, -side.dot(d)); if (side.lengthSq() < 1e-6) side.set(0, 0, 1); side.normalize();
      const up = new THREE.Vector3().crossVectors(d, side); if (i) len += p.distanceTo(P[i - 1]);
      rings.push(Array.from({ length: seg + 1 }, (_, k) => {
        const a = ((k % seg) / seg) * TAU, f = o.flute ? o.flute(a, i) : 1, e = 0.05;
        const df = o.flute ? (o.flute(a + e, i) - o.flute(a - e, i)) / (2 * e) : 0;
        const c = Math.cos(a), s = Math.sin(a), er = side.clone().multiplyScalar(c).addScaledVector(up, s), et = side.clone().multiplyScalar(-s).addScaledVector(up, c);
        const n = er.clone().multiplyScalar(f).addScaledVector(et, -df).normalize(), q = p.clone().addScaledVector(er, rad[i] * f);
        return { p: [q.x, q.y, q.z] as V3, n: [n.x, n.y, n.z] as V3, u: (k / seg) * around, v: len / tv };
      }));
    });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) {
      const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k + 1], d = rings[i + 1][k];
      for (const q of [a, b, c, a, c, d]) this.vert(q.p, q.n, q.u, q.v, col);
    }
    return this;
  }
  geo(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return g;
  }
}
/** Base material that also reads the builder's vertex colours (the tint makes it a private object). */
const vmat = (name: Parameters<typeof mat>[0], tint: string, o: { rough?: number; bump?: number; env?: number } = {}) => once(`vm|${name}|${tint}`, () => { const m = mat(name, { ...o, tint }); m.vertexColors = true; return m; });
const flat = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => once(`flat|${color}|${JSON.stringify(o)}`, () => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...o }));

// ── noise and texture baking ─────────────────────────────────────────────────────────────────────────────────────────
/** tileable value noise, about 0..1 around 0.5: cx x cy cells in the first octave */
const field = (seed: number, cx: number, cy: number, oct: number, N: number): Float32Array => once(`f|${seed}|${cx}|${cy}|${oct}|${N}`, () => {
  const out = new Float32Array(N * N), r = rng(seed * 733 + 5); let amp = 1;
  for (let o = 0, X = cx, Y = cy; o < oct && X <= N && Y <= N; o++, X *= 2, Y *= 2, amp *= 0.5) {
    const L = Float32Array.from({ length: X * Y }, r), sm = (f: number) => f * f * (3 - 2 * f);
    for (let y = 0; y < N; y++) {
      const fy = (y * Y) / N, j = Math.floor(fy), wy = sm(fy - j), r0 = (j % Y) * X, r1 = ((j + 1) % Y) * X;
      for (let x = 0; x < N; x++) {
        const fx = (x * X) / N, i = Math.floor(fx), wx = sm(fx - i), i0 = i % X, i1 = (i + 1) % X;
        out[y * N + x] += amp * mix(mix(L[r0 + i0], L[r0 + i1], wx), mix(L[r1 + i0], L[r1 + i1], wx), wy);
      }
    }
  }
  let s = 0, q = 0; for (const v of out) { s += v; q += v * v; }
  const m = s / out.length, k = 0.18 / Math.sqrt(q / out.length - m * m);
  for (let i = 0; i < out.length; i++) out[i] = clamp01(0.5 + (out[i] - m) * k);
  return out;
});
/** nearest feature point: d 0..1, id 0..1 (tileable) */
const cells = (seed: number, n: number, N: number) => once(`w|${seed}|${n}|${N}`, () => {
  const r = rng(seed), px = Float32Array.from({ length: n * n }, r), py = Float32Array.from({ length: n * n }, r), pi = Float32Array.from({ length: n * n }, r);
  const d = new Float32Array(N * N), id = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const fx = (x * n) / N, fy = (y * n) / N, cx = Math.floor(fx), cy = Math.floor(fy); let b = 9, bi = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const c = ((cy + j + n) % n) * n + ((cx + i + n) % n), q = (cx + i + px[c] - fx) ** 2 + (cy + j + py[c] - fy) ** 2;
      if (q < b) { b = q; bi = pi[c]; }
    }
    d[y * N + x] = Math.min(1, Math.sqrt(b)); id[y * N + x] = bi;
  }
  return { d, id };
});
const dataTex = (N: number, data: Uint8Array, srgb: boolean) => {
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};
type Px = { r: number; g: number; b: number; h: number; ro: number };
/** colour 0..255, height h in mm, roughness -> a standard material. tile = metres per repeat. */
const bakeSet = (key: string, N: number, tile: [number, number], relief: number, gen: (i: number, x: number, y: number, o: Px) => void) => once(`bake|${key}`, () => {
  const col = new Uint8Array(N * N * 4), nr = new Uint8Array(N * N * 4), ro = new Uint8Array(N * N * 4), h = new Float32Array(N * N), M = N - 1, o: Px = { r: 0, g: 0, b: 0, h: 0, ro: 0.8 };
  const b8 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    o.h = 0; o.ro = 0.85; gen(i, x, y, o); h[i] = o.h;
    col[i * 4] = b8(o.r); col[i * 4 + 1] = b8(o.g); col[i * 4 + 2] = b8(o.b); col[i * 4 + 3] = 255; ro[i * 4 + 1] = b8(o.ro * 255); ro[i * 4] = ro[i * 4 + 3] = 255;
  }
  const kx = (relief * N) / (2000 * tile[0]), ky = (relief * N) / (2000 * tile[1]);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const dx = (h[y * N + ((x + 1) & M)] - h[y * N + ((x - 1) & M)]) * kx, dy = (h[((y + 1) & M) * N + x] - h[((y - 1) & M) * N + x]) * ky, q = 127 / Math.hypot(dx, dy, 1);
    nr[i * 4] = 127.5 - dx * q; nr[i * 4 + 1] = 127.5 - dy * q; nr[i * 4 + 2] = 127.5 + q; nr[i * 4 + 3] = 255;
  }
  return { map: dataTex(N, col, true), normalMap: dataTex(N, nr, false), roughnessMap: dataTex(N, ro, false) };
});
/** general purpose noise texture for shaders: r broad clouds, g finer, b fine, a = smooth waves */
const noiseTex = () => once('noiseTex', () => {
  const N = 256, a = field(1, 4, 4, 5, N), b = field(2, 8, 8, 4, N), c = field(3, 32, 32, 3, N), d = field(4, 8, 8, 2, N), o = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { o[i * 4] = a[i] * 255; o[i * 4 + 1] = b[i] * 255; o[i * 4 + 2] = c[i] * 255; o[i * 4 + 3] = d[i] * 255; }
  return dataTex(N, o, false);
});

// ── stage helpers: camera range and fog that belong to the set (set while rendering, before the frame is drawn) ───────
const SceneSetup: React.FC<{ near?: number; far?: number; fog?: [THREE.Color, number, number] }> = ({ near, far, fog }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera, scene = useThree((s) => s.scene);
  if (near !== undefined) camera.near = near;
  if (far !== undefined) camera.far = far;
  camera.updateProjectionMatrix();
  if (fog) { if (scene.fog instanceof THREE.Fog) { scene.fog.color.copy(fog[0]); scene.fog.near = fog[1]; scene.fog.far = fog[2]; } else scene.fog = new THREE.Fog(fog[0].getHex(), fog[1], fog[2]); }
  return null;
};
type U = Record<string, { value: unknown }>;
const useU = <T extends Record<string, unknown>>(now: T): { [K in keyof T]: { value: T[K] } } => {
  const u = useMemo(() => Object.fromEntries(Object.entries(now).map(([k, v]) => [k, { value: v }])) as { [K in keyof T]: { value: T[K] } }, []);
  for (const k in now) u[k].value = now[k];
  return u;
};
const dirOf = (az: number, el: number): THREE.Vector3 => new THREE.Vector3(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), Math.cos(az * DEG) * Math.cos(el * DEG));

// ── sky ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
type SkyP = { t: number; radius?: number; top: THREE.Color; mid: THREE.Color; low: THREE.Color; sunDir: THREE.Vector3; sunCol: THREE.Color; /** disc and glow 0..1 */ disc?: number; glow?: number; cloud?: number; cloudCol?: THREE.Color; stars?: number };
const Sky: React.FC<SkyP> = ({ t, radius = 140, top, mid, low, sunDir, sunCol, disc = 0, glow = 0.5, cloud = 0.4, cloudCol, stars = 0 }) => {
  const u = useU({ uT: t, uTop: top, uMid: mid, uLow: low, uSun: sunDir, uSunC: sunCol, uDisc: disc, uGlow: glow, uCloud: cloud, uCloudC: cloudCol ?? sunCol, uStars: stars, uN: noiseTex() });
  const m = useMemo(() => new THREE.ShaderMaterial({
    uniforms: u as U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p; }',
    fragmentShader: `uniform float uT,uDisc,uGlow,uCloud,uStars; uniform vec3 uTop,uMid,uLow,uSun,uSunC,uCloudC; uniform sampler2D uN; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float h = max(d.y, 0.0); vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.16, h)); c = mix(c, uTop, smoothstep(0.10, 0.62, h));
        float s = max(dot(d, uSun), 0.0);
        c += uSunC * uGlow * (0.30 * pow(s, 6.0) * (1.0 - 0.6 * smoothstep(0.0, 0.5, h)) + 0.5 * pow(s, 60.0) + 1.2 * pow(s, 700.0));
        vec2 q = d.xz / (0.12 + h); vec4 n1 = texture2D(uN, q * vec2(0.035, 0.09) + uT * vec2(0.0008, 0.0002)), n2 = texture2D(uN, q * vec2(0.13, 0.3) - uT * vec2(0.0006, 0.0));
        float cl = smoothstep(0.50, 0.86, n1.r * 0.72 + n2.g * 0.36) * uCloud * smoothstep(0.015, 0.14, h);
        c = mix(c, uCloudC * (0.72 + 0.7 * pow(s, 4.0)), cl);
        c += uSunC * uDisc * 6.0 * smoothstep(0.99985, 0.99992, s);
        if (uStars > 0.0) { vec2 g = d.xz / (0.35 + h) * 90.0, f = fract(g) - 0.5, i = floor(g); float r = fract(sin(dot(i, vec2(12.99, 78.23))) * 43758.55); vec2 o = vec2(fract(r * 91.7), fract(r * 47.3)) * 0.6 - 0.3;
          c += vec3(0.8, 0.88, 1.0) * uStars * step(0.93, r) * smoothstep(0.13, 0.0, length(f - o)) * (0.5 + 0.5 * fract(r * 311.0)) * (0.8 + 0.2 * sin(uT * 3.0 + r * 90.0)) * smoothstep(0.03, 0.3, h); }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), [u]);
  return <mesh material={m} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[radius, 40, 24]} /></mesh>;
};

// ── foliage: clusters of leaves on alpha cards, shaded as one soft crown, moving and glinting with the wind ──────────
type LeafKind = 'peepal' | 'broad' | 'palm';
/** a spray of leaves on a transparent ground, colour already spread under the edges so nothing gets a dark fringe */
const leafTex = (kind: LeafKind) => once(`leaf|${kind}`, () => {
  const N = kind === 'peepal' ? 1024 : 512, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true })!, r = rng(kind === 'peepal' ? 71 : 72);
  const leaf = (x: number, y: number, L: number, a: number, k: number) => {
    g.save(); g.translate(x, y); g.rotate(a);
    const W = L * (kind === 'peepal' ? 0.44 : 0.27), hue = kind === 'peepal' ? 82 + r() * 20 : 84 + r() * 26, sat = 42 + r() * 18;
    const li = (18 + r() * 10) * k;
    g.strokeStyle = `hsl(60,30%,${li * 1.1}%)`; g.lineWidth = Math.max(1, L * 0.022); g.beginPath(); g.moveTo(0, -L * 0.32); g.quadraticCurveTo(L * 0.03, -L * 0.14, 0, 0); g.stroke();
    const path = () => {
      g.beginPath();
      if (kind === 'peepal') { g.moveTo(0, L * 0.03); g.bezierCurveTo(W * 0.5, -L * 0.1, W * 1.25, L * 0.04, W * 1.0, L * 0.34); g.bezierCurveTo(W * 0.82, L * 0.56, W * 0.18, L * 0.62, W * 0.06, L * 0.78); g.quadraticCurveTo(W * 0.02, L * 0.92, 0, L); g.quadraticCurveTo(-W * 0.04, L * 0.9, -W * 0.08, L * 0.78); g.bezierCurveTo(-W * 0.2, L * 0.62, -W * 0.84, L * 0.56, -W * 1.0, L * 0.34); g.bezierCurveTo(-W * 1.25, L * 0.04, -W * 0.5, -L * 0.1, 0, L * 0.03); }
      else { g.moveTo(0, 0); g.bezierCurveTo(W * 1.2, L * 0.2, W * 0.9, L * 0.7, 0, L); g.bezierCurveTo(-W * 0.9, L * 0.7, -W * 1.2, L * 0.2, 0, 0); }
      g.closePath();
    };
    path(); const gr = g.createLinearGradient(-W, 0, W, L * 0.4);
    gr.addColorStop(0, `hsl(${hue},${sat}%,${li * 1.22}%)`); gr.addColorStop(0.49, `hsl(${hue},${sat}%,${li}%)`); gr.addColorStop(0.51, `hsl(${hue + 4},${sat}%,${li * 0.8}%)`); gr.addColorStop(1, `hsl(${hue + 4},${sat}%,${li * 0.98}%)`);
    g.fillStyle = gr; g.fill();
    g.save(); path(); g.clip(); g.strokeStyle = `hsla(66,45%,${li * 1.9}%,0.75)`; g.lineWidth = Math.max(1, L * 0.018); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, L * 0.95); g.stroke();
    g.lineWidth = Math.max(0.6, L * 0.008); for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, L * 0.1 * i); g.quadraticCurveTo(s * W * 0.5, L * (0.1 * i + 0.02), s * W, L * (0.1 * i - 0.06)); g.stroke(); }
    g.restore(); g.restore();
  };
  // twigs from the upper middle outwards, leaves hanging from them
  const n = kind === 'peepal' ? 84 : 130, L0 = N * (kind === 'peepal' ? 0.15 : 0.15);
  g.lineCap = 'round';
  const tw = Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * TAU + r() * 0.7, l = N * (0.12 + r() * 0.27); return [N / 2 + Math.cos(a) * l, N / 2 + Math.sin(a) * l * 0.92 - N * 0.04] as const; });
  for (const [x, y] of tw) { g.strokeStyle = '#4a4030'; g.lineWidth = N * 0.006; g.beginPath(); g.moveTo(N / 2, N * 0.46); g.quadraticCurveTo((N / 2 + x) / 2, (N * 0.46 + y) / 2 - N * 0.05, x, y); g.stroke(); }
  for (let i = 0; i < n; i++) {
    const [tx, ty] = tw[i % 13], k = Math.pow(r(), 0.6), x = mix(N / 2, tx, k) + (r() - 0.5) * N * 0.24, y = mix(N * 0.46, ty, k) + (r() - 0.5) * N * 0.22;
    const L = L0 * (0.7 + r() * 0.5), q = clamp01(Math.hypot(x - N / 2, y - N / 2) / (N * 0.33));
    leaf(x, Math.min(y, N * 0.985 - L), L, kind === 'peepal' ? (r() - 0.5) * 1.3 - (x / N - 0.5) * 0.9 : r() * TAU * (x > N * 0.18 && x < N * 0.82 && y > N * 0.18 && y < N * 0.8 ? 1 : 0), 0.62 + 0.5 * (i / n) * (0.5 + 0.5 * q));
  }
  const im = g.getImageData(0, 0, N, N).data, o = new Uint8Array(N * N * 4), f = field(9, 8, 8, 2, 256);
  // spread: average colour of the picture under empty texels
  let R = 0, G = 0, B = 0, A = 0; for (let i = 0; i < im.length; i += 4) if (im[i + 3] > 200) { R += im[i]; G += im[i + 1]; B += im[i + 2]; A++; }
  R /= A; G /= A; B /= A;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const s = (y * N + x) * 4, d = ((N - 1 - y) * N + x) * 4, a = im[s + 3] / 255, w = a > 0.02 ? 1 : 0, k = 0.85 + 0.3 * f[((y >> 2) & 255) * 256 + ((x >> 2) & 255)];
    o[d] = Math.min(255, mix(R, im[s], w) * k); o[d + 1] = Math.min(255, mix(G, im[s + 1], w) * k); o[d + 2] = Math.min(255, mix(B, im[s + 2], w) * k); o[d + 3] = im[s + 3];
  }
  const tx = dataTex(N, o, true); tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping; return tx;
});

/** three crossed cards, 1 m wide, a little cupped */
const clusterGeo = () => once('clusterGeo', () => {
  const b = new Builder();
  const q = new THREE.PlaneGeometry(1, 1, 2, 2), P = q.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) P.setZ(i, -0.35 * (P.getX(i) ** 2 + P.getY(i) ** 2));
  b.add(q, [0, 0, 0.08], { rot: [-0.45, 0, 0] }).add(q, [0, 0, 0], { rot: [-0.2, TAU / 3, 0.15] }).add(q, [0, 0, 0], { rot: [-0.3, -TAU / 3, -0.2] });
  return b.geo();
});
type Spray = { p: V3; r: V3; s: number; /** direction from the crown's centre, for soft shading */ d: V3; /** colour multiplier */ c: V3 };
type FoliageP = { id: string; kind: LeafKind; sprays: () => Spray[]; t: number; wind?: number; sunDir: THREE.Vector3; /** light shining through the leaves */ through?: THREE.Color; ambient?: number; /** warm light among the leaves: world position, reach in metres, colour (black = off) */ lit?: { p: V3; reach: number; c: THREE.Color }; castShadow?: boolean; receiveShadow?: boolean; cut?: number };
const WIND = `
  vec3 wo = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float wp = dot(wo, vec3(0.61, 0.37, 0.53));
  float gust = 0.55 + 0.45 * sin(uT * 0.7 + wo.x * 0.35 + wo.z * 0.22);
  transformed += uWind * gust * (vec3(0.035, 0.012, 0.03) * sin(uT * 1.9 + wp * 3.0) + position.yxz * 0.055 * sin(uT * vec3(4.3, 5.1, 4.7) + wp * 9.0 + position.x * 5.0));`;
const Foliage: React.FC<FoliageP> = ({ id, kind, sprays, t, wind = 0.5, sunDir, through, ambient = 1, lit, castShadow, receiveShadow, cut = 0.42 }) => {
  const u = useU({ uT: t, uWind: wind, uSunW: sunDir, uThru: through ?? C3('#000000'), uAmb: ambient, uLitP: new THREE.Vector4(...(lit?.p ?? [0, 0, 0]), lit?.reach ?? 1), uLitC: lit?.c ?? C3('#000000') });
  const mesh = useMemo(() => {
    const list = once(`sprays|${id}`, sprays), g = clusterGeo().clone(), D = new Float32Array(list.length * 3), m4 = new THREE.Object3D();
    const m = new THREE.MeshStandardMaterial({ map: leafTex(kind), alphaTest: cut, side: THREE.DoubleSide, roughness: 0.62, metalness: 0, envMapIntensity: 0.55 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aDir; uniform float uT, uWind; varying vec3 vWo; varying vec3 vVW;')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(aDir + 0.9 * mat3(instanceMatrix) * position / length(instanceMatrix[0].xyz));')
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * objectNormal;')
        .replace('#include <begin_vertex>', `vec3 transformed = position;${WIND}\n vWo = wo; vVW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz - cameraPosition;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT, uWind, uAmb; uniform vec3 uSunW, uThru, uLitC; uniform vec4 uLitP; varying vec3 vWo; varying vec3 vVW; float leafPh;')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
        .replace('#include <alphatest_fragment>', `{ float w = max(0.0, log2(fwidth(vMapUv.x) * 700.0)); diffuseColor.a *= 1.0 + min(w, 6.0) * 0.1; if (diffuseColor.a < alphaTest) discard; diffuseColor.a = 1.0; }
          { vec2 lc = floor(vMapUv * 9.0); float ph = fract(sin(dot(lc + floor(vWo.xz * 7.0), vec2(12.9898, 78.233))) * 43758.5453);
            leafPh = ph; float tw = sin(uT * (3.2 + 3.0 * ph) + ph * 40.0); diffuseColor.rgb *= 1.0 + (0.10 + 0.32 * uWind) * tw * tw * tw; }`)
        .replace('#include <emissivemap_fragment>', `{ float b = max(dot(normalize(vVW), uSunW), 0.0); totalEmissiveRadiance += diffuseColor.rgb * uThru * (0.16 + 0.55 * leafPh * leafPh * leafPh + 1.0 * b * b * b + smoothstep(0.3, 0.95, normalize(vVW).y) * (0.25 + 1.5 * leafPh * leafPh)); vec3 lp = vWo - uLitP.xyz; float ld = dot(lp, lp) / (uLitP.w * uLitP.w); totalEmissiveRadiance += diffuseColor.rgb * uLitC * (0.45 + 1.1 * leafPh) / (1.0 + ld * ld * 1.6 + ld); }`)
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= uAmb;');
    };
    const im = new THREE.InstancedMesh(g, m, list.length);
    list.forEach((s, i) => { m4.position.set(...s.p); m4.rotation.set(...s.r); m4.scale.setScalar(s.s); m4.updateMatrix(); im.setMatrixAt(i, m4.matrix); im.setColorAt(i, new THREE.Color(s.c[0], s.c[1], s.c[2])); D.set(s.d, i * 3); });
    g.setAttribute('aDir', new THREE.InstancedBufferAttribute(D, 3)); g.deleteAttribute('color');
    if (castShadow) {
      const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex(kind), alphaTest: 0.86, side: THREE.DoubleSide });
      dm.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uWind;').replace('#include <begin_vertex>', `vec3 transformed = position;${WIND}`); };
      im.customDepthMaterial = dm;
    }
    im.computeBoundingSphere();
    return im;
  }, [id, kind, u, cut]);
  mesh.castShadow = !!castShadow; mesh.receiveShadow = !!receiveShadow;
  return <primitive object={mesh} />;
};
/** sprays filling lumpy crowns: blobs = [centre, radius xyz] */
const crownSprays = (blobs: { c: V3; r: V3 }[], n: number, size: [number, number], seed: number, tint: (r: () => number, out: number) => V3, centre?: V3): Spray[] => {
  const r = rng(seed), vol = blobs.map((b) => Math.pow(b.r[0] * b.r[1] * b.r[2], 2 / 3)), tot = vol.reduce((a, b) => a + b, 0), out: Spray[] = [];
  blobs.forEach((b, bi) => {
    const m = Math.round((n * vol[bi]) / tot);
    for (let i = 0; i < m; i++) {
      const y = 1 - 2 * r(), a = r() * TAU, q = Math.sqrt(1 - y * y), d: V3 = [q * Math.cos(a), y, q * Math.sin(a)], k = 0.5 + 0.5 * Math.pow(r(), 0.45);
      const p: V3 = [b.c[0] + d[0] * b.r[0] * k, b.c[1] + d[1] * b.r[1] * k, b.c[2] + d[2] * b.r[2] * k];
      const cc = centre ?? b.c, g = new THREE.Vector3(p[0] - cc[0], p[1] - cc[1], p[2] - cc[2]).normalize(), dd = new THREE.Vector3(...d).lerp(g, centre ? 0.35 : 0).normalize();
      const depth = (0.45 + 0.55 * ss(0.55, 1, k)) * (0.62 + 0.38 * ss(-0.9, 0.3, d[1])), c = tint(r, k);
      out.push({ p, r: [(r() - 0.5) * 0.9, r() * TAU, (r() - 0.5) * 0.9], s: size[0] + r() * (size[1] - size[0]), d: [dd.x, dd.y, dd.z], c: [c[0] * depth, c[1] * depth, c[2] * depth] });
    }
  });
  return out;
};
const greens = (r: () => number): V3 => { const k = 0.8 + r() * 0.45, y = r(); return [k * (0.92 + 0.34 * y), k, k * (0.86 - 0.12 * y)]; };

// ── water ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const WATER_N = `vec3 wn(vec2 p, float t){ vec4 a = texture2D(uN, p * 0.11 + t * vec2(0.012, 0.007)), b = texture2D(uN, p * 0.29 - t * vec2(0.021, -0.016)), c = texture2D(uN, p.yx * 0.83 + t * vec2(0.05, -0.043)), a2 = texture2D(uN, p * 0.11 + t * vec2(0.012, 0.007) + 0.37), b2 = texture2D(uN, p * 0.29 - t * vec2(0.021, -0.016) + 0.41), c2 = texture2D(uN, p.yx * 0.83 + t * vec2(0.05, -0.043) + 0.43);
  return vec3((a.a - 0.5) * 0.9 + (b.a - 0.5) + (c.a - 0.5) * 0.7, 0.0, (a2.a - 0.5) * 0.9 + (b2.a - 0.5) + (c2.a - 0.5) * 0.7); }`;
type WaterP = { size: [number, number]; pos: V3; t: number; deep: THREE.Color; sky: THREE.Color; sunDir: THREE.Vector3; sunCol: THREE.Color; ripple?: number; glint?: number; dim?: number; res?: number };
/** still water that mirrors the scene (one extra low-resolution pass) and breaks the mirror up with moving ripples */
const MirrorWater: React.FC<WaterP> = ({ size, pos, t, deep, sky, sunDir, sunCol, ripple = 1, glint = 1, dim = 1, res = 0.42 }) => {
  const u = useU({ uT: t, uDeep: deep, uSky: sky, uSun: sunDir, uSunC: sunCol, uRip: ripple, uGl: glint, uDim: dim, uN: noiseTex() });
  const obj = useMemo(() => {
    const r = new Reflector(new THREE.PlaneGeometry(size[0], size[1]), {
      textureWidth: Math.round(1920 * res), textureHeight: Math.round(1080 * res), clipBias: 0.002, multisample: 0,
      shader: {
        name: 'mirrorWater', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
        vertexShader: 'uniform mat4 textureMatrix; varying vec4 vM; varying vec3 vW; void main(){ vM = textureMatrix * vec4(position,1.0); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `uniform sampler2D tDiffuse, uN; uniform float uT, uRip, uGl, uDim; uniform vec3 uDeep, uSky, uSun, uSunC, color; varying vec4 vM; varying vec3 vW; ${WATER_N}
          void main(){ vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; float near = 1.0 / (1.0 + dist * 0.045);
            vec3 g = wn(vW.xz, uT) * uRip; vec3 N = normalize(vec3(g.x * 0.16 * near, 1.0, g.z * 0.16 * near));
            vec2 uv = vM.xy / vM.w + g.xz * vec2(0.028, 0.055) * near; uv = clamp(uv, 0.002, 0.998);
            vec3 R = (texture2D(tDiffuse, uv).rgb * 2.0 + texture2D(tDiffuse, clamp(uv + vec2(0.0, 0.006), 0.0, 1.0)).rgb + texture2D(tDiffuse, clamp(uv - vec2(0.0, 0.006), 0.0, 1.0)).rgb) * 0.25;
            float f = 0.05 + 0.95 * pow(1.0 - max(dot(N, V), 0.0), 3.6); f = clamp(f + 0.12, 0.0, 0.93);
            vec3 body = uDeep * (0.75 + 0.5 * texture2D(uN, vW.xz * 0.05).r) * uDim;
            vec3 c = mix(body, R + uSky * 0.03, f);
            vec3 H = normalize(V + uSun); vec3 N2 = normalize(vec3(g.x * 0.34, 1.0, g.z * 0.34)); c += uSunC * uGl * pow(max(dot(N2, H), 0.0), 420.0) * 5.0;
            gl_FragColor = vec4(c, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      },
    });
    Object.assign((r.material as THREE.ShaderMaterial).uniforms, u); r.rotation.x = -Math.PI / 2;
    return r;
  }, [size[0], size[1], res, u]);
  obj.position.set(...pos);
  return <primitive object={obj} />;
};
/** Mirror of the scene for a polished floor: returns a helper mesh that must be mounted, and patches a standard material to read it. */
const PolishedFloor: React.FC<{ size: [number, number]; y?: number; at?: [number, number]; base: () => THREE.MeshStandardMaterial; amount: number; res?: number; tile: [number, number]; blur?: number }> = ({ size, y = 0, at = [0, 0], base, amount, res = 0.4, tile, blur = 1 }) => {
  const u = useU({ uAmt: amount, uBlur: blur, uN: noiseTex() });
  const obj = useMemo(() => {
    const g = new THREE.PlaneGeometry(size[0], size[1]), uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ((uv.getX(i) - 0.5) * size[0]) / tile[0], ((uv.getY(i) - 0.5) * size[1]) / tile[1]);
    const r = new Reflector(g, { textureWidth: Math.round(1920 * res), textureHeight: Math.round(1080 * res), clipBias: 0.002, multisample: 0 });
    const old = r.material as THREE.ShaderMaterial, m = base().clone(), tm = { value: old.uniforms.textureMatrix.value }, td = { value: old.uniforms.tDiffuse.value };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u, { uTm: tm, uMir: td });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uTm; varying vec4 vMir;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMir = uTm * vec4(position, 1.0);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMir, uN; uniform float uAmt, uBlur; varying vec4 vMir;')
        .replace('#include <emissivemap_fragment>', `{ vec2 q = vMir.xy / vMir.w + (normal.xz - normalize(vNormal).xz) * 0.03; vec3 a = vec3(0.0); float w = 0.0; vec2 d = vec2(0.0016, 0.0042) * uBlur;
          for (int i = -2; i <= 2; i++) { float k = 1.0 - abs(float(i)) * 0.25; a += k * (texture2D(uMir, clamp(q + d * vec2(0.6, 1.0) * float(i), 0.001, 0.999)).rgb + texture2D(uMir, clamp(q + d * vec2(-0.6, 1.0) * float(i), 0.001, 0.999)).rgb); w += 2.0 * k; }
          float f = 0.10 + 0.90 * pow(1.0 - max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0), 3.0); totalEmissiveRadiance += a / w * f * uAmt * (1.0 - 0.6 * roughnessFactor); }`)
        .replace('#include <roughnessmap_fragment>', '').replace('#include <map_fragment>', '#include <map_fragment>\n#include <roughnessmap_fragment>');
    };
    r.material = m; r.rotation.x = -Math.PI / 2; r.receiveShadow = true;
    return r;
  }, [size[0], size[1], res, u]);
  obj.position.set(at[0], y, at[1]);
  return <primitive object={obj} />;
};

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// A. HILLS AT DAWN. The eye is at the origin's height (y about 1.7) on a near ridge and looks toward -Z. Ridge 7 is 1.4 km away.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
type Ridge = { d: number; y: number; amp: number; drop: number; depth: number; peaks: [number, number, number][] };
/** d = distance, y = mean crest height, peaks = [x, height, half-width] */
const RIDGES: Ridge[] = [
  { d: 95, y: -23, amp: 2.4, drop: 40, depth: 60, peaks: [[-58, 17, 30], [70, 11, 26]] },
  { d: 190, y: -33, amp: 5, drop: 60, depth: 95, peaks: [[88, 27, 46], [-150, 14, 50]] },
  { d: 330, y: -36, amp: 8, drop: 80, depth: 130, peaks: [[-120, 40, 70], [230, 18, 60]] },
  { d: 520, y: -28, amp: 11, drop: 95, depth: 170, peaks: [[150, 52, 105], [-340, 26, 90]] },
  { d: 760, y: -8, amp: 14, drop: 120, depth: 220, peaks: [[-260, 66, 150], [420, 50, 130]] },
  { d: 1060, y: 24, amp: 17, drop: 150, depth: 280, peaks: [[330, 78, 190], [-560, 50, 150]] },
  { d: 1420, y: 76, amp: 14, drop: 190, depth: 340, peaks: [[-205, 62, 250], [560, 34, 190], [-820, 50, 160]] },
];
const crest = (i: number, x: number) => {
  const q = RIDGES[i], w = q.d * 0.9, p = i * 2.4 + 0.7;
  let y = q.y + q.amp * (0.6 * Math.sin((x / w) * 3.1 + p) + 0.32 * Math.sin((x / w) * 7.7 + p * 2.1) + 0.2 * Math.sin((x / w) * 17.3 + p * 3.7) + 0.09 * Math.sin((x / w) * 41 + p * 1.3));
  for (const [cx, h, s] of q.peaks) { const k = (x - cx) / s; y += h / (1 + k * k * k * k * 0.6 + k * k * 0.6); }
  return y;
};
export const HILLS = {
  eye: [0, 1.7, 0] as V3,
  /** the tiny temple gateway tower on the last ridge */ tower: [-205, 175, -1420] as V3,
  /** where the sun comes up (direction as a far point) */ sun: [150, 150, -1420] as V3,
  cams: {
    wide: { pos: [0, 1.7, 0], look: [0, 6.5, -100], fov: 38 } as Cam,
    start: { pos: [-5, 1.2, 4], look: [-9, 3.5, -100], fov: 40 } as Cam,
    end: { pos: [5, 3.4, -4], look: [-4, 8.5, -100], fov: 34 } as Cam,
    /** long lens on the far ridge and the tower */ tower: { pos: [0, 2.2, 0], look: [-7, 11.4, -100], fov: 14 } as Cam,
  },
};
/** Spread this into the Stage3D that holds HillsDawn. */
export const HILLS_STAGE: Partial<Stage3DProps> = { exposure: 0.92, env: 'none', bg: '#8a7f8c', vignette: 0.4 };

const canopyTex = () => once('canopyTex', () => {
  const N = 512, w = cells(5, 20, N), w2 = cells(6, 46, N), f = field(5, 24, 24, 4, N), h = new Float32Array(N * N), o = new Uint8Array(N * N * 4), M = N - 1;
  for (let i = 0; i < N * N; i++) h[i] = Math.sqrt(Math.max(0, 1 - w.d[i] * w.d[i] * 1.5)) * (0.7 + 0.5 * w.id[i]) + 0.3 * Math.sqrt(Math.max(0, 1 - w2.d[i] * w2.d[i] * 1.4)) + 0.4 * (f[i] - 0.5);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const dx = (h[y * N + ((x + 1) & M)] - h[y * N + ((x - 1) & M)]) * 5, dy = (h[((y + 1) & M) * N + x] - h[((y - 1) & M) * N + x]) * 5, q = 1 / Math.hypot(dx, dy, 1);
    o[i * 4] = 127.5 - 127 * dx * q; o[i * 4 + 1] = 127.5 - 127 * dy * q; o[i * 4 + 2] = clamp01(h[i] / 1.5) * 255; o[i * 4 + 3] = (0.55 * w.id[i] + 0.45 * f[i]) * 255;
  }
  return dataTex(N, o, false);
});
/** a row of tree tops as an alpha strip */
const treeline = () => once('treeline', () => {
  const W = 2048, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!, r = rng(31); g.fillStyle = '#fff'; g.fillRect(0, H * 0.86, W, H);
  for (let x = 0; x < W; ) {
    const s = 12 + r() * r() * 26, y = H * 0.9 - s * (0.7 + r() * 0.75);
    for (const ox of [-W, 0, W]) for (let k = 0; k < 46; k++) { const a = r() * TAU, d = Math.sqrt(r()) * s * 0.8; g.beginPath(); g.ellipse(x + ox + Math.cos(a) * d * 1.1, y + Math.sin(a) * d * 0.75, s * (0.1 + r() * 0.22), s * (0.09 + r() * 0.17), 0, 0, TAU); g.fill(); }
    g.fillRect(x - s * 0.2, y, s * 0.4, H - y); x += s * (0.3 + r() * 0.65);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
});
const ridgeGeo = (i: number) => once(`ridge|${i}`, () => {
  const q = RIDGES[i], X = 150, V = 22, half = q.d * 1.25, F = field(20 + i, 6, 6, 4, 256), P: number[] = [], uv: number[] = [], av: number[] = [], ix: number[] = [];
  const cn = 0.1 * q.drop;
  for (let v = 0; v <= V; v++) for (let k = 0; k <= X; k++) {
    const x = (k / X * 2 - 1) * half, s = (v - 2) / (V - 2), y0 = crest(i, x), n = F[((v * 9) & 255) * 256 + ((k * 3) & 255)] - 0.5;
    const spur = Math.sin(x / (q.d * 0.11) + i * 1.7 + 2 * n) * 0.5 + Math.sin(x / (q.d * 0.043) + i) * 0.22; // spurs and gullies run down the slope
    const y = s < 0 ? y0 + s * q.drop * 0.5 : y0 - q.drop * Math.pow(s, 0.85) + cn * 2.1 * n * Math.min(1, s * 5);
    const z = -q.d + (s < 0 ? s * q.depth * 0.6 : s * q.depth * (1 + 0.35 * spur * Math.min(1, s * 3)));
    P.push(x, y, z); uv.push(x / (i < 2 ? 46 + i * 24 : q.d * 0.09 + 95), (s * Math.hypot(q.drop, q.depth)) / (i < 2 ? 46 + i * 24 : q.d * 0.09 + 95)); av.push(Math.max(0, s));
    if (v < V && k < X) { const a = v * (X + 1) + k, b = a + 1, c = a + X + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aV', new THREE.Float32BufferAttribute(av, 1)); g.setIndex(ix); g.computeVertexNormals();
  return g;
});
const crestGeo = (i: number) => once(`crest|${i}`, () => {
  const q = RIDGES[i], X = 170, half = q.d * 1.25, P: number[] = [], uv: number[] = [], ix: number[] = [], H = 9 + q.d * 0.0105, W = H * 16;
  for (let k = 0; k <= X; k++) { const x = (k / X * 2 - 1) * half, y = crest(i, x); for (const j of [0, 1]) { P.push(x, y - H * 0.16 + j * H, -q.d - 0.5); uv.push(x / W + i * 0.37, j); } if (k < X) { const a = k * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
});
const towerGeo = () => once('towerGeo', () => {
  // a plain stepped outline: storeys that taper, a barrel roof with a row of finials. No figures, no detail: it is 60 px tall at most.
  const b = new Builder(); let y = 0, w = 26, d = 17;
  b.box([0, 6, 0], [30, 14, 20]); y = 13;
  for (let i = 0; i < 7; i++) { const h = 6.4 - i * 0.45; b.box([0, y + h * 0.42, 0], [w, h * 0.84, d]); b.box([0, y + h * 0.9, 0], [w + 1.6, h * 0.2, d + 1.4]); y += h; w *= 0.885; d *= 0.87; }
  b.add(new THREE.CylinderGeometry(d * 0.62, d * 0.62, w * 1.02, 20, 1), [0, y + 1.2, 0], { rot: [0, 0, Math.PI / 2], scale: [1.15, 1, 1] });
  for (let i = -3; i <= 3; i++) b.add(new THREE.ConeGeometry(0.7, 4.2, 8), [i * w * 0.15, y + 7.6, 0]);
  return b.geo();
});

export type HillsDawnProps = { /** seconds */ t: number; /** 0 = before sunrise, 1 = the sun stands clear of the far ridge */ sun?: number; /** 0 = clear, 1 = the valleys are full of mist */ mist?: number; /** 0..1: four in the morning. Deep blue with stars; fade it 1 to 0 while `sun` rises */ night?: number; /** 0..1: a few tiny lamps far below in the valleys */ lamps?: number; /** a peepal branch close to the lens at the upper left (default on) */ branch?: boolean };
/** [ridge, x, how far down its slope 0..1] */
const VALLEY_LAMPS: [number, number, number][] = [[2, -8, 0.16], [2, 14, 0.2], [3, -96, 0.12], [3, 34, 0.16], [4, 60, 0.1], [4, -30, 0.14], [1, 26, 0.2]];
const branchGeo = () => once('hills|branch', () => new Builder().tube([[-22, 8.0, -13], [-18.5, 7.6, -13], [-15, 7.3, -13.1], [-12.2, 6.7, -12.9], [-10.2, 6.0, -13]], [0.16, 0.12, 0.08, 0.045, 0.015], 7).tube([[-16.4, 7.4, -13], [-14.6, 7.9, -12.6], [-12.6, 7.8, -12.4]], [0.07, 0.045, 0.015], 6).geo());
export const HillsDawn: React.FC<HillsDawnProps> = ({ t, sun = 0.6, mist = 0.7, night = 0, lamps = 0, branch = true }) => {
  const s = clamp01(sun), k = ss(0, 1, s), az = 180 - 9.5, el = mix(1.6, 9.4, s);
  const sd = dirOf(az, el);
  const n = clamp01(night), N = (c: THREE.Color, h: string) => c.lerp(C3(h), n);
  const warm = N(mixHex('#ff8040', '#ffb35c', k), '#6c86d8'), top = N(mixHex('#2c3c6c', '#3d78b4', k), '#050a22'), mid = N(mixHex('#8f6890', '#d9a986', k), '#101d48'), low = N(mixHex('#e08a62', '#ffbf74', k), '#26386e');
  const u = useU({
    uT: t, uMist: clamp01(mist), uSun: sd, uSunC: warm.clone().multiplyScalar(mix(0.5, 2.6, k) * (1 - 0.85 * n)), uAmb: N(mixHex('#4a5a86', '#9fb4c8', k), '#2c4080').multiplyScalar(mix(0.42, 0.62, k) * (1 - 0.35 * n)),
    uHazeC: N(mixHex('#6a6f9c', '#8fa3b8', k), '#1c2a58'), uHazeW: N(mixHex('#e08258', '#ffb768', k), '#2a3c72'), uMistC: N(mixHex('#8d88ac', '#dccbbb', k), '#42558f'), uCan: canopyTex(), uN: noiseTex(), uLine: treeline(),
  });
  const [slope, line, dome] = useMemo(() => ['', 'LINE', 'DOME'].map((kind) => new THREE.ShaderMaterial({
    uniforms: u as U, side: THREE.DoubleSide, defines: (kind ? { [kind]: '' } : {}) as Record<string, string>,
    vertexShader: `attribute float aV; varying float vV; varying vec3 vW, vNn; varying vec2 vU; void main(){ vU = uv; vNn = normal; vW = position;
      #ifdef DOME
        vW = (instanceMatrix * vec4(position, 1.0)).xyz; vNn = normalize(mat3(instanceMatrix) * normal); vU = vec2(vW.x, vW.y + vW.z * 0.6) * 0.085;
      #endif
      gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
      #if defined(LINE) || defined(DOME)
        vV = 0.0;
      #else
        vV = aV;
      #endif
      }`,
    fragmentShader: `uniform float uT, uMist; uniform vec3 uSun, uSunC, uAmb, uHazeC, uHazeW, uMistC; uniform sampler2D uCan, uN, uLine; varying float vV; varying vec3 vW, vNn; varying vec2 vU;
      void main(){ vec3 D = vW - cameraPosition; float dist = length(D); D /= dist; vec3 N; vec4 c; float up;
        #ifdef LINE
          float al = texture2D(uLine, vU).a; if (al < 0.4) discard; c = texture2D(uCan, vU * vec2(2.0, 0.12)); N = normalize(vec3((c.x - 0.5) * 1.4, 0.55 + vU.y * 0.9, 0.6)); up = smoothstep(0.15, 0.8, vU.y); c.b = 0.35 + 0.5 * vU.y;
        #else
          c = texture2D(uCan, vU); vec4 c2 = texture2D(uCan, vU * 2.63 + 0.31); vec2 b = (c.xy - 0.5) * 2.0 + (c2.xy - 0.5) * 0.9; N = normalize(normalize(vNn) + vec3(b.x, 0.0, -b.y) * 0.85 + vec3(0.0, b.y * 0.35, 0.0)); up = 0.0; c.b = c.b * 0.75 + c2.b * 0.3;
        #endif
        float ao = 0.25 + 0.95 * c.b, nearK = smoothstep(90.0, 330.0, dist);
        #ifdef DOME
          { vec4 e = texture2D(uCan, vU * 1.7 + 0.13); if (dot(normalize(vNn), -D) < 0.62 * (1.0 - e.b) + 0.08) discard; }
          ao *= 0.30 + 0.85 * smoothstep(-0.7, 0.8, normalize(vNn).y);
        #endif
        vec4 br = texture2D(uN, vW.xz * 0.0021 + 0.2);
        vec3 alb = mix(vec3(0.045, 0.085, 0.03), vec3(0.14, 0.17, 0.05), c.a * 0.7 + 0.45 * (br.r - 0.4));
        float df = max(dot(N, uSun) * 0.8 + 0.2, 0.0), rim = pow(max(dot(D, uSun), 0.0), 5.0);
        vec3 col = alb * ao * (uAmb * (0.55 + 0.75 * N.y) * 1.5 + uSunC * (df * 0.95 + rim * (0.35 * c.b * (0.3 + 0.7 * nearK) + 0.9 * up)));
        float s = pow(max(dot(normalize(vec3(D.x, D.y * 0.5, D.z)), normalize(vec3(uSun.x, 0.0, uSun.z))), 0.0), 26.0);
        vec3 hz = mix(uHazeC, uHazeW, 0.25 + 0.75 * s); float f = 1.0 - exp(-pow(dist / 900.0, 1.15) * (0.75 + 0.6 * uMist)); col = mix(col, hz, f);
        float n = texture2D(uN, vec2(vW.x / (dist * 0.9) + uT * 0.006, vV * 0.7 + dist * 0.013 - uT * 0.002)).r * 0.65 + texture2D(uN, vec2(vW.x / (dist * 0.33) - uT * 0.009, vV * 1.9 + dist * 0.031)).g * 0.35;
        float m = smoothstep(0.16, 0.72, vV + (n - 0.5) * 0.7) * smoothstep(100.0, 420.0, dist); col = mix(col, mix(uMistC, uHazeW, s * 0.55), clamp(m * uMist * 1.08, 0.0, 0.97));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })), [u]);
  const wisp = useMemo(() => new THREE.ShaderMaterial({
    uniforms: u as U, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uMist; uniform vec3 uSun, uMistC, uHazeW; uniform sampler2D uN; varying vec2 vU; varying vec3 vW;
      void main(){ vec3 D = normalize(vW - cameraPosition); float s = pow(max(dot(normalize(vec3(D.x, 0.0, D.z)), normalize(vec3(uSun.x, 0.0, uSun.z))), 0.0), 26.0); float k = vW.z * 0.0137;
        float n = texture2D(uN, vec2(vU.x * 2.1 + uT * 0.0045 + k, vU.y * 0.5 + k)).r * 0.6 + texture2D(uN, vec2(vU.x * 5.3 - uT * 0.007, vU.y * 1.1 + k * 2.0)).g * 0.4;
        float a = smoothstep(0.42, 0.85, n + 0.22 * (1.0 - vU.y)) * smoothstep(0.0, 0.3, vU.y) * smoothstep(1.0, 0.45, vU.y) * uMist * 0.62;
        gl_FragColor = vec4(mix(uMistC, uHazeW, s * 0.6), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), [u]);
  // near trees: real leaf sprays on the two nearest crests
  const trees = once('hills|trees', () => {
    const r = rng(12), sprays: Spray[] = [], domes: Copy[] = [];
    for (const [ri, n, sp] of [[0, 420, 100], [1, 330, 180]] as const) for (let i = 0; i < n; i++) {
      const x = ((i + r() * 0.9) / n * 2 - 1) * sp, dz = i % 3 ? r() * (ri ? 34 : 40) : r() * 3, q = RIDGES[ri], y = crest(ri, x) - q.drop * Math.pow(dz / q.depth, 0.85) * 0.95;
      const R = (ri ? 4.2 : 3.1) * (0.65 + r() * r() * 1.1), c: V3 = [x, y + R * 0.35, -q.d + dz];
      domes.push({ p: c, r: [0, r() * TAU, 0], s: [R * 0.92, R * (0.72 + r() * 0.2), R * 0.92] });
    }
    // a branch close to the lens, upper left, for depth
    for (let i = 0; i < 46; i++) { const k = i / 45, g = greens(r), x = -21 + k * 11, y = 7.5 - k * 1.5 + 0.8 * Math.sin(k * 3) + (r() - 0.5) * 1.5 * (1 - 0.55 * k), dk = 0.4 + r() * 0.4; sprays.push({ p: [x, y, -13 + (r() - 0.5) * 1.6], r: [(r() - 0.5) * 0.8, r() * TAU, (r() - 0.5) * 0.8], s: 0.75 + r() * 0.5, d: [0.1 * (r() - 0.5), 0.5, -0.5 + r()], c: [g[0] * dk, g[1] * dk, g[2] * dk] }); }
    return { sprays, domes };
  });
  const domeGeo = once('hills|dome', () => {
    const g = new THREE.IcosahedronGeometry(1, 4), P = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 0.9 + 0.09 * Math.sin(x * 7 + 1) * Math.sin(y * 8 + 2) + 0.09 * Math.sin(z * 9 + x * 4) * Math.sin(y * 5 - z * 3); P.setXYZ(i, x * k, y * k, z * k); }
    g.setAttribute('normal', P.clone()); return g;
  });
  const birds = useMemo(() => new THREE.MeshBasicMaterial({ color: '#2c2836', side: THREE.DoubleSide, fog: false }), []);
  const wing = once('wing', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.22, 0, 0, -0.2, 0.75, 0, 0.02, 0.75, 0, 0.02, 0, 0, -0.2, 1.5, 0, -0.25], 3)); return g; });
  const T = HILLS.tower, lit = mix(1, 0.55, k);
  return (
    <>
      <SceneSetup near={0.3} far={4200} fog={[N(mixHex('#6f6c92', '#c9a888', k), '#141f44'), 30, 620]} />
      <Sky t={t} radius={3800} top={top} mid={mid} low={low} sunDir={sd} sunCol={warm.clone().multiplyScalar(mix(0.7, 1.15, k))} disc={ss(0.05, 0.3, s) * (1 - n)} glow={mix(0.7, 1.0, k) * (1 - 0.6 * n)} cloud={0.55 * (1 - 0.4 * n)} cloudCol={N(mixHex('#d08a86', '#ffe2bd', k), '#2c3a6c')} stars={ss(0.3, 1, n)} />
      <hemisphereLight args={[mixHex('#8b93c0', '#cfdcec', k), C3('#3c3a2a'), mix(0.9, 1.5, k) * (1 - 0.88 * n)]} />
      <directionalLight position={[sd.x * 100, sd.y * 100, sd.z * 100]} color={warm} intensity={mix(0.3, 1.0, k) * (1 - 0.9 * n)} />
      {RIDGES.map((q, i) => (
        <React.Fragment key={i}>
          <mesh geometry={ridgeGeo(i)} material={slope} frustumCulled={false} />
          <mesh geometry={crestGeo(i)} material={line} frustumCulled={false} />
          {i > 0 && <mesh material={wisp} position={[0, crest(i, 0) - q.drop * 0.25 + 8, -q.d + q.depth * 0.75]} scale={[q.d * 2.6, q.drop * 0.95, 1]} renderOrder={10 - i}><planeGeometry args={[1, 1]} /></mesh>}
        </React.Fragment>
      ))}
      <Copies geometry={domeGeo} material={dome} items={trees.domes} />
      {branch && <mesh geometry={branchGeo()} material={flat('#2a221a', { envMapIntensity: 0 })} />}
      {branch && <Foliage id="hills" kind="peepal" sprays={() => trees.sprays} t={t} wind={0.35} sunDir={sd} ambient={1.9} through={warm.clone().multiplyScalar(mix(0.5, 1.8, k))} />}
      <group position={[T[0], crest(6, T[0]) + 7, T[2] - 9]}>
        <mesh geometry={towerGeo()} scale={0.95}><meshBasicMaterial color={N(mixHex('#5b4a5e', '#b78a62', k), '#3a3350')} fog={false} /></mesh>
        {[8, 20, 27, 33, 38.5, 43.5, 48, 52].map((y, i) => <Glow key={i} pos={[0, y * 0.95, 12]} size={16 - i * 1.1} color="#ffc46a" opacity={0.5 * lit * flicker(t, 0.12, i)} />)}
        <Glow pos={[0, 26, 14]} size={130} color="#ffb050" opacity={0.4 * lit} />
      </group>
      {lamps > 0 && VALLEY_LAMPS.map(([ri, x, s0], i) => { const q = RIDGES[ri], y = crest(ri, x) - q.drop * Math.pow(s0, 0.85) + q.d * 0.02, z = -q.d + s0 * q.depth + 12; return <React.Fragment key={i}><Glow pos={[x, y, z]} size={q.d * 0.028} color="#ffb050" opacity={0.55 * lamps * flicker(t, 0.1, i)} /><Glow pos={[x, y, z]} size={q.d * 0.0075} color="#ffe6b4" opacity={lamps * flicker(t, 0.14, i)} /></React.Fragment>; })}
      {n < 0.5 && Array.from({ length: 7 }, (_, i) => {
        const x = -8 + i * 3.1 + t * 2.2 + Math.sin(i * 2.1) * 2.4, y = 30 + Math.abs(i - 2.4) * -1.1 + Math.sin(t * 0.5 + i) * 0.5, z = -170 - (i % 3) * 4, f = Math.sin(t * 6.5 + i * 1.3) * 0.5 + 0.12;
        return <group key={i} position={[x, y, z]} rotation={[0.25, -0.15, 0]} scale={0.95}><mesh geometry={wing} material={birds} rotation={[0, 0, f]} /><mesh geometry={wing} material={birds} rotation={[0, 0, -f]} scale={[-1, 1, 1]} /></group>;
      })}
    </>
  );
};

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// B. TREE AND TANK. Metres. The tank's centre is the origin; the WEST bank is -X; paving is y = 0; water is y = -1.25.
// The tree stands on a square platform at x = -17.5. North is -Z.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const TANK = 9.6, WATER_Y = -1.25, TX = -17.5, PH = 1.05, PR = 3.0;
export const TREE_TANK = {
  /** middle of the free front edge of the platform top: the deed and a lamp sit here (the trunk is behind, at x -17.5) */ platformTop: [TX + 2.4, PH + 0.004, 0.82] as V3,
  /** the same surface, left and right of it */ platformLeft: [TX + 2.2, PH, 1.9] as V3, platformRight: [TX + 2.2, PH, -1.2] as V3,
  /** paving between the platform and the water */ bank: [-12.2, 0, 1.0] as V3,
  /** the oil lamp's flame in its niche */ nicheFlame: [TX + PR + 0.02, 0.56, 0] as V3,
  trunk: [TX, 2.6, 0] as V3, crown: [TX, 9.5, 0] as V3, pavilion: [0, 1.2, 0] as V3, waterY: WATER_Y,
  cams: {
    /** across the water from the east steps */ wide: { pos: [12.2, 1.7, 8.6], look: [-9, 3.5, -0.3], fov: 40 } as Cam,
    wideEnd: { pos: [9.9, 1.3, 10.4], look: [-11, 3.9, 0.2], fov: 38 } as Cam,
    /** under the crown, looking up through the leaves */ under: { pos: [-12.4, 1.35, 2.7], look: [-17.2, 6.4, -0.4], fov: 52 } as Cam,
    /** the platform top and the lamp niche */ close: { pos: [-12.5, 2.15, 2.5], look: [-15.6, 1.02, 0.35], fov: 34 } as Cam,
  },
};
export type TankTime = 'dawn' | 'day' | 'night';
/** Spread this into the Stage3D that holds TreeTank: <Stage3D shadows {...treeTankStage('dawn')} cam=...>. Do not pass fog. */
export const treeTankStage = (time: TankTime = 'dawn'): Partial<Stage3DProps> => (time === 'night' ? { exposure: 1.25, env: 'lamp', envIntensity: 0.22, bg: '#0a1020', vignette: 0.5 } : time === 'day' ? { exposure: 0.82, env: 'day', envIntensity: 0.55, bg: '#c9dcea', vignette: 0.3 } : { exposure: 0.95, env: 'day', envIntensity: 0.38, bg: '#e8c9a8', vignette: 0.4 });

/** pale grey granite for the outdoor stone (the base stone is browner) */
const outStone = () => vmat('stoneBlock', '#fcfcfa', { rough: 1.05 });
const greyCol = (r: () => number, lo = 0.8, hi = 1.15): V3 => { const k = lo + r() * (hi - lo), w = r() * 0.16; return [k * (0.94 + w * 0.5), k * (1.2 + w * 0.2), k * (1.52 - w)]; };
/** rows of slabs or blocks filling a rectangle on top of y */
const slabField = (b: Builder, x0: number, x1: number, z0: number, z1: number, y: number, th: number, w: number, len: [number, number], seed: number, along: 'x' | 'z' = 'x', lo = 0.8, hi = 1.12) => {
  const r = rng(seed), [a0, a1, c0, c1] = along === 'x' ? [x0, x1, z0, z1] : [z0, z1, x0, x1], n = Math.max(1, Math.round((c1 - c0) / w)), W = (c1 - c0) / n;
  for (let i = 0; i < n; i++) for (let u = a0; u < a1 - 1e-4; ) {
    let l = len[0] + r() * (len[1] - len[0]); if (u === a0) l *= 0.4 + 0.6 * r(); if (a1 - u - l < len[0] * 0.5) l = a1 - u;
    const c: V3 = along === 'x' ? [u + l / 2, y - th / 2 - r() * 0.006, c0 + (i + 0.5) * W] : [c0 + (i + 0.5) * W, y - th / 2 - r() * 0.006, u + l / 2];
    b.box(c, along === 'x' ? [l - 0.012, th, W - 0.012] : [W - 0.012, th, l - 0.012], { ch: 0.014, col: greyCol(r, lo, hi), seed: 1 + Math.floor(r() * 1e6) }); u += l;
  }
};
const tankGeo = () => once('tank|stone', () => {
  // the lowest visible steps are darker and greener where the water has stood
  const wet: ColFn = (x, y, z) => { const inside = Math.max(Math.abs(x), Math.abs(z)) < TANK + 0.1 && y < -0.05; if (!inside) return [1, 1, 1]; const k = ss(WATER_Y + 0.55, WATER_Y + 0.05, y); return [mix(1, 0.42, k), mix(1, 0.47, k), mix(1, 0.34, k)]; };
  const b = new Builder([1.8, 1.8], wet), N = 6, tread = 0.42, rise = 0.27;
  for (let i = 0; i < N; i++) { // steps go down and inwards on all four sides
    const o = TANK - i * tread, y = -i * rise, in0 = o - tread;
    for (const s of [-1, 1]) {
      const [a, c] = s < 0 ? [-o, -in0] : [in0, o];
      slabField(b, -o, o, a, c, y, rise + 0.12, tread, [0.9, 1.9], 10 + i * 4 + s, 'x');
      slabField(b, a, c, -in0, in0, y, rise + 0.12, tread, [0.9, 1.9], 50 + i * 4 + s, 'z');
    }
  }
  // paving round the tank, kerb, and the west terrace
  slabField(b, -TANK - 14, -TANK, -14, 14, -0.02, 0.2, 0.95, [0.9, 1.7], 200, 'z', 0.72, 1.02);
  slabField(b, TANK, TANK + 7, -14, 14, -0.02, 0.2, 0.95, [0.9, 1.7], 201, 'z', 0.72, 1.02);
  slabField(b, -TANK, TANK, TANK, 14, -0.02, 0.2, 0.95, [0.9, 1.7], 202, 'x', 0.72, 1.02);
  slabField(b, -TANK, TANK, -14, -TANK, -0.02, 0.2, 0.95, [0.9, 1.7], 203, 'x', 0.72, 1.02);
  for (const s of [-1, 1]) { slabField(b, -TANK - 0.22, TANK + 0.22, s * TANK - 0.2, s * TANK + 0.2, 0.1, 0.2, 0.4, [1.2, 2.2], 210 + s, 'x', 0.95, 1.2); slabField(b, s * TANK - 0.2, s * TANK + 0.2, -TANK + 0.2, TANK - 0.2, 0.1, 0.2, 0.4, [1.2, 2.2], 215 + s, 'z', 0.95, 1.2); }
  return b.geo();
});
const pavilionGeo = () => once('tank|pav', () => {
  const b = new Builder([1.8, 1.8], (x, y) => { const k = ss(WATER_Y + 0.3, WATER_Y, y); return [mix(1, 0.45, k), mix(1, 0.5, k), mix(1, 0.4, k)]; }), r = rng(77), c = () => greyCol(r, 0.95, 1.2);
  // moulded plinth standing in the water
  let y = WATER_Y - 0.6; for (const [h, w] of [[0.85, 4.5], [0.12, 4.75], [0.3, 4.3], [0.12, 4.55], [0.1, 4.75]]) { b.box([0, y + h / 2, 0], [w, h, w], { ch: 0.03, col: c(), seed: Math.floor(r() * 1e5) + 1 }); y += h; }
  const y0 = y; // floor
  for (const px of [-1, 1]) for (const pz of [-1, 1]) for (const [qx, qz] of [[1.75, 1.75], [0.62, 1.75], [1.75, 0.62]]) {
    const x = px * qx, z = pz * qz; b.box([x, y0 + 0.16, z], [0.36, 0.32, 0.36], { ch: 0.02, col: c(), seed: 3 }); b.add(new THREE.CylinderGeometry(0.125, 0.14, 1.75, 8), [x, y0 + 1.18, z], { rot: [0, Math.PI / 8, 0], col: c() });
    b.box([x, y0 + 1.05, z], [0.28, 0.26, 0.28], { ch: 0.03, col: c(), seed: 9 }); b.box([x, y0 + 2.12, z], [0.34, 0.16, 0.34], { ch: 0.03, col: c(), seed: 5 }); b.box([x, y0 + 2.27, z], [0.62, 0.14, 0.62], { ch: 0.04, col: c(), seed: 6 });
  }
  y = y0 + 2.34; b.box([0, y + 0.14, 0], [4.1, 0.28, 4.1], { ch: 0.02, col: c(), seed: 21 }); y += 0.28;
  // drip eave: a thin sloping skirt
  const eave = new THREE.CylinderGeometry(2.55, 3.42, 0.34, 4, 1); b.add(eave, [0, y - 0.05, 0], { rot: [0, Math.PI / 4, 0], col: c() });
  y += 0.12; // three receding storeys and a plain dome with a finial: no figures
  for (const [w, h] of [[3.5, 0.42], [2.7, 0.4], [2.0, 0.36]]) { b.box([0, y + h * 0.4, 0], [w * 0.9, h * 0.8, w * 0.9], { ch: 0.02, col: c(), seed: 31 }); b.box([0, y + h * 0.9, 0], [w, h * 0.24, w], { ch: 0.05, col: c(), seed: 33 });
    for (const s of [-1, 1]) for (const q of [-0.36, 0, 0.36]) { b.add(new THREE.SphereGeometry(0.17, 12, 8), [q * w, y + h * 1.06, s * w * 0.42], { scale: [1.2, 1, 0.8], col: c() }); b.add(new THREE.SphereGeometry(0.17, 12, 8), [s * w * 0.42, y + h * 1.06, q * w], { scale: [0.8, 1, 1.2], col: c() }); } y += h; }
  b.add(new THREE.CylinderGeometry(0.62, 0.7, 0.3, 8), [0, y + 0.14, 0], { col: c() });
  b.add(new THREE.LatheGeometry([[0.6, 0], [0.74, 0.1], [0.76, 0.26], [0.66, 0.5], [0.42, 0.74], [0.16, 0.88], [0.0, 0.92]].map(([q, w]) => new THREE.Vector2(q, w)), 32), [0, y + 0.28, 0], { col: c(), uv: 0.4 });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; b.add(new THREE.SphereGeometry(0.13, 8, 6), [Math.cos(a) * 0.7, y + 0.33, Math.sin(a) * 0.7], { scale: [1, 1.3, 1], col: c(), uv: 0.2 }); }
  return b.geo();
});
const PAV_TOP = 3.98;
const platformGeo = () => once('tank|plat', () => {
  const b = new Builder([1.8, 1.8], (x, y, z) => { const k = ss(0.3, 0, y) * 0.35 + 0.12 * Math.sin(x * 3 + z * 2) * Math.sin(y * 7 + x); return [1 - k, 1 - k * 0.92, 1 - k]; }), r = rng(41), c = (lo = 0.85, hi = 1.15) => greyCol(r, lo, hi);
  const R = PR, nz = 0.24; // niche half width
  const course = (y0: number, y1: number, half: number, th: number, niche: boolean) => {
    for (const s of [-1, 1]) for (const ax of [0, 1]) {
      let u = -half + (ax ? th : 0); const end = half - (ax ? th : 0);
      while (u < end - 1e-3) {
        let l = 0.62 + r() * 0.5; if (end - u - l < 0.35) l = end - u;
        let a = u, e = u + l; u = e;
        if (niche && ax === 1 && s === 1) { if (a >= -nz && e <= nz) continue; if (a < -nz && e > -nz) e = Math.min(e, -nz); if (e > nz && a < nz) { if (a < -nz) { const cc: V3 = [half - th / 2, (y0 + y1) / 2, (a - nz) / 2]; b.box(cc, [th, y1 - y0 - 0.01, -nz - a - 0.01], { ch: 0.016, col: c(), seed: 5 }); } a = nz; } if (e - a < 0.02) continue; }
        const o = half - th / 2 - r() * 0.006, m = (a + e) / 2;
        b.box(ax ? [s * o, (y0 + y1) / 2, m] : [m, (y0 + y1) / 2, s * o], ax ? [th, y1 - y0 - 0.01, e - a - 0.01] : [e - a - 0.01, y1 - y0 - 0.01, th], { ch: 0.016, col: c(), seed: 1 + Math.floor(r() * 1e6) });
      }
    }
  };
  course(0, 0.2, R + 0.14, 0.5, false); course(0.2, 0.32, R + 0.05, 0.5, false); course(0.32, 0.62, R - 0.02, 0.34, true); course(0.62, 0.86, R - 0.02, 0.34, true);
  course(0.86, PH, R + 0.09, 0.62, false);
  b.box([0, 0.5, 0], [R * 2 - 0.9, 1.0, R * 2 - 0.9], { col: [0.4, 0.45, 0.5] });
  // niche: back, a small arch block and a sill
  b.box([R - 0.38, 0.6, 0], [0.1, 0.56, 0.6], { col: [0.5, 0.52, 0.52] }); b.box([R + 0.02, 0.33, 0], [0.2, 0.05, 0.62], { ch: 0.012, col: c(1, 1.2), seed: 8 });
  for (const s of [-1, 1]) b.box([R + 0.0, 0.59, s * (nz + 0.045)], [0.1, 0.5, 0.09], { ch: 0.014, col: c(1, 1.2), seed: 9 });
  b.box([R + 0.01, 0.875, 0], [0.13, 0.08, 0.72], { ch: 0.02, col: c(1, 1.2), seed: 12 });
  slabField(b, -R + 0.5, R - 0.5, -R + 0.5, R - 0.5, PH - 0.012, 0.1, 0.72, [0.6, 1.1], 66, 'z', 0.78, 1.0);
  return b.geo();
});
const barkMat = () => once('bark', () => {
  const N = 512, a = field(41, 6, 3, 5, N), b = field(42, 24, 6, 4, N), f = field(43, 32, 32, 3, N), l = field(44, 5, 5, 4, N);
  const m = new THREE.MeshStandardMaterial({ ...bakeSet('bark', N, [1.6, 1.6], 1.5, (i, x, y, o) => {
    const fur = Math.pow(1 - Math.abs(2 * b[i] - 1), 5), k = 0.74 + 0.34 * a[i] + 0.16 * f[i] - 0.17 * fur, li = ss(0.62, 0.78, l[i]);
    o.r = mix(142, 168, li) * k; o.g = mix(134, 168, li) * k; o.b = mix(124, 152, li) * k; o.h = -fur * 7 + a[i] * 16 + f[i] * 2.4; o.ro = 0.95;
  }), normalScale: new THREE.Vector2(1.1, 1.1), vertexColors: true, envMapIntensity: 0.6 }); return m;
});
/** trunk, roots and limbs of the peepal; also tells the leaves where the limbs end */
const treeShape = () => once('tank|tree', () => {
  const b = new Builder([1.6, 1.6], (x, y, z) => { const k = 0.72 + 0.28 * ss(0.0, 1.4, y); const m = (0.9 + 0.1 * Math.sin(x * 5 + z * 7 + y * 3)) * mix(1, 0.4, ss(4.6, 8.2, y)); /* the limbs go up into the shade of the leaves */ return [k * m, k * m, k * m]; }), r = rng(18), tips: V3[] = [];
  // main stem: several stems grown together, so the section is lobed
  // (many rings, so the lobes flow; the stem narrows early and hands over to the limbs, which leave no flat shard at the fork)
  const K: [number, V3, number, number][] = [[0, [0, -0.1, 0], 1.45, 0.34], [1, [0, 0.25, 0], 1.12, 0.27], [2, [0.02, 0.7, 0.02], 0.9, 0.19], [3, [0.08, 1.5, 0.05], 0.8, 0.13], [4, [0.12, 2.2, 0], 0.76, 0.1], [5, [0.06, 2.8, -0.05], 0.66, 0.1], [6, [0.03, 3.3, -0.08], 0.46, 0.1], [7, [0, 3.8, -0.1], 0.22, 0.08], [8, [0, 4.2, -0.1], 0.03, 0]];
  const curve = new THREE.CatmullRomCurve3(K.map((k) => new THREE.Vector3(...k[1])), false, 'centripetal'), NR = 40, at = (u: number, c: 2 | 3) => { const q = Math.min(7.999, u * 8), n = Math.floor(q), f = ss(0, 1, q - n) * 0.5 + (q - n) * 0.5; return mix(K[n][c], K[n + 1][c], f); };
  const pts: V3[] = [], rad: number[] = []; for (let i = 0; i <= NR; i++) { const p = curve.getPoint(i / NR); pts.push([p.x, p.y, p.z]); rad.push(at(i / NR, 2)); }
  b.tube(pts, rad, 48, { flute: (a, i) => { const f = at(i / NR, 3), w = (i / NR) * 8; return 1 + f * (0.62 * Math.cos(5 * a + 0.5 + w * 0.12) + 0.42 * Math.cos(8 * a + 1.7 - w * 0.1) + 0.2 * Math.cos(13 * a)); } });
  // roots running over the platform
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + r() * 0.4, L = 1.5 + r() * 0.85, w = 0.4 * (r() - 0.5); b.tube([0.25, 0.8, 1.35, L, L + 0.35].map((d, k): V3 => [Math.cos(a + w * k * 0.5) * d, [0.95, 0.46, 0.13, 0.03, -0.09][k], Math.sin(a + w * k * 0.5) * d]), [0.3, 0.21, 0.13, 0.08, 0.03].map((q) => q * (0.8 + r() * 0.4)), 9); }
  // a few old aerial stems hugging the trunk
  for (let i = 0; i < 6; i++) { const a = r() * TAU, q = 0.8; b.tube([-0.15, 0.35, 1.1, 2.1, 3.1, 3.9].map((y, k): V3 => [Math.cos(a + k * 0.2) * [1.25, 1.0, 0.82, 0.76, 0.74, 0.5][k], y, Math.sin(a + k * 0.2) * [1.25, 1.0, 0.82, 0.76, 0.74, 0.5][k]]), [0.12, 0.085, 0.07, 0.065, 0.06, 0.03], 8); }
  const grow = (p: THREE.Vector3, d: THREE.Vector3, len: number, rad0: number, lvl: number) => {
    const P: V3[] = [[p.x, p.y, p.z]], R = [rad0], q = p.clone(), dd = d.clone(), n = 5;
    const h = new THREE.Vector3(d.x, 0, d.z).normalize(), lead: V3[] = [[h.x * 0.26, 0.9, h.z * 0.26], [h.x * 0.36, 1.6, h.z * 0.36], [h.x * 0.45, 2.25, h.z * 0.45]]; // limbs grow out of the stem as ribs
    for (let i = 1; i <= n; i++) { dd.x += (r() - 0.5) * 0.34; dd.z += (r() - 0.5) * 0.34; dd.y += (r() - 0.42) * 0.2 - (lvl > 1 ? 0.05 : 0); dd.normalize(); q.addScaledVector(dd, len / n); P.push([q.x, q.y, q.z]); R.push(rad0 * mix(1, lvl === 0 ? 0.42 : 0.3, i / n)); }
    if (lvl === 0) { R[0] *= 1.12; R[1] *= 1.05; }
    b.tube(lvl === 0 ? [...lead, ...P] : P, lvl === 0 ? [rad0 * 0.8, rad0 * 1.05, rad0 * 1.12, ...R] : R, lvl === 0 ? 14 : lvl === 1 ? 8 : 5, lvl === 0 ? { flute: (a) => 1 + 0.08 * Math.cos(4 * a + 1) } : {});
    if (lvl >= 1) tips.push(P[3], P[5]);
    if (lvl < 3) { const kids = [4, 3, 3][lvl]; if (lvl < 2) grow(q.clone(), dd.clone(), len * 0.62, R[n] * 0.98, lvl + 1); for (let i = 0; i < kids; i++) { const k = 1.7 + ((i * 1.3) % 3.4), j = Math.min(4, Math.floor(k)), s = new THREE.Vector3(...P[j]).lerp(new THREE.Vector3(...P[j + 1]), k - j), a = i * 2.4 + r() * 1.2, up = new THREE.Vector3(Math.cos(a), 0.25 + r() * 0.5, Math.sin(a)); grow(s, dd.clone().multiplyScalar(0.65).add(up.multiplyScalar(0.8)).normalize(), len * (0.6 + r() * 0.16), R[j] * 0.62, lvl + 1); } }
  };
  const limbs: [number, number, number, number][] = [[0.2, 0.62, 4.6, 0.42], [1.35, 0.5, 4.4, 0.36], [2.45, 0.75, 4.5, 0.4], [3.5, 0.48, 4.6, 0.38], [4.55, 0.7, 4.5, 0.4], [5.5, 0.52, 4.3, 0.34], [0.9, 1.7, 4.2, 0.44]];
  for (const [a, e, l, q] of limbs) grow(new THREE.Vector3(Math.cos(a) * 0.52, 2.75 + r() * 0.4, Math.sin(a) * 0.52), new THREE.Vector3(Math.cos(a), e, Math.sin(a)).normalize(), l, q, 0);
  return { geo: b.geo(), tips };
});
const treeSprays = (): Spray[] => {
  const { tips } = treeShape(), r = rng(91), out: Spray[] = [], c0: V3 = [0, 6.6, 0];
  for (const p of tips) for (let k = 0; k < 13; k++) {
    const q: V3 = [p[0] + (r() - 0.5) * 2.1, p[1] + (r() - 0.45) * 1.5, p[2] + (r() - 0.5) * 2.1], d = new THREE.Vector3(q[0] - c0[0], (q[1] - c0[1]) * 1.25, q[2] - c0[2]), R = d.length(); d.normalize();
    // the inside of the crown is open: from below the limbs are seen until they thin out, then the leaves take them in
    const hr = Math.hypot(q[0], q[2]), ceil = mix(7.3, 4.0, ss(2.2, 6.6, hr)); if (q[1] < ceil + r() * r() * 2.4) continue;
    const g = greens(r), deep = 0.42 + 0.58 * ss(2.2, 6.2, R), low = 0.62 + 0.38 * ss(4.5, 8, q[1]), m = deep * low * 1.05;
    out.push({ p: q, r: [(r() - 0.5) * 0.7, r() * TAU, (r() - 0.5) * 0.7], s: 0.7 + r() * 0.45, d: [d.x + (r() - 0.5) * 0.5, d.y + 0.15 + (r() - 0.5) * 0.4, d.z + (r() - 0.5) * 0.5], c: [g[0] * m, g[1] * m, g[2] * m] });
  }
  return out;
};
/** single modelled heart leaves with a long drip tip, for the near fringe of the crown and the fallen ones */
const heartGeo = () => once('heart', () => {
  const s = new THREE.Shape(); s.moveTo(0, 0.1); s.bezierCurveTo(0.22, -0.04, 0.55, 0.1, 0.45, 0.4); s.bezierCurveTo(0.36, 0.62, 0.08, 0.68, 0.03, 0.82); s.quadraticCurveTo(0.012, 0.94, 0, 1.08); s.quadraticCurveTo(-0.012, 0.94, -0.03, 0.82); s.bezierCurveTo(-0.08, 0.68, -0.36, 0.62, -0.45, 0.4); s.bezierCurveTo(-0.55, 0.1, -0.22, -0.04, 0, 0.1);
  const g = new THREE.ShapeGeometry(s, 5), P = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setXYZ(i, x, -y, 0.22 * Math.abs(x) - 0.16 * y * y); } g.computeVertexNormals(); return g;
});
const heartMat = () => once('heartMat', () => { const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, side: THREE.DoubleSide, envMapIntensity: 0.8 }); return m; });
const HangingLeaves: React.FC<{ t: number; wind: number; warm: number; dim: number }> = ({ t, wind, warm, dim }) => {
  const base = once('hang', () => { const r = rng(5), l = treeSprays().filter((s) => s.p[0] > 0.8 && s.p[1] < 6.4).slice(0, 420); return l.map((s) => ({ p: [s.p[0] + (r() - 0.5), s.p[1] - 0.45 - r() * 0.4, s.p[2] + (r() - 0.5)] as V3, a: r() * TAU, ph: r() * 40, s: 0.13 + r() * 0.05, g: greens(r) })); });
  const im = useMemo(() => { const m = new THREE.InstancedMesh(heartGeo(), new THREE.MeshStandardMaterial({ roughness: 0.72, side: THREE.DoubleSide, envMapIntensity: 0.3 }), base.length); base.forEach((q, i) => m.setColorAt(i, new THREE.Color(0.055 * q.g[0], 0.1 * q.g[1], 0.022 * q.g[2]))); m.castShadow = true; m.frustumCulled = false; return m; }, [base]);
  const o = new THREE.Object3D();
  // peepal leaves flutter on their long stalks even in still air
  base.forEach((q, i) => { const w = 0.25 + wind, f = Math.sin(t * (5 + (i % 7) * 0.5) + q.ph) * 0.42 * w, y = Math.sin(t * (3.1 + (i % 5) * 0.4) + q.ph * 1.7) * 0.7 * w; o.position.set(q.p[0] + Math.sin(t * 1.2 + q.ph) * 0.03 * w, q.p[1], q.p[2]); o.rotation.set(f, q.a + y, f * 0.5); o.scale.setScalar(q.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.instanceMatrix.needsUpdate = true; const m = im.material as THREE.MeshStandardMaterial; m.color.setRGB(mix(1, 1.15, warm) * dim, dim, mix(1, 0.8, warm) * dim);
  return <primitive object={im} />;
};
const FALLEN: Copy[] = (() => { const r = rng(63); return Array.from({ length: 90 }, (_, i): Copy => { const a = r() * TAU, on = i < 46, d = on ? 1.7 + r() * 1.1 : 3.6 + r() * 4.5; const x = Math.cos(a) * d, z = Math.sin(a) * d; return { p: [Math.max(-2.7, on ? Math.min(2.7, x) : x), on ? PH + 0.012 : 0.0, on ? Math.max(-2.7, Math.min(2.7, z)) : z], r: [Math.PI / 2 + (r() - 0.5) * 0.3, 0, r() * TAU], s: 0.11 + r() * 0.05 }; }).filter((c) => Math.abs(c.p[1]) > 0.5 || Math.abs(c.p[0]) > 3.3 || Math.abs(c.p[2]) > 3.3); })();

/** low far bank, garden wall and trees behind the tank */
const farSprays = (): Spray[] => {
  const r = rng(33), out: Spray[] = [];
  for (let i = 0; i < 42; i++) { const a = (i / 42) * TAU + r() * 0.1; if (Math.cos(a) > 0.75) continue; const d = 34 + r() * 22, R = 3 + r() * 3.4, x = Math.cos(a) * d - 4, z = Math.sin(a) * d, g = greens(r), k = 0.42 + r() * 0.25; out.push(...crownSprays([{ c: [x, R * 0.9, z], r: [R, R * 0.85, R] }, { c: [x + R * 0.6, R * 1.25, z + 1], r: [R * 0.7, R * 0.6, R * 0.7] }], 90, [1.4, 2.6], 400 + i, () => [g[0] * k, g[1] * k, g[2] * k])); }
  return out;
};
const wallGeo = () => once('tank|wall', () => {
  // whitewashed garden wall with the red-ochre upright bands usual on southern temple walls
  const b = new Builder([2.6, 2.6], (x, y) => { const k = 1 - 0.3 * ss(0.9, 0, y); return [k, k * 0.98, k * 0.95]; });
  const W: V3 = [1.0, 1.0, 0.98], R: V3 = [0.52, 0.19, 0.13];
  for (const [ax, at] of [['z', -26], ['x', -24], ['x', 24]] as const) { let i = 0; for (let u = -26; u < 26; u += 0.65, i++) { const p: V3 = ax === 'z' ? [at, 1.0, u + 0.325] : [u + 0.325, 1.0, at]; b.box(p, ax === 'z' ? [0.5, 2.1, 0.65] : [0.65, 2.1, 0.5], { col: i % 2 ? W : R, seed: 1 + (i % 5) }); }
    b.box(ax === 'z' ? [at, 2.15, 0] : [0, 2.15, at], ax === 'z' ? [0.74, 0.2, 52] : [52, 0.2, 0.74], { ch: 0.06, col: W, seed: 4 }); }
  return b.geo();
});
const groundMat = () => once('grassGround', () => { const N = 512, a = field(51, 5, 5, 5, N), g = field(52, 40, 40, 3, N), q = field(53, 9, 9, 4, N); return new THREE.MeshStandardMaterial({ ...bakeSet('grassGround', N, [4, 4], 1.4, (i, x, y, o) => { const k = 0.72 + 0.4 * a[i], e = ss(0.42, 0.66, q[i] * 0.8 + g[i] * 0.25), f = 0.8 + 0.4 * g[i]; o.r = mix(84, 128, e) * k * f; o.g = mix(96, 104, e) * k * f; o.b = mix(42, 72, e) * k * f; o.h = g[i] * 14 + a[i] * 20; o.ro = 0.95; }), envMapIntensity: 0.5 }); });

const padGeo = () => once('pad', () => new THREE.CircleGeometry(1, 22, 0.16, TAU - 0.32).rotateX(-Math.PI / 2));
const lotusGeo = () => once('lotus', () => { const b = new Builder(), p = new THREE.SphereGeometry(1, 8, 6); for (const [n, tilt, s, h] of [[8, 1.0, 1, 0], [8, 0.6, 0.85, 0.12], [5, 0.25, 0.65, 0.2]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + tilt; b.add(p, [Math.cos(a) * Math.sin(tilt) * 0.55 * s, 0.25 + h + Math.cos(tilt) * 0.4 * s, Math.sin(a) * Math.sin(tilt) * 0.55 * s], { rot: [0, -a, -tilt], scale: [0.09, 0.5 * s, 0.24 * s] }); } return b.geo(); });
const [PADS, LOTUS] = (() => { const r = rng(88), pads: Copy[] = [], fl: Copy[] = []; for (const [cx, cz, n] of [[4.4, 6.0, 30], [-5.6, 5.4, 20], [6.2, -4.6, 16]] as const) for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 1.5, p: V3 = [cx + Math.cos(a) * d * 1.3, WATER_Y + 0.012 + i * 0.0006, cz + Math.sin(a) * d * 0.8]; pads.push({ p, r: [0, r() * TAU, 0], s: 0.14 + r() * 0.16 }); if (i % 6 === 0) fl.push({ p: [p[0] + 0.1, WATER_Y + 0.08, p[2]], r: [0, r() * 6, 0.1], s: 0.15 + r() * 0.05 }); } return [pads, fl]; })();
/** thin mist drifting over the water at dawn */
const DawnMist: React.FC<{ t: number; color: THREE.Color }> = ({ t, color }) => {
  const u = useU({ uT: t, uC: color, uN: noiseTex() });
  const m = useMemo(() => new THREE.ShaderMaterial({ uniforms: u as U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; varying float vK; void main(){ vU = uv; vK = modelMatrix[3].x + modelMatrix[3].z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform vec3 uC; uniform sampler2D uN; varying vec2 vU; varying float vK; void main(){ float n = texture2D(uN, vec2(vU.x * 0.8 + uT * 0.006 + vK * 0.13, vU.y * 0.25 + vK * 0.31)).r * 0.6 + texture2D(uN, vec2(vU.x * 2.2 - uT * 0.009, vU.y * 0.7 + vK)).g * 0.4;
      float a = smoothstep(0.38, 0.9, n) * smoothstep(0.0, 0.12, vU.y) * smoothstep(1.0, 0.15, vU.y) * smoothstep(0.0, 0.2, vU.x) * smoothstep(1.0, 0.8, vU.x) * 0.5; gl_FragColor = vec4(uC, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }), [u]);
  return <>{[-8, -5, -2, 1.5, 4.5].map((d, i) => <mesh key={i} material={m} position={[d * 0.9 - 1, WATER_Y + 1.05, d * 0.35 - 1]} rotation={[0, 1.0, 0]} scale={[17, 2.1, 1]} renderOrder={5 + i}><planeGeometry args={[1, 1]} /></mesh>)}</>;
};

const lampBowl = () => once('lampBowl', () => new THREE.LatheGeometry([[0, 0], [0.03, 0], [0.047, 0.016], [0.056, 0.04], [0.051, 0.042], [0.042, 0.022], [0, 0.014]].map(([r, y]) => new THREE.Vector2(r, y)), 28));

export type TreeTankProps = {
  /** seconds */ t: number; time?: TankTime; /** 0..1: warm light picks out the tree and platform, everything else falls back */ glow?: number; /** 0..1 */ wind?: number;
  /** light the lamp in the niche, 0..1 (default 1) */ niche?: number; /** cost savers: the mirror pass of the water */ mirror?: boolean;
};
export const TreeTank: React.FC<TreeTankProps> = ({ t, time = 'dawn', glow = 0, wind = 0.45, niche = 1, mirror = true }) => {
  const g = clamp01(glow), night = time === 'night', day = time === 'day';
  const L = night ? { az: 118, el: 42, sun: '#9db8ff', si: 0.34, sky: 0.2, top: '#070d22', mid: '#13204a', low: '#2c3a66', cl: '#33406a', cloud: 0.35, haze: '#18233f', fog: [22, 95] as [number, number], deep: '#04080c' }
    : day ? { az: 62, el: 52, sun: '#fff0d6', si: 1.1, sky: 1, top: '#3f7fc4', mid: '#9cc4e6', low: '#dfeaf0', cl: '#ffffff', cloud: 0.7, haze: '#c4d6e0', fog: [38, 190] as [number, number], deep: '#1c3a2c' }
      : { az: 66, el: 17, sun: '#ffd0a0', si: 1.1, sky: 0.5, top: '#5f86b8', mid: '#dcb79a', low: '#ffcf98', cl: '#ffd9b8', cloud: 0.6, haze: '#d9b592', fog: [26, 120] as [number, number], deep: '#1a2c22' };
  const dim = 1 - 0.72 * g, sd = dirOf(L.az, L.el), D = (h: string, k = dim) => C3(h).multiplyScalar(k), sunC = D(L.sun, dim);
  const fl = flicker(t, 0.07, 4), nl = clamp01(niche), warm = C3('#ffae5c');
  return (
    <>
      <SceneSetup near={0.08} far={400} fog={[D(L.haze), L.fog[0], L.fog[1]]} />
      <Sky t={t} radius={180} top={D(L.top)} mid={D(L.mid)} low={D(L.low)} sunDir={sd} sunCol={sunC} glow={night ? 0.5 : 0.35} disc={night ? 0.5 : 0} cloud={L.cloud} cloudCol={D(L.cl)} stars={night ? 0.9 * dim : 0} />
      <DayLight azimuth={L.az} elevation={L.el} intensity={L.si * dim} sky={L.sky * dim} color={L.sun} castShadow target={[-7.5, 2, 0]} area={17} shadowSize={2048} />
      <mesh material={groundMat()} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.16, 0]} receiveShadow geometry={ringGround()} />
      <mesh geometry={tankGeo()} material={outStone()} castShadow receiveShadow />
      <group position={[0, WATER_Y, 0]} scale={0.78}><group position={[0, -WATER_Y, 0]}>
        <mesh geometry={pavilionGeo()} material={outStone()} castShadow receiveShadow />
        <mesh geometry={finial()} material={mat('brass', { rough: 0.7, repeat: [2, 1] })} position={[0, PAV_TOP, 0]} />
      </group></group>
      <mesh geometry={wallGeo()} material={vmat('plaster', '#fbfbf8')} receiveShadow />
      <Copies geometry={padGeo()} material={flat('#3f6b2c', { side: THREE.DoubleSide, roughness: 0.45 })} items={PADS.map((c, i) => ({ ...c, p: [c.p[0] + 0.02 * Math.sin(t * 0.7 + i), c.p[1], c.p[2] + 0.02 * Math.cos(t * 0.6 + i * 2)] as V3 }))} receiveShadow />
      <Copies geometry={lotusGeo()} material={flat('#e58aa6', { side: THREE.DoubleSide, roughness: 0.6 })} items={LOTUS} castShadow />
      {!night && !day && <DawnMist t={t} color={D('#ffe3c6')} />}
      {mirror && <MirrorWater size={[TANK * 2, TANK * 2]} pos={[0, WATER_Y, 0]} t={t} deep={C3(L.deep)} sky={D(L.low)} sunDir={sd} sunCol={sunC} glint={night ? 0.5 : 1} ripple={0.7 + 0.6 * wind} dim={dim} />}
      {!mirror && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_Y, 0]}><planeGeometry args={[TANK * 2, TANK * 2]} /><meshStandardMaterial color={L.deep} roughness={0.08} metalness={0.3} /></mesh>}
      <Foliage id="tank|far" kind="broad" sprays={farSprays} t={t} wind={wind * 0.6} sunDir={sd} through={sunC.clone().multiplyScalar(0.25)} ambient={1.2} />
      <group position={[TX, 0, 0]}>
        <mesh geometry={platformGeo()} material={outStone()} castShadow receiveShadow />
        <group position={[0, PH - 0.02, 0]}>
          <mesh geometry={treeShape().geo} material={barkMat()} castShadow receiveShadow />
          <Foliage id="tank|tree" kind="peepal" sprays={treeSprays} t={t} wind={wind} sunDir={sd} through={sunC.clone().multiplyScalar(night ? 0.15 : 0.95).add(warm.clone().multiplyScalar(0.5 * g))} ambient={day ? 2.3 : 1.7} lit={{ p: [TX, 6.2, 0], reach: 5.2, c: C3('#ffab4e').multiplyScalar(5.2 * g * fl) }} castShadow receiveShadow />
          <HangingLeaves t={t} wind={wind} warm={g} dim={1} />
        </group>
        <Copies geometry={heartGeo()} material={flat('#6e5a26', { side: THREE.DoubleSide, roughness: 0.7 })} items={FALLEN} receiveShadow />
        {/* the lamp niche */}
        <mesh geometry={lampBowl()} material={mat('brass', { repeat: [2, 1] })} position={[PR - 0.13, 0.36, 0]} />
        {nl > 0 && <LampLight pos={[PR - 0.09, 0.42, 0]} t={t} intensity={(night ? 0.34 : 0.22) * nl} flame={1.25} halo={night || g > 0.3 ? 0.6 : 0.3} distance={7} seed={4} />}
        {/* the glow: warm light from below and from the side, no visible source */}
        {g > 0 && <>
          <pointLight position={[3.6, 2.6, 2.6]} color="#ffb768" intensity={46 * g * fl} distance={17} decay={1.6} />
          <pointLight position={[1.9, 5.6, -2.2]} color="#ffa650" intensity={34 * g * fl} distance={13} decay={1.6} />
          <pointLight position={[-1.6, 5.2, 2.2]} color="#ffc27a" intensity={30 * g * fl} distance={13} decay={1.6} />
          <Glow pos={[0.5, 6.4, 0]} size={19} color="#ff9e45" opacity={0.17 * g} />
        </>}
      </group>
      {night && nl > 0 && <Glow pos={[TX + PR + 0.1, 0.45, 0]} size={2.4} color="#ff9a3c" opacity={0.3 * nl * fl} />}
      {/* dust and small insects in the low light under the crown */}
      <Dust t={t * 2.2} centre={[TX + 2.6, 2.2, 0.4]} size={[6, 3.6, 7]} count={150} mote={0.016} color={night ? '#ffcf90' : '#ffe6bd'} opacity={night ? 0.35 + 0.4 * g : 0.5} light={night ? [TX + PR, 0.9, 0] : undefined} reach={3} />
    </>
  );
};
const ringGround = () => once('ringGround', () => { const s = new THREE.Shape(); s.moveTo(-150, -150); s.lineTo(150, -150); s.lineTo(150, 150); s.lineTo(-150, 150); s.closePath(); const h = new THREE.Path(), q = TANK + 1; h.moveTo(-q, -q); h.lineTo(-q, q); h.lineTo(q, q); h.lineTo(q, -q); h.closePath(); s.holes.push(h); const g = new THREE.ShapeGeometry(s), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4); return g; });
const finial = () => once('finial', () => new THREE.LatheGeometry([[0.0, 0], [0.13, 0.0], [0.09, 0.06], [0.19, 0.16], [0.17, 0.26], [0.06, 0.34], [0.09, 0.4], [0.03, 0.47], [0.02, 0.62], [0, 0.7]].map(([r, y]) => new THREE.Vector2(r, y)), 20));

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// C. PILLARED HALL. Metres. Floor y = 0. The open end is +Z (z = 8), the inner end with the seat is -Z. Two rows of carved
// granite pillars at x = -1.9 and +1.9. The beam with the hook crosses the hall at z = 0. Bands are geometric and floral only.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const HX = 1.9, HW = 4.4, HZ = 8, HOOK_Y = 3.08, HALL_Z = [6.5, 3.9, 1.3, -1.3, -3.9, -6.5], SEAT_Z = -6.45, DAIS = 0.46;
export const PILLARED_HALL = {
  /** underside of the timber beam: give this y to <OldHundi hook={PILLARED_HALL.hook[1]} position={PILLARED_HALL.hundi}/> and pass hook={false} to the hall */ hook: [0, HOOK_Y, 0] as V3,
  /** floor under the hook */ hundi: [0, 0, 0] as V3,
  /** floor spots for the two gong stands (each stand is about 0.75 m wide) */ gongLeft: [-1.05, 0, -0.35] as V3, gongRight: [1.05, 0, -0.35] as V3,
  /** middle of the seat's cushion (it stays empty) */ seat: [0, DAIS + 0.55, SEAT_Z] as V3, /** top of the stone platform, its free front edge */ dais: [0, DAIS, -5.3] as V3,
  /** floor spot of the reader's low desk, in front of the seat; the reader faces -Z */ reader: [0, 0, -3.55] as V3, /** where that reader's lamp stands */ readerLamp: [0.62, 0, -3.7] as V3,
  /** the wall of worn, abstract lines: centre, on the stone. It faces +X */ inscription: [-HW + 0.03, 1.55, -1.3] as V3,
  /** a low stone step against the right wall (for a garland, folded silk, one lamp); its top */ step: [3.62, 0.42, -1.3] as V3,
  pillarsX: HX, pillarsZ: HALL_Z, openZ: HZ,
  cams: {
    /** from the open end, eye level, down the middle */ entrance: { pos: [0.5, 1.6, 7.2], look: [0, 1.55, -3], fov: 46 } as Cam,
    walkEnd: { pos: [-0.35, 1.5, 3.2], look: [0, 1.35, -5], fov: 42 } as Cam,
    /** the space of the hundi under the beam */ hook: { pos: [1.25, 1.45, 3.4], look: [0, 1.35, 0], fov: 42 } as Cam,
    /** the seat and the reader's spot */ seat: { pos: [0.75, 1.25, -1.2], look: [0, 1.2, SEAT_Z], fov: 38 } as Cam,
    /** from the inner end toward the daylight */ outward: { pos: [-0.9, 1.5, -4.9], look: [0.3, 1.45, 4], fov: 46 } as Cam,
    /** along the wall of lines */ wall: { pos: [-2.75, 1.6, 0.9], look: [-HW, 1.5, -1.5], fov: 44 } as Cam,
    /** the stone step */ step: { pos: [2.35, 1.0, -0.35], look: [3.62, 0.5, -1.35], fov: 36 } as Cam,
  },
};
export const HALL_STAGE: Partial<Stage3DProps> = { exposure: 1.12, env: 'lamp', envIntensity: 0.32, bg: '#080604', vignette: 0.45 };

/** old grey granite: speckled grain, soot and oil stains, a few rusty patches */
const hallStone = () => once('hall|stone', () => {
  const N = 1024, a = field(81, 4, 4, 6, N), g = field(82, 128, 128, 3, N), q = field(83, 9, 9, 5, N), w = cells(84, 90, N), s = field(85, 3, 5, 5, N);
  return new THREE.MeshStandardMaterial({ ...bakeSet('hall|stone', N, [1.8, 1.8], 1, (i, x, y, o) => {
    const sp = w.id[i], m = sp < 0.16 ? 0.66 : sp > 0.84 ? 1.24 : 0.92 + 0.16 * sp, stain = ss(0.56, 0.8, s[i]), rust = ss(0.66, 0.84, q[i]) * 0.55, k = (0.66 + 0.5 * a[i] + 0.3 * (g[i] - 0.5)) * mix(1, m, 0.75) * (1 - 0.4 * stain), pit = ss(0.78, 0.9, q[i] * 0.55 + g[i] * 0.5);
    o.r = mix(150, 158, rust) * k; o.g = mix(150, 132, rust) * k; o.b = mix(150, 106, rust) * k; o.h = g[i] * 1.8 + a[i] * 7 - pit * 3 + (sp - 0.5) * 0.5; o.ro = 0.72 + 0.2 * g[i] - 0.14 * stain;
  }), normalScale: new THREE.Vector2(1.2, 1.2), vertexColors: true, envMapIntensity: 0.7 });
});
const gran = (k = 1): V3 => [k, k, k];
const petalG = () => once('petalG', () => { const g = new THREE.SphereGeometry(1, 8, 6); g.scale(1, 1, 0.42); return g; });
/** one pillar, 0.46 m square, 3.1 m to the underside of the lintel, floor at y = 0 */
const pillarGeo = () => once('hall|pillar', () => {
  // dark in the hollows, paler and smoother where hands have rubbed it, sooty near the top
  const b = new Builder([1.8, 1.8], (x, y, z) => { const r = Math.max(Math.abs(x), Math.abs(z)); const hand = ss(0.7, 1.0, y) * ss(1.75, 1.3, y), k = (0.62 + 0.38 * ss(0.15, 0.225, r)) * (1 + 0.14 * hand) * (1 - 0.3 * ss(2.0, 3.1, y)) * (0.72 + 0.28 * ss(0, 0.22, y)); return [k, k, k]; });
  const S = 0.225, c = gran(), P = petalG();
  const cube = (y0: number, y1: number, half: number, seed: number) => b.box([0, (y0 + y1) / 2, 0], [half * 2, y1 - y0, half * 2], { ch: 0.016, col: c, seed });
  const prism = (y0: number, y1: number, r0: number, r1: number, n: number) => b.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, n, 1).toNonIndexed(), [0, (y0 + y1) / 2, 0], { rot: [0, Math.PI / n, 0], col: c, uv: 0.8 });
  const ringOf = (n: number, r: number, y: number, s: V3, tilt = 0) => { for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; b.add(P, [Math.sin(a) * r, y, Math.cos(a) * r], { rot: [tilt, a, 0], scale: s, col: c, uv: 0.2 }); } };
  // on the flat faces: band of petals / beads along x, on all four sides
  const faces = (fn: (put: (x: number, y: number, s: V3, rz?: number, d?: number) => void) => void, half: number) => { for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a); fn((x, y, s, rz = 0, d = 0) => b.add(P, [ca * x + sa * (half + d), y, -sa * x + ca * (half + d)], { rot: [0, a, rz], scale: s, col: c, uv: 0.2 })); } };
  const frame = (y: number, h: number, w: number, half: number, th = 0.016) => { for (let f = 0; f < 4; f++) for (const [dx, dy, sx, sy] of [[0, h / 2, w, th], [0, -h / 2, w, th], [w / 2, 0, th, h + th], [-w / 2, 0, th, h + th]]) { const a = f * Math.PI / 2, s: V3 = f % 2 ? [0.022, sy, sx] : [sx, sy, 0.022]; b.box([Math.cos(a) * dx + Math.sin(a) * half, y + dy, -Math.sin(a) * dx + Math.cos(a) * half], s, { ch: 0.005, col: c }); } };
  // base: plinth, moulding, lotus petals
  cube(0, 0.16, 0.33, 1); cube(0.16, 0.2, 0.3, 2); cube(0.2, 0.3, 0.27, 3); cube(0.3, 0.34, 0.29, 4);
  faces((p) => { for (let i = -3; i <= 3; i++) p(i * 0.075, 0.25, [0.032, 0.05, 0.03]); }, 0.268);
  // lower block with a lotus medallion in a frame
  cube(0.34, 0.92, S, 5); frame(0.63, 0.44, 0.37, S);
  const lotus = (y: number, k: number) => faces((p) => { p(0, y, [0.036 * k, 0.036 * k, 0.06 * k]); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; p(Math.sin(a) * 0.075 * k, y + Math.cos(a) * 0.075 * k, [0.024 * k, 0.046 * k, 0.04 * k], -a); } for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * TAU; p(Math.sin(a) * 0.142 * k, y + Math.cos(a) * 0.142 * k, [0.022 * k, 0.034 * k, 0.03 * k], -a); } }, S);
  lotus(0.63, 1);
  // eight-sided stage with bead rings and a creeper band
  prism(0.92, 0.97, 0.262, 0.24, 8); prism(0.97, 1.34, 0.222, 0.222, 8); prism(1.34, 1.39, 0.24, 0.262, 8);
  ringOf(24, 0.216, 1.0, [0.014, 0.014, 0.03]); ringOf(24, 0.216, 1.31, [0.014, 0.014, 0.03]);
  for (let f = 0; f < 8; f++) { const a = (f / 8) * TAU; for (let i = 0; i < 5; i++) { const y = 1.055 + i * 0.05, s = i % 2 ? 1 : -1; b.add(P, [Math.sin(a) * 0.206 + Math.cos(a) * 0.028 * s, y, Math.cos(a) * 0.206 - Math.sin(a) * 0.028 * s], { rot: [0, a, -0.9 * s], scale: [0.014, 0.034, 0.024], col: c, uv: 0.2 }); } }
  // middle block, sixteen-sided stage, upper block
  cube(1.39, 1.8, S, 6); frame(1.595, 0.3, 0.37, S); lotus(1.595, 0.72); faces((p) => { for (const s of [-1, 1]) for (const q of [-1, 1]) p(s * 0.135, 1.595 + q * 0.1, [0.016, 0.034, 0.03], s * q * -0.8); }, S);
  prism(1.8, 1.84, 0.262, 0.235, 16); b.tube([[0, 1.84, 0], [0, 2.14, 0]], [0.212, 0.212], 48, { col: c, tile: [0.6, 0.6], flute: (a) => 1 + 0.03 * Math.abs(Math.cos(a * 8)) }); prism(2.14, 2.18, 0.235, 0.262, 16);
  ringOf(32, 0.216, 1.87, [0.011, 0.011, 0.02]); ringOf(32, 0.216, 2.11, [0.011, 0.011, 0.02]);
  cube(2.18, 2.42, S, 7); faces((p) => { for (let i = -2; i <= 2; i++) { p(i * 0.085, 2.3, [0.026, 0.06, 0.035]); p(i * 0.085, 2.3, [0.01, 0.03, 0.055]); } }, S);
  // cushion capital with petals, abacus
  b.add(new THREE.LatheGeometry([[0.17, 0], [0.2, 0.02], [0.27, 0.07], [0.3, 0.12], [0.28, 0.17], [0.22, 0.2]].map(([r, y]) => new THREE.Vector2(r, y)), 32), [0, 2.42, 0], { col: c, uv: 0.8 }); ringOf(16, 0.262, 2.535, [0.045, 0.06, 0.09], -0.15);
  cube(2.6, 2.68, 0.32, 8);
  // four-armed corbel with drooping lotus-bud ends
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const w = 0.3; b.box([dx * 0.32, 2.98, dz * 0.32], dx ? [0.8, 0.24, w] : [w, 0.24, 0.8], { ch: 0.02, col: c, seed: 9 }); b.box([dx * 0.27, 2.78, dz * 0.27], dx ? [0.5, 0.2, w * 0.9] : [w * 0.9, 0.2, 0.5], { ch: 0.03, col: c, seed: 10 });
    b.add(new THREE.SphereGeometry(0.085, 14, 10), [dx * 0.6, 2.82, dz * 0.6], { scale: [1, 1.15, 1], col: c, uv: 0.3 }); b.add(new THREE.ConeGeometry(0.045, 0.09, 10), [dx * 0.6, 2.71, dz * 0.6], { rot: [Math.PI, 0, 0], col: c, uv: 0.2 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.add(P, [dx * 0.6 + Math.sin(a) * 0.07, 2.845, dz * 0.6 + Math.cos(a) * 0.07], { rot: [0.2, a, 0], scale: [0.026, 0.055, 0.05], col: c, uv: 0.2 }); } }
  return b.geo();
});
const shellGeo = () => once('hall|shell', () => {
  const b = new Builder([1.8, 1.8], (x, y, z) => { const k = (y > 3 ? 0.62 : 1) * (0.7 + 0.3 * ss(-HZ - 0.2, -HZ + 1.8, z)); return [k, k, k]; }), r = rng(140), c = (lo = 0.85, hi = 1.05) => gran(lo + r() * (hi - lo));
  // lintels over the rows, cross beams over the pillars, ceiling slabs
  for (const s of [-1, 1]) { for (let i = -1; i < HALL_Z.length; i++) { const z0 = i < 0 ? HZ + 0.2 : HALL_Z[i], z1 = i === HALL_Z.length - 1 ? -HZ : HALL_Z[i + 1]; b.box([s * HX, 3.28, (z0 + z1) / 2], [0.44, 0.36, z0 - z1 - 0.012], { ch: 0.02, col: c(), seed: 20 + i }); }
    for (let i = 0; i < 62; i++) b.add(petalG(), [s * (HX - 0.222), 3.2, HZ - 0.12 - i * 0.255], { rot: [0, -s * Math.PI / 2, 0], scale: [0.09, 0.055, 0.05], col: gran(0.9), uv: 0.2 }); b.box([s * (HX - 0.235), 3.29, 0], [0.05, 0.035, HZ * 2], { ch: 0.01, col: gran(0.95) }); }
  for (const z of HALL_Z) for (const [x0, x1] of [[-HW, -HX - 0.22], [-HX + 0.22, HX - 0.22], [HX + 0.22, HW]]) b.box([(x0 + x1) / 2, 3.31, z], [x1 - x0, 0.3, 0.36], { ch: 0.02, col: c(), seed: Math.floor(r() * 1e5) + 1 });
  for (let z = -HZ; z < HZ; z += 0.8) for (const [x0, x1] of [[-HW, -HX], [-HX, 0], [0, HX], [HX, HW]]) b.box([(x0 + x1) / 2, 3.56 + r() * 0.012, z + 0.4], [x1 - x0 - 0.012, 0.2, 0.788], { ch: 0.012, col: c(0.7, 1), seed: Math.floor(r() * 1e5) + 1 });
  // roof mass above, so that no sun gets in, and the eave at the open end
  b.box([0, 3.85, 0], [HW * 2 + 0.8, 0.34, HZ * 2 + 0.7], { col: gran(0.8) }); b.box([0, 3.6, HZ + 0.35], [HW * 2 + 1.2, 0.16, 0.9], { ch: 0.05, col: gran(0.9) });
  // wall base mouldings, and the low step on the right
  for (const s of [-1, 1]) { b.box([s * (HW - 0.09), 0.14, 0], [0.22, 0.28, HZ * 2], { ch: 0.03, col: gran(0.9), seed: 3 }); b.box([s * (HW - 0.05), 0.33, 0], [0.12, 0.08, HZ * 2], { ch: 0.02, col: gran(), seed: 4 }); b.box([s * (HW - 0.06), 3.05, 0], [0.16, 0.12, HZ * 2], { ch: 0.03, col: gran(0.9), seed: 5 }); }
  b.box([3.68, 0.2, -1.3], [1.0, 0.42, 1.9], { ch: 0.025, col: gran(1.05), seed: 77 }); b.box([3.65, 0.385, -1.3], [1.1, 0.07, 2.0], { ch: 0.02, col: gran(1.15), seed: 78 });
  // platform for the seat: mouldings, petals, top slabs
  const y: [number, number, number][] = [[0, 0.1, 0.06], [0.1, 0.16, 0.0], [0.16, 0.32, -0.06], [0.32, 0.38, 0.0], [0.38, DAIS, 0.06]]; for (const [a, e, o] of y) b.box([0, (a + e) / 2, (-HZ - 5.2) / 2 + o / 2], [3.1 + o * 2, e - a, HZ - 5.2 + o], { ch: 0.012, col: gran(1.05), seed: 60 + Math.round(a * 50) });
  for (let i = 0; i < 34; i++) b.add(petalG(), [-1.485 + i * 0.09, 0.24, -5.258], { scale: [0.038, 0.066, 0.07], col: gran(1.05), uv: 0.2 });
  b.box([0, 0.08, -4.92], [1.5, 0.16, 0.42], { ch: 0.02, col: gran(1), seed: 88 });
  return b.geo();
});
/** three walls of real blocks, inner faces at x = -HW, +HW and z = -HZ */
const wallsGeo = () => once('hall|walls', () => {
  const b = new Builder([1.8, 1.8], (x, y, z) => { const k = (0.55 + 0.45 * ss(0, 0.9, Math.max(Math.min(HW - Math.abs(x) + (z + HZ < 0.1 ? 0 : 9), 9), Math.min(z + HZ + (Math.abs(x) > HW - 0.1 ? 0 : 9), 9)))) * (1 - 0.3 * ss(2.2, 3.3, y)) * (0.75 + 0.25 * ss(0.3, 1.0, y)); return [k, k, k]; }), r = rng(171), rows = 10, H = 3.5 / rows;
  const run = (len: number, put: (u: number, y: number, l: number, h: number, o: number, col: V3, seed: number) => void) => { for (let j = 0; j < rows; j++) for (let u = 0; u < len - 1e-3;) { let l = 0.6 + r() * 0.75; if (u === 0 && j % 2) l *= 0.55; if (len - u - l < 0.4) l = len - u; const w = r() * 0.12; put(u + l / 2, (j + 0.5) * H, l - 0.008, H - 0.008, r() * 0.008, ((q: number): V3 => [q * (1 + w * 0.5), q * (0.98 + w * 0.15), q * (1 - w * 0.4)])(0.6 + r() * 0.36), 1 + Math.floor(r() * 1e6)); u += l; } };
  for (const s of [-1, 1]) run(HZ * 2, (u, y, l, h, o, col, seed) => b.box([s * (HW + 0.06 - o), y, u - HZ], [0.12, h, l], { ch: 0.012, col, seed }));
  run(HW * 2, (u, y, l, h, o, col, seed) => b.box([u - HW, y, -HZ - 0.06 + o], [l, h, 0.12], { ch: 0.012, col, seed }));
  return b.geo();
});
/** worn floor slabs: 3 x 3 m per repeat */
const hallFloor = () => once('hall|floor', () => {
  const N = 1024, a = field(91, 5, 5, 5, N), g = field(92, 96, 96, 3, N), s = field(93, 3, 3, 5, N), R = 4, cut = [[0.1, 0.46, 0.8], [0.28, 0.64, 0.97], [0.03, 0.4, 0.72], [0.2, 0.55, 0.88]];
  return new THREE.MeshStandardMaterial({ ...bakeSet('hall|floor', N, [3, 3], 1, (i, x, y, o) => {
    const v = (y / N) * R, j = Math.floor(v), u = x / N, fy = Math.min(v - j, 1 - (v - j)) * 0.75; let fx = 9, id = 0; cut[j].forEach((c, n) => { const d = Math.abs(u - c), e = Math.min(d, 1 - d) * 3; if (e < fx) fx = e; if (u >= c) id = n + 1; }); id %= 3;
    const e = Math.min(fx, fy) + (a[i] - 0.5) * 0.006, jt = ss(0.013, 0.005, e), worn = ss(0.03, 0.2, e), tn = 0.84 + 0.3 * (((j * 7 + id * 13) % 9) / 8), k = (0.55 + 0.4 * a[i] + 0.22 * (g[i] - 0.5)) * tn * (1 - 0.62 * jt) * (1 - 0.3 * ss(0.55, 0.8, s[i]));
    o.r = 104 * k; o.g = 100 * k; o.b = 96 * k; o.h = -jt * 5 + worn * 1.2 + a[i] * 3 + g[i] * 0.5; o.ro = mix(0.42, 0.7, a[i]) + 0.3 * jt;
  }), envMapIntensity: 0.6 });
});
/** worn lines cut in stone: abstract strokes only, never letters of any script */
const lineStone = () => once('hall|lines', () => {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true })!, r = rng(311);
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.strokeStyle = '#fff'; g.lineCap = 'round'; const rows = 15, H = N / rows;
  // What is left of cut lines after centuries: short chisel dents along a row, open and never joined into a closed form, so that no eye can read a letter into them.
  for (let j = 0; j < rows; j++) { let gap = r() * 200; for (let x = 14; x < N - 16;) {
    if (gap <= 0) { x += H * (1.2 + r() * 3.4); gap = 120 + r() * 330; continue; } // a worn-away stretch
    const w = H * (0.16 + r() * 0.2), y = (j + 0.54) * H + (r() - 0.5) * H * 0.2, up = r() < 0.5 ? -1 : 1, bend = H * (0.03 + r() * 0.12) * up, tilt = (r() - 0.5) * H * 0.2;
    g.lineWidth = 4.2 + r() * 2.8; g.globalAlpha = 0.45 + r() * 0.55; g.beginPath(); g.moveTo(x, y - tilt); g.quadraticCurveTo(x + w / 2, y + bend * 2, x + w, y + tilt); g.stroke();
    if (r() < 0.3) { const q = H * (0.2 + r() * 0.1) * (r() < 0.5 ? -1 : 1); g.globalAlpha *= 0.8; g.beginPath(); g.moveTo(x + w * 0.2, y + q); g.lineTo(x + w * (0.6 + r() * 0.4), y + q + (r() - 0.5) * 4); g.stroke(); }
    const st = w + H * (0.1 + r() * 0.22); x += st; gap -= st; } }
  { const c2 = document.createElement('canvas'); c2.width = c2.height = N; const g2 = c2.getContext('2d')!; g2.filter = 'blur(1.6px)'; g2.drawImage(c, 0, 0); g.globalAlpha = 1; g.drawImage(c2, 0, 0); }
  const im = g.getImageData(0, 0, N, N).data, a = field(61, 5, 5, 5, N), f = field(62, 48, 48, 3, N), e = field(63, 3, 3, 4, N), p = field(64, 14, 14, 4, N);
  return new THREE.MeshStandardMaterial({ ...bakeSet('hall|lines', N, [1.7, 1.25], 1, (i, x, y, o) => {
    const ln = im[((N - 1 - y) * N + x) * 4] / 255 * (1 - 0.9 * ss(0.54, 0.7, e[i])) * (1 - 0.5 * ss(0.56, 0.74, p[i])), chip = ss(0.72, 0.8, p[i]), k = (0.7 + 0.35 * a[i] + 0.22 * (f[i] - 0.5)) * (1 - 0.3 * ln) * (1 - 0.12 * chip), rule = Math.abs(((y / H) % 1) - 0.02) < 0.03 ? 0.4 : 0;
    o.r = 142 * k; o.g = 139 * k; o.b = 134 * k; o.h = -ln * 10 - chip * 4 - rule * 2 + (f[i] - 0.5) * 1.6 + a[i] * 4; o.ro = 0.88;
  }), normalScale: new THREE.Vector2(1.4, 1.4), envMapIntensity: 0.5 });
});
const clothTex = (key: string, warp: V3, weft: V3, zari = 0) => once(`cloth|${key}`, () => { const N = 512, a = field(71, 6, 6, 4, N); return bakeSet(`cloth|${key}`, N, [0.5, 0.5], 1, (i, x, y, o) => { const w = Math.sin(x * TAU / 8), v = Math.sin(y * TAU / 8), over = ((x >> 2) + (y >> 2)) & 1, c = over ? warp : weft, k = (0.82 + 0.1 * (over ? Math.abs(w) : Math.abs(v)) + 0.22 * (a[i] - 0.5)) * 1.05; const u = (x / 64) % 1 - 0.5, q = (y / 64) % 1 - 0.5, m = zari && Math.abs(u) + Math.abs(q) < 0.14 ? zari : 0; o.r = mix(c[0], 214, m) * k; o.g = mix(c[1], 158, m) * k; o.b = mix(c[2], 60, m) * k; o.h = (over ? Math.abs(w) : Math.abs(v)) * 0.12 + a[i]; o.ro = mix(0.72, 0.38, m); }); });
const silk = (key: string, warp: V3, weft: V3, zari = 0, o: THREE.MeshStandardMaterialParameters = {}) => once(`silk|${key}`, () => new THREE.MeshStandardMaterial({ ...clothTex(key, warp, weft, zari), side: THREE.DoubleSide, envMapIntensity: 1, ...o }));
/** surface from a function of (u, v) 0..1; uv in metres / 0.5 */
const sheet = (key: string, nu: number, nv: number, f: (u: number, v: number) => V3, uv: [number, number]) => once(`sheet|${key}`, () => {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position as THREE.BufferAttribute, U = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i); P.setXYZ(i, ...f(u, v)); U.setXY(i, u * uv[0] / 0.5, v * uv[1] / 0.5); }
  g.computeVertexNormals(); return g;
});
const SW = 0.78, SD = 0.56, SH = 2.25; // half width, half depth, height of the canopy posts above the platform
const seatWood = () => once('seat|wood', () => {
  const b = new Builder([1.2, 0.4]), c: V3 = [1, 1, 1];
  b.box([0, 0.06, 0], [1.24, 0.12, 0.84], { ch: 0.02, col: c }); b.box([0, 0.2, 0], [1.1, 0.18, 0.72], { ch: 0.01, col: [0.8, 0.8, 0.8], seed: 2 }); b.box([0, 0.33, 0], [1.24, 0.08, 0.84], { ch: 0.02, col: c, seed: 3 });
  for (const s of [-1, 1]) for (const q of [-1, 1]) b.box([s * 0.56, 0.2, q * 0.37], [0.11, 0.2, 0.11], { ch: 0.02, col: c, grain: 'y' });
  // low back with a curved top
  for (let i = 0; i < 15; i++) { const x = -0.56 + i * 0.08, h = 0.5 + 0.16 * Math.cos((x / 0.58) * Math.PI / 2); b.box([x, 0.37 + h / 2, -0.37], [0.079, h, 0.05], { ch: 0.004, col: c, grain: 'y', seed: 5 + i }); }
  return b.geo();
});
const seatGold = () => once('seat|gold', () => {
  const b = new Builder(), P = petalG(), T = (p: V3[], r: number, n = 8) => b.tube(p, p.map(() => r), n);
  for (const y of [0.125, 0.285]) for (const q of [-1, 1]) T([[-0.6, y, q * 0.4], [0.6, y, q * 0.4]], 0.009);
  for (let i = 0; i < 13; i++) b.add(P, [-0.48 + i * 0.08, 0.205, 0.362], { scale: [0.028, 0.05, 0.035] });
  T(Array.from({ length: 21 }, (_, i): V3 => { const x = -0.6 + i * 0.06; return [x, 0.89 + 0.16 * Math.cos((x / 0.62) * Math.PI / 2), -0.37]; }), 0.022, 10);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.add(P, [Math.sin(a) * 0.1, 0.72 + Math.cos(a) * 0.1, -0.342], { rot: [0, 0, -a], scale: [0.026, 0.055, 0.03] }); } b.add(P, [0, 0.72, -0.342], { scale: [0.045, 0.045, 0.05] });
  // four slim turned posts, finials
  for (const s of [-1, 1]) for (const q of [-1, 1]) { b.add(new THREE.LatheGeometry([[0.05, 0], [0.055, 0.03], [0.04, 0.06], [0.047, 0.1], [0.024, 0.14], [0.021, 0.7], [0.034, 0.74], [0.034, 0.78], [0.021, 0.82], [0.019, 1.5], [0.032, 1.54], [0.032, 1.58], [0.019, 1.62], [0.018, SH - 0.05], [0.034, SH], [0.02, SH + 0.05], [0.042, SH + 0.11], [0.03, SH + 0.17], [0.006, SH + 0.24], [0, SH + 0.27]].map(([r, y]) => new THREE.Vector2(r, y)), 20), [s * SW, 0, q * SD]); }
  for (const s of [-1, 1]) { T([[-SW, SH - 0.02, s * SD], [SW, SH - 0.02, s * SD]], 0.013); T([[s * SW, SH - 0.02, -SD], [s * SW, SH - 0.02, SD]], 0.013); }
  return b.geo();
});
const canopyTop = () => sheet('canopy', 26, 20, (u, v) => { const x = (u - 0.5) * 2, z = (v - 0.5) * 2; return [x * (SW + 0.03), SH + 0.01 + 0.34 * Math.pow(Math.max(0, (1 - x * x) * (1 - z * z)), 0.55) - 0.02 * Math.sin(x * 9) * Math.sin(z * 9) * (1 - x * x), -z * (SD + 0.03)]; }, [1.6, 1.2]);
/** scalloped valance on four sides */
const valance = () => once('seat|valance', () => { const b = new Builder(); const W = SW + 0.035, D = SD + 0.035;
  for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1]] as const) { const L = ax ? D : W, n = ax ? 6 : 8, g = new THREE.PlaneGeometry(1, 1, n * 10, 6), P = g.attributes.position as THREE.BufferAttribute, U = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = 1 - U.getY(i), h = 0.2 + 0.075 * Math.abs(Math.sin(u * n * Math.PI)), o = 0.012 * Math.sin(u * n * TAU * 1.5) * v, a = (u - 0.5) * 2 * L * sg; if (ax) P.setXYZ(i, sg * (D * 0 + W + o), SH + 0.012 - v * h, -a); else P.setXYZ(i, a, SH + 0.012 - v * h, sg * (D + o)); U.setXY(i, u * L * 4, v * h * 2); }
    g.computeVertexNormals(); b.add(g, [0, 0, 0], { col: (x, y) => (y < SH - 0.17 ? [1.6, 1.5, 0.9] : [1, 1, 1]) }); }
  return b.geo(); });
const cushion = () => once('seat|cushion', () => { const g = new THREE.BoxGeometry(1, 1, 1, 22, 6, 18), P = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { let x = P.getX(i) * 2, y = P.getY(i) * 2, z = P.getZ(i) * 2; const e = Math.pow(Math.max(0, (1 - x * x) * (1 - z * z)), 0.4), sx = x * (1 - 0.05 * z * z), sz = z * (1 - 0.05 * x * x); P.setXYZ(i, sx * 0.53, y * (0.03 + 0.055 * e), sz * 0.35); } g.computeVertexNormals(); return g; });
const bolster = () => once('seat|bolster', () => new THREE.LatheGeometry([[0, -0.44], [0.05, -0.44], [0.1, -0.41], [0.115, -0.36], [0.118, 0], [0.115, 0.36], [0.1, 0.41], [0.05, 0.44], [0, 0.44]].map(([r, y]) => new THREE.Vector2(r, y)), 28).rotateZ(Math.PI / 2));
const curtain = () => sheet('curtain', 90, 14, (u, v) => { const f = Math.sin(u * 30 + 1.2 * Math.sin(u * 7)) * (0.018 + 0.03 * (1 - v)); return [(u - 0.5) * 1.5, 0.02 + v * (SH - 0.06), -SD - 0.02 + f]; }, [2.4, 2.2]);
/** The canopied seat. It is always empty: a cushion, a bolster, nothing on them. Origin = floor of the platform, middle. Faces +Z. */
export const EmptySeat: React.FC<{ position?: V3; rotation?: V3; scale?: number }> = (p) => (
  <group {...p}>
    <mesh geometry={seatWood()} material={vmat('teak', '#c9a184')} castShadow receiveShadow />
    <mesh geometry={seatGold()} material={once('seat|goldm', () => mat('gold', { rough: 1.15, repeat: [2, 2] }))} castShadow receiveShadow />
    <mesh geometry={curtain()} material={silk('maroon', [84, 9, 18], [62, 5, 15])} receiveShadow />
    <mesh geometry={canopyTop()} material={silk('red', [128, 16, 20], [98, 8, 18], 0.9)} castShadow receiveShadow />
    <mesh geometry={valance()} material={once('seat|val', () => { const m = silk('red', [128, 16, 20], [98, 8, 18], 0.9).clone(); m.vertexColors = true; return m; })} castShadow receiveShadow />
    <mesh geometry={cushion()} material={silk('gold', [188, 132, 36], [150, 92, 20], 0.4)} position={[0, 0.425, 0.03]} castShadow receiveShadow />
    <mesh geometry={bolster()} material={silk('red', [128, 16, 20], [98, 8, 18], 0.9)} position={[0, 0.59, -0.2]} castShadow receiveShadow />
  </group>
);
/** hanging brass lamp bowl on an iron bracket, fixed to the inner face of a pillar */
const bracketGeo = () => once('hall|bracket', () => new Builder().tube([[0, 0, 0], [0.1, -0.02, 0], [0.19, -0.02, 0], [0.24, 0.02, 0]], [0.011, 0.01, 0.009, 0.008], 7).tube([[0, -0.13, 0], [0.08, -0.12, 0], [0.16, -0.03, 0]], [0.009, 0.008, 0.006], 7).box([0.0, -0.06, 0], [0.016, 0.2, 0.06], { ch: 0.004 }).geo());
const hookGeo = () => once('hall|hook', () => new Builder().box([0, -0.007, 0], [0.16, 0.014, 0.1], { ch: 0.004 }).tube([[0, 0, 0], [0, -0.055, 0], [0.012, -0.075, 0], [0.036, -0.1, 0], [0.034, -0.135, 0], [0.004, -0.152, 0], [-0.028, -0.136, 0], [-0.034, -0.112, 0]], [0.012, 0.012, 0.012, 0.0125, 0.0125, 0.012, 0.0095, 0.004], 10).geo());
const strapGeo = () => once('hall|strap', () => { const b = new Builder(); for (const x of [-0.42, 0.42, -1.45, 1.45]) { b.box([x, HOOK_Y + 0.16, 0], [0.055, 0.334, 0.334], { ch: 0.004 }); for (const s of [-1, 1]) for (const q of [-0.09, 0.09]) b.add(new THREE.SphereGeometry(0.013, 8, 6), [x, HOOK_Y + 0.16 + q, s * 0.168]); } return b.geo(); });

type LampPt = { p: V3; k: number };
/** light hanging in the air: marches the view ray through the hall, lit by the sun from the open end and by up to four lamps; knows the floor, walls and pillars */
const HallAir: React.FC<{ t: number; haze: number; sun: THREE.Vector3; sunCol: THREE.Color; lamps: LampPt[]; seat: boolean }> = ({ t, haze, sun, sunCol, lamps }) => {
  const L = Array.from({ length: 4 }, (_, i) => new THREE.Vector4(...(lamps[i]?.p ?? [0, -50, 0]), lamps[i]?.k ?? 0));
  const u = useU({ uT: t, uH: haze, uSun: sun, uSunC: sunCol, uL: L, uN: noiseTex() });
  const m = useMemo(() => new THREE.ShaderMaterial({ uniforms: u as U, transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uH; uniform vec3 uSun, uSunC; uniform vec4 uL[4]; uniform sampler2D uN; varying vec3 vW;
      void main(){ vec3 o = cameraPosition, D = vW - o; float T = length(D); D /= T; 
        for (int i = 0; i < 6; i++) for (int s = 0; s < 2; s++) { float z = 6.5 - 2.6 * float(i), x = s == 0 ? -1.9 : 1.9; vec2 a = (vec2(x - 0.23, z - 0.23) - o.xz) / D.xz, b = (vec2(x + 0.23, z + 0.23) - o.xz) / D.xz, lo = min(a, b), hi = max(a, b); float n = max(lo.x, lo.y), f = min(hi.x, hi.y); if (n < f && n > 0.05 && o.y + D.y * n < 3.1) T = min(T, n); }
        vec3 c = vec3(0.0); float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), dt = T / 9.0;
        if (dot(uSunC, uSunC) > 0.0001) for (int i = 0; i < 9; i++) { vec3 p = o + D * dt * (float(i) + j); float k = (8.0 - p.z) / uSun.z; vec3 q = p + uSun * k; float w = smoothstep(4.3, 4.0, abs(q.x)) * smoothstep(3.1, 2.9, q.y) * smoothstep(0.22, 0.3, abs(abs(p.x + uSun.x * (6.5 - p.z) / uSun.z) - 1.9)); if (p.z > 7.9) w = 0.0;
          float n = texture2D(uN, p.xz * 0.11 + vec2(uT * 0.006, p.y * 0.21 - uT * 0.004)).r; c += uSunC * w * (0.35 + 1.3 * n * n) * dt; }
        for (int i = 0; i < 4; i++) { vec3 q = uL[i].xyz - o; float b = dot(q, D), h = sqrt(max(dot(q, q) - b * b, 0.0) + 0.02); c += vec3(1.0, 0.56, 0.24) * uL[i].w * (atan((T - b) / h) + atan(b / h)) / h; }
        c *= uH; c += (j - 0.5) * 0.004; gl_FragColor = vec4(max(c, 0.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }), [u]);
  return <mesh material={m} position={[0, 1.75, 0]} renderOrder={15} geometry={boxGeo(HW * 2, 3.5, HZ * 2)} />;
};
export type PillaredHallProps = {
  /** seconds */ t: number; /** 0..1 oil lamps on the pillars and by the seat */ lamps?: number; /** 0..1 daylight from the open end */ day?: number; /** 0..1 light hanging in the air */ haze?: number;
  /** the canopied empty seat (default on) */ seat?: boolean; /** the iron hook (turn off when OldHundi brings its own) */ hook?: boolean;
  /** a lamp carried through the hall: position of its flame. It lights what it passes and, with shadow="carry", casts the shadows */ carry?: V3; /** strength of the carried lamp 0..1.5 (1), and whether its flame is drawn (true) */ carryK?: number; carryFlame?: boolean;
  /** cold light from behind-left along the hook's space, for a dark outline of the hundi, 0..1 */ rim?: number;
  /** which light casts the shadows; keep it fixed within a shot: 'day' (default), 'lamp' (the lamp at the middle of the hall), 'carry', 'none' */ shadow?: 'day' | 'lamp' | 'carry' | 'none';
  /** reflections in the worn floor; false saves about a third of the time */ mirror?: boolean;
};
const HALL_LAMPS: V3[] = [[HX - 0.47, 1.72, 1.3], [-HX + 0.47, 1.72, -1.3], [HX - 0.47, 1.72, -3.9], [-HX + 0.47, 1.72, 3.9], [HX - 0.47, 1.72, -1.3], [-HX + 0.47, 1.72, 1.3], [-HX + 0.47, 1.72, -3.9], [HX - 0.47, 1.72, 3.9]];
export const PillaredHall: React.FC<PillaredHallProps> = ({ t, lamps = 1, day = 0.6, haze = 0.5, seat = true, hook = true, carry, carryK = 1, carryFlame = true, rim = 0, shadow = 'day', mirror = true }) => {
  const l = clamp01(lamps), d = clamp01(day), sd = dirOf(17, 27), sunC = C3('#ffdfb0');
  const lit = (i: number) => l * flicker(t, 0.08, i + 1), dk = (h: string, n: string) => mixHex(n, h, d);
  const air: LampPt[] = [...HALL_LAMPS.slice(0, carry ? 3 : 4).map((p, i) => ({ p, k: 0.0095 * lit(i) })), ...(carry ? [{ p: carry, k: 0.016 * carryK }] : [])];
  return (
    <>
      <SceneSetup near={0.06} far={300} fog={[dk('#cfd4d2', '#0a0f1c'), 26, 160]} />
      <Sky t={t} radius={120} top={dk('#7fb0dc', '#060a18')} mid={dk('#cfe2ee', '#0a1022')} low={dk('#fff3dc', '#111a30')} sunDir={sd} sunCol={sunC.clone().multiplyScalar(d)} glow={0.4 * d} cloud={0.5} cloudCol={dk('#ffffff', '#141c30')} stars={(1 - d) * 0.6} />
      {/* fill light: what the walls give back */}
      <hemisphereLight args={['#ffd9ae', '#6b4a30', 0.04 + 0.08 * l + 0.1 * d]} />
      {d > 0 && shadow === 'day' && <DayLight azimuth={17} elevation={27} intensity={1.9 * d} sky={0} color="#ffe2b6" castShadow target={[0, 1, 3.5]} area={7.5} shadowSize={2048} />}
      {d > 0 && <spotLight position={[0, 2.3, 9.6]} target-position={[0, 1.2, -4]} angle={0.95} penumbra={1} intensity={8 * d} distance={19} decay={1.35} color="#d5e4f2" />}
      {/* outside: a bright paved court, a wall and trees */}
      <mesh geometry={once('hall|court', () => new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2))} material={flat('#b7a88e')} position={[0, -0.32, 28.3]} />
      {d > 0.02 && <pointLight position={[0, 9, 16]} color="#ffeccb" intensity={150 * d} distance={40} decay={1.7} />}
      <mesh geometry={once('hall|cwall', () => new Builder([2.6, 2.6]).box([0, 1.2, 0], [50, 3, 0.6], { col: [1, 0.98, 0.94] }).box([0, 2.8, 0], [50, 0.25, 0.9], { ch: 0.06 }).geo())} material={vmat('plaster', '#fbfbf8')} position={[0, 0, 25]} />
      <Foliage id="hall|trees" kind="broad" sprays={() => { const out: Spray[] = []; [-15, -7, 2, 9, 17].forEach((x, i) => out.push(...crownSprays([{ c: [x, 5.2 + (i % 2), 31], r: [4, 3, 3] }, { c: [x + 2.4, 6.6, 32], r: [2.6, 2.2, 2.4] }], 80, [1.4, 2.4], 700 + i, () => [0.7, 0.8, 0.6]))); return out; }} t={t} wind={0.35} sunDir={sd} through={sunC.clone().multiplyScalar(0.5 * d)} ambient={0.4 + 1.6 * d} />
      {/* the building */}
      <Copies geometry={pillarGeo()} material={hallStone()} items={HALL_Z.flatMap((z, i) => [-1, 1].map((s): Copy => ({ p: [s * HX, 0, z], r: [0, (((i * 3 + (s > 0 ? 1 : 0)) % 4) * Math.PI) / 2, 0] })))} castShadow receiveShadow />
      <mesh geometry={shellGeo()} material={hallStone()} castShadow receiveShadow />
      <mesh geometry={wallsGeo()} material={hallStone()} receiveShadow />
      {/* behind the end wall: its stones have open joints, and without this the bright sky shows through them when day > 0 */}
      <mesh geometry={once('hall|endback', () => new THREE.PlaneGeometry(HW * 2 + 0.8, 4.4))} material={once('hall|endbackm', () => new THREE.MeshBasicMaterial({ color: '#0b0705', side: THREE.DoubleSide }))} position={[0, 1.8, -HZ - 0.17]} />
      {[-1, 1].map((s) => <Block key={s} size={[0.3, 3.9, HZ * 2 + 0.4]} mat="stoneBlock" position={[s * (HW + 0.28), 1.75, 0]} castShadow />)}
      <mesh geometry={once('hall|lineg', () => { const g = new THREE.BoxGeometry(0.06, 1.62, 4.3), uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, -p.getZ(i) / 1.7, p.getY(i) / 1.25); return g; })} material={lineStone()} position={[-HW + 0.0, 1.55, -1.3]} receiveShadow />
      {mirror ? <PolishedFloor size={[HW * 2, HZ * 2]} base={hallFloor} amount={0.62} res={0.34} tile={[3, 3]} blur={1.6} /> : <Floor size={[HW * 2, HZ * 2]} mat={hallFloor()} tile={[3, 3]} receiveShadow />}
      <Block size={[HW * 2 + 0.8, 0.3, 1.2]} mat="granite" r={0.03} position={[0, -0.152, HZ + 0.6]} receiveShadow />
      {/* the beam and its hook */}
      <Block size={[HX * 2 - 0.4, 0.32, 0.32]} mat={mat('teak', { tint: '#8d6c56' })} tile={[1.2, 0.4]} r={0.018} position={[0, HOOK_Y + 0.16, 0]} castShadow receiveShadow />
      <mesh geometry={strapGeo()} material={mat('iron')} />
      {hook && <mesh geometry={hookGeo()} material={mat('iron')} position={[0, HOOK_Y, 0]} castShadow />}
      {seat && <EmptySeat position={[0, DAIS, SEAT_Z]} />}
      {/* lamps */}
      <Copies geometry={bracketGeo()} material={mat('iron')} items={HALL_LAMPS.map((p): Copy => ({ p: [Math.sign(p[0]) * (HX - 0.226), p[1] - 0.045, p[2]], r: [0, p[0] > 0 ? Math.PI : 0, 0] }))} />
      <Copies geometry={lampBowl()} material={mat('brass', { repeat: [2, 1] })} items={HALL_LAMPS.map((p): Copy => ({ p: [p[0], p[1] - 0.055, p[2]], s: 1.25 }))} />
      {l > 0 && HALL_LAMPS.map((p, i) => i < 5 ? <LampLight key={i} pos={p} t={t} intensity={(i === 0 ? 0.62 : 0.48) * l * (1 - 0.4 * d)} flame={1.35} halo={0.42} distance={9} seed={i} castShadow={shadow === 'lamp' && i === 0} shadowSize={512} /> : <LampLight key={i} pos={p} t={t} intensity={0} flame={1.35} halo={0.42} distance={0.1} seed={i} />)}
      {l > 0 && seat && <pointLight position={[0.5, DAIS + 1.15, SEAT_Z + 1.25]} color="#ffc27c" intensity={3.0 * lit(9)} distance={5} decay={2} />}
      {carry && carryK > 0 && <LampLight pos={carry} t={t} intensity={0.8 * carryK} flame={carryFlame ? 1.3 : false} halo={0.6} distance={8} seed={11} castShadow={shadow === 'carry'} shadowSize={512} />}
      {rim > 0 && <><spotLight position={[-1.5, 2.7, -2.9]} target-position={[0, 0.7, 0]} angle={0.6} penumbra={0.9} intensity={46 * rim} distance={8} decay={2} color="#ffcf94" /><spotLight position={[1.6, 2.2, -2.7]} target-position={[0, 0.7, 0]} angle={0.55} penumbra={0.9} intensity={20 * rim} distance={8} decay={2} color="#a9c4ff" /></>}
      {haze > 0 && <HallAir t={t} haze={haze} sun={sd} sunCol={sunC.clone().multiplyScalar(0.03 * d)} lamps={air} seat={seat} />}
      <Dust t={t * 1.6} centre={[0, 1.6, 2]} size={[4.5, 2.8, 9]} count={220} mote={0.011} opacity={0.25 + 0.4 * haze} />
    </>
  );
};

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// D. DESK TOP. Metres. The desk's surface is y = 0, its middle is the origin, the sitter's side is +Z. 1.9 m wide, 0.95 deep.
// The window is on the left (-X); its bars throw shadows over the desk. The room behind is a painted, already blurred card.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const DW = 1.9, DD = 0.95, LW = 1.36, LD = 0.68, LZ = 0.06;
export const DESK = {
  /** middle of the leather: where a document, a ledger or a leaf lies */ centre: [0, 0.001, LZ] as V3,
  /** free spots beside it */ left: [-0.4, 0.001, 0.08] as V3, right: [0.4, 0.001, 0.08] as V3, /** free strip along the back edge */ back: [0, 0, -0.34] as V3,
  /** where the built-in lamp stands; its flame is 0.09 above */ lamp: [-0.58, 0, -0.27] as V3,
  size: [DW, DD] as [number, number], leather: [LW, LD] as [number, number],
  cams: {
    top: { pos: [0, 1.15, 0.12], look: [0, 0, 0.055], fov: 40 } as Cam, /** 40 degrees down */ above: { pos: [0, 0.8, 0.98], look: [0, 0, 0.02], fov: 42 } as Cam,
    threeQuarter: { pos: [-0.12, 0.52, 0.8], look: [0.36, 0, -0.06], fov: 42 } as Cam, /** low along the desk, the room behind */ low: { pos: [0.08, 0.2, 0.5], look: [0.62, 0.02, -0.2], fov: 38 } as Cam,
    front: { pos: [0, 0.3, 1.05], look: [0, 0.07, -0.1], fov: 36 } as Cam,
  },
};
export const DESK_STAGE: Partial<Stage3DProps> = { exposure: 1.35, env: 'lamp', envIntensity: 0.5, bg: '#0b0806', vignette: 0.38 };
export type DeskEra = 'company' | 'modern';
const leatherMat = (era: DeskEra) => once(`desk|leather|${era}`, () => {
  const N = 1024, w = cells(101, 120, N), v = cells(102, 57, N), a = field(103, 3, 3, 5, N), f = field(104, 40, 40, 3, N), c: V3 = era === 'company' ? [62, 27, 19] : [33, 47, 38];
  return new THREE.MeshStandardMaterial({ ...bakeSet(`desk|leather|${era}`, N, [0.34, 0.34], 1, (i, x, y, o) => { const g = Math.min(1, w.d[i] * 1.5), k = (0.93 + 0.11 * a[i] + 0.2 * (f[i] - 0.5)) * (1.06 - 0.2 * g * g), worn = ss(0.45, 1.0, a[i]) * 0.05; o.r = mix(c[0], c[0] * 1.5 + 22, worn) * k; o.g = mix(c[1], c[1] * 1.6 + 16, worn) * k; o.b = mix(c[2], c[2] * 1.5 + 10, worn) * k; o.h = -g * g * 0.16 - ss(0.75, 1, v.d[i]) * 0.1 + f[i] * 0.06; o.ro = 0.6 + 0.2 * g + 0.12 * a[i]; }), envMapIntensity: 0.9 });
});
/** old polished teak: long grain, pores, ring marks, a rubbed front edge */
const deskWood = () => once('desk|wood', () => {
  const N = 1024, a = field(111, 2, 26, 5, N), b = field(112, 5, 5, 4, N), p = field(113, 14, 220, 2, N), g = field(114, 3, 6, 3, N);
  const m = new THREE.MeshStandardMaterial({ ...bakeSet('desk|wood', N, [1.3, 0.65], 1, (i, x, y, o) => { const ring = 0.5 + 0.5 * Math.sin((y / N) * TAU * 9 + g[i] * 11 + b[i] * 2), k = 0.6 + 0.42 * a[i] + 0.24 * ring, po = ss(0.66, 0.86, p[i]); o.r = 128 * k * (1 - 0.35 * po); o.g = 76 * k * (1 - 0.42 * po) * (0.95 + 0.12 * ring); o.b = 42 * k * (1 - 0.42 * po); o.h = -po * 0.22 + a[i] * 0.2; o.ro = 0.34 + 0.16 * b[i] + 0.2 * po; }), envMapIntensity: 0.9, vertexColors: true }); return m;
});
const deskGeo = () => once('desk|geo', () => {
  const b = new Builder([1.3, 0.65]), T = 0.036, c: V3 = [1, 1, 1], x1 = LW / 2, z0 = LZ - LD / 2, z1 = LZ + LD / 2, ex = DW / 2, ez = DD / 2, fr = 0.024;
  // top: four boards round the leather, let in 1 mm
  b.box([0, -T / 2, (z1 + ez - fr) / 2], [DW - fr * 2, T, ez - fr - z1], { ch: 0.0015, col: c, seed: 3 }); b.box([0, -T / 2, (z0 - ez + fr) / 2], [DW - fr * 2, T, ez - fr + z0], { ch: 0.0015, col: c, seed: 4 });
  for (const s of [-1, 1]) b.box([s * (x1 + ex - fr) / 2, -T / 2, LZ], [ex - fr - x1, T, LD], { ch: 0.0015, col: c, seed: 6 + s });
  // moulded rim outside the brass
  for (const s of [-1, 1]) { b.box([0, -0.027, s * (ez - fr / 2)], [DW, 0.046, fr - 0.003], { ch: 0.007, col: [0.9, 0.86, 0.82], seed: 9 }); b.box([s * (ex - fr / 2), -0.027, 0], [fr - 0.003, 0.046, DD - fr * 2 + 0.002], { ch: 0.007, col: [0.9, 0.86, 0.82], grain: 'z', seed: 10 }); }
  // apron with three drawers, legs
  b.box([0, -0.12, 0], [DW - 0.14, 0.15, DD - 0.12], { ch: 0.004, col: [0.72, 0.7, 0.68], seed: 12 }); for (const x of [-0.58, 0, 0.58]) b.box([x, -0.12, DD / 2 - 0.056], [0.52, 0.112, 0.012], { ch: 0.005, col: [0.95, 0.92, 0.9], seed: 14 + x });
  for (const s of [-1, 1]) for (const q of [-1, 1]) b.box([s * (DW / 2 - 0.1), -0.45, q * (DD / 2 - 0.09)], [0.075, 0.62, 0.075], { ch: 0.01, col: [0.8, 0.78, 0.75], grain: 'y', seed: 20 });
  return b.geo();
});
const deskBrass = () => once('desk|brass', () => {
  const b = new Builder([0.25, 0.25]), ex = DW / 2 - 0.0245, ez = DD / 2 - 0.0245, w = 0.0085; // let-in brass line
  for (const s of [-1, 1]) { b.box([0, -0.002, s * ez], [ex * 2 + w, 0.0052, w], { ch: 0.0012 }); b.box([s * ex, -0.002, 0], [w, 0.0052, ez * 2], { ch: 0.0012 }); }
  for (const s of [-1, 1]) for (const q of [-1, 1]) { b.box([s * (DW / 2 - 0.045), 0.0003, q * (DD / 2 - 0.0125)], [0.09, 0.0022, 0.025], { ch: 0.0008 }); b.box([s * (DW / 2 - 0.0125), 0.0003, q * (DD / 2 - 0.0575)], [0.025, 0.0022, 0.065], { ch: 0.0008 }); b.box([s * (DW / 2 + 0.0002), -0.026, q * (DD / 2 - 0.045)], [0.003, 0.044, 0.09], { ch: 0.001 }); b.box([s * (DW / 2 - 0.045), -0.026, q * (DD / 2 + 0.0002)], [0.09, 0.044, 0.003], { ch: 0.001 });
    for (const d of [0.03, 0.068]) b.add(new THREE.SphereGeometry(0.0032, 10, 6), [s * (DW / 2 - d), 0.0012, q * (DD / 2 - 0.0125)], { scale: [1, 0.4, 1] }); }
  for (const x of [-0.58, 0, 0.58]) { b.add(new THREE.SphereGeometry(0.014, 18, 12), [x, -0.12, DD / 2 - 0.03], {}); b.add(new THREE.CylinderGeometry(0.02, 0.022, 0.005, 20), [x, -0.12, DD / 2 - 0.048], { rot: [Math.PI / 2, 0, 0] }); }
  // tooled gold line and small lozenges on the leather are drawn as thin raised strips
  const lx = LW / 2 - 0.024, lz = LD / 2 - 0.024; for (const [o, t] of [[0, 0.0034], [0.0085, 0.0013]]) for (const s of [-1, 1]) { b.box([0, 0.0003, LZ + s * (lz - o)], [(lx - o) * 2, 0.0012, t]); b.box([s * (lx - o), 0.0003, LZ], [t, 0.0012, (lz - o) * 2]); }
  for (const s of [-1, 1]) for (const q of [-1, 1]) for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.004, 0.004, 0.0008, 4), [s * (lx - 0.018 - (i % 2) * 0.01), 0, LZ + q * (lz - 0.018 - (i >> 1) * 0.01)]);
  return b.geo();
});
/** the room behind, painted out of focus. company: shelves of bound papers and a door; modern: steel racks of files and a plain wall */
const roomCard = (era: DeskEra) => once(`desk|room|${era}`, () => {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, r = rng(era === 'company' ? 201 : 202), old = era === 'company';
  const big = document.createElement('canvas'); big.width = W; big.height = H; const q = big.getContext('2d')!;
  const bg = q.createLinearGradient(0, 0, W, 0); (old ? ['#7a5f3e', '#4a3622', '#33241a'] : ['#6b6a60', '#3a3a36', '#1d1d1c']).forEach((s, i) => bg.addColorStop(i / 2, s)); q.fillStyle = bg; q.fillRect(0, 0, W, H);
  // shelves
  const cols = old ? ['#5a2418', '#6b4a24', '#33251a', '#7a5a34', '#3f3020', '#8a6b42'] : ['#6a5a3c', '#8a7a54', '#4a5058', '#77694a', '#5c5648', '#8c8468'];
  for (const [x0, x1] of [[300, 640], [700, 1010]]) { q.fillStyle = old ? '#1a110a' : '#2c2f30'; q.fillRect(x0 - 12, 20, x1 - x0 + 24, H); for (let y = 40; y < H; y += 92) { for (let x = x0; x < x1 - 8;) { const w = 10 + r() * (old ? 22 : 30), h = 52 + r() * 26; q.fillStyle = cols[Math.floor(r() * 6)]; q.globalAlpha = 0.55 + r() * 0.4; if (r() > 0.12) q.fillRect(x, y + 80 - h, w - 2, h); x += w; } q.globalAlpha = 1; q.fillStyle = old ? '#3a2616' : '#565a5c'; q.fillRect(x0 - 12, y + 80, x1 - x0 + 24, 9); } }
  const lg = q.createRadialGradient(40, 170, 10, 40, 170, 330); lg.addColorStop(0, old ? 'rgba(255,220,160,0.9)' : 'rgba(240,244,236,0.85)'); lg.addColorStop(0.4, old ? 'rgba(220,160,90,0.3)' : 'rgba(200,210,200,0.32)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = lg; q.fillRect(0, 0, W, H);
  const ft = q.createLinearGradient(0, 330, 0, 450); ft.addColorStop(0, 'rgba(20,13,8,0)'); ft.addColorStop(1, old ? 'rgba(12,8,5,1)' : 'rgba(17,16,14,1)'); q.fillStyle = ft; q.fillRect(0, 330, W, H);
  g.filter = 'blur(13px)'; g.drawImage(big, -20, -20, W + 40, H + 40); g.filter = 'none';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.MirroredRepeatWrapping; t.repeat.set(4, 1); return t;
});
const chairCard = () => once('desk|chair', () => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; g.filter = 'blur(6px)'; g.strokeStyle = '#000'; g.fillStyle = '#000'; g.lineWidth = 15; g.beginPath(); g.moveTo(66, 256); g.lineTo(60, 60); g.quadraticCurveTo(128, 18, 196, 60); g.lineTo(190, 256); g.stroke(); g.lineWidth = 9; for (const x of [92, 116, 140, 164]) { g.beginPath(); g.moveTo(x, 52); g.lineTo(x, 200); g.stroke(); } g.fillRect(60, 188, 136, 18); g.fillRect(60, 92, 136, 9);
  return new THREE.CanvasTexture(c);
});
const windowGeo = () => once('desk|window', () => { // only there to throw a shadow: a wall with a barred window
  const b = new Builder(), X = -1.75, y0 = 0.25, y1 = 1.55, z0 = -0.6, z1 = 0.62; b.box([X, -0.6, 0], [0.1, 1.7, 8]); b.box([X, 3.3, 0], [0.1, 3.5, 8]); b.box([X, 0.9, -2.8], [0.1, 1.4, 4.4]); b.box([X, 0.9, 2.82], [0.1, 1.4, 4.4]);
  for (let i = 1; i < 4; i++) b.box([X, (y0 + y1) / 2, mix(z0, z1, i / 4)], [0.02, y1 - y0, i === 2 ? 0.032 : 0.016]); for (const y of [0.68, 1.12]) b.box([X, y, 0], [0.02, 0.016, z1 - z0]); return b.geo();
});
/** strokes of handwriting that say nothing: a small paper texture */
const scribble = (key: string, rows: number, stamp = false) => once(`scrib|${key}`, () => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 680; const g = c.getContext('2d')!, r = rng(key.length * 77 + rows); g.fillStyle = '#ead9b4'; g.fillRect(0, 0, 512, 680);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${120 + r() * 60},${80 + r() * 40},40,${0.02 + r() * 0.05})`; g.beginPath(); g.ellipse(r() * 512, r() * 680, 10 + r() * 80, 10 + r() * 60, r() * 3, 0, TAU); g.fill(); }
  g.strokeStyle = '#3a2a1c'; g.lineWidth = 1.7; for (let j = 0; j < rows; j++) { const y = 60 + (j * 580) / rows; g.globalAlpha = 0.72; g.beginPath(); let x = 44; g.moveTo(x, y); const end = 470 - (r() < 0.2 ? r() * 240 : r() * 14); while (x < end) { const w = 5 + r() * 9; if (r() < 0.16) { x += 9; g.moveTo(x, y); } else { g.quadraticCurveTo(x + w * 0.4, y - 4 - r() * 9, x + w * 0.7, y); g.quadraticCurveTo(x + w * 0.9, y + r() * 5, x + w, y - 1); x += w; } } g.stroke(); }
  if (stamp) { g.globalAlpha = 0.5; g.strokeStyle = '#3b3f8c'; g.lineWidth = 4; g.beginPath(); g.ellipse(370, 560, 62, 62, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(370, 560, 44, 44, 0, 0, TAU); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.5 });
});
const inkGlass = () => flat('#0c1116', { roughness: 0.08, metalness: 0.1, envMapIntensity: 2.2 });
const lathe = (key: string, pr: [number, number][], seg = 32) => once(`lathe|${key}`, () => new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-5), y)), seg));
/** a goose quill 27 cm long lying along +X from the nib at the origin, vane curling up */
const quillGeo = () => once('desk|quill', () => {
  const b = new Builder(), L = 0.27, at = (u: number): V3 => [u * L, 0.004 + 0.03 * u * u, 0.018 * u * u];
  b.tube(Array.from({ length: 13 }, (_, i) => at(i / 12)), Array.from({ length: 13 }, (_, i) => 0.0024 * (i === 0 ? 0.25 : 1 - 0.75 * (i / 12))), 8, { col: [0.93, 0.86, 0.7] });
  const r = rng(9); for (const s of [-1, 1]) { const n = 74; for (let i = 0; i < n; i++) { const u = 0.3 + (0.71 * i) / n, w = (s > 0 ? 0.026 : 0.014) * Math.pow(Math.sin(Math.PI * Math.min(1, (u - 0.24) / 0.8)), 0.6), p = at(u), q = at(Math.min(1.05, u + 0.013)), sl = 0.016 + 0.3 * w, notch = r() < 0.07 ? 0.55 : 1, e: V3 = [p[0] + sl * notch, p[1] + 0.006 * s + 0.004, p[2] + s * w * notch], e2: V3 = [q[0] + sl * notch, q[1] + 0.006 * s + 0.004, q[2] + s * w * notch], k = 0.86 + r() * 0.14; b.face([p, q, e2, e], [0, 1, 0], (v) => [v[0] * 4, v[2] * 4], [0.97 * k, 0.95 * k, 0.88 * k]); } }
  return b.geo();
});
const CompanyThings: React.FC = () => {
  const br = mat('brass', { rough: 0.85, repeat: [3, 1] }), wood = mat('teak', { tint: '#7a4a32', repeat: [0.3, 0.5] });
  return <>
    {/* inkstand: a brass tray with a glass well and a pounce pot */}
    <group position={[0.66, 0, -0.3]} rotation={[0, -0.18, 0]}>
      <Block size={[0.24, 0.012, 0.11]} mat={mat('brass', { rough: 0.9 })} tile={[0.25, 0.25]} r={0.005} position={[0, 0.013, 0]} castShadow receiveShadow />
      {[-1, 1].flatMap((s) => [-1, 1].map((q) => <Ball key={`${s}${q}`} r={0.008} p={[s * 0.1, 0.007, q * 0.04]} m={br} />))}
      <Block size={[0.052, 0.046, 0.052]} mat={inkGlass()} r={0.009} position={[-0.055, 0.042, 0]} castShadow />
      <mesh geometry={lathe('collar', [[0, 0], [0.017, 0], [0.019, 0.004], [0.014, 0.01], [0.014, 0.016], [0.018, 0.02], [0.016, 0.022], [0.0125, 0.019], [0.012, 0.004], [0, 0.003]])} material={br} position={[-0.055, 0.064, 0]} castShadow />
      <mesh geometry={lathe('pounce', [[0, 0], [0.02, 0], [0.022, 0.004], [0.014, 0.014], [0.02, 0.034], [0.022, 0.046], [0.016, 0.054], [0.018, 0.058], [0.012, 0.062], [0, 0.063]])} material={br} position={[0.055, 0.019, 0]} castShadow />
    </group>
    <mesh geometry={quillGeo()} material={once('quillm', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.7 }))} position={[0.56, 0.0006, -0.05]} rotation={[0, 0.5, 0]} castShadow receiveShadow />
    {/* sealing wax, brass seal */}
    <Block size={[0.092, 0.01, 0.012]} mat={mat('lac')} tile={[0.12, 0.12]} r={0.0025} position={[0.75, 0.006, 0.1]} rotation={[0, 0.3, 0]} castShadow />
    <Block size={[0.07, 0.01, 0.012]} mat={mat('lac')} tile={[0.12, 0.12]} r={0.0025} position={[0.77, 0.006, 0.125]} rotation={[0, 0.12, 0]} castShadow />
    <group position={[0.77, 0, -0.08]}><mesh geometry={lathe('sealdie', [[0, 0], [0.0145, 0], [0.0155, 0.002], [0.0155, 0.006], [0.009, 0.011], [0.0075, 0.02], [0.01, 0.024], [0, 0.024]])} material={br} castShadow /><mesh geometry={lathe('sealgrip', [[0, 0], [0.0095, 0], [0.008, 0.006], [0.012, 0.022], [0.0145, 0.036], [0.011, 0.047], [0, 0.051]])} material={wood} position={[0, 0.024, 0]} castShadow /></group>
    {/* folded report tied with tape */}
    <group position={[-0.74, 0, 0.06]} rotation={[0, 0.16, 0]}>
      {[0, 1, 2, 3].map((i) => <mesh key={i} geometry={reportGeo(i)} material={scribble('report', 26)} position={[0.004 * Math.sin(i * 2.1), 0.0015 + i * 0.0046, 0.003 * Math.cos(i * 3)]} rotation={[0, (i - 1.5) * 0.018, 0]} castShadow receiveShadow />)}
      <Block size={[0.205, 0.0215, 0.006]} mat={flat('#8c2a1e')} position={[0, 0.0105, 0.035]} /><Block size={[0.006, 0.0215, 0.325]} mat={flat('#8c2a1e')} position={[0.01, 0.0106, 0]} />
      <mesh geometry={once('tapebow', () => { const b = new Builder(); for (const s of [-1, 1]) b.tube([[0, 0, 0], [s * 0.018, 0.011, 0.008], [s * 0.034, 0.008, 0.012], [s * 0.03, 0.002, 0.002], [0, 0, 0]], [0.002, 0.0026, 0.0026, 0.0026, 0.002], 6).tube([[0, 0, 0], [s * 0.012, 0.001, 0.02], [s * 0.026, 0, 0.042]], [0.002, 0.0022, 0.0018], 6); return b.geo(); })} material={flat('#8c2a1e')} position={[0.01, 0.0225, 0.035]} castShadow />
    </group>
  </>;
};
const Ball: React.FC<{ r: number; p: V3; m: THREE.Material }> = ({ r, p, m }) => <mesh geometry={once(`ball|${r}`, () => new THREE.SphereGeometry(r, 16, 12))} material={m} position={p} castShadow />;
/** a folded sheaf: pages with a slight belly and lifted corner */
const reportGeo = (i: number) => sheet(`report${i}`, 14, 18, (u, v) => { const x = u - 0.5, z = 0.5 - v; return [x * 0.2, 0.0034 * (1 - Math.pow(Math.abs(x) * 2, 4)) + (i === 3 ? 0.018 * Math.pow(Math.max(0, u + (1 - v) - 1.45), 1.5) : 0), z * 0.32]; }, [0.5, 0.5]);
const ModernThings: React.FC = () => {
  const st = mat('steel', { rough: 0.8, repeat: [1, 1] }), buff = flat('#c8a468', { roughness: 0.85 }), black = flat('#17181a', { roughness: 0.45, envMapIntensity: 1 });
  return <>
    {/* buff file with a cotton lace, papers showing */}
    <group position={[-0.72, 0, 0.04]} rotation={[0, 0.12, 0]}>
      <Block size={[0.25, 0.0022, 0.35]} mat={buff} r={0.0008} position={[0, 0.0014, 0]} castShadow receiveShadow />
      {[0, 1, 2].map((i) => <mesh key={i} geometry={sheet('a4', 2, 2, (u, v) => [(u - 0.5) * 0.21, 0, (0.5 - v) * 0.297], [0.5, 0.5])} material={i ? flat('#efece2', { side: THREE.DoubleSide }) : scribble('memo', 20, true)} position={[0.004 + i * 0.003, 0.0045 + (2 - i) * 0.002, 0.004 - i * 0.003]} rotation={[0, i * 0.02, 0]} receiveShadow />)}
      <Block size={[0.212, 0.0055, 0.3]} mat={flat('#e6e1d2')} position={[0.004, 0.0053, 0.002]} castShadow />
      <mesh geometry={sheet('fcover', 16, 4, (u, v) => [(u - 0.5) * 0.25, 0.0095 + 0.014 * Math.pow(u, 3) + 0.002 * Math.sin(u * 5) , (0.5 - v) * 0.35], [0.5, 0.7])} material={flat('#cda968', { side: THREE.DoubleSide, roughness: 0.85 })} castShadow receiveShadow />
      <Block size={[0.1, 0.0009, 0.045]} mat={flat('#f1ece0')} position={[-0.03, 0.0119, -0.09]} /><mesh geometry={once('lace', () => new Builder().tube(new THREE.CatmullRomCurve3([[0.12, 0.0135, 0.01], [0.13, 0.004, 0.018], [0.152, 0.002, 0.03], [0.17, 0.002, 0.004], [0.156, 0.0022, -0.026], [0.17, 0.002, -0.05], [0.2, 0.002, -0.045]].map((p) => new THREE.Vector3(...(p as V3)))).getPoints(40).map((p): V3 => [p.x, p.y, p.z]), Array(41).fill(0.0014), 6).geo())} material={flat('#a02a24')} />
    </group>
    {/* steel ball pen */}
    <group position={[0.54, 0.0052, 0.2]} rotation={[0, 0.42, 0]}>
      <mesh geometry={lathe('pen', [[0, 0], [0.0006, 0.0], [0.0011, 0.004], [0.0034, 0.016], [0.0048, 0.03], [0.0048, 0.074], [0.0052, 0.0745], [0.0052, 0.077], [0.0048, 0.0775], [0.0048, 0.13], [0.0036, 0.134], [0.0024, 0.1345], [0.0024, 0.143], [0, 0.144]], 28)} material={st} rotation={[0, 0, -Math.PI / 2]} position={[-0.07, 0, 0]} castShadow />
      <Block size={[0.042, 0.0012, 0.0036]} mat={st} r={0.0005} position={[0.036, 0.0066, 0]} castShadow />
    </group>
    {/* stamp pad and rubber stamp */}
    <group position={[0.7, 0, -0.24]} rotation={[0, -0.22, 0]}>
      <Block size={[0.115, 0.014, 0.075]} mat={st} r={0.004} position={[0, 0.007, 0]} castShadow receiveShadow /><Block size={[0.098, 0.002, 0.058]} mat={flat('#2b2f66', { roughness: 0.95 })} r={0.0009} position={[0, 0.0146, 0]} receiveShadow />
      <group position={[0.115, 0, 0.03]}><Block size={[0.05, 0.012, 0.028]} mat={flat('#7c2a22', { roughness: 0.8 })} r={0.002} position={[0, 0.006, 0]} castShadow /><Block size={[0.054, 0.014, 0.032]} mat={mat('teak', { tint: '#c79a70' })} r={0.003} position={[0, 0.019, 0]} castShadow /><mesh geometry={lathe('grip', [[0, 0], [0.0075, 0], [0.0065, 0.008], [0.0085, 0.022], [0.0145, 0.036], [0.0165, 0.046], [0.013, 0.056], [0, 0.06]])} material={black} position={[0, 0.026, 0]} castShadow /></group>
    </group>
    {/* paperweight */}
    <mesh geometry={once('pweight', () => new THREE.SphereGeometry(0.034, 32, 16, 0, TAU, 0, Math.PI / 2).scale(1, 0.72, 1))} material={flat('#23465a', { roughness: 0.05, metalness: 0.15, envMapIntensity: 2 })} position={[0.52, 0, -0.32]} castShadow />
  </>;
};
/** beam of window light with dust in it: a few soft parallel sheets */
const DeskBeam: React.FC<{ t: number; k: number; color: THREE.Color }> = ({ t, k, color }) => {
  const u = useU({ uT: t, uK: k, uC: color, uN: noiseTex() });
  const m = useMemo(() => new THREE.ShaderMaterial({ uniforms: u as U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vU; varying float vI; void main(){ vU = uv; vI = modelMatrix[3].z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uT, uK; uniform vec3 uC; uniform sampler2D uN; varying vec2 vU; varying float vI;
      void main(){ float bars = 1.0; for (int i = 1; i < 3; i++) bars *= smoothstep(0.0, 0.035, abs(vU.y - float(i) / 3.0)); float n = texture2D(uN, vec2(vU.x * 0.5 + uT * 0.008, vU.y * 0.4 - uT * 0.005 + vI * 0.7)).r;
        float a = bars * smoothstep(0.0, 0.12, vU.y) * smoothstep(1.0, 0.88, vU.y) * smoothstep(0.0, 0.15, vU.x) * smoothstep(1.0, 0.45, vU.x) * (0.4 + 1.0 * n * n) * uK; gl_FragColor = vec4(uC * a, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }), [u]);
  const g = once('desk|beam', () => { // a slanted sheet from the window down to the desk
    const q = new THREE.BufferGeometry(), dx = 2.6, dy = -dx * 0.62; q.setAttribute('position', new THREE.Float32BufferAttribute([-1.72, 0.25, 0, -1.72 + dx, 0.25 + dy, 0, -1.72 + dx, 1.55 + dy, 0, -1.72, 1.55, 0], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); q.setIndex([0, 1, 2, 0, 2, 3]); return q; });
  return <>{[-0.62, -0.46, -0.32, -0.2, -0.08].map((z, i) => <mesh key={i} geometry={g} material={m} position={[0, 0, z - 0.1]} renderOrder={12 + i} />)}</>;
};
export type DeskTopProps = {
  /** seconds */ t: number; era?: DeskEra; /** 0..1 warm lamp at the back left */ lamp?: number; /** 0..1 window light (default 1). lamp 1 with day 0 = near darkness round one flame */ day?: number;
  /** the inkstand, quill, file, stamp... (default on). They keep to the edges, |x| > 0.5; turn off for wide props */ things?: boolean;
  /** draw the small brass lamp and its flame (true). false = light only: put your own lamp at DESK.lamp */ lampBody?: boolean; /** move the lamp: place where it stands */ lampAt?: V3;
  /** which light casts the shadows; keep fixed within a shot: 'day' (default) or 'lamp' */ shadow?: 'day' | 'lamp'; /** strength of the visible beam 0..1 */ beam?: number;
};
export const DeskTop: React.FC<DeskTopProps> = ({ t, era = 'company', lamp = 0, day = 1, things = true, lampBody = true, lampAt = DESK.lamp, shadow = 'day', beam = 0.6 }) => {
  const l = clamp01(lamp), d = clamp01(day), old = era === 'company', sunC = old ? '#ffd9a2' : '#fff0d8', fl = flicker(t, 0.07, 2);
  const room = useMemo(() => new THREE.MeshBasicMaterial({ map: roomCard(era), fog: false, side: THREE.BackSide }), [era]), chair = useMemo(() => new THREE.MeshBasicMaterial({ map: chairCard(), color: '#0a0705', transparent: true, opacity: 0.85, depthWrite: false, fog: false }), []);
  const rk = 0.25 + 1.9 * d + 0.5 * l * fl; room.color.setRGB(rk, rk * mix(0.8, 1, d), rk * mix(0.6, 1, d));
  const floorM = useMemo(() => new THREE.MeshBasicMaterial({ fog: false }), []); floorM.color.set(old ? '#140d08' : '#1c1b18').multiplyScalar(rk * 0.6);
  return (
    <>
      <SceneSetup near={0.02} far={40} />
      <mesh material={room} position={[0, 0.94, 0]} rotation={[0, Math.PI / 2, 0]}><cylinderGeometry args={[3.4, 3.4, 3.4, 64, 1, true]} /></mesh>
      <mesh material={chair} position={[0.72, -0.19, -1.35]}><planeGeometry args={[1.05, 1.15]} /></mesh>
      <mesh material={floorM} position={[0, -0.76, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[3.42, 64]} /></mesh>
      <hemisphereLight args={[old ? '#ffe6c4' : '#e8f0f4', '#5a3c24', 0.05 + 0.85 * d + 0.1 * l]} />
      {/* soft light of the sky from the window, then the sun through its bars */}
      {d > 0 && <pointLight position={[-1.5, 1.0, 0.1]} color={old ? '#f4e2c8' : '#e6eef2'} intensity={4.6 * d} distance={6} decay={1.7} />}
      {d > 0 && <DeskSun k={d} color={sunC} shadow={shadow === 'day'} />}
      {d > 0 && shadow === 'day' && <mesh geometry={windowGeo()} castShadow><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh>}
      <mesh geometry={deskGeo()} material={deskWood()} castShadow receiveShadow />
      <mesh geometry={once(`desk|leatherg`, () => { const g = new THREE.PlaneGeometry(LW - 0.002, LD - 0.002).rotateX(-Math.PI / 2), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * LW / 0.34, uv.getY(i) * LD / 0.34); return g; })} material={leatherMat(era)} position={[0, -0.0006, LZ]} receiveShadow />
      <mesh geometry={deskBrass()} material={flat('#c99a45', { metalness: 0.85, roughness: 0.42, envMapIntensity: 1.7 })} receiveShadow />
      {things && (old ? <CompanyThings /> : <ModernThings />)}
      {l > 0 && <group position={lampAt}>
        {lampBody && <><mesh geometry={lathe('desklamp', [[0, 0], [0.034, 0], [0.036, 0.004], [0.022, 0.011], [0.009, 0.018], [0.008, 0.036], [0.013, 0.043], [0.03, 0.052], [0.046, 0.068], [0.05, 0.08], [0.0475, 0.08], [0.041, 0.069], [0.02, 0.062], [0, 0.061]], 40)} material={mat('brass', { rough: 0.75, repeat: [3, 1] })} castShadow={shadow === 'day'} receiveShadow /><mesh geometry={once('oil', () => new THREE.CircleGeometry(0.0445, 28).rotateX(-Math.PI / 2))} material={flat('#4a2f0c', { roughness: 0.06, envMapIntensity: 2 })} position={[0, 0.0745, 0]} /></>}
        <LampLight pos={[0, 0.092, 0]} t={t} intensity={0.07 * l} flame={lampBody ? 0.72 : false} halo={0.55} distance={5} seed={2} /><LampLight pos={[0.05, 0.42, 0.12]} t={t} intensity={0.17 * l} flame={false} distance={5} seed={2} castShadow={shadow === 'lamp'} shadowSize={1024} />
      </group>}
      {d > 0 && beam > 0 && <DeskBeam t={t} k={0.032 * beam * d} color={C3(sunC)} />}
      <Dust t={t * 2} centre={[-0.25, 0.42, -0.1]} size={[1.5, 0.8, 0.9]} count={170} mote={0.0042} opacity={0.12 + 0.6 * Math.max(d * beam, l * 0.5)} color={d > 0.3 ? '#ffe9c6' : '#ffc47c'} light={d > 0.3 ? undefined : [lampAt[0], 0.2, lampAt[2]]} reach={0.8} />
    </>
  );
};
const DeskSun: React.FC<{ k: number; color: string; shadow: boolean }> = ({ k, color, shadow }) => <DayLight azimuth={-84} elevation={31.8} intensity={0.95 * k} sky={0} color={color} castShadow={shadow} target={[-0.1, 0.1, 0]} area={1.25} shadowSize={2048} />;

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// E. CANAL AND FIELDS. Metres; about 60 m across. The channel runs along +X from the sluice at x = -24 (tank bund behind it, on
// the left) to x = 26, bending gently: its middle line is z = canalZ(x). Plots lie on both sides. The village is far right, behind.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export const canalZ = (x: number) => 1.6 * Math.sin(x * 0.085 + 0.4);
const GLZ = 'float cz(float x){ return 1.6 * sin(x * 0.085 + 0.4); }';
const OLD_X = -15, FAR_X = 27, PX = 7.6, PW = 6.4, P0 = 3.4; // plot size along x, across, distance of the first bund from the channel's middle
/** x of the digging front and of the water's front for dig / flow 0..1 */
const digX = (d: number) => mix(OLD_X - 1, FAR_X + 3, clamp01(d)), flowX = (f: number) => mix(-23.5, FAR_X + 4, clamp01(f / 0.75));
export const CANAL = {
  /** the sluice in the tank bund, where the channel begins (water level) */ head: [-23.6, -0.3, canalZ(-23.6)] as V3, /** where the new cut starts; before it the channel is old and lined with stone */ newCut: [OLD_X, 0, canalZ(OLD_X)] as V3,
  /** middle of the first plot, on the ground */ firstPlot: [OLD_X + PX * 0.5, 0, canalZ(OLD_X + PX * 0.5) + P0 + PW / 2] as V3, village: [17, 0, -23] as V3, bund: [-28, 3.2, 0] as V3,
  /** where the water's front edge is, on the water, for a given flow: follow it with the camera */ front: (flow: number): V3 => { const x = Math.min(flowX(flow), FAR_X); return [x, -0.3, canalZ(x)]; },
  /** where the spades are, for a given dig */ digFront: (dig: number): V3 => { const x = Math.min(digX(dig), FAR_X); return [x, 0, canalZ(x)]; },
  cams: {
    /** low, along the channel, looking downstream */ low: { pos: [-13, 1.35, canalZ(-13) + 0.7], look: [0, -0.35, canalZ(0)], fov: 44 } as Cam, lowEnd: { pos: [3, 1.35, canalZ(3) + 0.7], look: [16, -0.3, canalZ(16)], fov: 44 } as Cam,
    /** high three-quarter over the whole land */ high: { pos: [-13, 12.5, 25], look: [2, 0, -3], fov: 40 } as Cam, highEnd: { pos: [-4, 9, 22], look: [5, 0, -4], fov: 38 } as Cam,
    /** eye level on a bund, paddy in front, village behind */ village: { pos: [2, 1.5, -2.6], look: [15, 1.5, -22], fov: 42 } as Cam,
  },
};
export const CANAL_STAGE: Partial<Stage3DProps> = { exposure: 0.8, env: 'day', envIntensity: 0.3, bg: '#cfdde6', vignette: 0.35 };
/** 0 = the plot next to the head, 1 = the last; the wave runs downstream and outwards. Same formula in the shaders. */
const plotOrd = (i: number, j: number) => { const h = Math.sin(i * 12.9 + j * 78.2) * 43758.5; return clamp01((i + 0.5) / 5.6 * 0.72 + Math.max(0, Math.abs(j + 0.5) - 0.5) * 0.105 + (h - Math.floor(h)) * 0.07); };
const FIELD_GLSL = `${GLZ}
  uniform float uDig, uFlowX, uFlow, uGrow; uniform sampler2D uN;
  // plot id (x index, signed row), distance to the nearest bund, order in the wave
  vec4 plot(vec2 p, float w){ float a = abs(w) - ${P0.toFixed(2)}; float i = floor((p.x + 15.0) / ${PX.toFixed(2)}), j = floor(a / ${PW.toFixed(2)}); vec2 f = vec2(fract((p.x + 15.0) / ${PX.toFixed(2)}) * ${PX.toFixed(2)}, fract(a / ${PW.toFixed(2)}) * ${PW.toFixed(2)}); float e = min(min(f.x, ${PX.toFixed(2)} - f.x), min(f.y, ${PW.toFixed(2)} - f.y));
    float jj = w > 0.0 ? j : -j - 1.0, h = fract(sin(i * 12.9 + jj * 78.2) * 43758.5); float o = clamp((i + 0.5) / 5.6 * 0.72 + max(0.0, abs(jj + 0.5) - 0.5) * 0.105 + h * 0.07, 0.0, 1.0); if (a < 0.0 || p.x < -15.0 || p.x > 30.6 || (w > 0.0 ? j > 2.0 : j > 1.0)) o = -1.0; return vec4(e, o, h, j); }
  float outD(vec2 p, float w){ float a = abs(w) - 3.40, far = w > 0.0 ? 19.2 : 12.8; return length(vec2(max(max(-15.0 - p.x, p.x - 30.6), 0.0), max(max(-a, a - far), 0.0))); }
  float wetOf(float o){ return o < 0.0 ? 0.0 : max(smoothstep(o * 0.72, o * 0.72 + 0.12, uFlow - 0.16), smoothstep(o * 0.6, o * 0.6 + 0.1, uGrow)); }
  float digK(float x){ return max(smoothstep(-14.2, -15.2, x), smoothstep(uDig + 0.9, uDig - 1.6, x + 0.5 * sin(x * 3.0))); }
  float HH(vec2 p){ float w = p.y - cz(p.x), aw = abs(w); vec4 n = texture2D(uN, p * 0.045), m = texture2D(uN, p * 0.31); float k = digK(p.x), old = smoothstep(-14.4, -15.4, p.x);
    float g = (n.r - 0.5) * 0.1; vec4 q = plot(p, w); float inP = step(0.0, q.y);
    float wet = wetOf(q.y); g = mix(g, (n.r - 0.5) * 0.02 - 0.05, inP); g += inP * (1.0 - wet) * (0.035 * sin(p.y * 9.0 + n.g * 5.0) + (m.b - 0.5) * 0.06) * smoothstep(0.35, 0.7, q.x);
    g += 0.27 * smoothstep(0.52, 0.06, mix(outD(p, w), q.x, inP) + (m.g - 0.5) * 0.12);
    vec4 sm = texture2D(uN, p * 0.13); float bank = smoothstep(1.2, 1.95, aw) * smoothstep(3.25, 2.1, aw); g += k * (1.0 - 0.45 * old) * bank * max(0.12, 0.34 + 0.5 * (sm.g - 0.5) + 0.22 * (m.g - 0.5) + 0.06 * (m.b - 0.5));
    g -= k * 0.95 * smoothstep(1.62, 0.62, aw + (1.0 - old) * (m.g - 0.5) * 0.22); g += smoothstep(-24.5, -28.5, p.x) * 3.1 + smoothstep(-24.0, -30.0, p.x) * (m.r - 0.5) * 0.5; return g; }`;
const terrainGeo = () => once('canal|terrain', () => {
  const xs: number[] = [], ws: number[] = []; for (let x = -34; x <= 40; x += x > -16 && x < 31 ? 0.2 : 0.4) xs.push(x);
  const half: number[] = []; let w = 0; while (w < 32) { half.push(w); w += w < 3.6 ? 0.11 : w < 17 ? 0.2 : 0.8; } for (let i = half.length - 1; i > 0; i--) ws.push(-half[i]); ws.push(...half);
  const P: number[] = [], ix: number[] = [], X = xs.length; ws.forEach((v, j) => xs.forEach((x, i) => { P.push(x, 0, canalZ(x) + v); if (i < X - 1 && j < ws.length - 1) { const a = j * X + i; ix.push(a, a + X, a + 1, a + 1, a + X, a + X + 1); } }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ix); return g;
});
type FieldU = { uDig: { value: number }; uFlowX: { value: number }; uFlow: { value: number }; uGrow: { value: number }; uN: { value: THREE.Texture }; uT: { value: number }; uSkyC: { value: THREE.Color }; uSunW: { value: THREE.Vector3 } };
const WATER_LV = -0.3;
const Terrain: React.FC<{ u: FieldU }> = ({ u }) => {
  const m = useMemo(() => {
    const q = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, envMapIntensity: 0.5 });
    q.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vQ; ${FIELD_GLSL}`)
        .replace('#include <beginnormal_vertex>', 'vec2 pp = position.xz; float h0 = HH(pp), hx = HH(pp + vec2(0.12, 0.0)), hz = HH(pp + vec2(0.0, 0.12)); vec3 objectNormal = normalize(vec3(h0 - hx, 0.12, h0 - hz));')
        .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, h0, position.z); vQ = transformed;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uT; uniform vec3 uSkyC, uSunW; varying vec3 vQ; ${FIELD_GLSL}\nfloat gWet;`)
        .replace('#include <map_fragment>', `{ vec2 p = vQ.xz; float w = p.y - cz(p.x), aw = abs(w); vec4 n = texture2D(uN, p * 0.05), m = texture2D(uN, p * 0.33), f = texture2D(uN, p * 1.7); { vec3 gn = normalize(cross(dFdx(vQ), dFdy(vQ))); float st = smoothstep(0.3, 0.65, abs(gn.z)); vec2 v2 = vec2(p.x, vQ.y + 0.4 * p.y); f = mix(f, texture2D(uN, v2 * 1.7), st); m = mix(m, mix(m, texture2D(uN, v2 * 0.9), 0.6), st); } vec4 q = plot(p, w); float inP = step(0.0, q.y), k = digK(p.x), wet = wetOf(q.y), field = inP * smoothstep(0.42, 0.56, q.x);
          vec3 dry = mix(vec3(0.27, 0.165, 0.085), vec3(0.41, 0.28, 0.15), n.r * 0.7 + 0.3 * q.z); dry *= 0.78 + 0.3 * m.g + 0.22 * f.b; 
          vec2 cr = vec2(texture2D(uN, p * 0.42 + 0.3).g, texture2D(uN, p * 0.42 + 0.7).g); float crack = smoothstep(0.035, 0.0, abs(cr.x - cr.y)) * 0.55; dry *= 1.0 - crack * field * (1.0 - wet);
          vec3 straw = vec3(0.56, 0.43, 0.2); dry = mix(dry, straw * (0.7 + 0.6 * f.b), field * smoothstep(0.45, 0.8, f.g) * 0.4);
          vec3 mud = vec3(0.115, 0.08, 0.05) * (0.8 + 0.5 * m.g); vec3 grass = mix(vec3(0.2, 0.22, 0.07), vec3(0.4, 0.34, 0.14), n.g) * (0.7 + 0.6 * f.b);
          vec3 c = mix(mix(grass, dry, smoothstep(0.3, 0.6, n.b * 0.5 + m.r * 0.5)), dry, inP); c = mix(c, mud, field * wet); c = mix(c, mix(dry * 0.85, grass, 0.35 + 0.5 * wet), 1.0 - smoothstep(0.38, 0.56, mix(outD(p, w), q.x, inP)));
          vec3 fresh = mix(vec3(0.30, 0.155, 0.08), vec3(0.42, 0.25, 0.14), m.g) * (0.78 + 0.2 * f.b + 0.24 * texture2D(uN, vec2(p.x, p.y + vQ.y) * 0.62).b); c = mix(c, fresh, k * smoothstep(-15.0, -13.5, p.x) * smoothstep(3.3, 2.7, aw + (m.g - 0.5) * 0.9));
          float under = smoothstep(uFlowX + 2.2, uFlowX - 0.4, p.x + 0.8 * w * w + (m.g - 0.5) * 2.6); c *= mix(1.0, 0.5, smoothstep(${(WATER_LV + 0.16).toFixed(2)}, ${(WATER_LV + 0.02).toFixed(2)}, vQ.y) * under * k); c *= 1.0 - 0.45 * smoothstep(-0.1, -0.85, vQ.y);
          c = mix(c, grass * 0.9, smoothstep(-23.5, -26.0, p.x)); float gr = field * smoothstep(q.y * 0.62 + 0.16, q.y * 0.62 + 0.42, uGrow); c = mix(c, vec3(0.045, 0.1, 0.016) * (0.8 + 0.5 * f.b), gr * 0.75); gWet = field * smoothstep(0.35, 0.9, wet) * (1.0 - 0.7 * gr); diffuseColor.rgb = c; }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.55, gWet);')
        .replace('#include <emissivemap_fragment>', `{ vec3 V = normalize(cameraPosition - vQ); vec2 r = vec2(texture2D(uN, vQ.xz * 0.21 + uT * vec2(0.013, 0.01)).g - 0.5, texture2D(uN, vQ.zx * 0.23 - uT * 0.012).g - 0.5); vec3 N = normalize(vec3(r.x * 0.12, 1.0, r.y * 0.12)); float fr = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 4.6); vec3 R = reflect(-V, N); totalEmissiveRadiance += gWet * (uSkyC * fr * (0.75 + 0.5 * R.y) + vec3(1.0, 0.92, 0.75) * pow(max(dot(R, uSunW), 0.0), 260.0) * 3.0); diffuseColor.rgb *= 1.0 - fr * gWet; }`);
    }; return q;
  }, [u]);
  return <mesh geometry={terrainGeo()} material={m} receiveShadow frustumCulled={false} />;
};
/** the moving water in the channel, with a foaming front */
const CanalWater: React.FC<{ u: FieldU }> = ({ u }) => {
  const g = once('canal|water', () => { const P: number[] = [], ix: number[] = [], n = 120; for (let i = 0; i <= n; i++) { const x = mix(-24.5, FAR_X + 3, i / n); for (const s of [-1.4, 1.4]) P.push(x, WATER_LV, canalZ(x) + s); if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(ix); return q; });
  const m = useMemo(() => new THREE.ShaderMaterial({ uniforms: u as unknown as U, transparent: true, side: THREE.DoubleSide,
    vertexShader: `uniform float uFlowX; varying vec3 vW; void main(){ vec3 p = position; p.y -= 0.42 * smoothstep(uFlowX - 5.0, uFlowX + 0.3, p.x); vW = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uT, uFlowX, uDig; uniform vec3 uSkyC, uSunW; uniform sampler2D uN; varying vec3 vW; ${GLZ}
      void main(){ float w = vW.z - cz(vW.x); vec2 s = vec2(vW.x - uT * 1.15, w); vec4 a = texture2D(uN, s * vec2(0.16, 0.42)), b = texture2D(uN, (s + vec2(uT * 0.35, 0.0)) * vec2(0.55, 1.1) + 0.3), e = texture2D(uN, s * vec2(1.3, 2.3));
        float tongue = uFlowX - 0.9 * w * w - 0.5 * w + (texture2D(uN, vec2(w * 0.32 + vW.x * 0.03, vW.x * 0.04)).r - 0.5) * 5.0 + (texture2D(uN, vec2(w * 1.1, vW.x * 0.12)).g - 0.5) * 1.6 + (e.g - 0.5) * 0.25; /* thin fingers feeling their way over the dry bed */ if (vW.x > tongue || vW.x > uDig) discard; float edge = tongue - vW.x;
        vec3 V = cameraPosition - vW; float dist = length(V); V /= dist; float fade = 1.0 / (1.0 + dist * 0.05);
        // running ripples: a few crossing wave trains, bent by noise, carried by the stream; plus fine shiver
        vec2 q = s + (vec2(a.g, a.b) - 0.5) * 0.55, gr = vec2(0.0); float amp = 0.1; vec2 dir = vec2(1.0, 0.25); float k = 6.5;
        for (int i = 0; i < 6; i++) { float ph = dot(q, dir) * k + uT * (1.0 + float(i) * 0.7) + (b.g - 0.5) * 2.6; float cs = cos(ph); gr += dir * cs * (0.55 + 0.45 * sin(ph * 0.5 + 1.3)) * amp; dir = mat2(0.36, 0.93, -0.93, 0.36) * dir; k *= 1.47; amp *= 0.86; }
        gr += (vec2(e.a, b.a) - 0.5) * 0.12; gr *= 0.6 + 0.8 * a.r + 0.9 * smoothstep(2.5, 0.0, edge); vec3 N = normalize(vec3(-gr.x * fade, 1.0, -gr.y * fade)); float fr = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 3.6);
        vec3 R = reflect(-V, N); vec3 silt = mix(vec3(0.15, 0.1, 0.055), vec3(0.075, 0.08, 0.05), smoothstep(0.0, 14.0, edge));
        // what the ray meets: the bank (about 0.65 m above the water) or the sky
        float hit = max(R.y, 0.02) / max(abs(R.z), 0.02) * (1.75 - w * sign(R.z)); vec3 bankR = R.z > 0.0 ? vec3(0.09, 0.055, 0.035) : vec3(0.36, 0.22, 0.125); vec3 skyR = uSkyC * mix(1.25, 0.85, smoothstep(0.1, 0.7, R.y)); vec3 refl = mix(bankR * (0.8 + 0.4 * e.g), skyR, smoothstep(0.5, 0.75, hit));
        vec3 c = mix(silt * (0.75 + 0.5 * a.r), refl, clamp(fr + 0.06, 0.0, 0.93)); c += vec3(1.0, 0.9, 0.7) * pow(max(dot(R, uSunW), 0.0), 240.0) * 6.0;
        float foam = smoothstep(0.42, 0.0, edge) * smoothstep(0.2, 0.7, e.g) * 0.75 + smoothstep(0.62, 1.0, e.r * 0.8 + b.r * 0.3) * smoothstep(1.6, 0.0, edge) * 0.35; c = mix(c, vec3(0.5, 0.41, 0.29), clamp(foam, 0.0, 0.75));
        gl_FragColor = vec4(c, smoothstep(0.0, 0.25, edge) * mix(0.3, 0.97, smoothstep(0.0, 3.4, edge)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }), [u]);
  return <mesh geometry={g} material={m} frustumCulled={false} renderOrder={3} />;
};
/** what makes dug earth read as earth: broken clods on the banks and in the cut, and rough grass along the outer edge. They follow the ground's own height and the digging. */
const BankDetail: React.FC<{ u: FieldU }> = ({ u }) => {
  const [clods, grass] = useMemo(() => {
    const vs = (s: { uniforms: object; vertexShader: string }, body: string) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${FIELD_GLSL}\nvarying float vH;`).replace('#include <begin_vertex>', `vec2 io = instanceMatrix[3].xz; float kd = digK(io.x), gy = HH(io); vec3 transformed = position; ${body} vH = position.y;`).replace('#include <project_vertex>', 'vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); mvPosition.y += gy; mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;'); };
    const r = rng(733), o = new THREE.Object3D(), n = 4200, q0 = new THREE.IcosahedronGeometry(1, 1), P = q0.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.26 * Math.sin(x * 5.1 + z * 3.3) + 0.2 * Math.sin(y * 6.7 - x * 4.1 + 1); P.setXYZ(i, x * k, y * k * 0.72, z * k); } q0.computeVertexNormals();
    const cm = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.3 }); cm.onBeforeCompile = (s) => vs(s, 'transformed *= smoothstep(0.35, 0.95, kd);');
    const a = new THREE.InstancedMesh(q0, cm, n);
    for (let i = 0; i < n; i++) { const x = -14 + r() * 44, side = r() < 0.5 ? -1 : 1, w = side * (r() < 0.12 ? 0.5 + r() * 0.5 : 1.15 + Math.pow(r(), 0.8) * 2.0), sz = 0.016 + 0.05 * Math.pow(r(), 2.6); o.position.set(x, sz * 0.12, canalZ(x) + w); o.rotation.set(r() * 3, r() * 6, r() * 3); o.scale.setScalar(sz); o.updateMatrix(); a.setMatrixAt(i, o.matrix); const k = 0.7 + r() * 0.6; a.setColorAt(i, new THREE.Color(0.27 * k, 0.145 * k, 0.075 * k)); }
    const b = new Builder(); for (let i = 0; i < 7; i++) { const t = i * 2.4, l = 0.1 + r() * 0.13, d = 0.03 + r() * 0.06, bx = Math.cos(t) * 0.02, bz = Math.sin(t) * 0.02, hx = -Math.sin(t) * 0.006, hz = Math.cos(t) * 0.006; b.face([[bx - hx, -0.02, bz - hz], [bx + hx, -0.02, bz + hz], [bx + Math.cos(t) * d, l, bz + Math.sin(t) * d]], [Math.cos(t) * 0.3, 0.9, Math.sin(t) * 0.3], () => [0, 0], [1, 1, 1]); }
    const gg = b.geo(); gg.deleteAttribute('color'); const m = 2400, gm = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.5 }); gm.onBeforeCompile = (s) => { vs(s, ''); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.45 + 5.0 * clamp(vH, 0.0, 0.2);'); };
    const c = new THREE.InstancedMesh(gg, gm, m); for (let i = 0; i < m; i++) { const x = -24 + r() * 54, side = r() < 0.5 ? -1 : 1, w = side * (2.75 + Math.pow(r(), 1.4) * 1.3); o.position.set(x, 0, canalZ(x) + w); o.rotation.set(0, r() * 6, 0); o.scale.setScalar(0.7 + r() * 0.9); o.updateMatrix(); c.setMatrixAt(i, o.matrix); const y = r(), k = 0.75 + r() * 0.5; c.setColorAt(i, new THREE.Color(mix(0.2, 0.46, y) * k, mix(0.27, 0.38, y) * k, mix(0.07, 0.15, y) * k)); }
    for (const e of [a, c]) { e.frustumCulled = false; e.receiveShadow = true; } return [a, c];
  }, [u]);
  return <><primitive object={clods} /><primitive object={grass} /></>;
};
/** paddy: clumps of blades in rows; each plot rises when the wave reaches it */
const Paddy: React.FC<{ u: FieldU; wind: number }> = ({ u, wind }) => {
  const w = useU({ uWind: wind });
  const mesh = useMemo(() => {
    const items = once('canal|tufts', () => { const r = rng(501), o: number[] = []; for (let i = 0; i < 6; i++) for (const j of [-2, -1, 0, 1, 2]) { const ord = plotOrd(i, j), a = (j >= 0 ? j : -j - 1) * PW + P0, s = j >= 0 ? 1 : -1, st = Math.abs(j + 0.5) > 1 ? 0.42 : 0.34; for (let x = 0.7; x < PX - 0.6; x += st) for (let z = 0.7; z < PW - 0.6; z += st) { const X = -15 + i * PX + x + (r() - 0.5) * 0.1, W = s * (a + z + (r() - 0.5) * 0.1); o.push(X, canalZ(X) + W, r() * TAU, 0.8 + r() * 0.45, ord, r()); } } return o; });
    const b = new Builder(), r = rng(77); for (let i = 0; i < 9; i++) { const a = r() * TAU, l = 0.36 + r() * 0.2, q = 0.05 + r() * 0.16, bx = Math.cos(a) * 0.035, bz = Math.sin(a) * 0.035, t: V3 = [-Math.sin(a) * 0.012, 0, Math.cos(a) * 0.012], m: V3 = [bx + Math.cos(a) * q * 0.4, l * 0.62, bz + Math.sin(a) * q * 0.4], e: V3 = [bx + Math.cos(a) * q, l * (0.92 - q), bz + Math.sin(a) * q]; const n: V3 = [Math.cos(a) * 0.4, 0.85, Math.sin(a) * 0.4];
      b.face([[bx - t[0], 0, bz - t[2]], [bx + t[0], 0, bz + t[2]], [m[0] + t[0], m[1], m[2] + t[2]], [m[0] - t[0], m[1], m[2] - t[2]]], n, () => [0, 0], [1, 1, 1]); b.face([[m[0] - t[0], m[1], m[2] - t[2]], [m[0] + t[0], m[1], m[2] + t[2]], e], n, () => [0, 0], [1, 1, 1]); }
    const g = b.geo(); g.deleteAttribute('color'); const n = items.length / 6, A = new Float32Array(n * 2), mt = new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide, envMapIntensity: 0.5 });
    mt.onBeforeCompile = (s) => { Object.assign(s.uniforms, u, w);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aO; uniform float uGrow, uT, uWind; varying vec2 vB; varying float vS;')
        .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * normalize(mix(mat3(instanceMatrix) * objectNormal, vec3(0.0, 1.0, 0.0), 0.35));')
        .replace('#include <begin_vertex>', `float gk = smoothstep(aO.x * 0.62 + 0.1, aO.x * 0.62 + 0.38, uGrow + (aO.y - 0.5) * 0.05); vec3 transformed = position * vec3(0.6 + 1.1 * gk, 1.0, 0.6 + 1.1 * gk) * smoothstep(0.0, 0.15, gk) * vec3(1.0, 0.3 + 0.7 * gk, 1.0); vec2 io = instanceMatrix[3].xz;
          float gu = sin(uT * 1.5 + io.x * 0.55 + io.y * 0.32) * 0.6 + sin(uT * 3.7 + io.x * 1.7 - io.y) * 0.25; float bd = position.y * position.y * uWind * 0.75; transformed.xz += vec2(0.55 + 0.45 * gu, 0.4 * gu) * bd; vB = vec2(position.y / 0.5, aO.y); vS = gu;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGrow; uniform vec3 uSunW; varying vec2 vB; varying float vS;')
        .replace('#include <map_fragment>', 'diffuseColor.rgb = mix(vec3(0.05, 0.12, 0.018), mix(vec3(0.17, 0.36, 0.045), vec3(0.3, 0.44, 0.07), vB.y), clamp(vB.x, 0.0, 1.0)) * (1.0 + 0.22 * vS);')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.95, 0.5) * 0.32 * clamp(vB.x, 0.0, 1.0);'); };
    const im = new THREE.InstancedMesh(g, mt, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { o.position.set(items[i * 6], -0.06, items[i * 6 + 1]); o.rotation.set(0, items[i * 6 + 2], 0); o.scale.setScalar(items[i * 6 + 3]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); A[i * 2] = items[i * 6 + 4]; A[i * 2 + 1] = items[i * 6 + 5]; }
    g.setAttribute('aO', new THREE.InstancedBufferAttribute(A, 2)); im.frustumCulled = false; im.receiveShadow = true; return im;
  }, [u, w]);
  return <primitive object={mesh} visible={u.uGrow.value > 0.02} />;
};
const strawMat = () => once('straw', () => { const N = 512, a = field(121, 90, 4, 3, N), b = field(122, 5, 5, 4, N), c = field(123, 30, 10, 3, N); return new THREE.MeshStandardMaterial({ ...bakeSet('straw', N, [1.6, 1.2], 1.3, (i, x, y, o) => { const lay = (y / N * 5) % 1, k = (0.5 + 0.55 * a[i] + 0.35 * (b[i] - 0.5) + 0.2 * (c[i] - 0.5)) * (0.72 + 0.4 * lay); o.r = 176 * k; o.g = 142 * k; o.b = 88 * k; o.h = a[i] * 30 + lay * 26; o.ro = 0.95; }), vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.4 }); });
/** one thatched hut, 4.2 x 3.2 m, door toward +Z. Two merged pieces: walls and roof */
const hutWalls = () => once('hut|walls', () => { const b = new Builder([2.6, 2.6], (x, y) => { const k = 0.7 + 0.3 * ss(0, 0.7, y); return [k, k, k]; }), mud: V3 = [0.92, 0.72, 0.52], red: V3 = [0.62, 0.3, 0.2]; b.box([0, 0.16, 0.15], [4.7, 0.32, 3.9], { ch: 0.06, col: red }); b.box([0, 1.25, 0], [4.0, 2.0, 3.0], { ch: 0.05, col: mud }); b.box([0, 0.5, 0], [4.04, 0.4, 3.04], { ch: 0.03, col: [1, 0.97, 0.9] }); b.box([0.5, 1.12, 1.49], [0.86, 1.6, 0.06], { col: [0.1, 0.07, 0.05] }); for (const s of [-1, 1]) b.box([0.5 + s * 0.47, 1.12, 1.52], [0.09, 1.7, 0.09], { col: [0.35, 0.22, 0.14] }); b.box([-1.15, 1.45, 1.49], [0.5, 0.5, 0.06], { col: [0.12, 0.08, 0.06] }); for (const x of [-2.15, -0.7, 1.7, 2.2]) b.add(new THREE.CylinderGeometry(0.05, 0.06, 1.9, 7), [x, 1.2, 1.95], { col: [0.4, 0.28, 0.18] }); return b.geo(); });
const hutRoof = () => once('hut|roof', () => { const n = 72, m = 12, P: number[] = [], U: number[] = [], C: number[] = [], ix: number[] = [], r = rng(61); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, v = j / m, sq = Math.pow(Math.pow(Math.abs(Math.cos(a)), 5) + Math.pow(Math.abs(Math.sin(a)), 5), -0.2), rx = mix(1.35, 2.95, v), rz = mix(0.05, 2.45, v), st = Math.sin(v * Math.PI * 4) * 0.02, sh = j === m ? (r() - 0.5) * 0.14 : 0; P.push(Math.cos(a) * rx * sq * 0.93, 3.75 - 2.1 * Math.pow(v, 0.93) + st + sh - (v > 0.9 ? 0.06 : 0), Math.sin(a) * rz * sq * 0.93); U.push((i / n) * 9, v * 2.4); const k = (0.75 + 0.35 * v) * (0.9 + r() * 0.2); C.push(k, k * 0.98, k * 0.95); if (i < n && j < m) { const q = j * (n + 1) + i; ix.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; });
const ridgeRoll = () => once('hut|ridge', () => new Builder([1.6, 1.2]).tube([[-1.45, 3.7, 0], [-1.2, 3.82, 0], [0, 3.86, 0], [1.2, 3.82, 0], [1.45, 3.7, 0]], [0.08, 0.17, 0.18, 0.17, 0.08], 9, { col: [0.8, 0.74, 0.66] }).geo());
/** a palm crown at the origin (fronds) and its trunk below, 8 m high */
const palmTrunk = () => once('palm|trunk', () => { const n = 18; return new Builder([0.6, 0.5], (x, y) => { const k = 0.6 + 0.4 * Math.abs(Math.sin(y * 9)); return [k, k * 0.97, k * 0.92]; }).tube(Array.from({ length: n }, (_, i): V3 => { const v = i / (n - 1); return [0.9 * v * v - 0.2 * v, 8 * v, 0.25 * Math.sin(v * 2)]; }), Array.from({ length: n }, (_, i) => mix(0.21, 0.11, i / (n - 1)) * (i === 0 ? 1.5 : 1)), 10, { col: [0.3, 0.255, 0.205] }).geo(); });
const palmCrown = () => once('palm|crown', () => { const b = new Builder(), r = rng(19); for (let f = 0; f < 17; f++) { const a = f * 2.4 + r() * 0.3, el = mix(1.15, -0.45, f / 16) + (r() - 0.5) * 0.2, L = 2.7 + r() * 0.5, N = 27, pt = (v: number): V3 => { const d = L * v, dr = 0.42 * d * d * 0.42; return [Math.cos(a) * d * Math.cos(el), d * Math.sin(el) - dr, Math.sin(a) * d * Math.cos(el)]; }; const k0 = f > 13 ? 1.2 : 1;
    b.tube([0, 0.3, 0.6, 1].map(pt), [0.035, 0.026, 0.016, 0.004], 5, { col: [0.5, 0.5, 0.2] }); for (let i = 1; i < N; i++) for (const s of [-1, 1]) { const v = i / N, p = pt(v), q = pt(v + 0.034), l = 0.7 * Math.pow(Math.sin(Math.PI * (0.12 + 0.86 * v)), 0.6), side: V3 = [-Math.sin(a) * s, 0, Math.cos(a) * s], e: V3 = [p[0] + side[0] * l + Math.cos(a) * l * 0.45, p[1] - l * (0.42 + 0.3 * r()), p[2] + side[2] * l + Math.sin(a) * l * 0.45], c = k0 * (0.75 + r() * 0.4); b.face([p, q, e], [side[0] * 0.3, 0.9, side[2] * 0.3], () => [0, 0], f > 14 ? [0.5 * c, 0.36 * c, 0.14 * c] : [0.13 * c, 0.24 * c, 0.045 * c]); } } return b.geo(); });
const windy = (key: string, make: () => THREE.MeshStandardMaterial, amp: number) => once(`windy|${key}`, () => { const m = make(), u = { uT: { value: 0 }, uAmp: { value: amp } }; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uAmp;').replace('#include <begin_vertex>', 'vec3 transformed = position; { float ph = instanceMatrix[3].x * 1.3 + instanceMatrix[3].z, l = length(position.xz); transformed += uAmp * l * vec3(sin(uT * 1.4 + ph), 0.8 * sin(uT * 2.3 + ph + position.x * 1.7 + position.z), cos(uT * 1.7 + ph)); }'); }; m.userData.u = u; return m; });
type PalmAt = { x: number; z: number; s: number; r: number };
const VILLAGE: { huts: [number, number, number, number][]; palms: PalmAt[] } = {
  huts: [[10.5, -21.5, 0.25, 1], [16.6, -24.2, -0.12, 1.08], [22.4, -21, -0.5, 0.95], [13.2, -28.6, 0.4, 0.95], [27.5, -26.5, -0.35, 1]],
  palms: [[7.6, -24, 1, 0.4], [13.4, -20.0, 0.86, 2.2], [14.4, -26.5, 1.12, 4], [19.6, -27.8, 1.05, 1], [20.4, -18.8, 0.8, 5.2], [25.4, -23.2, 1.1, 3], [30.4, -23, 0.95, 0], [3.2, -27, 0.95, 5], [-6, -29, 1.1, 1.6], [-9, -27.5, 0.9, 3.6], [33, -8, 1, 2]].map(([x, z, s, r]) => ({ x, z, s, r })),
};
const liningGeo = () => once('canal|lining', () => { // the old feeder's stone sides and the sluice in the bund
  const b = new Builder([1.8, 1.8], (x, y) => { const k = 1 - 0.45 * ss(-0.25, -0.5, y); return [k, k, k * 0.95]; }), r = rng(401), c = (): V3 => { const k = 0.8 + r() * 0.35; return [k, k * 1.02, k * 1.05]; };
  for (let x = -24.4; x < OLD_X - 0.2;) { const l = 0.75 + r() * 0.5, m = x + l / 2, z = canalZ(m); for (const s of [-1, 1]) { b.box([m, 0.06, z + s * 1.42], [l - 0.02, 0.22, 0.5], { ch: 0.025, col: c(), seed: Math.floor(r() * 1e5) + 1 }); b.box([m, -0.2, z + s * 1.26], [l - 0.02, 0.32, 0.3], { ch: 0.02, col: c(), seed: Math.floor(r() * 1e5) + 1 }); b.box([m, -0.52, z + s * 1.08], [l - 0.02, 0.34, 0.3], { ch: 0.02, col: c(), seed: Math.floor(r() * 1e5) + 1 }); } x += l; }
  const z = canalZ(-24.6); for (const s of [-1, 1]) { b.box([-25.1, 0.7, z + s * 1.45], [1.3, 2.9, 0.7], { ch: 0.05, col: c(), seed: 4 }); b.box([-24.6, 0.6, z + s * 2.9], [0.6, 2.4, 2.3], { ch: 0.05, col: c(), seed: 5 }); } b.box([-25.1, 2.3, z], [1.5, 0.42, 3.9], { ch: 0.06, col: c(), seed: 6 }); b.box([-25.2, 0.75, z], [0.16, 2.8, 2.3], { col: [0.28, 0.26, 0.24] }); for (const s of [-1, 1]) b.box([-24.95, 3.0, z + s * 0.5], [0.24, 1.2, 0.24], { ch: 0.03, col: c(), seed: 7 }); b.box([-24.95, 3.62, z], [0.3, 0.24, 1.5], { ch: 0.03, col: c(), seed: 8 });
  return b.geo();
});
const dryGround = () => once('dryGround', () => { const N = 512, a = field(131, 3, 3, 5, N), g = field(132, 50, 50, 3, N), q = field(133, 6, 6, 4, N); return new THREE.MeshStandardMaterial({ ...bakeSet('dryGround', N, [30, 30], 1, (i, x, y, o) => { const e = ss(0.45, 0.7, q[i]) * 0.6, k = 0.72 + 0.3 * a[i] + 0.2 * g[i]; o.r = mix(158, 118, e) * k; o.g = mix(132, 124, e) * k; o.b = mix(94, 66, e) * k; o.ro = 0.96; }), envMapIntensity: 0.4 }); });
/** pale hills on the horizon */
const farHills = (i: number) => once(`canal|hills${i}`, () => { const P: number[] = [], ix: number[] = [], n = 220, R = 250 + i * 30, H = i ? 34 : 17; for (let k = 0; k <= n; k++) { const a = -Math.PI * 1.02 + (k / n) * Math.PI * 1.5, x = Math.cos(a) * R, z = Math.sin(a) * R, h = H * (0.45 + 0.3 * Math.sin(k * 0.09 + i * 2) + 0.17 * Math.sin(k * 0.23 + 1 + i) + 0.07 * Math.sin(k * 0.61) + 0.03 * Math.sin(k * 1.7)); P.push(x, -4, z, x, Math.max(1, h), z); if (k < n) { const q = k * 2; ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); return g; });
const farLand = () => once('canal|far', () => { const s = new THREE.Shape(); s.moveTo(-420, -420); s.lineTo(420, -420); s.lineTo(420, 420); s.lineTo(-420, 420); s.closePath(); const h = new THREE.Path(); h.moveTo(-33, -30); h.lineTo(-33, 30); h.lineTo(39, 30); h.lineTo(39, -30); h.closePath(); s.holes.push(h); const g = new THREE.ShapeGeometry(s), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 30, uv.getY(i) / 30); return g; });
export type CanalFieldsProps = {
  /** seconds */ t: number; /** 0..1 the new channel is cut downstream, earth thrown up on both sides. Before it the old stone-lined piece is always there */ dig?: number;
  /** 0..1 water runs down the channel (its front reaches the end at 0.75) and into the plots. Needs dig to be ahead of it */ flow?: number; /** 0..1 plots turn wet and then green in a wave */ grow?: number; /** 0..1 */ wind?: number;
};
export const CanalFields: React.FC<CanalFieldsProps> = ({ t, dig = 1, flow = 1, grow = 0, wind = 0.5 }) => {
  const az = -52, el = 36, sd = dirOf(az, el), hz = C3('#cfdbe0');
  const u = useU({ uDig: digX(dig), uFlowX: flowX(flow), uFlow: clamp01(flow), uGrow: clamp01(grow), uN: noiseTex(), uT: t, uSkyC: C3('#9dbbd2'), uSunW: sd }) as FieldU;
  const pm = windy('palm', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.6 }), 0.02 + 0.035 * wind); (pm.userData.u as { uT: { value: number } }).uT.value = t;
  const spade = digX(dig), digging = dig > 0.01 && dig < 0.97;
  return (
    <>
      <SceneSetup near={0.15} far={700} fog={[hz, 34, 210]} />
      <Sky t={t} radius={320} top={C3('#4a86c4')} mid={C3('#a4c8e4')} low={C3('#e6ebe4')} sunDir={sd} sunCol={C3('#fff0d0')} glow={0.4} cloud={0.75} cloudCol={C3('#ffffff')} />
      <DayLight azimuth={az} elevation={el} intensity={1.3} sky={0.6} color="#ffe9c4" castShadow target={[4, 0, -6]} area={30} shadowSize={2048} />
      <mesh geometry={farLand()} material={dryGround()} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} />
      {[1, 0].map((i) => <mesh key={i} geometry={farHills(i)}><meshBasicMaterial color={i ? '#a9bccb' : '#93a9a6'} side={THREE.DoubleSide} fog={false} /></mesh>)}
      <Terrain u={u} /><CanalWater u={u} /><BankDetail u={u} /><Paddy u={u} wind={wind} />
      <mesh geometry={liningGeo()} material={hallStone()} castShadow receiveShadow />
      {/* village */}
      <Copies geometry={hutWalls()} material={vmat('plaster', '#fbfbf6')} items={VILLAGE.huts.map(([x, z, r, s]): Copy => ({ p: [x, -0.06, z], r: [0, r, 0], s }))} castShadow receiveShadow />
      <Copies geometry={hutRoof()} material={strawMat()} items={VILLAGE.huts.map(([x, z, r, s]): Copy => ({ p: [x, -0.06, z], r: [0, r, 0], s }))} castShadow receiveShadow />
      <Copies geometry={ridgeRoll()} material={strawMat()} items={VILLAGE.huts.map(([x, z, r, s]): Copy => ({ p: [x, -0.06, z], r: [0, r, 0], s }))} castShadow />
      <Copies geometry={palmTrunk()} material={flatV('#ffffff')} items={VILLAGE.palms.map((p): Copy => ({ p: [p.x, -0.1, p.z], r: [0, p.r, 0], s: p.s }))} castShadow receiveShadow />
      <Copies geometry={palmCrown()} material={pm} items={VILLAGE.palms.map((p): Copy => { const c = Math.cos(p.r), s = Math.sin(p.r), lx = 0.7, lz = 0.25 * Math.sin(2); return { p: [p.x + (lx * c + lz * s) * p.s, 8 * p.s - 0.1, p.z + (-lx * s + lz * c) * p.s], r: [0, p.r, 0], s: p.s }; })} castShadow receiveShadow />
      <Foliage id="canal|trees" kind="broad" sprays={canalTrees} t={t} wind={wind * 0.6} sunDir={sd} through={C3('#ffe9b0').multiplyScalar(0.3)} ambient={1.4} castShadow />
      <Copies geometry={treeTrunk()} material={flatV('#ffffff')} items={treeItems()} />
      {/* dust over the spades */}
      {digging && [0, 1, 2].map((i) => <Glow key={i} pos={[spade - i * 0.7, 0.5 + 0.35 * ((t * 0.5 + i * 0.33) % 1), canalZ(spade) + (i - 1) * 0.9]} size={2.6 + 1.2 * ((t * 0.5 + i * 0.33) % 1)} color="#a5835c" opacity={0.2 * (1 - ((t * 0.5 + i * 0.33) % 1))} />)}
    </>
  );
};
const flatV = (c: string) => once(`flatV|${c}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, vertexColors: true, envMapIntensity: 0.4 }));
const TREES: [number, number, number][] = [];
const treeTrunk = () => once('canal|trunk', () => new Builder().tube([[0, -0.1, 0], [0.03, 0.5, 0.02], [0.1, 1.1, 0]], [0.11, 0.075, 0.06], 7, { col: [0.13, 0.1, 0.075] }).geo());
const canalTrees = (): Spray[] => { const r = rng(431), out: Spray[] = []; TREES.length = 0; const one = (x: number, z: number, R: number, n: number, k: number, i: number) => { TREES.push([x, z, R]); out.push(...crownSprays([{ c: [x, R * 0.82, z], r: [R, R * 0.85, R] }, { c: [x + R * 0.6, R * 1.3, z + 0.6], r: [R * 0.65, R * 0.55, R * 0.65] }], n, [R * 0.42, R * 0.62], 800 + i, () => { const g = greens(r); return [g[0] * k, g[1] * k, g[2] * k]; })); };
  one(8.6, -27.5, 2.6, 110, 0.8, 1); one(24.6, -29.5, 3, 120, 0.75, 2); one(-14, -31, 2.8, 110, 0.75, 3); for (let i = 0; i < 78; i++) { const a = -3.3 + (i / 77) * 4.4 + (r() - 0.5) * 0.05, d = 66 + r() * 62; one(4 + Math.cos(a) * d, Math.sin(a) * d, 3 + r() * 3.2, 46, 0.75 + r() * 0.3, 10 + i); } return out; };
const treeItems = () => once('canal|trunks', () => { canalTrees(); return TREES.map(([x, z, R]): Copy => ({ p: [x, 0, z], s: R })); });

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// F. COUNTING FLOOR. Metres. Floor y = 0. Rows of white cotton sheets run along X; the first row is nearest the camera (+Z).
// The sacks stand along the back wall (z = -7), tall windows on the left (x = -8.5). No people. Coins carry no marks.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const CROW = 2.35, CZ0 = 2.6, CCOL = 2.7, COLS = 4, TW = 0.58, TD = 0.42, TH = 0.06;
const trayX = (c: number) => (c - (COLS - 1) / 2) * CCOL, rowZ = (r: number) => CZ0 - r * CROW;
/** every sheet lies a little differently: its middle (x, z) and its turn */
const lay = (r: number, c: number) => { const a = Math.sin(r * 5.7 + c * 3.1 + 0.6), b = Math.sin(r * 2.3 - c * 4.9 + 1.4), t = Math.sin(r * 3.3 + c * 7.7); return { x: trayX(c) + 0.15 * a, z: rowZ(r) + 0.15 * b, turn: 0.055 * t }; };
const PILE = { x: 0.55, z: 4.62, rx: 0.78, rz: 0.5, h: 0.2 };
export const COUNTING = {
  /** centre of a tray, on its bottom. row 0 = nearest, col 0..3 from the left */ tray: (row: number, col: number): V3 => [lay(row, col).x - 0.62, 0.008, lay(row, col).z + 0.06],
  /** where the coin stacks of that tray stand (middle of the group, on the cloth) */ stacks: (row: number, col: number): V3 => [lay(row, col).x + 0.12, 0.005, lay(row, col).z + 0.1],
  rows: 4, cols: COLS, /** middle of the large unsorted heap in the foreground, its top about 0.2 m up. pile={false} leaves this floor free */ pile: [PILE.x, 0, PILE.z] as V3, sacks: [0, 0.4, -6.4] as V3,
  cams: {
    /** from above at an angle */ high: { pos: [4.6, 3.1, 7.0], look: [-1.5, 0.1, 0.2], fov: 42 } as Cam, highEnd: { pos: [2.9, 2.2, 6.9], look: [-1.3, 0.1, 0.6], fov: 40 } as Cam,
    /** at floor height along the rows */ low: { pos: [2.7, 0.78, 5.7], look: [-2.2, 0.12, 0.6], fov: 38 } as Cam, lowEnd: { pos: [1.5, 0.62, 5.75], look: [-2.6, 0.2, 0.2], fov: 38 } as Cam,
    /** near one tray and its stacks */ near: { pos: [-1.35, 0.62, 3.75], look: [-1.55, 0.03, 2.72], fov: 36 } as Cam,
  },
};
export const COUNTING_STAGE: Partial<Stage3DProps> = { exposure: 0.95, env: 'lamp', envIntensity: 0.3, bg: '#d8c8a8', vignette: 0.3 };
const cotton = () => once('cotton', () => { const N = 512, a = field(141, 4, 4, 5, N), b = field(142, 9, 3, 4, N); return new THREE.MeshStandardMaterial({ ...bakeSet('cotton', N, [0.8, 0.8], 1, (i, x, y, o) => { const w = ((x >> 1) + (y >> 1)) & 1, k = 0.93 + 0.07 * a[i] - 0.03 * w; o.r = 216 * k; o.g = 212 * k; o.b = 200 * k; o.h = w * 0.18 + b[i] * 3; o.ro = 0.95; }), side: THREE.DoubleSide, envMapIntensity: 0.55 }); });
const hallTiles = () => once('count|tiles', () => { const N = 1024, a = field(151, 4, 4, 6, N), w = cells(152, 100, N), g = field(153, 9, 14, 5, N); return new THREE.MeshStandardMaterial({ ...bakeSet('count|tiles', N, [2.4, 2.4], 1, (i, x, y, o) => { const T = 4, u = (x / N * T) % 1, v = (y / N * T) % 1, e = Math.min(u, 1 - u, v, 1 - v) * 0.6, j = ss(0.004, 0.0018, e), id = (((Math.floor(x / N * T) * 5 + Math.floor(y / N * T) * 3) % 7) / 7), sp = w.id[i], vein = Math.pow(1 - Math.abs(2 * g[i] - 1), 14), k = (0.84 + 0.12 * a[i] + 0.05 * id + (sp > 0.86 ? 0.05 : sp < 0.1 ? -0.09 : 0) - 0.07 * vein) * (1 - 0.4 * j); o.r = 190 * k; o.g = 180 * k; o.b = 164 * k; o.h = -j * 1.2; o.ro = 0.2 + 0.08 * a[i] + 0.5 * j; }), envMapIntensity: 0.55 }); });
/** one cotton sheet, 2.3 x 1.35 m, edges and a few folds lifted; four different ones */
const sheetGeo = (k: number) => sheet(`csheet${k}`, 60, 36, (u, v) => { const x = (u - 0.5) * 2.3, z = (0.5 - v) * 1.35, r = Math.sin(x * 3.1 + z * 2.3 + k * 1.9) * Math.sin(z * 4.7 - x * 1.3 + k), e = Math.min(u, 1 - u, v, 1 - v), f = Math.pow(Math.max(0, r), 3) * 0.024 * ss(0.02, 0.1, e), n = 0.0035 * Math.max(0, Math.sin(x * 11 + k + 2 * Math.sin(z * 5))) * ss(0, 0.05, e), fold = 0.004 * Math.exp(-(((x - 0.02) / 0.012) ** 2)); const flatK = 1 - ss(-1.06, -0.98, x) * ss(0.62, 0.5, x) * ss(-0.36, -0.28, z) * ss(0.46, 0.36, z); return [x + 0.02 * Math.sin(z * 5 + k), 0.003 + (f + n) * flatK + fold, z + 0.018 * Math.sin(x * 4 + k * 2)]; }, [2.3, 1.35]);
const trayGeo = () => once('count|tray', () => { const b = new Builder([0.3, 0.3]), t = 0.004, w = TW, d = TD, h = TH; b.box([0, t / 2, 0], [w, t, d], { ch: 0.0012 }); for (const s of [-1, 1]) { b.box([0, h / 2, s * (d / 2)], [w, h, t], { ch: 0.0012 }); b.box([s * (w / 2), h / 2, 0], [t, h, d], { ch: 0.0012 }); }
  const R: V3[] = []; for (const [cx, cz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 4; i++) { const a = (a0 + i / 4) * Math.PI / 2; R.push([cx * (w / 2 - 0.014) + Math.cos(a) * 0.022, h, cz * (d / 2 - 0.014) + Math.sin(a) * 0.022]); } R.push(R[0], R[1]); b.tube(R, R.map(() => 0.0062), 8); for (const s of [-1, 1]) b.tube([[s * (w / 2 + 0.006), h * 0.72, -0.05], [s * (w / 2 + 0.035), h * 0.82, -0.04], [s * (w / 2 + 0.035), h * 0.82, 0.04], [s * (w / 2 + 0.006), h * 0.72, 0.05]], [0.004, 0.004, 0.004, 0.004], 7); return b.geo(); });
/** what metal sees in this room: white ceiling, tall windows on the left, a pale floor */
const roomEnv = () => once('count|env', () => { const W = 128, H = 64, d = new Float32Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const el = (y + 0.5) / H * Math.PI - Math.PI / 2, az = (x + 0.5) / W * TAU, i = (y * W + x) * 4; let v = el > 0.9 ? 0.75 : el > 0 ? 0.5 : 0.3; const s = Math.cos(az - Math.PI); if (el > 0.1 && el < 0.75 && s > 0.35 && Math.sin(az * 22) > -0.3) v = 3.6; if (el > 0.98 && Math.sin(az * 6) > 0.6) v = 1.7; d[i] = v; d[i + 1] = v * (v > 3 ? 0.99 : 0.965); d[i + 2] = v * (v > 3 ? 0.98 : 0.9); d[i + 3] = 1; } const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
/** a plain coin: raised rim, no marks. radius 1 */
const discGeo = (near: boolean) => once(`count|disc${near}`, () => new THREE.LatheGeometry((near ? [[1, -0.08], [1, 0.06], [0.95, 0.08], [0.86, 0.078], [0.8, 0.058], [0, 0.058]] : [[1, -0.08], [1, 0.07], [0, 0.07]]).map(([r, y]) => new THREE.Vector2(r, y)), near ? 18 : 10));
/** ten coins on top of one another, radius 1, height 1 */
const tenGeo = () => once('count|ten', () => { const p: [number, number][] = []; for (let i = 0; i < 10; i++) { const k = 0.985 + 0.03 * Math.abs(Math.sin(i * 2.7)); p.push([0.93, i / 10], [k, i / 10 + 0.018], [k, i / 10 + 0.082]); } p.push([0.95, 1], [0.86, 0.998], [0.8, 0.985], [0, 0.985]); const g = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 14), C: number[] = []; for (let i = 0; i <= 14; i++) p.forEach((_, j) => { const k = j < 30 && j % 3 === 0 ? 0.3 : 1; C.push(k, k, k); if (j < 30) { const ph = (i / 14) * TAU; g.attributes.normal.setXYZ(i * p.length + j, Math.sin(ph), 0.12, Math.cos(ph)); } }); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; });
const stackMetal = (i: number) => once(`count|smetal${i}`, () => { const m = metalOf(i).clone(); m.vertexColors = true; m.roughness = 0.5; return m; });
const METALS = [['#e6ac3c', 0.34], ['#d6d8d8', 0.3], ['#c07040', 0.36]] as const;
const metalOf = (i: number) => once(`count|metal${i}`, () => new THREE.MeshStandardMaterial({ color: METALS[i][0], metalness: 1, roughness: METALS[i][1], envMap: roomEnv(), envMapIntensity: 1.25 }));
const mound = (x: number, z: number) => { const a = Math.pow(Math.abs(x) / (TW / 2 - 0.02), 2.6), b = Math.pow(Math.abs(z) / (TD / 2 - 0.02), 2.6), q = Math.max(0, 1 - a) * Math.max(0, 1 - b); return 0.012 + 0.125 * Math.pow(q, 0.7) + 0.012 * q * Math.sin(x * 21 + 1) * Math.sin(z * 25); };
const moundGeo = () => sheet('count|mound', 26, 20, (u, v) => { const x = (u - 0.5) * (TW - 0.02), z = (0.5 - v) * (TD - 0.02); return [x, mound(x, z), z]; }, [1, 1]);
const PER_TRAY = 600, NSTK = 32, COIN_R = 0.0142;
const heap = (seed: number) => once(`count|heap${seed}`, () => { const r = rng(seed * 91 + 3); return Array.from({ length: PER_TRAY }, () => { const e = 0.031; const x = (r() * 2 - 1) * (TW / 2 - e), z = (r() * 2 - 1) * (TD / 2 - e), d = 0.004; return { x, z, h: mound(x, z), sx: (mound(x + d, z) - mound(x - d, z)) / (2 * d), sz: (mound(x, z + d) - mound(x, z - d)) / (2 * d), a: r() * TAU, tx: (r() - 0.5) * 0.7, tz: (r() - 0.5) * 0.7, l: r(), k: 0.7 + r() * 0.45, w: r() }; }); });
const FloorCoins: React.FC<{ rows: number; fill: number }> = ({ rows, fill }) => {
  const f = clamp01(fill), R = rows;
  const sets = useMemo(() => METALS.map((_, m) => { const cs = Array.from({ length: R * COLS }, (_, i) => [Math.floor(i / COLS), i % COLS] as const).filter(([r, c]) => (r + c) % 3 === m); const near = cs.filter(([r]) => r === 0), far = cs.filter(([r]) => r > 0);
    const mk = (g: THREE.BufferGeometry, n: number, mt = metalOf(m)) => { const q = new THREE.InstancedMesh(g, mt, Math.max(1, n)); q.frustumCulled = false; q.castShadow = q.receiveShadow = true; return q; };
    const cr = rng(m + 5), paint = (q: THREE.InstancedMesh, n: number, lo = 0.72, w = 0.4) => { for (let i = 0; i < n; i++) { const k = lo + cr() * w; q.setColorAt(i, new THREE.Color(k, k * (0.95 + cr() * 0.05), k * (0.88 + cr() * 0.1))); } return q; };
    const sk = paint(mk(tenGeo(), cs.length * NSTK, stackMetal(m)), cs.length * NSTK, 0.8, 0.25); sk.receiveShadow = false; /* the shadow map is too coarse for a 3 cm stack */ return { cs, near, far, a: paint(mk(discGeo(true), near.length * PER_TRAY), near.length * PER_TRAY), b: paint(mk(discGeo(false), far.length * PER_TRAY), far.length * PER_TRAY), s: sk, m: paint(mk(moundGeo(), cs.length), cs.length, 0.5, 0) }; }), [R]);
  const o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  const n1 = Math.round(PER_TRAY * Math.min(1, 0.05 + 1.5 * f)), hk = ss(0.08, 1, f) * 0.85 + 0.15 * f;
  for (const q of sets) {
    for (const [im, list] of [[q.a, q.near], [q.b, q.far]] as const) { let i = 0; for (const [r, c] of list) { const T = COUNTING.tray(r, c), hp = heap(r * 4 + c); for (let e = 0; e < n1; e++) { const k = hp[e], lay = 0.003 + 0.007 * k.l * Math.min(1, f * 3); o.position.set(T[0] + k.x, T[1] + 0.005 + Math.max(0, k.h - 0.012) * hk + lay, T[2] + k.z); o.rotation.set(-k.sz * hk * 0.9 + k.tx * (0.15 + 0.5 * hk), 0, k.sx * hk * 0.9 + k.tz * (0.15 + 0.5 * hk)); o.scale.setScalar(COIN_R); o.updateMatrix(); im.setMatrixAt(i++, o.matrix); } } im.count = i; im.instanceMatrix.needsUpdate = true; }
    let i = 0; q.cs.forEach(([r, c], ci) => { const S = COUNTING.stacks(r, c), rr = rng(r * 31 + c * 7 + 2), done = f * NSTK; for (let e = 0; e < NSTK; e++) { const x = ((e % 8) - 3.5) * 0.052 + (rr() - 0.5) * 0.007, z = (1.5 - Math.floor(e / 8)) * 0.06 + (rr() - 0.5) * 0.007, a = rr() * TAU, g = Math.ceil(clamp01(done - e) * 10) / 10; if (g <= 0) continue; o.position.set(S[0] + x, S[1], S[2] + z); o.rotation.set(0, a, 0); o.scale.set(COIN_R, 0.0232 * g, COIN_R); o.updateMatrix(); q.s.setMatrixAt(i++, o.matrix); } const T = COUNTING.tray(r, c); o.position.set(T[0], T[1] + 0.003 - 0.012 * hk, T[2]); o.rotation.set(0, 0, 0); o.scale.set(1, Math.max(0.01, hk), 1); o.updateMatrix(); q.m.setMatrixAt(ci, o.matrix); }); q.s.count = i; q.s.instanceMatrix.needsUpdate = true; q.m.instanceMatrix.needsUpdate = true; q.m.visible = f > 0.12;
  }
  return <>{sets.map((q, i) => <React.Fragment key={i}><primitive object={q.a} /><primitive object={q.b} /><primitive object={q.s} /><primitive object={q.m} /></React.Fragment>)}</>;
};
const jute = () => once('jute', () => { const N = 512, a = field(161, 5, 5, 4, N); return new THREE.MeshStandardMaterial({ ...bakeSet('jute', N, [0.4, 0.4], 1, (i, x, y, o) => { const u = Math.abs(Math.sin(x * TAU / 16)), v = Math.abs(Math.sin(y * TAU / 16)), over = ((x >> 3) + (y >> 3)) & 1, h = over ? u : v, k = (0.62 + 0.4 * h) * (0.8 + 0.4 * a[i]); o.r = 178 * k; o.g = 152 * k; o.b = 114 * k; o.h = h * 1.1 + a[i] * 3; o.ro = 0.96; }), vertexColors: true, envMapIntensity: 0.4 }); });
const sackG = () => once('sack', () => { const b = new Builder(), n = 40, m = 16, P: V3[][] = []; const prof: [number, number][] = [[0.24, 0], [0.31, 0.025], [0.335, 0.12], [0.33, 0.28], [0.325, 0.44], [0.3, 0.56], [0.2, 0.64], [0.085, 0.685], [0.12, 0.74], [0.17, 0.8]];
  const at = (v: number) => { const q = v * (prof.length - 1), i = Math.min(prof.length - 2, Math.floor(q)), f = q - i; return [mix(prof[i][0], prof[i + 1][0], f), mix(prof[i][1], prof[i + 1][1], f)]; };
  for (let j = 0; j <= m; j++) { const row: V3[] = [], v = j / m, [R, y] = at(v); for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, pl = 1 + (v > 0.55 ? 0.1 * ss(0.55, 0.8, v) * Math.sin(a * 9 + 1) : 0) + 0.045 * Math.sin(a * 3 + v * 6) * Math.sin(v * 7 + a) + 0.02 * Math.sin(a * 7 - v * 11); row.push([Math.cos(a) * R * pl * 1.08, y, Math.sin(a) * R * pl * 0.92]); } P.push(row); }
  const ix: number[] = [], pos: number[] = [], uv: number[] = [], col: number[] = []; P.forEach((row, j) => row.forEach((p, i) => { pos.push(...p); uv.push(i / n * 5, p[1] * 2.5); const k = (0.62 + 0.38 * ss(0, 0.2, p[1])) * (j > 11 && j < 14 ? 0.72 : 1); col.push(k, k, k); if (i < n && j < m) { const q = j * (n + 1) + i; ix.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); void b; return g; });
const SACKS: Copy[] = (() => { const r = rng(171), o: Copy[] = []; for (let i = 0; i < 19; i++) { if (i === 9) continue; o.push({ p: [-6.5 + i * 0.72 + (r() - 0.5) * 0.08, 0, -6.45 + (r() - 0.5) * 0.12], r: [(r() - 0.5) * 0.08, r() * TAU, (r() - 0.5) * 0.08], s: [1, 0.92 + r() * 0.2, 1] }); if (i % 3 === 1) o.push({ p: [-6.2 + i * 0.72, 0, -5.82 + (r() - 0.5) * 0.1], r: [0.06, r() * TAU, 0.05], s: [0.95, 0.85 + r() * 0.15, 0.95] }); } return o; })();
const cleanPaint = () => once('count|paint', () => { const N = 256, a = field(181, 3, 3, 5, N), g = field(182, 60, 60, 2, N); return new THREE.MeshStandardMaterial({ ...bakeSet('count|paint', N, [2.6, 2.6], 1, (i, x, y, o) => { const k = 0.95 + 0.07 * a[i]; o.r = 226 * k; o.g = 221 * k; o.b = 206 * k; o.h = g[i] * 0.5 + a[i] * 2; o.ro = 0.8; }), vertexColors: true, envMapIntensity: 0.5 }); });
const countShell = () => once('count|shell', () => { const b = new Builder([2.6, 2.6]), w: V3 = [1, 0.985, 0.95], X = 8.5, Z = 7, H = 4.4; b.box([0, H / 2, -Z - 0.15], [X * 2 + 0.6, H, 0.3], { col: w }); b.box([0, H + 0.1, 0], [X * 2 + 0.6, 0.2, 20], { col: w }); b.box([X + 0.15, H / 2, 0], [0.3, H, Z * 2 + 6], { col: w });
  // left wall with five tall windows
  const n = 5, ww = 1.5, y0 = 1.0, y1 = 3.6; b.box([-X - 0.15, y0 / 2, 0], [0.3, y0, 20], { col: w }); b.box([-X - 0.15, (y1 + H) / 2, 0], [0.3, H - y1, 20], { col: w }); let z = -10; for (let i = 0; i <= n; i++) { const c = i < n ? -5 + i * 2.7 : 99, e = Math.min(10, c - ww / 2); b.box([-X - 0.15, (y0 + y1) / 2, (z + e) / 2], [0.3, y1 - y0, e - z], { col: w }); z = c + ww / 2; }
  for (let i = 0; i < n; i++) { const c = -5 + i * 2.7; for (const q of [-0.5, 0, 0.5]) b.box([-X - 0.12, (y0 + y1) / 2, c + q * ww * 0.98], [0.07, y1 - y0, 0.05], { col: [0.62, 0.6, 0.56] }); for (const y of [y0 + 0.02, 2.75, y1 - 0.02]) b.box([-X - 0.12, y, c], [0.07, 0.05, ww], { col: [0.62, 0.6, 0.56] }); b.box([-X + 0.03, y0 - 0.02, c], [0.2, 0.06, ww + 0.2], { ch: 0.01, col: [0.9, 0.88, 0.84] }); }
  return b.geo(); });
const countDado = () => once('count|dado', () => { const b = new Builder([1.8, 1.8]), c: V3 = [0.6, 0.64, 0.56]; b.box([0, 0.6, -6.985], [17, 1.2, 0.03], { col: c }); b.box([8.485, 0.6, 0], [0.03, 1.2, 20], { col: c }); b.box([-8.485, 0.49, 0], [0.03, 0.98, 20], { col: c }); b.box([0, 1.215, -6.98], [17, 0.03, 0.05], { ch: 0.006, col: [0.6, 0.5, 0.42] }); b.box([8.48, 1.215, 0], [0.05, 0.03, 20], { ch: 0.006, col: [0.6, 0.5, 0.42] }); return b.geo(); });
/** columns, ceiling beams, window frames of the back wall and a shelf rail: what makes the room a hall */
const COLUMNS: [number, number][] = [[-2.72, -0.93], [2.72, -0.93], [-2.72, -5.55], [2.72, -5.55]], BACK_WIN = [-5.45, 0, 5.45];
const countRoom = () => once('count|room', () => { const b = new Builder([2.6, 2.6], (x, y) => { const k = 0.8 + 0.2 * ss(0, 0.5, y); return [k, k, k]; }), H = 4.4, w: V3 = [1, 0.95, 0.85], g: V3 = [0.52, 0.6, 0.5], s: V3 = [0.86, 0.72, 0.52];
  for (const [x, z] of COLUMNS) { b.box([x, 0.09, z], [0.5, 0.18, 0.5], { ch: 0.02, col: s }); b.box([x, 0.7, z], [0.36, 1.05, 0.36], { ch: 0.03, col: g }); b.box([x, 1.25, z], [0.4, 0.06, 0.4], { ch: 0.012, col: s }); b.box([x, 2.5, z], [0.34, 2.46, 0.34], { ch: 0.03, col: w }); b.box([x, 3.78, z], [0.46, 0.12, 0.46], { ch: 0.03, col: s }); b.box([x, 3.9, z], [0.6, 0.12, 0.6], { ch: 0.03, col: w }); }
  for (const x of [-2.72, 2.72]) b.box([x, 4.15, 0], [0.4, 0.42, 14], { ch: 0.02, col: w }); for (const z of [-5.55, -0.93, 3.7]) b.box([0, 4.2, z], [17, 0.32, 0.3], { ch: 0.02, col: w });
  for (const x of [-8.2, -2.72, 2.72, 8.2]) b.box([x, 2.1, -6.92], [0.5, 4.2, 0.2], { ch: 0.02, col: w }); b.box([0, 3.86, -6.9], [17, 0.12, 0.18], { ch: 0.02, col: s });
  for (const c of BACK_WIN) { const W2 = 2.5, y0 = 1.55, y1 = 3.4; for (const y of [y0, y1]) b.box([c, y, -6.95], [W2 + 0.24, 0.12, 0.16], { ch: 0.015, col: s }); for (const x of [-1, 1]) b.box([c + x * (W2 / 2 + 0.05), (y0 + y1) / 2, -6.95], [0.12, y1 - y0, 0.16], { ch: 0.015, col: s });
    // a pierced lattice
    for (let i = 1; i < 12; i++) b.box([c - W2 / 2 + (i * W2) / 12, (y0 + y1) / 2, -6.96], [0.045, y1 - y0, 0.05], { col: [0.62, 0.5, 0.36] }); for (let i = 1; i < 9; i++) b.box([c, y0 + (i * (y1 - y0)) / 9, -6.96], [W2, 0.045, 0.05], { col: [0.62, 0.5, 0.36] }); }
  return b.geo(); });
const hangLamp = () => once('count|lamp', () => { const b = new Builder(); b.tube([[0, 0, 0], [0, 1.0, 0]], [0.008, 0.008], 6, { col: [0.2, 0.15, 0.1] }); b.add(new THREE.LatheGeometry([[0.2, -0.02], [0.19, 0.03], [0.1, 0.12], [0.03, 0.15], [0.02, 0.2]].map(([r, y]) => new THREE.Vector2(r, y)), 24), [0, 0, 0], { col: [0.72, 0.5, 0.2] }); return b.geo(); });
/** the day's gifts before sorting: one broad heap of mixed plain coins on a yellow cloth */
const pileH = (x: number, z: number) => { const a = Math.atan2(z / PILE.rz, x / PILE.rx), e = Math.hypot(x / PILE.rx, z / PILE.rz) / (1 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7)); return PILE.h * Math.pow(Math.max(0, 1 - e * e), 1.15) * (1 + 0.12 * Math.sin(x * 9 + 2) * Math.sin(z * 11)); };
const CoinHeap: React.FC = () => {
  const parts = useMemo(() => { const r = rng(909), o = new THREE.Object3D(); o.rotation.order = 'YXZ'; const list: THREE.Object3D[] = [], N = 6600;
    METALS.forEach((_, m) => { const n = N / 3, q = new THREE.InstancedMesh(discGeo(false), metalOf(m), n); for (let i = 0; i < n; i++) { const stray = r() < 0.05, a = r() * TAU, d = stray ? 0.96 + r() * 0.24 : Math.sqrt(r()) * 1.02, x = Math.cos(a) * d * PILE.rx, z = Math.sin(a) * d * PILE.rz, e = 0.006, h = pileH(x, z), sx = (pileH(x + e, z) - pileH(x - e, z)) / (2 * e), sz = (pileH(x, z + e) - pileH(x, z - e)) / (2 * e), up = h > 0.01 ? 1 : 0.1; o.position.set(PILE.x + x, 0.008 + h + 0.006 * r(), PILE.z + z); o.rotation.set(-sz * 0.9 + (r() - 0.5) * 0.75 * up, 0, sx * 0.9 + (r() - 0.5) * 0.75 * up); o.scale.setScalar(COIN_R * (m === 2 ? 0.86 : 1.06)); o.updateMatrix(); q.setMatrixAt(i, o.matrix); const k = 0.68 + r() * 0.45; q.setColorAt(i, new THREE.Color(k, k * 0.98, k * 0.93)); } q.frustumCulled = false; q.castShadow = q.receiveShadow = true; list.push(q); }); return list; }, []);
  const core = sheet('count|pile', 60, 44, (u, v) => { const x = (u - 0.5) * 1.9, z = (0.5 - v) * 1.24, h = pileH(x, z); return [PILE.x + x, h > 0.004 ? h - 0.004 : -0.02, PILE.z + z]; }, [1, 1]);
  return <><mesh geometry={sheet('count|pilecloth', 60, 40, (u, v) => { const x = (u - 0.5) * 2.5, z = (0.5 - v) * 1.72, e = Math.min(u, 1 - u, v, 1 - v); return [PILE.x + x + 0.03 * Math.sin(z * 6), 0.004 + 0.011 * Math.max(0, Math.sin(x * 6 + 2 * Math.sin(z * 4)) * Math.sin(z * 7 - x)) * ss(1, 0.6, Math.hypot(x / 1.6, z / 1.1) < 0.55 ? 1 : 0.5) * ss(0, 0.06, e), PILE.z + z + 0.025 * Math.sin(x * 5)]; }, [2.5, 1.72])} material={once('count|yellow', () => { const m = cotton().clone(); m.color.set('#ffc94a'); return m; })} castShadow receiveShadow />
    <mesh geometry={core} material={flat('#a8803c', { roughness: 0.6, metalness: 0.35 })} receiveShadow />{parts.map((q, i) => <primitive key={i} object={q} />)}</>;
};
/** sunlight standing in the dusty air under each window */
const HallBeams: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const u = useU({ uT: t, uK: k, uN: noiseTex() });
  const m = useMemo(() => new THREE.ShaderMaterial({ uniforms: u as U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vU; varying float vI; void main(){ vU = uv; vI = modelMatrix[3].z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uK; uniform sampler2D uN; varying vec2 vU; varying float vI; void main(){ float n = texture2D(uN, vec2(vU.x * 0.6 + uT * 0.006, vU.y * 0.3 + vI * 0.37 - uT * 0.004)).r; float a = smoothstep(0.0, 0.2, vU.y) * smoothstep(1.0, 0.8, vU.y) * smoothstep(0.0, 0.08, vU.x) * smoothstep(1.0, 0.3, vU.x) * (0.45 + 0.9 * n) * uK; gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * a, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }), [u]);
  const g = once('count|beam', () => { const q = new THREE.BufferGeometry(), d = 7.4, e = d * Math.tan(24 * DEG), z = -d * Math.tan(8 * DEG); q.setAttribute('position', new THREE.Float32BufferAttribute([-8.4, 1.0, 0, -8.4 + d, 1.0 - e, z, -8.4 + d, 3.6 - e, z, -8.4, 3.6, 0], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); q.setIndex([0, 1, 2, 0, 2, 3]); return q; });
  return <>{Array.from({ length: 5 }, (_, i) => [-0.45, -0.15, 0.15, 0.45].map((f) => <mesh key={`${i}${f}`} geometry={g} material={m} position={[0, 0, -5 + i * 2.7 + f]} renderOrder={12 + i} />))}</>;
};
export type CountingFloorProps = {
  /** seconds */ t: number; /** rows of sheets and trays 1..4 (4) */ rows?: number; /** 0..1 the trays fill with sorted coins and the stacks on the cloth grow */ fill?: number; /** bundles of blank paper slips beside the trays (true) */ slips?: boolean; /** the large unsorted heap on its own cloth in the foreground (true) */ pile?: boolean; /** visible sunbeams 0..1 (0.6) */ beams?: number; /** reflections in the floor (true) */ mirror?: boolean;
};
export const CountingFloor: React.FC<CountingFloorProps> = ({ t, rows = 4, fill = 1, slips = true, pile = true, beams = 0.6, mirror = true }) => {
  const R = Math.max(1, Math.min(4, Math.round(rows))), cellsRC = Array.from({ length: R * COLS }, (_, i) => [Math.floor(i / COLS), i % COLS] as const);
  const slipItems = once(`count|slips${R}`, () => { const o: Copy[] = [], bands: Copy[] = [], r = rng(191); for (const [a, c] of cellsRC) for (let i = 0; i < 6; i++) { const x = lay(a, c).x + 0.6 + (i % 3) * 0.135, z = lay(a, c).z - 0.12 + Math.floor(i / 3) * 0.2, rot = (r() - 0.5) * 0.34; if ((a * 3 + c + i) % 7 === 6) continue; o.push({ p: [x, 0.018, z], r: [0, rot, 0] }); bands.push({ p: [x, 0.018, z], r: [0, rot, 0] }); } return { o, bands }; });
  return (
    <>
      <SceneSetup near={0.06} far={120} fog={[C3('#dcc8a0'), 16, 70]} />
      <hemisphereLight args={['#fff0d6', '#a98a62', 1.0]} />
      <DayLight azimuth={-82} elevation={24} intensity={2.1} sky={0} color="#ffdfb0" castShadow target={[-1.5, 0, 0.5]} area={8.5} shadowSize={4096} />
      <pointLight position={[-6.5, 2.6, 1]} color="#ffeccb" intensity={20} distance={18} decay={1.4} />
      {mirror ? <PolishedFloor size={[17, 20]} at={[0, 3]} base={hallTiles} amount={0.62} res={0.4} tile={[2.4, 2.4]} blur={1.1} /> : <Floor size={[17, 20]} mat={hallTiles()} tile={[2.4, 2.4]} position={[0, 0, 3]} receiveShadow />}
      <mesh geometry={countShell()} material={cleanPaint()} castShadow receiveShadow />
      <mesh geometry={countDado()} material={cleanPaint()} receiveShadow />
      <mesh geometry={countRoom()} material={cleanPaint()} castShadow receiveShadow />
      {BACK_WIN.map((x) => <mesh key={x} position={[x, 2.47, -6.985]}><planeGeometry args={[2.5, 1.85]} /><meshBasicMaterial color="#fff0cf" fog={false} /></mesh>)}
      {[-5.4, 0, 5.4].flatMap((x) => [-3.2, 1.4].map((z) => <group key={`${x}${z}`} position={[x, 3.05, z]}><mesh geometry={hangLamp()} material={once('count|lampm', () => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.45, side: THREE.DoubleSide }))} /><mesh position={[0, -0.03, 0]}><sphereGeometry args={[0.075, 16, 12]} /><meshBasicMaterial color="#fff1c8" fog={false} /></mesh><Glow pos={[0, -0.03, 0]} size={1.1} color="#ffc873" opacity={0.35} /></group>))}
      {beams > 0 && <HallBeams t={t} k={0.034 * beams} />}
      {pile && <CoinHeap />}
      <mesh position={[-9.6, 2.4, 1]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[26, 6]} /><meshBasicMaterial color="#e3dcc4" fog={false} /></mesh>
      {[0, 1, 2, 3].map((k) => <Copies key={k} geometry={sheetGeo(k)} material={cotton()} items={cellsRC.filter(([a, c]) => (a * 5 + c * 3) % 4 === k).map(([a, c]): Copy => ({ p: [lay(a, c).x, 0.002, lay(a, c).z], r: [0, lay(a, c).turn, 0] }))} castShadow receiveShadow />)}
      <Copies geometry={trayGeo()} material={once('count|steel', () => { return new THREE.MeshStandardMaterial({ color: '#c3c6c8', metalness: 1, roughness: 0.33, envMap: roomEnv(), envMapIntensity: 1 }); })} items={cellsRC.map(([a, c]): Copy => ({ p: COUNTING.tray(a, c), r: [0, 0, 0] }))} castShadow receiveShadow />
      <FloorCoins key={R} rows={R} fill={fill} />
      {slips && <><Copies geometry={boxGeo(0.066, 0.026, 0.145, undefined, { r: 0.002 })} material={flat('#b9bd9f')} items={slipItems.o} castShadow receiveShadow /><Copies geometry={boxGeo(0.0685, 0.0285, 0.024)} material={flat('#8d5a34')} items={slipItems.bands} /></>}
      <Copies geometry={sackG()} material={jute()} items={SACKS} castShadow receiveShadow />
      <Copies geometry={once('sacktie', () => new THREE.TorusGeometry(0.083, 0.011, 8, 24).rotateX(Math.PI / 2))} material={flat('#7a2c20')} items={SACKS.map((s) => ({ ...s, p: [s.p[0] + 0.685 * -Math.sin(s.r![2]), 0.685 * (s.s as V3)[1], s.p[2] + 0.685 * Math.sin(s.r![0])] as V3, s: 1 }))} />
      <Dust t={t * 1.5} centre={[-3, 1.6, 1]} size={[9, 2.8, 8]} count={260} mote={0.013} color="#ffeec4" opacity={0.5} />
    </>
  );
};

// ── gallery ──────────────────────────────────────────────────────────────────────────────────────────────────────────
type Shot = React.FC<{ t: number }>;
const go = (a: Cam, b: Cam, t: number, d = 7) => handheld(camPath([{ t: 0, ...a }, { t: d, ...b }], t), t, 0.5);
export const GALLERY_SETS: Record<string, Shot> = {
  'hills-dawn': ({ t }) => <Stage3D {...HILLS_STAGE} cam={go(HILLS.cams.start, HILLS.cams.end, t)}><HillsDawn t={t} sun={ss(-1, 7, t)} mist={0.75} /></Stage3D>,
  'hills-night': ({ t }) => <Stage3D {...HILLS_STAGE} cam={HILLS.cams.wide}><HillsDawn t={t} sun={ss(4, 9, t)} night={1 - ss(3, 7, t)} lamps={1 - ss(4, 7, t)} mist={0.8} /></Stage3D>,
  'hills-tower': ({ t }) => <Stage3D {...HILLS_STAGE} cam={HILLS.cams.tower}><HillsDawn t={t} sun={0.35} mist={0.6} /></Stage3D>,
  'tree-tank-wide': ({ t }) => <Stage3D shadows {...treeTankStage('dawn')} cam={go(TREE_TANK.cams.wide, TREE_TANK.cams.wideEnd, t)}><TreeTank t={t} time="dawn" /></Stage3D>,
  'tree-tank-day': ({ t }) => <Stage3D shadows {...treeTankStage('day')} cam={go(TREE_TANK.cams.wide, TREE_TANK.cams.wideEnd, t)}><TreeTank t={t} time="day" /></Stage3D>,
  'tree-tank-under': ({ t }) => <Stage3D shadows {...treeTankStage('day')} cam={go(TREE_TANK.cams.under, { pos: [-13.2, 1.5, 3.4], look: [-17.4, 7.0, 0], fov: 50 }, t)}><TreeTank t={t} time="day" /></Stage3D>,
  'tree-tank-close': ({ t }) => <Stage3D shadows {...treeTankStage('dawn')} cam={go(TREE_TANK.cams.close, { pos: [-12.9, 1.6, 1.4], look: [-15.7, 1.12, 0.35], fov: 32 }, t)}><TreeTank t={t} time="dawn" /></Stage3D>,
  'tree-night': ({ t }) => <Stage3D shadows {...treeTankStage('night')} cam={go(TREE_TANK.cams.wide, TREE_TANK.cams.wideEnd, t)}><TreeTank t={t} time="night" glow={ss(1.5, 4, t)} /></Stage3D>,
  'hall-walk': ({ t }) => <Stage3D shadows {...HALL_STAGE} cam={go(PILLARED_HALL.cams.entrance, PILLARED_HALL.cams.walkEnd, t)}><PillaredHall t={t} day={0.8} lamps={1} haze={0.6} /></Stage3D>,
  'hall-seat': ({ t }) => <Stage3D shadows {...HALL_STAGE} cam={go(PILLARED_HALL.cams.seat, { pos: [-0.35, 1.2, -2.6], look: [0, 1.25, -6.45], fov: 36 }, t)}><PillaredHall t={t} day={0} lamps={0.9} haze={0.6} shadow="lamp" /></Stage3D>,
  'hall-out': ({ t }) => <Stage3D shadows {...HALL_STAGE} cam={go(PILLARED_HALL.cams.outward, { pos: [-0.6, 1.55, -3.6], look: [0.2, 1.4, 4], fov: 44 }, t)}><PillaredHall t={t} day={1} lamps={0.8} haze={0.8} /></Stage3D>,
  // the same coins twice: left as they are, right with `glow` (dark hall 0.7, counting hall 0.75)
  'coins-glow-hall': ({ t }) => <Stage3D shadows {...HALL_STAGE} cam={go({ pos: [0.1, 0.42, 1.25], look: [0, 0.08, 0], fov: 36 }, { pos: [-0.1, 0.34, 1.0], look: [0, 0.08, 0], fov: 36 }, t)}><PillaredHall t={t} hook={false} seat={false} day={0} lamps={0.3} haze={0.5} shadow="none" mirror={false} />
    {[0, 0.7].map((g, i) => <group key={g} position={[i ? 0.24 : -0.24, 0, 0]}><CoinPour u={clamp01((t + 1) / 6)} count={300} fall={0.075} from={[0.04, 0.6, 0]} glow={g} /><CoinPile count={60} kind="varaha" position={[0.0, 0, 0.24]} glow={g} /><GoldCoin tilt={70} spin={10 * t - 20} position={[0.13, 0, 0.2]} glow={g} /></group>)}</Stage3D>,
  'coins-glow-counting': ({ t }) => { const [x, , z] = COUNTING.pile; return <Stage3D shadows {...COUNTING_STAGE} cam={go({ pos: [x + 0.1, 0.55, z + 1.2], look: [x, 0.06, z], fov: 36 }, { pos: [x - 0.1, 0.45, z + 1.0], look: [x, 0.06, z], fov: 36 }, t)}><CountingFloor t={t} fill={0.6} pile={false} />
    {[0, 0.75].map((g, i) => <group key={g} position={[x + (i ? 0.24 : -0.24), 0.004, z]}><CoinPour u={clamp01((t + 1) / 6)} count={300} fall={0.075} from={[0.04, 0.6, 0]} glow={g} /><CoinPile count={60} kind="varaha" position={[0.0, 0, 0.24]} glow={g} /><GoldCoin tilt={70} spin={10 * t - 20} position={[0.13, 0, 0.2]} glow={g} /></group>)}</Stage3D>; },
  'hall-lines': ({ t }) => <Stage3D shadows {...HALL_STAGE} cam={go({ pos: [-0.5, 1.6, 3.4], look: [-4.2, 1.5, -0.2], fov: 44 }, PILLARED_HALL.cams.wall, t)}><PillaredHall t={t} day={0} lamps={0} haze={0.5} shadow="carry" carryK={0.8} carry={[mix(-1.2, -3.15, ss(0, 5, t)), 1.5, mix(3.2, -0.6, ss(0, 7, t))]} /></Stage3D>,
  'desk-company': ({ t }) => <Stage3D shadows {...DESK_STAGE} cam={go(DESK.cams.low, DESK.cams.threeQuarter, t)}><DeskTop t={t} era="company" /></Stage3D>,
  'desk-modern': ({ t }) => <Stage3D shadows {...DESK_STAGE} cam={go({ pos: [0.3, 0.5, 0.75], look: [0.45, 0, -0.04], fov: 42 }, { pos: [-0.35, 0.45, 0.72], look: [-0.42, 0, 0.02], fov: 42 }, t)}><DeskTop t={t} era="modern" /></Stage3D>,
  'desk-lamp': ({ t }) => <Stage3D shadows {...DESK_STAGE} cam={go(DESK.cams.front, { pos: [-0.25, 0.26, 0.8], look: [-0.08, 0.05, -0.1], fov: 36 }, t)}><DeskTop t={t} era="company" lamp={1} day={0} shadow="lamp" /></Stage3D>,
  'canal-flow': ({ t }) => { const f = 0.12 + 0.62 * clamp01(t / 7), q = CANAL.front(f); return <Stage3D shadows {...CANAL_STAGE} cam={handheld({ pos: [q[0] - 7, 1.65, canalZ(q[0] - 7) + 0.9], look: [q[0] + 2.5, -0.5, canalZ(q[0] + 2.5)], fov: 42 }, t, 0.5)}><CanalFields t={t} dig={1} flow={f} grow={0} /></Stage3D>; },
  'canal-grow': ({ t }) => <Stage3D shadows {...CANAL_STAGE} cam={go(CANAL.cams.high, CANAL.cams.highEnd, t)}><CanalFields t={t} dig={ss(0, 2, t)} flow={ss(0.6, 4.5, t)} grow={clamp01((t - 2) / 5)} /></Stage3D>,
  'canal-village': ({ t }) => <Stage3D shadows {...CANAL_STAGE} cam={go(CANAL.cams.village, { pos: [4, 1.7, -3.4], look: [15.5, 1.7, -22], fov: 40 }, t)}><CanalFields t={t} dig={1} flow={1} grow={1} /></Stage3D>,
  'counting-floor': ({ t }) => <Stage3D shadows {...COUNTING_STAGE} cam={go(COUNTING.cams.high, COUNTING.cams.highEnd, t)}><CountingFloor t={t} fill={ss(0, 7, t)} /></Stage3D>,
  'counting-low': ({ t }) => <Stage3D shadows {...COUNTING_STAGE} cam={go(COUNTING.cams.low, COUNTING.cams.lowEnd, t)}><CountingFloor t={t} fill={0.8} /></Stage3D>,
  'counting-near': ({ t }) => <Stage3D shadows {...COUNTING_STAGE} cam={handheld(COUNTING.cams.near, t, 0.3)}><CountingFloor t={t} rows={3} fill={clamp01(t / 7)} /></Stage3D>,
  'desk-top': ({ t }) => <Stage3D shadows {...DESK_STAGE} cam={handheld(DESK.cams.top, t, 0.3)}><DeskTop t={t} era="company" /></Stage3D>,
};
