# Miracle on the Hudson: credits and licences

## Sound effects (Freesound, reused from research/flight/sfx)
| Use in this film | Sound | Author | Licence |
|---|---|---|---|
| Climb roar (cold open, filtered), takeoff roar (ch 1) | [Perfect Clean Airplane Taking off at Beirut airport with stereo pan](https://freesound.org/people/The_Sound_Side/sounds/255211/) | The_Sound_Side | CC BY 4.0 (**credit required**) |
| Liftoff punch (ch 1) | [Jet Takeoff 1](https://freesound.org/people/bigpickle51/sounds/219466/) | bigpickle51 | CC0 |
| Runway ambience (ch 1) | [Runway Ambience](https://freesound.org/people/clif_creates/sounds/251977/) | clif_creates | CC0 |

Description credit line:
"Takeoff sound: The_Sound_Side via Freesound (CC BY 4.0). Other sounds: bigpickle51, clif_creates via Freesound (CC0)."

Everything else in the soundtrack is generated in `research/hudson/build_mix.py`: the music bed (original drone/pad and a
low pulse, no samples), the bird-strike thumps and shudder, the engine spool-down, wind, a voiceless two-tone warning
under the "too low, terrain, pull up" passage (no recorded or imitated voice), the touchdown impact, the river and the
boat engines.

## Map and 3D geography
- Shorelines: US Census Bureau, 2023 cartographic boundary file `cb_2023_us_county_500k` and TIGER/Line 2023
  `AREAWATER` for the NYC-area counties (US Government work, public domain). Built by `research/hudson/build_coast.py`.
- Flight track: drawn after NTSB/AAR-10/03 Figure 1 and the FDR values quoted in the report (approximate, labelled so).

## Facts and quotations
- NTSB Aircraft Accident Report AAR-10/03 (US Government work, public domain), incl. the CVR transcript (Appendix B),
  quoted verbatim on screen. See `SOURCES.md`.

## AI-generated material (reconstructions, labelled on screen)
- Stills: `research/hudson/media/stills/cockpit.jpg`, `ferry.jpg` (Gemini image model via the user's gateway).
- Clips used: `public/hudson/clips/cockpit.mp4`, `ferry.mp4`, `cockpit2.mp4`, `ferrybow.mp4` (Google Veo 3.1 Fast via
  OpenRouter). Prompts, costs and the three rejected clips are in `research/hudson/media/clips.md`. Generic aircraft
  without livery; people only from behind or far away; no likenesses.

## Narration
- Final narration: ElevenLabs, voice "Christian - Warm Documentary Narrator" (KMLpM4tgKxYUlv81Ue0p), recorded by the
  user: `research/hudson/vo/final/narration.wav` (582.3 s), placed unedited on the film clock by `build_timing.py`
  (pauses only added between sentences, 20.7 s in all). Synthetic voice: disclosed as altered/synthetic content.
- The Kokoro scratch track used during the rough cut is not in the final film.
