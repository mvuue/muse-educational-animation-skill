# Muse Educational Animation Skill

A reusable, deterministic, code-drawn pixel-art educational video skill.
Everything is drawn programmatically: no AI image/video generation, no stock
images, no downloaded illustrations, and no web sprites.

The repository contains the complete skill source, templates, references,
examples, the latest benchmark project source, audit/report documents, and
the audio event map. Rendered binaries (MP4/WAV/PNG previews) are excluded
because they are regenerable outputs; see `TECHNICAL_REPORT.md` for the
exclusion list and regeneration commands.

## Architecture

```text
.
├── README.md
├── TECHNICAL_REPORT.md
├── .gitignore
├── skill/                         # the reusable Muse skill
│   ├── SKILL.md                   # agent instructions and approval gates
│   ├── skill.yaml                 # skill registration metadata
│   ├── README.md                  # original skill README
│   ├── references/                # style, science, animation, sound, QC
│   ├── scripts/
│   │   ├── rasterizer.ts          # hard-pixel 2D rasterizer
│   │   ├── dithering.ts           # Bayer dithering, ramps, easing, hashes
│   │   ├── bitmap-font.ts         # custom 5x7 bitmap font
│   │   ├── frame-renderer.ts      # paper-cut reference scene
│   │   ├── volumetric.ts          # 2.5D finish primitives, sparks, glow
│   │   ├── mesh3d.ts              # genuine 3D meshes + orbit camera
│   │   ├── mechanics.ts           # planetary kinematics (Willis)
│   │   ├── validate-mechanics.ts  # automated mechanical checks
│   │   ├── hud.ts                 # HUD, banners, callouts, meters
│   │   ├── explainer-pro.ts       # 120 BPM chapter/beat system
│   │   ├── pro-audio.py           # original music + SFX synth, stems
│   │   ├── png.ts                 # dependency-free PNG writer
│   │   ├── render-stills.ts       # keyframe stills + contact sheet
│   │   ├── contact-sheet.ts       # labelled contact sheets
│   │   ├── loop-validator.ts      # loop + determinism proof
│   │   ├── video-validator.ts     # ffprobe verification
│   │   └── create-project.ts      # scaffold a new Remotion project
│   ├── templates/                 # Remotion project, scene, storyboard
│   └── examples/
│       ├── paper-cut/             # science, storyboard, example docs
│       ├── scientific-cross-section/
│       └── explainer-pro-test/     # WHY GEARS? v1 + v2 scenes/renderers
└── benchmark/
    ├── project/                   # Remotion benchmark project source
    ├── technical-report-darija.md  # v1 benchmark report
    └── v2/
        ├── audit-darija.md        # pre-improvement audit
        ├── report-darija.md       # v2 corrections and measurements
        └── audio/events.json      # visual/audio event map
```

## Modes

### Short loop

- 1080x1920, 30 fps, 228 frames, 7.6 seconds.
- Internal 270x480 hard-pixel buffer enlarged exactly 4x.
- Frame 227 is pixel-identical to frame 0.

### Explainer Pro

- 1080x1920, 30 fps, four-second chapters, about 28 seconds by default.
- Internal 360x640 buffer enlarged exactly 3x.
- Genuine 3D meshes, orbiting perspective camera, persistent HUD,
  chapter banners, callouts, and a 120 BPM beat grid.
- Original music and event-mapped SFX planned from the storyboard stage.

## Requirements

- Node.js 24 or newer (the skill scripts use native TypeScript execution).
- Python 3.12 or newer for `pro-audio.py` (standard library only).
- ffmpeg/ffprobe for encoding, loudness measurement, and validation.
- For Remotion renders: the dependencies in
  `skill/templates/remotion-project/package.json`
  (Remotion 4.0.552, React 19, TypeScript 5.9).

No API keys or credentials are required by this project.

## Installation

```bash
git clone https://github.com/mvuue/muse-educational-animation-skill.git
cd muse-educational-animation-skill
```

The skill scripts themselves need no third-party packages. Install Remotion
dependencies only inside a scaffolded project:

```bash
node skill/scripts/create-project.ts ./my-video
cd my-video
npm install
npm run studio
```

## How to run the skill

1. Read `skill/SKILL.md` and the relevant files in `skill/references/`.
2. Research the science/engineering and present stages and sources.
3. Wait for approval, then present a storyboard and wait again.
4. Build scenes in code, render keyframe stills, and inspect them.
5. Only render the full video after still approval.
6. Verify the output before reporting success.

Useful checks from the repository root:

```bash
node skill/scripts/validate-mechanics.ts
node skill/scripts/loop-validator.ts
node skill/examples/explainer-pro-test/render-v2.ts /tmp/pro-v2-stills
python3 skill/scripts/pro-audio.py --out /tmp/pro-audio --seconds 4 --bpm 120
```

## Generating and rendering videos

Paper-cut stills:

```bash
node skill/scripts/render-stills.ts /tmp/paper-cut-stills
```

Explainer Pro v2 benchmark stills (previews only; render the benchmark video
only after approving them):

```bash
node skill/examples/explainer-pro-test/render-v2.ts /tmp/pro-v2-stills
```

Remotion project render, after approval and `npm install`:

```bash
cd benchmark/project
npm run render
node ../../skill/scripts/video-validator.ts out/pixel_clip.mp4
```

Final renders use PNG frames, H.264, and CRF 12. The canvas is only a
display surface: frames are drawn into a pixel buffer in code and shown
with `putImageData` and `image-rendering: pixelated`.

## Animation system

- Every frame is a pure function of its frame number. No `Math.random()`,
  no `Date`, no uncontrolled state; procedural variation uses seeded hashes.
- `mesh3d.ts` builds real geometry: extruded gear teeth, internal ring
  teeth, cylinders, helical spring tubes, boxes, and spheres. A perspective
  camera orbits the assembly and triangles are depth-tested per pixel.
- Shading is quantized into fixed 3-6 colour ramps with 4x4 Bayer
  dithering and dark outlines, preserving the pixel-art identity.
- `mechanics.ts` derives planetary motion: `Zr = Zs + 2Zp`, tangent pitch
  circles, fixed-ring Willis ratio `1 + Zr/Zs`, and planet spin from the
  external mesh relation. The benchmark uses two 12/12/36 stages:
  4:1 x 4:1 = 16:1, with a 12000 -> 3000 -> 750 RPM chain.
- Exploded views separate along the machine axis and reassemble in reverse.
  Rendered frames are never mirrored to fake correct geometry.

## Audio system

`skill/scripts/pro-audio.py` is a deterministic, dependency-free synth:

- Original electronic/chiptune music at 120 BPM by default.
- Separate `music.wav`, `sfx.wav`, and `mix.wav` stems at 48 kHz stereo.
- Event-mapped SFX: motor glide, camera whooshes, label pops, gear clicks,
  ratchet, sparks, reassembly, and finale impact.
- An `events.json` map is written beside the stems.
- Gain staging, gentle soft clipping, a peak ceiling, an ending chord, and
  a short fade prevent abrupt cuts. The v2 benchmark mix measured
  -13.99 LUFS with -6.25 dBTP true peak.
- Narration is never added automatically; ask the user first.

## Security and repository hygiene

- No API keys, passwords, tokens, private credentials, or personal data are
  included. A secret-pattern scan was run before upload.
- `.gitignore` excludes `node_modules`, renders, caches, environment files,
  and temporary outputs.
- The original working project was copied for export, not modified or moved.
