# Pixel Art Style

Source of truth: https://gavana.ai/guides/toni-pixel-science.md
Reference clip: https://gavana.ai/c/toni-pixel-science

Read the guide in full before a new project. If it cannot be accessed, stop
and report that instead of inventing its contents.

## Identity

- Detailed pixel art with rich material shading, strong colour separation,
  Bayer dithering, dark outlines and cinematic lighting.
- Detailed environments with small animated details, and carefully built
  anatomical or scientific cross-sections when the topic dives inside a
  subject.
- Clear scientific storytelling over decoration. Avoid generic flat pixel
  graphics and excessive green.
- Everything drawn in code. No image files, no AI images, no web sprites.

## Pipeline

- Composition `PixelClip`: 1080x1920, 30 fps, 228 frames, no audio.
- Draw each frame into one 270x480 pixel buffer (`Uint8ClampedArray`), put it
  on a canvas with `putImageData`, show it at exactly 4x with
  `image-rendering: pixelated`.
- Every frame is a pure function of the frame number. No `Math.random`, no
  `Date`, no state between frames. Seeded hashes for variation.
- Never canvas shapes, gradients, blur or anti-aliasing. A small rasterizer
  with hard pixels: `set`, `rect`, `line`, `ellipse`, `polygon`, shaded
  ball, shaded capsule with a different radius at each end.

## Shading

- Every material has a fixed ramp of 3 to 6 colours, dark to light.
- Choose the ramp step with a 4x4 Bayer dither. Light from the top-left.
- Objects get a 1 px dark outline, `#24142e`.
- Draw silhouettes first, then fills, when parts must read as one shape (for
  example palm, index finger and thumb root in the reference).

## Text

- Own 5x7 bitmap font. Labels at 2x, an important final label at 3x.
- Dark 1 px edge on every glyph.
- Text never touches the edges, never covers the subject, one callout at a
  time. Callouts type letter by letter with a thin line to the structure.
- Add missing characters to the font. Never switch to a system font.

## Reference scene notes (paper cut)

- Fingertip world: dithered purple glow brightest behind the finger
  (`#1a1140 #2c1c62 #47308c #6d4bb8 #9a72dc`), night window with sunset sky
  and blinking windows top-left, shelf with four coloured books and a pink
  ball on the right, about 26 slow dust pixels.
- Hand from the palm side, index up, three fingers folded, thumb across
  them, blue hoodie cuff. Exactly five fingers. Skin ramp
  `#7e3f3a #ad6148 #d98a62 #f4b98c #ffd9b4 #ffeed6`.
- Paper sheet from the left with thin blue lines and a dithered shadow. The
  cut is one thin red line and one small round drop of blood, nothing more.
- Cross-section layers, top to bottom: dark blue space, wavy skin surface
  with a 2 px cream line and flat brick-like cells, outer skin cells with
  dark nuclei, inner skin collagen waves, golden fat cells, dark red muscle
  bands. Cell layers use a jittered grid with dark borders, each cell shaded
  from its top-left.
- A red vessel on each side turns towards the wound with cells flowing
  through it. A yellow branching nerve on the right lights up while the
  paper is in the wound.
- The wound is a shallow V opening in the upper skin only, dark inside,
  light pink edges, never reaching the fat layer. When it opens or closes,
  layers move sideways with it instead of being covered.
- Blood vessels are thick red tubes carrying red cells. The sensory nerve
  is a separate thin yellow branching fibre with free endings in the upper
  skin, and pain pulses travel along it toward the brain.
- Time label top-left at x 20, y 40, only while under the skin: one to three
  arrows lighting in turn, then SLOW, MINUTES or DAYS in white, with three
  progress bars under it, orange for the first two stages and green for the
  last.

## Explainer Pro buffer

- Long-form chapters use a 360x640 hard-pixel buffer enlarged exactly 3x to
  1080x1920. The finer grid carries gear teeth, screws, wires and rivets
  while keeping hard pixel edges.
- Depth comes from offset back faces, elliptical end faces, contact shadows,
  rim light, brushed flecks and Bayer-dithered ramps in
  `scripts/volumetric.ts`, never from blur or smooth gradients.
