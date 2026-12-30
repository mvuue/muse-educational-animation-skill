# Pixel Science Video

## Start with the topic and the science

- Ask the user for a topic when none is given, and do not render anything before the topic is clear.

- Read the official style guide at https://gavana.ai/guides/toni-pixel-science.md before a new project, and stop and report the problem when it cannot be accessed instead of inventing its contents.

- Research the actual scientific process in [references/scientific-research.md](references/scientific-research.md) order, favouring peer-reviewed work, universities, scientific and medical institutions and reputable educational references.

- Break the process into 4 to 6 sequential stages and present the explanation, the stages, the sources and the proposed visual interpretation, then wait for the user to approve.

- Distinguish established facts from simplified visual explanations, and never invent a scientific mechanism to make a scene work.

- Show the passage of time explicitly with labels such as SLOW, SECONDS, MINUTES, HOURS or DAYS whenever a process takes longer than the clip.

## Storyboard before drawing

- Build the storyboard from [templates/storyboard-template/storyboard.md](templates/storyboard-template/storyboard.md) with scene number, frame range, duration, visual description, camera movement, scientific mechanism, on-screen label and animation requirements for every scene.

- Design the opening to communicate the problem immediately, with no logo or introduction, then a close-up or dive, the mechanism, a transformation and a satisfying final moment.

- Wait for storyboard approval before writing scene code.

- Keep the short-loop default at 1080 by 1920, 30 fps and 228 frames. For a mechanism with several questions, use Explainer Pro from [references/explainer-pro.md](references/explainer-pro.md): about 28 seconds in four-second chapters, and ask the user to approve the longer duration.

## Draw everything in code

- Draw every visual element programmatically, and never use AI image or video generation, stock images, downloaded illustrations, web sprites or static images in place of animation.

- Scaffold a new project with `node ~/workspace/custom-skills/pixel_science_video/scripts/create-project.ts <target-folder>`, which copies the Remotion template and the pixel scripts without overwriting an existing project or the reference example.

- Render short loops into a 270 by 480 Uint8ClampedArray at exactly 4x. Render Explainer Pro into a finer 360 by 640 buffer at exactly 3x. Display both with putImageData and image-rendering pixelated, following [references/pixel-art-style.md](references/pixel-art-style.md).

- Use the rasterizer in [scripts/rasterizer.ts](scripts/rasterizer.ts) for set, rect, line, ellipse, polygon, shadedBall and shadedCapsule, and never substitute canvas shapes, canvas gradients, blur or anti-aliasing.

- In Explainer Pro, build machines and cutaways from genuine 3D meshes in [scripts/mesh3d.ts](scripts/mesh3d.ts) (extruded gear teeth, ring gears, cylinders, helical springs, boxes, perspective orbit camera, per-pixel depth, quantized ramp shading), using [scripts/volumetric.ts](scripts/volumetric.ts) for 2D finish details such as sparks and dithered glow, keep a persistent HUD and chapter banners from [scripts/hud.ts](scripts/hud.ts), and plan chapters on the 120 BPM beat grid in [scripts/explainer-pro.ts](scripts/explainer-pro.ts).

- Derive mechanical motion from [scripts/mechanics.ts](scripts/mechanics.ts) and prove it with `node scripts/validate-mechanics.ts`: tooth counts, pitch-circle tangency, Willis ratios, rotation directions and RPM chains are calculated, never chosen for looks. Never mirror a rendered image to fake correct geometry.

- Shade every material from a fixed ramp of 3 to 6 colours with the 4x4 Bayer dither in [scripts/dithering.ts](scripts/dithering.ts), keep the light coming from the top-left, and give objects a 1 px outline in #24142e.

- Draw labels with the 5x7 bitmap font in [scripts/bitmap-font.ts](scripts/bitmap-font.ts) at 2x, or 3x for an important final label, with a dark 1 px edge and clear space from every screen edge, adding missing glyphs to the font instead of switching to a system font.

- Choose the palette for the subject from [references/color-palettes.md](references/color-palettes.md), keep strong colour separation, and avoid generic flat pixel graphics and excessive green.

- Make every frame a pure function of its frame number, with no Math.random, no Date and no uncontrolled state, using seeded hashes for procedural variation.

## Stills before animation

- Write or adapt the rasterizer first and test it on one still before building scenes.

- Draw the opening scene, render frame 0, and inspect proportions, geometry, outlines, ramps, dithering, composition and text readability at full size before continuing.

- Build the remaining scientific scenes without placeholders, render every keyframe, and inspect each one at full size.

- Generate still previews and a contact sheet with `node ~/workspace/custom-skills/pixel_science_video/scripts/render-stills.ts <out-folder>`, covering the opening, the main stages, the important transitions and the final scene.

- Present the contact sheet and wait for explicit approval, fixing the stills first when the user asks for changes.

- Never render the complete video before the user approves the still previews. A short quality-test chapter may be rendered when the user explicitly asks for that test; it does not approve a full video.

## Animate, check and render

- Implement the timeline from [references/animation-guidelines.md](references/animation-guidelines.md) only after still approval, with eased main movement, camera zoom and translation, pixelated dissolves, particles and one small thing always moving.

- Design looping clips so frame 227 is pixel-identical to frame 0, and prove it with `node ~/workspace/custom-skills/pixel_science_video/scripts/loop-validator.ts`.

- Render a contact sheet every 0.25 seconds with `node ~/workspace/custom-skills/pixel_science_video/scripts/contact-sheet.ts <out.png> <frames>` and inspect it using [references/quality-control.md](references/quality-control.md).

- Render the final clip to out/pixel_clip.mp4 with PNG frames, H.264 and CRF 12 only after animation approval.

- Verify the file with `node ~/workspace/custom-skills/pixel_science_video/scripts/video-validator.ts out/pixel_clip.mp4`, and never report a successful render unless the file exists and passes.

- Keep each new topic in its own file and composition, and never overwrite the original paper-cut example when creating a new video.

## Sound

- Short loops keep the original workflow: deliver the approved clip silent first, then add sound after visual approval.

- Explainer Pro plans music and SFX from the storyboard stage, because banners, labels, camera arrivals and impacts land on the beat grid. Use original or licensed music only, keep music and SFX stems separate, and target about -14 LUFS with true peak at or below -1.5 dBTP, following [references/sound-design.md](references/sound-design.md) and [references/explainer-pro.md](references/explainer-pro.md).

- Ask the user whether narration is required instead of adding it automatically.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Pixel Science style guide](https://gavana.ai/guides/toni-pixel-science.md) for the official visual identity, timeline and working method. Read it in full before a new project and treat it as the source of truth for the style.

- [Pixel Science example](https://gavana.ai/c/toni-pixel-science) for the reference clip the style is based on.

- [Wyzowl SFX Kit](https://github.com/wyzowl/sfx-kit) for free sound effects in the optional sound stage.

## Alternatives for better results

- Reuse the paper-cut example in [examples/paper-cut](examples/paper-cut) as the reference implementation, and copy its structure into a new scene file rather than editing it in place.

- Render extra keyframes around a transition when a contact sheet shows a jump, because a single still at the seam locates the problem faster than a full render.

- Lengthen the clip with user approval when a mechanism needs more stages, instead of compressing the science until it becomes inaccurate.
