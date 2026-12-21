import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import type * as THREE from "three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { brand, worlds, type WorldId } from "../theme/tokens";

type V3 = [number, number, number];

const Cam: React.FC<{ pos: V3; target: V3; fov: number }> = ({ pos, target, fov }) => {
  const { camera } = useThree();
  camera.position.set(...pos);
  const cam = camera as THREE.PerspectiveCamera;
  if (cam.fov !== fov) {
    cam.fov = fov;
    cam.updateProjectionMatrix();
  }
  camera.lookAt(...target);
  return null;
};

const rigs: Record<WorldId | "brand", { key: string; rim: string; fill: string; amb: number }> = {
  kira: { key: "#f1ecff", rim: worlds.kira.signal, fill: worlds.kira.accent, amb: 1.0 },
  mochi: { key: "#fff1e6", rim: worlds.mochi.blush, fill: worlds.mochi.lavender, amb: 1.5 },
  atlas: { key: "#eaf6ff", rim: worlds.atlas.accent, fill: worlds.atlas.steel, amb: 1.1 },
  brand: { key: "#ffffff", rim: brand.cyan, fill: brand.violet, amb: 1.15 },
};

/**
 * Transparent 3D layer with a world-tinted three-point rig. Characters are 1 unit
 * tall; the default camera puts a lone character's feet near y=1450px.
 */
export const Stage: React.FC<{
  world: WorldId | "brand";
  cam?: { pos?: V3; target?: V3; fov?: number };
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ world, cam, children, style }) => {
  const { width, height } = useVideoConfig();
  const r = rigs[world];
  const pos = cam?.pos ?? [0, 0.5, 3.66];
  const target = cam?.target ?? [pos[0], pos[1], 0];
  return (
    <AbsoluteFill style={style}>
      <ThreeCanvas width={width} height={height} camera={{ position: pos, fov: cam?.fov ?? 30 }}>
        <Cam pos={pos} target={target} fov={cam?.fov ?? 30} />
        <ambientLight intensity={r.amb} />
        <hemisphereLight args={["#ffffff", r.fill, 0.9]} />
        <directionalLight position={[1.6, 2.4, 3]} intensity={2.6} color={r.key} />
        <directionalLight position={[-2.2, 1.6, -1.8]} intensity={4.2} color={r.rim} />
        <directionalLight position={[2.4, 0.8, -2]} intensity={2.4} color={r.fill} />
        <pointLight position={[0, 0.6, 1.4]} intensity={1.6} distance={4} color={r.key} />
        {children}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
