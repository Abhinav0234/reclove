Clove Robotics builds execution models, robot foundation models that run a closed loop of seeing, acting and seeing again until a task is finished, and the robots that run them, for the home and for space. CLoVE stands for Closed Loop Vision Execution. Total Kinematics is Clove's hardware wing: it designs and builds the robots. Wiresharks is Clove's security wing: it builds Raptor, an autonomous cybersecurity agent, and Talon-1, the model behind it. banû, also a Clove company, builds sensor arrays and edge computing for hazardous work. See naming.md for the architecture.

**Tagline:** Vision. Action. Execution. **Descriptor:** Clove builds execution models and the robots that run them, for the home and for space. **Short form (bios, footers):** Closed-loop execution models for any robot.

The brand is a warm instrument: a well-made scientific instrument that lives in a house. It must read as credible to a space agency and as calm on a kitchen counter. Build everything from the tokens, the logo files and the rules below. Voice and naming live in their own sections.

## Principles

1. **Finish.** A task counts when it is complete. What Clove claims, measures and shows is about completion.
2. **Close the loop.** Look, act, look again. In the model, in engineering, and in how the company corrects itself in public.
3. **Physics first.** The same laws hold in a kitchen and in orbit.
4. **Any body.** The model is not tied to one robot.
5. **Show the run.** Uncut video at 1x speed, stated conditions, real numbers, failures included.

## Logo

The mark is **the Setpoint**: a heavy open ring closed by a small square. The ring is the loop (see, act, see again) and reads as a C for Clove; the square is the setpoint, the goal state the loop closes on. It is the same square that marks the live step in every loop diagram.

Files (group Logos), each fixed-colour because `<img>` cannot inherit colour:

- **Lockup** (`clove-lockup-*.svg`): mark plus wordmark. The default logo. Its "o" is a plain ring so the Setpoint appears once.
- **Wordmark** (`clove-wordmark-*.svg`): "Clove" with the Setpoint as its "o". Use it only when the mark does not appear nearby.
- **Mark** (`clove-mark-*.svg`): the symbol alone, for avatars, favicons, hardware and small spaces.
- Colour versions: `-ink` (Ink #14171A with a Signal Orange square) on Paper, Bone or clove-soft; `-paper` (Paper #F5F2EC with a Signal Orange square) on Ink or Graphite.
- One-colour versions: `-ink-mono` and `-paper-mono` on the same grounds, and `-clove` (#5A3323) on Paper or Bone. Use one-colour on a clove field, in print with one ink, embroidery, engraving and anything below 24px.

Rules:

- Write the logo as "Clove", sentence case. Never set "CLOVE" in capitals as the logo, and never retype "Clove" in a font as a stand-in; use the files.
- Clear space: the ring's thickness times two on every side. The files are cropped tight, so add the space in layout.
- Minimum sizes: mark 16px (5 mm print), lockup with a 20px mark (8 mm print), standalone wordmark 28px tall (9 mm print).
- The square is only ever Signal Orange or the ring's own colour. Never colour the ring orange.
- Do not rotate or mirror the mark. The gap and square always sit at the upper right.
- Do not close the gap, round the square, move the square inside the ring, or put anything in the centre.
- No gradients, glows, shadows, outlines or 3D. Flat colour only.
- Do not rebuild the lockup: keep the mark-to-wordmark size and gap, and never place the Setpoint-"o" wordmark beside the mark.
- No clover, leaf or petal shapes anywhere in the identity, and no green. They read as "Clover".
- The public brand kit is cloverobots.com/brand/. `npm run brandkit` rebuilds its PNGs, colour JSON and zip from the logo SVGs and `tokens.json`; run it after changing either.

## Colour

Warm neutrals do almost all the work. `clove`, the dried-spice brown, is the brand colour people remember. `signal` is a tool, not a decoration.

- Set pages on `surface`; raise cards and panels with `surface-raised`.
- Set text in `ink`, secondary text in `ink-muted`. Never set text in `line`.
- Use `clove` for big quiet fields (section backgrounds, packaging, covers) and editorial headings. Text on a clove fill is `on-clove`.
- Use `clove-soft` as a tinted field behind a callout; text on it is `ink`, `ink-muted` or `clove`.
- `signal` marks the one live thing in a view: the setpoint in a diagram, the active state, the key data point. If two things on a screen are orange, one of them is wrong. On the Paper theme it is a fill or graphic only; as text use `signal-text`. Text on a signal fill is `on-signal`, never Paper.
- Rough proportion: 90% neutrals, up to 8% clove, no more than 2% signal.
- Keyboard focus is a solid 2px `focus-ring` at 2px offset.
- The Paper theme (light) is the default for the web, documents and home products. The Ink theme (dark) is for mission and lab software, video end cards and space contexts.

## Typography

- **Instrument Sans** (400, 500, 600) for everything people read. **IBM Plex Mono** (400, 500) for telemetry, units, figure labels, versions and code. Both load from Google Fonts.
- Headings in sentence case. No wide-tracked capitals except the `label` style.
- Use `display` once per page. `h1` for page titles, `h2` for sections, `h3` for cards, `body` for running text (72 characters a line at most), `small` for captions.
- Put numbers with units in `data`, with the unit in `ink-muted`: "2.6 s", "50 Hz", "41 / 50 (82%)".
- Use `label` (uppercase mono) for annotations and eyebrows: "WRIST_PITCH · 50 HZ".
- Never use a display or script face. The wordmark is the only custom lettering.

## Layout

- Spacing runs on a 4px base: `space-1` 4, `space-2` 8, `space-3` 16, `space-4` 24, `space-5` 48, `space-6` 96.
- Corners are square by default. `radius-0` for diagrams, tables, image crops and colour fields; `radius-1` for buttons, inputs, tags and cards; `radius-full` only for status pills and Loop echoes.
- No drop shadows. Separate surfaces with `surface-raised` and a `line` hairline.
- Motion, when there is any, is steady and real-time: linear or gentle ease, no bounce, no spring.

## Graphic language

1. **Loops are drawn closed.** Every process diagram returns to its start. Use 1.5px `ink` strokes, 90° or 45° geometry and flat-cut arrowheads. Exactly one node per diagram is `signal`: the setpoint or the step under discussion.
2. **Telemetry annotation.** Photos and renders may carry thin leader lines with `label` captions: joint names, frequencies, frame numbers, units. Every annotation must be true. No fake data, no HUD clutter, five callouts at most.
3. **Grid.** A quiet square grid of 24px or 48px modules in `line` may sit behind technical content. Never perspective grids, never glow.
4. **The ring as a crop.** The Setpoint ring, scaled very large and bleeding off an edge, may be cut out of a `clove` or `ink` field on covers and packaging, with its square in `signal`. One ring, at its original rotation. Never tile the mark as a pattern.
5. **The loop is the picture.** Prefer frame strips, timing diagrams and annotated runs over a hero robot. Clove's subject is the loop, not one body.

## Imagery

- **Real footage at real speed.** Label speed ("1x", "no cuts"). Never show sped-up clips without saying so, and never show a render as if it were hardware.
- **Home:** daylight, lived-in rooms, eye level or a little below, the robot mid-task with hands and objects in frame. Warm neutral grade that matches Paper and clove. No staged showrooms, no robot looking into the camera, no children's faces.
- **Space and lab:** hard single-source light, true black shadows, hardware shown honestly with cables, fasteners and test fixtures. Neutral grade. No teal-and-orange, lens flares or star-field composites. Orange appears only where it is physically on the hardware.
- Pair a home scene with a space scene at the same calm whenever you can. That pairing is the thesis: one loop, any body, kitchen to orbit.

## Iconography

There is no icon set yet. Until one is drawn, use simple 1.5px-stroke line icons on a 24px grid with square caps, in `ink` or `ink-muted`, and keep them rare. No emoji, no filled glyph sets, no robot-head or brain icons.

## Avoid

- Blue-purple gradients, glowing neural nets, sparkles, orbit swooshes, faceless glossy humanoid renders.
- Pure black and white with wide uppercase geometric type: that is every other robotics company.
- Tactical dark-mode styling that loses the home, or pastel consumer styling that loses the lab.
- Performance numbers without their conditions (see Voice and writing).

---

## Consuming this system (generated — do not edit)

Every path named below is under `project/` in this design system: read `project/api/tokens.md`, not `api/tokens.md`.

3 components are documented without a runnable `components/bundle.js`: read each component’s card, and its README where it has one (`components/<Comp>/README.md`), and build to those guidelines. Tokens: the values are on `api/tokens.md`; a Slides deck or Design canvas also takes `tokens.json` by file path. On a Design canvas, also copy `tokens.css` to `project/ds/<folder>/tokens.css` in the call that installs this system, and link it in each artboard that uses this system, right after the `support.js` line and before the system’s other stylesheets: `<link rel="stylesheet" href="ds/<folder>/tokens.css">` (with one `../` in front for each folder the artboard is in).

**Read, per thing:** a component’s props, parts and examples: `api/components/<Comp>.md`; token values: `api/tokens.md`; stored assets and their paths: `api/assets/<Group>.md`. After this README, fetch the cards and fonts you need in ONE message as parallel calls — none depends on another.

**Two rules.** Before you use a thing — a component, a token group, an icon, an asset — read its card from the index below; a value you did not read from a card is a guess. `tokens.json`, `manifest.json` and `design-system.json` are sources for tools: hand them over. `components/<Comp>/README.md` and `assets/<Group>/README.md` are the long-form second read a card links to; `SKILL.md` and `artifact-type/` beside them are authoring guidance, not needed to consume the system.

## Index (generated — do not edit)

**Tokens**

- `api/tokens.md` — Every token: surface, text, fill, palette, type, spacing, radius. (8.5k)

**Icons and assets**

- `api/assets/Logos.md` — 15 files, by asset id. (2.6k)
- `api/assets/Total-Kinematics.md` — Total Kinematics: 6 files, by asset id. (2.2k)

**Guidelines** (the rest of this brand book, a file each)

- `naming.md` · `voice.md`

**Components** (`api/components/<Comp>.md`, 3)

- **Brand**: `Logo` — The Clove lockup, wordmark and mark on the three grounds they are allowed on · `TKLockup` — The Total Kinematics logo with its endorsement line, and the company signature that pairs it with Clove
- **Graphics**: `LoopDiagram` — The house style for any process diagram: the loop drawn closed, 1.5px ink strokes, square nodes, flat-cut arrowheads, label captions, and exactly one signal no…
