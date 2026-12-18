import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, getStaticFiles, useCurrentFrame, interpolate } from 'remotion';
import timing from './timing.json';
import cues from './cues.json';
import { T } from './data';
import { Shot3D, Rig } from './three/Shot3D';
import { MapScene, MapProps } from './scenes/Map';
import { Instruments, CvrLine } from './scenes/Instruments';
import { TitleCard, CvrCard, Countdown, PeopleCard, Still, Clip } from './scenes/Cards';
import { ChapterTitle, SimCard, ReasonsCard, ChangesCard, EndCard, Callouts, FactTag } from './scenes/Story';
import { Grade, Bars, ReconTag, LowerThird, Flash, shake, C, F } from './ui';

// "Miracle on the Hudson": the whole film is laid out on the narration clock in timing.json (written by
// research/hudson/build_timing.py from SCRIPT.md and the recorded voice). Cuts are anchored to sentences by their
// text, so the picture follows the real voice. Sound cues live in cues.json, shared with build_mix.py.

const FPS = 30;
type Item = { kind: string; text: string; start: number; end: number; t?: string; who?: string };
type Chap = { id: string; title: string; start: number; end: number; items: Item[] };
const CH = (timing as unknown as { chapters: Chap[]; duration: number }).chapters;
const DURATION = (timing as { duration: number }).duration;
export const HUDSON_LEN = Math.round(DURATION * FPS);

// sentence anchors: V(c, 'words') = start of the first narration sentence in chapter c that contains the words
const find = (c: number, needle: string, kind = 'vo') => {
  const x = CH[c].items.find((i) => i.kind === kind && i.text.toLowerCase().includes(needle.toLowerCase()));
  if (!x) throw new Error(`timing anchor not found: ch${c} "${needle}"`);
  return x;
};
const V = (c: number, needle: string) => find(c, needle).start;
const VE = (c: number, needle: string) => find(c, needle).end;
const parseClk = (s: string) => { const [h, m, sec] = s.split(':').map(Number); return (h - 15) * 3600 + (m - 24) * 60 + sec; };
const cvr = (c: number, needle: string, at?: number): CvrLine => { const x = find(c, needle, 'cvr'); return { t: parseClk(x.t!), who: x.who!, text: x.text, at }; };

type Kind = '3d' | 'map' | 'panel' | 'card' | 'clip' | 'still';
type Shot = { a: number; b: number; kind: Kind; el: (dur: number) => React.ReactNode; over?: (dur: number) => React.ReactNode; impact?: number; cvrCard?: boolean };

const map = (p: Omit<MapProps, 'dur'>) => p;
const LGA = { lat: 40.785, lon: -73.885 };
const STRIKE_PT = { lat: 40.862, lon: -73.885 };

function shots(): Shot[] {
  const L: Shot[] = [];
  const add = (a: number, b: number, kind: Kind, el: Shot['el'], o: Partial<Shot> = {}) => L.push({ a, b, kind, el, ...o });
  // 3D shot whose incident clock is chosen so that clock `at` falls on film second `when`
  const s3 = (rig: Rig, clock0: number, rate = 1, seed = 1, zoom = 1) => () => <Shot3D rig={rig} clock0={clock0} rate={rate} seed={seed} zoom={zoom} />;
  const sync = (a: number, when: number, at: number, rate = 1) => at - (when - a) * rate;
  const mapS = (p: Omit<MapProps, 'dur'>) => (d: number) => <MapScene dur={d} {...map(p)} />;
  const ct = (c: number, at = 0.3, len = 4.6) => (d: number) => <Sequence from={Math.round(at * FPS)} durationInFrames={Math.round(Math.min(len, d - at) * FPS)}><ChapterTitle num={CH[c].id} title={CH[c].title} dur={Math.min(len, d - at)} /></Sequence>;
  const fact = (lines: string[], kicker?: string, at = 0.4) => (d: number) => <Sequence from={Math.round(at * FPS)}><FactTag lines={lines} kicker={kicker} dur={d - at} /></Sequence>;
  const lt = (kicker: string, text: string) => () => <LowerThird kicker={kicker} text={text} inAt={10} />;
  const S0 = cues.strike_open, S1 = cues.strike, TD = cues.touchdown;

  // ---------- 0 | Cold open ----------
  add(0, 6.2, '3d', s3('chase', 176, 1, 2));
  add(6.2, 12.3, '3d', s3('side', 182.5, 1, 5));
  add(12.3, 16.3, '3d', s3('geese', sync(12.3, S0, T.strike), 1, 3));
  add(16.3, 21.6, '3d', s3('engine', sync(16.3, S0, T.strike), 1, 4), { impact: S0 - 16.3 });
  add(21.6, V(0, 'From that moment') - 0.05, 'map', mapS({ from: { lat: 40.86, lon: -73.92, z: 30 }, to: { lat: 40.84, lon: -73.94, z: 36 }, clock0: T.strike + 6, clock1: T.strike + 22, showTrack: true, showPlane: true, rings: true, labels: ['LGA', 'TEB'] }));
  add(V(0, 'From that moment') - 0.05, VE(0, 'From that moment') + 0.1, 'card', (d) => <Countdown seconds={T.touchdown - T.strike} dur={d} />);

  // ---------- 1 | An ordinary Thursday ----------
  const c1 = V(1, "It's the fifteenth");
  add(VE(0, 'From that moment') + 0.1, c1, 'card', (d) => <TitleCard dur={d} />);
  add(c1, V(1, 'US Airways Flight 1549'), 'map', mapS({ from: { lat: 40.80, lon: -73.93, z: 31 }, to: { ...LGA, z: 70 }, clock0: 0, clock1: 0, labels: ['LGA'] }), { over: ct(1) });
  add(V(1, 'US Airways Flight 1549'), V(1, 'US Airways Flight 1549') + 4.6, '3d', s3('side', 120, 1, 6), { over: lt('AIRBUS A320-214', 'US Airways Flight 1549 · LaGuardia → Charlotte') });
  add(V(1, 'US Airways Flight 1549') + 4.6, V(1, 'hundred and fifty passengers'), '3d', s3('front', 135, 1, 7));
  add(V(1, 'hundred and fifty passengers'), V(1, 'last leg'), 'card', (d) => <PeopleCard dur={d} stage={[0.2, V(1, 'two pilots') - V(1, 'hundred and fifty passengers') + 0.4, V(1, 'two pilots') - V(1, 'hundred and fifty passengers') + 1.6]} />);
  const leg = V(1, 'last leg');
  add(leg, leg + 4.8, 'still', (d) => <Still src="hudson/stills/cockpit.jpg" dur={d} grade="saturate(0.85) contrast(1.05)" />, { over: lt('THE CREW', 'Last leg of a four-day trip') });
  add(leg + 4.8, V(1, 'At three twenty-four'), 'clip', () => <Clip src="hudson/clips/cockpit.mp4" startFrom={0} rate={0.6} zoom={1.1} mirror grade="saturate(0.75) contrast(1.04) brightness(0.9) hue-rotate(-6deg)" />,
    { over: fact(['First trip together'], 'CAPTAIN AND FIRST OFFICER', 0.6) });
  add(V(1, 'At three twenty-four'), V(1, 'first officer is flying'), 'map', mapS({ from: { ...LGA, z: 60 }, to: { lat: 40.778, lon: -73.879, z: 120 }, clock0: T.clearance - 1.5, clock1: T.clearance + 3, runway4: true, labels: ['LGA'], title: 'RUNWAY 4 · CLEARED FOR TAKEOFF' }));
  add(V(1, 'first officer is flying'), V(1, 'Both engines'), 'panel', (d) => <Instruments dur={d} clock0={T.thrust - 4} rate={1} />);
  add(V(1, 'Both engines'), V(1, 'lifts off'), 'clip', () => <Clip src="hudson/clips/cockpit.mp4" startFrom={60} rate={0.85} zoom={1.08} mirror grade="saturate(0.75) contrast(1.04) brightness(0.9) hue-rotate(-6deg)" />);
  add(V(1, 'lifts off'), V(1, 'A couple of minutes'), '3d', s3('chase', T.liftoff + 3, 1, 8));
  add(V(1, 'A couple of minutes'), V(1, 'So far'), 'map', mapS({ from: { lat: 40.80, lon: -73.88, z: 34 }, to: { lat: 40.83, lon: -73.89, z: 30 }, clock0: T.liftoff, clock1: 176, showTrack: true, showPlane: true, labels: ['LGA'] }));
  add(V(1, 'So far'), V(1, "What the crew can't see"), '3d', s3('side', 172, 1, 9));
  add(V(1, "What the crew can't see"), V(1, "It's a flock"), 'map', mapS({ from: { lat: 40.835, lon: -73.885, z: 70 }, to: { lat: 40.85, lon: -73.89, z: 110 }, clock0: 178, clock1: 186, showTrack: true, showPlane: true, radarDots: true, title: 'RADAR · UNIDENTIFIED PRIMARY TARGETS' }));
  const c2 = CH[2].start;
  add(V(1, "It's a flock"), c2, '3d', s3('geese', T.strike - 8.5, 0.5, 9));

  // ---------- 2 | Birds ----------
  add(c2, c2 + 3.9, '3d', s3('chase', sync(c2, S1, T.strike), 1, 10), { over: ct(2, 0.2, 4.4) });
  add(c2 + 3.9, 110.4, '3d', s3('geese', sync(c2 + 3.9, S1, T.strike), 1, 11));
  add(110.4, V(2, 'A Canada goose') - 0.3, '3d', s3('engine', sync(110.4, S1, T.strike), 1, 12), { impact: S1 - 110.4 });
  add(V(2, 'A Canada goose') - 0.3, V(2, 'Each engine'), '3d', s3('geese', 184, 0.5, 13), { over: fact(['≈ 8 LB'], 'CANADA GOOSE') });
  const ee = V(2, 'Each engine');
  add(ee, V(2, 'That part'), '3d', s3('engine', 190.2, 0.35, 14), { impact: cues.strike_replay - ee });
  add(V(2, 'That part'), V(2, 'You can see it'), '3d', s3('chase', T.strike + 2.5, 1, 15));
  add(V(2, 'You can see it'), V(2, 'As far as flying'), 'panel', (d) => <Instruments dur={d} clock0={T.strike - 1} rate={0.8} focus="engines" />);
  add(V(2, 'As far as flying'), V(2, 'Could the airport'), '3d', s3('chase', T.strike + 6, 1, 16));
  add(V(2, 'Could the airport'), V(2, 'Airports scare') + 3.5, '3d', s3('side', T.strike + 9, 1, 17));
  add(V(2, 'Airports scare') + 3.5, V(2, "So you're at three"), 'map', mapS({ from: { ...LGA, z: 40 }, to: { lat: 40.83, lon: -73.89, z: 30 }, clock0: T.strike, clock1: T.strike, showTrack: true, showPlane: true, labels: ['LGA'], title: 'BIRD STRIKE · 2,818 FT AGL · ~4.5 MI NNW OF LGA' }));
  add(V(2, "So you're at three"), V(2, 'The captain reaches up'), '3d', s3('side', T.strike + 14, 1, 18));
  add(V(2, 'The captain reaches up'), V(2, "It doesn't give you"), 'clip', () => <Clip src="hudson/clips/cockpit2.mp4" startFrom={45} rate={0.8} zoom={1.3} origin="40% 0%" grade="saturate(0.8) contrast(1.04) brightness(0.95)" />);
  const apu = V(2, "It doesn't give you");
  add(apu, apu + 5.5, 'panel', (d) => <Instruments dur={d} clock0={T.strike + 9} rate={0.6} />);
  add(apu + 5.5, V(2, 'The investigators later'), '3d', s3('chase', T.strike + 15, 1, 19));
  add(V(2, 'The investigators later'), V(2, 'Twelve seconds'), '3d', s3('front', T.strike + 18, 1, 20), { over: fact(['APU started early'], 'NTSB FINDING 14') });
  const tw = V(2, 'Twelve seconds');
  add(tw, V(2, 'The first officer pulls'), 'panel', (d) => <Instruments dur={d} clock0={T.strike + 11} rate={0.8} lines={[cvr(2, 'my aircraft', 0.3), cvr(2, 'your aircraft', 1.4)]} />);
  add(V(2, 'The first officer pulls'), V(2, 'From then on'), '3d', s3('side', T.strike + 22, 1, 21), { over: fact(['ENGINE DUAL FAILURE'], 'QUICK REFERENCE HANDBOOK') });
  add(V(2, 'From then on'), CH[3].start, '3d', s3('chase', T.strike + 27, 1, 22));

  // ---------- 3 | Three runways, no engines ----------
  const c3 = CH[3].start;
  add(c3, V(3, 'It coasts up') + 1.6, '3d', s3('side', T.peak - 6, 1, 23), { over: ct(3, 0.3, 4.8) });
  add(V(3, 'It coasts up') + 1.6, V(3, "Every second it's lower"), 'panel', (d) => <Instruments dur={d} clock0={T.peak - 4} rate={1.2} />);
  add(V(3, "Every second it's lower"), V(3, 'The captain calls departure'), 'map', mapS({ from: { lat: 40.86, lon: -73.92, z: 26 }, to: { lat: 40.85, lon: -73.93, z: 30 }, clock0: T.peak, clock1: T.peak + 24, showTrack: true, showPlane: true, rings: true, labels: ['LGA', 'TEB'] }));
  add(V(3, 'The captain calls departure'), V(3, 'US Airways used') + 2.4, '3d', s3('front', T.peak + 6, 1, 24));
  add(V(3, 'US Airways used') + 2.4, V(3, 'He tells them'), '3d', s3('chase', T.peak + 10, 1, 25), { over: fact(['CACTUS 1549'], 'RADIO CALL SIGN') });
  const may = V(3, 'He tells them');
  add(may, may + 5.8, 'card', (d) => <CvrCard time="15:27:32.9" who="CAPTAIN (RADIO)" text={find(3, 'mayday mayday', 'cvr').text} dur={d} note="RADIO TRANSMISSION · NTSB TRANSCRIPT, VERBATIM" />, { cvrCard: true });
  add(may + 5.8, V(3, 'Meanwhile'), '3d', s3('side', T.peak + 20, 1, 26));
  add(V(3, 'Meanwhile'), V(3, 'It was written'), '3d', s3('chase', T.peak + 28, 1, 27), { over: fact(['ENGINE DUAL FAILURE'], 'CHECKLIST') });
  add(V(3, 'It was written'), V(3, 'Step three'), '3d', s3('front', T.peak + 33, 1, 28), { over: fact(['No low-altitude version'], 'NTSB FINDINGS 12–13') });
  const st3 = V(3, 'Step three');
  add(st3, V(3, 'The controller offers runway thirteen'), 'panel', (d) => <Instruments dur={d} clock0={T.peak + 38} rate={0.7}
    lines={[cvr(3, 'airspeed optimum relight', 0.1), { ...cvr(3, "we don't.", 0), at: V(3, 'He says so out loud') - st3 }]} />);
  add(V(3, 'The controller offers runway thirteen'), V(3, 'offers runway four') , 'map', mapS({ from: { lat: 40.85, lon: -73.93, z: 26 }, to: { lat: 40.82, lon: -73.91, z: 24 }, clock0: T.peak + 45, clock1: T.peak + 55, showTrack: true, showPlane: true, arcs: true, labels: ['LGA', 'TEB'] }));
  add(V(3, 'offers runway four'), V(3, 'Could they have made it'), 'map', mapS({ from: { lat: 40.84, lon: -73.95, z: 26 }, to: { lat: 40.85, lon: -74.00, z: 28 }, clock0: T.peak + 55, clock1: T.peak + 75, showTrack: true, showPlane: true, arcs: true, labels: ['LGA', 'TEB', 'GWB'] }));
  add(V(3, 'Could they have made it'), V(3, 'When pilots turned back'), '3d', s3('side', T.peak + 66, 1, 29));
  const sim = V(3, 'When pilots turned back');
  add(sim, V(3, 'So the captain is weighing'), 'card', (d) => <SimCard dur={d} stage2={V(3, 'When they waited') - sim} />);
  add(V(3, 'So the captain is weighing'), V(3, 'So the captain is weighing') + 4.9, '3d', s3('chase', T.peak + 76, 1, 30));
  add(V(3, 'So the captain is weighing') + 4.9, CH[4].start, '3d', s3('river', T.peak + 82, 1, 31));

  // ---------- 4 | "We're gonna be in the Hudson" ----------
  const c4 = CH[4].start, pa = V(4, 'At three twenty-nine') + 2.7;
  add(c4, pa, '3d', s3('chase', T.gwb - 26, 1, 32), { over: ct(4, 0.1, 4.0) });
  add(pa, V(4, "That's the only warning") + 2.1, 'card', (d) => <CvrCard time="15:29:11" who="CAPTAIN (PA)" text={find(4, 'brace for impact', 'cvr').text} dur={d} note="CABIN ANNOUNCEMENT · NTSB TRANSCRIPT, VERBATIM" />, { cvrCard: true });
  add(V(4, "That's the only warning") + 2.1, 318.4, '3d', s3('side', T.gwb - 16, 1, 33));
  add(318.4, V(4, 'The river is long') + 0.2, 'card', (d) => <CvrCard time="15:29:28" who="CAPTAIN (RADIO)" text={find(4, 'be in the Hudson', 'cvr').text} dur={d} note="RADIO TRANSMISSION · NTSB TRANSCRIPT, VERBATIM" />, { cvrCard: true });
  const rv = V(4, 'The river is long') + 0.2;
  add(rv, rv + 4.6, 'map', mapS({ from: { lat: 40.85, lon: -73.96, z: 20 }, to: { lat: 40.80, lon: -73.99, z: 16 }, clock0: T.gwb - 10, clock1: T.gwb, showTrack: true, showPlane: true, labels: ['GWB', 'TEB', 'LGA'] }));
  add(rv + 4.6, V(4, 'The jet passes over') + 2.3, '3d', s3('bridge', sync(rv + 4.6, V(4, 'The jet passes over') + 0.6, T.gwb), 1, 34));
  add(V(4, 'The jet passes over') + 2.3, V(4, 'The cockpit warnings'), '3d', s3('low', T.gwb + 6, 1, 35));
  add(V(4, 'The cockpit warnings'), V(4, "There's nothing the crew"), '3d', s3('chase', T.gwb + 14, 1, 36), { over: fact(['TERRAIN, TERRAIN', 'PULL UP'], 'GROUND PROXIMITY WARNING', 2.8) });
  add(V(4, "There's nothing the crew"), V(4, 'After that he calls'), '3d', s3('side', T.gwb + 22, 1, 37));
  const cl = V(4, 'After that he calls');
  add(cl, V(4, 'The captain asks for flaps'), 'panel', (d) => <Instruments dur={d} clock0={T.gwb + 40} rate={1.5} />,
    { over: (d) => <Callouts dur={d} items={[{ at: V(4, 'Two hundred and fifty') - cl, text: '250 FT' }, { at: V(4, 'A hundred and seventy') - cl, text: '170 KT' }, { at: V(4, 'A hundred and fifty') - cl, text: '150 KT' }]} /> });
  add(V(4, 'The captain asks for flaps'), V(4, 'About twenty seconds'), '3d', s3('low', T.flaps + 22, 1, 38), { over: fact(['FLAPS 2'], '15:30:17') });
  const gi = V(4, 'About twenty seconds');
  add(gi, gi + 6.4, 'panel', (d) => <Instruments dur={d} clock0={T.flaps + 28} rate={0.8} lines={[cvr(4, 'got any ideas', V(4, 'About twenty seconds') + 3.4 - gi), cvr(4, 'actually not', V(4, 'About twenty seconds') + 5.4 - gi)]} />);
  add(gi + 6.4, V(4, "They've both already"), '3d', s3('low', T.flaps + 34, 1, 39));
  add(V(4, "They've both already"), V(4, 'Then the captain says'), '3d', s3('river', T.flaps + 37, 1, 40));
  const br = V(4, 'Then the captain says');
  add(br, 384.7, '3d', s3('low', sync(br, TD, T.touchdown) - 0.5, 1, 41));
  add(384.7, 392.6, '3d', s3('ditch', sync(384.7, TD, T.touchdown), 1, 14), { impact: TD - 384.7 });

  // ---------- 5 | The water ----------
  add(392.6, V(5, "It's been roughly"), '3d', s3('float', T.touchdown + 6, 1, 1), { over: (d) => <>{ct(5, 0.2, 4.4)(d)}{fact(['15:30:43 · ≈125 KT', 'NOSE UP 9.5° · WINGS LEVEL'], 'TOUCHDOWN', 0.6)(d)}</> });
  add(V(5, "It's been roughly"), V(5, 'The tail hits first'), 'map', mapS({ from: { lat: 40.83, lon: -73.95, z: 16 }, to: { lat: 40.79, lon: -73.99, z: 22 }, clock0: T.touchdown, clock1: T.touchdown + 2, showTrack: true, showPlane: true, labels: ['LGA', 'TEB', 'GWB'], title: '15:27:11 → 15:30:43' }));
  const th = V(5, 'The tail hits first');
  add(th, V(5, 'But the airplane stays'), '3d', s3('ditch', 402.2, 0.35, 2), { impact: cues.touchdown_replay - th });
  add(V(5, 'But the airplane stays'), V(5, 'The air is six'), '3d', s3('float', T.touchdown + 27, 1, 2));
  add(V(5, 'The air is six'), V(5, 'Nobody lasts long'), '3d', s3('wing', T.touchdown + 60, 1, 1), { over: fact(['AIR −6 °C', 'WATER ≈5 °C · 41 °F'], '15 JANUARY 2009') });
  add(V(5, 'Nobody lasts long'), V(5, 'Within seconds'), '3d', s3('float', T.touchdown + 36, 1, 3));
  add(V(5, 'Within seconds'), V(5, 'At the back') + 1.0, '3d', s3('top', T.touchdown + 30, 1, 1));
  add(V(5, 'At the back') + 1.0, V(5, 'At the front'), '3d', s3('wing', T.touchdown + 75, 1, 2));
  add(V(5, 'At the front'), V(5, 'People climb out'), '3d', s3('float', T.touchdown + 50, 1, 4));
  add(V(5, 'People climb out'), V(5, 'Ten minutes earlier'), '3d', s3('wing', T.touchdown + 95, 1, 3));
  add(V(5, 'Ten minutes earlier'), V(5, 'Now they'), '3d', s3('top', T.touchdown + 70, 1, 2));
  add(V(5, 'Now they'), CH[6].start, '3d', s3('wing', T.touchdown + 140, 1, 4));

  // ---------- 6 | The boats ----------
  const c6 = CH[6].start;
  add(c6, V(6, 'The jet has come down') + 0.6, 'clip', () => <Clip src="hudson/clips/ferrybow.mp4" startFrom={66} rate={1} zoom={1.06} grade="saturate(0.8) contrast(1.04)" />, { over: ct(6, 0.3, 3.4) });
  add(V(6, 'The jet has come down') + 0.6, V(6, 'The first New York'), 'map', mapS({ from: { lat: 40.775, lon: -74.0, z: 90 }, to: { lat: 40.772, lon: -74.005, z: 120 }, clock0: T.touchdown + 60, clock1: 600, ferries: true, showPlane: true, labels: [] }));
  add(V(6, 'The first New York'), V(6, 'By three forty'), '3d', s3('top', 598, 1, 3), { over: fact(['≈15:34'], 'FIRST FERRY') });
  add(V(6, 'By three forty'), V(6, 'These were ferry crews'), 'clip', () => <Clip src="hudson/clips/ferry.mp4" startFrom={120} rate={0.5} zoom={1.04} grade="saturate(0.85) contrast(1.04)" />);
  add(V(6, 'These were ferry crews'), V(6, 'They pulled'), '3d', s3('float', 700, 1, 6));
  add(V(6, 'They pulled'), V(6, 'The current keeps'), 'still', (d) => <Still src="hudson/stills/ferry.jpg" dur={d} from={[1.22, 110, 36]} to={[1.1, 30, 8]} grade="saturate(0.85)" />);
  add(V(6, 'The current keeps'), V(6, 'Within about twenty'), 'map', mapS({ from: { lat: 40.772, lon: -74.004, z: 70 }, to: { lat: 40.765, lon: -74.01, z: 60 }, clock0: 720, clock1: 1500, ferries: true, showPlane: true, labels: [] }));
  add(V(6, 'Within about twenty'), V(6, 'Five were seriously'), '3d', s3('top', 1150, 1, 4));
  add(V(6, 'Five were seriously'), CH[7].start + 6.5, '3d', s3('dusk', 0, 1, 1), { over: fact(['155 ON BOARD', '5 SERIOUSLY INJURED', 'NO ONE DIED'], 'NTSB §1.2') });

  // ---------- 7 | Why everyone lived ----------
  add(CH[7].start + 6.5, V(7, 'They listed reasons') + 1.5, '3d', s3('side', 228, 1, 9), { over: ct(7, 0.1, 4.6) });
  add(V(7, 'They listed reasons') + 1.5, V(7, 'The first is the crew'), '3d', s3('float', 520, 1, 7));
  // the six reasons: the list card at each "The Nth is …", then a picture under a small reference line
  const R = ['The first is the crew', 'The second is that', 'The third is', 'The fourth is', 'The fifth is', 'The sixth is'].map((n) => V(7, n));
  const reasonCard = (i: number, len: number) => add(R[i], R[i] + len, 'card', (d) => <ReasonsCard dur={d} at={R.map((_, j) => (j < i ? -10 : j === i ? 0.2 : 999))} />);
  const ref = (i: number) => fact([['The crew', 'The APU', 'The decision', 'The airplane', 'The cabin crew', 'The river'][i]], `REASON ${i + 1} · NTSB ${['FINDING 19', 'FINDING 14', 'FINDING 15', 'FINDING 36', '§3.1', '§3.1'][i]}`, 0.3);
  reasonCard(0, 3.4);
  add(R[0] + 3.4, R[1], '3d', s3('chase', T.strike + 20, 1, 3), { over: ref(0) });
  reasonCard(1, 3.0);
  add(R[1] + 3.0, R[2], 'panel', (d) => <Instruments dur={d} clock0={T.gwb + 20} rate={1} />);
  reasonCard(2, 2.9);
  add(R[2] + 2.9, R[3], 'map', mapS({ from: { lat: 40.84, lon: -73.95, z: 22 }, to: { lat: 40.82, lon: -73.97, z: 20 }, clock0: T.gwb - 20, clock1: T.touchdown, showTrack: true, showPlane: true, arcs: true, labels: ['LGA', 'TEB', 'GWB'] }), { over: ref(2) });
  reasonCard(3, 2.6);
  add(R[3] + 2.6, V(7, 'About sixty-four'), '3d', s3('float', T.touchdown + 60, 1, 5), { over: ref(3) });
  add(V(7, 'About sixty-four'), R[4], '3d', s3('wing', T.touchdown + 120, 1, 5), { over: fact(['≈64 PEOPLE'], 'FORWARD SLIDE-RAFTS') });
  reasonCard(4, 2.6);
  add(R[4] + 2.6, R[5], '3d', s3('top', T.touchdown + 45, 1, 5), { over: ref(4) });
  reasonCard(5, 2.6);
  add(R[5] + 2.6, V(7, 'The investigation also'), '3d', s3('top', 900, 1, 6), { over: ref(5) });
  const chg = V(7, 'The investigation also');
  add(chg, chg + 12.6, 'card', (d) => <ChangesCard dur={d} first={2.3} step={2.15} />);
  add(chg + 12.6, V(7, 'On that Thursday'), '3d', s3('dusk', 0, 1, 2));
  add(V(7, 'On that Thursday'), V(7, 'On that Thursday') + 4.3, '3d', s3('side', T.gwb + 10, 1, 6));
  add(V(7, 'On that Thursday') + 4.3, cues.endcard, '3d', s3('dusk', 0, 1, 3));
  add(cues.endcard, DURATION, 'card', (d) => <EndCard dur={d} />);

  return L.sort((x, y) => x.a - y.a);
}

// Engine strike / water entry: flash, shake, and an amber vignette pulse.
const ImpactFX: React.FC<{ at: number }> = ({ at }) => {
  const f = Math.round(at * FPS);
  return (
    <>
      <Flash at={f} dur={8} color="#fff6e8" />
      <ShakeVignette at={f} />
    </>
  );
};
const ShakeVignette: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const a = interpolate(frame, [at, at + 2, at + 40], [0, 0.5, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(120,40,10,0.9) 100%)', opacity: a, pointerEvents: 'none' }} />;
};

// Wraps a 3D shot so the impact shake moves the picture (not the overlays).
const Shaken: React.FC<{ at?: number; children: React.ReactNode }> = ({ at, children }) => {
  const frame = useCurrentFrame();
  const s = at === undefined ? { x: 0, y: 0 } : shake(frame, at, 16, 0.09);
  return <AbsoluteFill style={{ transform: `translate(${s.x}px, ${s.y}px) scale(1.03)`, filter: 'contrast(1.08) saturate(0.96)' }}>{children}</AbsoluteFill>;
};

// Verbatim CVR line as a transcript strip (for cvr items that have no card or panel of their own).
const CvrStrip: React.FC<{ x: Item; dur: number }> = ({ x, dur }) => {
  const frame = useCurrentFrame();
  const a = interpolate(frame, [0, 8, dur * FPS - 8, dur * FPS], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: '50%', bottom: 130, transform: 'translateX(-50%)', opacity: a, background: 'rgba(3,5,8,0.82)', border: '1px solid rgba(255,179,71,0.35)', borderRadius: 10, padding: '18px 34px', maxWidth: 1500 }}>
      <div style={{ fontFamily: F.ui, fontSize: 20, letterSpacing: 4, color: C.amber }}>{x.t} · {x.who}</div>
      <div style={{ fontFamily: F.body, fontWeight: 600, fontSize: 44, color: C.ink, marginTop: 6 }}>“{x.text}”</div>
    </div>
  );
};

// strip times: the timing file's own, except where two lines share one sentence and the second needs its own moment
const STRIP_AT: Record<string, [number, number]> = {
  "I'm not sure we can make any runway.": [V(3, "The captain asks what's over"), VE(3, "The captain asks what's over") + 0.4],
  "we're unable.": [V(3, "The captain says they're unable"), V(3, 'offers runway four')],
  "we're gonna brace.": [384.7, cues.touchdown - 0.1],
};

export const HudsonFilm: React.FC = () => {
  const L = shots();
  const hasMix = getStaticFiles().some((f) => f.name === 'hudson/mix.wav');
  const fr = (s: number) => Math.round(s * FPS);
  const covered = (x: Item) => L.some((s) => (s.cvrCard || s.kind === 'panel') && x.start >= s.a - 0.05 && x.start < s.b);
  const strips = CH.flatMap((c) => c.items.filter((x) => x.kind === 'cvr' && !covered(x))).map((x) => {
    const k = Object.keys(STRIP_AT).find((p) => x.text.startsWith(p));
    const [a, b] = k ? STRIP_AT[k] : [x.start, x.end + 0.6];
    return { x, a, b };
  }).sort((p, q) => p.a - q.a);
  // two lines said a second apart: the first strip gives way when the next one comes up
  strips.forEach((st, i) => { const nx = strips[i + 1]; if (nx && st.b > nx.a - 0.05) st.b = Math.max(st.a + 0.8, nx.a - 0.05); });
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {L.map((s, i) => {
        const dur = s.b - s.a;
        return (
          <Sequence key={i} from={fr(s.a)} durationInFrames={Math.max(1, fr(s.b) - fr(s.a))}>
            {s.kind === '3d' ? <Shaken at={s.impact !== undefined ? s.impact * FPS : undefined}>{s.el(dur)}</Shaken> : s.el(dur)}
            {s.impact !== undefined && <ImpactFX at={s.impact} />}
            {s.over?.(dur)}
            {s.kind === '3d' && <Bars h={68} />}
            {(s.kind === '3d' || s.kind === 'clip' || s.kind === 'still') && <ReconTag />}
          </Sequence>
        );
      })}
      {strips.map(({ x, a, b }, i) => (
        <Sequence key={'s' + i} from={fr(a)} durationInFrames={Math.max(1, fr(b) - fr(a))}><CvrStrip x={x} dur={b - a} /></Sequence>
      ))}
      <Grade />
      {hasMix && <Audio src={staticFile('hudson/mix.wav')} />}
    </AbsoluteFill>
  );
};

// Shot list check used by the stills/QA scripts: gaps and over-long static shots.
export const shotReport = () => shots().map((s) => ({ a: +s.a.toFixed(2), b: +s.b.toFixed(2), kind: s.kind }));
