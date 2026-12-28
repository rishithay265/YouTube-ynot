import React, { useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import {
  Block, ContactShadow, Copies, Cyl, DayLight, Dust, Floor, Glow, LampLight, Panel, Stage3D, boxGeo, camPath, clamp01, cylGeo, flicker, handheld, mat, mix, rng, ss,
  type Cam, type Copy, type Stage3DProps, type V3,
} from './base';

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
        .replace('#include <emissivemap_fragment>', `{ float b = max(dot(normalize(vVW), uSunW), 0.0); totalEmissiveRadiance += diffuseColor.rgb * uThru * (0.16 + 0.55 * leafPh * leafPh * leafPh + 1.0 * b * b * b); vec3 lp = vWo - uLitP.xyz; float ld = dot(lp, lp) / (uLitP.w * uLitP.w); totalEmissiveRadiance += diffuseColor.rgb * uLitC * (0.45 + 1.1 * leafPh) / (1.0 + ld * ld * 1.6 + ld); }`)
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

export type HillsDawnProps = { /** seconds */ t: number; /** 0 = before sunrise, 1 = the sun stands clear of the far ridge */ sun?: number; /** 0 = clear, 1 = the valleys are full of mist */ mist?: number; /** a peepal branch close to the lens at the upper left (default on) */ branch?: boolean };
const branchGeo = () => once('hills|branch', () => new Builder().tube([[-22, 8.0, -13], [-18.5, 7.6, -13], [-15, 7.3, -13.1], [-12.2, 6.7, -12.9], [-10.2, 6.0, -13]], [0.16, 0.12, 0.08, 0.045, 0.015], 7).tube([[-16.4, 7.4, -13], [-14.6, 7.9, -12.6], [-12.6, 7.8, -12.4]], [0.07, 0.045, 0.015], 6).geo());
export const HillsDawn: React.FC<HillsDawnProps> = ({ t, sun = 0.6, mist = 0.7, branch = true }) => {
  const s = clamp01(sun), k = ss(0, 1, s), az = 180 - 9.5, el = mix(1.6, 9.4, s);
  const sd = dirOf(az, el);
  const warm = mixHex('#ff8040', '#ffb35c', k), top = mixHex('#2c3c6c', '#3d78b4', k), mid = mixHex('#8f6890', '#d9a986', k), low = mixHex('#e08a62', '#ffbf74', k);
  const u = useU({
    uT: t, uMist: clamp01(mist), uSun: sd, uSunC: warm.clone().multiplyScalar(mix(0.5, 2.6, k)), uAmb: mixHex('#4a5a86', '#9fb4c8', k).multiplyScalar(mix(0.42, 0.62, k)),
    uHazeC: mixHex('#6a6f9c', '#8fa3b8', k), uHazeW: mixHex('#e08258', '#ffb768', k), uMistC: mixHex('#8d88ac', '#dccbbb', k), uCan: canopyTex(), uN: noiseTex(), uLine: treeline(),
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
      <SceneSetup near={0.3} far={4200} fog={[mixHex('#6f6c92', '#c9a888', k), 30, 620]} />
      <Sky t={t} radius={3800} top={top} mid={mid} low={low} sunDir={sd} sunCol={warm.clone().multiplyScalar(mix(0.7, 1.15, k))} disc={ss(0.05, 0.3, s)} glow={mix(0.7, 1.0, k)} cloud={0.55} cloudCol={mixHex('#d08a86', '#ffe2bd', k)} />
      <hemisphereLight args={[mixHex('#8b93c0', '#cfdcec', k), C3('#3c3a2a'), mix(0.9, 1.5, k)]} />
      <directionalLight position={[sd.x * 100, sd.y * 100, sd.z * 100]} color={warm} intensity={mix(0.3, 1.0, k)} />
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
      <group position={[T[0], crest(6, T[0]) - 1, T[2] + 2]}>
        <mesh geometry={towerGeo()} scale={0.95}><meshBasicMaterial color={mixHex('#5b4a5e', '#b78a62', k)} fog={false} /></mesh>
        {[8, 20, 27, 33, 38.5, 43.5, 48, 52].map((y, i) => <Glow key={i} pos={[0, y * 0.95, 12]} size={16 - i * 1.1} color="#ffc46a" opacity={0.5 * lit * flicker(t, 0.12, i)} />)}
        <Glow pos={[0, 26, 14]} size={130} color="#ffb050" opacity={0.4 * lit} />
      </group>
      {Array.from({ length: 7 }, (_, i) => {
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
  /** middle of the free front edge of the platform top: the deed and a lamp sit here (the trunk is behind, at x -17.5) */ platformTop: [TX + 2.25, PH, 0.55] as V3,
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
  const b = new Builder([1.6, 1.6], (x, y, z) => { const k = 0.72 + 0.28 * ss(0.0, 1.4, y); const m = 0.9 + 0.1 * Math.sin(x * 5 + z * 7 + y * 3); return [k * m, k * m, k * m]; }), r = rng(18), tips: V3[] = [];
  // main stem: several stems grown together, so the section is lobed
  const pts: V3[] = [[0, -0.1, 0], [0, 0.25, 0], [0.02, 0.7, 0.02], [0.08, 1.5, 0.05], [0.12, 2.4, 0], [0.05, 3.2, -0.1], [0.02, 3.9, -0.12], [0, 4.5, -0.1], [0, 4.85, -0.1]], rad = [1.45, 1.12, 0.9, 0.78, 0.76, 0.78, 0.62, 0.35, 0.05];
  b.tube(pts, rad, 40, { flute: (a, i) => { const f = [0.34, 0.27, 0.19, 0.13, 0.1, 0.12, 0.12, 0.1, 0][i]; return 1 + f * (0.62 * Math.cos(5 * a + 0.5 + i * 0.12) + 0.42 * Math.cos(8 * a + 1.7 - i * 0.1) + 0.2 * Math.cos(13 * a)); } });
  // roots running over the platform
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + r() * 0.4, L = 1.5 + r() * 0.85, w = 0.4 * (r() - 0.5); b.tube([0.5, 0.95, 1.35, L, L + 0.35].map((d, k): V3 => [Math.cos(a + w * k * 0.5) * d, [0.62, 0.3, 0.1, 0.03, -0.09][k], Math.sin(a + w * k * 0.5) * d]), [0.3, 0.21, 0.13, 0.08, 0.03].map((q) => q * (0.8 + r() * 0.4)), 9); }
  // a few old aerial stems hugging the trunk
  for (let i = 0; i < 6; i++) { const a = r() * TAU, q = 0.8; b.tube([-0.15, 0.35, 1.1, 2.1, 3.1, 3.9].map((y, k): V3 => [Math.cos(a + k * 0.2) * [1.25, 1.0, 0.82, 0.76, 0.74, 0.5][k], y, Math.sin(a + k * 0.2) * [1.25, 1.0, 0.82, 0.76, 0.74, 0.5][k]]), [0.12, 0.085, 0.07, 0.065, 0.06, 0.03], 8); }
  const grow = (p: THREE.Vector3, d: THREE.Vector3, len: number, rad0: number, lvl: number) => {
    const P: V3[] = [[p.x, p.y, p.z]], R = [rad0], q = p.clone(), dd = d.clone(), n = 5;
    for (let i = 1; i <= n; i++) { dd.x += (r() - 0.5) * 0.34; dd.z += (r() - 0.5) * 0.34; dd.y += (r() - 0.42) * 0.2 - (lvl > 1 ? 0.05 : 0); dd.normalize(); q.addScaledVector(dd, len / n); P.push([q.x, q.y, q.z]); R.push(rad0 * mix(1, lvl === 0 ? 0.42 : 0.3, i / n)); }
    if (lvl === 0) { R[0] *= 1.7; R[1] *= 1.2; }
    b.tube(P, R, lvl === 0 ? 14 : lvl === 1 ? 8 : 5, lvl === 0 ? { flute: (a) => 1 + 0.08 * Math.cos(4 * a + 1) } : {});
    if (lvl >= 1) tips.push(P[3], P[5]);
    if (lvl < 3) { const kids = [4, 3, 3][lvl]; if (lvl < 2) grow(q.clone(), dd.clone(), len * 0.62, R[n] * 0.98, lvl + 1); for (let i = 0; i < kids; i++) { const k = 1.7 + ((i * 1.3) % 3.4), j = Math.min(4, Math.floor(k)), s = new THREE.Vector3(...P[j]).lerp(new THREE.Vector3(...P[j + 1]), k - j), a = i * 2.4 + r() * 1.2, up = new THREE.Vector3(Math.cos(a), 0.25 + r() * 0.5, Math.sin(a)); grow(s, dd.clone().multiplyScalar(0.65).add(up.multiplyScalar(0.8)).normalize(), len * (0.6 + r() * 0.16), R[j] * 0.62, lvl + 1); } }
  };
  const limbs: [number, number, number, number][] = [[0.2, 0.62, 4.6, 0.42], [1.35, 0.5, 4.4, 0.36], [2.45, 0.75, 4.5, 0.4], [3.5, 0.48, 4.6, 0.38], [4.55, 0.7, 4.5, 0.4], [5.5, 0.52, 4.3, 0.34], [0.9, 1.7, 4.2, 0.44]];
  for (const [a, e, l, q] of limbs) grow(new THREE.Vector3(Math.cos(a) * 0.1, 2.85 + r() * 0.5, Math.sin(a) * 0.1), new THREE.Vector3(Math.cos(a), e, Math.sin(a)).normalize(), l, q, 0);
  return { geo: b.geo(), tips };
});
const treeSprays = (): Spray[] => {
  const { tips } = treeShape(), r = rng(91), out: Spray[] = [], c0: V3 = [0, 6.6, 0];
  for (const p of tips) for (let k = 0; k < 13; k++) {
    const q: V3 = [p[0] + (r() - 0.5) * 2.1, p[1] + (r() - 0.45) * 1.5, p[2] + (r() - 0.5) * 2.1], d = new THREE.Vector3(q[0] - c0[0], (q[1] - c0[1]) * 1.25, q[2] - c0[2]), R = d.length(); d.normalize();
    if (q[1] < 4.0) continue;
    const g = greens(r), deep = 0.42 + 0.58 * ss(2.2, 6.2, R), low = 0.62 + 0.38 * ss(4.5, 8, q[1]), m = deep * low * 1.05;
    out.push({ p: q, r: [(r() - 0.5) * 0.7, r() * TAU, (r() - 0.5) * 0.7], s: 0.7 + r() * 0.45, d: [d.x + (r() - 0.5) * 0.5, d.y + 0.15 + (r() - 0.5) * 0.4, d.z + (r() - 0.5) * 0.5], c: [g[0] * m, g[1] * m, g[2] * m] });
  }
  return out;
};
/** single modelled heart leaves with a long drip tip, for the near fringe of the crown and the fallen ones */
const heartGeo = () => once('heart', () => {
  const s = new THREE.Shape(); s.moveTo(0, 0.1); s.bezierCurveTo(0.22, -0.04, 0.55, 0.1, 0.45, 0.4); s.bezierCurveTo(0.36, 0.62, 0.08, 0.68, 0.03, 0.82); s.quadraticCurveTo(0.012, 0.94, 0, 1.08); s.quadraticCurveTo(-0.012, 0.94, -0.03, 0.82); s.bezierCurveTo(-0.08, 0.68, -0.36, 0.62, -0.45, 0.4); s.bezierCurveTo(-0.55, 0.1, -0.22, -0.04, 0, 0.1);
  const g = new THREE.ShapeGeometry(s, 5), P = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setXYZ(i, x, -y, 0.45 * Math.abs(x) - 0.16 * y * y); } g.computeVertexNormals(); return g;
});
const heartMat = () => once('heartMat', () => { const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, side: THREE.DoubleSide, envMapIntensity: 0.8 }); return m; });
const HangingLeaves: React.FC<{ t: number; wind: number; warm: number; dim: number }> = ({ t, wind, warm, dim }) => {
  const base = once('hang', () => { const r = rng(5), l = treeSprays().filter((s) => s.p[0] > 0.8 && s.p[1] < 6.4).slice(0, 420); return l.map((s) => ({ p: [s.p[0] + (r() - 0.5), s.p[1] - 0.45 - r() * 0.4, s.p[2] + (r() - 0.5)] as V3, a: r() * TAU, ph: r() * 40, s: 0.13 + r() * 0.05, g: greens(r) })); });
  const im = useMemo(() => { const m = new THREE.InstancedMesh(heartGeo(), new THREE.MeshStandardMaterial({ roughness: 0.4, side: THREE.DoubleSide, envMapIntensity: 0.9 }), base.length); base.forEach((q, i) => m.setColorAt(i, new THREE.Color(0.055 * q.g[0], 0.1 * q.g[1], 0.022 * q.g[2]))); m.castShadow = true; m.frustumCulled = false; return m; }, [base]);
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
  const W: V3 = [1.0, 1.0, 0.98], R: V3 = [0.62, 0.2, 0.13];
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
const Perf: React.FC = () => {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene), camera = useThree((s) => s.camera);
  React.useEffect(() => {
    const c = gl.getContext(), px = new Uint8Array(4), one = () => { const a = performance.now(); gl.render(scene, camera); c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, px); return Math.round(performance.now() - a); };
    const first = one(), full = [one(), one(), one()]; const tri = gl.info.render.triangles, calls = gl.info.render.calls;
    gl.shadowMap.enabled = true; gl.shadowMap.autoUpdate = false; const noSh = [one(), one()]; gl.shadowMap.autoUpdate = true;
    const per: string[] = []; scene.traverse((o) => { const m = o as THREE.Mesh; if ((m.isMesh || (o as THREE.Sprite).isSprite) && o.visible) { o.visible = false; const d = full[2] - one(); o.visible = true; if (d > 60) per.push(`${o.type}/${((m.material as THREE.Material)?.name || '').slice(0, 20)}/${m.geometry?.attributes?.position?.count}:${d}`); } });
    console.error('PERF error', JSON.stringify({ first, full, noSh, tri, calls, per }));
  }, []);
  return null;
};

// ── gallery ──────────────────────────────────────────────────────────────────────────────────────────────────────────
type Shot = React.FC<{ t: number }>;
const go = (a: Cam, b: Cam, t: number, d = 7) => handheld(camPath([{ t: 0, ...a }, { t: d, ...b }], t), t, 0.5);
export const GALLERY_SETS: Record<string, Shot> = {
  'hills-dawn': ({ t }) => <Stage3D {...HILLS_STAGE} cam={go(HILLS.cams.start, HILLS.cams.end, t)}><HillsDawn t={t} sun={ss(-1, 7, t)} mist={0.75} /><Perf /></Stage3D>,
  'hills-tower': ({ t }) => <Stage3D {...HILLS_STAGE} cam={HILLS.cams.tower}><HillsDawn t={t} sun={0.35} mist={0.6} /><Perf /></Stage3D>,
  'tree-tank-wide': ({ t }) => <Stage3D shadows {...treeTankStage('dawn')} cam={go(TREE_TANK.cams.wide, TREE_TANK.cams.wideEnd, t)}><TreeTank t={t} time="dawn" /><Perf /></Stage3D>,
  'tree-tank-day': ({ t }) => <Stage3D shadows {...treeTankStage('day')} cam={go(TREE_TANK.cams.wide, TREE_TANK.cams.wideEnd, t)}><TreeTank t={t} time="day" /><Perf /></Stage3D>,
  'tree-tank-under': ({ t }) => <Stage3D shadows {...treeTankStage('day')} cam={go(TREE_TANK.cams.under, { pos: [-13.2, 1.5, 3.4], look: [-17.4, 7.0, 0], fov: 50 }, t)}><TreeTank t={t} time="day" /><Perf /></Stage3D>,
  'tree-tank-close': ({ t }) => <Stage3D shadows {...treeTankStage('dawn')} cam={go(TREE_TANK.cams.close, { pos: [-12.9, 1.6, 1.4], look: [-15.7, 1.12, 0.35], fov: 32 }, t)}><TreeTank t={t} time="dawn" /><Perf /></Stage3D>,
  'tree-night': ({ t }) => <Stage3D shadows {...treeTankStage('night')} cam={go(TREE_TANK.cams.wide, TREE_TANK.cams.wideEnd, t)}><TreeTank t={t} time="night" glow={ss(1.5, 4, t)} /><Perf /></Stage3D>,
};
