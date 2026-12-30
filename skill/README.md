# Pixel Science Video

A reusable Muse skill for educational scientific videos in the Pixel Science
style: detailed pixel art, drawn entirely in code, animated deterministically
with Remotion.

Reference: https://gavana.ai/c/toni-pixel-science
Official style guide: https://gavana.ai/guides/toni-pixel-science.md

## Core rules

- Everything is drawn programmatically. No AI image or video generation, no
  stock images, no downloaded illustrations, no web sprites, and no static
  images standing in for animation.
- Scientific accuracy comes before decoration. Research first, storyboard
  second, stills third, animation last.
- Never render the complete video before the user approves the still
  previews.

## Technical spec

| Item | Value |
| --- | --- |
| Output | 1080 x 1920 (9:16), MP4 H.264, CRF 12 |
| Frame rate | 30 fps |
| Duration | Short loop 7.6 s / 228 frames; Explainer Pro about 28 s in 4 s chapters |
| Internal buffer | Short loop 270 x 480; Explainer Pro 360 x 640 `Uint8ClampedArray` |
| Enlargement | exactly 4x short loop, exactly 3x Explainer Pro, `image-rendering: pixelated` |
| Display | HTML Canvas `putImageData` only |
| Determinism | pure function of frame number, seeded hashes, no `Math.random`, no `Date` |
| Loop seam | frame 227 pixel-identical to frame 0 |

## Layout

- `SKILL.md` and `skill.yaml`: the registered Muse skill.
- `references/`: style, research, animation, palettes, quality control, sound.
- `scripts/`: the working engine.
  - `rasterizer.ts`: hard-pixel `set`, `rect`, `line`, `ellipse`, `polygon`,
    `shadedBall`, `shadedCapsule`.
  - `dithering.ts`: 4x4 Bayer dithering, colour ramps, seeded hash, easing.
  - `bitmap-font.ts`: custom 5x7 bitmap font with dark 1 px edge.
  - `frame-renderer.ts`: deterministic paper-cut reference scene and timeline.
  - `png.ts`: dependency-free PNG writer for stills and contact sheets.
  - `render-stills.ts`: keyframe stills at 4x plus a contact sheet.
  - `contact-sheet.ts`: labelled contact sheet for any frame list.
  - `loop-validator.ts`: proves frame 0 equals frame 227 and rendering repeats.
  - `video-validator.ts`: verifies a rendered MP4 with ffprobe.
  - `volumetric.ts`: cylinders, gears, planetary sets, springs, coils, screws, sparks and glow.
  - `hud.ts`: persistent HUD, chapter banners, callouts and force meters.
  - `explainer-pro.ts`: Pro format constants and the 120 BPM beat grid.
  - `mesh3d.ts`: genuine 3D meshes, perspective orbit camera, depth buffer, pixel-ramp shading.
  - `mechanics.ts` + `validate-mechanics.ts`: planetary kinematics and automated checks.
  - `pro-audio.py`: deterministic original music + SFX synth with stems and event map.
  - `create-project.ts`: scaffolds a new Remotion project without overwriting.
- `templates/`: Remotion project, scene template, storyboard template.
- `examples/paper-cut/`: science notes, storyboard and approved-stage stills
  for "Why does a paper cut hurt so much?".
- `examples/scientific-cross-section/`: notes on reusing the cross-section.
- `examples/explainer-pro-test/`: four-second WHY GEARS? benchmark chapter with volumetric objects, HUD, camera and beat grid.

## Quick start

Render the reference stills (no dependencies beyond Node.js):

```bash
cd ~/workspace/custom-skills/pixel_science_video
node scripts/render-stills.ts examples/paper-cut/out
node scripts/loop-validator.ts
```

Scaffold a new video project, then install its dependencies there:

```bash
node scripts/create-project.ts ~/workspace/pixel-science/my-topic
cd ~/workspace/pixel-science/my-topic
npm install
npm run studio
```

The scaffold copies `templates/remotion-project/` and the pixel scripts into
`src/pixel/`, so the project is self-contained. It refuses to write into a
non-empty folder, so the reference example can never be overwritten by
accident.

## Workflow

1. Topic. Ask when missing.
2. Science. Explanation, 4 to 6 stages, reliable sources. Wait for approval.
3. Storyboard. Frame ranges, camera, mechanism, labels. Wait for approval.
4. First still. Rasterizer test, then frame 0 inspected at full size.
5. Scientific scenes. Keyframes rendered and inspected, no placeholders.
6. Still previews. Contact sheet presented. Wait for explicit approval.
7. Animation. Full timeline, eased movement, always something small moving.
8. Quality control. Contact sheet every 0.25 s, loop seam compared in code.
9. Final render. `out/pixel_clip.mp4`, verified before it is reported.
10. Sound. Short loops add sound after visual approval; Explainer Pro plans original music and SFX on the beat grid from the storyboard. Ask about narration.

## Requirements

- Node.js (the still and validation scripts run on Node alone, using its
  built-in TypeScript type stripping).
- Remotion, React and TypeScript inside each scaffolded project, installed
  with `npm install` in that project.
- `ffprobe` for `video-validator.ts`.
