# Example: Scientific Cross-Section

How to reuse the cross-section half of the paper-cut reference for other
topics that dive inside a subject: skin, gut wall, leaf, tooth, artery,
soil, ice core and similar layered systems.

## Structure

- A dark space band at the top for time labels and one callout at a time.
- Layered bands below, each with its own material ramp and cell pattern:
  jittered-grid rounded cells with nuclei for cellular layers, wavy lines
  for fibrous layers, big golden cells for fat-like storage tissue,
  horizontal bands for muscle-like tissue.
- A V or channel opening in the centre for the event. Layers move sideways
  as it opens and closes instead of being covered by it.
- Supply structures on the sides: vessels with flowing cells, a branching
  nerve or signal path that lights up during the event.
- Contents that explain the mechanism inside the opening: particles
  streaming in, threads or networks forming, a repair or transport cell
  travelling through, material changing colour or state.

## Rules carried over

- Fixed ramps of 3 to 6 colours, 4x4 Bayer dithering, top-left light,
  1 px `#24142e` outlines.
- Labels in the 5x7 bitmap font at 2x, time labels stating the real
  timescale, one callout at a time with a thin line to the structure.
- Deterministic frames, seeded variation, something small always moving.
- State every visual simplification in the project's `science.md`, for
  example exaggerated depth or enlarged cells.

The working implementation is `drawCrossSection` and its helpers in
`../../scripts/frame-renderer.ts`. Copy the pattern into a new scene file
for a new topic instead of editing the reference.
