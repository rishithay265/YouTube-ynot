import React from 'react';
import { AbsoluteFill, Audio, getStaticFiles, staticFile, useCurrentFrame } from 'remotion';
import META_JSON from './timeline/meta.json';
import PARAS from './timeline/paras.json';
import { W, FPS, FONT, C, clamp, easeOut, Icon, RECON_LABEL, STORY_LABEL } from './kit';

// తిరుమల: కుబేరుడి అప్పు, దేవస్థానం లెక్కలు: the beat player and the film chrome. 1920×1080, 30 fps.
// A scene is a pure function of its props (SP): it never calls useCurrentFrame, so the player can hold the scene before
// it on its last frame under a cross-fade, and a segment entry shows the same frame as the full film at the same second.

export type Mood = 'calm' | 'tense' | 'warm' | 'reveal';
/** One beat of the timeline (research/tirumala/build.py). All times are seconds on the film's clock. */
export type Beat = { scene: string; p: number; s: number; e: number; last: number; ch: number; cues: Record<string, number>; mood?: Mood };
/** What every scene receives. t: seconds since the beat began · d: the beat's length · T: film time · bt: the beat ·
 *  on(cue, dur = 0.45, delay = 0): 0 before the cue is spoken, rising to 1 over `dur` seconds from `delay` after it. */
export type SP = { t: number; d: number; T: number; bt: Beat; on: (k: string, dur?: number, delay?: number) => number };
export type Scene = React.FC<SP>;
/** story: a scene of the loan story (wedding, loan paper, feast): top-right label "కథ · చిత్రకారుడి ఊహ" · recon: a reconstruction of a
 *  real thing (old hundi, morning reading, counting hall, coins): top-right label "నమూనా చిత్రం · నిజమైన ఫోటో కాదు"; story wins over recon · chrome: false hides the chapter label ·
 *  nofade: the scene carries on from the one before with a hard cut instead of the cross-fade · src: text of the source strip.
 *  label: rarely needed: other text for the top-right label ; story and recon win over it. */
export type SceneMeta = { story?: boolean; recon?: boolean; chrome?: boolean; nofade?: boolean; src?: string; label?: string };
export type SegModule = { SCENES: Record<string, Scene>; META: Record<string, SceneMeta> };
export type SegTimeline = { seg: string; p0: number; p1: number; s: number; e: number; beats: Beat[] };
export type Chapter = { n: number; p: number; title: string; s: number; seg: string };
export type FilmMeta = { total: number; len: number; fps: number; audio: string; lead: number; voiceEnd: number; chapters: Chapter[]; segs: { id: string; p0: number; p1: number; s: number; e: number }[] };

export const FILM = META_JSON as FilmMeta;
export const TIRUMALA_LEN = FILM.len;
export const XFADE = 0.35;            // seconds of cross-fade between two scenes
export const CHAPTER_BIG = 3.0;       // seconds the chapter label stays large

/** Seconds since a cue was spoken (negative before it; -Infinity when the beat has no such cue). */
export const since = (sp: SP, k: string) => { const c = sp.bt.cues[k]; return c === undefined ? -Infinity : sp.T - c; };
/** The scene props of beat `bt` at film time T. */
export const propsAt = (bt: Beat, T: number): SP => ({
  t: T - bt.s, d: bt.e - bt.s, T, bt,
  on: (k, dur = 0.45, delay = 0) => { const c = bt.cues[k]; return c === undefined ? 0 : clamp((T - c - delay) / Math.max(dur, 1e-3)); },
});

const hasAudio = () => { try { return getStaticFiles().some((f) => f.name === FILM.audio); } catch { return false; } };

/** Placeholder scene: the paragraph number and its text. Scaffolds use it as "todo". */
export const Todo: Scene = ({ bt, t, d }) => (
  <AbsoluteFill style={{ background: `radial-gradient(1200px 800px at 30% 30%, #2a1a10 0%, ${C.teak} 70%)` }}>
    <div style={{ position: 'absolute', left: 120, top: 150, right: 120, color: C.cream }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 28 }}>
        <div style={{ fontFamily: FONT.head, fontSize: 150, color: C.gold, lineHeight: 1.1 }}>{bt.p}</div>
        <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 34, color: 'rgba(255,246,226,0.7)' }}>పేరా {bt.p} · scene “{bt.scene}” · {t.toFixed(1)} / {d.toFixed(1)} s</div>
      </div>
      <div style={{ fontFamily: FONT.body, fontWeight: 500, fontSize: 40, lineHeight: 1.55, marginTop: 18, maxHeight: 640, overflow: 'hidden' }}>{(PARAS as string[])[bt.p]}</div>
    </div>
  </AbsoluteFill>
);

/** Shown instead of a scene that the segment does not export, so a typo is seen at once and never crashes a render. */
const Missing: Scene = ({ bt }) => (
  <AbsoluteFill style={{ background: '#3a0d0a', alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: 64, color: '#fff' }}>scene “{bt.scene}” is not in SCENES</div>
    <div style={{ fontFamily: FONT.ui, fontWeight: 500, fontSize: 34, color: 'rgba(255,255,255,0.8)', marginTop: 12 }}>paragraph {bt.p} · {bt.s.toFixed(2)} s to {bt.e.toFixed(2)} s</div>
  </AbsoluteFill>
);

export type Part = { tl: SegTimeline; seg: SegModule };

/** The film: the scene of the current beat over the last frame of the scene before it, and the chrome on top.
 *  `parts` are segments in time order (scene names are looked up in the beat's own segment, so two segments may both have
 *  a scene called "intro"). Where the parts do not cover the film's clock (a single segment) a dark slate is shown. */
export const Player: React.FC<{ parts: Part[]; note?: string }> = ({ parts, note }) => {
  const T = useCurrentFrame() / FPS;
  const total = FILM.total;
  const black = Math.max(1 - clamp(T / 0.3), clamp((T - (total - 1.4)) / 1.2));
  const all = React.useMemo(() => parts.flatMap((pt) => pt.tl.beats.map((bt) => ({ bt, seg: pt.seg }))), [parts]);
  const k = all.findIndex((x) => T >= x.bt.s - 1e-6 && T < x.bt.e - 1e-6);
  const audio = hasAudio() ? <Audio src={staticFile(FILM.audio)} /> : null;
  const progress = (
    <div style={{ position: 'absolute', left: 0, bottom: 0, width: W, height: 7, background: 'rgba(24,14,8,0.7)' }}>
      <div style={{ width: clamp(T / total) * W, height: 7, background: C.gold }} />
      {FILM.chapters.slice(1).map((c) => <div key={c.n} style={{ position: 'absolute', left: (c.s / total) * W - 1, top: 0, width: 3, height: 7, background: C.teak }} />)}
    </div>
  );
  if (k < 0) {
    return (
      <AbsoluteFill style={{ background: C.teak, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 40, color: 'rgba(255,246,226,0.45)' }}>{note ?? 'no beat'} · {T.toFixed(2)} s is outside it</div>
        {progress}{audio}
      </AbsoluteFill>
    );
  }
  const { bt, seg } = all[k];
  const metaOf = (x?: { bt: Beat; seg: SegModule }): SceneMeta => (x ? (x.seg.META ?? {})[x.bt.scene] ?? {} : {});
  const sceneOf = (x: { bt: Beat; seg: SegModule }): Scene => (x.seg.SCENES ?? {})[x.bt.scene] ?? Missing;
  const sp = propsAt(bt, T); const t = sp.t;
  const m = metaOf(all[k]);
  const Sc = sceneOf(all[k]);
  const before = k > 0 && Math.abs(all[k - 1].bt.e - bt.s) < 1e-3 ? all[k - 1] : undefined;
  const prev = before?.bt; const pm = metaOf(before);
  const fade = !m.nofade && T > 1e-6;                      // the very first frame of the film sits under the fade from black
  const xf = fade ? clamp(t / XFADE) : 1;
  const Prev = before && xf < 1 ? sceneOf(before) : null;
  const nm = all[k + 1] ? metaOf(all[k + 1]) : undefined;
  const chap = FILM.chapters[bt.ch];
  const chromeOn = m.chrome !== false && !!chap;
  const tc = chap ? T - chap.s : 0;                       // seconds into the chapter
  const big = chromeOn ? 1 - clamp((tc - CHAPTER_BIG) / 0.5) : 0;
  const labelIn = chromeOn ? Math.min(clamp((tc - 0.3) / 0.4), clamp(t / 0.3 + (prev && pm.chrome !== false ? 1 : 0))) : 0;
  const labelOf = (q: SceneMeta) => (q.story ? STORY_LABEL : q.recon ? RECON_LABEL : q.label);
  const tr = labelOf(m);
  const prevTr = prev ? labelOf(pm) : undefined;
  const srcOut = nm && nm.src && nm.src === m.src ? 1 : clamp((bt.e - T) / 0.25);
  const srcIn = prev && pm.src === m.src ? 1 : clamp((t - 0.45) / 0.4);
  return (
    <AbsoluteFill style={{ background: C.teak, overflow: 'hidden' }}>
      {Prev && prev && <AbsoluteFill><Prev {...propsAt(prev, prev.e - 1 / FPS)} /></AbsoluteFill>}
      <AbsoluteFill style={{ opacity: xf }}><Sc {...sp} /></AbsoluteFill>
      {/* chapter label, top-left: large for the first seconds of its chapter */}
      {chromeOn && labelIn > 0 && (
        <div style={{ position: 'absolute', left: 56, top: 36, display: 'flex', alignItems: 'center', gap: 14, background: big > 0 ? `rgba(179,38,30,${0.55 + 0.4 * big})` : 'rgba(24,14,8,0.78)', borderRadius: 40, padding: '6px 26px 2px 8px',
          border: '1.5px solid rgba(231,178,74,0.65)', transform: `scale(${1 + 0.42 * easeOut(big)})`, transformOrigin: '0 0', opacity: labelIn, boxShadow: '0 6px 20px rgba(0,0,0,0.35)' }}>
          <div style={{ width: 42, height: 42, borderRadius: '50%', background: C.gold, color: C.teak, fontFamily: FONT.ui, fontWeight: 800, fontSize: 26, lineHeight: '46px', textAlign: 'center', marginTop: -4 }}>{chap.n + 1}</div>
          <div style={{ fontFamily: FONT.ui, fontWeight: 700, fontSize: 28, color: C.cream, lineHeight: 1.4, whiteSpace: 'nowrap' }}>{chap.title}</div>
        </div>
      )}
      {/* story or reconstruction label, top-right */}
      {tr && (
        <div style={{ position: 'absolute', right: 56, top: 40, display: 'flex', alignItems: 'center', gap: 10, fontFamily: FONT.ui, fontWeight: 700, fontSize: 25, color: C.cream, background: 'rgba(24,14,8,0.8)',
          borderRadius: 22, padding: '6px 20px 2px 16px', border: '1.5px solid rgba(231,178,74,0.6)', whiteSpace: 'nowrap', opacity: prevTr === tr ? 1 : xf }}>
          <span style={{ width: 11, height: 11, borderRadius: '50%', background: C.gold, display: 'inline-block', marginTop: -4 }} />{tr}
        </div>
      )}
      {/* source strip, bottom-left */}
      {m.src && (
        <div style={{ position: 'absolute', left: 56, bottom: 26, maxWidth: W - 112, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(24,14,8,0.84)', borderRadius: 8, padding: '6px 20px 5px 14px',
          borderLeft: `5px solid ${C.gold}`, opacity: Math.min(srcIn, srcOut) }}>
          <Icon k="doc" s={30} c={C.goldHi} />
          <div style={{ fontFamily: FONT.ui, fontWeight: 500, fontSize: 25, color: C.cream, lineHeight: 1.4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: '6px 0', margin: '-6px 0' /* room for త్మ్య, స్థ: overflow cuts at the padding edge */ }}>{m.src}</div>
        </div>
      )}
      {progress}
      {black > 0 && <AbsoluteFill style={{ background: '#000', opacity: black }} />}
      {audio}
    </AbsoluteFill>
  );
};

/** ONE segment on the film's own clock and with the film's own length: a still at second 412.5 shows what the full film
 *  shows at 412.5. Outside the segment's seconds it shows a slate. (Only the first 0.35 s of the segment differ from the
 *  full film: there the film cross-fades from the last scene of the segment before.) */
export const TirumalaSeg: React.FC<{ seg: SegModule; tl: SegTimeline }> = ({ seg, tl }) => {
  const parts = React.useMemo(() => [{ tl, seg }], [tl, seg]);
  return <Player parts={parts} note={`segment ${tl.seg} runs ${tl.s.toFixed(2)} s to ${tl.e.toFixed(2)} s`} />;
};
