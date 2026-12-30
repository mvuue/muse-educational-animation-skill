# Example: Why does a paper cut hurt so much?

The reference project for the `pixel_science_video` skill, following the
official Pixel Science guide:
https://gavana.ai/guides/toni-pixel-science.md

- `science.md`: explanation, stages, simplifications and sources.
- `storyboard.md`: frame ranges, camera, mechanism, labels, animation.
- `out/frame-*.png`: keyframe stills at 1080x1920 (270x480 buffer at 4x),
  drawn entirely in code by `../../scripts/frame-renderer.ts`.
- `out/contact-sheet.png`: the same keyframes labelled, for approval.

Regenerate the stills from the skill root:

```bash
node scripts/render-stills.ts examples/paper-cut/out
node scripts/loop-validator.ts
```

Status: style and storyboard approved, scientific corrections applied,
full video rendered and verified at
`~/workspace/pixel-science/paper-cut/out/pixel_clip.mp4`
(1080x1920, 30 fps, 228 frames, 7.6 s, H.264 plus synced AAC SFX).
A silent master is kept beside it as `pixel_clip_silent.mp4`.
Never overwrite this example when creating a new topic. Scaffold a new
project with `scripts/create-project.ts` and write the new scene in its own
file and composition.
