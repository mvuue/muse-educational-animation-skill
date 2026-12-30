# Final verification before long-form production

## 1. Actual tests on commit 096537bde6840a29336a2b4b6015887d800baf87
Full terminal output attached in chat (test-output.txt):
validate-multi-scene.ts 47/47 PASS, validate-mechanics.ts 11/11 PASS.

## 2. Source proof for 80855.mp4
Render manifest attached (render-manifest.json) with commit SHA and
render settings. SHA256 video:
3a9f838f77f28cd4f27fe84adf7fcdd190732464d17b02f5df14fc50ae09df36
SHA256 manifest:
a13535236065209b6e7abda4965903c277663c28b213e985322365f31f2535e3

## 3. 60-second test
1800 frames, 1080x1920, 30 fps, 60.000 s, three 20 s chapters with
distinct camera azimuth/distance (9 scene beats), corrected
planetOrientation mechanics, continuous shaft angle across chapters,
Algerian Arabic narration (12 lines, 59.37 s) with timed burned
subtitles in the subtitle-safe region, original 120 BPM music + SFX.
SHA256: 52de5b9e239ab53e78c088e081162faccd753667b82f96d9960e0166fd5a9ead

## 4. QC
- blackdetect/freezedetect: no black or frozen segments.
- Audio: -17.51 LUFS, true peak -3.24 dBTP, LRA 2.50 LU.
- Subtitles timed per narration line, RTL shaping verified earlier
  at full resolution; same ASS style/safe region.
- Known limitations: trapezoid teeth (not involute), illustrative
  RPM, narration voice may be imperfect, chapters reuse the validated
  machine with new camera compositions rather than new mechanisms.
- PR #4-#8 untouched/unmerged. No long-form production started.
