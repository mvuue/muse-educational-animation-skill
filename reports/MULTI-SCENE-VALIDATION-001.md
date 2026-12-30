# MULTI-SCENE-VALIDATION-001 — Report

## Production

- Real 20.000 s MP4, 1080x1920, 30 fps, 600 frames, H.264 + AAC 48 kHz.
- Three genuinely different scenes, continuous camera travel between them:
  1. 0-6 s hook "TOO FAST?" — REAL speed then 16x bit close-up, sparks.
  2. 6-14 s "PLANET GEARS" — 128x macro, exploded planetary stages,
     SUN GEAR / PLANETS / FIXED RING callouts.
  3. 14-20 s "16X TORQUE" — wide two-stage system, OUTPUT callout,
     ideal torque meter, REAL-speed finale.
- Same validated mechanics (12/12/36, 4x4=16, 12000->750 RPM
  illustrative) and temporal shutter motion blur; speeds unchanged.
- Algerian Arabic narration (6 lines, 18.31 s, starts 0.70 s) with
  burned Arabic subtitles timed per line; original 120 BPM music and
  event SFX ducked under narration.
- Render: 600 frames in 6 parallel ranges, 22m18s wall time.

## QC on the rendered MP4

- ffprobe: h264 1080x1920, 600 frames, 20.000000 s; AAC stereo 48 kHz.
- blackdetect + freezedetect: no black or frozen segments.
- Contact sheet every 2 s extracted from the MP4; Arabic subtitle
  frame inspected full-size, correct RTL shaping, no cropping.
- Audio: integrated -16.26 LUFS (narration-forward mix), true peak
  -1.54 dBTP, LRA 5.50 LU, no clipping.

## Safety

- PR #4 and PR #5 unchanged and unmerged. Separate branch
  muse/MULTI-SCENE-VALIDATION-001. No full-length production started.
