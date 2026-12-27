import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree, type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Puri film: the 3D base. Stage3D (canvas + camera + tone mapping), camera helpers, procedural materials, lights,
// atmosphere and small geometry helpers. Everything is a pure function of its props (pass t in seconds).
// Units: metres, seconds, degrees for angles in props. +Y is up; a camera at +Z looks toward -Z.
// API reference for users of this file: KIT.md, section "3D base".
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

export type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov?: number; roll?: number; near?: number; far?: number };

// ── small maths ──────────────────────────────────────────────────────────────────────────────────────────────────────
/** Clamp to 0..1. */
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** Straight blend: a at t = 0, b at t = 1. */
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Smooth step: 0 before x = from, 1 after x = to, eased between. ss(1, 3, t) */
export const ss = (from: number, to: number, x: number) => { const t = clamp01((x - from) / (to - from)); return t * t * (3 - 2 * t); };
const DEG = Math.PI / 180;

/** Seeded random generator (mulberry32): rng(7)() gives the same 0..1 sequence every time. */
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// ── camera helpers (pure functions of time) ──────────────────────────────────────────────────────────────────────────
export type CamKey = { t: number; pos: V3; look: V3; fov?: number; roll?: number };

// Monotone cubic through the keys: velocity is continuous at every key (no jerk), it never overshoots a key,
// and it starts and ends at rest.
function hermite(ts: number[], vs: number[], i: number, t: number): number {
  const n = ts.length;
  const slope = (k: number) => (vs[k + 1] - vs[k]) / (ts[k + 1] - ts[k]);
  const tangent = (k: number) => {
    if (k <= 0 || k >= n - 1) return 0;
    const d0 = slope(k - 1), d1 = slope(k);
    if (d0 * d1 <= 0) return 0;
    const h0 = ts[k] - ts[k - 1], h1 = ts[k + 1] - ts[k];
    return (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
  };
  const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h * tangent(i) + (-2 * u3 + 3 * u2) * vs[i + 1] + (u3 - u2) * h * tangent(i + 1);
}

/** Camera that eases through keyframes. Before the first key and after the last it holds still. */
export function camPath(keys: CamKey[], t: number): Cam {
  if (keys.length === 1) return { pos: keys[0].pos, look: keys[0].look, fov: keys[0].fov, roll: keys[0].roll };
  const ts = keys.map((k) => k.t);
  const tt = Math.min(Math.max(t, ts[0]), ts[ts.length - 1]);
  let i = 0;
  while (i < ts.length - 2 && tt > ts[i + 1]) i++;
  let fov = 40, roll = 0;
  const fovs = keys.map((k) => (fov = k.fov ?? fov));
  const rolls = keys.map((k) => (roll = k.roll ?? roll));
  const ch = (get: (k: CamKey) => number) => hermite(ts, keys.map(get), i, tt);
  return {
    pos: [ch((k) => k.pos[0]), ch((k) => k.pos[1]), ch((k) => k.pos[2])],
    look: [ch((k) => k.look[0]), ch((k) => k.look[1]), ch((k) => k.look[2])],
    fov: hermite(ts, fovs, i, tt),
    roll: hermite(ts, rolls, i, tt),
  };
}

/** Camera on a circle around centre. angleDeg 0 = camera on the +Z side; positive angles move it toward +X. */
export function orbit(centre: V3, radius: number, height: number, angleDeg: number, fov?: number): Cam {
  const a = angleDeg * DEG;
  return { pos: [centre[0] + Math.sin(a) * radius, centre[1] + height, centre[2] + Math.cos(a) * radius], look: centre, fov };
}

/** Gentle handheld offset in metres. amount 1 = about 1.5 cm of slow wander; seed gives independent tracks. */
export function drift(t: number, amount = 1, seed = 0): V3 {
  const r = rng(seed * 977 + 13);
  const axis = () => {
    let v = 0;
    for (let k = 0; k < 3; k++) v += Math.sin(t * (0.55 + r() * 1.9) * (k + 1) * 0.6 + r() * 40) / (k + 1.5);
    return v * 0.012 * amount;
  };
  return [axis(), axis() * 0.7, axis() * 0.5];
}

/** Adds drift to a camera (position wanders, the aim wanders a little less). */
export function handheld(cam: Cam, t: number, amount = 1, seed = 0): Cam {
  const a = drift(t, amount, seed), b = drift(t, amount * 0.6, seed + 5);
  return { ...cam, pos: [cam.pos[0] + a[0], cam.pos[1] + a[1], cam.pos[2] + a[2]], look: [cam.look[0] + b[0], cam.look[1] + b[1], cam.look[2] + b[2]] };
}

// ── procedural noise fields (tileable, cached) ───────────────────────────────────────────────────────────────────────
const fieldCache = new Map<string, Float32Array>();

// Tileable value noise with cx x cy cells in its first octave, scaled so that nearly all values fall in 0..1 around 0.5.
function fbm(seed: number, cx: number, cy: number, octaves: number, N: number): Float32Array {
  const key = `${seed}/${cx}/${cy}/${octaves}/${N}`;
  const hit = fieldCache.get(key);
  if (hit) return hit;
  const out = new Float32Array(N * N), r = rng(seed * 131 + cx * 17 + cy * 7);
  const xi0 = new Int32Array(N), xi1 = new Int32Array(N), wx = new Float32Array(N);
  let amp = 1;
  for (let o = 0, LX = Math.min(cx, N), LY = Math.min(cy, N); o < octaves; o++) {
    const lat = new Float32Array(LX * LY);
    for (let i = 0; i < lat.length; i++) lat[i] = r();
    const sx = LX / N, sy = LY / N;
    for (let x = 0; x < N; x++) {
      const fx = x * sx, i0 = Math.floor(fx), f = fx - i0;
      xi0[x] = i0 % LX; xi1[x] = (i0 + 1) % LX; wx[x] = f * f * f * (f * (f * 6 - 15) + 10);
    }
    for (let y = 0; y < N; y++) {
      const fy = y * sy, j0 = Math.floor(fy), f = fy - j0, wy = f * f * f * (f * (f * 6 - 15) + 10);
      const r0 = (j0 % LY) * LX, r1 = ((j0 + 1) % LY) * LX, row = y * N;
      for (let x = 0; x < N; x++) {
        const w = wx[x], a = lat[r0 + xi0[x]], b = lat[r0 + xi1[x]], c = lat[r1 + xi0[x]], d = lat[r1 + xi1[x]];
        const top = a + (b - a) * w, bot = c + (d - c) * w;
        out[row + x] += amp * (top + (bot - top) * wy);
      }
    }
    amp *= 0.5;
    if (LX * 2 > N && LY * 2 > N) break;
    LX = Math.min(N, LX * 2); LY = Math.min(N, LY * 2);
  }
  let sum = 0, sq = 0;
  for (let i = 0; i < out.length; i++) { sum += out[i]; sq += out[i] * out[i]; }
  const mean = sum / out.length, k = 0.17 / Math.sqrt(sq / out.length - mean * mean);
  for (let i = 0; i < out.length; i++) out[i] = clamp01(0.5 + (out[i] - mean) * k);
  fieldCache.set(key, out);
  return out;
}

// Sampler: s(x, y, kx, ky, ox, oy) = noise with 4kx x 4ky cells per tile (its own field, so nothing repeats inside a tile).
type Samp = (x: number, y: number, kx: number, ky: number, ox?: number, oy?: number) => number;
const samp = (seed: number, N: number, octaves: number): Samp => {
  const M = N - 1, bank: Float32Array[] = [];
  return (x, y, kx, ky, ox = 0, oy = 0) => {
    const F = bank[kx * 512 + ky] ?? (bank[kx * 512 + ky] = fbm(seed, 4 * kx, 4 * ky, octaves, N));
    return F[((y + oy) & M) * N + ((x + ox) & M)];
  };
};
// a, b: rough noise; s: smooth noise (two octaves) whose level lines make unbroken veins and cracks
const fields = (N: number) => ({ a: samp(11, N, 6), b: samp(29, N, 6), s: samp(47, N, 2) });

// Cellular noise: d = distance to the nearest feature point (0..1 in cell units), id = random value of that cell.
function worley(seed: number, cells: number, N: number) {
  const r = rng(seed), px = new Float32Array(cells * cells), py = new Float32Array(cells * cells), pid = new Float32Array(cells * cells);
  for (let i = 0; i < cells * cells; i++) { px[i] = r(); py[i] = r(); pid[i] = r(); }
  const d = new Float32Array(N * N), id = new Float32Array(N * N), s = cells / N;
  for (let y = 0; y < N; y++) {
    const fy = y * s, cy = Math.floor(fy);
    for (let x = 0; x < N; x++) {
      const fx = x * s, cx = Math.floor(fx);
      let best = 9, bid = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const c = ((cy + j + cells) % cells) * cells + ((cx + i + cells) % cells);
        const ddx = cx + i + px[c] - fx, ddy = cy + j + py[c] - fy, q = ddx * ddx + ddy * ddy;
        if (q < best) { best = q; bid = pid[c]; }
      }
      d[y * N + x] = Math.min(1, Math.sqrt(best)); id[y * N + x] = bid;
    }
  }
  return { d, id };
}

// Random fine scratches, 0..1, tileable.
function scratches(seed: number, N: number, count: number, maxLen: number, alongU = 0): Float32Array {
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d')!, r = rng(seed);
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = r() * N, y = r() * N, len = (0.15 + r() * 0.85) * maxLen;
    const ang = alongU > r() ? (r() - 0.5) * 0.12 : r() * Math.PI * 2;
    const bend = (r() - 0.5) * len * 0.25, dx = Math.cos(ang) * len, dy = Math.sin(ang) * len;
    g.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.75})`; g.lineWidth = 0.6 + r() * 0.9;
    for (const ox of [0, -N]) for (const oy of [0, -N]) {
      g.beginPath(); g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(x + ox + dx / 2 - (dy / len) * bend, y + oy + dy / 2 + (dx / len) * bend, x + ox + dx, y + oy + dy);
      g.stroke();
    }
  }
  const data = g.getImageData(0, 0, N, N).data, out = new Float32Array(N * N);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4] / 255;
  return out;
}

// ── texture layers and baking ────────────────────────────────────────────────────────────────────────────────────────
type PX = { r: number; g: number; b: number; h: number; ro: number; me: number; ao: number };
type Layers = { N: number; col: Uint8ClampedArray; h: Float32Array; ro: Float32Array; me: Float32Array; ao: Float32Array };
type TexSet = { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture; orm: THREE.CanvasTexture };

const newLayers = (N: number): Layers => ({ N, col: new Uint8ClampedArray(N * N * 4), h: new Float32Array(N * N), ro: new Float32Array(N * N), me: new Float32Array(N * N), ao: new Float32Array(N * N) });

// Runs f for every pixel. f writes colour 0..255 (sRGB), height h in millimetres, roughness, metalness, occlusion.
function paint(N: number, f: (x: number, y: number, o: PX, i: number) => void): Layers {
  const L = newLayers(N), o: PX = { r: 0, g: 0, b: 0, h: 0, ro: 0.8, me: 0, ao: 1 };
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    o.h = 0; o.ro = 0.8; o.me = 0; o.ao = 1;
    f(x, y, o, i);
    const j = i * 4;
    L.col[j] = o.r; L.col[j + 1] = o.g; L.col[j + 2] = o.b; L.col[j + 3] = 255;
    L.h[i] = o.h; L.ro[i] = o.ro; L.me[i] = o.me; L.ao[i] = o.ao;
  }
  return L;
}

const canvasTex = (N: number, data: Uint8ClampedArray, srgb: boolean) => {
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d')!, img = g.createImageData(N, N);
  img.data.set(data); g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = srgb ? 4 : 1;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// tile = size in metres that the texture covers; relief exaggerates the normal map.
function bake(L: Layers, tile: [number, number], relief: number): TexSet {
  const N = L.N, M = N - 1, h = L.h;
  const kx = (relief * N) / (2 * tile[0] * 1000), ky = (relief * N) / (2 * tile[1] * 1000);
  const nrm = new Uint8ClampedArray(N * N * 4), orm = new Uint8ClampedArray(N * N * 4);
  for (let y = 0, i = 0; y < N; y++) {
    const yu = ((y - 1) & M) * N, yd = ((y + 1) & M) * N, row = y * N;
    for (let x = 0; x < N; x++, i++) {
      const dx = (h[row + ((x + 1) & M)] - h[row + ((x - 1) & M)]) * kx;
      const dy = (h[yd + x] - h[yu + x]) * ky;
      const inv = 127.5 / Math.sqrt(dx * dx + dy * dy + 1), j = i * 4;
      nrm[j] = 127.5 - dx * inv; nrm[j + 1] = 127.5 + dy * inv; nrm[j + 2] = 127.5 + inv; nrm[j + 3] = 255;
      orm[j] = L.ao[i] * 255; orm[j + 1] = L.ro[i] * 255; orm[j + 2] = L.me[i] * 255; orm[j + 3] = 255;
    }
  }
  return { map: canvasTex(N, L.col, true), normalMap: canvasTex(N, nrm, false), orm: canvasTex(N, orm, false) };
}

// ── material recipes ─────────────────────────────────────────────────────────────────────────────────────────────────
// Weathered khondalite: blocks laid in rows (rows = fractions of the tile height), or one unbroken face when rows is null.
type StoneOpt = {
  N: number; seed: number; rows: number[] | null; len: [number, number]; joint: number; shoulder: number; depth: number;
  tints: V3[]; dust: number; polish: number; stain: number;
};
function genStone(o: StoneOpt): Layers {
  const N = o.N, M = N - 1, L = newLayers(N), { a, b } = fields(N), r = rng(o.seed);
  const rows = o.rows ?? [1];
  const whole = o.rows === null;
  let acc = 0;
  for (let ri = 0; ri < rows.length; ri++) {
    const y0 = Math.round(acc * N); acc += rows[ri];
    const y1 = ri === rows.length - 1 ? N : Math.round(acc * N);
    const widths: number[] = [];
    let sum = 0;
    while (sum < 1) { const w = whole ? 1 : o.len[0] + r() * (o.len[1] - o.len[0]); widths.push(w); sum += w; }
    // the first block starts at a random x; the blocks then fill the row exactly once around the tile
    const start = whole ? 0 : Math.round(r() * N);
    let cum = 0, x0 = start;
    for (let wi = 0; wi < widths.length; wi++) {
      cum += widths[wi];
      const x1 = wi === widths.length - 1 ? start + N : start + Math.round((cum / sum) * N);
      stoneBlock(L, o, a, b, r, x0, x1, y0, y1, whole, M);
      x0 = x1;
    }
  }
  return L;
}
function stoneBlock(L: Layers, o: StoneOpt, a: Samp, b: Samp, r: () => number, x0: number, x1: number, y0: number, y1: number, whole: boolean, M: number) {
  const N = L.N, tint = o.tints[Math.floor(r() * o.tints.length)], tint2 = o.tints[Math.floor(r() * o.tints.length)];
  const lum = 0.9 + r() * 0.2, hOff = whole ? 0 : (r() - 0.5) * 3, ox = whole ? 0 : Math.floor(r() * N), oy = whole ? 0 : Math.floor(r() * N);
  const rc = o.shoulder * 0.8, jw = o.joint, sh = o.shoulder, wear = 0.6 + r() * 0.8, fo = Math.floor(r() * N);
  for (let y = y0; y < y1; y++) for (let xx = x0; xx < x1; xx++) {
    const x = xx & M, i = y * N + x;
    let p = 1, jm = 0, near = 0;
    if (!whole) {
      const dx = Math.min(xx - x0, x1 - 1 - xx) + 0.5, dy = Math.min(y - y0, y1 - 1 - y) + 0.5;
      let d = dx < rc && dy < rc ? rc - Math.hypot(rc - dx, rc - dy) : Math.min(dx, dy);
      d += (a(x, y, 5, 5) - 0.5) * sh * 1.5;
      d -= Math.max(0, b(x, y, 6, 6, 77, 31) - 0.62) * sh * 9 * wear;
      const e = ss(jw, jw + sh, d);
      p = 1 - (1 - e) * (1 - e);
      jm = 1 - ss(jw - 0.8, jw + 0.8, d);
      near = 1 - ss(jw, jw + sh * 5, d);
    }
    const n1 = a(x, y, 1, 1, ox, oy), n2 = a(x, y, 4, 4, oy, ox), g = b(x, y, 16, 16, ox, 0), fol = a(x, y, 1, 28, ox, fo);
    const pitv = b(x, y, 14, 14, oy, 40), pit = ss(0.72, 0.92, pitv) * ss(0.4, 0.7, a(x, y, 2, 2, oy, ox));
    const speck = a(x, y, 60, 60, ox, 9);
    const st = ss(0.5, 0.78, a(x, y, 1, 1, 300, 650)) * o.stain;
    const sk = ss(0.56, 0.82, b(x, y, 11, 1, 5, 200)) * ss(0.25, 0.6, a(x, y, 2, 1, 90, 400)) * (o.dust > 0 ? 0 : o.stain); // rain streaks: walls only
    const tm = ss(0.35, 0.7, n2);
    let k = lum * (0.8 + 0.36 * (0.6 * n1 + 0.4 * n2)) * (0.95 + 0.1 * fol) * (0.9 + 0.2 * g) * (0.88 + 0.24 * speck);
    k *= (1 - 0.42 * st) * (1 - 0.3 * sk) * (1 - 0.4 * pit) * (1 - 0.2 * near);
    let cr = mix(tint[0], tint2[0], tm) * k, cg = mix(tint[1], tint2[1], tm) * k, cb = mix(tint[2], tint2[2], tm) * k;
    const grey = (cr + cg + cb) / 3, ds = 0.5 * st + 0.2 * near;
    cr = mix(cr, grey * 0.96, ds); cg = mix(cg, grey, ds); cb = mix(cb, grey * 1.04, ds);
    const jd = o.dust;
    const jr = mix(0.42 * cr, 150 * (0.7 + 0.3 * g), jd), jg = mix(0.4 * cg, 134 * (0.7 + 0.3 * g), jd), jb = mix(0.38 * cb, 114 * (0.7 + 0.3 * g), jd);
    const j = i * 4;
    L.col[j] = mix(cr, jr, jm); L.col[j + 1] = mix(cg, jg, jm); L.col[j + 2] = mix(cb, jb, jm); L.col[j + 3] = 255;
    L.h[i] = (p - 1) * o.depth + hOff + (n1 - 0.5) * 5 + (n2 - 0.5) * 2.2 + (g - 0.5) * 2 + (speck - 0.5) * 1 + (fol - 0.5) * 1 - pit * 2.6;
    const pol = o.polish * ss(0.35, 0.75, 0.5 * n1 + 0.5 * a(x, y, 2, 2, 700, 100)) * p;
    L.ro[i] = clamp01(0.86 + 0.12 * g - 0.3 * pol + 0.1 * jm);
    L.me[i] = 0;
    L.ao[i] = clamp01(1 - 0.65 * (1 - p) - 0.4 * pit);
  }
}

const KHONDALITE: V3[] = [[158, 121, 97], [146, 114, 96], [170, 130, 98], [132, 106, 92], [162, 118, 102], [150, 124, 104]];
const WALL_ROWS = [0.28, 0.34, 0.26, 0.32, 0.3, 0.36, 0.24, 0.3].map((v) => v / 2.4);
const FLOOR_ROWS = [0.55, 0.65, 0.6, 0.5, 0.7].map((v) => v / 3);

const metalScratch = new Map<string, Float32Array>();
const scr = (seed: number, count: number, len: number, alongU = 0) => {
  const key = `${seed}/${count}/${len}/${alongU}`;
  let v = metalScratch.get(key);
  if (!v) { v = scratches(seed, 512, count, len, alongU); metalScratch.set(key, v); }
  return v;
};

function velvet(base: V3): Layers {
  const { a, b } = fields(512);
  return paint(512, (x, y, o) => {
    const nap = a(x, y, 1, 1, 40, 90) * 0.55 + a(x, y, 2, 3, 70, 10) * 0.45, fib = b(x, y, 61, 67), dir = b(x, y, 1, 22, 100, 7);
    const k = (0.7 + 0.24 * ss(0.3, 0.72, nap)) * (0.85 + 0.3 * fib) * (0.95 + 0.1 * dir);
    o.r = base[0] * k; o.g = base[1] * k; o.b = base[2] * k;
    o.h = (fib - 0.5) * 0.1 + (nap - 0.5) * 0.5 + (dir - 0.5) * 0.06; o.ro = 1;
  });
}

export const MAT_NAMES = [
  'stone', 'stoneFloor', 'stoneBlock', 'granite', 'plaster', 'chlorite', 'teak', 'paper', 'lac',
  'iron', 'rust', 'steel', 'silver', 'brass', 'gold', 'velvetYellow', 'velvetWhite', 'velvetRed',
] as const;
export type MatName = (typeof MAT_NAMES)[number];

type Spec = { macro?: number; tile: [number, number]; relief: number; gen: () => Layers; sheen?: string; env?: number };
const SPEC: Record<MatName, Spec> = {
  // khondalite laid in courses: one tile = 2.4 m x 2.4 m, eight courses
  stone: { macro: 1, tile: [2.4, 2.4], relief: 1.6, gen: () => genStone({ N: 1024, seed: 3, rows: WALL_ROWS, len: [0.2, 0.36], joint: 1, shoulder: 3.2, depth: 7, tints: KHONDALITE, dust: 0, polish: 0, stain: 0.8 }) },
  // the same stone as large floor slabs: 3 m x 3 m, five rows, dust in the joints, foot polish
  stoneFloor: { macro: 1, tile: [3, 3], relief: 1.5, gen: () => genStone({ N: 1024, seed: 8, rows: FLOOR_ROWS, len: [0.24, 0.42], joint: 1.3, shoulder: 3.2, depth: 4, tints: KHONDALITE, dust: 0.55, polish: 1, stain: 0.8 }) },
  // one unbroken weathered face (pillars, lintels, carved blocks): 1.8 m
  stoneBlock: { macro: 1, tile: [1.8, 1.8], relief: 1.6, gen: () => genStone({ N: 1024, seed: 5, rows: null, len: [1, 1], joint: 0, shoulder: 1, depth: 0, tints: [KHONDALITE[0], KHONDALITE[2]], dust: 0, polish: 0, stain: 0.45 }) },
  granite: {
    tile: [0.5, 0.5], relief: 1.2, gen: () => {
      const { a, b } = fields(512), W = worley(71, 190, 512), W2 = worley(72, 90, 512);
      return paint(512, (x, y, o, i) => {
        const id = W.id[i], d = W.d[i], big = W2.id[i], n = a(x, y, 1, 1), g = b(x, y, 32, 32);
        let v: V3, ro = 0.62;
        if (id < 0.15) { v = [66, 66, 69]; ro = 0.36; }
        else if (id < 0.47) { v = [128, 129, 131]; ro = 0.5; }
        else if (id < 0.84) { v = [164, 163, 160]; }
        else { v = [152, 145, 142]; }
        if (big > 0.92) v = [74, 74, 77];
        const k = (0.9 + 0.16 * n) * (0.92 + 0.16 * g) * (1 - 0.18 * ss(0.55, 0.95, d));
        o.r = v[0] * k; o.g = v[1] * k; o.b = v[2] * k;
        o.h = (g - 0.5) * 0.06 - ss(0.6, 1, d) * 0.03; o.ro = ro + 0.1 * g;
      });
    },
  },
  plaster: {
    macro: 0.6, tile: [2.6, 2.6], relief: 1.6, gen: () => {
      const { a, b, s } = fields(1024);
      const lineAt = (x: number, y: number) => s(x, y, 1, 1) - 0.5 + (a(x, y, 6, 6) - 0.5) * 0.05;
      return paint(1024, (x, y, o) => {
        const n = a(x, y, 1, 1), n2 = a(x, y, 4, 4, 10, 50), g = b(x, y, 24, 24), trowel = b(x, y, 1, 9, 300, 0);
        const zone = ss(0.52, 0.68, b(x, y, 1, 1, 222, 333));
        // a hairline: distance in pixels to the level line, so its width stays even
        const lv = lineAt(x, y), gr = Math.hypot(lineAt(x + 1, y) - lv, lineAt(x, y + 1) - lv);
        const crack = zone > 0 && gr > 0.0006 ? (1 - ss(0.5, 1.9, Math.abs(lv) / gr)) * zone : 0;
        const flake = ss(0.72, 0.74, a(x, y, 3, 3, 77, 400) * 0.72 + b(x, y, 7, 7) * 0.28);
        const damp = ss(0.5, 0.85, b(x, y, 1, 2, 50, 50));
        const k = (0.88 + 0.16 * n) * (0.95 + 0.1 * g) * (1 - 0.24 * damp) * (1 - 0.6 * crack);
        const fk = 0.8 + 0.3 * n2;
        o.r = mix(196 * k, 148 * fk, flake); o.g = mix((184 - 4 * damp) * k, 124 * fk, flake); o.b = mix((164 - 6 * damp) * k, 102 * fk, flake);
        o.h = (trowel - 0.5) * 1.6 + (n2 - 0.5) * 0.9 + (g - 0.5) * 0.3 - crack * 0.9 - flake * 2.2;
        o.ro = 0.9; o.ao = 1 - 0.5 * crack;
      });
    },
  },
  chlorite: {
    tile: [0.6, 0.6], relief: 6, env: 1.2, gen: () => {
      const { a, b, s } = fields(512);
      return paint(512, (x, y, o) => {
        const n = a(x, y, 1, 1), n2 = a(x, y, 4, 4, 91, 17), g = b(x, y, 16, 16);
        const v1 = 1 - ss(0, 0.012, Math.abs(s(x, y, 1, 1, 40, 200) - 0.5 + (b(x, y, 5, 5) - 0.5) * 0.12)), v2 = 1 - ss(0, 0.008, Math.abs(s(x, y, 2, 2, 300, 77) - 0.42 + (a(x, y, 7, 7) - 0.5) * 0.1));
        const k = 0.78 + 0.26 * n + 0.22 * n2;
        o.r = 24 * k + v1 * 24 + v2 * 12; o.g = 30 * k + v1 * 27 + v2 * 14; o.b = 28 * k + v1 * 24 + v2 * 12;
        o.h = (n - 0.5) * 0.5 + (n2 - 0.5) * 0.08 + (g - 0.5) * 0.012 - v1 * 0.03;
        o.ro = 0.13 + 0.2 * ss(0.4, 0.8, a(x, y, 2, 2, 123, 321)) + 0.06 * g;
      });
    },
  },
  // grain runs along U: one tile = 1.2 m along the grain x 0.4 m across it
  teak: {
    tile: [1.2, 0.4], relief: 2.2, gen: () => {
      const { a, b } = fields(512);
      return paint(512, (x, y, o) => {
        const rcv = (y / 512) * 24 + a(x, y, 1, 1) * 2.8 + a(x, y, 1, 6, 77, 31) * 0.5, f = rcv - Math.floor(rcv);
        const late = ss(0.5, 0.93, f) * (1 - ss(0.93, 1, f));
        const fib = b(x, y, 1, 46), fib2 = b(x, y, 2, 131, 33, 71), pore = ss(0.64, 0.8, a(x, y, 5, 100, 11, 400)), grime = a(x, y, 1, 1, 222, 111);
        const k = mix(1, 0.78, late * 0.9) * (0.88 + 0.24 * fib) * (0.94 + 0.12 * fib2) * (1 - 0.4 * pore) * (0.74 + 0.36 * grime);
        o.r = 116 * k; o.g = (87 - 4 * late) * k; o.b = (60 - 4 * late) * k;
        o.h = -late * 0.05 - pore * 0.22 + (fib - 0.5) * 0.12 + (fib2 - 0.5) * 0.05;
        o.ro = clamp01(0.5 + 0.2 * fib2 + 0.2 * pore - 0.1 * late + 0.1 * (1 - grime));
      });
    },
  },
  paper: {
    tile: [0.3, 0.3], relief: 2.5, gen: () => {
      const { a, b } = fields(512);
      return paint(512, (x, y, o) => {
        const n = a(x, y, 1, 1), fine = b(x, y, 32, 32), fx = b(x, y, 3, 90, 9, 9) * b(x, y, 90, 3, 50, 50);
        const fox = ss(0.72, 0.86, a(x, y, 5, 5, 300, 20)), stain = ss(0.55, 0.9, a(x, y, 1, 1, 150, 400));
        const k = (0.92 + 0.1 * n) * (0.96 + 0.08 * fine) * (0.97 + 0.1 * fx) * (1 - 0.13 * stain);
        o.r = mix(232 * k, 178, fox * 0.5); o.g = mix(218 * k, 140, fox * 0.5); o.b = mix((188 - 22 * stain) * k, 94, fox * 0.5);
        o.h = (fine - 0.5) * 0.03 + (a(x, y, 2, 2, 31, 7) - 0.5) * 0.35 + fx * 0.02; o.ro = 0.86 + 0.08 * fine;
      });
    },
  },
  lac: {
    tile: [0.12, 0.12], relief: 1.3, env: 1.2, gen: () => {
      const { a, b } = fields(512);
      return paint(512, (x, y, o) => {
        const n = a(x, y, 1, 1), n2 = a(x, y, 3, 3, 40, 80), bub = ss(0.8, 0.9, b(x, y, 14, 14, 9, 90)), thick = n * 0.65 + n2 * 0.35;
        const t = ss(0.3, 0.75, thick), k = 1 - 0.3 * bub;
        o.r = mix(134, 92, t) * k; o.g = mix(15, 8, t) * k; o.b = mix(16, 11, t) * k;
        o.h = thick * 1.8 + (n2 - 0.5) * 0.3 - bub * 0.35; o.ro = 0.18 + 0.16 * b(x, y, 6, 6, 1, 1);
      });
    },
  },
  iron: {
    tile: [0.3, 0.3], relief: 2.2, gen: () => {
      const { a, b } = fields(512), W = worley(5, 11, 512);
      return paint(512, (x, y, o, i) => {
        const d = W.d[i], id = W.id[i], n = a(x, y, 2, 2), g = b(x, y, 16, 16), pit = ss(0.66, 0.82, b(x, y, 6, 6, 300, 100));
        const dish = 1 - ss(0, 0.85, d), k = 0.78 + 0.44 * n;
        o.r = mix((84 + (id - 0.5) * 14) * k, 98, pit * 0.75); o.g = mix(80 * k, 58, pit * 0.75); o.b = mix((78 - (id - 0.5) * 10) * k, 38, pit * 0.75);
        o.h = -0.32 * dish * (0.4 + id) + (n - 0.5) * 0.35 + (g - 0.5) * 0.07 - pit * 0.3;
        o.ro = clamp01(0.44 + 0.2 * n + 0.34 * pit); o.me = 0.9 - 0.7 * pit;
      });
    },
  },
  rust: {
    tile: [0.3, 0.3], relief: 2, gen: () => {
      const { a, b } = fields(512);
      return paint(512, (x, y, o) => {
        const m = ss(0.36, 0.56, a(x, y, 1, 1, 9, 9) * 0.6 + a(x, y, 4, 4, 50, 90) * 0.3 + b(x, y, 12, 12) * 0.1);
        const v = b(x, y, 3, 3, 7, 300), g = b(x, y, 24, 24, 1, 2), fl = a(x, y, 8, 8, 400, 20), och = ss(0.58, 0.9, fl) * 0.6, k = 0.78 + 0.44 * g;
        const ik = 0.85 + 0.3 * a(x, y, 2, 2);
        o.r = mix(62 * ik, mix(mix(76, 126, v), 156, och) * k, m); o.g = mix(57 * ik, mix(mix(38, 66, v), 98, och) * k, m); o.b = mix(54 * ik, mix(22, 34, v) * k + 20 * och, m);
        o.h = m * (0.45 + 0.7 * fl + 0.35 * g) + (1 - m) * (a(x, y, 2, 2) - 0.5) * 0.2;
        o.ro = mix(0.5, 0.95, m); o.me = mix(0.9, 0, m);
      });
    },
  },
  // brushed along U
  steel: {
    tile: [0.3, 0.3], relief: 3, env: 1.1, gen: () => {
      const { a, b } = fields(512), s = scr(41, 60, 200, 1);
      return paint(512, (x, y, o, i) => {
        const br = b(x, y, 1, 256), br2 = a(x, y, 2, 181, 5, 9), n = a(x, y, 1, 1, 60, 60), k = (0.9 + 0.14 * br) * (0.95 + 0.1 * n);
        o.r = 166 * k + s[i] * 20; o.g = 169 * k + s[i] * 20; o.b = 174 * k + s[i] * 20;
        o.h = (br - 0.5) * 0.03 + (br2 - 0.5) * 0.02 - s[i] * 0.02; o.ro = 0.28 + 0.14 * br2 + 0.06 * n; o.me = 1;
      });
    },
  },
  silver: {
    tile: [0.25, 0.25], relief: 3, env: 1.1, gen: () => {
      const { a, b } = fields(512), s = scr(43, 160, 120);
      return paint(512, (x, y, o, i) => {
        const tar = ss(0.42, 0.74, a(x, y, 1, 1, 400, 30) * 0.55 + a(x, y, 3, 3, 20, 70) * 0.3 + b(x, y, 10, 10) * 0.15);
        const dk = ss(0.74, 0.9, b(x, y, 4, 4, 130, 260)) * tar, g = b(x, y, 20, 20), k = 0.94 + 0.12 * g;
        o.r = mix(mix(228, 150, tar * 0.7), 70, dk * 0.6) * k + s[i] * 16; o.g = mix(mix(226, 136, tar * 0.7), 64, dk * 0.6) * k + s[i] * 16; o.b = mix(mix(218, 108, tar * 0.7), 60, dk * 0.6) * k + s[i] * 16;
        o.h = (a(x, y, 2, 2) - 0.5) * 0.12 - s[i] * 0.04 + dk * 0.04; o.ro = clamp01(0.2 + 0.3 * tar + 0.2 * dk - s[i] * 0.06); o.me = 1 - 0.25 * tar;
      });
    },
  },
  brass: {
    tile: [0.25, 0.25], relief: 3, env: 1.1, gen: () => {
      const { a, b } = fields(512), s = scr(47, 200, 110);
      return paint(512, (x, y, o, i) => {
        const tar = ss(0.4, 0.72, a(x, y, 1, 1) * 0.55 + a(x, y, 3, 3, 60, 10) * 0.3 + b(x, y, 10, 10) * 0.15);
        const ver = ss(0.74, 0.86, b(x, y, 5, 5, 130, 260)) * tar, g = b(x, y, 20, 20), k = 0.92 + 0.16 * g;
        o.r = mix(mix(186, 92, tar * 0.85), 74, ver * 0.7) * k + s[i] * 18; o.g = mix(mix(150, 72, tar * 0.85), 104, ver * 0.7) * k + s[i] * 14; o.b = mix(mix(78, 40, tar * 0.85), 86, ver * 0.7) * k + s[i] * 6;
        o.h = (a(x, y, 2, 2, 9, 3) - 0.5) * 0.14 - s[i] * 0.05 + ver * 0.08; o.ro = clamp01(mix(0.24, 0.62, tar) + ver * 0.25 - s[i] * 0.08); o.me = 1 - ver * 0.8 - tar * 0.15;
      });
    },
  },
  gold: {
    tile: [0.2, 0.2], relief: 3, env: 2.4, gen: () => {
      const { a, b } = fields(512), s = scr(53, 120, 90);
      return paint(512, (x, y, o, i) => {
        const grime = ss(0.5, 0.82, a(x, y, 2, 2, 5, 5) * 0.6 + b(x, y, 8, 8) * 0.4), g = b(x, y, 20, 20), k = 0.95 + 0.1 * g;
        o.r = mix(255, 200, grime * 0.4) * k; o.g = mix(200, 132, grime * 0.4) * k + s[i] * 10; o.b = mix(88, 44, grime * 0.4) * k + s[i] * 8;
        o.h = (a(x, y, 3, 3) - 0.5) * 0.2 + (b(x, y, 12, 12) - 0.5) * 0.03 - s[i] * 0.03; o.ro = clamp01(0.19 + 0.2 * grime + 0.06 * g - s[i] * 0.05); o.me = 1;
      });
    },
  },
  velvetYellow: { tile: [0.3, 0.3], relief: 2, sheen: '#ffe9a0', gen: () => velvet([200, 138, 14]) },
  velvetWhite: { tile: [0.3, 0.3], relief: 2, sheen: '#b8b0a4', gen: () => velvet([204, 197, 183]) },
  velvetRed: { tile: [0.3, 0.3], relief: 2, sheen: '#ff9a8a', gen: () => velvet([132, 10, 20]) },
};

/** Size in metres covered by one repeat of each material's texture: [along U, along V]. */
export const TILE = Object.fromEntries(MAT_NAMES.map((n) => [n, SPEC[n].tile])) as Record<MatName, [number, number]>;

// ── materials (cached for the life of the page, shared by every Stage3D) ─────────────────────────────────────────────
const texCache = new Map<MatName, TexSet>();
const matCache = new Map<string, THREE.MeshStandardMaterial>();
const textures = (name: MatName): TexSet => {
  let t = texCache.get(name);
  if (!t) { const s = SPEC[name]; t = bake(s.gen(), s.tile, s.relief); texCache.set(name, t); }
  return t;
};

export type MatOpt = {
  /** texture repeats across UV 0..1 (default [1, 1] = one tile; helpers below bake metres into the geometry instead) */
  repeat?: [number, number];
  /** multiplies the colour, for example '#b0a090' to darken and cool it */
  tint?: string;
  /** multiplies roughness (1 = as painted; 0.6 = shinier) */
  rough?: number;
  /** multiplies the relief (1 = as painted; 0 = flat) */
  bump?: number;
  /** multiplies reflections of the surroundings */
  env?: number;
};

/** A ready material by name. Same name + same options returns the same object, so call it freely on every render. */
export function mat(name: MatName, o: MatOpt = {}): THREE.MeshStandardMaterial {
  const key = `${name}|${o.repeat?.join(',') ?? ''}|${o.tint ?? ''}|${o.rough ?? ''}|${o.bump ?? ''}|${o.env ?? ''}`;
  const hit = matCache.get(key);
  if (hit) return hit;
  const s = SPEC[name], t = textures(name);
  let { map, normalMap, orm } = t;
  if (o.repeat) {
    [map, normalMap, orm] = [map, normalMap, orm].map((x) => { const c = x.clone(); c.repeat.set(o.repeat![0], o.repeat![1]); c.needsUpdate = true; return c; });
  }
  const common = {
    map, normalMap, roughnessMap: orm, metalnessMap: orm, aoMap: orm, roughness: o.rough ?? 1, metalness: 1,
    envMapIntensity: (s.env ?? 1) * (o.env ?? 1), color: new THREE.Color(o.tint ?? '#ffffff'),
  };
  const m = s.sheen
    ? new THREE.MeshPhysicalMaterial({ ...common, sheen: 0.45, sheenRoughness: 0.35, sheenColor: new THREE.Color(s.sheen) })
    : new THREE.MeshStandardMaterial(common);
  // Speed: roughness, metalness and occlusion share one texture, so read it once instead of three times.
  // Large stone and plaster surfaces also get one extra blurred, enlarged read of the colour map, which lightens and darkens
  // broad areas so the repeats do not show on big walls.
  const amt = (s.macro ?? 0).toFixed(2);
  m.onBeforeCompile = (sh) => {
    let f = sh.fragmentShader
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * texelRoughness.b;')
      .replace('#include <aomap_fragment>', THREE.ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r', 'texelRoughness.r'));
    if (s.macro) f = f.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 m1 = texture2D(map, vMapUv * 0.137 + vec2(0.31, 0.77), 5.0).rgb, m0 = textureLod(map, vec2(0.5), 12.0).rgb;
        diffuseColor.rgb *= mix(vec3(1.0), clamp((mix(m1 / m0, vec3(m1.g / m0.g), 0.8) - 1.0) * 1.5 + 1.0, 0.55, 1.45), ${amt}); }`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `puri${amt}`;
  const b = o.bump ?? 1;
  m.normalScale.set(b, b);
  m.name = key;
  matCache.set(key, m);
  return m;
}

/** All materials as an object: M.stone, M.teak, M.gold ... Textures are painted the first time a material is read. */
export const M = {} as Readonly<Record<MatName, THREE.MeshStandardMaterial>>;
for (const n of MAT_NAMES) Object.defineProperty(M, n, { get: () => mat(n), enumerable: true });
/** const m = useMat(); then material={m.stone}. (Not a real hook: it only returns M, so it is safe anywhere.) */
export const useMat = () => M;

type MatLike = MatName | THREE.Material;
const asMat = (m: MatLike): THREE.Material => (typeof m === 'string' ? mat(m) : m);
const tileOf = (m: MatLike | undefined, tile?: [number, number]): [number, number] => tile ?? (typeof m === 'string' ? TILE[m] : [1, 1]);

// ── geometry helpers (cached; UVs are in metres / tile so textures keep their real size) ─────────────────────────────
const geoCache = new Map<string, THREE.BufferGeometry>();
const cached = (key: string, make: () => THREE.BufferGeometry) => {
  let g = geoCache.get(key);
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
};
const seedOff = (seed: number): [number, number] => { if (!seed) return [0, 0]; const r = rng(seed * 7919 + 1); return [r() * 7.3, r() * 5.1]; };

export type BoxOpt = {
  /** corner radius in metres (0 = sharp) */ r?: number;
  /** axis that the texture's U (wood grain, brushing) follows where possible */ grain?: 'x' | 'y' | 'z';
  /** shifts the texture so equal boxes do not look identical */ seed?: number;
  /** steps across each rounded edge (default 2) */ seg?: number;
  /** metres covered by one texture repeat, if not taken from a material name */ tile?: [number, number];
};
/** Box geometry sized in metres, optionally with rounded edges, with UVs scaled for the named material. */
export function boxGeo(w: number, h: number, d: number, m?: MatName, o: BoxOpt = {}): THREE.BufferGeometry {
  const tile = tileOf(m, o.tile), r = Math.min(o.r ?? 0, w / 2, h / 2, d / 2), grain = o.grain ?? 'x', seed = o.seed ?? 0;
  return cached(`box|${w}|${h}|${d}|${r}|${o.seg ?? 2}|${grain}|${seed}|${tile}`, () => {
    const k = r > 0 ? Math.max(1, o.seg ?? 2) : 0, s = 2 * k + 1;
    const g = new THREE.BoxGeometry(w, h, d, s, s, s);
    const pos = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    const per = (s + 1) * (s + 1), v = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), [ou, ov] = seedOff(seed);
    const half = [w / 2, h / 2, d / 2];
    // grid lines: k steps across each rounded edge, then one flat span between the two edges
    const line = (val: number, hv: number) => {
      const j = Math.round(((val / hv + 1) / 2) * s);
      return j <= k ? -hv + (r * j) / k : hv - (r * (s - j)) / k;
    };
    const cl = (val: number, hv: number) => Math.max(-hv + r, Math.min(hv - r, val));
    // faces come in the order +x, -x, +y, -y, +z, -z
    const axes: [number, number][] = [[2, 1], [2, 1], [0, 2], [0, 2], [0, 1], [0, 1]];
    const gi = grain === 'x' ? 0 : grain === 'y' ? 1 : 2;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (r > 0) {
        v.set(line(v.x, half[0]), line(v.y, half[1]), line(v.z, half[2]));
        // onto the rounded shell: clamp to the inner box, then move out by r
        c.set(cl(v.x, half[0]), cl(v.y, half[1]), cl(v.z, half[2]));
        n.copy(v).sub(c);
        if (n.lengthSq() > 1e-12) { n.normalize(); v.copy(c).addScaledVector(n, r); nor.setXYZ(i, n.x, n.y, n.z); }
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      let [ua, va] = axes[Math.floor(i / per)];
      if (va === gi) [ua, va] = [va, ua];
      const p = [v.x, v.y, v.z];
      uv.setXY(i, p[ua] / tile[0] + ou, p[va] / tile[1] + ov);
    }
    return g;
  });
}

/** Flat panel w x h metres in the XY plane, facing +Z, UVs scaled for the named material. */
export function panelGeo(w: number, h: number, m?: MatName, o: { seed?: number; tile?: [number, number] } = {}): THREE.BufferGeometry {
  const tile = tileOf(m, o.tile), seed = o.seed ?? 0;
  return cached(`panel|${w}|${h}|${seed}|${tile}`, () => {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv as THREE.BufferAttribute, [ou, ov] = seedOff(seed);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile[0] + ou, (uv.getY(i) * h) / tile[1] + ov);
    return g;
  });
}

/** Cylinder (or cone: different radii) along Y, UVs in metres: U around, V along the height. */
export function cylGeo(rTop: number, rBottom: number, h: number, m?: MatName, o: { seg?: number; open?: boolean; tile?: [number, number] } = {}): THREE.BufferGeometry {
  const tile = tileOf(m, o.tile), seg = o.seg ?? 24;
  return cached(`cyl|${rTop}|${rBottom}|${h}|${seg}|${o.open ? 1 : 0}|${tile}`, () => {
    const g = new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1, !!o.open), uv = g.attributes.uv as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute;
    const rr = Math.max(rTop, rBottom), around = Math.max(1, Math.round((2 * Math.PI * rr) / tile[0]));
    for (let i = 0; i < uv.count; i++) {
      if (Math.abs(nor.getY(i)) > 0.99) uv.setXY(i, ((uv.getX(i) - 0.5) * 2 * rr) / tile[0], ((uv.getY(i) - 0.5) * 2 * rr) / tile[1]);
      else uv.setXY(i, uv.getX(i) * around, (uv.getY(i) * h) / tile[1]);
    }
    return g;
  });
}

/** Sphere of radius r, UVs in metres (whole repeats around, so no seam; a ball much smaller than one tile has a seam on its -X side). */
export function ballGeo(r: number, m?: MatName, o: { seg?: number; tile?: [number, number] } = {}): THREE.BufferGeometry {
  const tile = tileOf(m, o.tile), seg = o.seg ?? 32;
  return cached(`ball|${r}|${seg}|${tile}`, () => {
    const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.6)), uv = g.attributes.uv as THREE.BufferAttribute;
    const turns = (2 * Math.PI * r) / tile[0], around = turns < 0.8 ? turns : Math.round(turns);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * around, (uv.getY(i) * Math.PI * r) / tile[1]);
    return g;
  });
}

type MeshProps = Omit<ThreeElements['mesh'], 'geometry' | 'material' | 'args'>;

/** Box in metres. <Block size={[1.2, 0.05, 0.3]} mat="teak" r={0.004} position={[0, 0.8, 0]} castShadow receiveShadow /> */
export const Block: React.FC<MeshProps & BoxOpt & { size: V3; mat: MatLike }> = ({ size, mat: m, r, grain, seed, seg, tile, ...rest }) => (
  <mesh geometry={boxGeo(size[0], size[1], size[2], typeof m === 'string' ? m : undefined, { r, grain, seed, seg, tile })} material={asMat(m)} {...rest} />
);
/** Wall or any flat panel, w x h metres, facing +Z before rotation. */
export const Panel: React.FC<MeshProps & { size: [number, number]; mat: MatLike; seed?: number; tile?: [number, number] }> = ({ size, mat: m, seed, tile, ...rest }) => (
  <mesh geometry={panelGeo(size[0], size[1], typeof m === 'string' ? m : undefined, { seed, tile })} material={asMat(m)} {...rest} />
);
/** Floor (or ceiling with down) panel, size = [along X, along Z] metres, lying at height y. */
export const Floor: React.FC<Omit<MeshProps, 'rotation'> & { size: [number, number]; mat: MatLike; seed?: number; tile?: [number, number]; down?: boolean }> = ({ size, mat: m, seed, tile, down, ...rest }) => (
  <mesh geometry={panelGeo(size[0], size[1], typeof m === 'string' ? m : undefined, { seed, tile })} material={asMat(m)} rotation={[down ? Math.PI / 2 : -Math.PI / 2, 0, 0]} {...rest} />
);
/** Cylinder along Y: radius (or [top, bottom]) and height in metres. */
export const Cyl: React.FC<MeshProps & { radius: number | [number, number]; height: number; mat: MatLike; seg?: number; open?: boolean; tile?: [number, number] }> = ({ radius, height, mat: m, seg, open, tile, ...rest }) => {
  const [rt, rb] = typeof radius === 'number' ? [radius, radius] : radius;
  return <mesh geometry={cylGeo(rt, rb, height, typeof m === 'string' ? m : undefined, { seg, open, tile })} material={asMat(m)} {...rest} />;
};
/** Sphere of the given radius in metres. */
export const Ball: React.FC<MeshProps & { radius: number; mat: MatLike; seg?: number; tile?: [number, number] }> = ({ radius, mat: m, seg, tile, ...rest }) => (
  <mesh geometry={ballGeo(radius, typeof m === 'string' ? m : undefined, { seg, tile })} material={asMat(m)} {...rest} />
);

export type Copy = { p: V3; r?: V3; s?: number | V3 };
const _o = new THREE.Object3D();
/** Many copies of one geometry in a single draw call. r = rotation in radians, s = scale. */
export const Copies: React.FC<{ geometry: THREE.BufferGeometry; material: MatLike; items: Copy[]; castShadow?: boolean; receiveShadow?: boolean }> = ({ geometry, material, items, castShadow, receiveShadow }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    items.forEach((it, i) => {
      _o.position.set(it.p[0], it.p[1], it.p[2]);
      _o.rotation.set(it.r?.[0] ?? 0, it.r?.[1] ?? 0, it.r?.[2] ?? 0);
      if (typeof it.s === 'number' || it.s === undefined) _o.scale.setScalar(it.s ?? 1); else _o.scale.set(it.s[0], it.s[1], it.s[2]);
      _o.updateMatrix();
      im.setMatrixAt(i, _o.matrix);
    });
    im.count = items.length;
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
  });
  return <instancedMesh ref={ref} args={[geometry, asMat(material), Math.max(1, items.length)]} castShadow={castShadow} receiveShadow={receiveShadow} />;
};

// ── small cached sprite textures ─────────────────────────────────────────────────────────────────────────────────────
const spriteCache = new Map<string, THREE.CanvasTexture>();
function spriteTex(kind: 'glow' | 'flame' | 'dot' | 'shadowRound' | 'shadowBox'): THREE.CanvasTexture {
  const hit = spriteCache.get(kind);
  if (hit) return hit;
  const c = document.createElement('canvas');
  const W = (c.width = kind === 'flame' ? 64 : 128), H = (c.height = kind === 'flame' ? 128 : 128), g = c.getContext('2d')!;
  if (kind === 'glow' || kind === 'dot') {
    const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    if (kind === 'glow') { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.03)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
    else { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  } else if (kind === 'flame') {
    // teardrop: wide soft base, narrow bright tip, a cool core near the wick
    const blob = (cx: number, cy: number, rx: number, ry: number, stops: [number, string][]) => {
      g.save(); g.translate(cx, cy); g.scale(rx, ry);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (const [p, col] of stops) gr.addColorStop(p, col);
      g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore();
    };
    g.globalCompositeOperation = 'lighter';
    blob(32, 84, 26, 38, [[0, 'rgba(255,150,40,0.9)'], [0.5, 'rgba(255,110,20,0.45)'], [1, 'rgba(255,70,0,0)']]);
    blob(32, 62, 15, 56, [[0, 'rgba(255,200,90,0.9)'], [0.55, 'rgba(255,150,40,0.4)'], [1, 'rgba(255,90,0,0)']]);
    blob(32, 80, 11, 30, [[0, 'rgba(255,250,225,1)'], [0.6, 'rgba(255,225,150,0.7)'], [1, 'rgba(255,170,60,0)']]);
    blob(32, 108, 9, 12, [[0, 'rgba(120,150,255,0.5)'], [1, 'rgba(80,100,255,0)']]);
  } else {
    g.clearRect(0, 0, W, H);
    if (kind === 'shadowRound') {
      const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.35, 'rgba(0,0,0,0.78)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    } else {
      g.filter = 'blur(11px)'; g.fillStyle = '#000'; g.fillRect(26, 26, W - 52, H - 52); g.filter = 'none';
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  spriteCache.set(kind, t);
  return t;
}

/** Soft additive glow that always faces the camera (flame halos, lens flares, glints). size in metres. */
export const Glow: React.FC<{ pos: V3; size?: number; color?: string; opacity?: number; depthTest?: boolean }> = ({ pos, size = 0.4, color = '#ffb060', opacity = 0.5, depthTest = true }) => (
  <sprite position={pos} scale={[size, size, 1]} renderOrder={20}>
    <spriteMaterial map={spriteTex('glow')} color={color} opacity={opacity} transparent depthWrite={false} depthTest={depthTest} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
  </sprite>
);

// ── lights ───────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Brightness of an oil flame over time: about 1, wandering by +-amount. */
export function flicker(t: number, amount = 0.08, seed = 0): number {
  const p = seed * 12.9898;
  const v = 0.5 * Math.sin(t * 10.7 + p) * Math.sin(t * 3.96 + p * 1.7) + 0.3 * Math.sin(t * 25.8 + p * 0.6) * Math.sin(t * 1.3 + p) + 0.2 * Math.sin(t * 6.1 + p * 2.3);
  return 1 + amount * v;
}

export type LampLightProps = {
  /** position of the flame in metres */ pos: V3;
  /** seconds */ t: number;
  /** 1 = an oil lamp that exposes stone well about 1.5 to 2.5 m away at exposure 1 */ intensity?: number;
  color?: string;
  /** flicker depth 0..0.3 (default 0.08) */ flicker?: number;
  /** cast shadows (the one shadow light of the shot). Costs six shadow passes. */ castShadow?: boolean;
  /** shadow map size per cube face: 1024 (default) or 512 */ shadowSize?: number;
  /** reach in metres after which the light is cut to zero (default 14) */ distance?: number;
  /** draw the flame: true, false, or a size multiplier (1 = 6 cm tall) */ flame?: boolean | number;
  /** halo strength around the flame 0..1 (default 0.5) */ halo?: number;
  seed?: number;
};
/** Warm point light with a flickering flame sprite. */
export const LampLight: React.FC<LampLightProps> = ({ pos, t, intensity = 1, color = '#ffbe80', flicker: fl = 0.08, castShadow = false, shadowSize = 1024, distance = 14, flame = true, halo = 0.5, seed = 0 }) => {
  const f = flicker(t, fl, seed), wob = drift(t * 6, fl * 4, seed + 3);
  const fs = flame === true ? 1 : flame === false ? 0 : flame;
  const sway = Math.sin(t * 7.3 + seed) * 0.5 + Math.sin(t * 17.1 + seed * 2) * 0.3;
  return (
    <group position={pos}>
      <pointLight position={[wob[0], wob[1] * 0.5, wob[2]]} intensity={9 * intensity * f} color={color} distance={distance} decay={2} castShadow={castShadow}
        shadow-mapSize={[shadowSize, shadowSize]} shadow-bias={-0.004 / distance} shadow-normalBias={0.008} shadow-camera-near={0.04} shadow-camera-far={distance} shadow-radius={2.5} />
      {fs > 0 && (
        <>
          <sprite position={[wob[0] * 0.5, -0.012 * fs, wob[2] * 0.5]} center={[0.5 - sway * 0.03, 0.16]} scale={[0.044 * fs * (1 + 0.05 * sway), 0.068 * fs * (1 + (f - 1) * 2), 1]} renderOrder={21}>
            <spriteMaterial map={spriteTex('flame')} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
          </sprite>
          {halo > 0 && <Glow pos={[0, 0.02 * fs, 0]} size={0.55 * fs} color="#ff9a3c" opacity={halo * 0.55 * f} />}
          {halo > 0 && <Glow pos={[0, 0.02 * fs, 0]} size={0.16 * fs} color="#ffd9a0" opacity={halo * 0.9 * f} />}
        </>
      )}
    </group>
  );
};

export type DayLightProps = {
  /** compass direction the sun shines FROM, degrees: 0 = from +Z, 90 = from +X (default 40) */ azimuth?: number;
  /** sun height above the horizon in degrees (default 48) */ elevation?: number;
  /** sun strength (default 1) */ intensity?: number;
  /** sky fill strength (default 1) */ sky?: number;
  color?: string;
  castShadow?: boolean;
  /** shadow map size (default 1024) */ shadowSize?: number;
  /** centre of the area that gets shadows, and its half-size in metres (default [0,0,0] and 6) */ target?: V3; area?: number;
};
/** Sun + sky for exteriors. */
export const DayLight: React.FC<DayLightProps> = ({ azimuth = 40, elevation = 48, intensity = 1, sky = 1, color = '#fff1dc', castShadow = false, shadowSize = 1024, target = [0, 0, 0], area = 6 }) => {
  const tgt = useMemo(() => new THREE.Object3D(), []);
  const ref = useRef<THREE.DirectionalLight>(null);
  const a = azimuth * DEG, e = elevation * DEG, dist = Math.max(20, area * 4);
  const dir: V3 = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
  useLayoutEffect(() => {
    const cam = ref.current?.shadow.camera;
    if (cam) { cam.left = -area; cam.right = area; cam.top = area; cam.bottom = -area; cam.near = 0.5; cam.far = dist * 2; cam.updateProjectionMatrix(); }
  });
  return (
    <>
      <hemisphereLight args={['#bcd4ff', '#8a7358', 0.9 * sky]} />
      <directionalLight ref={ref} target={tgt} position={[target[0] + dir[0] * dist, target[1] + dir[1] * dist, target[2] + dir[2] * dist]} intensity={3.2 * intensity} color={color}
        castShadow={castShadow} shadow-mapSize={[shadowSize, shadowSize]} shadow-bias={-0.0006} shadow-normalBias={0.03} />
      <primitive object={tgt} position={target} />
    </>
  );
};

const coneMat = new Map<string, THREE.ShaderMaterial>();
const beamMaterial = () => {
  let m = coneMat.get('beam');
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color('#ffffff') }, uOpacity: { value: 0.3 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vL; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vL = uv.y; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; varying vec3 vN; varying vec3 vV; varying float vL; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float a = pow(f, 2.2) * pow(vL, 1.2) * smoothstep(0.0, 0.08, 1.0 - vL) * uOpacity; a += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.012 * step(0.002, a); gl_FragColor = vec4(uColor, max(a, 0.0)); }',
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    coneMat.set('beam', m);
  }
  return m;
};

export type SearchLightProps = {
  pos: V3; target: V3;
  /** half-angle of the beam in degrees (default 12) */ angle?: number;
  /** 1 = lights stone well about 6 m away at exposure 1 */ intensity?: number;
  color?: string;
  /** soft edge of the lit pool 0..1 (default 0.5) */ penumbra?: number;
  /** visible beam: strength 0..1 (default 0.3, 0 = no cone) and length in metres (default = distance to target) */ cone?: number; length?: number;
  castShadow?: boolean; shadowSize?: number;
};
/** Spot light with a soft visible beam. */
export const SearchLight: React.FC<SearchLightProps> = ({ pos, target, angle = 12, intensity = 1, color = '#e8f0ff', penumbra = 0.5, cone = 0.3, length, castShadow = false, shadowSize = 1024 }) => {
  const tgt = useMemo(() => new THREE.Object3D(), []);
  const d = new THREE.Vector3(target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]);
  const dist = d.length(), len = length ?? dist;
  d.normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d);
  const rad = Math.tan(angle * DEG) * len;
  const geo = cached('beam', () => new THREE.ConeGeometry(1, 1, 40, 1, true).translate(0, -0.5, 0));
  const material = useMemo(() => beamMaterial().clone(), []);
  material.uniforms.uColor.value.set(color);
  material.uniforms.uOpacity.value = cone;
  return (
    <>
      <spotLight position={pos} target={tgt} angle={angle * DEG} penumbra={penumbra} intensity={260 * intensity} color={color} distance={Math.max(len * 2.5, 20)} decay={2}
        castShadow={castShadow} shadow-mapSize={[shadowSize, shadowSize]} shadow-bias={-0.0008} shadow-normalBias={0.03} shadow-camera-near={0.2} />
      <primitive object={tgt} position={target} />
      {cone > 0 && <mesh geometry={geo} material={material} position={pos} quaternion={quat} scale={[rad, len, rad]} renderOrder={15} />}
      {cone > 0 && <Glow pos={pos} size={0.5} color={color} opacity={Math.min(1, cone * 2.2)} />}
    </>
  );
};

// ── atmosphere ───────────────────────────────────────────────────────────────────────────────────────────────────────
export type DustProps = {
  /** seconds */ t: number;
  /** centre and size in metres of the box the motes live in */ centre?: V3; size?: V3;
  /** number of motes (default 240) */ count?: number;
  /** position of the lamp: motes are bright near it and fade with distance; without it they glow evenly */ light?: V3;
  /** distance in metres at which a mote has lost most of its light (default 1.6) */ reach?: number;
  /** mote size in metres (default 0.012) */ mote?: number;
  color?: string;
  /** overall brightness 0..1 (default 0.9) */ opacity?: number;
  /** drift speed multiplier (default 1 = a few millimetres per second) */ speed?: number;
  seed?: number;
};
/** Dust motes hanging in the air, drifting slowly, catching the lamp. */
export const Dust: React.FC<DustProps> = ({ t, centre = [0, 1.2, 0], size = [4, 2.4, 4], count = 240, light, reach = 1.6, mote = 0.012, color = '#ffd9a8', opacity = 0.9, speed = 1, seed = 1 }) => {
  const base = useMemo(() => {
    const r = rng(seed * 31 + 7), a = new Float32Array(count * 8);
    for (let i = 0; i < a.length; i++) a[i] = r();
    return a;
  }, [count, seed]);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    return g;
  }, [count]);
  // positions are written during render so the frame drawn right after uses them
  const pos = geo.attributes.position as THREE.BufferAttribute, col = geo.attributes.color as THREE.BufferAttribute, c = new THREE.Color(color);
  const wrap = (v: number) => v - Math.floor(v);
  for (let i = 0; i < count; i++) {
    const b = i * 8, ts = t * speed;
    const x = (wrap(base[b] + ts * 0.004 * (base[b + 3] - 0.5) + 0.012 * Math.sin(ts * 0.21 + base[b + 4] * 40)) - 0.5) * size[0] + centre[0];
    const y = (wrap(base[b + 1] - ts * 0.0025 * (0.4 + base[b + 5]) + 0.008 * Math.sin(ts * 0.17 + base[b + 3] * 50)) - 0.5) * size[1] + centre[1];
    const z = (wrap(base[b + 2] + ts * 0.004 * (base[b + 4] - 0.5) + 0.012 * Math.cos(ts * 0.19 + base[b + 5] * 30)) - 0.5) * size[2] + centre[2];
    pos.setXYZ(i, x, y, z);
    let k = 0.35 + 0.65 * base[b + 6];
    k *= 0.55 + 0.45 * Math.sin(ts * (0.6 + base[b + 7] * 1.6) + base[b + 6] * 60);
    if (light) { const dx = x - light[0], dy = y - light[1], dz = z - light[2]; k *= 1 / (1 + (dx * dx + dy * dy + dz * dz) / (reach * reach * 0.25)); }
    col.setXYZ(i, c.r * k, c.g * k, c.b * k);
  }
  pos.needsUpdate = true; col.needsUpdate = true;
  return (
    <points geometry={geo} frustumCulled={false} renderOrder={18}>
      <pointsMaterial map={spriteTex('dot')} size={mote} sizeAttenuation vertexColors transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
    </points>
  );
};

/** Soft dark patch on the ground under an object (cheap stand-in for a shadow), or a larger one to darken a corner. */
export const ContactShadow: React.FC<{ pos: V3; size: number | [number, number]; opacity?: number; rot?: number; box?: boolean }> = ({ pos, size, opacity = 0.6, rot = 0, box = false }) => {
  const [w, d] = typeof size === 'number' ? [size, size] : size;
  return (
    <mesh position={[pos[0], pos[1] + 0.003, pos[2]]} rotation={[-Math.PI / 2, 0, rot * DEG]} scale={[w, d, 1]} renderOrder={2}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={spriteTex(box ? 'shadowBox' : 'shadowRound')} transparent opacity={opacity} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
    </mesh>
  );
};

let grainUrl: string | null = null;
const grainTile = () => {
  if (grainUrl) return grainUrl;
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d')!, img = g.createImageData(N, N), r = rng(90210);
  for (let i = 0; i < N * N; i++) { const v = 128 + (r() + r() + r() - 1.5) * 150; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  grainUrl = c.toDataURL('image/png');
  return grainUrl;
};

/** Vignette and film grain as a DOM layer (put it over a Stage3D or any 2D shot). Both strengths are 0..1. */
export const FilmLook: React.FC<{ vignette?: number; grain?: number; frame?: number }> = ({ vignette = 0.5, grain = 0.04, frame }) => {
  const cur = useCurrentFrame(), f = frame ?? cur, r = rng(f * 7 + 3);
  return (
    <>
      {vignette > 0 && <AbsoluteFill style={{ pointerEvents: 'none', background: `radial-gradient(ellipse 78% 82% at 50% 48%, rgba(6,3,1,0) 42%, rgba(6,3,1,${0.32 * vignette}) 68%, rgba(6,3,1,${0.72 * vignette}) 88%, rgba(6,3,1,${0.94 * vignette}) 100%)` }} />}
      {grain > 0 && <AbsoluteFill style={{ pointerEvents: 'none', backgroundImage: `url(${grainTile()})`, backgroundSize: '384px 384px', backgroundPosition: `${Math.floor(r() * 384)}px ${Math.floor(r() * 384)}px`, mixBlendMode: 'overlay', opacity: grain * 2.2 }} />}
    </>
  );
};

// ── surroundings for reflections (tiny HDR panoramas, cached) ────────────────────────────────────────────────────────
export type EnvKind = 'lamp' | 'day' | 'none';
const envCache = new Map<string, THREE.DataTexture>();
function envTexture(kind: 'lamp' | 'day'): THREE.DataTexture {
  const hit = envCache.get(kind);
  if (hit) return hit;
  const W = 128, H = 64, data = new Uint16Array(W * H * 4), n = (x: number, y: number, z: number): V3 => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
  const lobe = (d: V3, c: V3, s: number) => Math.exp((d[0] * c[0] + d[1] * c[1] + d[2] * c[2] - 1) / s);
  const key = n(0.5, 0.28, 0.82), side = n(-0.85, 0.1, -0.2), back = n(0.3, 0.2, -0.9), sun = n(0.45, 0.72, 0.52);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const lat = ((j + 0.5) / H - 0.5) * Math.PI, lon = ((i + 0.5) / W - 0.5) * 2 * Math.PI;
    const d: V3 = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
    let r: number, g: number, b: number;
    if (kind === 'lamp') {
      const fl = Math.max(0, -d[1]), fr = 0.18 * Math.max(0, d[2]), k1 = lobe(d, key, 0.003), k2 = lobe(d, key, 0.09), s1 = lobe(d, side, 0.16), s2 = lobe(d, back, 0.1);
      r = 0.02 + fr + 0.09 * fl + 26 * k1 + 1.7 * k2 + 0.55 * s1 + 0.3 * s2;
      g = 0.015 + 0.68 * fr + 0.057 * fl + 16 * k1 + 1.06 * k2 + 0.34 * s1 + 0.19 * s2;
      b = 0.011 + 0.4 * fr + 0.03 * fl + 7.5 * k1 + 0.55 * k2 + 0.18 * s1 + 0.11 * s2;
    } else {
      const up = Math.max(0, d[1]), dn = Math.max(0, -d[1]), hz = Math.pow(1 - Math.abs(d[1]), 6), s1 = lobe(d, sun, 0.002), s2 = lobe(d, sun, 0.12);
      r = d[1] > 0 ? mix(0.75, 0.2, Math.sqrt(up)) : mix(0.5, 0.3, dn);
      g = d[1] > 0 ? mix(0.82, 0.38, Math.sqrt(up)) : mix(0.42, 0.24, dn);
      b = d[1] > 0 ? mix(0.92, 0.78, Math.sqrt(up)) : mix(0.33, 0.17, dn);
      r += 0.25 * hz + 40 * s1 + 0.7 * s2; g += 0.24 * hz + 37 * s1 + 0.62 * s2; b += 0.2 * hz + 31 * s1 + 0.45 * s2;
    }
    const o = (j * W + i) * 4;
    data[o] = THREE.DataUtils.toHalfFloat(r); data[o + 1] = THREE.DataUtils.toHalfFloat(g); data[o + 2] = THREE.DataUtils.toHalfFloat(b); data[o + 3] = THREE.DataUtils.toHalfFloat(1);
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  envCache.set(kind, t);
  return t;
}

// ── Stage3D ──────────────────────────────────────────────────────────────────────────────────────────────────────────
export type Stage3DProps = {
  /** camera for this frame: position and aim in metres, fov in degrees (vertical, default 40), roll in degrees */
  cam: Cam;
  /** render scale: the canvas is 1920q x 1080q and is stretched to fill the frame (default 0.75) */
  q?: number;
  /** shadow maps on or off (default false). Lights still need castShadow, objects castShadow / receiveShadow. */
  shadows?: boolean;
  /** exposure before filmic tone mapping (default 1) */
  exposure?: number;
  /** background colour (default '#050302'); 'none' leaves the canvas transparent over whatever is behind it */
  bg?: string;
  /** fog [colour, near m, far m] */
  fog?: [string, number, number];
  /** surroundings that metals and polished stone reflect: 'lamp' (dark room, one warm flame; default), 'day', 'none' */
  env?: EnvKind;
  /** strength of those reflections and of the soft fill light they give (default 1) */
  envIntensity?: number;
  /** turns the surroundings about the vertical axis, degrees (moves the flame's reflection) */
  envRot?: number;
  /** vignette 0..1 (default 0.45) and film grain 0..1 (default 0.04) laid over the canvas */
  vignette?: number;
  grain?: number;
  style?: React.CSSProperties;
  children?: React.ReactNode;
};

const Rig: React.FC<{ cam: Cam; exposure: number; env: EnvKind; envIntensity: number; envRot: number }> = ({ cam, exposure, env, envIntensity, envRot }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera, gl = useThree((s) => s.gl), scene = useThree((s) => s.scene);
  // Set during render (not in an effect): ThreeCanvas draws the frame in an effect that runs before ours would.
  camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
  camera.up.set(0, 1, 0);
  camera.lookAt(cam.look[0], cam.look[1], cam.look[2]);
  if (cam.roll) camera.rotateZ(cam.roll * DEG);
  camera.fov = cam.fov ?? 40; camera.near = cam.near ?? 0.05; camera.far = cam.far ?? 150;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = exposure; gl.outputColorSpace = THREE.SRGBColorSpace;
  scene.environment = env === 'none' ? null : envTexture(env);
  scene.environmentIntensity = envIntensity;
  scene.environmentRotation.set(0, envRot * DEG, 0);
  return null;
};

/** The 3D stage: a canvas with filmic tone mapping whose camera is set from props on every frame. */
export const Stage3D: React.FC<Stage3DProps> = ({ cam, q = 0.75, shadows = false, exposure = 1, bg = '#050302', fog, env = 'lamp', envIntensity = 1, envRot = 0, vignette = 0.45, grain = 0.04, style, children }) => {
  const { width, height } = useVideoConfig();
  const w = Math.round(width * q), h = Math.round(height * q), clear = bg !== 'none';
  const dpr = typeof window === 'undefined' ? 1 : Math.min(1, window.devicePixelRatio || 1);
  return (
    <AbsoluteFill style={{ background: clear ? bg : undefined, ...style }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, transform: `scale(${width / w}, ${height / h})`, transformOrigin: '0 0' }}>
        <ThreeCanvas width={w} height={h} dpr={dpr} shadows={shadows ? 'percentage' : false} gl={{ antialias: true, alpha: !clear, powerPreference: 'high-performance' }}
          camera={{ fov: cam.fov ?? 40, near: cam.near ?? 0.05, far: cam.far ?? 150, position: cam.pos }}>
          <Rig cam={cam} exposure={exposure} env={env} envIntensity={envIntensity} envRot={envRot} />
          {clear && <color attach="background" args={[bg]} />}
          {fog && <fog attach="fog" args={fog} />}
          {children}
        </ThreeCanvas>
      </div>
      <FilmLook vignette={vignette} grain={grain} />
    </AbsoluteFill>
  );
};

// ── gallery: the material shelf ──────────────────────────────────────────────────────────────────────────────────────
const SHELF_LOW: MatName[] = ['stone', 'stoneFloor', 'stoneBlock', 'granite', 'plaster', 'chlorite', 'teak', 'paper', 'lac'];
const SHELF_HIGH: MatName[] = ['iron', 'rust', 'steel', 'silver', 'brass', 'gold', 'velvetYellow', 'velvetWhite', 'velvetRed'];

const Shelf: React.FC<{ shadows: boolean }> = ({ shadows }) => {
  const sample = (name: MatName, i: number, y: number, z: number) => {
    const x = (i - 4) * 0.33;
    return (
      <group key={name} position={[x, y, z]}>
        <Block size={[0.2, 0.08, 0.2]} mat={name} r={0.008} seed={i + 1} position={[0, 0.04, 0]} castShadow receiveShadow />
        <Ball radius={0.085} mat={name} position={[0, 0.165, 0]} rotation={[0, 0.6, 0]} castShadow receiveShadow />
        {!shadows && <ContactShadow pos={[0, 0, 0]} size={0.36} opacity={0.5} box />}
      </group>
    );
  };
  return (
    <>
      <Panel size={[4.2, 3.2]} mat="stone" position={[-1.3, 1.6, -0.75]} receiveShadow />
      <Panel size={[2.6, 3.2]} mat="plaster" position={[2.1, 1.6, -0.75]} receiveShadow />
      <Floor size={[7, 5]} mat="stoneFloor" position={[0, 0, 1.2]} receiveShadow />
      <Block size={[3.2, 0.05, 0.42]} mat="teak" r={0.004} position={[0, 0.7, -0.3]} castShadow receiveShadow />
      <Block size={[3.2, 0.05, 0.34]} mat="teak" r={0.004} seed={3} position={[0, 1.2, -0.5]} castShadow receiveShadow />
      {[-1.5, 0, 1.5].map((x, i) => <Block key={x} size={[0.06, 1.2, 0.3]} mat="teak" grain="y" r={0.004} seed={i + 5} position={[x, 0.6, -0.5]} castShadow receiveShadow />)}
      {SHELF_LOW.map((n, i) => sample(n, i, 0.725, -0.28))}
      {SHELF_HIGH.map((n, i) => sample(n, i, 1.225, -0.5))}
      {/* lamp stand */}
      <Cyl radius={[0.012, 0.016]} height={1.14} mat="iron" position={[0.16, 0.57, 0.75]} castShadow />
      <Cyl radius={[0.07, 0.11]} height={0.03} mat="iron" position={[0.16, 0.015, 0.75]} castShadow receiveShadow />
      <Cyl radius={[0.055, 0.03]} height={0.03} mat="brass" position={[0.16, 1.155, 0.75]} castShadow />
    </>
  );
};

const MaterialsShot: React.FC<{ t: number; day?: boolean; shadows?: boolean }> = ({ t, day = false, shadows = true }) => {
  const cam = handheld(camPath([
    { t: 0, pos: [-0.75, 1.18, 2.15], look: [-0.15, 0.98, -0.4], fov: 40 },
    { t: 4, pos: [0.1, 1.22, 1.95], look: [0.05, 0.99, -0.4] },
    { t: 8, pos: [0.85, 1.14, 2.1], look: [0.2, 0.98, -0.4], fov: 38 },
  ], t), t, 0.6);
  const lamp: V3 = [0.16, 1.22, 0.75];
  return (
    <Stage3D cam={cam} shadows={shadows} exposure={day ? 0.8 : 1.35} bg={day ? '#b9c8d6' : '#050302'} fog={day ? undefined : ['#050302', 4, 12]} env={day ? 'day' : 'lamp'} envIntensity={day ? 0.9 : 1}>
      {day ? <DayLight azimuth={35} elevation={46} castShadow={shadows} target={[0, 0.8, 0]} area={3} /> : <LampLight pos={lamp} t={t} castShadow={shadows} />}
      <Shelf shadows={shadows} />
      {!day && <Dust t={t} light={lamp} centre={[0, 1.1, 0.6]} size={[3.5, 2, 2.2]} />}
    </Stage3D>
  );
};

// Night court with a sweeping search light: checks SearchLight, Copies, fog, Dust and ContactShadow.
const PILLARS: Copy[] = [-3, -1, 1, 3].flatMap((x) => [-1, -4].map((z): Copy => ({ p: [x * 1.3, 1.6, z] })));
const CAPS: Copy[] = PILLARS.map((c): Copy => ({ p: [c.p[0], 3.3, c.p[2]] }));
const SearchShot: React.FC<{ t: number }> = ({ t }) => {
  const aim: V3 = [-6 + t * 1.1, 1.7, -6];
  return (
    <Stage3D cam={handheld(orbit([0, 1.6, -2.5], 8.6, 0.5, -10 + t * 2.2, 42), t)} shadows exposure={1.1} bg="#05070b" fog={['#05070b', 7, 26]} envIntensity={0.35}>
      <hemisphereLight args={['#33476b', '#120d08', 0.5]} />
      <Floor size={[24, 18]} mat="stoneFloor" position={[0, 0, 0]} receiveShadow />
      <Panel size={[24, 5]} mat="stone" position={[0, 2.5, -6]} receiveShadow />
      <Copies geometry={boxGeo(0.55, 3.2, 0.55, 'stoneBlock', { r: 0.03 })} material="stoneBlock" items={PILLARS} castShadow receiveShadow />
      <Copies geometry={boxGeo(0.85, 0.25, 0.85, 'stoneBlock', { r: 0.03 })} material="stoneBlock" items={CAPS} castShadow receiveShadow />
      {PILLARS.map((c, i) => <ContactShadow key={i} pos={[c.p[0], 0, c.p[2]]} size={1.3} box />)}
      <SearchLight pos={[4.6, 4.6, 1.2]} target={aim} angle={10} intensity={1.4} castShadow />
      <LampLight pos={[0, 0.5, 0.6]} t={t} intensity={0.6} flame={1.6} />
      <Dust t={t} centre={[0, 2, 0]} size={[9, 4, 7]} light={[0, 0.5, 0.6]} />
    </Stage3D>
  );
};

// Two stages mounted at once between 3 s and 5 s: checks cross-fades and shared materials.
const CrossfadeShot: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ background: '#000' }}>
    {t < 5 && <MaterialsShot t={t} />}
    {t >= 3 && <AbsoluteFill style={{ opacity: ss(3, 5, t) }}><SearchShot t={t - 3} /></AbsoluteFill>}
  </AbsoluteFill>
);

export const GALLERY_BASE: Record<string, React.FC<{ t: number }>> = {
  materials: ({ t }) => <MaterialsShot t={t} />,
  'materials-day': ({ t }) => <MaterialsShot t={t} day />,
  searchlight: SearchShot,
  crossfade: CrossfadeShot,
  'materials-noshadow': ({ t }) => <MaterialsShot t={t} shadows={false} />,
  'materials-day-noshadow': ({ t }) => <MaterialsShot t={t} day shadows={false} />,
};
