import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { flight, T } from '../data';
import { Airliner } from './Airliner';
import { Sky, Clouds, Ground, Water, Bridge, Goose, Spray, SKY, SUN, useEnvMap } from './World';

// One 3D shot. The aircraft flies the reconstructed track (data.ts) at clock time clock0 + rate·(local seconds).
// Camera rigs are presets; all motion is a pure function of the frame, so any frame renders on its own.

export type Rig = 'chase' | 'side' | 'front' | 'below' | 'geese' | 'engine' | 'river' | 'ditch' | 'float';
export type Shot3DProps = { rig: Rig; clock0: number; rate?: number; zoom?: number; seed?: number };

import { D, clamp, smooth, noise, attitudeAt as attitude } from './attitude';

export const Shot3D: React.FC<Shot3DProps> = (p) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} gl={{ antialias: true, logarithmicDepthBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.5, far: 60000 }}>
      <Scene {...p} />
    </ThreeCanvas>
  );
};

const Scene: React.FC<Shot3DProps> = ({ rig, clock0, rate = 1, zoom = 1, seed = 1 }) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig();
  const ls = frame / fps;                 // local seconds in this shot
  const t = clock0 + ls * rate;           // incident clock
  const { camera, scene } = useThree();
  const env = useEnvMap();
  const low = rig === 'ditch' || rig === 'float';
  scene.fog = useMemo(() => (low ? new THREE.Fog(SKY.fog, 300, 9000) : new THREE.Fog(SKY.fog, 700, 19000)), [low]);
  scene.environment = env;

  const { f, pitch, bank } = attitude(t);
  const afloat = t > T.touchdown;
  const sinceTD = t - T.touchdown;
  // vertical position: belly (≈2.2 m under the axis) on the water at touchdown, then settle and bob
  let y = f.y + 2.25;
  let pitchV = pitch, rollV = -bank;
  if (afloat) {
    y = 2.25 - 1.9 * smooth(sinceTD / 6) + 0.12 * Math.sin(sinceTD * 1.3); // settles to about the wing line
    pitchV = 9.5 * Math.exp(-sinceTD * 1.4) * Math.cos(sinceTD * 2.2) + 0.6 * Math.sin(sinceTD * 0.9) + 2.5 * smooth(sinceTD / 10); // tail settles as the rear fuselage floods
    rollV = 0.5 * Math.sin(sinceTD * 0.7);
  }
  const pos = new THREE.Vector3(f.x, y, f.z);
  const yaw = -f.heading * D;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitchV * D, yaw, rollV * D, 'YXZ'));
  const qYaw = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
  const rel = (x: number, yy: number, z: number) => new THREE.Vector3(x, yy, z).applyQuaternion(qYaw).add(pos);
  const relB = (x: number, yy: number, z: number) => new THREE.Vector3(x, yy, z).applyQuaternion(q).add(pos); // body frame

  const fs = flight(T.strike), qs = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -fs.heading * D, 0));
  const ps = new THREE.Vector3(fs.x, fs.y + 2.25, fs.z);
  const strikeFrame = { at: (x: number, yy: number, z: number) => new THREE.Vector3(x, yy, z).applyQuaternion(qs).add(ps) };
  // engines: N1 from the profile; fan angle integrates roughly (visual speed, not real rpm)
  const fanL = (f.n1L / 100) * 26 * t, fanR = (f.n1R / 100) * 26 * t + 1;
  const gear = clamp(1 - (t - (T.liftoff + 4)) / 6);
  const flaps = t < T.liftoff + 60 ? 0.3 : t > T.flaps ? 0.45 : 0;

  // camera rigs
  const cam = camera as THREE.PerspectiveCamera;
  let cpos = new THREE.Vector3(), look = pos.clone(), fov = 40;
  const sh = (a: number) => new THREE.Vector3(noise(ls, seed) * a, noise(ls, seed + 9) * a, 0);
  switch (rig) {
    case 'chase': { // behind and above-left, slowly swinging, following pitch so the jet stays framed
      const sw = Math.sin(ls * 0.12 + seed) * 8;
      cpos = relB(-24 + sw, 7, 58).add(sh(0.3)); look = relB(2, 0, -16); fov = 36; break;
    }
    case 'side': { // beauty side view, camera paces the jet
      cpos = rel(-78, 6 + ls * 0.3, -4 - ls * 1.2).add(sh(0.25)); look = rel(0, 0, -2); fov = 34; break;
    }
    case 'front': { cpos = rel(10, 6, -95 + ls * 2).add(sh(0.4)); look = rel(0, 0, 0); fov = 36; break; }
    case 'below': { cpos = rel(-18, -40, -30 + ls * 3); look = rel(0, 0, 0); fov = 42; break; }
    case 'geese': { // fixed in the sky just past the strike point, looking back up the track: flock in front, jet coming
      cpos = strikeFrame.at(-9, 3.5, -70).add(sh(0.12)); look = strikeFrame.at(0, 0, 90); fov = 34; break;
    }
    case 'engine': { // three-quarter front of the left engine, in the body frame
      cpos = relB(-17, -3.2, -50).add(sh(t > T.strike ? 0.25 : 0.03)); look = relB(-5.2, -1.9, -6.0); fov = 28; break;
    }
    case 'river': { // low over the river, the jet comes down past the camera
      const anchor = flight(clock0 + 9);
      const [ax, az] = [anchor.x, anchor.z], hd = anchor.heading * D;
      cpos = new THREE.Vector3(ax - Math.cos(hd) * 160 + Math.sin(hd) * 40, 45, az - Math.sin(hd) * 160 - Math.cos(hd) * 40);
      look = pos.clone(); fov = 30; break;
    }
    case 'ditch': { // on the water, ahead and to the side of the touchdown point
      const td = flight(T.touchdown);
      // east of the touchdown point (Manhattan side), a little above the water, looking west toward the New Jersey shore
      cpos = new THREE.Vector3(td.x + 95, 12, td.z + 45).add(sh(afloat ? 0.15 : 0.06)); look = pos.clone().add(new THREE.Vector3(0, -2, 0)); fov = 22; break;
    }
    case 'float': {
      const a = ls * 0.025 - 0.4, r = 95;
      cpos = new THREE.Vector3(pos.x + Math.cos(a) * r, 9, pos.z + Math.sin(a) * r); look = pos.clone().add(new THREE.Vector3(0, -1, 0)); fov = 30; break;
    }
  }
  cam.fov = fov / zoom; cam.position.copy(cpos); cam.lookAt(look); cam.updateProjectionMatrix();

  // geese: a loose V, crossing the jet's path just before the strike
  const geese = useMemo(() => Array.from({ length: 17 }, (_, i) => {
    const k = i - 8, side = Math.sign(k), r = Math.abs(k);
    return { x: r * 2.6 * side * 0.9 + (Math.sin(i * 7.7) * 0.6), y: Math.sin(i * 3.3) * 1.2, z: r * 2.0, ph: i * 1.3 };
  }), []);
  const showGeese = (rig === 'geese' || rig === 'engine' || rig === 'chase') && t > T.strike - 8 && t < T.strike + 3;

  const lightTarget = useMemo(() => new THREE.Object3D(), []);
  lightTarget.position.copy(pos);
  return (
    <>
      <hemisphereLight args={['#b9c7d6', '#4f4b46', 0.7]} />
      <directionalLight position={pos.clone().add(SUN.clone().multiplyScalar(500))} target={lightTarget} intensity={3.2} color="#ffdcb4" />
      <primitive object={lightTarget} />
      <Sky />
      <Clouds center={[f.x, f.z]} base={1130} count={rig === 'ditch' || rig === 'float' ? 90 : 170} seed={seed} />
      <Water time={t} center={[f.x, f.z]} />
      <Ground focus={[f.x, f.z]} radius={rig === 'engine' || rig === 'geese' ? 6000 : 9000} maxBuildings={rig === 'ditch' || rig === 'float' || rig === 'river' ? 14000 : 11000} />
      <Bridge />
      <group position={pos} quaternion={q}>
        <Airliner s={{ fan: [fanL, fanR], gear, flaps, beacon: Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * 0.9)), 8) }} envMap={env} />
      </group>
      {showGeese && (
        <group>
          {geese.map((g, i) => {
            // V formation crossing the track from left to right at 14 m/s; at the strike, birds that line up with an
            // engine (at least two per engine, as NTSB found) are ingested and disappear.
            const k = i - 8, r = Math.abs(k), side = Math.sign(k) || 1;
            const xa = 7.5 + (t - T.strike) * 14;
            const x = xa - r * 1.8 + g.y * 0.3, z = -7 + side * r * 3.0, yy = -2.25 + g.y * 0.9;
            const xs = 7.5 - r * 1.8 + g.y * 0.3;
            const hit = Math.abs(xs - 5.75) < 1.6 || Math.abs(xs + 5.75) < 1.6;
            if (hit && t > T.strike + 0.04) return null;
            return (
              <group key={i} position={strikeFrame.at(x, yy, z)} quaternion={qs.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05 * Math.sin(t + i), -Math.PI / 2, 0)))}>
                <Goose phase={t * 2 * Math.PI * 2.8 + g.ph} scale={1.15} />
              </group>
            );
          })}
        </group>
      )}
      {/* bird ingestion: dark debris and vapour from both engines for a couple of seconds */}
      {t > T.strike && t < T.strike + 6 && (rig === 'engine' || rig === 'chase' || rig === 'geese') && (
        <Spray t={t - T.strike} n={900} size={rig === 'engine' ? 0.5 : 1.4} color="#4a4744" opacity={0.55} life={1.6}
          emit={() => [-1, 1].map((sd) => ({ p: rel(sd * 5.75, -2.25, -2.2), v: new THREE.Vector3(0, 2, 0).add(new THREE.Vector3(0, 0, 40).applyQuaternion(qYaw)), rate: 0.8 }))} />
      )}
      {/* water entry: spray from the aft fuselage and the engines */}
      {afloat && sinceTD < 10 && (
        <>
          {/* dense spray sheets, most of it in the first second */}
          <Spray t={sinceTD} n={6000} size={4.2} opacity={0.6} life={3.2} front={2.4}
          emit={(te) => {
            const k = Math.exp(-te * 0.7), back = new THREE.Vector3(0, 0, 25 * k).applyQuaternion(qYaw);
            return [
              { p: rel(0, 0.3, 16 + te * 3), v: back.clone().add(new THREE.Vector3(0, 14 * k, 0)), rate: k },
              { p: rel(5.8, 0.3, -6 + te * 2), v: back.clone().add(new THREE.Vector3(8, 18 * k, 0)), rate: k },
              { p: rel(-5.8, 0.3, -6 + te * 2), v: back.clone().add(new THREE.Vector3(-8, 18 * k, 0)), rate: k },
              { p: rel(0, 0.3, -8 + te * 3), v: back.clone().add(new THREE.Vector3(0, 10 * k, 0)), rate: k * 0.6 },
            ];
          }} />
          {/* soft mist that hangs a little longer */}
          <Spray t={sinceTD} n={900} size={16} opacity={0.16} life={5.0} front={2.0}
          emit={(te) => {
            const k = Math.exp(-te * 0.7), back = new THREE.Vector3(0, 0, 25 * k).applyQuaternion(qYaw);
            return [
              { p: rel(0, 0.3, 16 + te * 3), v: back.clone().add(new THREE.Vector3(0, 14 * k, 0)), rate: k },
              { p: rel(5.8, 0.3, -6 + te * 2), v: back.clone().add(new THREE.Vector3(8, 18 * k, 0)), rate: k },
              { p: rel(-5.8, 0.3, -6 + te * 2), v: back.clone().add(new THREE.Vector3(-8, 18 * k, 0)), rate: k },
              { p: rel(0, 0.3, -8 + te * 3), v: back.clone().add(new THREE.Vector3(0, 10 * k, 0)), rate: k * 0.6 },
            ];
          }} />
        </>
      )}
    </>
  );
};
