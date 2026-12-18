# Prompt for an external video-generation agent: Miracle on the Hudson

Attach two files to the agent with this prompt: the narration MP3 (Christian) and `NARRATION.txt`.
Everything below the line is the prompt.

---

You are making a finished long-form YouTube documentary, about 12 minutes long, called **"Miracle on the Hudson"**. It tells the true story of US Airways Flight 1549, which hit a flock of Canada geese after takeoff from LaGuardia on 15 January 2009, lost both engines, and landed on the Hudson River. All 155 people on board survived.

## Inputs

- **narration.mp3**: the final voice-over. It is the master clock. Cut every shot to it. Do not re-voice, speed up, trim or rearrange it.
- **NARRATION.txt**: the words of that voice-over, for matching shots to lines.

## Output

- One video, 1920×1080 (4K if you can), 24 fps, H.264 or HEVC, AAC stereo. Length = the narration plus a 3-second opening and an 8-second end card.
- Loudness about -14 LUFS, true peak no higher than -1.5 dBTP. The voice always sits clearly on top.
- A separate English SRT subtitle file timed to the voice.
- A list of every shot with its start time and whether it was generated or edited.

## Look

Photoreal and cinematic, like a high-end documentary reconstruction (think National Geographic air-crash drama). It must never look like a video game, a cartoon or an infographic explainer.

- **Day:** cold, mostly clear winter afternoon, about 3:30 pm. Low sun from the south-west, light haze over the city, pale blue-grey sky. No falling snow and no rain.
- **Grade:** cool and slightly desaturated, natural skin and metal tones, filmic contrast, fine grain.
- **Camera:** real-world lenses and moves. Long-lens air-to-air shots, slow dolly-ins, handheld only inside the cockpit and cabin. Shallow depth of field on close-ups.
- **The aircraft:** an Airbus A320 with two engines under the wings, a pointed nose, side-stick controls (no control column or yoke) in the cockpit, and wing-mounted engines. Paint it plain white with a dark navy tail. **No airline logos, names or registration.**
- **Geese:** Canada geese, wingspan about 1.5 m. Next to a 34 m airliner wing they must look small.
- **New York:** the Bronx and Upper Manhattan from 3,000 ft, the Hudson River, the George Washington Bridge, the Midtown skyline on the east bank and the New Jersey shore on the west, all at correct scale.
- **Water:** the Hudson in January, grey-brown, choppy, small floating ice only if any.
- In the bottom-left corner of every reconstructed shot: small white text **"Reconstruction · based on NTSB/AAR-10/03"**.

## People: strict rules

- Never show the real captain, first officer, flight attendants or passengers, and nothing that resembles them.
- **Pilots:** only from behind, over the shoulder, or as hands on the side-stick, thrust levers and overhead panel. Captain in the left seat, first officer in the right.
- **Cabin and wings:** passengers as generic people in winter coats, seen from behind or at a distance, never a readable face in close-up. No one is injured or bleeding on screen.
- No text, signs, ferry names or logos that are readable and made up. Keep anything with writing out of focus or out of frame.

## On-screen text cards

When these cockpit or radio lines come up, show them as typed text on a dark cockpit-panel card (monospace, white, with the time and the speaker on the left). They are quoted word for word from the official NTSB transcript; don't change them. The narrator doesn't read them, so give each one a short hold where the narration describes it.

| Time | Speaker | Text |
|---|---|---|
| 15:27:10.4 | CAPTAIN | "birds." |
| 15:27:14 | FIRST OFFICER | "uh oh." |
| 15:27:15 | CAPTAIN | "we got one rol- both of 'em rolling back." |
| 15:27:21.3 | CAPTAIN | "I'm starting the APU." |
| 15:27:23.2 | CAPTAIN | "my aircraft." |
| 15:27:24 | FIRST OFFICER | "your aircraft." |
| 15:27:32.9 | CAPTAIN (radio) | "mayday mayday mayday. uh this is uh Cactus fifteen thirty nine hit birds, we've lost thrust (in/on) both engines we're turning back towards LaGuardia." |
| 15:28:02 | FIRST OFFICER | "airspeed optimum relight. three hundred knots. we don't have that." |
| 15:28:05 | CAPTAIN | "we don't." |
| 15:28:10.6 | CAPTAIN (radio) | "we're unable. we may end up in the Hudson." |
| 15:28:49.9 | CAPTAIN (radio) | "I'm not sure we can make any runway. uh what's over to our right anything in New Jersey maybe Teterboro?" |
| 15:29:11 | CAPTAIN (PA) | "this is the Captain brace for impact." |
| 15:29:27 | CONTROLLER | "kay which runway would you like at Teterboro?" |
| 15:29:28 | CAPTAIN (radio) | "we're gonna be in the Hudson." |
| 15:30:21 | CAPTAIN | "got any ideas?" |
| 15:30:23 | FIRST OFFICER | "actually not." |
| 15:30:38 | CAPTAIN | "we're gonna brace." |

Other text, in a clean modern sans-serif:
- Opening title: **MIRACLE ON THE HUDSON** · US Airways Flight 1549 · 15 January 2009
- A small clock in the top-right corner during chapters 1–5, showing the real time (15:24:54 at takeoff clearance, 15:27:10 at the strike, 15:30:43 at touchdown).
- During the glide (chapter 3 to touchdown): a countdown from 3:32 to 0:00, the time from strike to water.
- Chapter 7: the six reasons appear one at a time as short lines: Crew teamwork · APU started early · Decision to ditch · Extra rafts on board · Cabin crew · Boats close by.
- End card: "Source: NTSB Aircraft Accident Report AAR-10/03 (2010). Reconstructions; not actual footage."

## Shot list

Match each shot to the narration line in quotes. Lengths are a guide; the voice decides.

**Cold open** (about 30 s)
1. "Just under three thousand feet above the Bronx": long-lens air-to-air of the white A320 climbing over the grey Bronx, low sun glinting off the fuselage.
2. "flies into a flock of geese": a fast blur of geese across the windscreen from the cockpit, a hard thump, cut to black for half a second.
3. "both engines lose nearly all their thrust": close on one engine intake, fan slowing, a puff of smoke.
4. "a hundred and fifty-five people on board": slow drift down a full cabin from behind, people in winter coats, soft daylight through the windows.
5. "three and a half minutes": the title card over a slow aerial of the Hudson.

**Ch 1, An ordinary Thursday** (about 90 s)
6. "LaGuardia Airport, New York": aerial establishing shot of LaGuardia beside the water, winter afternoon.
7. "an Airbus A320 going to Charlotte": the jet taxiing; ground crew far off; heat shimmer behind the engines.
8. "a baby on a parent's lap": a cabin detail from behind: a small blanket, a parent's arm, no faces.
9. "never flown together before this trip": the cockpit from behind, two pilots at the panel, hands moving through the checklist.
10. "clears them to take off from runway four": the jet lined up on the runway, the engines spool up, rolling past the camera.
11. "lifts off over the water, turns left, and climbs north": the take-off rotation, gear up, a wide shot as it banks left over the water toward the Bronx.
12. "a completely normal flight": inside the cabin, a seat-back view out of a window at the city falling away.
13. "a line of faint returns on the radar": a radar scope graphic, a few faint green dots ahead of the aircraft symbol.
14. "climbing straight toward it": geese flying calmly in a loose V against the haze, the jet small in the distance behind them.

**Ch 2, Birds** (about 2 min)
15. "says one word: birds": the cockpit from behind, through the windscreen the geese grow suddenly large. Text card "birds."
16. "thumps and a shudder": slow motion: geese hitting the nose, a wing and both engine intakes. Feathers and debris sucked into the intakes.
17. "into the core": a cut-away animation of a turbofan, a bird passing the fan into the glowing core.
18. "eighty-two percent to thirty-five ... fifteen": two engine-gauge dials (labelled N1) with needles falling. Text cards "uh oh." / "both of 'em rolling back."
19. "both engines": the jet from below and behind, both engines trailing thin smoke, no thrust.
20. "miles from the field": a wide aerial showing how far the jet is from LaGuardia.
21. "starts the A.P.U.": a hand reaching to the overhead panel and pressing a switch. Text card "I'm starting the APU."
22. "my aircraft": the captain's left hand taking the left side-stick. Text cards "my aircraft." / "your aircraft."
23. "quick reference handbook": the first officer's hands opening a thick checklist binder.

**Ch 3, Three runways, no engines** (about 2 min)
24. "the airplane is a glider": a silent air-to-air shot, engines windmilling, the city sliding past below.
25. "calls departure control": a dark radar room, a controller's screen and headset, no face. Radio text card "mayday …".
26. "three hundred knots, we don't have that": a close-up of the airspeed tape reading about 210 knots. Text cards.
27. "runway thirteen at LaGuardia ... Teterboro": a map of New York from above with LGA, TEB and EWR marked and a shrinking glide-range circle around the jet.
28. "about half of them made it ... the attempt failed": the same map, two dashed paths to LaGuardia and Teterboro that stop short of each runway. A short card: "Simulator: immediate turn ≈ half made it. With a 35-second delay: failed."
29. "in the middle of New York City": a high, slow aerial of dense Manhattan streets, the jet's shadow crossing.

**Ch 4, "We're gonna be in the Hudson"** (about 90 s)
30. "brace for impact": the cabin, people bending forward in the brace position, seen from behind. Text card.
31. "which runway would you like at Teterboro": a controller's hand on the console. Text cards "kay which runway …" / "we're gonna be in the Hudson."
32. "passes over the bridge with room to spare": the hero shot. Low, from behind and above, the A320 gliding over the George Washington Bridge and turning south down the river.
33. "Too low, terrain, pull up": the cockpit, red and amber warning lights flashing, steady hands on the side-stick.
34. "Two hundred and fifty feet ...": a close-up of the altitude readout counting down, the river filling the windscreen.
35. "Got any ideas? ... Actually, not.": the two pilots from behind, calm. Text cards.
36. "we're gonna brace": the view out of the windscreen, the water rushing up.

**Ch 5, The water** (about 90 s)
37. "hits the Hudson": a wide low shot: the jet touches down tail first, nose up, wings level, a long sheet of spray. Then a second of silence.
38. "the back of the fuselage tears open": the rear of the cabin, water coming in around the seats, people moving forward.
39. "it floats": a slow push-in on the jet floating, the Midtown skyline behind it.
40. "six below zero": a close-up of the river surface, cold breath in the air.
41. "the flight attendants have the doors open": the front door opening, a slide raft inflating, seen from outside.
42. "standing on the wing": a medium-wide shot of people in coats and life vests standing on the wing, some in rafts, all seen from the side or behind.

**Ch 6, The boats** (about 60 s)
43. "the boats start to arrive": a commuter ferry turning hard toward the floating jet.
44. "around three thirty-four": a map of the river with ferry icons moving in, time stamps 15:34 and 15:40.
45. "pulled passengers off the wings": the ferry alongside the wing, crew reaching down with ropes and ladders, all from a distance.
46. "the boats go with it": a wide aerial of the jet drifting south with boats around it, the low sun on the water.
47. "nobody died": a card: "155 on board · 155 survived".

**Ch 7, Why everyone lived** (about 2 min)
48. "The investigators didn't use that word": an investigator's desk with a printed report, a model aircraft, no faces.
49. The six reasons, one shot each under the line that names it: the pilots' hands working together; the APU switch; the river from the bridge; a raft packed at a front door; a flight attendant's arm opening a door handle; a ferry on the river.
50. "tougher bird-strike tests ... better safety briefings": a test rig firing a soft projectile at a jet engine, then a seat-back safety card.
51. "the next time a safety video is playing": a modern cabin, a safety demonstration from behind the rows.
52. "none of it let them down": a dusk aerial of the empty Hudson, the city lights coming on. Fade to the end card.

## Sound

- The narration is always the lead.
- **Score:** sparse and serious. Low strings and piano, building tension in chapters 2–4, almost nothing through the glide, a warm lift at the boats and the ending. No trailer hits or epic choirs.
- **Sound design:**
  - engine roar on the take-off
  - the bird thumps and the engines spooling down
  - wind noise during the glide
  - the cockpit warnings "too low, terrain, pull up", quiet and under the voice
  - the impact and spray, then river lapping and boat engines
- Real radio chatter from the day must not be used; the radio lines appear only as text cards.

## Accuracy: do not get these wrong

- One airliner: an A320 with two engines. The pilots fly it with side-sticks, not yokes.
- Take-off from LaGuardia runway 4. It climbs north over the Bronx, then glides back south down the Hudson over the George Washington Bridge.
- The jet landed on the water with its landing gear up, nose up and wings level. It floated with the tail low.
- 150 passengers, 5 crew. Everyone survived. Five people were seriously injured.
- No snow falling, no night, no stormy weather.
- No flames on the aircraft. The engines show only thin smoke after the strike.

## Before you finish

Watch the whole film once. Fix any shot where the aircraft changes shape, the number of engines is wrong, a face is clearly visible, made-up text is readable, or the picture doesn't match what the narrator is saying at that moment. Then deliver the video, the SRT and the shot list.
