# Miracle on the Hudson — script (v2, final narration)

Long-form documentary, 1920×1080, 30 fps. Narration: ElevenLabs "Christian", recorded from `NARRATION.txt`
(`research/hudson/vo/final/narration.wav`, 9:42). The narration paragraphs below are copied word for word from
NARRATION.txt; only the paragraph breaks inside the cold open differ (same words, split so a card can sit between them).

Format rules for `research/hudson/build_timing.py`:
- `## <id> | <title>` starts a chapter. Plain paragraphs are narration (matched to the recorded voice, never re-voiced).
- Lines starting with `[` are picture/sound notes. Lines starting with `>` are on-screen CVR/ATC text, quoted exactly
  from NTSB/AAR-10/03 Appendix B. They are never spoken by the narrator.
  - `> HH:MM:SS  WHO  "text"` shows over the narration of the paragraph just above it.
  - `>+N HH:MM:SS  WHO  "text"` also opens N seconds of silence in the voice track after that paragraph, and the card
    holds the screen there.
- Every number is sourced in `SOURCES.md`. Times are EST from the NTSB transcript.

Chapter timings (measured on the final voice, holds included) are in `src/episodes/hudson/timing.json` and in
`research/hudson/YOUTUBE.md`.

---

## 0 | Cold open

[3D: low winter sun, an airliner climbing over a grey city. Geese. Hard cut on the thump.]
[On-screen, small, bottom-left throughout reconstructions: "Reconstruction · based on NTSB/AAR-10/03"]

At three twenty-seven on a cold January afternoon, an airliner full of people is climbing out over the Bronx, just under three thousand feet up, when it flies into a flock of geese. In about a second, both engines lose nearly all their thrust.

>+2.2 15:27:10.4  CAPTAIN  "birds."

There's no runway close enough to glide to, and there are a hundred and fifty-five people on board. From that moment the crew has about three and a half minutes, and this is what they did with them.

[Title: MIRACLE ON THE HUDSON · US Airways Flight 1549 · 15 January 2009]

## 1 | An ordinary Thursday

[Map: New York from above, LaGuardia highlighted, runway 4 drawn. Clock 15:24.]

It's the fifteenth of January, two thousand and nine, at LaGuardia Airport in New York. US Airways Flight 1549 is an Airbus A320 going to Charlotte, North Carolina, a short trip the airline flies every day of the week.

[3D: the A320 near the runway, engines spooling.]

There are a hundred and fifty passengers on board, and one of them is a baby on a parent's lap. There are two pilots up front and three flight attendants in the cabin.

[Cockpit from behind: two generic figures, hands, the glare shield. No faces.]

The crew are on the last leg of a four-day trip, and there's one detail worth keeping in mind for later: the captain and the first officer had never flown together before this trip.

At three twenty-four and fifty-four seconds, the tower clears them to take off from runway four. The first officer is flying, and the captain is watching the instruments and handling the radio.

[3D chase cam: rotation, lift-off, gear up. PFD overlay: speed and altitude climbing.]

Both engines come up to takeoff power and read exactly the same, which is what you want to see. The jet lifts off over the water, turns left, and climbs north toward the Bronx.

A couple of minutes later, departure control clears them up to fifteen thousand feet, and they run the after-takeoff checklist. So far it's a completely normal flight.

[Map: the track grows north. A faint string of dots appears ahead of the aircraft icon.]

What the crew can't see is a line of faint returns on the radar. They aren't airplanes, and they don't even show up on the controller's display. It's a flock of Canada geese, and the jet is climbing straight toward it.

## 2 | Birds

[3D: the flock of Canada geese in a loose V, crossing the nose. Slow motion.]

At three twenty-seven and ten seconds, the captain sees them and says one word: birds.

>+1.2 15:27:10.4  CAPTAIN  "birds."

A second later, the cockpit voice recorder picks up a series of thumps and a shudder that runs through the whole airframe.

[Hard cut: engine, debris, smoke. N1 gauges, both needles falling.]

A Canada goose weighs around eight pounds. Each engine takes in at least two of them, and in both engines at least one goes into the core, the hot section in the middle that does the real work. That part of an engine has no way of coping with a bird that size.

You can see it in the numbers. The left engine drops from eighty-two percent to thirty-five, and the right one falls to fifteen. As far as flying the airplane goes, they've lost both engines.

>+3.0 15:27:14  FIRST OFFICER  "uh oh."
> 15:27:15  CAPTAIN  "we got one rol- both of 'em rolling back."

Could the airport have done anything about it? Probably not. Airports scare birds away from the runways, but this flock was nearly three thousand feet up and miles from the field, and the investigators said that was well beyond anything the airport's wildlife team could reach.

So you're at three thousand feet with no engines. What do you do first?

The captain reaches up and starts the A.P.U., a small auxiliary power unit in the tail. It doesn't give you any thrust, but it keeps the electrics and the hydraulics running, so the flight computers stay in their normal mode with all their protections switched on, including the one that stops the wing from stalling. The investigators later said this one quick decision made the outcome better.

> 15:27:21.3  CAPTAIN  "I'm starting the APU."

Twelve seconds after the strike, the captain says "my aircraft" and takes over the flying. The first officer pulls out the quick reference handbook and finds the checklist for losing both engines. From then on, one of them flies and the other works the problem, and neither one gets in the other's way.

> 15:27:23.2  CAPTAIN  "my aircraft."
> 15:27:24  FIRST OFFICER  "your aircraft."

## 3 | Three runways, no engines

[Map: range ring shrinking around the aircraft as altitude bleeds away. LGA, TEB, EWR labelled.]

From this point the airplane is a glider. It coasts up to about three thousand and sixty feet, using up its speed to gain a little height, and then it starts to come down. Every second it's lower, and every second there are fewer places it can reach.

The captain calls departure control. US Airways used the radio call sign Cactus, and under that kind of pressure he says Cactus fifteen thirty-nine instead of fifteen forty-nine. He tells them they've hit birds, lost thrust in both engines, and are turning back to LaGuardia. He'd started with mayday, but another pilot was talking on the frequency at the same moment, so that part never got through.

> 15:27:32.9  CAPTAIN (RADIO)  "mayday mayday mayday. uh this is uh Cactus fifteen thirty nine hit birds, we've lost thrust (in/on) both engines we're turning back towards LaGuardia."

[Cockpit panel: transcript typing; the checklist on screen.]

Meanwhile, the first officer is working through the checklist, and the checklist is a problem. It was written for an engine failure at cruising height, where a crew might have several minutes. Step three asks for three hundred knots to try a restart, and they're doing just over two hundred. He says so out loud, and the captain agrees.

> 15:28:02  FIRST OFFICER  "airspeed optimum relight. three hundred knots. we don't have that."
> 15:28:05  CAPTAIN  "we don't."

The controller offers runway thirteen at LaGuardia. The captain says they're unable, and that they may end up in the Hudson. The controller offers runway four instead. The captain asks what's over to his right, anything in New Jersey, maybe Teterboro, and the controller starts setting up runway one at Teterboro.

> 15:28:10.6  CAPTAIN (RADIO)  "we're unable. we may end up in the Hudson."
> 15:28:49.9  CAPTAIN (RADIO)  "I'm not sure we can make any runway. uh what's over to our right anything in New Jersey maybe Teterboro?"

[Map: two dashed arcs, to LGA and to TEB, both falling short of the airport as the glide ring shrinks.]

Could they have made it to a runway? Investigators tried it in a simulator afterwards. When pilots turned back the instant the engines failed, about half of them made it. When they waited thirty-five seconds first, which is about how long a real crew needs to understand what has just happened, the attempt failed.

So the captain is weighing a runway he probably can't reach against the risk of coming down short of it, in the middle of New York City, and he has a few seconds to choose.

## 4 | "We're gonna be in the Hudson"

[3D: the A320 low over the river from behind, the George Washington Bridge ahead.]

At three twenty-nine and eleven seconds, he speaks to the cabin: this is the captain, brace for impact. That's the only warning the passengers get.

> 15:29:11  CAPTAIN (PA)  "this is the Captain brace for impact."

Sixteen seconds later, the controller asks which runway he'd like at Teterboro, and the captain answers: we're gonna be in the Hudson.

> 15:29:27  CONTROLLER  "kay which runway would you like at Teterboro?"
>+1.5 15:29:28  CAPTAIN (RADIO)  "we're gonna be in the Hudson."

[3D: the jet passes over the bridge with room to spare, banking gently to line up with the river.]

The river is long and straight, and south of the George Washington Bridge there's nothing standing in it, no bridges and no buildings. The jet passes over the bridge with room to spare and turns south, down the river, along the west side of Manhattan.

The cockpit warnings are going off the whole way down. Too low, terrain, pull up. There's nothing the crew can do about any of them, so they leave them going and keep flying.

[PFD close-up: speed tape, radio altimeter counting down.]

The first officer tries one more restart, and it doesn't take. After that he calls out the two numbers that matter now, height and speed. Two hundred and fifty feet. A hundred and seventy knots. A hundred and fifty. The captain asks for flaps, so they can touch down slower.

About twenty seconds before they reach the water, the captain asks, "Got any ideas?" and the first officer says, "Actually, not." I've always liked that exchange, because there's no panic in it. They've both already accepted that the river is the plan.

> 15:30:21  CAPTAIN  "got any ideas?"
> 15:30:23  FIRST OFFICER  "actually not."

Then the captain says, we're gonna brace.

>+4.0 15:30:38  CAPTAIN  "we're gonna brace."

## 5 | The water

[3D: wide, low over the river. The jet flares, tail first, into the water. Spray. Then the river sound.]

At three thirty and forty-three seconds, the A320 hits the Hudson at about a hundred and twenty-five knots, nose up nine and a half degrees, wings level. It's been roughly three and a half minutes since the birds.

[Slow push-in: the aircraft floating, drifting with the current.]

It's a hard landing. The tail hits first, the back of the fuselage tears open, and water starts coming in at the rear of the cabin. But the airplane stays in one piece, and it floats.

The air is six below zero Celsius, and the water is about five degrees, forty-one Fahrenheit. Nobody lasts long in water that cold.

[Reconstruction: doors opening, slide raft at the front. Generic figures only, no faces.]

Within seconds, the flight attendants have the doors open. At the back, one of them sees the water rising and sends people forward, telling them to climb over the seats. At the front, one of the slides doesn't inflate on its own, so a flight attendant pulls the manual handle and it opens.

People climb out onto the wings and into the rafts at the front doors. Ten minutes earlier they were putting their phones away for takeoff. Now they're standing on the wing of an airliner in the middle of the Hudson in January, wet up to the knees, looking across the water at Manhattan.

## 6 | The boats

[AI clip: a ferry pushing across the river. Map: ferry icons converging on the aircraft, times stamped.]

Then the boats start to arrive.

The jet has come down right next to the ferry routes between New Jersey and Manhattan. Some of the ferry captains saw it land, others heard about it on the radio, and they turned toward it straight away.

The first New York Waterway ferry gets there at about three thirty-four, roughly three minutes after the landing. By three forty, six more ferries have arrived, followed by a fire department rescue boat and then the Coast Guard.

These were ferry crews, and nobody had ever trained them to take people off a floating airliner. They pulled passengers off the wings, out of the rafts, and out of the river anyway.

[3D: the aircraft drifting downstream, boats alongside, low sun.]

The current keeps carrying the plane south, and the boats go with it. Within about twenty minutes, all one hundred and fifty-five people are off the airplane. Five were seriously injured, one flight attendant and four passengers, and nobody died.

## 7 | Why everyone lived

[Title over the river: "Why did everyone survive?"]

Even now, it sounds unlikely that everyone survived. The newspapers called it a miracle. The investigators didn't use that word. They listed reasons instead, and honestly, I find the reasons more impressive than any miracle.

[Each reason ticks on screen as a short line, with its NTSB finding.]

The first is the crew. The report credits their professionalism and the way they worked together, two pilots who had never flown together before, dividing up the work within seconds.

The second is that A.P.U. Because the captain started it early, the flight computers kept working normally all the way to the water.

The third is the decision itself. The board concluded that putting the airplane in the Hudson, rather than trying for an airport, gave the people on board the best chance of surviving.

The fourth is the airplane. This A320 happened to be fitted out for long flights over water, with rafts at the front doors, even though that route didn't require them. About sixty-four people ended up in those front rafts.

The fifth is the cabin crew. Every one of them had a problem at their exit, and they still got everyone out quickly.

The sixth is everyone on the river. The board called the response timely and efficient, because the boats were close by and set off immediately.

[3D: the river at dusk, empty water.]

The investigation also led to changes: tougher bird-strike tests for engines, checklists for losing both engines at low altitude, better training for landing on water, better life vests, and better safety briefings, because most of the passengers on this flight hadn't paid attention to theirs.

So the next time a safety video is playing, I'd watch it. On that Thursday afternoon, three and a half minutes tested the training, the teamwork, the airplane and the people on the water, and none of it let them down.

[End card: sources — NTSB Aircraft Accident Report NTSB/AAR-10/03 (2010). Reconstructions; not actual footage.]
