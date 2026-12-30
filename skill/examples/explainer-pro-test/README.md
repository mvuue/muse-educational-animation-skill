# Explainer Pro Benchmark Test

Four-second chapter test: **WHY GEARS?**

- `scene.ts`: deterministic 360x640 code-drawn mechanism, 120 frames,
  continuous camera, volumetric gears/spring/chuck/battery, HUD, callouts,
  beat ticks and a pixel-identical loop seam.
- `render.ts`: renders keyframe stills, a half-second contact sheet, or the
  full PNG frame sequence, and reports loop/determinism differences.

```bash
node examples/explainer-pro-test/render.ts stills /tmp/pro-stills
python3 scripts/pro-audio.py --out /tmp/pro-audio --seconds 4 --bpm 120
```

The rendered benchmark project and technical report live in
`~/workspace/pixel-science/explainer-pro-benchmark/`. This test does not
approve a full video; the user approves the benchmark first.
