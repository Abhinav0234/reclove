# Naming and architecture

One company, three wings: the mind, the body and the shield. Each company under Clove keeps its own name, site and logo. Its own site carries the endorsement "a Clove company"; Clove's site does not repeat it.

```
Clove Robotics            company and master brand: contracts, products, press
├── Clove Loop            the mind: execution models
│   ├── Loop 1, Loop 1.5, Loop 2
│   ├── Loop 1 Mini / Loop 1 Pro
│   └── Loop 1 for <robot>
├── Total Kinematics      the body: designs and builds Clove's robots
│   ├── TK1, TK Hand1, TK Headset1      platforms in development
│   ├── Clove Hearth                    home line, built by Total Kinematics
│   └── Clove Apogee                    space line, built by Total Kinematics
├── Wiresharks            the shield: security for Clove's models, robots and networks
│   ├── Raptor                          autonomous cybersecurity agent
│   └── Talon-1                         open-weight model that powers Raptor
└── banû                  field sensing: sensor arrays and edge computing for hazardous work
```

Loop, Hearth and Apogee are working names. Clear each one for trademarks and domains before it appears on anything public.

## Clove Robotics

The name on everything that ships. Write "Clove Robotics" at first mention everywhere and in all legal use, then "Clove". The bare word "Clove" is already used by several software companies, and "Clone Robotics" and Naver's "CLOVA" sit one letter away, so the full name does real work.

## Total Kinematics

Clove's hardware wing. It designs and builds the platforms: humanoids, hands, arms and the instruments around them. On totalkinematics.tech the lockup reads "Total Kinematics, a Clove company." Its principle: the robot, its contacts and its environment are one kinematic system.

- Write "Total Kinematics" in full in prose. "TK" is the hardware prefix.
- Platforms in development: "TK" + noun + numeral with no space (TK Hand1, TK Arm1), or "TK" + numeral for a whole robot (TK1).
- **Shipping rule:** a TK platform takes a Clove line name when it ships as a supported product (TK1 might ship as Hearth 1). Product names put a space before the numeral, so a development unit and a product look different at a glance. Product pages carry "Built by Total Kinematics".
- **Keep "any body" true.** Clove's models run on robots Clove did not build. Show TK platforms as one body among several, never as the only robot Loop runs on.
- Keep TK Headset1 out of Clove product messaging for now. It is a research instrument.

### Total Kinematics identity

Total Kinematics keeps its own logo (files in the Total Kinematics asset group): two mirrored strokes drawn from the founder's sketch, a figure in motion with crossed limbs and a diamond at its centre, beside "TOTAL KINEMATICS" in spaced capitals. The contrast with Clove is deliberate: TK is the line (motion, linkages, the drawing), Clove is the mass (the built object, the closed loop).

- Use the TK logo only for Total Kinematics: its site, hardware, papers, decals on its robots. Never merge it with the Setpoint, and never use it for Clove itself.
- On its own site and materials, endorse it with "a Clove company" beneath the logo, in `ink-muted` (see the TKLockup card). On cloverobots.com show the logo alone.
- TK already shares Clove's palette: its site runs on near-black #0B0B0C, a warm off-white, Bone #FBFAF7 and an orange of #FF5B2E. On shared materials use Clove's tokens (`surface`, `ink`, `signal`); TK's own site may keep its values.
- TK's logo ink is #15171C, a hair from Clove's `ink` (#14171A). Treat them as the same colour.
- TK's serif italic is for its motto alone. Clove does not use a serif.

## Wiresharks

Clove's security wing. It builds Raptor, an autonomous cybersecurity agent, and Talon-1, the open-weight model that powers it. It is responsible for the security of Clove's models, robots and the networks they run on. Site: wiresharks.tech.

- Write "Wiresharks" with one capital. Raptor and Talon-1 are Wiresharks products; keep the Wiresharks name beside them at first mention ("Wiresharks Raptor").
- Wiresharks keeps its own mark: one wire bending into a fin, ending at a node. On Clove materials, draw it in one colour (`ink` or `paper`), never in Signal Orange, so each view keeps one signal element. Never merge it with the Setpoint.
- On wiresharks.tech and its share card, the endorsement reads "a [Clove wordmark] company": the wordmark file stands in for the typed word, at the 28px minimum.
- Robot security is a design goal. Say what Wiresharks builds today; do not claim it protects any deployed robot until that is true.

## banû

A company under Clove. It builds ruggedized sensor arrays and edge-computing platforms for structural firefighting, tactical search operations and hazardous zone mapping. Site: buildbanu.vercel.app.

- Always lowercase, with the circumflex: banû. Keep it lowercase at the start of a sentence.
- On its own site, endorse it with "a Clove company", the same as the others.

## The endorsement

"a Clove company" goes on each company's own site and materials, never on cloverobots.com, where every page already says the company is Clove's. Lowercase a and company, capital C in Clove, at every size. Never "A Clove Robotics company", never set in capitals with CSS. Where space allows, the Clove wordmark file may stand in for the typed word. The announcement line for the merger is "Total Kinematics, Wiresharks and banû are joining Clove."

## Models: Loop

- The architecture is **CLoVE**: Closed Loop Vision Execution. Write it with a lowercase o, so it reads as the company name. Papers on it are coming; until they are out, describe it, never claim results for it.
- First mention "Clove Loop 1", then "Loop 1".
- Whole numbers for new generations (Loop 1, Loop 2), half steps for big upgrades within one (Loop 1.5). No dates, letters or Greek.
- Size tiers only once more than one exists: **Mini** (on-board, low power), unmarked (standard), **Pro** (largest, off-board).
- Embodiment adapters: "Loop 1 for TK1", "Loop 1 for Unitree G1". The "for" carries the any-body promise in the name.
- Pre-release checkpoints are "Loop 0.x" and are never marketed.

## Product lines: place words

Each line is named for where the robot lives, and each is built by Total Kinematics.

- **Home: Clove Hearth.** Hearth 1, Hearth Arm. It says home without saying "assistant" or "butler". Alternates: Mantel, Hob.
- **Space: Clove Apogee.** Apogee 1, Apogee Arm. The highest point of an orbit: a real term the audience uses. Alternates: Perigee, Lagrange, Regolith.

## Handles and domains

Use one string everywhere, such as `cloverobotics`, on GitHub, Hugging Face, X and LinkedIn. Set a run-together domain in camel case ("CloveRobotics.com"), because in lowercase it reads as "clover-obotics". clove.com and clova.ai are taken. Total Kinematics keeps totalkinematics.tech.
