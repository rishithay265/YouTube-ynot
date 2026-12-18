import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { flight, T, toXZ } from '../data';
import { Airliner } from './Airliner';
import { Sky, Clouds, Ground, Water, Bridge, Goose, Spray, SKY, SUN, useEnvMap } from './World';
import { EngineSmoke, EngineFlicker, TouchdownWater, People, Rafts, Boats } from './Effects';
import { D, clamp, smooth, noise, poseAt } from './attitude';

// One 3D shot. The aircraft flies the reconstructed track (data.ts) at clock time clock0 + rate·(local seconds).
// Camera rigs are presets; all motion is a pure function of the frame, so any frame renders on its own.

export type Rig = 'chase' | 'side' | 'front' | 'below' | 'geese' | 'engine' | 'river' | 'ditch' | 'float' | 'bridge' | 'wing' | 'top' | 'dusk' | 'low';
export type Shot3DProps = { rig: Rig; clock0: number; rate?: number; zoom?: number; seed?: number };

export const Shot3D: React.FC<Shot3DProps> = (p) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} gl={{ antialias: true, logarithmicDepthBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: p.rig === 'dusk' ? 0.8 : 1.0 }} camera={{ fov: 40, near: 0.3, far: 60000 }}>
      <Scene {...p} />
    </ThreeCanvas>
  );
};

const WATER_RIGS: Rig[] = ['ditch', 'float', 'wing', 'top', 'dusk'];

const Scene: React.FC<Shot3DProps> = ({ rig, clock0, rate = 1, zoom = 1, seed = 1 }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const ls = frame / fps;                 // local seconds in this shot
  const t = clock0 + ls * rate;           // incident clock
  const { camera, scene } = useThree();
  const env = useEnvMap();
  const low = WATER_RIGS.includes(rig) || rig === 'low';
  const fogDen = rig === 'dusk' ? 0.00052 : rig === 'wing' ? 0.0009 : low ? 0.0004 : 0;
  const fogCol = useMemo(() => (rig === 'dusk' ? new THREE.Color('#8f949a') : SKY.fog.clone()), [rig]);
  // haze: exponential near the water (the skyline fades in layers), linear for the high shots
  scene.fog = useMemo(() => (fogDen > 0 ? new THREE.FogExp2(fogCol, fogDen) : new THREE.Fog(SKY.fog, 150, 6500)), [fogDen, fogCol]);
  scene.environment = env;

  const P = poseAt(t);
  const f = P.f;
  const afloat = t > T.touchdown;
  const sinceTD = t - T.touchdown;
  const pos = new THREE.Vector3(P.x, P.y, P.z);
  const yaw = P.yaw;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(P.pitch * D, yaw, P.roll * D, 'YXZ'));
  const qYaw = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
  const rel = (x: number, yy: number, z: number) => new THREE.Vector3(x, yy, z).applyQuaternion(qYaw).add(pos);
  const relB = (x: number, yy: number, z: number) => new THREE.Vector3(x, yy, z).applyQuaternion(q).add(pos); // body frame

  const fs = flight(T.strike), qs = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -fs.heading * D, 0));
  const ps = new THREE.Vector3(fs.x, fs.y + 2.25, fs.z);
  const strikeFrame = { at: (x: number, yy: number, z: number) => new THREE.Vector3(x, yy, z).applyQuaternion(qs).add(ps) };
  // engines: N1 from the profile; fan angle integrates roughly (visual speed, not real rpm)
  const fanL = (f.n1L / 100) * 26 * t, fanR = (f.n1R / 100) * 26 * t + 1;
  const gear = clamp(1 - (t - (T.liftoff + 4)) / 6);
  const flaps = t < T.liftoff + 60 ? 0.3 : t > T.flaps ? smooth((t - T.flaps) / 6) * 0.45 : 0;

  // camera rigs
  const cam = camera as THREE.PerspectiveCamera;
  let cpos = new THREE.Vector3(), look = pos.clone(), fov = 40;
  // hand-held feel: low-frequency drift plus a little buffeting after the strike
  const buffet = t > T.strike && t < T.touchdown ? 1.6 : 1;
  const sh = (a: number) => new THREE.Vector3(noise(ls, seed) * a * buffet, noise(ls, seed + 9) * a * buffet, noise(ls, seed + 4) * a * 0.5);
  switch (rig) {
    case 'chase': { // behind and above-left, slowly swinging, following pitch so the jet stays framed
      const sw = Math.sin(ls * 0.12 + seed) * 8;
      cpos = relB(-24 + sw, 7, 58).add(sh(0.35)); look = relB(2, 0, -16); fov = 36; break;
    }
    case 'low': { // low chase over the river in the last seconds: behind, a little right, just above the jet
      cpos = rel(14, 5 + Math.sin(ls * 0.3) * 1.5, 70 - ls * 1.2).add(sh(0.3)); look = rel(-2, -1, -30); fov = 34; break;
    }
    case 'side': { // beauty side view, camera paces the jet
      cpos = rel(-78, 6 + ls * 0.3, -4 - ls * 1.2).add(sh(0.25)); look = rel(0, 0, -2); fov = 34; break;
    }
    case 'front': { cpos = rel(10, 6, -95 + ls * 2).add(sh(0.4)); look = rel(0, 0, 0); fov = 36; break; }
    case 'below': { cpos = rel(-18, -40, -30 + ls * 3); look = rel(0, 0, 0); fov = 42; break; }
    case 'geese': { // flying with the flock (just behind and beside it), looking down the track at the jet coming
      const xa = 7.5 + (t - T.strike) * 14; // flock centre, crossing the track at 14 m/s (same as the birds below)
      cpos = strikeFrame.at(xa - 8, -0.5, -25).add(sh(0.12)); look = strikeFrame.at(xa + 6, -2.4, 40); fov = 34; break;
    }
    case 'engine': { // three-quarter front of the left engine, in the body frame
      cpos = relB(-15, -3.0, -44).add(sh(t > T.strike ? 0.3 : 0.03)); look = relB(-5.2, -1.9, -6.0); fov = 30; break;
    }
    case 'river': { // low over the river, the jet comes down past the camera
      const anchor = flight(clock0 + 9);
      const [ax, az] = [anchor.x, anchor.z], hd = anchor.heading * D;
      cpos = new THREE.Vector3(ax - Math.cos(hd) * 160 + Math.sin(hd) * 40, 45, az - Math.sin(hd) * 160 - Math.cos(hd) * 40);
      look = pos.clone(); fov = 30; break;
    }
    case 'bridge': { // on the river south of the George Washington Bridge, looking north: the jet comes over the bridge
      const [bx, bz] = toXZ(40.8395, -73.9570);
      cpos = new THREE.Vector3(bx, 70, bz).add(sh(0.2));
      const lk = pos.clone(); lk.y = Math.max(lk.y - 30, 60); look = lk; fov = 42; break;
    }
    case 'ditch': { // on the water, east of the touchdown point (Manhattan side), looking west toward New Jersey
      const td = flight(T.touchdown);
      cpos = new THREE.Vector3(td.x + 95, 12, td.z + 45).add(sh(afloat ? 0.15 : 0.06)); look = pos.clone().add(new THREE.Vector3(0, -2, 0)); fov = 22; break;
    }
    case 'float': {
      const a = ls * 0.025 - 0.4 + seed * 0.7, r = 95;
      cpos = new THREE.Vector3(pos.x + Math.cos(a) * r, 9, pos.z + Math.sin(a) * r).add(sh(0.12)); look = pos.clone().add(new THREE.Vector3(0, -1, 0)); fov = 30; break;
    }
    case 'wing': { // long lens from a boat, side-on to the left wing: the people standing on it
      // from the Manhattan side looking west, so the low New Jersey shore sits in the haze behind; drifting on the swell
      cpos = new THREE.Vector3(pos.x + 320 - ls * 0.6, 3.5 + Math.sin(ls * 0.9) * 0.35, pos.z - 70 - seed * 30).add(sh(0.25)); look = pos.clone().add(new THREE.Vector3(0, 0.8, 0)); fov = 8; break;
    }
    case 'top': { // helicopter view, high, drifting slowly sideways
      const a = 2.4 + ls * 0.018 + seed * 0.3;
      cpos = new THREE.Vector3(pos.x + Math.cos(a) * 340, 120, pos.z + Math.sin(a) * 340).add(sh(0.4)); look = pos.clone().add(new THREE.Vector3(0, 0, 10)); fov = 30; break;
    }
    case 'dusk': { // the empty river later: low over the water looking south past Manhattan's west side
      const [dx, dz] = toXZ(40.79, -73.99);
      cpos = new THREE.Vector3(dx + ls * 1.5, 18, dz).add(sh(0.1)); look = new THREE.Vector3(dx - 900, 5, dz + 4000); fov = 38; break;
    }
  }
  cam.fov = fov / zoom; cam.position.copy(cpos); cam.lookAt(look); cam.updateProjectionMatrix();

  // geese: a loose V of real-size Canada geese crossing the jet's path just before the strike
  const geese = useMemo(() => Array.from({ length: 19 }, (_, i) => ({ y: Math.sin(i * 3.3) * 1.2, ph: i * 1.3, j: Math.sin(i * 7.7) * 1.1 })), []);
  const showGeese = (rig === 'geese' || rig === 'engine' || rig === 'chase') && t > T.strike - 9 && t < T.strike + 3;
  const showPlane = rig !== 'dusk';

  const lightTarget = useMemo(() => new THREE.Object3D(), []);
  lightTarget.position.copy(pos);
  const dusk = rig === 'dusk';
  return (
    <>
      <hemisphereLight args={[dusk ? '#9aa6b5' : '#b9c7d6', '#4f4b46', dusk ? 0.45 : 0.7]} />
      <directionalLight position={pos.clone().add(SUN.clone().multiplyScalar(500))} target={lightTarget} intensity={dusk ? 1.4 : 3.2} color={dusk ? '#ffb27a' : '#ffdcb4'} />
      <primitive object={lightTarget} />
      <Sky dim={dusk ? 0.72 : 1} />
      <Clouds center={[f.x, f.z]} base={1130} count={low ? 90 : 170} seed={seed} />
      <Water time={t} center={[pos.x, pos.z]} fogDen={fogDen} fogColor={fogCol} />
      <Ground focus={[pos.x, pos.z]} radius={rig === 'engine' || rig === 'geese' ? 6000 : 9000} low={low} />
      <Bridge />
      {showPlane && (
        <group position={pos} quaternion={q}>
          <Airliner s={{ fan: [fanL, fanR], gear, flaps, beacon: Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * 0.9)), 8) }} envMap={env} />
          {afloat && <People t={t} />}
          {afloat && <Rafts t={t} />}
        </group>
      )}
      {showPlane && !afloat && <EngineSmoke t={t} strength={rig === 'engine' ? 1.2 : 1} />}
      {showPlane && <EngineFlicker t={t} frame={frame} />}
      {showPlane && afloat && <TouchdownWater t={t} />}
      {(afloat || dusk) && t > T.touchdown + 120 && <Boats t={dusk ? 0 : t} />}
      {showGeese && (
        <group>
          {geese.map((g, i) => {
            // V formation crossing the track from left to right at ~14 m/s; at the strike, the birds that line up with
            // an engine (at least two per engine, as NTSB found) are ingested and disappear.
            const k = i - 9, r = Math.abs(k), side = Math.sign(k) || 1;
            const xa = 7.5 + (t - T.strike) * 14;
            const x = xa - r * 1.6 + g.j * 0.4, z = -7 + side * r * 2.4, yy = -2.25 + g.y * 0.7;
            const xs = 7.5 - r * 1.6 + g.j * 0.4;
            const hit = Math.abs(xs - 5.75) < 1.2 || Math.abs(xs + 5.75) < 1.2;
            if (hit && t > T.strike + 0.04) return null;
            return (
              <group key={i} position={strikeFrame.at(x, yy, z)} quaternion={qs.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.06 * Math.sin(t + i), -Math.PI / 2, 0.08 * Math.sin(t * 0.7 + i))))}>
                <Goose phase={t * 2 * Math.PI * 2.9 + g.ph} />
              </group>
            );
          })}
        </group>
      )}
      {/* bird ingestion: dark fragments, feathers and a puff of vapour from both engines */}
      {t > T.strike && t < T.strike + 5 && (rig === 'engine' || rig === 'chase' || rig === 'geese') && (
        <>
          <Spray t={t - T.strike} n={700} size={rig === 'engine' ? 0.7 : 1.6} color="#2e2b28" opacity={0.85} life={1.4} front={3}
            emit={() => [-1, 1].map((sd) => ({ p: relB(sd * 5.75, -2.25, -1.8), v: new THREE.Vector3(0, 1.5, 0).add(new THREE.Vector3(0, 0, 30).applyQuaternion(qYaw)), rate: 0.9 }))} />
          <Spray t={t - T.strike} n={140} size={rig === 'engine' ? 0.35 : 0.7} color="#9c968c" opacity={0.5} life={2.2} front={3}
            emit={() => [-1, 1].map((sd) => ({ p: relB(sd * 5.75, -2.25, -7.2), v: new THREE.Vector3(sd * 4, 3, 0).add(new THREE.Vector3(0, 0, 25).applyQuaternion(qYaw)), rate: 0.8 }))} />
        </>
      )}
      {/* water entry: mist that hangs after the sheets fall */}
      {afloat && sinceTD < 9 && (
        <Spray t={sinceTD} n={700} size={16} opacity={0.26} life={5.0} front={2.2}
          emit={(te) => {
            const k = Math.exp(-te * 0.7), back = new THREE.Vector3(0, 0, 22 * k).applyQuaternion(qYaw);
            return [
              { p: rel(0, 0.3, 16 + te * 3), v: back.clone().add(new THREE.Vector3(0, 12 * k, 0)), rate: k },
              { p: rel(5.8, 0.3, -6 + te * 2), v: back.clone().add(new THREE.Vector3(7, 15 * k, 0)), rate: k },
              { p: rel(-5.8, 0.3, -6 + te * 2), v: back.clone().add(new THREE.Vector3(-7, 15 * k, 0)), rate: k },
            ];
          }} />
      )}
    </>
  );
};
