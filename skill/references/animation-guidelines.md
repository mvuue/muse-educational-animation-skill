# Animation Guidelines

## Story shape

1. A visually compelling opening that immediately shows what is happening.
2. A clear scientific question.
3. A close-up or dive into the subject.
4. A detailed scientific visualization.
5. The mechanism made visible, not just labelled.
6. A transformation or resolution.
7. A satisfying final visual moment.

No logos or introductions. The viewer understands the visual problem before
the microscopic explanation begins. Prefer visual storytelling over long
text labels.

## Motion rules

- Every frame is calculated from its frame number. Deterministic always.
- Smooth easing with zero speed at both ends for healing and arrivals,
  ease-out for arrivals, acceleration for dives. No linear moves on main
  objects unless science or the shot demands it.
- Support camera zoom, camera translation, pixelated dissolves, particle
  movement, procedural environmental animation, layer transformations,
  animated structures, time-lapse transitions, material changes and
  sequential labels.
- Something small always moves: dust, flowing blood cells, electrical
  signals, molecular particles, environmental lights, a 1 px bob.
- Keep motion controlled and readable. Avoid excess.

## Timeline and looping

Default reference format: 7.6 seconds, 228 frames at 30 fps, seamless loop.
Frame 0 and frame 227 are pixel-identical, and the animation is designed
around that from the start:

- Accelerating camera dive in, decelerating zoom back out.
- Reverse dissolves that mirror the entry transition.
- Objects return to their exact starting positions before the last frames.
- Periodic ambient motion uses whole cycles over the loop so it also
  returns to its start.

Reference timeline (paper cut):

- 0 to 22: paper already moving on frame 0, slides in, touches the pad.
- 22 to 36: tiny dying shake, red line, drop grows, paper pulls back.
- 36 to 56: accelerating zoom into the cut, blocky centre-out dissolve
  from frame 45 to 54 reveals the cross-section.
- 54 to 90, SLOW: paper edge wedged in the shallow upper-skin wound, then
  pulls out. Nerve endings fire and pain pulses travel along the sensory
  nerve toward the brain. Callouts PAPER EDGE and NERVE ENDINGS.
- 90 to 122, MINUTES: platelets, fibrin threads, trapped red cells, scab.
  Callout FIBRIN NET.
- 122 to 168, DAYS: immune cells clear debris, fibroblasts lay collagen,
  skin cells migrate from both edges and close the surface, scab shrinks.
  Callouts IMMUNE CELLS and NEW SKIN.
- 168 to 180: whole skin, HEALED! pops with short yellow rays.
- 180 to 206: reverse dissolve and decelerating zoom out, scar fades.
- 196 to 224: paper slides back to its starting position.
- Frame 227 identical to frame 0, pixel for pixel.

Topics that need more explanation may run longer with user approval, keeping
the same visual identity and approval gates.

## Explainer Pro chapters

- About 28 seconds in four-second chapters; each chapter asks one question,
  names two or three parts, shows the mechanism moving, lands a number and
  ends with a one-line conclusion.
- Camera travels along the subject axis, parts explode along the assembly
  axis and reassemble in reverse order. Avoid hard cuts between chapters.
- Persistent HUD shows time/speed state and a measured value. See
  `references/explainer-pro.md` for the full grammar.
