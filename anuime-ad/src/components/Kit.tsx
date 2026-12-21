/**
 * Native AnUIme components, rebuilt from the live /themes page (anuime.com) so they
 * can be animated: each world has its own Button, Card, Input, Nav and Loader.
 *  Kira  - angled blade edges, cut corners, luminous focus trace, directional underline, blade energy charge
 *  Mochi - soft tactile shapes, layered soft surfaces, pearl focus, floating active marker, orbiting pearls
 *  Atlas - mechanical controls, modular panels, scanning indicator, docking brackets, assembly sequence
 */
import { interpolate, useCurrentFrame } from "remotion";
import { brand, fonts, worlds, type WorldId } from "../theme/tokens";

type P = { world: WorldId; style?: React.CSSProperties };

const cut = (c: number) =>
  `polygon(${c}px 0, 100% 0, 100% calc(100% - ${c}px), calc(100% - ${c}px) 100%, 0 100%, 0 ${c}px)`;

export const Button: React.FC<P & { label?: string; pressed?: number }> = ({ world, style, label, pressed = 0 }) => {
  const press = 1 - pressed * 0.06;
  if (world === "kira")
    return (
      <div
        style={{
          display: "inline-flex",
          padding: "26px 64px",
          background: worlds.kira.signal,
          color: worlds.kira.onAccent,
          clipPath: "polygon(22px 0, 100% 0, calc(100% - 22px) 100%, 0 100%)",
          font: `700 30px ${fonts.ui}`,
          letterSpacing: 2,
          transform: `scale(${press})`,
          boxShadow: `0 0 40px ${worlds.kira.signal}66`,
          ...style,
        }}
      >
        {label ?? "CONTINUE"}
      </div>
    );
  if (world === "mochi")
    return (
      <div
        style={{
          display: "inline-flex",
          padding: "24px 52px",
          borderRadius: 999,
          background: worlds.mochi.surface,
          color: worlds.mochi.text,
          font: `600 32px ${fonts.ui}`,
          boxShadow: `0 10px 30px ${worlds.mochi.accent}40, inset 0 -4px 0 ${worlds.mochi.blush}, 0 0 0 2px ${worlds.mochi.blush}`,
          transform: `scale(${press})`,
          ...style,
        }}
      >
        {label ?? "Continue"}
      </div>
    );
  return (
    <div
      style={{
        display: "inline-flex",
        padding: "24px 56px",
        background: worlds.atlas.text,
        color: worlds.atlas.onAccent,
        borderBottom: `6px solid ${worlds.atlas.muted}`,
        font: `600 28px ${fonts.mono}`,
        letterSpacing: 4,
        transform: `translateY(${pressed * 4}px)`,
        ...style,
      }}
    >
      {label ?? "CONTINUE"}
    </div>
  );
};

export const Card: React.FC<P & { title?: string; body?: string; width?: number }> = ({
  world,
  style,
  title = "Weekly report",
  body = "12 tasks shipped",
  width = 520,
}) => {
  const inner = (color: string, muted: string, font = fonts.ui) => (
    <>
      <div style={{ font: `600 34px ${font}`, color }}>{title}</div>
      <div style={{ font: `400 28px ${font}`, color: muted, marginTop: 18 }}>{body}</div>
    </>
  );
  if (world === "kira")
    return (
      <div style={{ width, position: "relative", ...style }}>
        <div style={{ position: "absolute", inset: 0, background: "rgba(201,203,214,0.45)", clipPath: cut(26) }} />
        <div
          style={{
            position: "relative",
            margin: 2,
            padding: "36px 40px",
            background: worlds.kira.surface,
            clipPath: cut(25),
          }}
        >
          {inner(worlds.kira.text, worlds.kira.muted)}
        </div>
      </div>
    );
  if (world === "mochi")
    return (
      <div style={{ width, position: "relative", ...style }}>
        <div
          style={{
            position: "absolute",
            inset: "16px -10px -14px 10px",
            borderRadius: 34,
            background: worlds.mochi.blush,
            opacity: 0.55,
          }}
        />
        <div
          style={{
            position: "relative",
            padding: "38px 42px",
            borderRadius: 34,
            background: worlds.mochi.surface,
            boxShadow: `0 18px 44px ${worlds.mochi.accent}38`,
            border: `2px solid ${worlds.mochi.blush}`,
          }}
        >
          {inner(worlds.mochi.text, worlds.mochi.muted)}
        </div>
      </div>
    );
  const tick = (pos: React.CSSProperties): React.CSSProperties => ({
    position: "absolute",
    width: 18,
    height: 18,
    borderColor: worlds.atlas.accent,
    borderStyle: "solid",
    borderWidth: 0,
    ...pos,
  });
  return (
    <div
      style={{
        width,
        position: "relative",
        padding: "36px 40px",
        background: worlds.atlas.surface,
        border: `2px solid ${worlds.atlas.accent}66`,
        ...style,
      }}
    >
      <div style={tick({ left: -2, top: -2, borderLeftWidth: 4, borderTopWidth: 4 })} />
      <div style={tick({ right: -2, bottom: -2, borderRightWidth: 4, borderBottomWidth: 4 })} />
      {inner(worlds.atlas.text, worlds.atlas.muted)}
    </div>
  );
};

export const Input: React.FC<P & { width?: number; focus?: number }> = ({ world, style, width = 520, focus = 1 }) => {
  const frame = useCurrentFrame();
  if (world === "kira")
    return (
      <div style={{ width, ...style }}>
        <div style={{ font: `600 22px ${fonts.mono}`, letterSpacing: 3, color: worlds.kira.text }}>WORKSPACE</div>
        <div
          style={{
            marginTop: 14,
            padding: "24px 26px",
            background: worlds.kira.surface,
            font: `400 28px ${fonts.ui}`,
            color: worlds.kira.muted,
            position: "relative",
          }}
        >
          Focus me
          <div
            style={{
              position: "absolute",
              left: 0,
              bottom: 0,
              height: 3,
              width: `${focus * 100}%`,
              background: `linear-gradient(90deg, ${worlds.kira.accent}, ${worlds.kira.signal})`,
              boxShadow: `0 0 18px ${worlds.kira.signal}`,
            }}
          />
        </div>
      </div>
    );
  if (world === "mochi")
    return (
      <div style={{ width, ...style }}>
        <div style={{ font: `600 26px ${fonts.ui}`, color: worlds.mochi.text }}>Workspace</div>
        <div
          style={{
            marginTop: 14,
            padding: "22px 28px",
            borderRadius: 24,
            background: worlds.mochi.surface,
            border: `2px solid ${focus > 0.5 ? worlds.mochi.accent : worlds.mochi.blush}`,
            font: `400 28px ${fonts.ui}`,
            color: worlds.mochi.muted,
            display: "flex",
            alignItems: "center",
            gap: 14,
          }}
        >
          <div
            style={{
              width: 16,
              height: 16,
              borderRadius: 99,
              background: worlds.mochi.accent,
              transform: `scale(${0.6 + 0.4 * Math.sin(frame / 8)})`,
              opacity: focus,
            }}
          />
          Focus me
        </div>
      </div>
    );
  const scan = (frame % 70) / 70;
  return (
    <div style={{ width, ...style }}>
      <div style={{ display: "flex", justifyContent: "space-between", font: `500 22px ${fonts.mono}`, letterSpacing: 3 }}>
        <span style={{ color: worlds.atlas.text }}>WORKSPACE</span>
        <span style={{ color: worlds.atlas.accent }}>READY</span>
      </div>
      <div
        style={{
          marginTop: 14,
          padding: "22px 26px",
          border: `2px solid ${worlds.atlas.accent}aa`,
          background: worlds.atlas.bg,
          font: `400 28px ${fonts.mono}`,
          color: worlds.atlas.muted,
          position: "relative",
          overflow: "hidden",
        }}
      >
        Focus me
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${scan * 100}%`,
            width: 3,
            background: worlds.atlas.accent,
            boxShadow: `0 0 16px ${worlds.atlas.accent}`,
            opacity: focus,
          }}
        />
      </div>
    </div>
  );
};

export const Nav: React.FC<P & { active?: number }> = ({ world, style, active = 1 }) => {
  const items = ["Overview", "Usage", "Billing"];
  if (world === "kira")
    return (
      <div style={{ display: "flex", gap: 44, font: `600 28px ${fonts.ui}`, letterSpacing: 2, ...style }}>
        {items.map((t, i) => (
          <div key={t} style={{ color: i === active ? worlds.kira.text : worlds.kira.muted, position: "relative", paddingBottom: 12 }}>
            {t.toUpperCase()}
            {i === active ? (
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 3, background: worlds.kira.signal }} />
            ) : null}
          </div>
        ))}
      </div>
    );
  if (world === "mochi")
    return (
      <div
        style={{
          display: "inline-flex",
          gap: 8,
          padding: 10,
          borderRadius: 999,
          background: worlds.mochi.surface,
          border: `2px solid ${worlds.mochi.blush}`,
          font: `500 28px ${fonts.ui}`,
          ...style,
        }}
      >
        {items.map((t, i) => (
          <div
            key={t}
            style={{
              padding: "14px 28px",
              borderRadius: 999,
              color: i === active ? worlds.mochi.onAccent : worlds.mochi.muted,
              background: i === active ? worlds.mochi.blush : "transparent",
              boxShadow: i === active ? `0 6px 16px ${worlds.mochi.accent}55` : "none",
            }}
          >
            {t}
          </div>
        ))}
      </div>
    );
  return (
    <div style={{ display: "flex", gap: 38, font: `500 26px ${fonts.mono}`, letterSpacing: 3, ...style }}>
      {items.map((t, i) => (
        <div key={t} style={{ position: "relative", padding: "10px 14px", color: i === active ? worlds.atlas.text : worlds.atlas.muted }}>
          <span style={{ opacity: 0.7 }}>0{i + 1} </span>
          {t.toUpperCase()}
          {i === active ? (
            <>
              <div style={{ position: "absolute", left: 0, top: 0, width: 14, height: 14, borderLeft: `3px solid ${brand.blue}`, borderTop: `3px solid ${brand.blue}` }} />
              <div style={{ position: "absolute", right: 0, bottom: 0, width: 14, height: 14, borderRight: `3px solid ${brand.blue}`, borderBottom: `3px solid ${brand.blue}` }} />
            </>
          ) : null}
        </div>
      ))}
    </div>
  );
};

export const Loader: React.FC<P & { size?: number }> = ({ world, style, size = 1 }) => {
  const frame = useCurrentFrame();
  if (world === "kira") {
    const p = (frame % 75) / 75;
    return (
      <div style={{ width: 360 * size, height: 10 * size, background: `${worlds.kira.accent}33`, position: "relative", transform: "skewX(-24deg)", ...style }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: `${interpolate(p, [0, 0.8, 1], [0, 100, 100])}%`,
            background: `linear-gradient(90deg, ${worlds.kira.accent}, ${worlds.kira.signal})`,
            boxShadow: `0 0 22px ${worlds.kira.signal}`,
            opacity: interpolate(p, [0.85, 1], [1, 0], { extrapolateLeft: "clamp" }),
          }}
        />
      </div>
    );
  }
  if (world === "mochi") {
    const r = 34 * size;
    return (
      <div style={{ width: r * 3, height: r * 3, position: "relative", ...style }}>
        {[0, 1, 2].map((i) => {
          const a = frame / 14 + (i * Math.PI * 2) / 3;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: r * 1.5 + Math.cos(a) * r - 10 * size,
                top: r * 1.5 + Math.sin(a) * r - 10 * size,
                width: 20 * size,
                height: 20 * size,
                borderRadius: 99,
                background: [worlds.mochi.accent, worlds.mochi.lavender, worlds.mochi.gold][i],
                boxShadow: `0 0 14px ${worlds.mochi.accent}88`,
              }}
            />
          );
        })}
      </div>
    );
  }
  const step = Math.floor(frame / 9) % 6;
  return (
    <div style={{ display: "flex", gap: 10 * size, ...style }}>
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            width: 34 * size,
            height: 34 * size,
            border: `2px solid ${worlds.atlas.accent}`,
            background: i < step ? worlds.atlas.accent : "transparent",
          }}
        />
      ))}
    </div>
  );
};

/** A small app screen assembled from the kit, used for world re-renders and the Studio canvas. */
export const MiniApp: React.FC<P & { width?: number; title?: string }> = ({ world, style, width = 760, title = "Launch board" }) => {
  const w = worlds[world];
  const radius = world === "mochi" ? 40 : 0;
  return (
    <div
      style={{
        width,
        padding: 44,
        background: w.bg,
        borderRadius: radius,
        border: `2px solid ${world === "mochi" ? worlds.mochi.blush : `${w.accent}55`}`,
        boxShadow: "0 40px 80px rgba(0,0,0,0.35)",
        display: "flex",
        flexDirection: "column",
        gap: 34,
        clipPath: world === "kira" ? cut(34) : undefined,
        ...style,
      }}
    >
      <div style={{ font: `700 44px ${fonts.display}`, color: w.text }}>{title}</div>
      <Nav world={world} />
      <Card world={world} width={width - 88} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Button world={world} />
        <Loader world={world} size={world === "kira" ? 0.6 : 0.9} />
      </div>
    </div>
  );
};
