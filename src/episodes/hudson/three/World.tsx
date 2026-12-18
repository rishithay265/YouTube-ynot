import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { LAND, WATER, WATER_ISLES, toXZ, onLand, PLACES } from '../data';
import { COAST } from '../coast';

// Everything around the airplane, in world metres (x east, y up, z south; origin = ditching point).
// Light: 15 Jan 2009 ~15:27 EST in New York — low winter sun in the south-west (~16° up), broken cloud deck
// near 3,700 ft (NTSB §1.7), so the airplane flies just below the clouds.

export const SUN = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 15), THREE.MathUtils.degToRad(180 - 222)).normalize();
// setFromSphericalCoords(r, phi from +y, theta around y from +z): theta = 180° − azimuth puts the SW sun at (−x, +z).
export const SKY = { zenith: new THREE.Color('#5d7896'), horizon: new THREE.Color('#c9d0d6'), sun: new THREE.Color('#ffe2b8'), fog: new THREE.Color('#aeb8c2') };

const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------------- sky dome ----------------
const skyVert = `varying vec3 vDir; void main(){ vDir = normalize((modelMatrix*vec4(position,0.0)).xyz); gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.0); gl_Position.z = gl_Position.w; }`;
const skyFrag = `uniform vec3 zen; uniform vec3 hor; uniform vec3 sunC; uniform vec3 sunD; uniform vec3 below; varying vec3 vDir;
void main(){ vec3 d = normalize(vDir); float h = d.y;
  vec3 c = mix(hor, zen, pow(clamp(h,0.0,1.0), 0.55));
  if (h < 0.0) c = mix(hor, below, clamp(-h*6.0,0.0,1.0));
  float s = max(dot(d, sunD), 0.0);
  c += sunC * (pow(s, 900.0)*6.0 + pow(s, 24.0)*0.35 + pow(s, 4.0)*0.12);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const Sky: React.FC<{ dim?: number }> = ({ dim = 1 }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false,
    uniforms: { zen: { value: SKY.zenith.clone() }, hor: { value: SKY.horizon.clone() }, sunC: { value: SKY.sun.clone() }, sunD: { value: SUN.clone() }, below: { value: new THREE.Color('#7d8790') } },
  }), []);
  mat.uniforms.zen.value.copy(SKY.zenith).multiplyScalar(dim); mat.uniforms.hor.value.copy(SKY.horizon).multiplyScalar(dim);
  return <mesh material={mat} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[90000, 32, 16]} /></mesh>;
};

// Environment map for reflections, rendered once from the sky.
export function useEnvMap() {
  const gl = useThree((s) => s.gl);
  return useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const sc = new THREE.Scene();
    const mat = new THREE.ShaderMaterial({ vertexShader: skyVert.replace('gl_Position.z = gl_Position.w;', ''), fragmentShader: skyFrag.replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', ''), side: THREE.BackSide,
      uniforms: { zen: { value: SKY.zenith }, hor: { value: SKY.horizon }, sunC: { value: SKY.sun.clone().multiplyScalar(0.25) }, sunD: { value: SUN }, below: { value: new THREE.Color('#5a636b') } } });
    sc.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), mat));
    const rt = pm.fromScene(sc, 0, 0.1, 1000); pm.dispose();
    return rt.texture;
  }, [gl]);
}

// ---------------- cloud deck ----------------
function puffTexture(seed: number) {
  const S = 256, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d')!;
  for (let i = 0; i < 60; i++) {
    const a = rnd(seed * 31 + i) * Math.PI * 2, r = Math.sqrt(rnd(seed * 17 + i * 3)) * S * 0.3;
    const x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r * 0.5, R = S * (0.06 + rnd(seed + i * 7) * 0.12);
    const shade = Math.round(150 + 105 * (1 - (y / S)));  // lighter tops, grey bases
    const gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, `rgba(${shade},${shade},${shade + 4},0.5)`); gr.addColorStop(0.55, `rgba(${shade},${shade},${shade + 4},0.25)`); gr.addColorStop(1, `rgba(${shade},${shade},${shade},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const Clouds: React.FC<{ base?: number; count?: number; center: [number, number]; radius?: number; seed?: number; opacity?: number }> = ({ base = 1130, count = 180, center, radius = 9000, seed = 1, opacity = 1 }) => {
  const texs = useMemo(() => [1, 2, 3, 4].map(puffTexture), []);
  const items = useMemo(() => Array.from({ length: count }, (_, i) => {
    const a = rnd(seed * 1000 + i) * Math.PI * 2, r = Math.sqrt(rnd(seed * 2000 + i * 3)) * radius;
    // broken layer: skip a few holes so the sun breaks through
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: base + rnd(i * 5 + seed) * 160, s: 500 + rnd(i * 11) * 900, tex: i % 4, shade: 0.78 + rnd(i * 13) * 0.2 };
  }), [count, radius, base, seed]);
  return (
    <group position={[center[0], 0, center[1]]}>
      {items.map((it, i) => (
        <sprite key={i} position={[it.x, it.y, it.z]} scale={[it.s * 1.6, it.s * 0.55, 1]} renderOrder={2}>
          <spriteMaterial map={texs[it.tex]} color={new THREE.Color(it.shade, it.shade, it.shade * 1.02)} transparent depthWrite={false} opacity={0.9 * opacity} fog />
        </sprite>
      ))}
    </group>
  );
};

// ---------------- ground: land texture + buildings ----------------
const GRID_ANG: Record<string, number> = { 'New York': 0.51, Bronx: 0.08, Queens: 0.72, Kings: 0.32, Hudson: 0.47, Bergen: 0.3, Essex: 0.15, Passaic: 0.2, Union: 0.6, Westchester: 0.1, Richmond: 0.4, Nassau: 0.0 };
const B = { lat0: 40.68, lat1: 40.93, lon0: -74.2, lon1: -73.75 };
export function landTexture() {
  const W = 4096, H = Math.round(W * ((B.lat1 - B.lat0) * 111000) / ((B.lon1 - B.lon0) * 84300));
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!;
  const px = (lat: number, lon: number): [number, number] => [((lon - B.lon0) / (B.lon1 - B.lon0)) * W, ((B.lat1 - lat) / (B.lat1 - B.lat0)) * H];
  g.clearRect(0, 0, W, H);
  g.save(); g.beginPath();
  for (const poly of LAND) { poly.forEach(([la, lo], i) => { const [x, y] = px(la, lo); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); }
  g.clip();
  g.fillStyle = '#76716b'; g.fillRect(0, 0, W, H);
  // city blocks: per county, a street grid at that borough's orientation; each block gets its own roof tone, so the
  // fabric reads as streets and blocks (not noise). Cells ≈ Manhattan 80 m × 240 m, elsewhere ≈ 90 m × 150 m.
  const mpp = ((B.lon1 - B.lon0) * 84300) / W; // metres per pixel
  const ANG = GRID_ANG;
  COAST.forEach((ring, ri) => {
    const pts = ring.ring.map(([la, lo]) => px(la, lo));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.max(0, Math.min(...xs)), x1 = Math.min(W, Math.max(...xs)), y0 = Math.max(0, Math.min(...ys)), y1 = Math.min(H, Math.max(...ys));
    if (x1 - x0 < 8 || y1 - y0 < 8) return;
    g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    const man = ring.name === 'New York';
    const bw = (man ? 240 : 150) / mpp, bh = (man ? 80 : 90) / mpp, st = (man ? 22 : 16) / mpp; // block w/h and street width (px)
    const ang = ANG[ring.name] ?? 0.2, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 20;
    g.translate(cx, cy); g.rotate(ang);
    g.fillStyle = 'rgb(92,90,88)'; g.fillRect(-R, -R, 2 * R, 2 * R); // asphalt
    let k = 0;
    for (let y = -R; y < R; y += bh + st) for (let x = -R; x < R; x += bw + st) {
      k++;
      // each block = a row of lots (2-6 across, 2 deep) with their own roof tone; a few blocks are open space
      const r1 = rnd(ri * 7919 + k * 1.618), base = 102 + r1 * 16;
      if (r1 > 0.965) { g.fillStyle = 'rgb(108,104,92)'; g.fillRect(x, y, bw, bh); continue; } // lot / schoolyard
      const nx = 2 + Math.floor(rnd(k * 3.1 + ri) * 5), ny = 2, lw = bw / nx, lh = bh / ny;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const r2 = rnd(k * 13.7 + i * 3.3 + j * 7.1 + ri), v = base - 8 + r2 * 17, warm = (rnd(k * 5.3 + i) - 0.4) * 9;
        g.fillStyle = `rgb(${(v + warm) | 0},${(v + 1) | 0},${(v - 5 - warm * 0.5) | 0})`;
        g.fillRect(x + i * lw + 0.25, y + j * lh + 0.25, lw - 0.5, lh - 0.5);
      }
    }
    g.restore();
  });
  // large-scale tone variation over the blocks (neighbourhoods, rail yards, shadows of hills)
  g.save(); g.globalAlpha = 0.35;
  for (let i = 0; i < 500; i++) {
    const x = rnd(i * 5.1 + 0.3) * W, y = rnd(i * 6.3 + 0.7) * H, R = 50 + rnd(i * 2.2) * 220, v = 70 + rnd(i * 8.8) * 90;
    const gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, `rgba(${v + 8},${v + 4},${v - 4},0.55)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = gr; g.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  g.restore();
  // cut the rivers and bays back out (even-odd keeps islands that sit inside them)
  g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath();
  for (const poly of [...WATER, ...WATER_ISLES]) { poly.forEach(([la, lo], i) => { const [x, y] = px(la, lo); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); }
  g.fill('evenodd'); g.restore();
  // winter parks (dull olive-brown): Central Park, Van Cortlandt, Bronx Park, Pelham Bay, Inwood/Fort Tryon
  const park = (pts: [number, number][]) => { g.beginPath(); pts.forEach(([la, lo], i) => { const [x, y] = px(la, lo); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fillStyle = '#6d6a55'; g.fill(); };
  park([[40.8003, -73.9580], [40.7968, -73.9493], [40.7644, -73.9730], [40.7681, -73.9819]]);
  park([[40.900, -73.900], [40.900, -73.876], [40.885, -73.876], [40.885, -73.900]]);
  park([[40.865, -73.882], [40.865, -73.868], [40.845, -73.870], [40.845, -73.882]]);
  park([[40.880, -73.830], [40.880, -73.790], [40.850, -73.795], [40.850, -73.825]]);
  park([[40.873, -73.928], [40.860, -73.930], [40.860, -73.936], [40.873, -73.932]]);
  // airports: LaGuardia (apron + runways 4/22 and 13/31), Teterboro
  const strip = (a: { lat: number; lon: number }, b: { lat: number; lon: number }, w: number, col: string) => {
    const [x1, y1] = px(a.lat, a.lon), [x2, y2] = px(b.lat, b.lon); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  };
  park([[40.7790, -73.8880], [40.7700, -73.8800], [40.7700, -73.8640], [40.7820, -73.8620], [40.7860, -73.8760]]);
  g.fillStyle = '#7b7c7e';
  strip(PLACES.RWY4_START, PLACES.RWY4_END, 7, '#3c3e41');
  strip({ lat: 40.7822, lon: -73.8805 }, { lat: 40.7716, lon: -73.8579 }, 7, '#3c3e41');
  strip({ lat: 40.8435, lon: -74.0626 }, { lat: 40.8590, lon: -74.0600 }, 5, '#3c3e41');
  strip({ lat: 40.8470, lon: -74.0700 }, { lat: 40.8530, lon: -74.0560 }, 5, '#3c3e41');
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true;
  return { t, W: (B.lon1 - B.lon0) * 84300, H: (B.lat1 - B.lat0) * 111000 };
}

function buildingHeight(lat: number, lon: number, r: number) {
  const d = (a: number, b: number, s: number) => Math.exp(-(((lat - a) * 111) ** 2 + ((lon - b) * 84.3) ** 2) / (s * s));
  const midtown = d(40.755, -73.984, 1.4), downtown = d(40.709, -74.011, 0.9), jc = d(40.718, -74.035, 0.7), fortlee = d(40.851, -73.97, 0.6);
  const inManhattan = onLandMan(lat, lon);
  let h = 6 + r * r * 16; // outer boroughs and NJ: mostly low-rise
  if (inManhattan) h = 22 + r * 45;
  h += (midtown * 260 + downtown * 240) * Math.pow(r, 1.6) + jc * 150 * r * r + fortlee * 90 * r * r;
  return h;
}
import { MANHATTAN, pointInPoly } from '../data';
const onLandMan = (la: number, lo: number) => pointInPoly(la, lo, MANHATTAN);
// street-grid angle of the county a point is in (same table as the ground texture), so towers line up with streets
const gridAngle = (la: number, lo: number) => { const c = COAST.find((r) => pointInPoly(la, lo, r.ring)); return c ? (GRID_ANG[c.name] ?? 0.2) : 0.2; };

// Ground = the land texture on a plane + instanced buildings. Three passes of buildings:
//  1. mid- and high-rise anywhere around the focus (the low-rise fabric lives in the texture);
//  2. low-rise boxes close to the focus, so the city has relief and parallax up close instead of a flat print;
//  3. a dense Manhattan pass (whole island) so the skyline reads as layers of towers from the river.
// Towers above ~90 m get a stepped crown (setback), a common silhouette in the 2009 skyline.
const GROUND_DETAIL = (sh: THREE.WebGLProgramParametersWithUniforms) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGw;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vGw;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`)
    .replace('#include <map_fragment>', `#include <map_fragment>
  { // break up the texture up close: roof-scale speckle, lot-scale tone and a hint of street shadow
    float dc = length(cameraPosition - vGw), near = clamp(1.0 - dc/4500.0, 0.0, 1.0);
    float n1 = vn(vGw.xz/7.0), n2 = vn(vGw.xz/31.0), n3 = vn(vGw.xz/170.0);
    float k = 1.0 + near*((n1-0.5)*0.32 + (n2-0.5)*0.22) + (n3-0.5)*0.16;
    diffuseColor.rgb *= k;
  }`);
};
export const Ground: React.FC<{ focus: [number, number]; radius?: number; low?: boolean }> = ({ focus, radius = 9000, low = false }) => {
  const land = useMemo(landTexture, []);
  const [cx, cz] = toXZ((B.lat0 + B.lat1) / 2, (B.lon0 + B.lon1) / 2);
  const groundMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: land.t, transparent: true, alphaTest: 0.5, roughness: 0.95, metalness: 0 });
    m.onBeforeCompile = GROUND_DETAIL; return m;
  }, [land]);
  const meshes = useMemo(() => {
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72, metalness: 0.12, envMapIntensity: 0.6 });
    mat.onBeforeCompile = (sh) => { // floors and window columns from world position (no UV stretching on scaled boxes)
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vNw;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; vNw = normalize(mat3(modelMatrix * instanceMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vNw;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float side = 1.0 - step(0.6, abs(vNw.y));
          float fl = step(0.38, fract(vWp.y / 3.6));
          float col = step(0.35, fract((abs(vNw.x) > 0.5 ? vWp.z : vWp.x) / 3.1));
          float lit = step(0.93, fract(sin(dot(floor(vec2((abs(vNw.x) > 0.5 ? vWp.z : vWp.x) / 3.1, vWp.y / 3.6)), vec2(12.9898, 78.233))) * 43758.5453));
          float win = side * fl * col;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.42 + vec3(0.02, 0.03, 0.05) + lit * vec3(0.25, 0.22, 0.16), win * 0.78);
          diffuseColor.rgb *= mix(1.0, 1.22, 1.0 - side);
          diffuseColor.rgb *= 0.9 + 0.1 * smoothstep(0.0, 60.0, vWp.y);`);
    };
    const N = low ? 24000 : 19000;
    const mesh = new THREE.InstancedMesh(geo, mat, N);
    const m = new THREE.Matrix4(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    let n = 0;
    const put = (x: number, z: number, w: number, h: number, d: number, ang: number, i: number, crown: boolean) => {
      if (n >= N) return;
      const qq = new THREE.Quaternion().setFromAxisAngle(up, ang);
      m.compose(new THREE.Vector3(x, 0, z), qq, new THREE.Vector3(w, h, d)); mesh.setMatrixAt(n, m);
      const v = (h < 30 ? 0.2 : 0.17) + rnd(i * 13) * (h < 30 ? 0.12 : 0.22), kind = rnd(i * 17);
      if (kind < 0.35) col.setRGB(v * 1.12, v * 0.93, v * 0.83); // brick, weathered
      else if (kind < 0.75 || h < 30) col.setRGB(v * 1.03, v * 1.0, v * 0.95); // stone / concrete / tar roofs
      else col.setRGB(v * 0.86, v * 0.93, v * 1.02); // glass
      if (h > 120) col.setRGB(v * 0.84, v * 0.9, v * 1.0);
      mesh.setColorAt(n, col); n++;
      if (crown && h > 90 && n < N) { // stepped crown
        const k = 0.55 + rnd(i * 23) * 0.25, ch = h * (0.1 + rnd(i * 29) * 0.18);
        m.compose(new THREE.Vector3(x, h, z), qq, new THREE.Vector3(w * k, ch, d * k)); mesh.setMatrixAt(n, m); mesh.setColorAt(n, col); n++;
      }
    };
    const sample = (i: number, x: number, z: number, lowRise: boolean) => {
      const lat = 40.77 - z / 111000, lon = -74.004 + x / 84300;
      if (!onLand(lat, lon)) return;
      const rr = rnd(i * 5.3), h = buildingHeight(lat, lon, rr), man = onLandMan(lat, lon);
      if (lowRise) { if (h > (man ? 17 : 26)) return; }
      else if (h < (man ? 17 : 26)) return;
      const big = h > 60, w = (big ? 22 : lowRise ? 9 : 10) + rnd(i * 7.1) * (big ? 24 : 16), dpt = (big ? 22 : lowRise ? 9 : 10) + rnd(i * 9.7) * (big ? 24 : 16);
      put(x, z, w, lowRise ? Math.max(5, h * 0.75) : h, dpt, -gridAngle(lat, lon), i, true);
    };
    // 1. mid/high-rise around the focus
    for (let i = 0; i < 70000 && n < N * 0.55; i++) {
      const a = rnd(i * 1.37) * Math.PI * 2, r = Math.pow(rnd(i * 2.71), 0.75) * radius;
      sample(i, focus[0] + Math.cos(a) * r, focus[1] + Math.sin(a) * r, false);
    }
    // 2. low-rise relief near the focus
    for (let i = 0; i < 40000 && n < N * 0.8; i++) {
      const a = rnd(i * 3.17 + 9) * Math.PI * 2, r = Math.pow(rnd(i * 4.91 + 3), 0.6) * 2600;
      sample(100000 + i, focus[0] + Math.cos(a) * r, focus[1] + Math.sin(a) * r, true);
    }
    // 3. Manhattan, the whole island (the skyline seen from the river)
    const [mx0, mz0] = toXZ(40.70, -74.02), [mx1, mz1] = toXZ(40.88, -73.91);
    for (let i = 0; i < 60000 && n < N; i++) {
      const x = mx0 + rnd(i * 6.13 + 1) * (mx1 - mx0), z = mz1 + rnd(i * 7.29 + 2) * (mz0 - mz1);
      const lat = 40.77 - z / 111000, lon = -74.004 + x / 84300;
      if (!onLandMan(lat, lon)) continue;
      sample(200000 + i, x, z, false);
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return mesh;
  }, [focus[0], focus[1], radius, low]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 1.2, cz]} renderOrder={0} material={groundMat}>
        <planeGeometry args={[land.W, land.H]} />
      </mesh>
      <primitive object={meshes} />
    </group>
  );
};

// ---------------- water ----------------
const waterVert = `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const waterFrag = `uniform float time; uniform vec3 sunD; uniform vec3 zen; uniform vec3 hor; uniform vec3 deep; uniform vec3 fogC; uniform float fogFar; uniform float fogDen; varying vec3 vW;
float hz(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hz(i), hz(i+vec2(1,0)), f.x), mix(hz(i+vec2(0,1)), hz(i+vec2(1,1)), f.x), f.y); }
vec2 wv(vec2 p, vec2 d, float f, float sp, float a){ float ph = dot(p,d)*f + time*sp; return d * (cos(ph)*a*f); }
void main(){
  vec2 p = vW.xz; vec2 g = vec2(0.0);
  float dc = length(cameraPosition - vW); float f1 = clamp(1.0 - dc/3500.0, 0.0, 1.0), f2 = clamp(1.0 - dc/1200.0, 0.0, 1.0), f3 = clamp(1.0 - dc/450.0, 0.0, 1.0); // fade small waves with distance (no moiré)
  g += wv(p, normalize(vec2(1.0,0.35)), 0.11, 1.3, 0.30);
  g += wv(p, normalize(vec2(-0.4,1.0)), 0.19, 1.9, 0.20);
  g += wv(p, normalize(vec2(0.8,-0.6)), 0.37, 2.7, 0.09) * f1;
  g += wv(p, normalize(vec2(-0.9,-0.45)), 0.61, 3.3, 0.05) * f1;
  g += wv(p, normalize(vec2(0.2,0.98)), 0.97, 4.1, 0.03) * f2;
  g += wv(p, normalize(vec2(-0.7,0.7)), 1.53, 5.0, 0.016) * f2;
  g += wv(p, normalize(vec2(0.95,0.3)), 2.41, 6.1, 0.010) * f3;
  g += wv(p, normalize(vec2(-0.2,-0.98)), 3.70, 7.3, 0.006) * f3;
  // irregular chop: gradients of value noise at two scales, drifting with the wind (breaks the regular bands)
  vec2 q1 = p/4.0 + vec2(time*0.35, time*0.12), q2 = p/11.0 - vec2(time*0.18, -time*0.07);
  float e = 0.35;
  g += vec2(vnz(q1+vec2(e,0.0)) - vnz(q1-vec2(e,0.0)), vnz(q1+vec2(0.0,e)) - vnz(q1-vec2(0.0,e))) * 0.16 * f2;
  g += vec2(vnz(q2+vec2(e,0.0)) - vnz(q2-vec2(e,0.0)), vnz(q2+vec2(0.0,e)) - vnz(q2-vec2(0.0,e))) * 0.22 * f1;
  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 v = normalize(cameraPosition - vW); float dist = length(cameraPosition - vW);
  n = normalize(mix(n, vec3(0.0,1.0,0.0), clamp(dist/6000.0, 0.0, 0.85)));
  float fr = 0.02 + 0.98*pow(1.0 - max(dot(n,v),0.0), 5.0);
  vec3 r = reflect(-v, n); r.y = abs(r.y);
  vec3 sky = mix(hor, zen, pow(clamp(r.y,0.0,1.0),0.55));
  vec3 c = mix(deep, sky, fr);
  float sp = pow(max(dot(r, sunD), 0.0), 900.0); c += vec3(1.0,0.9,0.75) * sp * 4.0 * (0.4 + fr);
  float f = clamp(dist / fogFar, 0.0, 1.0); c = mix(c, fogC, max(f*f*0.9, 1.0 - exp(-pow(dist*fogDen, 2.0))));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const Water: React.FC<{ time: number; center: [number, number]; size?: number; fogDen?: number; fogColor?: THREE.Color }> = ({ time, center, size = 60000, fogDen = 0, fogColor }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: waterVert, fragmentShader: waterFrag,
    uniforms: { time: { value: 0 }, sunD: { value: SUN }, zen: { value: SKY.zenith.clone().multiplyScalar(0.85) }, hor: { value: SKY.horizon.clone().multiplyScalar(0.8) }, deep: { value: new THREE.Color('#43453e') }, fogC: { value: SKY.fog }, fogFar: { value: 16000 }, fogDen: { value: 0 } },
  }), []);
  mat.uniforms.time.value = time; mat.uniforms.fogDen.value = fogDen; mat.uniforms.fogC.value = fogColor ?? SKY.fog;
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[center[0], 0, center[1]]} material={mat}><planeGeometry args={[size, size, 1, 1]} /></mesh>;
};

// ---------------- George Washington Bridge (simplified) ----------------
export const Bridge: React.FC = () => {
  const [ex, ez] = toXZ(40.8514, -73.9470), [wx, wz] = toXZ(40.8530, -73.9625);
  const mid = new THREE.Vector3((ex + wx) / 2, 0, (ez + wz) / 2), dir = new THREE.Vector3(wx - ex, 0, wz - ez);
  const len = dir.length(), ang = Math.atan2(-(wz - ez), wx - ex);
  const span = 1067, tH = 184, deck = 65;
  const cable = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) { const u = i / 60, x = -span / 2 + u * span; pts.push(new THREE.Vector3(x, deck + 8 + (tH - deck - 8) * Math.pow((2 * u - 1), 2), 0)); }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);
  const steel = '#8c9196';
  return (
    <group position={mid} rotation={[0, ang, 0]}>
      <mesh position={[0, deck, 0]}><boxGeometry args={[len, 8, 36]} /><meshStandardMaterial color="#6f7378" roughness={0.7} metalness={0.3} /></mesh>
      {[-span / 2, span / 2].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {[-14, 14].map((z) => <mesh key={z} position={[0, tH / 2, z]}><boxGeometry args={[10, tH, 6]} /><meshStandardMaterial color={steel} roughness={0.6} metalness={0.4} /></mesh>)}
          {[60, 120, tH - 4].map((y) => <mesh key={y} position={[0, y, 0]}><boxGeometry args={[8, 5, 34]} /><meshStandardMaterial color={steel} /></mesh>)}
        </group>
      ))}
      {[-15, 15].map((z) => <lineSegments key={z} position={[0, 0, z]} geometry={cable}><lineBasicMaterial color="#5d6166" /></lineSegments>)}
    </group>
  );
};

// ---------------- Canada geese ----------------
// Real size: body ~0.9 m long, wingspan ~1.6 m (the airliner spans 34 m). Brown-grey body, black neck and head, white
// chin strap. Each wing is two tapered panels (arm and hand) that fold through a ~3 Hz beat; two faint copies of the
// wing either side of the current phase read as motion blur.
function wingShape(len: number, root: number, tip: number, sweep: number) {
  const sh = new THREE.Shape();
  sh.moveTo(0, -root * 0.35); sh.lineTo(len, -tip * 0.3 + sweep); sh.lineTo(len * 1.02, tip * 0.5 + sweep);
  sh.quadraticCurveTo(len * 0.6, root * 0.75 + sweep * 0.5, 0, root * 0.65);
  const g = new THREE.ShapeGeometry(sh, 6); g.rotateX(Math.PI / 2); // shape x → span (x), shape y → chord (z)
  return g;
}
const GOOSE_MAT = {
  body: new THREE.MeshStandardMaterial({ color: '#6b5f55', roughness: 0.95 }),
  dark: new THREE.MeshStandardMaterial({ color: '#141312', roughness: 0.9 }),
  white: new THREE.MeshStandardMaterial({ color: '#e6e3dc', roughness: 0.9 }),
  wing: new THREE.MeshStandardMaterial({ color: '#5a4f46', roughness: 0.95, side: THREE.DoubleSide }),
  hand: new THREE.MeshStandardMaterial({ color: '#2f2a26', roughness: 0.95, side: THREE.DoubleSide }),
  ghost: new THREE.MeshStandardMaterial({ color: '#4a423b', roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.28, depthWrite: false }),
};
const GOOSE_GEO = { arm: wingShape(0.36, 0.30, 0.26, 0.02), hand: wingShape(0.42, 0.26, 0.10, 0.10) };
const GooseWing: React.FC<{ sd: 1 | -1; flap: number; fold: number; mat: THREE.Material; mat2: THREE.Material }> = ({ sd, flap, fold, mat, mat2 }) => (
  <group position={[sd * 0.09, 0.03, -0.06]} rotation={[0, 0, sd * flap]} scale={[sd, 1, 1]}>
    <mesh geometry={GOOSE_GEO.arm} material={mat} />
    <group position={[0.36, 0, 0.01]} rotation={[0, 0, flap * fold]}>
      <mesh geometry={GOOSE_GEO.hand} material={mat2} />
    </group>
  </group>
);
export const Goose: React.FC<{ phase: number; scale?: number; blur?: boolean }> = ({ phase, scale = 1, blur = true }) => {
  const fl = (ph: number) => Math.sin(ph) * 0.75 + 0.1;
  const flap = fl(phase), fold = 0.55 + 0.35 * Math.cos(phase);
  return (
    <group scale={scale}>
      <mesh scale={[0.13, 0.12, 0.34]} material={GOOSE_MAT.body}><sphereGeometry args={[1, 12, 8]} /></mesh>
      <mesh position={[0, -0.02, 0.25]} scale={[0.1, 0.08, 0.16]} material={GOOSE_MAT.white}><sphereGeometry args={[1, 8, 6]} /></mesh>
      <mesh position={[0, 0.03, -0.44]} rotation={[-1.42, 0, 0]} material={GOOSE_MAT.dark}><cylinderGeometry args={[0.028, 0.045, 0.34, 8]} /></mesh>
      <mesh position={[0, 0.05, -0.64]} scale={[0.04, 0.045, 0.08]} material={GOOSE_MAT.dark}><sphereGeometry args={[1, 10, 8]} /></mesh>
      <mesh position={[0, 0.035, -0.63]} scale={[0.043, 0.028, 0.035]} material={GOOSE_MAT.white}><sphereGeometry args={[1, 8, 6]} /></mesh>
      <mesh position={[0, 0.0, 0.4]} scale={[0.07, 0.025, 0.1]} material={GOOSE_MAT.dark}><sphereGeometry args={[1, 8, 6]} /></mesh>
      {([1, -1] as const).map((sd) => <GooseWing key={sd} sd={sd} flap={flap} fold={fold} mat={GOOSE_MAT.wing} mat2={GOOSE_MAT.hand} />)}
      {blur && ([1, -1] as const).flatMap((sd) => [-0.45, 0.45].map((d) => (
        <GooseWing key={sd + '' + d} sd={sd} flap={fl(phase + d)} fold={0.55 + 0.35 * Math.cos(phase + d)} mat={GOOSE_MAT.ghost} mat2={GOOSE_MAT.ghost} />
      )))}
    </group>
  );
};

// ---------------- spray / mist particles ----------------
// A soft, clumpy spray puff (several overlapping blobs), so a few hundred particles read as water mist, not dots.
// Point sprites ignore the lens: gl_PointSize does not shrink with a narrower fov. Scale by the zoom relative to 40°
// so a puff keeps its size in metres on long-lens shots.
export function usePtScale() {
  const { camera } = useThree();
  const fov = (camera as THREE.PerspectiveCamera).fov || 40;
  return Math.tan((20 * Math.PI) / 180) / Math.tan((fov * Math.PI) / 360);
}
function dotTexture() {
  const S = 128, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d')!;
  for (let i = 0; i < 14; i++) {
    const a = rnd(i * 3.7) * Math.PI * 2, r = Math.sqrt(rnd(i * 5.1)) * S * 0.22;
    const x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r, R = S * (0.12 + rnd(i * 9.3) * 0.16);
    const gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }
  g.globalCompositeOperation = 'destination-in';
  const m = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.6, 'rgba(0,0,0,0.8)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = m; g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); return t;
}
// Particles thrown from a set of emitters (local points moving with the aircraft) starting at t0. Deterministic in t.
export const Spray: React.FC<{ t: number; emit: (te: number) => { p: THREE.Vector3; v: THREE.Vector3; rate: number }[]; n?: number; size?: number; color?: string; opacity?: number; life?: number; front?: number }> = ({ t, emit, n = 2400, size = 2.2, color = '#eef3f6', opacity = 0.75, life = 3.2, front = 1 }) => {
  const tex = useMemo(dotTexture, []);
  const k = usePtScale();
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); return g; }, [n]);
  const arr = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const birth = Math.pow(i / n, front) * 6.0; // born over the first 6 s (front > 1 = most of them early)
    const age = t - birth;
    if (age < 0 || age > life) { arr.setXYZ(i, 0, -1000, 0); continue; }
    const ems = emit(birth); const e = ems[i % ems.length];
    if (!e || rnd(i * 3.1) > e.rate) { arr.setXYZ(i, 0, -1000, 0); continue; }
    const jx = (rnd(i * 1.7) - 0.5) * 2, jy = rnd(i * 2.3), jz = (rnd(i * 4.1) - 0.5) * 2;
    const vx = e.v.x + jx * 9, vy = e.v.y * (0.4 + jy), vz = e.v.z + jz * 9;
    const drag = Math.exp(-age * 0.9);
    const x = e.p.x + (vx * (1 - drag)) / 0.9, z = e.p.z + (vz * (1 - drag)) / 0.9, y = Math.max(0.2, e.p.y + vy * age - 4.9 * age * age);
    arr.setXYZ(i, x, y, z);
  }
  arr.needsUpdate = true;
  return <points geometry={geo} frustumCulled={false}><pointsMaterial map={tex} size={size * k} sizeAttenuation transparent depthWrite={false} opacity={opacity} color={color} /></points>;
};
