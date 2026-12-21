import { useLayoutEffect, useRef } from "react";
import { useCurrentFrame } from "remotion";

/**
 * The Redactor's static: deterministic TV noise drawn at quarter resolution and
 * scaled up with hard pixels. Same frame -> same noise, so renders are repeatable.
 */
export const Static: React.FC<{
  opacity?: number;
  /** 0..1, how many horizontal tear bands appear. */
  tear?: number;
  tint?: [number, number, number];
  style?: React.CSSProperties;
  seed?: number;
  w?: number;
  h?: number;
}> = ({ opacity = 1, tear = 0.4, tint = [1, 1, 1], style, seed = 0, w = 270, h = 480 }) => {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(w, h);
    let s = (frame * 7919 + seed * 104729 + 1) >>> 0;
    const rnd = () => {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return (s >>> 0) / 4294967296;
    };
    const rowShift = new Float32Array(h);
    for (let y = 0; y < h; y++) rowShift[y] = 0;
    // tear bands: brighter rows with horizontal offset
    const bands = Math.floor(tear * 6);
    for (let b = 0; b < bands; b++) {
      const y0 = Math.floor(rnd() * h);
      const bh = 2 + Math.floor(rnd() * 10);
      const lift = 0.25 + rnd() * 0.5;
      for (let y = y0; y < Math.min(h, y0 + bh); y++) rowShift[y] = lift;
    }
    const d = img.data;
    for (let y = 0; y < h; y++) {
      const lift = rowShift[y];
      for (let x = 0; x < w; x++) {
        let v = rnd();
        v = v * v * 0.9 + lift * 0.6;
        const g = Math.min(255, v * 255);
        const i = (y * w + x) * 4;
        d[i] = g * tint[0];
        d[i + 1] = g * tint[1];
        d[i + 2] = g * tint[2];
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [frame, w, h, tear, seed, tint]);
  return (
    <canvas
      ref={ref}
      width={w}
      height={h}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        imageRendering: "pixelated",
        opacity,
        ...style,
      }}
    />
  );
};

/** Thin scanlines for screens and static. */
export const Scanlines: React.FC<{ opacity?: number }> = ({ opacity = 0.18 }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      opacity,
      background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.9) 0 2px, transparent 2px 5px)",
      pointerEvents: "none",
    }}
  />
);
