# Storyboard: Why does a paper cut hurt so much?

Format: 1080x1920, 30 fps, 228 frames (7.6 s seamless loop).
Internal buffer 270x480 at exactly 4x. Frame 227 identical to frame 0.
Science and sources: see `science.md`.

| Scene | Frames | Duration | Visual description | Camera | Scientific mechanism | On-screen label | Animation requirements |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 0-22 | 0.73 s | Fingertip world: hand palm-side, index up, paper sheet slides in from the left towards the finger pad. Window, shelf, dust. | Static | Sensitive fingertip meets a thin paper edge | None | Paper ease-in, 1 px hand bob, drifting dust, blinking window lights |
| 2 | 23-36 | 0.47 s | Paper touches the pad, tiny shake, one red line and one blood drop appear, paper pulls back. | Static | Shallow cut exposes nerve endings, little bleeding | None | Dying 3 px shake, drop grows ease-out |
| 3 | 37-56 | 0.67 s | Accelerating dive into the cut, blocky dithered dissolve reveals the skin cross-section. | Zoom 1x to 7x, centre-out dissolve 45-54 | Entering the tissue layers | None | Ease-in zoom, nearest-pixel sampling only |
| 4 | 57-90 | 1.13 s | Paper edge wedged in the shallow wound, upper skin only, sinks slightly, then pulls out. Thin yellow nerve endings beside the cut light up, distinct from the thick red vessels. | Static cross-section | Exposed nociceptors fire, pain pulses travel along the sensory nerve toward the brain | SLOW, PAPER EDGE, NERVE ENDINGS, TO BRAIN | Signal pulses converge and travel down the nerve, callouts type in |
| 5 | 91-122 | 1.07 s | Platelets stream in from both vessels, fibrin threads criss-cross, red cells pile up, brown scab forms. | Static cross-section | Hemostasis: platelet plug and fibrin scaffold in minutes | MINUTES, FIBRIN NET | Particle streams, threads appear in sequence, wound narrows |
| 6 | 123-168 | 1.53 s | Purple immune cells arrive from the vessels and clear debris, fibroblasts lay collagen below, then skin cells migrate from both edges and meet, closing the surface. Scab shrinks away. | Static cross-section | Inflammation, then proliferation and re-epithelialisation over days | DAYS, IMMUNE CELLS, NEW SKIN | Immune arrival and exit, migrating keratinocyte fronts, continuous closed surface |
| 7 | 169-180 | 0.40 s | Skin surface visibly closed with one continuous surface line, HEALED! pops in green with short yellow rays. | Static cross-section | Surface barrier restored | HEALED! at 3x | Ease-out-back pop, ray burst |
| 8 | 181-206 | 0.87 s | Reverse dissolve and decelerating zoom back out to the fingertip, faint pink scar fades. | Zoom 7x to 1x, reverse dissolve 181-190 | Healed fingertip, sensitivity settling | None | Ease-out zoom, scar colour fade |
| 9 | 207-227 | 0.70 s | Paper slides back to its exact starting position. Frame 227 duplicates frame 0. | Static | Loop seam | None | Ease-in-out return, ambient cycles complete |

Keyframe stills: frames 0, 30, 80, 108, 136, 160 and 175 in
`out/`, with `out/contact-sheet.png`.

Status: approved and rendered. Scientific corrections applied: shallow
upper-skin cut, vessels distinct from nerve endings, pain signal toward
the brain, clot, immune response and skin cell migration, visibly closed
surface. Final MP4 verified: 1080x1920, 30 fps, 228 frames, 7.6 s,
H.264 video and AAC audio, both streams starting at 0 and lasting 7.6 s.
