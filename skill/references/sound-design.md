# Sound Design

The original style guide produces silent videos. Sound is a separate,
optional production stage that starts only after the visual animation is
approved.

## Source

Free Wyzowl SFX Kit (CC0, no credit required):
https://github.com/wyzowl/sfx-kit

The reference clip used paper for the cut, a whoosh for the dive and a chime
for the ending.

## Rules

- Match effects to actual visual events, frame by frame where it matters.
- Subtle ambient sound when appropriate. Whooshes for camera dives, impact
  sounds for physical interactions, subtle chimes for discoveries and the
  ending.
- Avoid excessive effects, clipping and distortion. Keep the mix balanced.
- Keep sound effects and music on separate tracks so either can be revised.
- Do not add narration automatically. Ask the user if narration is required.
- Keep a silent master. Sound is added to a copy, never baked into the only
  approved visual render.

## Explainer Pro sound

- Plan the beat grid in the storyboard: 120 BPM by default, one beat every
  15 frames at 30 fps. Banners, labels, impacts and camera arrivals land on
  beats or half-beats.
- Music is original or licensed, never copied from a reference video. The
  deterministic starting point is `scripts/pro-audio.py`, which writes
  separate `music.wav`, `sfx.wav` and `mix.wav` stems.
- Map SFX to events: process pitch follows speed, whoosh follows camera
  travel, clicks follow teeth/ratchets, pops follow labels, impacts follow
  assembly, filtered noise follows sparks and friction.
- Mix target: about -14 LUFS integrated, true peak at or below -1.5 dBTP.
  Verify with ffmpeg loudnorm; RMS alone is not proof.
