# Technical Report — Current Implementation and Known Limitations

## Scope of this snapshot

This repository is a review snapshot of the complete reusable skill source:
agent instructions, references, scripts, templates, examples, the benchmark
Remotion project source, audit/report documents, and the audio event map.

Rendered binaries are intentionally excluded (see below). Everything needed
to regenerate them is included.

## Implementation summary

### Rendering pipeline

- Deterministic frame functions render into a hard-pixel buffer.
- Short loops: 270x480 at 4x. Explainer Pro: 360x640 at 3x.
- Remotion displays the buffer with `putImageData` and
  `image-rendering: pixelated`; the canvas never draws shapes itself.
- Final encode: PNG frames, H.264, CRF 12, 1080x1920, 30 fps.
- A dependency-free PNG writer supports stills/contact sheets without
  Remotion.

### 3D and mechanics

- `mesh3d.ts` implements genuine meshes: extruded trapezoid gear teeth,
  internal ring teeth, cylinders/cones, helical spring tubes, boxes, and
  spheres, with a perspective orbit camera and per-pixel depth buffer.
- Shading is flat, quantized into fixed ramps with Bayer dithering, plus
  feature-edge outlines. This is a deliberate pixel-art finish, not
  photorealistic rendering.
- `mechanics.ts` derives fixed-ring planetary kinematics and
  `validate-mechanics.ts` checks tooth counts, pitch tangency, root
  clearance, assembly condition, planet clearance, Willis ratio, two-stage
  ratio, RPM chain, and rotation directions. Current result: 11/11 pass.
- Benchmark gearbox: two stages of sun 12 / planet 12 / ring 36 teeth,
  module 3, ratio 4:1 each, 16:1 total, 12000 -> 3000 -> 750 RPM.

### HUD and storytelling

- Compact separated HUD: time-state, motor RPM, output RPM, level bars,
  chapter progress, banners, callouts with projected leader targets, and a
  discrete torque-ratio meter (x4, then x16; ideal ratio before losses).
- Benchmark story: FAST BUT WEAK -> PLANETS SHARE LOAD ->
  TWO STAGES: 4x + 4x -> 750 RPM. 16x TORQUE.

### Audio

- `pro-audio.py`: deterministic original music/SFX synth, Python standard
  library only, 48 kHz stereo stems plus an event map.
- 120 BPM beat grid shared with the visual chapter system.
- v2 mix measurement: -13.99 LUFS, -6.25 dBTP, LRA 0.40.
- Event energy checks confirmed audible onsets at the mapped frames.

### Verification already performed

- Mechanical validation: 11/11 checks pass.
- v2 loop seam: frame 0 vs frame 119 = 0 differing pixels.
- TypeScript check of the v2 scene, mesh, and mechanics modules passes.
- v1 benchmark MP4 verified: 1080x1920, 120 frames, 30 fps, 4.000 s,
  -14.15 LUFS. The v2 benchmark video has not been rendered yet; still
  previews await approval.

## Known limitations

- Gear teeth are educational trapezoids, not CAD involute profiles.
- No true ambient occlusion, ray-traced shadows, or physical materials;
  depth cues come from flat shading, outlines, floor streaks, and glow.
- The mesh renderer is CPU software rasterization. It is deterministic and
  dependency-free, but slower than GPU rendering for large scenes.
- Benchmark RPM/torque numbers are illustrative. Real products need sourced
  values before publication.
- Audio is fully synthesized. Subjects needing realistic foley should layer
  licensed recordings onto the same event map.
- Some vertical empty space remains in the v2 composition compared with the
  reference, and the work plate is simpler than the reference environment.
- Approval gates are procedural (documented in `skill/SKILL.md`), not
  enforced by code.

## Excluded files and reasons

| Excluded | Reason |
|---|---|
| `node_modules/` (including a symlink in the benchmark project) | Dependencies are reinstallable from `package.json`; large and platform-specific. |
| `benchmark/out/*.mp4`, `benchmark/out/*.png`, `benchmark/audio/*.wav` | Regenerable v1 renders; large binaries. |
| `benchmark/v2/out/*.png`, `benchmark/v2/audio/*.wav` | Regenerable v2 previews/stems; binary outputs. |
| `skill/examples/paper-cut/out/*.png` | Regenerable preview stills/contact sheet. |
| Caches, logs, temporary files | Not source; covered by `.gitignore`. |
| Reference videos/images supplied by the user | Not part of the skill; not redistributed. |
| Muse snapshot sync metadata | Excluded by policy; can reveal local paths and other targets. |

No API keys, passwords, tokens, private credentials, or personal information
were found by the pre-upload secret-pattern scan, and none are included.

## Regenerating excluded outputs

```bash
node skill/scripts/validate-mechanics.ts
node skill/examples/explainer-pro-test/render-v2.ts /tmp/pro-v2-stills
python3 skill/scripts/pro-audio.py --out /tmp/pro-audio --seconds 4 --bpm 120
node skill/scripts/render-stills.ts /tmp/paper-cut-stills
cd benchmark/project && npm install && npm run render
```
