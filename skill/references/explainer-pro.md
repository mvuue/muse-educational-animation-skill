# Explainer Pro Mode

Explainer Pro is the long-form Pixel Science mode for mechanisms that need
several questions, cutaways and a satisfying reassembly. It keeps the same
rules as the short loop: everything drawn in code, deterministic frames, no
AI/stock imagery, scientific accuracy first, and approval gates for science,
storyboard and stills before a complete video is rendered.

## Format

- Master: 1080x1920, 30 fps, H.264, CRF 12, PNG frames.
- Internal buffer: 360x640 hard pixels, enlarged exactly 3x with
  `image-rendering: pixelated`. This finer grid carries teeth, screws, wires,
  rivets and small labels without turning into smooth vector art.
- Default duration: about 28 seconds / 840 frames, in seven chapters of
  about four seconds. Shorten or lengthen by whole chapters, not by squeezing
  every mechanism.
- A four-second test chapter is allowed when the user explicitly asks for a
  quality test. It proves drawing, camera, HUD and sound before a full topic
  is committed.

## Chapter grammar

Each chapter answers one question:

1. Question banner appears on a beat.
2. Camera travels to the relevant part; the shell opens or parts explode
   along the mechanism axis.
3. Two or three elements are named with callouts, one at a time.
4. The mechanism moves correctly and a numeric result lands.
5. One short conclusion banner, then the camera travels to the next part.

The opening shows the real-world result and a surprising number immediately.
The ending reassembles the system, returns to real speed/result, and loops
back to the opening composition.

## Visual system

- Dark navy environment, one hero material colour, one accent colour, steel
  neutrals and a warm rim light. Strong separation beats many colours.
- Volumetric primitives from `scripts/volumetric.ts`: cylinders, gears,
  planetary sets, ring gears, helical springs, coils, screws, rivets, plates,
  spark bursts and dithered glow.
- Depth is drawn, not blurred: offset back faces, elliptical end faces,
  contact shadows, top-left light, white rim pixels, brushed flecks and
  Bayer-dithered ramps.
- Persistent HUD from `scripts/hud.ts`: time/speed state on the left,
  measured value and bar graph on the right, chapter banner under it.
- Labels are large enough to read on a phone. One callout at a time, leader
  line to a target dot, at least 12 buffer pixels from screen edges.
- Something always moves: rotation, sparks, dust, energy pulses, a blinking
  HUD bar or a small vibration. Motion is eased and beat-aligned.

## Camera

- Travel along the subject axis between chapters instead of hard cuts.
- Exploded views separate along the real assembly axis and reassemble in
  reverse order.
- Zoom to the contact point for the hook, pull back for the system, push in
  for the mechanism, pull back for the conclusion.
- Transparent or cutaway shells reveal internals while keeping a bright rim
  so the object still reads as one machine/body.

## Beat and sound system

- Default grid: 120 BPM, one beat every 15 frames at 30 fps. Chapter
  banners, label pops, assembly impacts and camera arrivals land on beats
  or half-beats.
- Music is original or licensed, never copied from a reference. Default
  energy: electronic/chiptune, kick on beats, hats on eighths, bass and a
  square-wave arp, separate music and SFX stems.
- SFX are event-mapped: motor/process pitch follows speed, whooshes follow
  camera travel, clicks follow teeth/ratchets, pops follow labels, impacts
  follow assembly, noise follows sparks/friction.
- `scripts/pro-audio.py` is the deterministic starting synth. Replace or
  layer licensed SFX when a topic needs real-world foley, keeping the same
  event map.
- Mix target: about -14 LUFS integrated, true peak at or below -1.5 dBTP,
  no long silence, quiet enough loop seam that the restart does not click.
- Narration is never automatic. Ask first.

## Accuracy rules for machines

- Distinguish motor speed, output speed and load speed. A gear reduction
  lowers speed and raises torque approximately by the same ratio before
  losses; it does not create energy.
- Gear rotation directions and relative speeds must be mechanically
  plausible. Planet gears rotate about their own axes while orbiting.
- Name the actual motor/process type when it matters; do not label a generic
  cutaway as a specific technology without checking.
- Numbers on the HUD are claims. Every number needs a source or a clearly
  labelled illustrative value in the science notes.

## QC

- Contact sheet every 0.5 seconds, plus transition frames around chapter
  boundaries.
- Inspect keyframes at full 1080x1920 size: teeth, labels, HUD, edges,
  transparency and contact points.
- Check waveform, spectrogram, LUFS and true peak. Listen for sync at every
  banner, label, impact and finale.
- Compare first and last frames for looping chapters; report the exact
  differing-pixel count instead of claiming a loop by eye.
- Keep silent master, music stem, SFX stem and final mix as separate files.

## Genuine 3D and mechanical correctness

- Machines are built as real meshes (`scripts/mesh3d.ts`): extruded gear
  teeth, internal ring teeth, cylinders, helical spring tubes and boxes in
  one world coordinate system, rendered with a perspective orbit camera and
  per-pixel depth testing. Shading is quantized into ramps with Bayer
  dithering to keep the pixel identity.
- One machine axis: motor, gear stages, spring, chuck and screw share the
  same X axis. Exploded views separate along that axis and reassemble in
  reverse. Never mirror a frame to fake orientation.
- Planetary motion is derived in `scripts/mechanics.ts`: Zr = Zs + 2Zp,
  pitch circles tangent, carrier ratio 1/(1+Zr/Zs) with a fixed ring,
  planet spin from the external mesh relation. Run
  `node scripts/validate-mechanics.ts` before rendering stills.
- A 16:1 drill reduction is two 4:1 planetary stages, not one stage.
  HUD separates time-state, motor RPM and output RPM; torque is shown as
  an ideal ratio before losses, with discrete stage values only.
