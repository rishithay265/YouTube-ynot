import React, { useLayoutEffect, useMemo } from 'react';
import { AbsoluteFill } from 'remotion';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ContactShadow, Copies, DayLight, Dust, Floor, LampLight, SearchLight, Stage3D, camPath, clamp01, cylGeo, handheld, mat, mix, rng, ss,
  type Cam, type Copy, type Stage3DProps, type V3,
} from './base';

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Puri film: the 3D sets. TempleComplex (exterior), Treasury (interior), JayaVijayaDoor, WallSection.
// Everything here is OUR RECONSTRUCTION: no measurement or photo of the treasury has been published (FACTS A6).
// Every component is a pure function of its props. API reference: KIT.md, section "3D sets".
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const DEG = Math.PI / 180;
type Axis = 'x' | 'y' | 'z';

// ── geometry builder: many shapes merged into one mesh, each with its own colour and texture offset ──────────────────
type ColFn = (x: number, y: number, z: number) => V3;
type BoxO = { ch?: number; col?: V3; grain?: Axis; seed?: number; tile?: [number, number] };
class Builder {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = [];
  parts: { start: number; count: number; centre: V3 }[] = [];
  constructor(public tile: [number, number] = [1.8, 1.8], public shade?: ColFn) {}
  private vert(p: V3, n: V3, u: number, v: number, col: V3) {
    const s = this.shade ? this.shade(p[0], p[1], p[2]) : null;
    this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(u, v);
    this.c.push(col[0] * (s ? s[0] : 1), col[1] * (s ? s[1] : 1), col[2] * (s ? s[2] : 1));
  }
  /** flat polygon (fan), wound so that it faces along n */
  face(pts: V3[], n: V3, uv: (p: V3) => [number, number], col: V3 | V3[]) {
    const a = pts[0], b = pts[1], c = pts[2];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const flip = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0;
    const cols = Array.isArray(col[0]) ? (col as V3[]) : null;
    for (let i = 1; i < pts.length - 1; i++) for (const k of flip ? [0, i + 1, i] : [0, i, i + 1]) {
      const [uu, vv] = uv(pts[k]);
      this.vert(pts[k], n, uu, vv, cols ? cols[k] : (col as V3));
    }
  }
  /** axis-aligned box with chamfered edges */
  box(c: V3, s: V3, o: BoxO = {}) {
    const start = this.p.length / 3, h: V3 = [s[0] / 2, s[1] / 2, s[2] / 2], ch = Math.min(o.ch ?? 0, h[0] * 0.8, h[1] * 0.8, h[2] * 0.8);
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
      const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const g: V3 = [0, 0, 0]; g[ax] = sd; g[i] = a; g[j] = b; return at(g, ax); });
      this.face(pts, n, uvFor(ax), col);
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
    this.parts.push({ start, count: this.p.length / 3 - start, centre: c });
    return this;
  }
  /** any three.js geometry, placed */
  add(g: THREE.BufferGeometry, pos: V3, o: { rot?: V3; scale?: number | V3; col?: V3 | ColFn; uv?: number } = {}) {
    const start = this.p.length / 3, e = new THREE.Euler(...(o.rot ?? [0, 0, 0]));
    const sc = typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : (o.scale ?? [1, 1, 1]);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(sc[0], sc[1], sc[2]));
    const nm = new THREE.Matrix3().getNormalMatrix(m), ng = g.index ? g.toNonIndexed() : g;
    const P = ng.attributes.position, N = ng.attributes.normal, U = ng.attributes.uv, v = new THREE.Vector3(), w = new THREE.Vector3(), k = o.uv ?? 1;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const lc = typeof o.col === 'function' ? o.col(v.x, v.y, v.z) : (o.col ?? [1, 1, 1]);
      v.applyMatrix4(m); w.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      this.vert([v.x, v.y, v.z], [w.x, w.y, w.z], U ? U.getX(i) * k : 0, U ? U.getY(i) * k : 0, lc as V3);
    }
    this.parts.push({ start, count: this.p.length / 3 - start, centre: pos });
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
const store = new Map<string, unknown>();
const once = <T,>(key: string, make: () => T): T => { if (!store.has(key)) store.set(key, make()); return store.get(key) as T; };

/** Base material that also reads the builder's vertex colours. A private tint value gives us our own object, so nobody else's changes. */
const vmat = (name: Parameters<typeof mat>[0], tint: string, o: { rough?: number; bump?: number; env?: number } = {}) => once(`vm|${name}|${tint}`, () => {
  const m = mat(name, { ...o, tint }); m.vertexColors = true; return m;
});
const khon = () => vmat('stoneBlock', '#fefefe');
const khonFloor = () => vmat('stoneBlock', '#fdfdfd', { rough: 0.78 });
const flat = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => once(`flat|${color}|${JSON.stringify(o)}`, () => new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, ...o }));
const CUT = () => flat('#6a4230', { envMapIntensity: 0.9 }); // the "sawn" faces of a cutaway

/** khondalite block colours: brown, buff, grey, a little pink */
const HUES: V3[] = ([[1, 1, 1], [1.12, 1.04, 0.94], [0.88, 0.94, 1.02], [1.12, 0.97, 0.95], [0.98, 0.94, 0.88], [1.2, 1.16, 1.1]] as V3[]).map(([r, g, b]): V3 => [r * 1.04, g * 1.2, b * 1.36]); // a little greyer than the base texture
const blockCol = (r: () => number, lo = 0.72, hi = 1.12): V3 => { const h = HUES[Math.floor(r() * HUES.length)], k = lo + r() * (hi - lo); return [h[0] * k, h[1] * k, h[2] * k]; };

// ── masonry: a wall of separate blocks in courses, with real joints ──────────────────────────────────────────────────
type Loose = { c: V3; s: V3; n: V3; col: V3; seed: number };
type Hole = { u0: number; u1: number; r0: number; r1: number };
type WallO = {
  /** direction the wall runs */ ax: 'x' | 'z'; u0: number; u1: number; /** thickness range */ w0: number; w1: number;
  y0?: number; rows: number[]; holes?: Hole[]; lintels?: { row: number; u0: number; u1: number }[]; seed: number; len?: [number, number];
  /** pick some blocks as damaged on one face: they are left out (a shallow recess stays) and put in list */
  damage?: { share: number; face: 0 | 1; list: Loose[]; skip?: (u: number, y: number) => boolean };
  lo?: number; hi?: number;
};
function masonry(b: Builder, o: WallO) {
  const r = rng(o.seed * 131 + 17), J = 0.004, y00 = o.y0 ?? 0, len = o.len ?? [0.5, 0.95];
  const put = (u0: number, u1: number, y0: number, y1: number, w0: number, w1: number, col: V3, ch: number, seed: number) => {
    const cu = (u0 + u1) / 2, cw = (w0 + w1) / 2, cy = (y0 + y1) / 2, su = u1 - u0, sw = w1 - w0;
    if (o.ax === 'x') b.box([cu, cy, cw], [su, y1 - y0, sw], { ch, col, seed }); else b.box([cw, cy, cu], [sw, y1 - y0, su], { ch, col, seed });
  };
  let y = y00;
  o.rows.forEach((h, ri) => {
    let iv: [number, number][] = [[o.u0, o.u1]];
    const lint = (o.lintels ?? []).filter((l) => l.row === ri);
    for (const q of [...(o.holes ?? []).filter((q) => q.r0 <= ri && ri < q.r1), ...lint]) iv = iv.flatMap(([a, c]): [number, number][] => (q.u1 <= a || q.u0 >= c ? [[a, c]] : ([[a, q.u0], [q.u1, c]] as [number, number][]).filter(([x0, x1]) => x1 - x0 > 0.02)));
    const blocks: [number, number, boolean][] = lint.map((l) => [l.u0, l.u1, true]);
    for (const [a, c] of iv) {
      let u = a, first = true;
      while (u < c - 1e-6) {
        let l = len[0] + r() * (len[1] - len[0]); if (first) { l *= 0.45 + 0.55 * r(); first = false; }
        if (c - u - l < 0.24) l = c - u;
        blocks.push([u, u + l, false]); u += l;
      }
    }
    // dark mortar core a little behind the faces, so the joints are recessed and never see-through
    for (const [a, c] of [...iv, ...lint.map((l): [number, number] => [l.u0, l.u1])]) put(a + 0.012, c - 0.012, y - 0.001, y + h + 0.001, o.w0 + 0.018, o.w1 - 0.018, [0.34, 0.32, 0.3], 0, 1);
    for (const [a, c, isL] of blocks) {
      const seed = 1 + Math.floor(r() * 1e6), col = blockCol(r, o.lo, o.hi);
      let w0 = o.w0 + r() * 0.007, w1 = o.w1 - r() * 0.007;
      const d = o.damage, um = (a + c) / 2, ym = y + h / 2;
      if (d && !isL && r() < d.share && c - a > 0.35 && !d.skip?.(um, ym)) {
        const face = d.face ? o.w1 : o.w0, dep = 0.2, cw = d.face ? face - dep / 2 : face + dep / 2, nn = d.face ? 1 : -1;
        d.list.push({ c: o.ax === 'x' ? [um, ym, cw] : [cw, ym, um], s: o.ax === 'x' ? [c - a - 2 * J, h - 2 * J, dep] : [dep, h - 2 * J, c - a - 2 * J], n: o.ax === 'x' ? [0, 0, nn] : [nn, 0, 0], col, seed });
        if (d.face) w1 -= 0.05; else w0 += 0.05;
      }
      put(a + J, c - J, y + J, y + h - J, w0, w1, col, 0.011, seed);
    }
    y += h;
  });
}
/** slabs laid flat with their upper face at y (or lower face, for a ceiling) */
function slabs(b: Builder, x0: number, x1: number, z0: number, z1: number, yTop: number, th: number, o: { rowW: [number, number]; len: [number, number]; seed: number; ch?: number; along?: 'x' | 'z'; lo?: number; hi?: number; jitter?: number; rows?: number[] }) {
  const r = rng(o.seed * 77 + 5), al = o.along ?? 'x', [a0, a1, b0, b1] = al === 'x' ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
  let v = b0, i = 0;
  while (v < b1 - 1e-6) {
    let w = o.rows ? o.rows[i++] : o.rowW[0] + r() * (o.rowW[1] - o.rowW[0]); if (b1 - v - w < o.rowW[0] * 0.6) w = b1 - v;
    let u = a0, first = true;
    while (u < a1 - 1e-6) {
      let l = o.len[0] + r() * (o.len[1] - o.len[0]); if (first) { l *= 0.4 + 0.6 * r(); first = false; } if (a1 - u - l < o.len[0] * 0.5) l = a1 - u;
      const j = r() * (o.jitter ?? 0.004), cu = u + l / 2, cv = v + w / 2, su = l - 0.008, sv = w - 0.008;
      b.box(al === 'x' ? [cu, yTop - th / 2 - j, cv] : [cv, yTop - th / 2 - j, cu], al === 'x' ? [su, th, sv] : [sv, th, su], { ch: o.ch ?? 0.009, col: blockCol(r, o.lo ?? 0.75, o.hi ?? 1.1), seed: 1 + Math.floor(r() * 1e6) });
      u += l;
    }
    v += w;
  }
}

/** Merged blocks that move one by one: `move(i)` gives each block's offset in metres and scale (0 hides it). */
const MovingBlocks: React.FC<{ make: () => Builder; id: string; material: THREE.Material; move: (i: number) => { off: V3; s: number }; shadow?: boolean }> = ({ make, id, material, move, shadow = true }) => {
  const src = once(`mb|${id}`, () => { const b = make(); return { g: b.geo(), parts: b.parts }; });
  const { geo, base } = useMemo(() => { const g = src.g.clone(); return { geo: g, base: (src.g.attributes.position.array as Float32Array).slice() }; }, [src]);
  const P = geo.attributes.position as THREE.BufferAttribute, arr = P.array as Float32Array;
  src.parts.forEach(({ start, count, centre: c }, i) => {
    const { off, s } = move(i);
    for (let k = start * 3; k < (start + count) * 3; k += 3) for (let a = 0; a < 3; a++) arr[k + a] = c[a] + off[a] + (base[k + a] - c[a]) * s;
  });
  P.needsUpdate = true;
  return <mesh geometry={geo} material={material} castShadow={shadow} receiveShadow frustumCulled={false} />;
};

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// B. TREASURY
// Coordinates: the temple side is +Z. You come down the passage toward -Z, through the outer door into the OUTER room, and
// through the grille gate (at the origin) into the INNER room. Floor top is y = 0, ceiling 4 m. Rooms are 5 m (X) by 4 m (Z).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const RX = 2.5, RH = 4, ZI: [number, number] = [-4.45, -0.45], ZO: [number, number] = [0.45, 4.45], TH = 1;
const ROWS = [0.34, 0.36, 0.33, 0.35, 0.35, 0.32, 0.38, 0.33, 0.32, 0.3, 0.32, 0.3]; // doorways are 6 courses = 2.05 m
const GATE_Z = 0.33, DOOR_Z = 5.24, HALF = 0.6, CORR: [number, number] = [5.45, 10.6], CX = 1.3, CH = 2.95;

export type Slot = { /** point on the floor under the middle of the object */ pos: V3; /** turn about Y in degrees; 0 = its front faces +Z (toward the gate) */ rot: number; /** largest [width, height, depth] that fits */ max: V3 };
export type SlotKind = 'woodCupboard' | 'steelCupboard' | 'woodChest' | 'ironChest';

/** Named places in the Treasury, in metres. */
export const TREASURY = {
  room: { width: 5, depth: 4, height: 4, wall: TH },
  innerCentre: [0, 0, -2.45] as V3, outerCentre: [0, 0, 2.45] as V3,
  gateCentre: [-0.03, 1.02, GATE_Z] as V3,
  /** centre of the hole of each of the three staples on the gate, top to bottom: the padlock's shackle passes here. Locks face +Z. */
  gateLocks: [[0.47, 1.52, GATE_Z + 0.062], [0.47, 1.12, GATE_Z + 0.062], [0.47, 0.72, GATE_Z + 0.062]] as V3[],
  doorCentre: [0, 1.02, DOOR_Z] as V3,
  /** the same for the outer door, top to bottom. Locks face +Z (the passage). */
  doorLocks: [[0, 1.5, DOOR_Z + 0.098], [0, 1.12, DOOR_Z + 0.098], [0, 0.74, DOOR_Z + 0.098]] as V3[],
  /** the seven containers found in the inner room (FACTS H28) */
  containers: [
    { kind: 'woodCupboard', pos: [-1.88, 0, -4.12], rot: 0, max: [1.05, 2, 0.6] },
    { kind: 'woodCupboard', pos: [-0.72, 0, -4.12], rot: 0, max: [1.05, 2, 0.6] },
    { kind: 'woodCupboard', pos: [0.44, 0, -4.12], rot: 0, max: [1.05, 2, 0.6] },
    { kind: 'steelCupboard', pos: [1.72, 0, -4.12], rot: 0, max: [1, 2, 0.6] },
    { kind: 'woodChest', pos: [-1.9, 0, -2.82], rot: 90, max: [1.2, 0.9, 0.75] },
    { kind: 'woodChest', pos: [-1.9, 0, -1.6], rot: 90, max: [1.2, 0.9, 0.75] },
    { kind: 'ironChest', pos: [2.05, 0, -2.6], rot: -90, max: [1.2, 0.9, 0.8] },
  ] as (Slot & { kind: SlotKind })[],
  /** six newer cupboards in each room (FACTS H40). Nothing on the +X wall of the inner room, so the side cutaway stays open. */
  newInner: [
    { pos: [-1.83, 0, -4.14], rot: 0, max: [1.1, 2, 0.55] }, { pos: [-0.61, 0, -4.14], rot: 0, max: [1.1, 2, 0.55] },
    { pos: [0.61, 0, -4.14], rot: 0, max: [1.1, 2, 0.55] }, { pos: [1.83, 0, -4.14], rot: 0, max: [1.1, 2, 0.55] },
    { pos: [-2.17, 0, -3.1], rot: 90, max: [1.1, 2, 0.55] }, { pos: [-2.17, 0, -1.9], rot: 90, max: [1.1, 2, 0.55] },
  ] as Slot[],
  newOuter: [
    { pos: [-2.17, 0, 3.7], rot: 90, max: [1.1, 2, 0.55] }, { pos: [-2.17, 0, 2.45], rot: 90, max: [1.1, 2, 0.55] }, { pos: [-2.17, 0, 1.2], rot: 90, max: [1.1, 2, 0.55] },
    { pos: [2.17, 0, 3.7], rot: -90, max: [1.1, 2, 0.55] }, { pos: [2.17, 0, 2.45], rot: -90, max: [1.1, 2, 0.55] }, { pos: [2.17, 0, 1.2], rot: -90, max: [1.1, 2, 0.55] },
  ] as Slot[],
  /** three old triangular chests in the inner room (FACTS K24) */
  oldChests: [
    { pos: [2.02, 0, -3.2], rot: -90, max: [0.95, 0.8, 0.8] }, { pos: [2.02, 0, -2.15], rot: -90, max: [0.95, 0.8, 0.8] }, { pos: [2.02, 0, -1.1], rot: -90, max: [0.95, 0.8, 0.8] },
  ] as Slot[],
  /** floor point of the earthen lamp in the inner room; the flame of the built-in lamp is 0.075 m above it */
  lampSpot: [0.5, 0, -2.35] as V3,
  outerLampAt: [-2.12, 1.62, 2.55] as V3, corridorLampAt: [0.96, 1.72, 7.35] as V3,
  /** ready cameras */
  cams: {
    corridor: { pos: [-0.25, 1.5, 9.4], look: [0, 1.15, 5.2], fov: 42 },
    outerToGate: { pos: [-0.35, 1.5, 3.7], look: [0.05, 1.15, 0], fov: 46 },
    throughGate: { pos: [0.1, 1.4, 1.55], look: [0, 1.0, -3.6], fov: 46 },
    innerBack: { pos: [1.35, 1.55, -3.55], look: [-0.35, 1.15, 0.2], fov: 58 },
    innerWide: { pos: [1.5, 1.7, -0.75], look: [-0.7, 0.95, -4], fov: 60 },
    top: { pos: [5.6, 13.2, 0.4], look: [0.25, 0.6, 0], fov: 38 },
    side: { pos: [14, 3.1, 1.6], look: [0, 1.8, 0], fov: 33 },
  } satisfies Record<string, Cam> as Record<'corridor' | 'outerToGate' | 'throughGate' | 'innerBack' | 'innerWide' | 'top' | 'side', Cam>,
};

/** Stage3D settings that suit the lamp-lit treasury; spread them: <Stage3D cam={cam} shadows {...TREASURY_STAGE}> */
export const TREASURY_STAGE: Partial<Stage3DProps> = { exposure: 1.35, envIntensity: 0.5, fog: ['#070403', 6, 18], bg: '#050302', vignette: 0.5 };
/** Stage3D settings for the overhead and side cutaways */
export const TREASURY_CUT_STAGE: Partial<Stage3DProps> = { exposure: 1.2, envIntensity: 0.9, bg: '#0d0906', vignette: 0.4 };

const NICHE: Hole = { u0: -2.75, u1: -2.25, r0: 4, r1: 6 }, NICHE_O: Hole = { u0: 2.28, u1: 2.82, r0: 4, r1: 6 };
const nicheY: [number, number] = [ROWS.slice(0, 4).reduce((a, b) => a + b, 0), 2.05];
/** damp and soot: darker below the ceiling and just above the floor, with vertical streaks */
const grime: ColFn = (x, y, z) => {
  const st = 0.5 + 0.5 * Math.sin(x * 5.1 + z * 4.3 + Math.sin(x * 1.7 - z * 2.2) * 2);
  const k = (1 - 0.3 * ss(2.5, 4, y) * (0.4 + 0.6 * st)) * (1 - 0.22 * (1 - ss(0, 0.5, y)));
  return [k, k * 0.995, k * 0.985];
};
const LOW = 7, LOW_H = 2.43; // the overhead view is cut at 2.43 m, just above the doorways
const shell = (low = false) => once(`tre|shell|${low}`, () => {
  const RW = low ? ROWS.slice(0, LOW) : ROWS;
  const main = new Builder(undefined, grime), px = new Builder(undefined, grime), loose: Loose[] = [];
  const door: Hole = { u0: -HALF, u1: HALF, r0: 0, r1: 6 }, lint = [{ row: 6, u0: -0.98, u1: 0.98 }];
  const cupboards = (y: number) => y < 0.3; // damaged stones stay visible above the containers
  // west wall (two rooms in one run), with a lamp niche in each room
  masonry(main, { ax: 'z', u0: ZI[0], u1: ZI[1], w0: -RX - TH, w1: -RX, rows: RW, seed: 11, holes: [NICHE], damage: { share: 0.2, face: 1, list: loose, skip: (_u, y) => cupboards(y) } });
  masonry(main, { ax: 'z', u0: ZI[1], u1: ZO[0], w0: -RX - TH, w1: -RX, rows: RW, seed: 12 });
  masonry(main, { ax: 'z', u0: ZO[0], u1: ZO[1], w0: -RX - TH, w1: -RX, rows: RW, seed: 13, holes: [NICHE_O], damage: { share: 0.14, face: 1, list: loose, skip: (_u, y) => cupboards(y) } });
  for (const n of [NICHE, NICHE_O]) main.box([-RX - 0.36 - 0.3, (nicheY[0] + nicheY[1]) / 2, (n.u0 + n.u1) / 2], [0.6, nicheY[1] - nicheY[0], n.u1 - n.u0], { col: [0.62, 0.58, 0.54], seed: 5 });
  // back wall, dividing wall, door wall
  masonry(main, { ax: 'x', u0: -RX - TH, u1: RX, w0: ZI[0] - TH, w1: ZI[0], rows: RW, seed: 21, damage: { share: 0.24, face: 1, list: loose, skip: (u, y) => cupboards(y) || u < -RX } });
  masonry(main, { ax: 'x', u0: -RX, u1: RX, w0: ZI[1], w1: ZO[0], rows: RW, seed: 22, holes: [door], lintels: lint, damage: { share: 0.12, face: 1, list: loose, skip: (_u, y) => cupboards(y) } });
  masonry(main, { ax: 'x', u0: -RX - TH, u1: RX, w0: ZO[1], w1: ZO[1] + TH, rows: RW, seed: 23, holes: [door], lintels: lint });
  masonry(px, { ax: 'z', u0: ZI[0] - TH, u1: ZO[1] + TH, w0: RX, w1: RX + TH, rows: RW, seed: 31, damage: undefined });
  // corbel course under the beams on both side walls
  const r = rng(404);
  if (!low) for (const [z0, z1] of [ZI, ZO]) for (const sd of [-1, 1]) {
    let z = z0; while (z < z1 - 0.01) { let l = 0.55 + r() * 0.4; if (z1 - z - l < 0.3) l = z1 - z; (sd < 0 ? main : px).box([sd * (RX - 0.045), RH - 0.16 - 0.1, z + l / 2], [0.2, 0.19, l - 0.008], { ch: 0.02, col: blockCol(r, 0.75, 1.05), seed: 1 + Math.floor(r() * 1e5) }); z += l; }
  }
  // raised stone surround of the outer door, on the passage side, and low sills in both doorways
  const zf = ZO[1] + TH;
  for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) main.box([sd * (HALF + 0.11), 0.205 + i * 0.41, zf + 0.04], [0.2, 0.4, 0.1], { ch: 0.014, col: blockCol(r, 0.85, 1.1), seed: 60 + i + sd });
  main.box([0, 2.05 + 0.13, zf + 0.05], [1.78, 0.25, 0.13], { ch: 0.018, col: [0.95, 0.92, 0.9], seed: 71 }).box([0, 2.05 + 0.31, zf + 0.07], [1.98, 0.1, 0.18], { ch: 0.02, col: [0.85, 0.82, 0.8], seed: 72 });
  return { main: main.geo(), px: px.geo(), loose };
});
const ceilingGeo = () => once('tre|ceil', () => {
  const b = new Builder(undefined, (x, _y, z) => { const k = 0.72 + 0.16 * Math.sin(x * 2.1 + 1) * Math.sin(z * 1.9); return [k, k * 0.99, k * 0.97]; });
  slabs(b, -RX, RX, ZI[0], ZI[1], RH + 0.24, 0.24, { rowW: [0.4, 0.42], len: [0.7, 1.2], seed: 41, jitter: 0.012, lo: 0.7, hi: 1.05 });
  slabs(b, -RX, RX, ZO[0], ZO[1], RH + 0.24, 0.24, { rowW: [0.64, 0.66], len: [0.7, 1.2], seed: 42, jitter: 0.012, lo: 0.7, hi: 1.05 });
  b.box([0, RH + 0.3, 0], [2 * RX, 0.1, 10.9], { col: [0.3, 0.28, 0.26] });
  return b.geo();
});
const floorGeo = () => once('tre|floor', () => {
  const b = new Builder(undefined, (x, _y, z) => { const e = Math.max(Math.abs(x) / RX, 0), k = 1 - 0.25 * ss(0.75, 1, e) + 0.05 * Math.sin(x * 3 + z * 2); return [k, k, k]; });
  for (const [z0, z1, s] of [[ZI[0], ZI[1], 51], [ZO[0], ZO[1], 52]]) slabs(b, -RX, RX, z0, z1, 0, 0.16, { rowW: [0.55, 0.75], len: [0.7, 1.15], seed: s, lo: 0.8, hi: 1.12, ch: 0.012, jitter: 0.006 });
  slabs(b, -HALF, HALF, ZI[1], ZO[0], 0, 0.16, { rowW: [0.44, 0.46], len: [1.2, 1.2], seed: 53, lo: 0.9 });
  slabs(b, -HALF, HALF, ZO[1], ZO[1] + TH, 0, 0.16, { rowW: [0.49, 0.51], len: [1.2, 1.2], seed: 54, lo: 0.9 });
  b.box([0, -0.12, 0], [2 * RX - 0.02, 0.18, 10.9], { col: [0.3, 0.28, 0.26] });
  return b.geo();
});
const corridorGeo = () => once('tre|corr', () => {
  const b = new Builder(undefined, grime), rows = [0.42, 0.44, 0.4, 0.43, 0.42, 0.42, 0.42];
  for (const sd of [-1, 1]) masonry(b, { ax: 'z', u0: CORR[0], u1: CORR[1], w0: sd < 0 ? -CX - 0.5 : CX, w1: sd < 0 ? -CX : CX + 0.5, rows, seed: 61 + sd, len: [0.7, 1.2] });
  masonry(b, { ax: 'x', u0: -CX - 0.5, u1: CX + 0.5, w0: CORR[1], w1: CORR[1] + 0.4, rows, seed: 65, len: [0.7, 1.2] });
  // square piers and stone ribs give the passage a rhythm
  const r = rng(77);
  for (const z of [6.55, 8.25, 9.95]) {
    for (const sd of [-1, 1]) { for (let i = 0; i < 4; i++) b.box([sd * (CX - 0.09), 0.3 + i * 0.6 + 0.02, z], [0.2, 0.59, 0.42], { ch: 0.018, col: blockCol(r, 0.85, 1.1), seed: 80 + i + sd * 3 }); b.box([sd * (CX - 0.16), 2.53, z], [0.36, 0.2, 0.5], { ch: 0.03, col: blockCol(r, 0.85, 1.1), seed: 90 + sd }); }
    b.box([0, 2.78, z], [2 * CX, 0.3, 0.4], { ch: 0.02, col: [0.85, 0.82, 0.8], seed: 95 });
  }
  slabs(b, -CX, CX, CORR[0], CORR[1], CH + 0.2, 0.2, { rowW: [0.5, 0.8], len: [2.6, 2.6], seed: 62, lo: 0.6, hi: 0.85 });
  slabs(b, -CX, CX, CORR[0], CORR[1], 0, 0.16, { rowW: [0.55, 0.75], len: [0.8, 1.3], seed: 63, lo: 0.85, hi: 1.12, ch: 0.012 });
  b.box([0, -0.12, 8], [2.8, 0.18, 5.4], { col: [0.3, 0.28, 0.26] });
  return b.geo();
});

const beamGeo = () => once('tre|beam', () => new Builder([1.37, 0.41])
  .box([0, 0.073, 0], [5.3, 0.014, 0.1], { ch: 0.002, seed: 2 }).box([0, -0.073, 0], [5.3, 0.014, 0.1], { ch: 0.002, seed: 3 }).box([0, 0, 0], [5.3, 0.134, 0.012], { seed: 4 }).geo());
const BEAMS: number[] = [...Array.from({ length: 9 }, (_, i) => ZI[0] + 0.33 + i * (3.34 / 8)), ...Array.from({ length: 6 }, (_, i) => ZO[0] + 0.33 + i * (3.34 / 5))];

// — the iron grille gate. Leaf geometry is relative to its hinge (x = 0 at the hinge, y = 0 at the floor) —
const LEAF = 1.0;
const gateLeaf = () => once('tre|gate', () => {
  const b = new Builder([0.3, 0.3]), bar = cylGeo(0.0105, 0.0105, 1.94, undefined, { seg: 8, open: true, tile: [0.3, 0.3] });
  for (let i = 0; i < 9; i++) b.add(bar, [0.1 + i * 0.1, 1.02, 0]);
  for (const x of [0.02, LEAF - 0.02]) b.box([x, 1.02, 0], [0.045, 1.96, 0.024], { ch: 0.004, seed: 3 });
  for (const y of [0.06, 0.92, 1.3, 1.98]) b.box([LEAF / 2, y, 0], [LEAF, 0.045, 0.026], { ch: 0.004, seed: 4 });
  const ring = new THREE.TorusGeometry(0.042, 0.0065, 6, 18), riv = new THREE.SphereGeometry(0.011, 8, 6);
  for (let i = 0; i < 10; i++) { if (i > 0) for (const y of [0.92, 1.3]) b.add(riv, [i * 0.1, y, 0.015]); b.add(ring, [0.05 + i * 0.1, 1.11, 0]); }
  for (const y of [0.35, 1.72]) b.box([0.1, y, 0.02], [0.26, 0.05, 0.012], { ch: 0.003, seed: 6 }).add(cylGeo(0.02, 0.02, 0.12, undefined, { seg: 12, tile: [0.3, 0.3] }), [-0.012, y, 0.012]);
  // hasps: straps riveted to the leaf, slotted over the staples
  for (const [, y] of TREASURY.gateLocks) { b.box([0.95, y, 0.024], [0.2, 0.052, 0.008], { ch: 0.002, seed: 8 }); for (const x of [0.87, 0.92]) b.add(riv, [x, y, 0.03]); }
  return b.geo();
});
const staple = (b: Builder, p: V3) => {
  // a U of round iron standing out from the door: its hole runs along X, so a padlock hanging in it faces +Z
  b.add(new THREE.TorusGeometry(0.02, 0.0055, 8, 18, Math.PI), [p[0], p[1], p[2]], { rot: [0, Math.PI / 2, 0], scale: 1 });
};
const gateFrame = () => once('tre|gateframe', () => {
  const b = new Builder([0.3, 0.3]);
  b.box([-0.578, 1.02, 0], [0.04, 2.04, 0.05], { ch: 0.004, seed: 1 }).box([0, 2.028, 0], [1.2, 0.04, 0.05], { ch: 0.004, seed: 2 });
  b.box([0.53, 1.02, -0.002], [0.14, 2.04, 0.03], { ch: 0.004, seed: 3 });
  for (const [x, y, z] of TREASURY.gateLocks) {
    b.box([x + 0.0, y, 0.014], [0.05, 0.09, 0.006], { ch: 0.002, seed: 7 });
    const zz = z - GATE_Z; b.add(new THREE.TorusGeometry(0.022, 0.006, 8, 16, Math.PI), [x, y, zz - 0.004], { rot: [0, Math.PI / 2, Math.PI / 2] });
    for (const s of [-1, 1]) b.add(cylGeo(0.006, 0.006, 0.05, undefined, { seg: 8, tile: [0.3, 0.3] }), [x, y + s * 0.022, zz - 0.029], { rot: [Math.PI / 2, 0, 0] });
  }
  return b.geo();
});

// — the outer door: two teak leaves with iron straps and studs. Leaf relative to its hinge, extending toward +X —
const DL = 0.592;
const doorLeaf = () => once('tre|door', () => {
  const wood = new Builder([1.2, 0.4]), iron = new Builder([0.3, 0.3]), r = rng(5);
  for (let i = 0; i < 4; i++) { const w = DL / 4, k = 0.72 + r() * 0.24; wood.box([w * (i + 0.5), 1.02, 0], [w - 0.004, 1.98, 0.06], { ch: 0.006, grain: 'y', seed: 21 + i, col: [k, k * 0.97, k * 0.94] }); }
  const stud = new THREE.SphereGeometry(0.019, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  for (const y of [0.2, 0.56, 0.93, 1.31, 1.69, 1.88]) {
    const strap = y !== 0.93;
    if (strap) { iron.box([DL / 2 - 0.004, y, 0.034], [DL - 0.02, 0.062, 0.01], { ch: 0.003, seed: 9 }).box([DL / 2 - 0.004, y, -0.034], [DL - 0.02, 0.062, 0.01], { ch: 0.003, seed: 10 }); }
    for (let i = 0; i < 4; i++) iron.add(stud, [DL * (i + 0.5) / 4, y, strap ? 0.038 : 0.03], { rot: [Math.PI / 2, 0, 0] });
  }
  return { wood: wood.geo(), iron: iron.geo() };
});
const doorHasps = () => once('tre|hasps', () => {
  const b = new Builder([0.3, 0.3]), riv = new THREE.SphereGeometry(0.009, 8, 6);
  for (const [, y, z] of TREASURY.doorLocks) {
    const zz = z - DOOR_Z;
    b.box([DL - 0.115, y, 0.042], [0.2, 0.06, 0.01], { ch: 0.003, seed: 3 });
    for (const x of [0.42, 0.47]) b.add(riv, [x, y, 0.049]);
    b.add(new THREE.TorusGeometry(0.022, 0.006, 8, 16, Math.PI), [HALF, y, zz - 0.004], { rot: [0, Math.PI / 2, Math.PI / 2] });
    for (const s of [-1, 1]) b.add(cylGeo(0.006, 0.006, 0.06, undefined, { seg: 8, tile: [0.3, 0.3] }), [HALF, y + s * 0.022, zz - 0.034], { rot: [Math.PI / 2, 0, 0] });
  }
  return b.geo();
});
const doorPull = () => once('tre|pull', () => {
  const b = new Builder([0.25, 0.25]);
  b.add(new THREE.TorusGeometry(0.055, 0.008, 10, 28), [0.42, 0.93, 0.055]).add(new THREE.SphereGeometry(0.026, 14, 10), [0.42, 0.985, 0.04], { scale: [1, 1, 0.7] });
  return b.geo();
});

// — crack, fallen stones, lamps —
const crackTex = () => once('tre|crack', () => {
  const W = 512, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!, r = rng(1978); g.lineJoin = 'round'; g.lineCap = 'round';
  const walk = (x: number, y: number, ang: number, len: number, w: number, depth: number) => {
    const pts: [number, number, number][] = [[x, y, w]]; let d = 0, a = ang;
    while (d < len) { const st = 9 + r() * 24; a = ang + (r() - 0.5) * 1.9; x += Math.sin(a) * st; y += Math.cos(a) * st; d += st; pts.push([x, y, w * (1 - 0.85 * (d / len)) * (0.6 + 0.8 * r())]); if (depth > 0 && r() < 0.13) walk(x, y, ang + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * (0.15 + 0.2 * r()), w * 0.45, depth - 1); }
    const draw = (col: string, k: number, dx: number) => { for (let i = 1; i < pts.length; i++) { g.strokeStyle = col; g.lineWidth = Math.max(1, pts[i][2] * k); g.beginPath(); g.moveTo(pts[i - 1][0] + dx, pts[i - 1][1]); g.lineTo(pts[i][0] + dx, pts[i][1]); g.stroke(); } };
    draw('rgba(30,18,10,0.22)', 4.2, 0); draw('rgba(214,180,146,0.5)', 1.5, 2.5); draw('rgba(9,5,3,0.97)', 1, 0);
  };
  walk(230, -5, 0.05, 1010, 13, 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
});
type Rock = { p: V3; s: number; at: number; rot: V3 };
const ROCKS: Rock[] = once('tre|rocks', () => {
  const r = rng(77), out: Rock[] = [];
  for (let i = 0; i < 26; i++) { const big = i < 6, a = r() * 6.28, d = Math.pow(r(), 0.7) * 1.05; out.push({ p: [0.55 + Math.cos(a) * d * 1.3, 0, -2.75 + Math.sin(a) * d * 0.95], s: big ? 0.042 + r() * 0.03 : 0.012 + r() * 0.02, at: r() * 0.55, rot: [r() * 6, r() * 6, r() * 6] }); }
  return out;
});
const rockGeo = () => once('tre|rock', () => {
  const g0 = new THREE.IcosahedronGeometry(1, 1), P = g0.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = 0.95 + 0.13 * Math.sin(v.x * 3.1 + v.y * 2.3) * Math.sin(v.z * 2.7 + 1); const q = (a: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, a * k)); P.setXYZ(i, q(v.x + v.y * 0.25, -0.82, 0.7) * 1.3, q(v.y, -0.55, 0.62) * 0.9, q(v.z - v.x * 0.2, -0.66, 0.78)); } // chopped flat like broken stone
  g0.computeVertexNormals();
  const uv = g0.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, P.getX(i) * 0.2 + P.getY(i) * 0.1, P.getZ(i) * 0.2 + P.getY(i) * 0.15);
  return g0;
});
const bowlGeo = () => once('tre|bowl', () => new THREE.LatheGeometry([[0, 0], [0.034, 0], [0.05, 0.018], [0.058, 0.044], [0.053, 0.046], [0.044, 0.024], [0.02, 0.014], [0, 0.013]].map(([x, y]) => new THREE.Vector2(x, y)), 28));
const Bowl: React.FC<{ pos: V3; brass?: boolean }> = ({ pos, brass }) => (
  <group position={pos}>
    <mesh geometry={bowlGeo()} material={brass ? mat('brass', { repeat: [2, 1] }) : flat('#a4532f', { side: THREE.DoubleSide, roughness: 0.85 })} receiveShadow />
    <mesh position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.046, 24]} /><meshStandardMaterial color="#3a1f08" roughness={0.12} /></mesh>
  </group>
);

const FLAME = '#ffca96';
export type TreasuryProps = {
  /** seconds: lamp flicker and dust */ t: number;
  /** 0 = grille gate shut, 1 = swung 90 degrees into the inner room */ gate?: number;
  /** 0 = outer door shut, 1 = both leaves swung into the outer room's doorway */ outerDoor?: number;
  /** brightness of the inner room's earthen lamp, 0..1 (0 = dark, flame out) */ lamp?: number;
  /** brightness of the outer room's wall lamp, 0..1 (default 0.7 x lamp) */ outerLamp?: number;
  /** brightness of the passage lamp, 0..1 (default 0.8; only with the passage) */ corridorLamp?: number;
  /** fallen stones and the wall crack: 0 = none, 1 = all lying there. Animated 0 to 1 over 2 to 3 s the stones drop from the roof. */ stones?: number;
  /** 0 = old: rusted beams, damaged stones, old floor. 1 = steel beams, fresh stones, granite floor. */ repair?: number;
  /** 'top' takes off ceiling and beams, 'side' takes away the +X wall */ cutaway?: 'none' | 'top' | 'side';
  /** 'lamp' = only the lamps; 'studio' = soft even light for diagrams (default for cutaways) */ light?: 'lamp' | 'studio';
  /** which lamp casts the shadows (with light 'lamp') */ shadowFrom?: 'inner' | 'outer' | 'corridor' | 'none';
  /** show the beams (default: hidden only when cutaway is 'top') */ beams?: boolean;
  /** draw the earthen lamp at the lamp spot (false if a prop stands there) */ diya?: boolean;
  /** draw the passage in front of the outer door (default: only without a cutaway) */ corridor?: boolean;
  /** drifting dust near the lamps, 0..1 */ dust?: number;
};

export const Treasury: React.FC<TreasuryProps> = ({
  t, gate = 0, outerDoor = 0, lamp = 1, outerLamp, corridorLamp = 0.8, stones = 0, repair = 0, cutaway = 'none', light, shadowFrom = 'inner', beams, diya = true, corridor, dust = 1,
}) => {
  const S = shell(cutaway === 'top'), H = cutaway === 'top' ? LOW_H : RH, cut = cutaway !== 'none', studio = (light ?? (cut ? 'studio' : 'lamp')) === 'studio', showCorr = corridor ?? !cut, showBeams = beams ?? cutaway !== 'top';
  const oL = outerLamp ?? lamp * 0.7, gold = ss(0.55, 0.9, repair), k = studio ? 0.45 : 1, dl = doorLeaf(), n = S.loose.length;
  const order = once(`tre|order|${H}`, () => { const r = rng(9); return S.loose.map((l) => 0.06 + 0.66 * clamp01(((l.c[2] + 4.6) / 9.2) * 0.75 + r() * 0.25)); });
  const phase = (i: number) => clamp01((repair - order[i]) / 0.2);
  const beamP = (i: number) => ss(0, 1, clamp01((repair - 0.04 - (i / 15) * 0.62) / 0.2));
  const old: Copy[] = [], fresh: Copy[] = [];
  BEAMS.forEach((z, i) => {
    const p = beamP(i), y = RH - 0.081;
    if (p < 1) old.push({ p: [2.65 - ((1 - p) * 5.3) / 2, y, z], s: [Math.max(0.001, 1 - p), 1, 1] });
    if (p > 0) fresh.push({ p: [-2.65 + (p * 5.3) / 2, y, z], s: [p, 1, 1] });
  });
  const rocks: Copy[] = stones > 0 ? ROCKS.flatMap((q): Copy[] => {
    const f = clamp01((stones - q.at) / 0.45), left = 1 - ss(0.02, 0.14, repair); if (f <= 0 || left <= 0) return [];
    const fall = Math.min(1, f / 0.8), hop = f > 0.8 ? Math.sin(((f - 0.8) / 0.2) * Math.PI) * 0.05 * (1 - (f - 0.8) / 0.2) : 0, y = (RH - 0.3) * (1 - fall * fall) + hop;
    return [{ p: [q.p[0], y + q.s * 0.55 * left, q.p[2]], r: [q.rot[0] * (f < 1 ? 1 + (1 - f) * 0.6 : 1) * 0 + (1 - fall) * 3, q.rot[1], (1 - fall) * 2], s: q.s * left }];
  }) : [];
  const flameY = 0.075, L = TREASURY.lampSpot, O = TREASURY.outerLampAt, C = TREASURY.corridorLampAt;
  return (
    <group>
      <mesh geometry={S.main} material={khon()} castShadow receiveShadow />
      {cutaway !== 'side' && <mesh geometry={S.px} material={khon()} castShadow receiveShadow />}
      {cutaway !== 'top' && <mesh geometry={ceilingGeo()} material={khon()} castShadow={studio} receiveShadow />}
      <mesh geometry={floorGeo()} material={khonFloor()} receiveShadow />
      {showCorr && <mesh geometry={corridorGeo()} material={khon()} castShadow receiveShadow />}
      {/* damaged stones out, new ones in */}
      {repair < 1 && <MovingBlocks id={`old${H}`} material={khon()} make={() => { const b = new Builder(undefined, grime); S.loose.forEach((l) => b.box([l.c[0] - l.n[0] * 0.016, l.c[1], l.c[2] - l.n[2] * 0.016], l.s, { ch: 0.03, col: [l.col[0] * 0.55, l.col[1] * 0.52, l.col[2] * 0.5], seed: l.seed })); return b; }}
        move={(i) => { const q = clamp01(phase(i) / 0.5), d = 0.5 * q * q, nn = S.loose[i].n; return { off: [nn[0] * d, 0, nn[2] * d], s: 1 - ss(0.45, 1, q) }; }} />}
      {repair > 0 && n > 0 && <MovingBlocks id={`new${H}`} material={khon()} make={() => { const b = new Builder(); const r = rng(3); S.loose.forEach((l) => { const v = 1.36 + r() * 0.18; b.box([l.c[0] - l.n[0] * 0.001, l.c[1], l.c[2] - l.n[2] * 0.001], l.s, { ch: 0.007, col: [v * 1.04, v * 1.2, v * 1.36], seed: l.seed + 3 }); }); return b; }}
        move={(i) => { const q = clamp01((phase(i) - 0.35) / 0.65), e = 1 - Math.pow(1 - q, 3), d = 0.55 * (1 - e), nn = S.loose[i].n; return { off: [nn[0] * d, 0, nn[2] * d], s: ss(0, 0.35, q) }; }} />}
      {repair > 0 && <MovingBlocks id="granite" material={vmat('granite', '#fefefe', { rough: 0.8 })} shadow={false}
        make={() => { const b = new Builder([0.5, 0.5]); const r = rng(8);
          for (const [z0] of [ZI, ZO]) for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const v = 0.92 + r() * 0.16; b.box([-RX + (i + 0.5) * (5 / 6), -0.012, z0 + (j + 0.5) * 0.8], [5 / 6 - 0.005, 0.036, 0.795], { ch: 0.003, col: [v, v, v * 1.01], seed: 1 + i + j * 7 }); }
          for (const z of [0, 4.95]) for (const s of [-1, 1]) b.box([0, -0.012, z + s * (z ? 0.25 : 0.225)], [1.196, 0.036, z ? 0.495 : 0.445], { ch: 0.003, col: [0.96, 0.96, 0.97], seed: 90 + s }); return b; }}
        move={(i) => { const j = i < 60 ? Math.floor((i % 30) / 6) * 0.1 + (i % 6) * 0.03 + (i >= 30 ? 0.12 : 0) : 0.62, q = clamp01((repair - 0.18 - j * 0.75) / 0.14), e = 1 - Math.pow(1 - q, 2); return { off: [0, 0.35 * (1 - e), 0], s: ss(0, 0.3, q) }; }} />}
      {showBeams && old.length > 0 && <Copies geometry={beamGeo()} material="rust" items={old} castShadow={!studio} receiveShadow />}
      {showBeams && fresh.length > 0 && <Copies geometry={beamGeo()} material={mat('steel', { env: 2.4 })} items={fresh} castShadow={!studio} receiveShadow />}
      {/* the crack in the back wall, and the stones on the floor */}
      {stones > 0 && repair < 0.5 && <mesh position={[1.62, 3.0, ZI[0] + 0.006]}><planeGeometry args={[0.95, 1.95]} /><meshStandardMaterial map={crackTex()} transparent opacity={ss(0, 0.4, stones) * (1 - ss(0.1, 0.35, repair))} depthWrite={false} roughness={1} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} /></mesh>}
      {rocks.length > 0 && <Copies geometry={rockGeo()} material={mat('stoneBlock', { tint: '#a39c92' })} items={rocks} castShadow receiveShadow />}
      {/* gate */}
      <group position={[0, 0, GATE_Z]}>
        <mesh geometry={gateFrame()} material={mat('iron')} castShadow receiveShadow />
        {gold > 0 && <mesh geometry={gateFrame()}><GoldPaint k={gold} /></mesh>}
        <group position={[-0.545, 0, 0]} rotation={[0, gate * 90 * DEG, 0]}>
          <mesh geometry={gateLeaf()} material={mat('iron')} castShadow receiveShadow />
          {gold > 0 && <mesh geometry={gateLeaf()}><GoldPaint k={gold} /></mesh>}
        </group>
      </group>
      {/* outer door */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * HALF, 0, DOOR_Z]} rotation={[0, -s * outerDoor * 87 * DEG, 0]} scale={[-s, 1, 1]}>
          <mesh geometry={dl.wood} material={vmat('teak', '#fefefe')} castShadow receiveShadow />
          <mesh geometry={dl.iron} material={mat('iron')} castShadow receiveShadow />
          <mesh geometry={doorPull()} material={mat('brass')} castShadow />
          {s < 0 && <mesh geometry={doorHasps()} material={mat('iron')} castShadow receiveShadow />}
        </group>
      ))}
      {/* sawn faces of the cutaways */}
      {cutaway === 'top' && <group>
        <Floor size={[TH, 10.9]} mat={CUT()} position={[-RX - TH / 2, H + 0.012, 0]} /><Floor size={[TH, 10.9]} mat={CUT()} position={[RX + TH / 2, H + 0.012, 0]} />
        {[[ZI[0] - TH / 2, TH], [0, 0.9], [ZO[1] + TH / 2, TH]].map(([z, d]) => <Floor key={z} size={[2 * RX, d]} mat={CUT()} position={[0, H + 0.012, z]} />)}
      </group>}
      {cutaway === 'side' && <group>
        {[[ZI[0] - TH / 2, TH], [0, 0.9], [ZO[1] + TH / 2, TH]].map(([z, d]) => <mesh key={z} position={[RX + 0.012, RH / 2, z]} rotation={[0, Math.PI / 2, 0]} material={CUT()}><planeGeometry args={[d, RH]} /></mesh>)}
        <mesh position={[RX + 0.012, RH + 0.175, 0]} rotation={[0, Math.PI / 2, 0]} material={CUT()}><planeGeometry args={[10.9, 0.35]} /></mesh>
        <mesh position={[RX + 0.012, -0.23, 0]} rotation={[0, Math.PI / 2, 0]} material={CUT()}><planeGeometry args={[10.9, 0.44]} /></mesh>
      </group>}
      {cut && <Floor size={[60, 60]} mat={flat('#1c140e')} position={[0, -0.46, 0]} receiveShadow />}
      {/* light */}
      {diya && <Bowl pos={L} />}
      <LampLight pos={[L[0], L[1] + flameY, L[2]]} t={t} intensity={0.0001} flame={lamp > 0.02 ? 1.25 * Math.sqrt(lamp) : false} halo={0.5 * lamp} distance={1} />
      <LampLight pos={[L[0], 0.62, L[2]]} t={t} intensity={1.35 * lamp * k} color={FLAME} flame={false} castShadow={!studio && shadowFrom === 'inner'} distance={9} />
      <LampLight pos={O} t={t} seed={3} intensity={0.95 * oL * k} color={FLAME} flame={oL > 0.02 ? 1.1 : false} halo={0.45 * oL} castShadow={!studio && shadowFrom === 'outer'} distance={shadowFrom === 'outer' ? 10 : 5.2} />
      <Bowl pos={[O[0], O[1] - 0.072, O[2]]} brass />
      <mesh position={[O[0] - 0.16, O[1] - 0.09, O[2]]} geometry={once('tre|bracket', () => new Builder([0.3, 0.3]).box([0, 0, 0], [0.4, 0.018, 0.045], { ch: 0.003 }).box([-0.12, -0.05, 0], [0.018, 0.12, 0.05], { ch: 0.003 }).geo())} material={mat('iron')} />
      {showCorr && <>
        <LampLight pos={C} t={t} seed={7} intensity={0.62 * corridorLamp} color={FLAME} flame={corridorLamp > 0.02 ? 1.2 : false} halo={0.5 * corridorLamp} castShadow={!studio && shadowFrom === 'corridor'} distance={7} />
        <Bowl pos={[C[0], C[1] - 0.076, C[2]]} brass />
        <mesh position={[C[0] + 0.17, C[1] - 0.089, C[2]]} rotation={[0, Math.PI, 0]} geometry={once('tre|bracket2', () => new Builder([0.3, 0.3]).box([0, 0, 0], [0.42, 0.018, 0.045], { ch: 0.003 }).geo())} material={mat('iron')} />
      </>}
      {studio && <><hemisphereLight args={['#ffe9cf', '#6a4a34', 0.95]} /><DayLight azimuth={58} elevation={58} intensity={0.8} sky={0} color="#ffe6c6" castShadow target={[0, 1.5, 0]} area={8.5} /></>}
      {dust > 0 && !studio && <Dust t={t} centre={[0, 1.6, -2.3]} size={[4.4, 2.8, 3.4]} light={[L[0], 0.7, L[2]]} reach={2.2} opacity={0.8 * dust * Math.max(lamp, 0.15)} />}
    </group>
  );
};
const GoldPaint: React.FC<{ k: number }> = ({ k }) => <meshStandardMaterial color="#c08a2c" roughness={0.42} metalness={0.45} transparent opacity={k} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />;

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// A. TEMPLE COMPLEX
// Built in real metres, shown at 1:5 (1 stage unit = 5 m) so that base lights, camera range and shadow defaults work.
// North is +Z, east is -X, so a camera at +Z sees the annex, the halls on the left and the spire on the right.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const TS = 0.2, PLAT = 2.4;
const DX = 35, JX = 11.6, NX = -11.6, BX = -33.6, AZ0 = 11.7, AZ1 = 22.6; // centres along the row; the annex runs from z 11.7 to 22.6
const st = (x: number, y: number, z: number): V3 => [x * TS, y * TS, z * TS];

/** Named places of the TempleComplex, in STAGE units (1 unit = 5 real metres). */
export const TEMPLE = {
  scale: TS, centre: st(0, 14, 0), annex: st(JX, PLAT + 3.5, (AZ0 + AZ1) / 2), annexRoof: st(JX, PLAT + 10, (AZ0 + AZ1) / 2),
  annexOuterRoom: st(JX, PLAT + 1, 15.2), annexInnerRoom: st(JX, PLAT + 1, 20.1), annexGate: st(JX, PLAT + 1.2, 17.15),
  spire: st(DX, 30, 0), spireTop: st(DX, 65, 0), chakra: st(DX, 62.4, 0), jagamohana: st(JX, 20, 0), nataMandapa: st(NX, 10, 0), bhogaMandapa: st(BX, 12, 0),
};
/** Stage3D settings for the temple; spread them: <Stage3D cam={cam} shadows {...TEMPLE_STAGE}> */
export const TEMPLE_STAGE: Partial<Stage3DProps> = { exposure: 1.0, env: 'day', envIntensity: 0.4, bg: '#f3e6d0', fog: ['#f3e6d0', 24, 85], vignette: 0.3 };

type PP = { x: number; z: number; k: 'corner' | 'mid' | 'raha' | 'groove' };
/** plan with stepped-out vertical bands (rathas); the outermost band reaches 1 */
const ratha = (corner: number, mid: number, groove: number): PP[] => {
  const side: [number, number, PP['k']][] = [[-corner, corner, 'corner'], [-0.62, corner, 'corner'], [-0.62, groove, 'groove'], [-0.575, groove, 'groove'], [-0.575, mid, 'mid'], [-0.335, mid, 'mid'], [-0.335, groove, 'groove'], [-0.29, groove, 'groove'], [-0.29, 1, 'raha']];
  const full = [...side, ...side.slice().reverse().map(([x, d, k]): [number, number, PP['k']] => [-x, d, k])].slice(0, -1);
  return [0, 1, 2, 3].flatMap((q) => full.map(([x, d, k]): PP => (q === 0 ? { x, z: d, k } : q === 1 ? { x: d, z: -x, k } : q === 2 ? { x: -x, z: -d, k } : { x: -d, z: x, k })));
};
const RECT: PP[] = [{ x: -1, z: 1, k: 'corner' }, { x: 1, z: 1, k: 'corner' }, { x: 1, z: -1, k: 'corner' }, { x: -1, z: -1, k: 'corner' }];
type Row = { y: number; /** inset from the full half-size, metres */ d: number; /** brightness */ g?: number; /** extra inset of the corner bands */ c?: number };
const PALE: V3 = [1.78, 2.28, 2.5];
const weather = (x: number, y: number, z: number) => {
  const a = Math.sin(x * 0.61 + Math.sin(z * 0.43 + y * 0.21) * 2) * Math.sin(z * 0.57 - y * 0.33 + 1.3) , b = Math.sin(x * 1.9 + z * 2.3) * Math.sin(y * 0.9 + x * 0.7);
  return 1 + 0.12 * a + 0.07 * b;
};
function loft(b: Builder, plan: PP[], c: [number, number], h: [number, number], rows: Row[], o: { cap?: boolean; tint?: V3; uv?: number } = {}) {
  const tint = o.tint ?? PALE, T = 1.8 * (o.uv ?? 5), N = plan.length;
  const pt = (r: Row, q: PP): V3 => { const e = r.d + (q.k === 'corner' ? (r.c ?? 0) : 0); return [c[0] + q.x * (h[0] - e), r.y, c[1] + q.z * (h[1] - e)]; };
  let per = 0; const cum = plan.map((q, i) => { const p = per, w = plan[(i + 1) % N]; per += Math.hypot((w.x - q.x) * h[0], (w.z - q.z) * h[1]); return p; }); cum.push(per);
  const colAt = (p: V3, r: Row, q: PP): V3 => { const k = (r.g ?? 1) * (q.k === 'groove' ? 0.62 : 1) * weather(p[0], p[1], p[2]); return [tint[0] * k, tint[1] * k, tint[2] * k]; };
  for (let j = 0; j < rows.length - 1; j++) {
    const r0 = rows[j], r1 = rows[j + 1];
    for (let i = 0; i < N; i++) {
      const q0 = plan[i], q1 = plan[(i + 1) % N], A = pt(r0, q0), B = pt(r0, q1), C = pt(r1, q1), D = pt(r1, q0);
      const nx = (B[1] - A[1]) * (C[2] - B[2]) - (B[2] - A[2]) * (C[1] - B[1]), ny = (B[2] - A[2]) * (C[0] - B[0]) - (B[0] - A[0]) * (C[2] - B[2]), nz = (B[0] - A[0]) * (C[1] - B[1]) - (B[1] - A[1]) * (C[0] - B[0]);
      const l = Math.hypot(nx, ny, nz); if (l < 1e-7) continue;
      const n: V3 = [nx / l, ny / l, nz / l], up = Math.abs(n[1]) > 0.7, grooveWall = q0.k !== q1.k ? 0.75 : 1;
      const cs: V3[] = [colAt(A, r0, q0), colAt(B, r0, q1), colAt(C, r1, q1), colAt(D, r1, q0)].map((v) => [v[0] * grooveWall, v[1] * grooveWall, v[2] * grooveWall]);
      const us = [cum[i], cum[i + 1], cum[i + 1], cum[i]], P = [A, B, C, D], uvs = P.map((p, k): [number, number] => (up ? [p[0] / T, p[2] / T] : [us[k] / T, p[1] / T]));
      for (const k of [0, 1, 2, 0, 2, 3]) { b.p.push(...P[k]); b.n.push(...n); b.u.push(...uvs[k]); b.c.push(...cs[k]); }
    }
  }
  if (o.cap !== false) {
    const r = rows[rows.length - 1], ctr: V3 = [c[0], r.y, c[1]];
    for (let i = 0; i < N; i++) for (const p of [pt(r, plan[i]), pt(r, plan[(i + 1) % N]), ctr]) { b.p.push(...p); b.n.push(0, 1, 0); b.u.push(p[0] / T, p[2] / T); const k = weather(p[0], p[1], p[2]) * (r.g ?? 1); b.c.push(tint[0] * k, tint[1] * k, tint[2] * k); }
  }
}
/** horizontal mouldings: [height, how far out from the wall face] pairs, with dark lines between */
const mould = (y: number, base: number, parts: [number, number][]): Row[] => parts.flatMap(([h, out]) => { const y0 = y; y += h; return [{ y: y0, d: base + 0.12, g: 0.5 }, { y: y0 + 0.02, d: base - out, g: 0.86 }, { y: y0 + h * 0.82, d: base - out }, { y: y0 + h * 0.96, d: base + 0.02, g: 0.75 }]; });
/** tiers of a pidha roof between two insets */
const pidhas = (y: number, d0: number, d1: number, n: number, H: number): Row[] => Array.from({ length: n }, (_, i) => {
  const s = H / n, a = d0 + ((d1 - d0) * i) / n, w = (d1 - d0) / n, y0 = y + i * s;
  return [{ y: y0, d: a + w * 0.9, g: 0.38 }, { y: y0 + 0.02, d: a, g: 0.62 }, { y: y0 + s * 0.4, d: a - 0.05 }, { y: y0 + s * 0.46, d: a + 0.06, g: 1.1 }, { y: y0 + s * 0.92, d: a + w * 1.05, g: 0.98 }, { y: y0 + s, d: a + w * 1.35, g: 0.42 }] as Row[];
}).flat();
/** ribbed stone disc (amalaka), flattened, radius R and height H, bottom at y */
const amla = (b: Builder, x: number, y: number, z: number, R: number, H: number, ribs = 24) => {
  const g = new THREE.SphereGeometry(1, ribs * 6, 14), P = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) { const px = P.getX(i), py = P.getY(i), pz = P.getZ(i), a = Math.atan2(pz, px), rr = Math.hypot(px, pz), k = 1 - 0.1 * Math.pow(Math.abs(Math.sin((a * ribs) / 2 + Math.PI / 2)), 6) * rr; const yy = Math.sign(py) * Math.pow(Math.abs(py), 0.8); P.setXYZ(i, px * k, yy, pz * k); }
  g.computeVertexNormals();
  b.add(g, [x, y + H / 2, z], { scale: [R, H / 2, R], uv: 3, col: (lx, _ly, lz) => { const a = Math.atan2(lz, lx), v = 1 - 0.5 * Math.pow(Math.abs(Math.sin((a * ribs) / 2 + Math.PI / 2)), 6); return [PALE[0] * v, PALE[1] * v, PALE[2] * v]; } });
};
const lathe = (b: Builder, x: number, y: number, z: number, pts: [number, number][], col: V3 = PALE) => { b.add(new THREE.LatheGeometry(pts.length < 5 ? pts.map(([r, h]) => new THREE.Vector2(r, h)) : new THREE.SplineCurve(pts.map(([r, h]) => new THREE.Vector2(r, h))).getPoints(36).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)), 40), [x, y, z], { col, uv: 1 }); };
const crown = (b: Builder, x: number, y: number, z: number, k: number, ribs = 20) => {
  // neck, ribbed disc, bell cap, water-pot finial. k = radius of the disc in metres; total height about 1.9 k
  lathe(b, x, y, z, [[k * 0.66, 0], [k * 0.62, k * 0.1], [k * 0.6, k * 0.34]], [1.1, 1.45, 1.7]);
  amla(b, x, y + k * 0.28, z, k, k * 0.58, ribs);
  lathe(b, x, y + k * 0.8, z, [[k * 0.6, -k * 0.05], [k * 0.7, k * 0.02], [k * 0.68, k * 0.08], [k * 0.56, k * 0.18], [k * 0.36, k * 0.27], [k * 0.18, k * 0.34], [k * 0.14, k * 0.42], [k * 0.24, k * 0.5], [k * 0.3, k * 0.62], [k * 0.24, k * 0.74], [k * 0.1, k * 0.8], [k * 0.15, k * 0.86], [k * 0.05, k * 0.98], [0, k * 1.05]]);
};
/** doorway on a wall face: stone frame, dark opening, small eave */
const portal = (b: Builder, dark: Builder, p: V3, dir: 0 | 1 | 2 | 3, w: number, h: number) => {
  const [nx, nz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][dir], bx = (du: number, y: number, dn: number, su: number, sy: number, sn: number, k = 1, B = b, ch = 0.06) =>
    B.box([p[0] + nx * dn + nz * du, p[1] + y, p[2] + nz * dn - nx * du], nx ? [sn, sy, su] : [su, sy, sn], { ch, col: [PALE[0] * k, PALE[1] * k, PALE[2] * k], tile: [9, 9], seed: 3 });
  bx(0, h / 2, 0.02, w, h, 0.3, 0.05, dark, 0);
  for (const s of [-1, 1]) { bx(s * (w / 2 + 0.25), h / 2, 0.15, 0.5, h, 0.7); bx(s * (w / 2 + 0.75), h / 2, 0.02, 0.5, h + 0.2, 0.5, 0.88); }
  bx(0, h + 0.3, 0.2, w + 1.9, 0.6, 0.9); bx(0, h + 0.8, 0.3, w + 2.6, 0.35, 1.3, 1.05); bx(0, h + 1.2, 0.1, w + 1.4, 0.5, 0.7, 0.9);
};
/** lattice window: frame and stone balusters */
const windowAt = (b: Builder, dark: Builder, p: V3, w: number, h: number, z: 1 | -1) => {
  const col = (k: number): V3 => [PALE[0] * k, PALE[1] * k, PALE[2] * k];
  dark.box([p[0], p[1], p[2]], [w, h, 0.2], { col: [0.05, 0.05, 0.05] });
  for (const s of [-1, 1]) { b.box([p[0] + s * (w / 2 + 0.15), p[1], p[2] + z * 0.12], [0.35, h + 0.6, 0.4], { ch: 0.05, col: col(1), tile: [9, 9] }); b.box([p[0], p[1] + s * (h / 2 + 0.15), p[2] + z * 0.12], [w + 0.6, 0.35, 0.45], { ch: 0.05, col: col(1), tile: [9, 9] }); }
  const n = Math.round(w / 0.55); for (let i = 1; i < n; i++) b.box([p[0] - w / 2 + (i * w) / n, p[1], p[2] + z * 0.12], [0.2, h, 0.2], { ch: 0.05, col: col(0.9), tile: [9, 9] });
};

const temple = () => once('temple', () => {
  const b = new Builder([9, 9]), dark = new Builder([9, 9]), P = PLAT;
  // — the platform (pista) with mouldings and steps —
  const plat: Row[] = [{ y: 0, d: -0.7, g: 0.8 }, { y: 0.5, d: -0.7 }, { y: 0.52, d: -0.35, g: 0.7 }, { y: 0.9, d: -0.35 }, { y: 0.92, d: 0, g: 0.6 }, { y: 1.75, d: 0, g: 0.95 }, { y: 1.77, d: -0.4, g: 0.7 }, { y: P, d: -0.4 }];
  loft(b, RECT, [0.8, 2], [49, 25], plat, { cap: false, tint: [1.35, 1.65, 1.85] });
  for (const [x, z, dir] of [[-20, 27.4, 0], [24.5, 27.4, 0], [-48.6, 0, 3]] as [number, number, number][]) for (let i = 0; i < 7; i++) { const h = P - (i * P) / 7, run = i * 0.55 + 0.4; b.box(dir ? [x - run / 2, h / 2, z] : [x, h / 2, z + run / 2], dir ? [run, h, 9] : [6, h, run], { ch: 0.03, col: [1.4, 1.7, 1.9], seed: 3 + i }); }
  // — the spire: five-part wall, then the curved tower with ribs and courses —
  const plan = ratha(0.86, 0.94, 0.8), H = 12.2, G0 = P + 15.4, GH = 29.5, rows: Row[] = [];
  rows.push(...mould(P, 0, [[0.9, 0.75], [0.6, 0.45], [0.7, 0.6], [0.5, 0.35], [0.6, 0.5]]), { y: P + 3.4, d: 0.25, g: 0.7 }, { y: P + 7.6, d: 0.25 }, ...mould(P + 7.7, 0.15, [[0.5, 0.35], [0.45, 0.45], [0.5, 0.35]]), { y: P + 9.3, d: 0.3, g: 0.7 }, { y: P + 12.6, d: 0.3 }, ...mould(P + 12.7, 0.2, [[0.45, 0.35], [0.45, 0.5], [0.45, 0.62], [0.5, 0.75], [0.6, 0.5]]));
  const inset = (v: number) => H * (0.015 + 0.05 * v + 0.24 * Math.pow(v, 2.6) + 0.16 * Math.pow(v, 9));
  const NC = 40;
  for (let i = 0; i < NC; i++) {
    const v0 = i / NC, v1 = (i + 0.78) / NC, v2 = (i + 0.84) / NC, v3 = (i + 0.97) / NC, bh = i % 5 === 4;
    rows.push({ y: G0 + v0 * GH, d: inset(v0), g: 0.8, c: bh ? -0.28 : 0 }, { y: G0 + ((v0 + v1) / 2) * GH, d: inset((v0 + v1) / 2) - 0.03, g: 1.04, c: bh ? -0.42 : 0 }, { y: G0 + v1 * GH, d: inset(v1), g: 0.98, c: bh ? -0.28 : 0 }, { y: G0 + v2 * GH, d: inset(v2) + 0.2, g: 0.5, c: bh ? 0.4 : 0.05 }, { y: G0 + v3 * GH, d: inset(v3) + 0.2, g: 0.5, c: bh ? 0.4 : 0.05 });
  }
  const top = G0 + GH; rows.push({ y: top, d: inset(1) - 0.35, g: 0.9 }, { y: top + 0.8, d: inset(1) - 0.35 }, { y: top + 0.9, d: inset(1) + 1.1, g: 0.7 });
  loft(b, plan, [DX, 0], [H, H], rows);
  crown(b, DX, top + 0.8, 0, 6.7, 28);
  // niche towers on the three free faces of the spire: small rekha spires standing on the wall band
  for (const [dx, dz, dir] of [[0, 1, 0], [1, 0, 1], [0, -1, 2]] as [number, number, 0 | 1 | 2][]) {
    const c: [number, number] = [DX + dx * 12, dz * 12], hh: [number, number] = dx ? [1.6, 2.9] : [2.9, 1.6];
    loft(b, RECT, c, hh, [...mould(P, 0, [[0.8, 0.4], [0.6, 0.2]]), { y: P + 1.5, d: 0.1 }, { y: P + 5.4, d: 0.1 }, ...pidhas(P + 5.5, -0.5, 1.3, 5, 3.4)]);
    portal(b, dark, [c[0] + dx * 1.55, P + 1.3, c[1] + dz * 1.55], dir, 1.6, 2.9);
    const sc = 2.5, rr: Row[] = []; for (let i = 0; i < 12; i++) { const v = i / 12, f = (q: number) => sc * (0.02 + 0.42 * Math.pow(q, 2.6)); rr.push({ y: G0 + 0.5 + v * 8.6, d: f(v), g: 0.85 }, { y: G0 + 0.5 + (v + 0.062) * 8.6, d: f(v + 0.062) }, { y: G0 + 0.5 + (v + 0.066) * 8.6, d: f(v + 0.066) + 0.1, g: 0.55 }); }
    loft(b, ratha(0.84, 0.93, 0.78), [DX + dx * 11.9, dz * 11.9], [sc, sc], rr); crown(b, DX + dx * 11.9, G0 + 9.1, dz * 11.9, 1.45, 14);
  }
  // — the assembly hall (Jagamohana): walls, two banks of pidha tiers, crown —
  const jp = ratha(0.9, 0.96, 0.87), J = 12, jy = P + 10.6;
  const wall = (H0: number, h: number): Row[] => [...mould(H0, 0, [[0.8, 0.6], [0.5, 0.35], [0.6, 0.45], [0.45, 0.25]]), { y: H0 + 2.4, d: 0.25, g: 0.7 }, { y: H0 + h * 0.52, d: 0.25 }, ...mould(H0 + h * 0.53, 0.2, [[0.4, 0.35], [0.4, 0.25]]), { y: H0 + h * 0.53 + 0.85, d: 0.3, g: 0.7 }, { y: H0 + h - 1.2, d: 0.3 }, ...mould(H0 + h - 1.15, 0.15, [[0.35, 0.3], [0.4, 0.55], [0.35, 0.8]])];
  loft(b, jp, [JX, 0], [J, J], [...wall(P, 10.6), ...pidhas(jy, -1.0, 4.6, 7, 6.6), { y: jy + 6.62, d: 5.3, g: 0.5 }, { y: jy + 8.0, d: 5.3, g: 0.85 }, ...pidhas(jy + 8.0, 4.3, 8.0, 5, 5.0)]);
  crown(b, JX, jy + 12.9, 0, 4.2, 22);
  // — Nata Mandapa: wide, low roof —
  loft(b, ratha(0.92, 0.97, 0.9), [NX, 0], [11.4, 11], [...wall(P, 8.2), ...pidhas(P + 8.2, -0.9, 3.6, 4, 3.0), { y: P + 11.25, d: 4.4, g: 0.6 }, { y: P + 11.9, d: 4.4 }, { y: P + 12.0, d: 5, g: 0.95 }]);
  // — Bhoga Mandapa: hall of offerings, a smaller pidha roof —
  loft(b, ratha(0.89, 0.95, 0.86), [BX, 0], [9.4, 9.4], [...wall(P, 8.6), ...pidhas(P + 8.6, -0.8, 3.4, 5, 4.4), { y: P + 13.05, d: 4, g: 0.5 }, { y: P + 13.9, d: 4, g: 0.85 }, ...pidhas(P + 13.9, 3.2, 6.2, 4, 3.3)]);
  crown(b, BX, P + 17.0, 0, 3.0, 20);
  for (const z of [1, -1] as const) {
    portal(b, dark, [NX, P, z * 11], z > 0 ? 0 : 2, 3, 5); for (const s of [-1, 1]) windowAt(b, dark, [NX + s * 5.2, P + 5.4, z * 10.6], 2.2, 2.6, z);
    portal(b, dark, [BX, P, z * 9.4], z > 0 ? 0 : 2, 2.6, 4.6);
    for (const s of [-1, 1]) windowAt(b, dark, [JX + s * 5.4, P + 4.6, z * 11.5], 2.2, 2.4, z);
  }
  portal(b, dark, [BX - 9.4, P, 0], 3, 2.8, 4.8);
  portal(b, dark, [JX, P, -12], 2, 3.2, 5.4);
  // — compound wall with merlons and four gatehouses —
  const W = 63, D = 47, wc: V3 = [1.3, 1.35, 1.4];
  for (const s of [-1, 1]) {
    b.box([0, 2.5, s * D], [2 * W + 1.6, 5, 1.6], { ch: 0.1, col: wc, seed: 4 }).box([s * W, 2.5, 0], [1.6, 5, 2 * D], { ch: 0.1, col: wc, seed: 5 }).box([0, 0.5, s * D], [2 * W + 2.4, 1, 2.4], { ch: 0.1, col: wc, seed: 6 }).box([s * W, 0.5, 0], [2.4, 1, 2 * D], { ch: 0.1, col: wc, seed: 7 });
    for (let x = -W + 1; x < W; x += 2.1) if (Math.abs(x) > 4.6) b.box([x, 5.55, s * D], [1.35, 1.15, 0.8], { ch: 0.22, col: wc, seed: 8 });
    for (let z = -D + 1; z < D; z += 2.1) if (Math.abs(z) > 4.6) b.box([s * W, 5.55, z], [0.8, 1.15, 1.35], { ch: 0.22, col: wc, seed: 9 });
  }
  for (const [x, z, dir] of [[0, D, 0], [W, 0, 1], [0, -D, 2], [-W, 0, 3]] as [number, number, 0 | 1 | 2 | 3][]) {
    loft(b, RECT, [x, z], [4.4, 4.4], [...mould(0, 0, [[0.7, 0.4], [0.5, 0.25]]), { y: 1.3, d: 0.1 }, { y: 6.2, d: 0.1 }, ...pidhas(6.3, -0.7, 2.5, 6, 4.6)]); crown(b, x, 10.8, z, 1.5, 16);
    const n = [[0, 1], [1, 0], [0, -1], [-1, 0]][dir]; portal(b, dark, [x + n[0] * 4.4, 0, z + n[1] * 4.4], dir, 2.8, 4.4); portal(b, dark, [x - n[0] * 4.4, 0, z - n[1] * 4.4], ((dir + 2) % 4) as 0 | 1 | 2 | 3, 2.8, 4.4);
  }
  return { stone: b.geo(), dark: dark.geo() };
});
/** paving: one quad per slab with a dark gap, so no texture repeat shows from above */
const paving = () => once('paving', () => {
  const b = new Builder([9, 9]), r = rng(15), up: V3 = [0, 1, 0];
  const area = (x0: number, x1: number, z0: number, z1: number, y: number, k: number, skip?: (x: number, z: number) => boolean) => {
    b.face([[x0, y - 0.05, z0], [x1, y - 0.05, z0], [x1, y - 0.05, z1], [x0, y - 0.05, z1]], up, (p) => [p[0] / 9, p[2] / 9], [0.5, 0.5, 0.5]);
    for (let z = z0; z < z1 - 0.1;) {
      const w = Math.min(1.5 + r() * 0.8, z1 - z);
      for (let x = x0 - r() * 1.5; x < x1;) {
        const l = 1.7 + r() * 1.6, a = Math.max(x, x0), c = Math.min(x + l, x1); x += l; if (c - a < 0.15 || skip?.((a + c) / 2, z + w / 2)) continue;
        const h = blockCol(r, 0.86, 1.1), q = k * (0.94 + 0.1 * Math.sin(a * 0.13 + 1) * Math.sin(z * 0.17)), ou = r() * 5, ov = r() * 5, g = 0.05;
        b.face([[a + g, y, z + g], [c - g, y, z + g], [c - g, y, z + w - g], [a + g, y, z + w - g]], up, (p) => [p[0] / 9 + ou, p[2] / 9 + ov], [h[0] * q, h[1] * q, h[2] * q]);
      }
      z += w;
    }
  };
  area(-48.4, 50, -23.2, 27.2, PLAT, 1.22);
  area(-62.5, 62.5, -46.5, 46.5, 0.03, 1.05, (x, z) => x > -47 && x < 48.5 && z > -21.5 && z < 25.5);
  return b.geo();
});
/** the Ratna Bhandar as a separate small building: body, inside, and a roof that can lift off */
const annex = () => once('annex', () => {
  const P = PLAT, zc = (AZ0 + AZ1) / 2, hz = (AZ1 - AZ0) / 2, hx = 3.55, wall = 4.7, warm: V3 = [1.62, 1.72, 1.72];
  const body = new Builder([9, 9]), roof = new Builder([9, 9]), dark = new Builder([9, 9]), iron = new Builder([0.3, 0.3]);
  loft(body, RECT, [JX, zc], [hx, hz], [...mould(P, 0, [[0.45, 0.32], [0.3, 0.16], [0.35, 0.24]]), { y: P + 1.12, d: 0.08, g: 0.75 }, { y: P + 3.4, d: 0.08 }, ...mould(P + 3.42, 0.08, [[0.25, 0.16]]), { y: P + 3.7, d: 0.1, g: 0.8 }, { y: P + 4.2, d: 0.1 }, ...mould(P + 4.2, 0.05, [[0.24, 0.2], [0.25, 0.34]])], { cap: false, tint: warm, uv: 3 });
  for (const s of [-1, 1]) for (const z of [-3.6, 0, 3.6]) body.box([JX + s * (hx - 0.02), P + 2.6, zc + z], [0.24, 3.0, 0.9], { ch: 0.05, col: [1.56, 1.65, 1.65], tile: [5, 5], seed: 4 });
  for (const x of [-2.4, 0, 2.4]) body.box([JX + x, P + 2.6, AZ1 - 0.02], [0.9, 3.0, 0.24], { ch: 0.05, col: [1.56, 1.65, 1.65], tile: [5, 5], seed: 5 });
  // inside: walls 1 m thick, dividing wall with a doorway
  const iw: V3 = [1.35, 1.4, 1.4], y = P + wall / 2, box = (x0: number, x1: number, z0: number, z1: number, y0 = P, y1 = P + wall) => body.box([JX + (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], { ch: 0.03, col: iw, tile: [3, 3], seed: 7 });
  for (const s of [-1, 1]) box(s < 0 ? -hx + 0.12 : 2.5, s < 0 ? -2.5 : hx - 0.12, AZ0 + 0.1, AZ1 - 0.12);
  box(-2.5, 2.5, AZ1 - 1, AZ1 - 0.12);
  const zd = 17.15; for (const [z0, z1] of [[AZ0 + 0.1, AZ0 + 1], [zd - 0.45, zd + 0.45]]) { box(-2.5, -0.65, z0, z1); box(0.65, 2.5, z0, z1); box(-0.65, 0.65, z0, z1, P + 2.2); }
  body.box([JX, P + 0.04, zc], [5.2, 0.1, 10.4], { col: [0.95, 0.9, 0.86], tile: [3, 3] });
  dark.box([JX, P + 1.1, AZ0 + 0.55], [1.3, 2.2, 0.1], { col: [0.16, 0.09, 0.05] });
  for (let i = 0; i < 7; i++) iron.box([JX - 0.6 + i * 0.2, P + 1.1, zd], [0.06, 2.2, 0.06], {}); for (const yy of [0.15, 0.95, 1.4, 2.1]) iron.box([JX, P + yy, zd], [1.3, 0.08, 0.08], {});
  // the pidha roof: two banks of small tiers and a little crown
  const R = P + wall; void y;
  loft(roof, RECT, [JX, zc], [hx, hz], [{ y: R - 0.02, d: 1.2, g: 0.4 }, ...pidhas(R, -0.42, 1.25, 4, 1.7), { y: R + 1.72, d: 1.55, g: 0.5 }, { y: R + 2.15, d: 1.55, g: 0.85 }, ...pidhas(R + 2.15, 1.2, 2.9, 4, 1.6)], { tint: warm, uv: 3 });
  roof.box([JX, R + 0.03, zc], [2 * hx - 0.4, 0.05, 2 * hz - 0.4], { col: [0.5, 0.48, 0.46], tile: [3, 3] });
  crown(roof, JX, R + 3.7, zc, 0.95, 16);
  return { body: body.geo(), roof: roof.geo(), dark: dark.geo(), iron: iron.geo() };
});
const chakraGeo = () => once('chakra', () => {
  const b = new Builder([1, 1]); b.add(new THREE.TorusGeometry(1.75, 0.17, 10, 48), [0, 0, 0]).add(new THREE.TorusGeometry(1.35, 0.07, 8, 40), [0, 0, 0]).add(new THREE.TorusGeometry(0.5, 0.12, 8, 28), [0, 0, 0]).add(new THREE.SphereGeometry(0.34, 16, 12), [0, 0, 0], { scale: [1, 1, 0.7] });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.add(new THREE.CylinderGeometry(0.07, 0.13, 1.4, 8), [Math.sin(a) * 1.05, Math.cos(a) * 1.05, 0], { rot: [0, 0, -a] }); b.add(new THREE.SphereGeometry(0.2, 10, 8), [Math.sin(a + 0.39) * 1.98, Math.cos(a + 0.39) * 1.98, 0]); }
  return b.geo();
});
const skyGeo = () => once('sky', () => {
  const g = new THREE.SphereGeometry(120, 32, 40), P = g.attributes.position, c: number[] = [], stops: [number, string][] = [[-0.1, '#f3e6d0'], [0.09, '#f3e6d0'], [0.2, '#e9e8e0'], [0.42, '#b5d0e0'], [1, '#6ea2cc']], cc = stops.map(([v, h]) => [v, new THREE.Color(h)] as const);
  for (let i = 0; i < P.count; i++) { const v = P.getY(i) / 120; let k = 0; while (k < cc.length - 2 && v > cc[k + 1][0]) k++; const q = clamp01((v - cc[k][0]) / (cc[k + 1][0] - cc[k][0])), o = cc[k][1].clone().lerp(cc[k + 1][1], q); c.push(o.r, o.g, o.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
});

/** long pennant that ripples with t; fixed at its left edge, streaming along +X, length and height in metres */
const Pennant: React.FC<{ t: number; len: number; h: number; pos: V3; rot?: number; phase?: number; colors: [string, string] }> = ({ t, len, h, pos, rot = 0, phase = 0, colors }) => {
  const NU = 40, geo = useMemo(() => { const g = new THREE.PlaneGeometry(1, 1, NU, 4), c: number[] = [], [a, b] = colors.map((x) => new THREE.Color(x)); const n = g.toNonIndexed(), P = n.attributes.position; for (let i = 0; i < P.count; i += 3) { const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, q = y > -0.02 ? a : b; for (let k = 0; k < 3; k++) c.push(q.r, q.g, q.b); } n.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return { n, base: (P.array as Float32Array).slice() }; }, [colors[0], colors[1]]);
  const P = geo.n.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) {
    const u = geo.base[i * 3] + 0.5, v = geo.base[i * 3 + 1], w = 1 - 0.86 * u, amp = Math.pow(u, 0.8);
    const a = u * 9 - t * 4.2 + phase, z = amp * (0.075 * Math.sin(a) + 0.03 * Math.sin(a * 2.1 + 1)) * len, y = v * h * w + amp * (0.045 * Math.sin(a * 0.7 + 0.8) - 0.1 * u + 0.02 * Math.sin(t * 1.3 + phase)) * len;
    P.setXYZ(i, u * len * (0.95 + 0.02 * Math.sin(t * 1.7 + phase)), y, z);
  }
  P.needsUpdate = true; geo.n.computeVertexNormals();
  return <mesh geometry={geo.n} position={pos} rotation={[0, rot, 0]} castShadow frustumCulled={false}><meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.8} /></mesh>;
};

/** how much of the sky, the horizon haze and the background is left at highlight k (linear light) */
const skyLeft = (k: number): V3 => [1 - 0.45 * k, 1 - 0.46 * k, 1 - 0.44 * k];
/** Dims the stage's fog and background with the sky dome while the highlight is on, so that no bright band shows at the horizon.
 *  A fog that is already at or below the dimmed haze (a night scene, or a caller that dims it itself) is left alone.
 *  It works inside the draw call and puts the colours back after it, so the stage's own props are never changed. */
const HorizonDim: React.FC<{ hi: number }> = ({ hi }) => {
  const scene = useThree((s) => s.scene);
  // Set during render, like the stage's Rig: ThreeCanvas draws the frame in an effect that runs before ours would.
  if (hi > 0) {
    const left = skyLeft(hi), haze = new THREE.Color('#f3e6d0'), saved: [THREE.Color, THREE.Color][] = [];
    const dim = (c: THREE.Color) => {
      saved.push([c, c.clone()]);
      const k = (now: number, full: number, f: number) => now * Math.min(1, Math.max(f, (full * f) / Math.max(now, 1e-5)));
      c.setRGB(k(c.r, haze.r, left[0]), k(c.g, haze.g, left[1]), k(c.b, haze.b, left[2]), THREE.LinearSRGBColorSpace);
    };
    scene.onBeforeRender = () => { if (scene.fog) dim(scene.fog.color); if (scene.background instanceof THREE.Color) dim(scene.background); };
    scene.onAfterRender = () => { for (const [c, was] of saved.splice(0)) c.copy(was); };
  } else { scene.onBeforeRender = () => {}; scene.onAfterRender = () => {}; }
  useLayoutEffect(() => () => { scene.onBeforeRender = () => {}; scene.onAfterRender = () => {}; }, [scene]);
  return null;
};

export type TempleProps = {
  /** seconds: the flag */ t: number;
  /** 'ratna' lights the annex warmly and lets the rest fall back (halls, ground, horizon haze and sky together) */ highlight?: 'ratna' | null;
  /** strength of the highlight 0..1, to fade it in (default 1 when highlight is set) */ highlightAmt?: number;
  /** 0..1: the annex roof lifts away */ cut?: number;
  /** false = bring your own light */ lights?: boolean;
  /** degrees; the sun's direction (0 = north side, -90 = east) and height */ sunAzimuth?: number; sunElevation?: number;
  /** false = leave out the sky dome */ sky?: boolean;
};
export const TempleComplex: React.FC<TempleProps> = ({ t, highlight = null, highlightAmt = 1, cut = 0, lights = true, sunAzimuth = -52, sunElevation = 40, sky = true }) => {
  const T = temple(), A = annex(), hi = highlight ? clamp01(highlightAmt) : 0, stone = vmat('stoneBlock', '#fcfcfc', { bump: 0.8 });
  const e = ss(0, 1, cut), up = 9.5 * ss(0, 0.6, cut), side = -13 * ss(0.35, 1, cut); void e;
  return (
    <group>
      <HorizonDim hi={hi} />
      {sky && <mesh geometry={skyGeo()} renderOrder={-10} frustumCulled={false}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} toneMapped={false} color={new THREE.Color(...skyLeft(hi))} /></mesh>}
      <group scale={TS}>
        <mesh geometry={T.stone} material={stone} castShadow receiveShadow />
        <mesh geometry={T.dark} material={vmat('stoneBlock', '#fbfbfb')} />
        <mesh geometry={paving()} material={stone} receiveShadow />
        <mesh geometry={A.body} material={stone} castShadow receiveShadow />
        <mesh geometry={A.dark} material={vmat('stoneBlock', '#fbfbfb')} />
        <mesh geometry={A.iron} material={mat('iron')} castShadow />
        <mesh geometry={A.roof} material={stone} castShadow receiveShadow position={[side, up, 0]} />
        <group position={[DX, 0, 0]}>
          <mesh geometry={chakraGeo()} material={mat('brass', { rough: 0.9 })} position={[0, 62.4, 0]} castShadow />
          <mesh position={[0, 63, -0.35]} material={mat('iron')} castShadow><cylinderGeometry args={[0.07, 0.1, 8.6, 8]} /></mesh>
          <Pennant t={t} len={11} h={2.1} pos={[0, 66.2, -0.35]} rot={0.35} colors={['#c81e1a', '#f0b01c']} />
          <Pennant t={t} len={7.5} h={1.3} pos={[0, 59.9, -0.35]} rot={0.2} phase={2} colors={['#f0b01c', '#c81e1a']} />
        </group>
      </group>
      <Floor size={[260, 260]} mat={flat('#c9ac83')} position={[0, -0.01, 0]} receiveShadow />
      {lights && <>
        <DayLight azimuth={sunAzimuth} elevation={sunElevation} intensity={1.55 * (1 - 0.62 * hi)} sky={0.5 * (1 - 0.4 * hi)} color="#ffe9cb" castShadow target={st(4, 6, 0)} area={12.5} />
        {hi > 0 && <SearchLight pos={[TEMPLE.annex[0] - 5.5, 9, TEMPLE.annex[2] + 7]} target={TEMPLE.annex} angle={9} intensity={3.4 * hi} color="#ffc987" penumbra={0.7} cone={0} />}
        <pointLight position={[TEMPLE.annexGate[0], TEMPLE.annexGate[1] + 0.35, TEMPLE.annexGate[2]]} color="#ffb060" intensity={0.8 * ss(0.3, 0.9, cut)} distance={2} decay={2} />
      </>}
    </group>
  );
};

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// C. JAYA VIJAYA DOOR: black chlorite doorway with rows of carved writing (generated strokes, not real letters)
// Threshold at y = 0, centre x = 0, the front faces +Z.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const DR = { half: 0.95, h: 3.0, px: 1.5, pw: 0.6, rows: 26, y0: 0.42, y1: 3.02, z: 0.1 };
/** Named places on the JayaVijayaDoor. Row 0..25 = left jamb from the top, 26..51 = right jamb from the top. */
export const JV_DOOR = {
  opening: [2 * DR.half, DR.h] as [number, number], rowsPerJamb: DR.rows, rowHeight: (DR.y1 - DR.y0) / DR.rows,
  centre: [0, 1.7, 0] as V3, leftJamb: [-DR.px, (DR.y0 + DR.y1) / 2, DR.z] as V3, rightJamb: [DR.px, (DR.y0 + DR.y1) / 2, DR.z] as V3,
  /** centre of a row on the stone's surface */ row: (i: number): V3 => [(i < DR.rows ? -1 : 1) * DR.px, DR.y1 - ((i % DR.rows) + 0.5) * ((DR.y1 - DR.y0) / DR.rows), DR.z],
};
const scriptTex = () => once('script', () => {
  const W = 1024, H = 4096, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true })!, r = rng(1466), rh = H / DR.rows;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let row = 0; row < DR.rows; row++) {
    const cy = (row + 0.54) * rh; let x = 26 + r() * 14;
    while (x < W - 78) {
      const w = 62 + r() * 34, s = rh * 0.27, cx = x + w / 2; g.lineWidth = 9 + r() * 2.5;
      const P = (fx: number, fy: number): [number, number] => [cx + fx * w * 0.42, cy + fy * s];
      const arc = (fx: number, fy: number, rx: number, ry: number, a0: number, a1: number) => { g.beginPath(); g.ellipse(...P(fx, fy), rx * w * 0.42, ry * s, 0, a0 * Math.PI, a1 * Math.PI); g.stroke(); };
      const line = (...pts: [number, number][]) => { g.beginPath(); g.moveTo(...P(...pts[0])); for (const q of pts.slice(1)) g.lineTo(...P(...q)); g.stroke(); };
      // a round hood over a random body: the general feel of a curved palm-leaf hand
      const hood = r(); // hoods are doubled, split or hooked, which no real letter is
      if (hood < 0.4) { arc(-0.48, -0.15, 0.46, 0.75, 0.9, 2.0); arc(0.48, -0.15, 0.46, 0.75, 1.0, 2.15); }
      else if (hood < 0.7) { arc(0, -0.05, 0.95, 0.98, 1.0, 1.62); arc(0.62, -0.62, 0.3, 0.32, 0.6, 2.1); }
      else { arc(-0.1, -0.1, 0.85, 0.95, 1.25, 2.05); line([-0.9, -0.95], [-0.55, -0.35], [-0.95, 0.1]); }
      const k = Math.floor(r() * 7);
      if (k === 0) { arc(-0.35, 0.45, 0.35, 0.4, 0, 2); line([0.95, -0.1], [0.6, 0.45], [0.95, 0.95]); }
      else if (k === 1) { arc(0.1, 0.35, 0.6, 0.55, 0.3, 1.7); line([-0.1, 0.35], [0.75, 0.35]); }
      else if (k === 2) { line([-0.7, 0.8], [0, 0.1], [0.7, 0.85]); }
      else if (k === 3) { arc(-0.35, 0.3, 0.35, 0.4, 0.4, 2.1); arc(0.4, 0.3, 0.35, 0.4, 0.9, 2.6); }
      else if (k === 4) { line([0.05, -0.2], [0.05, 0.95]); arc(-0.4, 0.55, 0.4, 0.3, 0, 1.2); }
      else if (k === 5) { arc(0, 0.5, 0.75, 0.42, 0, 1); line([-0.75, 0.5], [-0.5, 0.05]); }
      else { arc(0.35, 0.45, 0.3, 0.35, 0.5, 2.3); line([-0.8, 0.1], [-0.55, 0.9], [-0.2, 0.3], [-0.05, 0.95]); }
      if (r() < 0.22) arc(0.75 - r() * 1.2, 1.42, 0.35, 0.28, 0, 1.1); if (r() < 0.18) arc(0.5, -1.35, 0.35, 0.25, 1, 2.1);
      x += w + 9 + r() * 10;
      if (r() < 0.05) { line([0.0 + (w * 0.5 + 16) / (w * 0.42), -0.9], [(w * 0.5 + 16) / (w * 0.42), 0.95]); x += 28; }
    }
  }
  const src = g.getImageData(0, 0, W, H).data, hgt = new Float32Array(W * H), tmp = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) tmp[i] = src[i * 4] / 255;
  for (let pass = 0; pass < 2; pass++) { // small blur turns the strokes into V-shaped cuts
    for (let y = 0; y < H; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x; hgt[i] = (tmp[i - 2] + tmp[i - 1] + tmp[i] + tmp[i + 1] + tmp[i + 2]) / 5; }
    for (let y = 2; y < H - 2; y++) for (let x = 0; x < W; x++) { const i = y * W + x; tmp[i] = (hgt[i - 2 * W] + hgt[i - W] + hgt[i] + hgt[i + W] + hgt[i + 2 * W]) / 5; }
  }
  const mask = new Uint8ClampedArray(W * H * 4), nrm = new Uint8ClampedArray(W * H * 4), k = 7;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, j = i * 4, v = tmp[i], dx = (tmp[i + (x < W - 1 ? 1 : 0)] - tmp[i - (x > 0 ? 1 : 0)]) * k, dy = (tmp[i + (y < H - 1 ? W : 0)] - tmp[i - (y > 0 ? W : 0)]) * k, l = 1 / Math.hypot(dx, dy, 1);
    const s = 150 + 105 * ss(0.45, 1, v); mask[j] = mask[j + 1] = mask[j + 2] = s; mask[j + 3] = 255 * ss(0.05, 0.55, v);
    nrm[j] = 127.5 + 127.5 * dx * l; nrm[j + 1] = 127.5 - 127.5 * dy * l; nrm[j + 2] = 127.5 + 127.5 * l; nrm[j + 3] = 255;
  }
  const tex = (d: Uint8ClampedArray, srgb: boolean) => { const q = document.createElement('canvas'); q.width = W; q.height = H; q.getContext('2d')!.putImageData(new ImageData(d as Uint8ClampedArray<ArrayBuffer>, W, H), 0, 0); const m = new THREE.CanvasTexture(q); m.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; m.wrapT = THREE.RepeatWrapping; m.anisotropy = 8; return m; };
  // the mask must keep its colour under transparent pixels, so it goes in as raw data
  const m = new THREE.DataTexture(mask, W, H, THREE.RGBAFormat); m.flipY = true; m.colorSpace = THREE.SRGBColorSpace; m.wrapT = THREE.RepeatWrapping; m.generateMipmaps = true; m.minFilter = THREE.LinearMipmapLinearFilter; m.magFilter = THREE.LinearFilter; m.anisotropy = 8; m.needsUpdate = true;
  return { mask: m, normal: tex(nrm, false) };
});
/** jamb panel of writing; each row carries its own opacity, so rows can wear away */
const Script: React.FC<{ side: -1 | 1; worn: number }> = ({ side, worn }) => {
  const N = DR.rows, H = DR.y1 - DR.y0, tx = scriptTex();
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(DR.pw, H, 6, N * 2), uv = g.attributes.uv as THREE.BufferAttribute; if (side > 0) for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) + 11 / N);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(uv.count * 4).fill(1), 4)); return g;
  }, [side, H, N]);
  const P = geo.attributes.position, C = geo.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) {
    const v = P.getY(i) / H + 0.5, x = P.getX(i) / DR.pw, edge = 0.06 * Math.sin(x * 7 + side * 2) + 0.04 * Math.sin(v * 60 + x * 5);
    C.setW(i, 1 - worn * 0.96 * (1 - ss(0.12, 0.62, v + edge)));
  }
  C.needsUpdate = true;
  return <mesh geometry={geo} position={[side * DR.px, (DR.y0 + DR.y1) / 2, DR.z + 0.002]} receiveShadow><meshStandardMaterial map={tx.mask} normalMap={tx.normal} normalScale={[1.6, 1.6]} color="#a89d86" vertexColors transparent depthWrite={false} roughness={0.75} metalness={0} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} /></mesh>;
};
const rosette = () => once('rosette', () => {
  const b = new Builder([0.6, 0.6]), petal = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.add(petal, [Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0.004], { scale: [0.026, 0.0125, 0.011], rot: [0, 0, a], uv: 0.1 }); }
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; b.add(petal, [Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0], { scale: [0.018, 0.012, 0.007], rot: [0, 0, a], uv: 0.1 }); }
  b.add(petal, [0, 0, 0.008], { scale: [0.017, 0.017, 0.012], uv: 0.1 }).add(new THREE.TorusGeometry(0.074, 0.005, 6, 32), [0, 0, 0], { uv: 0.3 });
  return b.geo();
});
const doorway = () => once('jv', () => {
  const black = new Builder([0.6, 0.6]), wall = new Builder(), wood = new Builder([1.2, 0.4]), brass = new Builder([0.25, 0.25]), r = rng(12);
  const j = (x0: number, x1: number, z: number, ch: number, k = 1) => { for (const s of [-1, 1]) black.box([(s * (x0 + x1)) / 2, (DR.h + (x0 - DR.half) + 0.0) / 2, (z - 0.9) / 2], [x1 - x0, DR.h + (x0 - DR.half), z + 0.9], { ch, col: [k, k, k], seed: Math.round(x0 * 100) + s, grain: 'y' }); black.box([0, DR.h + (x0 + x1) / 2 - DR.half, (z - 0.9) / 2 + 0.0005], [2 * x1, x1 - x0, z + 0.9], { ch, col: [k, k, k], seed: Math.round(x0 * 90) }); };
  // nested frames stepping forward from the opening: bevel, rosette band, cord, writing panel, cord, outer band
  j(DR.half, 1.0, -0.06, 0.012); j(1.0, 1.05, 0.0, 0.02); j(1.05, 1.17, -0.02, 0.008, 0.9);
  j(1.17, 1.2, 0.07, 0.012); j(1.2, 1.8, DR.z, 0.006); j(1.8, 1.835, 0.13, 0.015); j(1.835, 1.99, 0.06, 0.008, 0.9); j(1.99, 2.09, 0.16, 0.03);
  black.box([0, 0.06, 0.02], [4.3, 0.12, 0.74], { ch: 0.02, seed: 4 }); // threshold
  for (const s of [-1, 1]) black.box([s * 1.52, 0.24, 0.08], [1.14, 0.26, 0.24], { ch: 0.03, seed: 8 + s }).box([s * 1.52, 0.385, 0.07], [1.08, 0.05, 0.2], { ch: 0.02, seed: 18 + s });
  // khondalite wall round the doorway
  const rows = [0.44, 0.42, 0.45, 0.42, 0.44, 0.43, 0.45, 0.42, 0.44, 0.23, 0.44, 0.42, 0.44], top = 4.14;
  masonry(wall, { ax: 'x', u0: -5.2, u1: 5.2, w0: -0.9, w1: 0, rows, seed: 91, len: [0.7, 1.25], holes: [{ u0: -2.09, u1: 2.09, r0: 0, r1: 10 }], lo: 0.75, hi: 1.05 }); void top;
  for (const s of [-1, 1]) { wall.box([s * 2.62, 2.2, 0.08], [0.5, 4.4, 0.34], { ch: 0.03, col: [0.95, 0.92, 0.9], seed: 31 + s }); wall.box([s * 2.62, 0.3, 0.12], [0.66, 0.6, 0.46], { ch: 0.05, col: [0.9, 0.87, 0.85], seed: 33 + s }).box([s * 2.62, 4.28, 0.12], [0.68, 0.24, 0.46], { ch: 0.05, col: [0.95, 0.92, 0.9], seed: 35 + s }); }
  wall.box([0, 4.5, 0.12], [6, 0.24, 0.5], { ch: 0.05, col: [0.92, 0.88, 0.86], seed: 41 });
  slabs(wall, -5.2, 5.2, 0.38, 5, 0, 0.2, { rowW: [0.7, 0.9], len: [0.9, 1.5], seed: 44, ch: 0.012, lo: 0.8, hi: 1.05 });
  slabs(wall, -5.2, 5.2, -0.9, 0.38, -0.004, 0.2, { rowW: [1.28, 1.28], len: [1.2, 1.6], seed: 45, lo: 0.8, hi: 1.0 });
  // closed teak doors with brass bosses, deep in the opening
  const boss = new THREE.SphereGeometry(0.036, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const k = 0.62 + r() * 0.2; wood.box([s * (0.12 + i * 0.236), 1.55, -0.62], [0.232, 2.88, 0.08], { ch: 0.006, grain: 'y', seed: 50 + i + s * 5, col: [k, k * 0.96, k * 0.92] }); }
    for (const y of [0.32, 0.95, 1.58, 2.21, 2.84]) { wood.box([s * 0.474, y, -0.565], [0.93, 0.13, 0.05], { ch: 0.01, seed: 70, col: [0.62, 0.59, 0.56] }); for (let i = 0; i < 4; i++) brass.add(boss, [s * (0.12 + i * 0.236), y, -0.54], { rot: [Math.PI / 2, 0, 0], uv: 0.5 }); }
    brass.add(new THREE.TorusGeometry(0.075, 0.011, 10, 30), [s * 0.12, 1.3, -0.5], { rot: [0.12, 0, 0] });
  }
  return { black: black.geo(), wall: wall.geo(), wood: wood.geo(), brass: brass.geo() };
});
const ROSES: Copy[] = [];
for (const [c, s] of [[1.11, 0.68], [1.9125, 0.9]]) {
  const top = DR.h + c - DR.half, z = c < 1.5 ? -0.016 : 0.064, step = 0.165 * s, n = Math.round((top - 0.55) / step), m = Math.round((2 * c) / step);
  for (let i = 0; i <= n; i++) for (const sd of [-1, 1]) ROSES.push({ p: [sd * c, 0.55 + ((top - 0.55) * i) / n, z], s });
  for (let i = 1; i < m; i++) ROSES.push({ p: [-c + (2 * c * i) / m, top, z], s });
}
for (let i = -3; i <= 3; i++) ROSES.push({ p: [i * 0.5, 3.58, 0.105], s: 2.35 }); // lotus medallions on the lintel
export type JayaVijayaDoorProps = {
  /** seconds: lamp flicker */ t: number;
  /** 0..1: the lowest rows are rubbed smooth */ worn?: number;
  /** row to light up: 0..25 left jamb from the top, 26..51 right jamb, -1 none */ glowRow?: number;
  /** strength of that light 0..1 */ glow?: number;
  /** brightness of the built-in lamp and side light, 0 = bring your own */ light?: number;
};
export const JayaVijayaDoor: React.FC<JayaVijayaDoorProps> = ({ t, worn = 0, glowRow = -1, glow = 1, light = 1 }) => {
  const D = doorway(), N = DR.rows, on = glowRow >= 0 && glowRow < 2 * N && glow > 0, i = ((Math.round(glowRow) % N) + N) % N, gp = JV_DOOR.row(Math.max(0, Math.round(glowRow))), rh = JV_DOOR.rowHeight;
  const rowGeo = useMemo(() => { const g = new THREE.PlaneGeometry(DR.pw, rh), uv = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < 4; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / N + (glowRow >= N ? 11 / N : 0)); return g; }, [i, glowRow >= N, N, rh]);
  return (
    <group>
      <mesh geometry={D.black} material={vmat('chlorite', '#fefefe')} castShadow receiveShadow />
      <mesh geometry={D.wall} material={khon()} castShadow receiveShadow />
      <mesh geometry={D.wood} material={vmat('teak', '#fefefe')} castShadow receiveShadow />
      <mesh geometry={D.brass} material={mat('brass')} castShadow receiveShadow />
      <Copies geometry={rosette()} material="chlorite" items={ROSES} receiveShadow />
      <Script side={-1} worn={worn} /><Script side={1} worn={worn} />
      {on && <>
        <mesh geometry={rowGeo} position={[gp[0], gp[1], DR.z + 0.004]} renderOrder={5}><meshBasicMaterial map={scriptTex().mask} color="#ffc860" transparent opacity={glow} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} /></mesh>
        <mesh position={[gp[0], gp[1], DR.z + 0.003]} renderOrder={4}><planeGeometry args={[DR.pw, rh]} /><meshBasicMaterial color="#ff9a30" transparent opacity={0.13 * glow} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} /></mesh>
      </>}
      {light > 0 && <>
        <LampLight pos={[-3.1, 2.5, 2.3]} t={t} color={FLAME} intensity={2.4 * light} castShadow flame={false} distance={14} />
        <pointLight position={[2.9, 3.4, 2.6]} color="#cfd9ea" intensity={5 * light} distance={12} decay={2} />
      </>}
    </group>
  );
};
export const JV_DOOR_STAGE: Partial<Stage3DProps> = { exposure: 1.15, envIntensity: 0.6, bg: '#060403', fog: ['#060403', 7, 16] };

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// D. WALL SECTION: a slice through a stone wall, the floor and the ground, for explaining radar
// The cut face is the plane z = 0 and looks toward +Z. Floor surface y = 0. An illustration of the method, not a finding.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const WS = { x0: -4.2, x1: 4.2, d: 2.6, wall: [-3.1, -1.7] as [number, number], h: 3.05, slab: 0.2, bed: 0.8, bottom: -2.7, chamber: [-2.72, -2.08, 0.99, 1.98] as [number, number, number, number] };
/** Named places on the WallSection (metres; z = 0 is the cut face). */
export const WALL_SECTION = {
  /** the floor surface, where the radar cart rolls: from, to */ surface: [[-1.5, 0, -0.6], [4.0, 0, -0.6]] as [V3, V3],
  floorY: 0, slabBottomY: -WS.slab, stoneBottomY: -WS.bed, groundBottomY: WS.bottom,
  /** the wall: x of its left and right face, height */ wallX: WS.wall, wallH: WS.h,
  /** the empty pocket under the floor: centre and [width, height] */ voidCentre: [1.3, -1.14, 0] as V3, voidSize: [1.7, 0.66] as [number, number], voidTop: [1.3, -WS.bed, 0] as V3,
  /** the small chamber inside the wall */ chamberCentre: [-2.4, 1.485, 0] as V3, chamberSize: [0.64, 0.99] as [number, number],
};
export const WALL_SECTION_STAGE: Partial<Stage3DProps> = { exposure: 1.0, envIntensity: 0.8, bg: '#120c08', vignette: 0.4 };
const sectionGeo = (hidden: 'none' | 'void' | 'chamber') => once(`sec|${hidden}`, () => {
  const stone = new Builder(), rows = [0.33, 0.33, 0.33, 0.33, 0.33, 0.33, 0.36, 0.36, 0.35], [cx0, cx1, cy0, cy1] = WS.chamber;
  masonry(stone, { ax: 'x', u0: WS.wall[0], u1: WS.wall[1], w0: -WS.d, w1: 0, rows, seed: 7, len: [0.4, 0.75], holes: hidden === 'chamber' ? [{ u0: cx0, u1: cx1, r0: 3, r1: 6 }] : [], lo: 0.85, hi: 1.15 });
  if (hidden === 'chamber') stone.box([(cx0 + cx1) / 2, (cy0 + cy1) / 2, -1.7], [cx1 - cx0, cy1 - cy0, 1.6], { col: [0.5, 0.47, 0.44], seed: 3 });
  // floor slabs on a bed of stone; both run under the wall
  slabs(stone, WS.x0, WS.x1, -WS.d, 0, 0, WS.slab, { rowW: [0.86, 0.87], len: [0.8, 1.15], seed: 8, ch: 0.01, lo: 0.95, hi: 1.2 });
  masonry(stone, { ax: 'x', u0: WS.x0, u1: WS.x1, w0: -WS.d, w1: -0.004, y0: -WS.bed, rows: [0.3, 0.292], seed: 9, len: [0.45, 0.95], lo: 0.62, hi: 0.86 });
  // packed earth: an extruded outline, notched when there is a pocket under the stone
  const s = new THREE.Shape(), top = -WS.bed - 0.002; s.moveTo(WS.x0, WS.bottom); s.lineTo(WS.x1, WS.bottom); s.lineTo(WS.x1, top);
  const V = WALL_SECTION, hw = V.voidSize[0] / 2, vx = V.voidCentre[0], outline: [number, number][] = [[hw, 0], [hw * 0.98, -0.2], [hw * 0.86, -0.42], [hw * 0.58, -0.58], [hw * 0.15, -0.65], [-hw * 0.3, -0.63], [-hw * 0.66, -0.55], [-hw * 0.88, -0.38], [-hw * 0.98, -0.18], [-hw, 0]];
  const notch = (q: THREE.Shape) => { q.lineTo(vx + hw, top); q.splineThru(outline.slice(1, -1).map(([a, b]) => new THREE.Vector2(vx + a, top + b)).concat([new THREE.Vector2(vx - hw, top)])); };
  if (hidden === 'void') notch(s); s.lineTo(WS.x0, top); s.closePath();
  const earth = new Builder([WS.x1 - WS.x0, WS.x1 - WS.x0], (_x, _y, z) => { const k = 1 - 0.45 * ss(-0.05, -1.1, z); return [k, k, k]; });
  const front = new THREE.ExtrudeGeometry(s, { depth: hidden === 'void' ? 1.2 : WS.d, bevelEnabled: false, curveSegments: 8, steps: 4 });
  const uv = front.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - WS.x0) / 8.4, (uv.getY(i) - WS.bottom) / 2.1);
  earth.add(front, [0, 0, hidden === 'void' ? -1.2 : -WS.d]);
  if (hidden === 'void') earth.box([0, (WS.bottom + top) / 2, -(1.2 + WS.d) / 2], [WS.x1 - WS.x0, top - WS.bottom, WS.d - 1.2], { seed: 0 });
  return { stone: stone.geo(), earth: earth.geo() };
});
/** packed earth: browns in uneven layers, grit and small stones */
const earthMat = () => once('earthMat', () => {
  const W = 2048, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, r = rng(64);
  const bands = ['#5a4030', '#4e3728', '#5f4533', '#493324', '#573d2c', '#3f2c20', '#4b3526', '#392820'];
  g.fillStyle = '#4b3526'; g.fillRect(0, 0, W, H);
  bands.forEach((b, i) => { g.fillStyle = b; g.globalAlpha = 0.85; g.beginPath(); const y0 = (i * H) / bands.length; g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, y0 + 13 * Math.sin(x * 0.006 + i * 1.7) + 6 * Math.sin(x * 0.021 + i * 3.1) + (r() - 0.5) * 5); g.lineTo(W, H); g.fill(); });
  for (let i = 0; i < 500; i++) { g.globalAlpha = 0.05 + r() * 0.07; g.fillStyle = r() < 0.5 ? '#1c120b' : '#94765a'; g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 90, 6 + r() * 22, 0, 0, 7); g.fill(); }
  const tones = ['#2a1c12', '#7d6249', '#a08468', '#352417', '#6a4f3a'];
  for (let i = 0; i < 26000; i++) { g.globalAlpha = 0.25 + r() * 0.5; g.fillStyle = tones[Math.floor(r() * 5)]; const q = 0.6 + Math.pow(r(), 4) * 4; g.beginPath(); g.ellipse(r() * W, r() * H, q * 1.3, q, r() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 3, roughness: 1, metalness: 0, vertexColors: true, color: '#dfe6e2' });
});
const PEBBLES = (hidden: string): Copy[] => once(`peb|${hidden}`, () => {
  const r = rng(31), out: Copy[] = [], V = WALL_SECTION;
  while (out.length < 170) { const x = mix(WS.x0 + 0.06, WS.x1 - 0.06, r()), y = mix(WS.bottom + 0.06, -WS.bed - 0.09, r()), s = 0.014 + Math.pow(r(), 3) * 0.075; if (hidden === 'void' && Math.abs(x - V.voidCentre[0]) < V.voidSize[0] / 2 + 0.12 && y > V.voidCentre[1] - 0.52) continue; out.push({ p: [x, y, -s * 0.2], r: [0, 0, r() * 3], s: [s * 1.2, s, s * 0.6] }); }
  return out;
});
export type WallSectionProps = {
  /** seconds (kept for symmetry with the other sets) */ t: number;
  /** 'none', 'void' = an empty pocket under the floor, 'chamber' = a small chamber inside the wall */ hidden?: 'none' | 'void' | 'chamber';
  /** 0..1: soft light inside the pocket or chamber, to point at it */ pocketGlow?: number;
  /** built-in lighting 0..1 */ light?: number;
};
export const WallSection: React.FC<WallSectionProps> = ({ t, hidden = 'none', pocketGlow = 0, light = 1 }) => {
  const G = sectionGeo(hidden), c = hidden === 'chamber' ? WALL_SECTION.chamberCentre : WALL_SECTION.voidCentre; void t;
  return (
    <group>
      <mesh geometry={G.stone} material={khon()} castShadow receiveShadow />
      <mesh geometry={G.earth} material={earthMat()} castShadow receiveShadow />
      <Copies geometry={rockGeo()} material={mat('stoneBlock', { tint: '#a9a39a' })} items={PEBBLES(hidden)} receiveShadow />
      <Floor size={[60, 60]} mat={flat('#20160f')} position={[0, WS.bottom - 0.01, 0]} receiveShadow />
      {hidden !== 'none' && <pointLight position={[c[0], c[1] + 0.05, -0.35]} color="#ffb765" intensity={1.6 * pocketGlow} distance={2.2} decay={2} />}
      {light > 0 && <DayLight azimuth={38} elevation={46} intensity={0.95 * light} sky={0.8 * light} color="#ffe8cc" castShadow target={[0, 0, -1]} area={6.2} />}
    </group>
  );
};

// ── gallery ──────────────────────────────────────────────────────────────────────────────────────────────────────────
/** plain stand-ins that show the container slots (the real ones are in props.tsx) */
const Slots: React.FC<{ list: Slot[]; k?: number }> = ({ list, k = 0.92 }) => <>{list.map((s, i) => { const h = s.max[1] * 0.9, w = s.max[0] * k, d = s.max[2] * k; return (
  <group key={i} position={s.pos} rotation={[0, s.rot * DEG, 0]}><mesh position={[0, h / 2 + 0.006, 0]} geometry={once(`slot|${w}|${h}|${d}`, () => new Builder([1.2, 0.4]).box([0, 0, 0], [w, h, d], { ch: 0.012, grain: 'y', seed: 5, col: [0.8, 0.77, 0.74] }).geo())} material={vmat('teak', '#fefefe')} castShadow receiveShadow /><ContactShadow pos={[0, 0.007, 0]} size={[w * 1.35, d * 1.5]} box opacity={0.5} /></group>); })}</>;
const C = TREASURY.cams;

export const GALLERY_SETS: Record<string, React.FC<{ t: number }>> = {
  'temple-orbit': ({ t }) => <Stage3D shadows {...TEMPLE_STAGE} cam={camPath([{ t: 0, pos: [-15, 6.5, 19], look: [0.6, 4.6, 0], fov: 38 }, { t: 8, pos: [6, 9, 24.5], look: [1.6, 5.6, 0], fov: 40 }], t)}><TempleComplex t={t} /></Stage3D>,
  'temple-ratna': ({ t }) => <Stage3D shadows {...TEMPLE_STAGE} cam={camPath([{ t: 0, pos: [-7, 7.5, 19], look: [1.8, 3, 0], fov: 38 }, { t: 7, pos: [-1.6, 3.6, 9.2], look: [2.35, 1.35, 3.0], fov: 34 }], t)}><TempleComplex t={t} highlight="ratna" highlightAmt={ss(2, 5, t)} /></Stage3D>,
  'temple-cut': ({ t }) => <Stage3D shadows {...TEMPLE_STAGE} cam={camPath([{ t: 0, pos: [-1.6, 3.6, 9.2], look: [2.35, 1.35, 3.0], fov: 34 }, { t: 7, pos: [4.4, 6.0, 6.9], look: [2.3, 0.75, 3.35], fov: 32 }], t)}><TempleComplex t={t} highlight="ratna" highlightAmt={0.7} cut={ss(1, 6, t)} /></Stage3D>,
  'temple-flag': ({ t }) => <Stage3D shadows {...TEMPLE_STAGE} cam={camPath([{ t: 0, pos: [2, 9, 9], look: [7.2, 11, 0], fov: 36 }, { t: 8, pos: [4, 11, 7.6], look: [7.4, 11.9, 0], fov: 34 }], t)}><TempleComplex t={t} /></Stage3D>,
  'treasury-walk': ({ t }) => <Stage3D shadows {...TREASURY_STAGE} cam={handheld(camPath([{ t: 0, ...C.corridor }, { t: 3, pos: [-0.05, 1.5, 7.6], look: [0, 1.2, 4] }, { t: 8, pos: [0.05, 1.45, 3.4], look: [0.05, 1.1, -1] }], t), t, 0.7)}><Treasury t={t} outerDoor={ss(1.2, 4, t)} lamp={0.25} outerLamp={1} shadowFrom="outer" /></Stage3D>,
  'treasury-gate': ({ t }) => <Stage3D shadows {...TREASURY_STAGE} cam={handheld(camPath([{ t: 0, ...C.outerToGate }, { t: 8, ...C.throughGate }], t), t, 0.6)}><Treasury t={t} gate={ss(2.5, 6, t)} lamp={ss(0.5, 3, t)} outerLamp={0.35} corridor={false}  /><Slots list={TREASURY.containers} /></Stage3D>,
  'treasury-inner': ({ t }) => <Stage3D shadows {...TREASURY_STAGE} cam={handheld(camPath([{ t: 0, ...C.innerWide }, { t: 4, pos: [1.7, 1.6, -1.7], look: [-0.9, 0.95, -4], fov: 60 }, { t: 8, ...C.innerBack }], t), t, 0.6)}><Treasury t={t} stones={ss(0, 2.5, t)} outerLamp={0.4} corridor={false} /><Slots list={TREASURY.containers} /></Stage3D>,
  'treasury-repair': ({ t }) => <Stage3D shadows {...TREASURY_STAGE} cam={camPath([{ t: 0, pos: [1.9, 1.7, -0.7], look: [-0.7, 1.75, -4], fov: 74 }, { t: 8, pos: [0.9, 1.5, -0.65], look: [-0.4, 1.85, -4], fov: 74 }], t)} envIntensity={0.7}><Treasury t={t} repair={clamp01((t - 0.8) / 5.8)} stones={1} corridor={false} /></Stage3D>,
  'treasury-top': ({ t }) => <Stage3D shadows {...TREASURY_CUT_STAGE} cam={camPath([{ t: 0, ...C.top }, { t: 8, pos: [8.6, 9.6, 3.4], look: [0.2, 0.5, 0], fov: 38 }], t)}><Treasury t={t} cutaway="top" gate={ss(3, 6, t)} outerDoor={ss(1, 4, t)} /><Slots list={TREASURY.containers} /></Stage3D>,
  'treasury-side': ({ t }) => <Stage3D shadows {...TREASURY_CUT_STAGE} cam={camPath([{ t: 0, ...C.side }, { t: 8, pos: [13, 2.6, -1.6], look: [0, 1.8, -0.3], fov: 33 }], t)}><Treasury t={t} cutaway="side" repair={ss(1.5, 7, t)} /></Stage3D>,
  door: ({ t }) => <Stage3D shadows {...JV_DOOR_STAGE} cam={camPath([{ t: 0, pos: [0.9, 1.6, 6.2], look: [0, 2.0, 0], fov: 42 }, { t: 4, pos: [-0.4, 1.7, 3.2], look: [-1.1, 1.8, 0], fov: 38 }, { t: 8, pos: [-1.0, 1.25, 1.75], look: [-1.5, 1.25, 0.1], fov: 38 }], t)}><JayaVijayaDoor t={t} worn={ss(5, 7.5, t)} glowRow={t > 2.5 && t < 6 ? Math.floor(6 + (t - 2.5) * 2) : -1} /></Stage3D>,
  'wall-section': ({ t }) => <Stage3D shadows {...WALL_SECTION_STAGE} cam={camPath([{ t: 0, pos: [-2.2, 1.9, 10.2], look: [0, 0.2, 0], fov: 38 }, { t: 8, pos: [1.6, 1.0, 9.2], look: [0.1, 0.1, 0], fov: 38 }], t)}><WallSection t={t} hidden="void" pocketGlow={ss(3, 5, t)} /></Stage3D>,
  'wall-chamber': ({ t }) => <AbsoluteFill><Stage3D shadows {...WALL_SECTION_STAGE} cam={camPath([{ t: 0, pos: [0.6, 1.7, 6.6], look: [-1.9, 1.0, 0], fov: 38 }, { t: 8, pos: [-0.9, 1.6, 5.2], look: [-2.2, 1.2, 0], fov: 38 }], t)}><WallSection t={t} hidden="chamber" pocketGlow={ss(3, 5, t)} /></Stage3D></AbsoluteFill>,
};
