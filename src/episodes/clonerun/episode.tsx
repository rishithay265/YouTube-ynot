// Clone and Run: generic 16:9 episode driven by public/clonerun/<id>/timeline.json.
// Every number on screen comes from a real run recorded in an isolated sandbox (casts/*.json)
// or from the repo's live metadata. Nothing here invents results.
import React from 'react';
import {
  AbsoluteFill, Audio, CalculateMetadataFunction, Easing, Img, Loop, OffthreadVideo, Sequence, interpolate,
  spring, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import { loadFont as loadSpace } from '@remotion/google-fonts/SpaceGrotesk';
import { loadFont as loadJB } from '@remotion/google-fonts/JetBrainsMono';

loadSpace('normal', { weights: ['500', '700'], subsets: ['latin'] });
loadJB('normal', { weights: ['400', '700'], subsets: ['latin'] });

export const FPS = 30;
const C = {
  ink: '#0F1218', ink2: '#161B24', ink3: '#1E2530', run: '#FF7A1A', cyan: '#3DDCFF', white: '#F2F4F8',
  slate: '#8A93A6', works: '#3DDC84', meh: '#FFC23D', broken: '#FF4D4D',
};
const SANS = 'Space Grotesk';
const MONO = 'JetBrains Mono';
const VERDICT_COLOR: Record<string, string> = { WORKS: C.works, MEH: C.meh, BROKEN: C.broken };

// ---------- types ----------
type CastLine = [number, string];
type CastStep = { cmd?: string; comment?: string; start: number; end?: number; exit?: number; lines?: CastLine[] };
type Cast = { name: string; steps: CastStep[] };
type Repo = { name: string; stars?: number; lang?: string; license?: string; created?: string; desc: string };
type Seg = {
  type: 'cold' | 'title' | 'repo' | 'term' | 'media' | 'claim' | 'verdict' | 'board' | 'end' | 'card';
  start: number; dur: number;
  rank?: number; total?: number; repo?: Repo;
  cast?: string; steps?: number[]; label?: string; maxLines?: number;
  src?: string; kind?: 'img' | 'video'; bg?: string; caption?: string; fit?: 'contain' | 'cover'; zoom?: [number, number]; loopDur?: number;
  claim?: string; measured?: string; ok?: boolean | 'partial'; source?: string;
  verdict?: 'WORKS' | 'MEH' | 'BROKEN'; scores?: Record<string, number>; line?: string;
  rows?: { name: string; verdict: 'WORKS' | 'MEH' | 'BROKEN'; note: string }[];
  title?: string; sub?: string; kicker?: string; lines?: string[]; images?: string[];
  chip?: string; // persistent top-left chip, e.g. "#2 · owner/repo"
};
export type Timeline = { id: string; duration: number; vo?: string; music?: string; musicVol?: number; segments: Seg[] };
export type EpProps = { id: string; timeline?: Timeline; casts?: Record<string, Cast> };

export const episodeMetadata: CalculateMetadataFunction<EpProps> = async ({ props }) => {
  const tl: Timeline = await fetch(staticFile(`clonerun/${props.id}/timeline.json`)).then((r) => r.json());
  const names = Array.from(new Set(tl.segments.filter((s) => s.cast).map((s) => s.cast as string)));
  const casts: Record<string, Cast> = {};
  for (const n of names) casts[n] = await fetch(staticFile(`clonerun/${props.id}/casts/${n}.json`)).then((r) => r.json());
  return { durationInFrames: Math.ceil(tl.duration * FPS), props: { ...props, timeline: tl, casts } };
};

const ease = Easing.bezier(0.33, 0, 0.2, 1);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const fmtStars = (n?: number) => (n === undefined ? '—' : n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `${n}`);
const fmtDur = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s` : `${s.toFixed(1)}s`);

// ---------- backdrop ----------
const Backdrop: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <AbsoluteFill style={{
        backgroundImage: `linear-gradient(${C.ink3} 1px, transparent 1px), linear-gradient(90deg, ${C.ink3} 1px, transparent 1px)`,
        backgroundSize: '64px 64px', backgroundPosition: `0 ${(f * 0.3) % 64}px`, opacity: 0.45,
      }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, transparent 30%, ${C.ink} 85%)` }} />
    </AbsoluteFill>
  );
};

const useIn = (delay = 0, damping = 18) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: f - delay, fps, config: { damping, mass: 0.7 } });
};

const Chip: React.FC<{ text: string }> = ({ text }) => {
  const p = useIn(0);
  return (
    <div style={{ position: 'absolute', left: 64, top: 48, display: 'flex', alignItems: 'center', gap: 14, opacity: p,
      transform: `translateX(${(1 - p) * -30}px)`, fontFamily: MONO, fontSize: 26, color: C.white,
      background: 'rgba(22,27,36,0.85)', border: `1px solid ${C.ink3}`, borderRadius: 10, padding: '10px 18px' }}>
      <span style={{ color: C.run, fontWeight: 700 }}>▶</span>{text}
    </div>
  );
};

const Bug: React.FC = () => (
  <div style={{ position: 'absolute', right: 56, bottom: 40, fontFamily: MONO, fontSize: 22, color: C.slate, opacity: 0.8 }}>
    <span style={{ color: C.run }}>▶</span> clone <span style={{ color: C.cyan }}>&amp;</span> run
  </div>
);

// ---------- cold open ----------
const Cold: React.FC<{ s: Seg }> = ({ s }) => {
  const f = useCurrentFrame();
  const lines = s.lines ?? [];
  const per = (s.dur * FPS) / Math.max(1, lines.length);
  const i = Math.min(lines.length - 1, Math.floor(f / per));
  const local = f - i * per;
  const imgs = s.images ?? [];
  return (
    <AbsoluteFill>
      {imgs.length > 0 && (
        <AbsoluteFill style={{ opacity: 0.35 }}>
          <Img src={staticFile(imgs[i % imgs.length])} style={{ width: '100%', height: '100%', objectFit: 'cover',
            transform: `scale(${1.05 + local / per * 0.06})`, filter: 'blur(2px) saturate(0.8)' }} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: 160 }}>
        <div key={i} style={{ fontFamily: SANS, fontWeight: 700, fontSize: 92, lineHeight: 1.08, color: C.white, textAlign: 'center',
          opacity: interpolate(local, [0, 6], [0, 1], clamp), transform: `translateY(${interpolate(local, [0, 10], [24, 0], { ...clamp, easing: ease })}px)` }}>
          {renderMarked(lines[i] ?? '')}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// *word* -> run orange, _word_ -> cyan
function renderMarked(t: string) {
  const parts = t.split(/(\*[^*]+\*|_[^_]+_)/g);
  return parts.map((p, k) => p.startsWith('*') ? <span key={k} style={{ color: C.run }}>{p.slice(1, -1)}</span>
    : p.startsWith('_') ? <span key={k} style={{ color: C.cyan }}>{p.slice(1, -1)}</span> : <span key={k}>{p}</span>);
}

// ---------- title sting ----------
const Title: React.FC<{ s: Seg }> = ({ s }) => {
  const f = useCurrentFrame();
  const p = useIn(0, 14);
  const logoP = useIn(4, 12);
  const out = interpolate(f, [s.dur * FPS - 10, s.dur * FPS], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: out }}>
      <Img src={staticFile('clonerun/brand/logo-mark-t.png')} style={{ width: 260, height: 260, transform: `scale(${logoP}) rotate(${(1 - logoP) * -20}deg)` }} />
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 120, color: C.white, marginTop: 20, letterSpacing: -2, opacity: p }}>
        Clone <span style={{ color: C.cyan }}>and</span> <span style={{ color: C.run }}>Run</span>
      </div>
      {s.title && <div style={{ fontFamily: MONO, fontSize: 38, color: C.slate, marginTop: 18, opacity: interpolate(f, [14, 26], [0, 1], clamp) }}>
        {s.title}</div>}
    </AbsoluteFill>
  );
};

// ---------- generic card (section headers, notes) ----------
const Card: React.FC<{ s: Seg }> = ({ s }) => {
  const p = useIn(0);
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: 180 }}>
      {s.kicker && <div style={{ fontFamily: MONO, fontSize: 30, color: C.run, letterSpacing: 4, opacity: p }}>{s.kicker}</div>}
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 84, color: C.white, textAlign: 'center', lineHeight: 1.1, marginTop: 18,
        opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>{renderMarked(s.title ?? '')}</div>
      {s.sub && <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 40, color: C.slate, marginTop: 26, textAlign: 'center', opacity: p }}>{renderMarked(s.sub)}</div>}
    </AbsoluteFill>
  );
};

// ---------- repo intro card ----------
const RepoCard: React.FC<{ s: Seg }> = ({ s }) => {
  const f = useCurrentFrame();
  const r = s.repo as Repo;
  const [owner, name] = r.name.split('/');
  const p = useIn(0, 16);
  const starsShown = r.stars ? Math.round(interpolate(f, [8, 38], [0, r.stars], { ...clamp, easing: ease })) : undefined;
  const stat = (label: string, value: string, d: number) => (
    <div style={{ opacity: interpolate(f, [d, d + 10], [0, 1], clamp), transform: `translateY(${interpolate(f, [d, d + 12], [16, 0], clamp)}px)` }}>
      <div style={{ fontFamily: MONO, fontSize: 22, color: C.slate, letterSpacing: 2 }}>{label}</div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 46, color: C.white, marginTop: 4 }}>{value}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ padding: '150px 140px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 28, opacity: p }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 200, color: C.run, lineHeight: 0.9, transform: `scale(${0.7 + 0.3 * p})`, transformOrigin: 'left bottom' }}>
          #{s.rank}</div>
        <div style={{ fontFamily: MONO, fontSize: 30, color: C.slate }}>of {s.total}</div>
      </div>
      <div style={{ marginTop: 30, fontFamily: MONO, fontSize: 40, color: C.slate, opacity: p }}>{owner}/</div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 108, color: C.white, letterSpacing: -2, lineHeight: 1, opacity: p,
        transform: `translateX(${(1 - p) * -40}px)` }}>{name}</div>
      <div style={{ marginTop: 30, maxWidth: 1450, fontFamily: SANS, fontWeight: 500, fontSize: 40, color: '#C9CFDA', lineHeight: 1.3,
        opacity: interpolate(f, [12, 24], [0, 1], clamp) }}>{r.desc}</div>
      <div style={{ display: 'flex', gap: 90, marginTop: 56 }}>
        {stat('STARS', starsShown !== undefined ? starsShown.toLocaleString('en-US') : '—', 8)}
        {stat('LANGUAGE', r.lang ?? '—', 14)}
        {stat('LICENSE', r.license ?? 'none', 20)}
        {stat('CREATED', r.created ?? '—', 26)}
      </div>
    </AbsoluteFill>
  );
};

// ---------- terminal replay ----------
const Window: React.FC<{ title: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ title, children, style }) => (
  <div style={{ position: 'absolute', left: 120, top: 120, width: 1680, height: 820, borderRadius: 18, overflow: 'hidden',
    background: '#0A0D12', border: `1px solid ${C.ink3}`, boxShadow: '0 40px 120px rgba(0,0,0,0.55)', ...style }}>
    <div style={{ height: 52, background: C.ink2, display: 'flex', alignItems: 'center', gap: 10, padding: '0 20px' }}>
      {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <div key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c }} />)}
      <div style={{ flex: 1, textAlign: 'center', fontFamily: MONO, fontSize: 20, color: C.slate }}>{title}</div>
    </div>
    <div style={{ position: 'relative', height: 768 }}>{children}</div>
  </div>
);

const LINE_H = 34;
const Terminal: React.FC<{ s: Seg; cast: Cast }> = ({ s, cast }) => {
  const f = useCurrentFrame();
  const total = s.dur * FPS;
  const steps = (s.steps ?? cast.steps.map((_, i) => i)).map((i) => cast.steps[i]).filter(Boolean);
  // allocate frames per step: typing + output, weighted by output size
  const w = steps.map((st) => (st.comment ? 1.2 : 1.6 + Math.sqrt(Math.min(40, st.lines?.length ?? 0)) * 0.5));
  const wsum = w.reduce((a, b) => a + b, 0);
  const alloc = w.map((x) => (x / wsum) * (total - 12));
  const rows: { text: string; kind: 'cmd' | 'out' | 'comment' | 'exit'; exit?: number }[] = [];
  let acc = 6;
  let timelapse: { real: number; p: number } | null = null;
  steps.forEach((st, k) => {
    const a = alloc[k];
    const lf = f - acc;
    if (lf >= 0) {
      if (st.comment) {
        const n = Math.floor(interpolate(lf, [0, Math.min(a * 0.5, st.comment.length / 3 + 4)], [0, st.comment.length], clamp));
        rows.push({ text: `# ${st.comment.slice(0, n)}`, kind: 'comment' });
      } else {
        const cmd = st.cmd ?? '';
        const typeF = Math.min(a * 0.3, cmd.length / 3.5 + 4);
        const n = Math.floor(interpolate(lf, [0, typeF], [0, cmd.length], clamp));
        rows.push({ text: cmd.slice(0, n), kind: 'cmd' });
        const lines = st.lines ?? [];
        if (lf > typeF && lines.length) {
          const outP = interpolate(lf, [typeF, a * 0.92], [0, 1], clamp);
          const shown = Math.ceil(outP * lines.length);
          lines.slice(0, shown).forEach((l) => rows.push({ text: l[1], kind: 'out' }));
          const real = (st.end ?? st.start) - st.start;
          if (real > 4 && outP < 1) timelapse = { real, p: outP };
        }
        if (lf > a * 0.94 && st.exit !== undefined && st.exit !== 0) rows.push({ text: `exit ${st.exit}`, kind: 'exit', exit: st.exit });
      }
    }
    acc += a;
  });
  const maxLines = s.maxLines ?? 20;
  const visible = rows.slice(-maxLines);
  const tl = timelapse as { real: number; p: number } | null;
  return (
    <Window title={s.label ?? `${cast.name} — bash`}>
      <div style={{ padding: '26px 34px', fontFamily: MONO, fontSize: 25, lineHeight: `${LINE_H}px`, color: '#D6DCE6' }}>
        {visible.map((r, i) => (
          <div key={i} style={{ whiteSpace: 'pre', overflow: 'hidden', textOverflow: 'ellipsis',
            color: r.kind === 'comment' ? C.slate : r.kind === 'exit' ? C.broken : r.kind === 'cmd' ? C.white : '#B8C0CC',
            fontStyle: r.kind === 'comment' ? 'italic' : 'normal' }}>
            {r.kind === 'cmd' && <span style={{ color: C.works }}>$ </span>}
            {r.kind === 'exit' ? `✗ ${r.text}` : r.text}
            {i === visible.length - 1 && r.kind === 'cmd' && f % 30 < 18 && <span style={{ background: C.white, color: C.white }}>▌</span>}
          </div>
        ))}
      </div>
      {tl && (
        <div style={{ position: 'absolute', right: 26, top: 22, fontFamily: MONO, fontSize: 24, color: C.ink, background: C.cyan,
          borderRadius: 8, padding: '6px 14px', fontWeight: 700 }}>
          ⏩ {fmtDur(tl.real * tl.p)} real time
        </div>
      )}
    </Window>
  );
};

// ---------- media (screenshots, renders, recordings) ----------
const Media: React.FC<{ s: Seg }> = ({ s }) => {
  const f = useCurrentFrame();
  const total = s.dur * FPS;
  const [z0, z1] = s.zoom ?? [1, 1.06];
  const z = interpolate(f, [0, total], [z0, z1], { ...clamp, easing: ease });
  const p = useIn(0);
  const style: React.CSSProperties = { width: '100%', height: '100%', objectFit: s.fit ?? 'contain', transform: `scale(${z})` };
  return (
    <>
      <Window title={s.label ?? ''} style={{ opacity: p, transform: `translateY(${(1 - p) * 40}px)`, background: '#0A0D12' }}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: s.bg ?? (s.fit === 'cover' ? '#000' : '#0A0D12') }}>
          {s.kind === 'video' ? (s.loopDur
            ? <Loop durationInFrames={Math.floor(s.loopDur * FPS)}><OffthreadVideo src={staticFile(s.src as string)} muted style={style} /></Loop>
            : <OffthreadVideo src={staticFile(s.src as string)} muted style={style} />)
            : <Img src={staticFile(s.src as string)} style={style} />}
        </div>
      </Window>
      {s.caption && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 52, textAlign: 'center', fontFamily: SANS, fontWeight: 500, fontSize: 34,
          color: C.white, opacity: interpolate(f, [8, 18], [0, 1], clamp) }}>
          <span style={{ background: 'rgba(15,18,24,0.85)', padding: '8px 20px', borderRadius: 10 }}>{renderMarked(s.caption)}</span>
        </div>
      )}
    </>
  );
};

// ---------- README claim vs measured ----------
const Claim: React.FC<{ s: Seg }> = ({ s }) => {
  const f = useCurrentFrame();
  const a = useIn(0);
  const b = useIn(18);
  const col = s.ok === true ? C.works : s.ok === 'partial' ? C.meh : C.broken;
  const mark = s.ok === true ? '✓' : s.ok === 'partial' ? '≈' : '✗';
  const box = (label: string, text: string, p: number, accent: string, x: number) => (
    <div style={{ position: 'absolute', left: x, top: 250, width: 780, height: 480, borderRadius: 22, background: C.ink2,
      border: `2px solid ${accent}`, padding: 50, opacity: p, transform: `translateY(${(1 - p) * 40}px)` }}>
      <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 3, color: accent }}>{label}</div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 58, color: C.white, marginTop: 28, lineHeight: 1.15 }}>{renderMarked(text)}</div>
    </div>
  );
  return (
    <AbsoluteFill>
      {box('THE README SAYS', s.claim ?? '', a, C.slate, 140)}
      {box('WE MEASURED', s.measured ?? '', b, col, 1000)}
      <div style={{ position: 'absolute', left: 1000 + 780 - 70, top: 210, width: 110, height: 110, borderRadius: 55, background: col,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 70, fontWeight: 700, color: C.ink, fontFamily: SANS,
        transform: `scale(${spring({ frame: f - 30, fps: FPS, config: { damping: 9 } })})` }}>{mark}</div>
      {s.source && <div style={{ position: 'absolute', left: 140, top: 770, fontFamily: MONO, fontSize: 22, color: C.slate }}>{s.source}</div>}
    </AbsoluteFill>
  );
};

// ---------- verdict stamp ----------
const Verdict: React.FC<{ s: Seg }> = ({ s }) => {
  const f = useCurrentFrame();
  const v = s.verdict ?? 'MEH';
  const col = VERDICT_COLOR[v];
  const st = spring({ frame: f - 6, fps: FPS, config: { damping: 8, mass: 0.8 } });
  const scores = Object.entries(s.scores ?? {});
  return (
    <AbsoluteFill style={{ alignItems: 'center' }}>
      <div style={{ marginTop: 130, fontFamily: MONO, fontSize: 30, color: C.slate, letterSpacing: 4 }}>VERDICT · {s.repo?.name ?? ''}</div>
      <div style={{ marginTop: 30, border: `10px solid ${col}`, borderRadius: 24, padding: '10px 70px', fontFamily: SANS, fontWeight: 700,
        fontSize: 190, color: col, letterSpacing: 6, transform: `scale(${interpolate(st, [0, 1], [2.2, 1])}) rotate(-4deg)`, opacity: Math.min(1, st * 1.5) }}>
        {v}
      </div>
      <div style={{ display: 'flex', gap: 70, marginTop: 70 }}>
        {scores.map(([k, val], i) => {
          const p = interpolate(f, [24 + i * 6, 44 + i * 6], [0, 1], { ...clamp, easing: ease });
          return (
            <div key={k} style={{ width: 360 }}>
              <div style={{ fontFamily: MONO, fontSize: 24, color: C.slate, letterSpacing: 2 }}>{k.toUpperCase()}</div>
              <div style={{ height: 14, background: C.ink3, borderRadius: 7, marginTop: 12, overflow: 'hidden' }}>
                <div style={{ width: `${(val / 10) * 100 * p}%`, height: '100%', background: col }} />
              </div>
              <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 44, color: C.white, marginTop: 8 }}>{(val * p).toFixed(0)}<span style={{ color: C.slate, fontSize: 28 }}>/10</span></div>
            </div>
          );
        })}
      </div>
      {s.line && <div style={{ marginTop: 50, maxWidth: 1400, textAlign: 'center', fontFamily: SANS, fontWeight: 500, fontSize: 40, color: C.white,
        opacity: interpolate(f, [40, 54], [0, 1], clamp) }}>{renderMarked(s.line)}</div>}
    </AbsoluteFill>
  );
};

// ---------- scoreboard ----------
const Board: React.FC<{ s: Seg }> = ({ s }) => {
  const f = useCurrentFrame();
  const rows = s.rows ?? [];
  return (
    <AbsoluteFill style={{ padding: '120px 160px' }}>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 72, color: C.white }}>{s.title ?? 'The scoreboard'}</div>
      <div style={{ marginTop: 40 }}>
        {rows.map((r, i) => {
          const p = interpolate(f, [10 + i * 7, 24 + i * 7], [0, 1], { ...clamp, easing: ease });
          return (
            <div key={r.name} style={{ display: 'flex', alignItems: 'center', height: 104, borderBottom: `1px solid ${C.ink3}`, opacity: p,
              transform: `translateX(${(1 - p) * -40}px)` }}>
              <div style={{ width: 80, fontFamily: SANS, fontWeight: 700, fontSize: 44, color: C.run }}>{i + 1}</div>
              <div style={{ width: 760, fontFamily: MONO, fontSize: 36, color: C.white }}>{r.name}</div>
              <div style={{ width: 260 }}>
                <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 34, color: VERDICT_COLOR[r.verdict], border: `3px solid ${VERDICT_COLOR[r.verdict]}`,
                  borderRadius: 10, padding: '4px 16px' }}>{r.verdict}</span>
              </div>
              <div style={{ flex: 1, fontFamily: SANS, fontWeight: 500, fontSize: 30, color: C.slate }}>{r.note}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- end screen (leaves room for YouTube end-screen elements) ----------
const End: React.FC<{ s: Seg }> = ({ s }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: interpolate(f, [0, 12], [0, 1], clamp) }}>
      <Img src={staticFile('clonerun/brand/endscreen-1920x1080.png')} style={{ width: '100%', height: '100%' }} />
      {s.sub && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 60, textAlign: 'center', fontFamily: MONO, fontSize: 26, color: C.slate }}>{s.sub}</div>}
    </AbsoluteFill>
  );
};

const SegView: React.FC<{ s: Seg; casts: Record<string, Cast> }> = ({ s, casts }) => {
  switch (s.type) {
    case 'cold': return <Cold s={s} />;
    case 'title': return <Title s={s} />;
    case 'card': return <Card s={s} />;
    case 'repo': return <RepoCard s={s} />;
    case 'term': return s.cast && casts[s.cast] ? <Terminal s={s} cast={casts[s.cast]} /> : null;
    case 'media': return <Media s={s} />;
    case 'claim': return <Claim s={s} />;
    case 'verdict': return <Verdict s={s} />;
    case 'board': return <Board s={s} />;
    case 'end': return <End s={s} />;
    default: return null;
  }
};

export const CloneRunEpisode: React.FC<EpProps> = ({ timeline, casts }) => {
  if (!timeline) return null;
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Backdrop />
      {timeline.segments.map((s, i) => (
        <Sequence key={i} from={Math.round(s.start * FPS)} durationInFrames={Math.max(1, Math.round(s.dur * FPS))}>
          <SegView s={s} casts={casts ?? {}} />
          {s.chip && <Chip text={s.chip} />}
          {s.type !== 'end' && s.type !== 'title' && <Bug />}
        </Sequence>
      ))}
      {timeline.vo && <Audio src={staticFile(timeline.vo)} />}
      {timeline.music && <Audio src={staticFile(timeline.music)} volume={timeline.musicVol ?? 0.08} loop />}
    </AbsoluteFill>
  );
};
