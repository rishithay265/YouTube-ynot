import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, getStaticFiles, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import timing from './timing.json';
import { T, PLACES } from './data';
import { Shot3D, Rig } from './three/Shot3D';
import { MapScene, MapProps } from './scenes/Map';
import { Instruments, CvrLine } from './scenes/Instruments';
import { TitleCard, ChapterCard, CvrCard, Countdown, PeopleCard, Still, Clip } from './scenes/Cards';
import { Grade, Bars, ReconTag, LowerThird, Flash, shake, C, F } from './ui';

// "Miracle on the Hudson": the whole film is laid out on the narration clock in timing.json (written by
// research/hudson/build_vo.py from SCRIPT.md). Shots are anchored to narration items, so re-voicing the script
// only moves the cuts. Chapters 0-1 are cut in full; 2-7 have key shots only (the rest shows a slate).

const FPS = 30;
type Item = { kind: string; text: string; start: number; end: number; t?: string; who?: string };
type Chap = { id: string; title: string; start: number; end: number; items: Item[] };
const CH = (timing as unknown as { chapters: Chap[]; duration: number }).chapters;
export const HUDSON_LEN = Math.ceil(((timing as { duration: number }).duration + 1.5) * FPS);

const it = (c: number, i: number) => CH[c].items[i];
const S = (c: number, i: number) => it(c, i).start; // item start (s)
const E = (c: number, i: number) => it(c, i).end;
const parseClk = (s: string) => { const [h, m, sec] = s.split(':').map(Number); return (h - 15) * 3600 + (m - 24) * 60 + sec; };
const cvr = (c: number, i: number, at?: number): CvrLine => { const x = it(c, i); return { t: parseClk(x.t!), who: x.who!, text: x.text, at }; };

type Kind = '3d' | 'map' | 'panel' | 'card' | 'clip' | 'still';
type Shot = { a: number; b: number; kind: Kind; el: React.ReactNode; over?: React.ReactNode; cvrCard?: boolean };

const map = (p: Omit<MapProps, 'dur'>) => p;
const LGA = { lat: 40.785, lon: -73.885 };

function shots(): Shot[] {
  const L: Shot[] = [];
  const add = (a: number, b: number, kind: Kind, el: React.ReactNode, over?: React.ReactNode, cvrCard = false) => L.push({ a, b, kind, el, over, cvrCard });
  const s3 = (rig: Rig, clock0: number, rate = 1, seed = 1, zoom = 1) => <Shot3D rig={rig} clock0={clock0} rate={rate} seed={seed} zoom={zoom} />;

  // ---------- 0 | Cold open ----------
  const strikeCut = S(0, 2) + 2.6;              // the engine shot's impact lands on "...lose almost all their thrust"
  add(0, S(0, 1) + 0.2, '3d', s3('chase', 183.0, 1, 2));
  add(S(0, 1) + 0.2, S(0, 2) + 0.9, '3d', s3('geese', T.strike - 1.2 - (S(0, 2) + 0.9 - S(0, 1) - 0.2), 1, 3));
  add(S(0, 2) + 0.9, S(0, 3), '3d', s3('engine', T.strike - (strikeCut - S(0, 2) - 0.9), 1, 4),
    <ImpactFX at={strikeCut - S(0, 2) - 0.9} />);
  add(S(0, 3), S(0, 4) - 0.1, 'card', <CvrCard time="15:27:10.4" who="CAPTAIN" text={it(0, 3).text} dur={S(0, 4) - 0.1 - S(0, 3)} />, undefined, true);
  add(S(0, 4) - 0.1, S(0, 6), 'map', <MapScene dur={S(0, 6) - S(0, 4) + 0.1} {...map({ from: { lat: 40.83, lon: -73.93, z: 34 }, to: { lat: 40.82, lon: -73.95, z: 40 }, clock0: T.strike + 6, clock1: T.strike + 40, showTrack: true, showPlane: true, rings: true, labels: ['LGA', 'TEB'] })} />);
  add(S(0, 6), S(0, 7), '3d', s3('side', T.strike + 25, 1, 5));
  add(S(0, 7), E(0, 8) + 0.1, 'card', <Countdown seconds={T.touchdown - T.strike} dur={E(0, 8) + 0.1 - S(0, 7)} />);

  // ---------- 1 | An ordinary Thursday ----------
  add(E(0, 8) + 0.1, S(1, 1), 'card', <TitleCard dur={S(1, 1) - E(0, 8) - 0.1} />);
  add(S(1, 1), S(1, 2), 'map', <MapScene dur={S(1, 2) - S(1, 1)} {...map({ from: { lat: 40.80, lon: -73.93, z: 31 }, to: { ...LGA, z: 70 }, clock0: 0, clock1: 0, labels: ['LGA'] })} />);
  add(S(1, 2), S(1, 2) + 4.6, '3d', s3('side', 125, 1, 6), <LowerThird kicker="AIRBUS A320-214 · N106US" text="US Airways Flight 1549 · LaGuardia → Charlotte" inAt={12} />);
  add(S(1, 2) + 4.6, S(1, 5), '3d', s3('front', 140, 1, 7));
  add(S(1, 5), S(1, 8), 'card', <PeopleCard dur={S(1, 8) - S(1, 5)} stage={[0.2, S(1, 6) - S(1, 5) + 0.3, S(1, 7) - S(1, 5) + 0.6]} />);
  add(S(1, 8), S(1, 11), 'still', <Still src="hudson/stills/cockpit.jpg" dur={S(1, 11) - S(1, 8)} grade="saturate(0.85) contrast(1.05)" />,
    <><LowerThird kicker="CREW" text="Last leg of a four-day trip" inAt={10} /></>);
  add(S(1, 11), S(1, 12), 'map', <MapScene dur={S(1, 12) - S(1, 11)} {...map({ from: { ...LGA, z: 60 }, to: { lat: 40.778, lon: -73.879, z: 120 }, clock0: T.clearance - 1.5, clock1: T.clearance + 3, runway4: true, labels: ['LGA'], title: 'RUNWAY 4 · CLEARED FOR TAKEOFF' })} />);
  add(S(1, 12), S(1, 14), 'panel', <Instruments dur={S(1, 14) - S(1, 12)} clock0={T.thrust + 1} rate={1.6} />);
  add(S(1, 14), S(1, 16), 'clip', <Clip src="hudson/clips/cockpit.mp4" startFrom={0} zoom={1.08} mirror grade="saturate(0.8) contrast(1.04) brightness(0.92) hue-rotate(-6deg)" />);
  add(S(1, 16), S(1, 17), '3d', s3('chase', T.liftoff + 6, 1, 8));
  add(S(1, 17), S(1, 20), 'map', <MapScene dur={S(1, 20) - S(1, 17)} {...map({ from: { lat: 40.80, lon: -73.88, z: 34 }, to: { lat: 40.82, lon: -73.89, z: 30 }, clock0: T.liftoff, clock1: 178, showTrack: true, showPlane: true, labels: ['LGA'] })} />);
  add(S(1, 20), S(1, 23), 'map', <MapScene dur={S(1, 23) - S(1, 20)} {...map({ from: { lat: 40.835, lon: -73.885, z: 70 }, to: { lat: 40.843, lon: -73.892, z: 110 }, clock0: 178, clock1: 186, showTrack: true, showPlane: true, radarDots: true, title: 'RADAR · UNIDENTIFIED PRIMARY TARGETS' })} />);
  add(S(1, 23), CH[1].end, '3d', s3('geese', T.strike - 2.9, 0.6, 9));

  // ---------- 2 | Birds (key shots) ----------
  add(S(2, 4), S(2, 6), '3d', s3('geese', T.strike - 3.4, 0.5, 10));
  add(S(2, 6), S(2, 9), '3d', s3('engine', T.strike - 1.6, 0.35, 11), <ImpactFX at={1.6 / 0.35} small />);
  add(S(2, 9), S(2, 16), 'panel', <Instruments dur={S(2, 16) - S(2, 9)} clock0={T.strike - 2} rate={0.8}
    lines={[cvr(2, 2, 0), cvr(2, 14, S(2, 14) - S(2, 9)), cvr(2, 15, S(2, 15) - S(2, 9))]} focus="engines" />);
  add(S(2, 26) - 0.3, S(2, 29), 'panel', <Instruments dur={S(2, 29) - S(2, 26) + 0.3} clock0={T.strike + 9} rate={0.6}
    lines={[cvr(2, 26, 0.3), cvr(2, 27, S(2, 27) - S(2, 26) + 0.3), cvr(2, 28, S(2, 28) - S(2, 26) + 0.3)]} />);

  // ---------- 3 | Three runways, no engines (key shots) ----------
  add(S(3, 0), S(3, 4), 'map', <MapScene dur={S(3, 4) - S(3, 0)} {...map({ from: { lat: 40.85, lon: -73.93, z: 36 }, to: { lat: 40.84, lon: -73.95, z: 32 }, clock0: T.strike + 2, clock1: T.peak + 8, showTrack: true, showPlane: true, rings: true, labels: ['LGA', 'TEB', 'GWB'] })} />);
  add(S(3, 4), S(3, 5), 'card', <CvrCard time="15:27:32.9" who="CAPTAIN (RADIO)" text={it(3, 4).text} dur={S(3, 5) - S(3, 4)} note="RADIO TRANSMISSION · NTSB TRANSCRIPT, VERBATIM" />, undefined, true);
  add(S(3, 8), S(3, 14), 'panel', <Instruments dur={S(3, 14) - S(3, 8)} clock0={T.strike + 38} rate={0.7}
    lines={[cvr(3, 12, S(3, 12) - S(3, 8)), cvr(3, 13, S(3, 13) - S(3, 8))]} />);
  add(S(3, 14), S(3, 28), 'map', <MapScene dur={S(3, 28) - S(3, 14)} {...map({ from: { lat: 40.84, lon: -73.97, z: 32 }, to: { lat: 40.83, lon: -73.98, z: 38 }, clock0: T.peak + 30, clock1: T.gwb - 10, showTrack: true, showPlane: true, rings: true, labels: ['LGA', 'TEB', 'GWB'] })} />);

  // ---------- 4 | "We're gonna be in the Hudson" (key shots) ----------
  add(S(4, 5), S(4, 9), '3d', s3('side', T.gwb - 16, 1, 12));
  add(S(4, 9), S(4, 15), '3d', s3('chase', T.gwb + 8, 1, 13));
  add(S(4, 15), CH[4].end, 'panel', <Instruments dur={CH[4].end - S(4, 15)} clock0={T.flaps - 12} rate={(T.touchdown - 2 - (T.flaps - 12)) / (CH[4].end - S(4, 15))}
    lines={[cvr(4, 22, S(4, 22) - S(4, 15)), cvr(4, 23, S(4, 23) - S(4, 15)), cvr(4, 26, S(4, 26) - S(4, 15))]} />);

  // ---------- 5 | The water (key shots) ----------
  add(S(5, 0) - 0.4, S(5, 3), '3d', s3('ditch', T.touchdown - 7, 1, 14));
  add(S(5, 3), S(5, 8), '3d', s3('float', T.touchdown + 40, 1, 15));
  add(S(5, 15), CH[5].end, 'still', <Still src="hudson/stills/ferry.jpg" dur={CH[5].end - S(5, 15)} from={[1.25, 120, 40]} to={[1.12, 40, 10]} grade="saturate(0.85)" />);

  // ---------- 6 | The boats (key shots) ----------
  // second half of the clip only, at half speed: the camera has pulled back, the ferry's (garbled) name is too small to read
  add(S(6, 1), S(6, 1) + 7.8, 'clip', <Clip src="hudson/clips/ferry.mp4" startFrom={120} rate={0.5} zoom={1.04} grade="saturate(0.85) contrast(1.04)" />);

  return L.sort((x, y) => x.a - y.a);
}

// Engine strike: flash, shake, and an amber vignette pulse.
const ImpactFX: React.FC<{ at: number; small?: boolean }> = ({ at, small }) => {
  const f = Math.round(at * FPS);
  return (
    <>
      <Flash at={f} dur={small ? 10 : 7} color="#fff6e8" />
      <ShakeVignette at={f} />
    </>
  );
};
const ShakeVignette: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const a = interpolate(frame, [at, at + 2, at + 40], [0, 0.55, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(120,40,10,0.9) 100%)', opacity: a, pointerEvents: 'none' }} />;
};

// Wraps a 3D shot so the impact shake moves the picture (not the overlays).
const Shaken: React.FC<{ at?: number; children: React.ReactNode }> = ({ at, children }) => {
  const frame = useCurrentFrame();
  const s = at === undefined ? { x: 0, y: 0 } : shake(frame, at, 16, 0.09);
  return <AbsoluteFill style={{ transform: `translate(${s.x}px, ${s.y}px) scale(1.03)`, filter: 'contrast(1.1) saturate(1.06)' }}>{children}</AbsoluteFill>;
};

// Verbatim CVR line as a transcript strip (used when a cvr item has no card or panel of its own).
const CvrStrip: React.FC<{ x: Item; dur: number }> = ({ x, dur }) => {
  const frame = useCurrentFrame();
  const a = interpolate(frame, [0, 8, dur * FPS - 8, dur * FPS], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: '50%', bottom: 130, transform: 'translateX(-50%)', opacity: a, background: 'rgba(3,5,8,0.82)', border: '1px solid rgba(255,179,71,0.35)', borderRadius: 10, padding: '18px 34px', maxWidth: 1400 }}>
      <div style={{ fontFamily: F.ui, fontSize: 20, letterSpacing: 4, color: C.amber }}>{x.t} · {x.who}</div>
      <div style={{ fontFamily: F.body, fontWeight: 600, fontSize: 44, color: C.ink, marginTop: 6 }}>“{x.text}”</div>
    </div>
  );
};

// Slate for stretches of chapters 2-7 that are not cut yet.
const Slate: React.FC<{ chap: Chap }> = ({ chap }) => (
  <AbsoluteFill style={{ background: '#090c10', alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ fontFamily: F.ui, fontSize: 24, letterSpacing: 6, color: C.dim }}>CHAPTER {chap.id} · {chap.title.toUpperCase()}</div>
    <div style={{ fontFamily: F.ui, fontSize: 18, letterSpacing: 3, color: C.dim, opacity: 0.5, marginTop: 12 }}>picture to come</div>
  </AbsoluteFill>
);

export const HudsonFilm: React.FC = () => {
  const L = shots();
  const hasMix = getStaticFiles().some((f) => f.name === 'hudson/mix.wav');
  const fr = (s: number) => Math.round(s * FPS);
  // gaps → chapter slates; chapter cards at the head of chapters 2-7
  const gaps: { a: number; b: number; chap: Chap }[] = [];
  let cur = 0;
  for (const s of L) { if (s.a - cur > 0.05) gaps.push({ a: cur, b: s.a, chap: CH.find((c) => c.end > cur + 0.01) || CH[CH.length - 1] }); cur = Math.max(cur, s.b); }
  const total = (timing as { duration: number }).duration + 1.5;
  if (total - cur > 0.05) gaps.push({ a: cur, b: total, chap: CH[CH.length - 1] });
  const cards = CH.slice(2).map((c) => ({ a: c.start, b: c.items[0].start + 1.4, c }));
  const covered = (x: Item) => L.some((s) => (s.cvrCard || s.kind === 'panel') && x.start >= s.a - 0.05 && x.start < s.b);
  const strips = CH.flatMap((c) => c.items.filter((x) => x.kind === 'cvr' && !covered(x)));
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {gaps.map((g, i) => (
        <Sequence key={'g' + i} from={fr(g.a)} durationInFrames={Math.max(1, fr(g.b) - fr(g.a))}><Slate chap={g.chap} /></Sequence>
      ))}
      {L.map((s, i) => {
        const imp = s.over && (s.over as React.ReactElement<{ at: number }>).type === ImpactFX ? (s.over as React.ReactElement<{ at: number }>).props.at * FPS : undefined;
        return (
          <Sequence key={i} from={fr(s.a)} durationInFrames={Math.max(1, fr(s.b) - fr(s.a))}>
            {s.kind === '3d' ? <Shaken at={imp}>{s.el}</Shaken> : s.el}
            {s.over}
            {s.kind === '3d' && <Bars h={68} />}
            {(s.kind === '3d' || s.kind === 'clip' || s.kind === 'still') && <ReconTag />}
          </Sequence>
        );
      })}
      {cards.map(({ a, b, c }) => (
        <Sequence key={'c' + c.id} from={fr(a)} durationInFrames={fr(b) - fr(a)}><ChapterCard num={c.id} title={c.title} dur={b - a} /></Sequence>
      ))}
      {strips.map((x, i) => (
        <Sequence key={'s' + i} from={fr(x.start)} durationInFrames={Math.max(1, fr(x.end + 0.6) - fr(x.start))}><CvrStrip x={x} dur={x.end + 0.6 - x.start} /></Sequence>
      ))}
      <Grade />
      {hasMix && <Audio src={staticFile('hudson/mix.wav')} />}
      {void PLACES}
    </AbsoluteFill>
  );
};
