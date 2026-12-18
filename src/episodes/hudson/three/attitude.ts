import { flight, T } from '../data';

export const D = Math.PI / 180;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };
export const noise = (t: number, s: number) => Math.sin(t * 1.7 + s) * 0.5 + Math.sin(t * 3.1 + s * 2.3) * 0.3 + Math.sin(t * 7.3 + s * 4.1) * 0.2;

// attitude from the track: pitch from flight-path angle + angle of attack; bank from turn rate
export function attitudeAt(t: number) {
  const f = flight(t), f2 = flight(t + 1);
  let dh = f2.heading - f.heading; if (dh > 180) dh -= 360; if (dh < -180) dh += 360;
  const v = Math.max(30, f.kt * 0.5144);
  const bank = t > T.liftoff + 8 && t < T.touchdown - 3 ? Math.atan((v * dh * D) / 9.81) / D : 0;
  const gamma = Math.atan2(f.vs * 0.00508, v) / D;
  const aoa = t < T.strike ? 4 : t < T.flaps ? 7.5 : 9;
  let pitch = f.alt < 2 && t > T.touchdown ? 0 : gamma + aoa;
  if (t > T.touchdown - 7 && t <= T.touchdown) pitch = 7 + 2.5 * smooth((t - (T.touchdown - 7)) / 6); // flare to 9.5°
  return { f, pitch, bank: clamp(bank, -30, 30) };
}


// Full pose of the airplane in world metres at clock t: airborne from the track, then on the water (settles to about
// the wing line, tail down as the rear fuselage floods, gentle bob) and drifting south with the ebb current
// (~1.4 kt per NTSB §1.7).
export function poseAt(t: number) {
  const { f, pitch, bank } = attitudeAt(t);
  const sinceTD = t - T.touchdown;
  let x = f.x, z = f.z, y = f.y + 2.25, p = pitch, r = -bank;
  if (sinceTD > 0) {
    y = 2.25 - 1.9 * smooth(sinceTD / 6) + 0.12 * Math.sin(sinceTD * 1.3);
    p = 9.5 * Math.exp(-sinceTD * 1.4) * Math.cos(sinceTD * 2.2) + 0.6 * Math.sin(sinceTD * 0.9) + 2.5 * smooth(sinceTD / 10);
    r = 0.5 * Math.sin(sinceTD * 0.7);
    if (sinceTD > 30) z += 0.72 * (sinceTD - 30); // drift south with the current
  }
  return { f, x, y, z, pitch: p, roll: r, yaw: -f.heading * D };
}
