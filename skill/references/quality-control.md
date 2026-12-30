# Quality Control

## Still stage

1. Rasterizer tested on one still before scenes are built.
2. Frame 0 rendered and inspected at full size: proportions, geometry,
   outlines, ramps, dithering, composition, text readability. Fix before
   continuing. For a hand, count the fingers.
3. Cross-section or mechanism keyframes rendered and inspected at full
   size. No placeholders, no static illustrations replacing a process.
4. Contact sheet of opening, main stages, transitions and final scene
   presented to the user. Explicit approval required before animation.

## Animation stage

- Contact sheet every 0.25 seconds (about every 7 to 8 frames at 30 fps).
- Inspect for flickering, sudden jumps, missing pixels, broken outlines,
  incorrect anatomy, text clipping, empty areas, transition artefacts and
  inconsistent colour ramps.
- Check smooth camera movement, correct object movement, continuous
  particles, consistent top-left lighting, clean transitions, accurate
  transformations and label synchronization.
- One callout at a time. Text never touches edges and never covers the
  subject.

## Loop and render checks

- Short loop (228 frames): compare frame 0 and frame 227 pixel by pixel
  in code. Explainer Pro chapter (120 frames): compare frame 0 and
  frame 119 (`scripts/validate-explainer-pro.ts`). Zero different
  pixels, proven by `scripts/loop-validator.ts`, not by eye.
- Render `out/pixel_clip.mp4` with PNG frames, H.264, CRF 12.
- Verify resolution, fps, duration, codec, frame count and file integrity
  with `scripts/video-validator.ts`.
- Never report a successful render unless the output file exists and passes
  verification. Report partial results and failures plainly.

## Explainer Pro checks

- Contact sheet every 0.5 seconds plus chapter-boundary transition frames.
- Full-size inspection of HUD, banners, callouts, teeth, transparency and
  contact points.
- Waveform, spectrogram, integrated LUFS and true peak measured; sync
  checked at every banner, label, impact and finale.
- Silent master, music stem, SFX stem and final mix kept as separate files.
