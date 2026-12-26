import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';

// Render-speed test: a lamp-lit stone chamber with an iron grille, three padlocks and chests.
const rnd = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

function stoneTex(seed: number, base: [number, number, number], rows = 6, size = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d')!; const r = rnd(seed);
  const b = document.createElement('canvas'); b.width = b.height = size; const gb = b.getContext('2d')!;
  g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, size, size); gb.fillStyle = '#808080'; gb.fillRect(0, 0, size, size);
  const h = size / rows;
  for (let y = 0; y < rows; y++) {
    let x = -(y % 2) * h * 0.9;
    while (x < size) {
      const w = h * (1.4 + r() * 1.4); const k = 0.82 + r() * 0.3;
      g.fillStyle = `rgb(${base.map((v) => Math.round(v * k)).join(',')})`; g.fillRect(x + 3, y * h + 3, w - 6, h - 6);
      const v = Math.round(120 + r() * 40); gb.fillStyle = `rgb(${v},${v},${v})`; gb.fillRect(x + 4, y * h + 4, w - 8, h - 8);
      gb.strokeStyle = '#202020'; gb.lineWidth = 7; gb.strokeRect(x, y * h, w, h); g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 5; g.strokeRect(x, y * h, w, h);
      x += w;
    }
  }
  for (let i = 0; i < 9000; i++) { const x = r() * size, y = r() * size, s = 1 + r() * 3, a = r() * 0.18; g.fillStyle = r() > 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,240,210,${a * 0.6})`; g.fillRect(x, y, s, s); const v = Math.round(90 + r() * 80); gb.fillStyle = `rgba(${v},${v},${v},0.5)`; gb.fillRect(x, y, s, s); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const bump = new THREE.CanvasTexture(b);
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
  return { map, bump };
}

const Chamber: React.FC<{ t: number; shadows: boolean }> = ({ t, shadows }) => {
  const wall = useMemo(() => stoneTex(11, [138, 118, 96]), []);
  const floor = useMemo(() => stoneTex(23, [96, 84, 72], 5), []);
  const flick = 0.9 + 0.1 * Math.sin(t * 13.1) * Math.sin(t * 7.3);
  const bars = Array.from({ length: 13 }, (_, i) => -1.5 + i * 0.25);
  return (
    <>
      <color attach="background" args={['#050302']} />
      <fog attach="fog" args={['#050302', 5, 16]} />
      <ambientLight intensity={0.12} color="#8fa0c0" />
      <pointLight position={[0.2, 1.1, 1.2]} intensity={14 * flick} color="#ffb060" distance={14} decay={1.6} castShadow={shadows} shadow-mapSize={[1024, 1024]} shadow-bias={-0.004} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[9, 14]} /><meshStandardMaterial map={floor.map} bumpMap={floor.bump} bumpScale={3} roughness={0.9} /></mesh>
      {[[-4.5, Math.PI / 2], [4.5, -Math.PI / 2]].map(([x, ry], i) => (
        <mesh key={i} position={[x, 2, 0]} rotation={[0, ry, 0]} receiveShadow><planeGeometry args={[14, 4]} /><meshStandardMaterial map={wall.map} bumpMap={wall.bump} bumpScale={4} roughness={0.95} /></mesh>))}
      <mesh position={[0, 2, -7]} receiveShadow><planeGeometry args={[9, 4]} /><meshStandardMaterial map={wall.map} bumpMap={wall.bump} bumpScale={4} roughness={0.95} /></mesh>
      <mesh position={[0, 4, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[9, 14]} /><meshStandardMaterial map={wall.map} roughness={1} /></mesh>
      {[-4, -1.5, 1, 3.5].map((z) => <mesh key={z} position={[0, 3.85, z]} castShadow><boxGeometry args={[9, 0.25, 0.3]} /><meshStandardMaterial color="#3a2a20" roughness={0.6} metalness={0.7} /></mesh>)}
      <group position={[0, 0, -2]}>
        {bars.map((x) => <mesh key={x} position={[x, 1.3, 0]} castShadow><cylinderGeometry args={[0.03, 0.03, 2.6, 8]} /><meshStandardMaterial color="#2b2622" roughness={0.5} metalness={0.9} /></mesh>)}
        {[0.1, 1.3, 2.5].map((y) => <mesh key={y} position={[0, y, 0]} castShadow><boxGeometry args={[3.2, 0.08, 0.06]} /><meshStandardMaterial color="#2b2622" roughness={0.5} metalness={0.9} /></mesh>)}
        {[0.8, 1.3, 1.8].map((y, i) => (
          <group key={y} position={[0.1, y, 0.1]} rotation={[0, 0, Math.sin(t * 0.8 + i) * 0.04]}>
            <mesh castShadow><boxGeometry args={[0.24, 0.2, 0.08]} /><meshStandardMaterial color="#8a6a2a" roughness={0.35} metalness={0.95} /></mesh>
            <mesh position={[0, 0.13, 0]} castShadow><torusGeometry args={[0.07, 0.018, 8, 20, Math.PI]} /><meshStandardMaterial color="#b9b2a4" roughness={0.3} metalness={1} /></mesh>
          </group>))}
      </group>
      {[[-2.6, -4.4, 0.2], [-0.4, -5, -0.1], [2.2, -4.6, 0.3], [2.9, -3.2, 1.2]].map(([x, z, ry], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, ry, 0]}>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow><boxGeometry args={[1.5, 0.9, 0.9]} /><meshStandardMaterial color="#5b3a1e" roughness={0.7} /></mesh>
          {[-0.5, 0.5].map((bx) => <mesh key={bx} position={[bx, 0.45, 0]} castShadow><boxGeometry args={[0.1, 0.94, 0.94]} /><meshStandardMaterial color="#a8842f" roughness={0.35} metalness={0.9} /></mesh>)}
        </group>))}
      <mesh position={[0.2, 1.02, 1.2]}><sphereGeometry args={[0.05, 12, 12]} /><meshBasicMaterial color="#ffd9a0" /></mesh>
    </>
  );
};

export const PuriSpike: React.FC<{ shadows?: boolean }> = ({ shadows = true }) => {
  const f = useCurrentFrame(); const t = f / 30;
  const z = 5.4 - t * 0.35, x = Math.sin(t * 0.3) * 0.5;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <ThreeCanvas width={1920} height={1080} shadows={shadows} camera={{ fov: 42, position: [x, 1.55, z], near: 0.1, far: 40 }} gl={{ antialias: true }}
        onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15; }}>
        <CameraRig x={x} z={z} />
        <Chamber t={t} shadows={shadows} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
import { useThree } from '@react-three/fiber';
const CameraRig: React.FC<{ x: number; z: number }> = ({ x, z }) => { const cam = useThree((s) => s.camera); cam.position.set(x, 1.55, z); cam.lookAt(0, 1.2, -3); return null; };
