# SHORT-RENDER-VALIDATION-001 — Report

## Production

- Real MP4 rendered from the Explainer Pro v2 scene: two consecutive
  120-frame chapter loops = 240 frames, 8.000 s, 30 fps.
- 1080x1920 H.264 (CRF 12 master, CRF 18 web copy), AAC 48 kHz stereo.
- Frames rendered in 4 parallel ranges, 5m29s wall time, isolated in
  `workspace/pixel-science/short-render-validation/`.
- Genuine 3D mesh geometry, derived planetary kinematics, temporal
  shutter motion blur, orbiting camera, English HUD/labels, no
  narration (none specified), no cropped captions.

## QC on the rendered MP4

- ffprobe: h264 1080x1920, 30/1 fps, 240 frames, duration 8.000000 s;
  AAC 48000 Hz stereo.
- blackdetect + freezedetect: no black or frozen segments.
- Mechanics validator: 11/11 PASS. Explainer Pro validator: 27/27
  PASS (previous run on this code state).
- Contact sheet extracted from the MP4 at 1 fps confirms HUD,
  callouts, both stages, exploded/reassembled states and loop repeat.

## Audio QC

- Existing architecture: original 120 BPM music + event-mapped SFX
  stems, looped with the picture; events at 0/0.5/1/1.5/2/2.5/3/3.23/
  3.5 s in each loop.
- Integrated loudness -14.09 LUFS, true peak -7.02 dBTP (<= -1.5),
  LRA 0.50 LU. Peak sample -7.21 dB, no clipping.
- silencedetect (-45 dB, 0.25 s): no gaps. Ending is the musical loop
  point, no abrupt cut.

## Safety

- PR #4 and PR #5 untouched and unmerged. Benchmark assets not
  overwritten. Mechanical speeds and 120-frame chapter unchanged.
- Binary MP4/contact sheet shared in chat, not committed.
