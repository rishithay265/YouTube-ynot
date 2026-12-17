// Shared data for the Hudson film: a local metric frame, Census shorelines, and the flight profile.
// Sources: NTSB/AAR-10/03 (see research/hudson/SOURCES.md). Values marked APPROX are interpolations for animation
// only; they are never printed as facts on screen.

export const ORIGIN = { lat: 40.77, lon: -74.004 }; // ditching point, Hudson River off W 48th St / Port Imperial
const KX = 84300, KZ = 111000; // metres per degree at this latitude

// World metres: x = east, z = south (three.js: north is −z), y = up.
export const toXZ = (lat: number, lon: number): [number, number] => [(lon - ORIGIN.lon) * KX, -(lat - ORIGIN.lat) * KZ];

// ---- shorelines (lat, lon): US Census Bureau cartographic county boundaries (1:500k, clipped to the shoreline),
// cropped to the harbour area, with the big rivers and bays cut back out using TIGER/Line area-water polygons, by
// research/hudson/build_coast.py (see coast.ts) ----
import { COAST, WATER, WATER_ISLES } from './coast';
export { WATER, WATER_ISLES };
type LL = [number, number];
export const LAND: LL[][] = COAST.map((c) => c.ring);
// Manhattan island = the largest New York County ring
export const MANHATTAN: LL[] = COAST.filter((c) => c.geoid === '36061').sort((a, b) => b.ring.length - a.ring.length)[0].ring;

export const PLACES = {
  LGA: { lat: 40.7769, lon: -73.874, name: 'LaGuardia' },
  TEB: { lat: 40.8501, lon: -74.0608, name: 'Teterboro' },
  EWR: { lat: 40.6895, lon: -74.1745, name: 'Newark' },
  GWB: { lat: 40.8517, lon: -73.9527, name: 'George Washington Bridge' },
  DITCH: { lat: 40.77, lon: -74.004, name: 'Ditching' },
  RWY4_START: { lat: 40.7694, lon: -73.8846 },
  RWY4_END: { lat: 40.7858, lon: -73.8716 },
  TEB_RWY1: { lat: 40.8435, lon: -74.0626 },
};

export function pointInPoly(lat: number, lon: number, poly: LL[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i], [yj, xj] = poly[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const bbox = (r: LL[]) => { let a = 90, b = -90, c = 180, d = -180; for (const [la, lo] of r) { a = Math.min(a, la); b = Math.max(b, la); c = Math.min(c, lo); d = Math.max(d, lo); } return [a, b, c, d] as const; };
const index = (rings: LL[][]) => rings.map((r) => ({ r, b: bbox(r) }));
const IL = index(LAND), IW = index(WATER as LL[][]), II = index(WATER_ISLES as LL[][]);
const inAny = (ix: ReturnType<typeof index>, la: number, lo: number) => ix.some(({ r, b }) => la >= b[0] && la <= b[1] && lo >= b[2] && lo <= b[3] && pointInPoly(la, lo, r));
export const onLand = (lat: number, lon: number) => inAny(IL, lat, lon) && (!inAny(IW, lat, lon) || inAny(II, lat, lon));

// ---- flight profile ----
// Clock: seconds after 15:24:00 EST. NTSB-sourced keys: takeoff clearance 15:24:54, thrust up 15:24:57,
// 700 ft at 15:25:51, ~2,500 ft at 15:27:01, strike 15:27:11 at 2,818 ft, peak ~3,060 ft / 185 kt at 15:27:30,
// 1,650 ft / 210 kt at 15:28:10, 1,200 ft at 15:29:00, 270 ft at 15:29:49, 200 ft at 15:30:00, 150 kt at 15:30:16,
// 100 ft at 15:30:36, touchdown 125 kt at 15:30:43. Track positions are APPROX (shape after NTSB Figure 1).
export const clk = (h: number, m: number, s: number) => (h - 15) * 3600 + (m - 24) * 60 + s;
export const T = {
  clearance: clk(15, 24, 54), thrust: clk(15, 24, 57), liftoff: clk(15, 25, 30), strike: clk(15, 27, 11),
  peak: clk(15, 27, 30), gwb: clk(15, 29, 8), flaps: clk(15, 29, 49), touchdown: clk(15, 30, 43),
};
type Key = { t: number; lat: number; lon: number; alt: number; kt: number; n1L: number; n1R: number };
const K = (t: number, lat: number, lon: number, alt: number, kt: number, n1L: number, n1R: number): Key => ({ t, lat, lon, alt, kt, n1L, n1R });
export const KEYS: Key[] = [
  K(clk(15, 24, 50), 40.7694, -73.8846, 21, 0, 20, 20),
  K(T.thrust, 40.7694, -73.8846, 21, 0, 22, 22),
  K(clk(15, 25, 10), 40.7730, -73.8818, 21, 90, 85, 85),
  K(T.liftoff, 40.7826, -73.8741, 40, 150, 85, 85),
  K(clk(15, 25, 51), 40.7960, -73.8630, 700, 180, 85, 85),
  K(clk(15, 26, 20), 40.8150, -73.8560, 1500, 205, 82, 82),
  K(clk(15, 26, 45), 40.8320, -73.8690, 2100, 212, 82, 82),
  K(clk(15, 27, 1), 40.8400, -73.8830, 2500, 215, 82, 82),
  K(T.strike, 40.8465, -73.8950, 2818, 215, 82, 82),
  K(clk(15, 27, 20), 40.8540, -73.9000, 2990, 200, 38, 18),
  K(T.peak, 40.8610, -73.9030, 3060, 185, 35, 15),
  K(clk(15, 27, 50), 40.8730, -73.9150, 2550, 192, 35, 15),
  K(T.peak + 40, 40.8800, -73.9330, 1650, 210, 35, 15),
  K(clk(15, 28, 40), 40.8700, -73.9470, 1420, 205, 36, 15),
  K(T.gwb - 8, 40.8560, -73.9520, 1200, 192, 35, 14),
  K(T.gwb, 40.8517, -73.9545, 1000, 190, 34, 13),
  K(clk(15, 29, 30), 40.8330, -73.9650, 620, 188, 30, 12),
  K(T.flaps, 40.8170, -73.9740, 270, 187, 28, 11),
  K(clk(15, 30, 0), 40.8080, -73.9800, 210, 180, 27, 10),
  K(clk(15, 30, 8), 40.8010, -73.9850, 340, 172, 26, 10),
  K(clk(15, 30, 16), 40.7930, -73.9900, 280, 150, 25, 10),
  K(clk(15, 30, 36), 40.7770, -73.9995, 100, 135, 24, 9),
  K(T.touchdown, 40.7700, -74.0040, 0, 125, 22, 8),
  K(T.touchdown + 30, 40.7680, -74.0050, 0, 0, 0, 0),
];
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const cr = (p0: number, p1: number, p2: number, p3: number, u: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);

export type FlightState = { t: number; lat: number; lon: number; alt: number; kt: number; n1L: number; n1R: number; x: number; z: number; y: number; heading: number; vs: number };
export function flight(t: number): FlightState {
  const k = KEYS; let i = 0;
  if (t <= k[0].t) i = 0; else if (t >= k[k.length - 1].t) i = k.length - 2;
  else while (i < k.length - 2 && k[i + 1].t < t) i++;
  const a = k[i], b = k[i + 1], u = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
  const p0 = k[Math.max(0, i - 1)], p3 = k[Math.min(k.length - 1, i + 2)];
  const lat = cr(p0.lat, a.lat, b.lat, p3.lat, u), lon = cr(p0.lon, a.lon, b.lon, p3.lon, u);
  const alt = Math.max(0, cr(p0.alt, a.alt, b.alt, p3.alt, u));
  const [x, z] = toXZ(lat, lon);
  // heading from a small finite difference
  const e = 0.5, la2 = t + e < k[k.length - 1].t ? flightLL(t + e) : flightLL(t - e).map((v, j) => 2 * [lat, lon][j] - v);
  const [x2, z2] = toXZ(la2[0], la2[1]);
  const heading = (Math.atan2(x2 - x, -(z2 - z)) * 180) / Math.PI; // 0 = north, 90 = east
  const alt2 = Math.max(0, flightAlt(t + e));
  return { t, lat, lon, alt, kt: lerp(a.kt, b.kt, u), n1L: lerp(a.n1L, b.n1L, u), n1R: lerp(a.n1R, b.n1R, u), x, z, y: alt * 0.3048, heading, vs: ((alt2 - alt) / e) * 60 };
}
function seg(t: number) {
  const k = KEYS; let i = 0;
  if (t >= k[k.length - 1].t) i = k.length - 2; else while (i < k.length - 2 && k[i + 1].t < t) i++;
  const a = k[i], b = k[i + 1], u = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
  return { a, b, u, p0: k[Math.max(0, i - 1)], p3: k[Math.min(k.length - 1, i + 2)] };
}
function flightLL(t: number): [number, number] {
  const { a, b, u, p0, p3 } = seg(t);
  return [cr(p0.lat, a.lat, b.lat, p3.lat, u), cr(p0.lon, a.lon, b.lon, p3.lon, u)];
}
function flightAlt(t: number) { const { a, b, u, p0, p3 } = seg(t); return cr(p0.alt, a.alt, b.alt, p3.alt, u); }

export const clockLabel = (t: number) => {
  const s = Math.floor(t) + 24 * 60, m = Math.floor(s / 60) % 60, ss = s % 60;
  return `15:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
};
