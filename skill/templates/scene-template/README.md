# Scene Template

Copy `scene.ts` into a scaffolded project as `src/scenes/<topic>.ts`.

- Keep the renderer a pure function of the frame number.
- Draw with the rasterizer only: `set`, `rect`, `line`, `ellipse`,
  `polygon`, `shadedBall`, `shadedCapsule`.
- Fixed colour ramps, 4x4 Bayer dithering, top-left light, 1 px `#24142e`
  outlines, 5x7 bitmap labels.
- Something small always moves, on whole loop cycles.
- Frame 227 identical to frame 0 for looping clips.
- Render keyframe stills and get approval before animating the full
  timeline or rendering video.
