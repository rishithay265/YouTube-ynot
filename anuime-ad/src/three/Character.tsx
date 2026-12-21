import { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import type { WorldId } from "../theme/tokens";

export type CharId = WorldId;

const cache = new Map<string, Promise<GLTF>>();
const load = (id: CharId) => {
  const url = staticFile(`glb/${id}-desktop.glb`);
  if (!cache.has(url)) cache.set(url, new GLTFLoader().loadAsync(url));
  return cache.get(url)!;
};

/** Load the rigged repo models before any canvas mounts (call outside ThreeCanvas). */
export const useCast = (ids: CharId[]) => {
  const [cast, setCast] = useState<Partial<Record<CharId, GLTF>> | null>(null);
  const [handle] = useState(() => delayRender(`cast ${ids.join(",")}`, { timeoutInMilliseconds: 120000 }));
  useEffect(() => {
    Promise.all(ids.map((i) => load(i))).then((gs) => {
      const o: Partial<Record<CharId, GLTF>> = {};
      ids.forEach((i, k) => (o[i] = gs[k]));
      setCast(o);
      continueRender(handle);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return cast;
};

const REDACT_VERT = /* glsl */ `#include <project_vertex>
  vRedactP = transformed;`;
const REDACT_FRAG = /* glsl */ `#include <dithering_fragment>
  {
    float yy = (vRedactP.y - uMinY) / uH;
    float band = floor(yy * 46.0 + uTime * 2.0);
    float jag = (rh(vec2(band, floor(uTime * 14.0))) - 0.5) * 0.12 * uW;
    float edge = uEdge + jag;
    if (vRedactP.x > edge) {
      vec2 cell = floor(gl_FragCoord.xy / 3.0);
      float n = rh(cell + fract(uTime * 7.31) * 97.0);
      float line = step(0.9, rh(vec2(floor(gl_FragCoord.y / 7.0), floor(uTime * 24.0))));
      vec3 st = vec3(n * n) * vec3(0.92, 0.86, 1.0) + line * 0.22;
      float rim = smoothstep(0.0, 0.035 * uW, vRedactP.x - edge);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, st, uAmt * rim);
      gl_FragColor.rgb += (1.0 - rim) * uAmt * vec3(0.95, 0.55, 0.75) * 0.8;
    }
  }`;

/**
 * One rigged repo character. Normalised to 1 unit tall, feet on y=0, centred on x/z.
 * `redact` paints Oboro Sei's static over the viewer-right half (Mochi's canon look).
 */
export const Character: React.FC<{
  gltf: GLTF;
  clip?: string;
  clipFrom?: number;
  loop?: boolean;
  speed?: number;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  redact?: number;
}> = ({ gltf, clip = "idle", clipFrom = 0, loop = true, speed = 1, position = [0, 0, 0], rotationY = 0, scale = 1, redact }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const redactable = redact !== undefined;

  const rig = useMemo(() => {
    const scene = SkeletonUtils.clone(gltf.scene);
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const s = 1 / size.y;
    scene.scale.setScalar(s);
    scene.position.set(-center.x * s, -box.min.y * s, -center.z * s);

    const uniforms = {
      uTime: { value: 0 },
      uAmt: { value: 0 },
      uEdge: { value: 0 },
      uMinY: { value: 0 },
      uH: { value: 1 },
      uW: { value: 1 },
    };
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.frustumCulled = false;
      if (!redactable) return;
      m.geometry.computeBoundingBox();
      const gb = m.geometry.boundingBox!;
      if (m.name.startsWith("Mesh")) {
        uniforms.uEdge.value = (gb.min.x + gb.max.x) / 2;
        uniforms.uMinY.value = gb.min.y;
        uniforms.uH.value = gb.max.y - gb.min.y;
        uniforms.uW.value = gb.max.x - gb.min.x;
      }
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const cloned = mats.map((mat) => {
        const c = mat.clone();
        c.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, uniforms);
          sh.vertexShader = "varying vec3 vRedactP;\n" + sh.vertexShader.replace("#include <project_vertex>", REDACT_VERT);
          sh.fragmentShader =
            "uniform float uTime; uniform float uAmt; uniform float uEdge; uniform float uMinY; uniform float uH; uniform float uW;\nvarying vec3 vRedactP;\nfloat rh(vec2 p){return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);}\n" +
            sh.fragmentShader.replace("#include <dithering_fragment>", REDACT_FRAG);
        };
        c.customProgramCacheKey = () => "anuime-redact";
        return c;
      });
      m.material = Array.isArray(m.material) ? cloned : cloned[0];
    });
    const mixer = new THREE.AnimationMixer(scene);
    return { scene, mixer, clips: gltf.animations, uniforms };
  }, [gltf, redactable]);

  const c = rig.clips.find((a) => a.name === clip) ?? rig.clips.find((a) => a.name === "idle");
  if (c) {
    rig.mixer.stopAllAction();
    const act = rig.mixer.clipAction(c);
    act.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    act.clampWhenFinished = true;
    act.play();
    rig.mixer.setTime(Math.max(0, ((frame - clipFrom) / fps) * speed));
  }
  rig.uniforms.uTime.value = frame / fps;
  rig.uniforms.uAmt.value = redact ?? 0;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <primitive object={rig.scene} />
    </group>
  );
};
