# Miracle on the Hudson — script (v1)

Long-form documentary, 1920×1080, 30 fps. Target 11–13 min.
Format rules for `research/hudson/build_vo.py`:
- `## <id> | <title>` starts a chapter. Plain paragraphs are narration (one sentence per TTS call).
- Lines starting with `[` are picture/sound notes. Lines starting with `>` are on-screen CVR/ATC text (never spoken
  by the narrator; quoted exactly from NTSB/AAR-10/03 Appendix B). Neither is voiced.
- Every number is sourced in `SOURCES.md`. Times are EST from the NTSB transcript.

Chapter timings below are measured from the SCRATCH Kokoro read (`research/hudson/vo/scratch/timing.json`);
the final ElevenLabs read will shift them by a few seconds.

| # | Chapter | Starts | Length |
|---|---|---|---|
| 0 | Cold open | 0:00 | 0:28 |
| 1 | An ordinary Thursday | 0:28 | 1:31 |
| 2 | Birds | 1:59 | 1:55 |
| 3 | Three runways, no engines | 3:54 | 2:00 |
| 4 | "We're gonna be in the Hudson" | 5:55 | 1:24 |
| 5 | The water | 7:18 | 1:22 |
| 6 | The boats | 8:41 | 1:00 |
| 7 | Why everyone lived | 9:41 | 1:51 |
| | **Total (scratch narration)** | | **11:32** |

---

## 0 | Cold open

[3D: low winter sun, an airliner climbing over a grey city. Hard cut to black on the thump.]
[On-screen, small, bottom-left throughout reconstructions: "Reconstruction · based on NTSB/AAR-10/03"]

Just under three thousand feet above the Bronx. A cold Thursday afternoon.

Then, in about one second, both engines lose almost all their thrust.

> 15:27:10.4  CAPTAIN  "birds."

There's no runway close enough. There's no time to think it over. And there are a hundred and fifty-five people on board.

The crew has roughly three and a half minutes. Here's what they did with them.

[Title: MIRACLE ON THE HUDSON · US Airways Flight 1549 · 15 January 2009]

## 1 | An ordinary Thursday

[Map: New York from above, LaGuardia highlighted, runway 4 drawn. Clock 15:24.]

It's January the fifteenth, two thousand and nine. LaGuardia Airport, New York.

US Airways Flight 1549 is an Airbus A320, heading south to Charlotte, North Carolina. It's a short, routine hop. The kind of flight this airline runs every single day.

[3D: the A320 at the runway threshold, engines spooling, heat shimmer.]

On board there are a hundred and fifty passengers, one of them a baby on a parent's lap. Up front, two pilots. In the cabin, three flight attendants.

For the crew, this is the last leg of a four-day trip. And here's a small detail that matters later. It's the first trip the captain and the first officer have ever flown together.

[Cockpit from behind: two generic silhouettes, hands, the glare shield. No faces.]

At 3:24 and 54 seconds, the tower clears them for takeoff on runway four. The first officer is flying. The captain is watching the instruments and working the radio.

[3D chase cam: rotation, lift-off, gear up. PFD overlay: speed and altitude climbing.]

The engines come up to takeoff power. Both of them matched, both of them healthy. The jet lifts off over the water, then swings left, climbing north toward the Bronx.

A couple of minutes in, departure control clears them up to fifteen thousand feet. The after-takeoff checklist gets done. Everything is exactly as it should be.

[Map: the track grows north. A faint string of dots appears ahead of the aircraft icon.]

What nobody in that cockpit can see is a string of dots on the radar. They're not airplanes. They aren't even shown on the controller's screen. They're birds. Big ones. And the jet is flying straight into them.

## 2 | Birds

[3D: the flock of Canada geese in a loose V, crossing the nose. Slow motion.]

At 3:27 and 10 seconds, the captain sees them. One word.

> 15:27:10.4  CAPTAIN  "birds."

A second later, the cockpit voice recorder picks up thumps, then a shudder through the airframe.

[Hard cut: engine N1 gauges, both needles falling.]

They're Canada geese. Each one weighs around eight pounds. Each engine swallows at least two of them, and at least one bird in each engine goes right into the core. That's the hot, spinning heart of the engine. It's not built to survive that.

The numbers tell the story. The left engine drops from eighty-two percent to thirty-five. The right engine falls to fifteen. That isn't a partial failure. For flying purposes, that's both engines, gone.

> 15:27:14  FIRST OFFICER  "uh oh."
> 15:27:15  CAPTAIN  "we got one rol- both of 'em rolling back."

And by the way, could the airport have stopped this? Not really. Airports chase birds off the field, but this flock was almost three thousand feet up and miles away. Investigators said it was well outside anything the airport's wildlife team could have done.

So what do you do first, with no engines, at three thousand feet?

The captain reaches up and starts the A.P.U. That's a little auxiliary power unit in the tail. It won't push the plane forward, but it keeps the electrics and the hydraulics alive. And that means the flight computers stay in their normal mode, with all their protections, including the one that stops the wing from stalling. Investigators later said that one quick move improved the outcome.

> 15:27:21.3  CAPTAIN  "I'm starting the APU."
> 15:27:23.2  CAPTAIN  "my aircraft."
> 15:27:24  FIRST OFFICER  "your aircraft."

Twelve seconds after the strike, he takes the controls. The first officer reaches for the quick reference handbook. Engine dual failure. And they split the work, cleanly, without a wasted word.

## 3 | Three runways, no engines

[Map: range ring shrinking around the aircraft as altitude bleeds away. LGA, TEB, EWR labelled.]

Now the clock is running.

The jet coasts up to about three thousand and sixty feet, trading speed for height, and then it starts coming down. No thrust means one thing. Every second, you've got a little less altitude, and a little less choice.

> 15:27:32.9  CAPTAIN (radio)  "mayday mayday mayday. uh this is uh Cactus fifteen thirty nine hit birds, we've lost thrust (in/on) both engines we're turning back towards LaGuardia."

"Cactus" was US Airways' radio call sign. And yes, in the stress of the moment he says fifteen thirty-nine, not forty-nine. The "mayday" part didn't even get through, because another pilot was talking on the same frequency.

[Cockpit panel: transcript typing; the checklist on screen.]

Meanwhile the first officer is working the checklist. But that checklist was written for an engine failure way up at cruise altitude, where you've got time. Step three wants three hundred knots to try a restart. They've got just over two hundred.

> 15:28:02  FIRST OFFICER  "airspeed optimum relight. three hundred knots. we don't have that."
> 15:28:05  CAPTAIN  "we don't."

The controller offers LaGuardia, runway thirteen.

> 15:28:10.6  CAPTAIN (radio)  "we're unable. we may end up in the Hudson."

He offers runway four. The captain asks what's off to his right. Anything in New Jersey? Maybe Teterboro?

> 15:28:49.9  CAPTAIN (radio)  "I'm not sure we can make any runway. uh what's over to our right anything in New Jersey maybe Teterboro?"

The controller sets it up. Runway one at Teterboro.

[Map: two dashed arcs, to LGA and to TEB, both falling short of the airport as the glide ring shrinks.]

Here's the thing. Could they have made a runway? Investigators tested it in a simulator later. When pilots turned back the instant the engines failed, about half of them made it. But when they added a realistic thirty-five seconds, the time a real crew needs to understand what just happened, the attempt failed.

Now picture an airliner coming up short of a runway in the middle of New York City.

That's what the captain was weighing. In real time. With no do-overs.

## 4 | "We're gonna be in the Hudson"

[3D: the A320 low over the river from behind, the George Washington Bridge ahead.]

> 15:29:11  CAPTAIN (PA)  "this is the Captain brace for impact."

At 3:29 and 11 seconds, he tells the passengers to brace. That's the only warning they get.

> 15:29:27  CONTROLLER  "kay which runway would you like at Teterboro?"
> 15:29:28  CAPTAIN (radio)  "we're gonna be in the Hudson."

Seven words, and the decision's made.

[3D: the jet passes over the bridge with room to spare, banking gently to line up with the river.]

The river is long and straight, and right now, it's the only clear runway in New York. No bridges in the way south of here, no buildings, no traffic. Just water. The jet clears the George Washington Bridge and swings south, following the water past Manhattan.

The warnings are going off non-stop. Too low. Terrain. Pull up. The crew can't do anything about them, so they tune them out and keep going.

[PFD close-up: speed tape, radio altimeter counting down.]

The first officer tries the engines one more time. No relight. So he calls out what matters: altitude, and airspeed. Two hundred and fifty feet. A hundred and seventy knots. A hundred and fifty. And the captain asks for flaps, to fly slower and touch down softer.

> 15:30:21  CAPTAIN  "got any ideas?"
> 15:30:23  FIRST OFFICER  "actually not."

It's almost a joke. It's also two professionals agreeing they've already found the only option left.

> 15:30:38  CAPTAIN  "we're gonna brace."

## 5 | The water

[3D: wide, low over the river. The jet flares, tail first, into the water. Spray. Hard cut to silence, then the river sound.]

At 3:30 and 43 seconds, the A320 touches down on the Hudson River. About a hundred and twenty-five knots, nose up nine and a half degrees, wings level.

From the bird strike to the water: roughly three and a half minutes.

[Slow push-in: the aircraft floating, drifting with the current.]

It's not a gentle landing. It's hitting the water tail first, and fast. The rear of the fuselage tears open, and water starts coming in at the back.

But the airplane's in one piece. And it floats.

It's minus six outside. The water's about forty-one degrees Fahrenheit. That's five degrees Celsius. In water like that, people don't have long.

[Cabin, reconstruction, from behind: generic figures moving forward between the seats. No faces.]

The flight attendants have the doors open within seconds. At the back, a flight attendant sees water rising and sends people forward, telling them to climb over the seats. At the front, one slide raft won't inflate on its own, so a flight attendant pulls the manual handle and it pops open.

People pour out onto the wings and into the front rafts. Standing on the wings, in the river, in January.

Think about that for a second. Ten minutes earlier, these people were reading magazines and putting their phones away. Now they're standing on a wing in the middle of the Hudson, soaked to the knees, with the skyline right there across the water.

## 6 | The boats

[AI clip: wide shot, generic ferry approaching a floating airliner with small, distant figures on the wings.]

And then, something remarkable. The boats come.

The jet's come down right by the ferry routes between New Jersey and Manhattan. The ferry captains either saw it happen or heard about it over the radio. And they just went.

[Map: ferry icons converging on the aircraft, times stamped.]

The first New York Waterway ferry arrives around 3:34. That's barely three minutes after touchdown. Six more ferries are there by 3:40. A fire department rescue boat, then Coast Guard boats.

Remember, these were ferry crews. They hadn't been trained to rescue people from an airliner. They pulled passengers off the wings, out of the rafts, and out of that freezing water anyway.

[3D: the aircraft drifting downstream, boats alongside, low sun.]

The current keeps pushing the jet south. The boats just move with it.

Within about twenty minutes, every single person is off that airplane.

All one hundred and fifty-five.

Five people were seriously hurt, a flight attendant and four passengers. But nobody died.

## 7 | Why everyone lived

[Title card: "Why did everyone survive?"]

Everyone survived. That still sounds impossible, doesn't it?

So was it a miracle? The investigators didn't think so. They found reasons, and those reasons are the real story here.

[Cockpit panel: each reason ticks on screen as a short line.]

First, the crew. The report credits their professionalism and their teamwork. Two pilots who'd never flown together before, splitting the work in seconds, without stepping on each other.

Second, that A.P.U. Starting it early kept the flight computers fully working, all the way down.

Third, the decision itself. The board concluded that ditching in the Hudson, instead of trying for an airport, gave everyone the best chance of surviving.

Fourth, the airplane. This jet happened to carry gear for long flights over water, including rafts at the front doors. It didn't need to. On this route, it wasn't required. About sixty-four people ended up in those front rafts.

Fifth, the cabin crew. Every one of them had trouble at their exit, and they still got everyone out, fast.

And sixth, the people on the river. The board called the response timely and efficient, because the boats were close and moved immediately.

[3D: the river at dusk, empty water.]

And afterwards, the investigators pushed for changes. Tougher bird tests for engines. Checklists for losing both engines at low altitude, not just at cruise. Better training for landing on water. Better life vests, and better safety briefings, because most passengers on this flight hadn't paid attention to theirs.

So next time the safety video's playing, maybe watch it.

Because on that Thursday afternoon, three and a half minutes was all it took to test everything: the training, the teamwork, the airplane, the people on the water. And every bit of it held.

[End card: sources — NTSB Aircraft Accident Report NTSB/AAR-10/03 (2010). Reconstructions; not actual footage.]
