# Pixel Science Remotion Project

Scaffolded by the `pixel_science_video` Muse skill. Everything is drawn in
code: no image files, no AI images, no sprites from the web.

## Setup

```bash
npm install
npm run studio
```

## Spec

- Composition `PixelClip`: 1080x1920, 30 fps, 228 frames, no audio.
- Internal buffer 270x480, displayed at exactly 4x with
  `image-rendering: pixelated` via `putImageData`.
- Deterministic: pure function of frame number, seeded hashes, no
  `Math.random`, no `Date`.
- Loop: frame 227 pixel-identical to frame 0.

## Workflow gates

1. Science explanation and sources approved.
2. Storyboard approved.
3. Still previews and contact sheet approved.
4. Only then the full render.

Render a still for approval:

```bash
npx remotion still src/index.ts PixelClip out/frame-000.png --frame=0
```

Render the final clip only after still and animation approval:

```bash
npm run render
# writes out/pixel_clip.mp4 (PNG frames, H.264, CRF 12)
```

Then verify it with the skill's video validator before reporting success.

## New topic

Write the new scene in a new file under `src/scenes/` and add a second
composition. Do not change the original paper-cut clip in
`src/pixel/frame-renderer.ts`.
