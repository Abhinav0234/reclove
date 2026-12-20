// The Total Kinematics platforms. Platform descriptions and specifications are adapted from totalkinematics.tech
// (src/data/site.ts), which takes each number from the repository that owns it. All models and motions shown are CAD
// and physics simulations. `name` follows Clove's naming rules for platforms in development; `motion` says what the
// loop in public/models/<id>/motion.json is, from that file's own "how" line.

export interface Platform {
  /** The model folder under public/models, and Total Kinematics' own name for the design. */
  id: string;
  name: string;
  what: string;
  facts: { k: string; v: string }[];
  motion: string;
}

export const platforms: Platform[] = [
  {
    id: 'tk1',
    name: 'TK1',
    what: 'A modular humanoid designed for different control models (in design and simulation).',
    facts: [
      { k: 'Height (CAD)', v: '1.12 m' },
      { k: 'Mass (CAD)', v: '21.8 kg' },
      { k: 'Actuators', v: '22 + 4 servos' },
    ],
    motion: 'Walk: trained policy, simulated in MuJoCo',
  },
  {
    id: 'hand1',
    name: 'TK Hand1',
    what: 'A tendon-driven hand and forearm (in design and simulation).',
    facts: [
      { k: 'Joints', v: '18' },
      { k: 'Printed parts', v: '70' },
      { k: 'Parts (BOM)', v: '$529' },
    ],
    motion: 'Open to fist: posed by the CAD kinematics',
  },
  {
    id: 'glove1',
    name: 'TK Glove1',
    what: 'A 13-DOF exoskeleton glove designed to control TK Hand1 (in design and simulation).',
    facts: [
      { k: 'Joints', v: '13' },
      { k: 'Fingertips', v: 'Bare' },
      { k: 'Release time (firmware)', v: '120 ms' },
    ],
    motion: 'Home to loose fist: posed by the CAD kinematics',
  },
  {
    id: 'dog1',
    name: 'TK Dog1',
    what: 'A rope-driven quadruped (in design and simulation).',
    facts: [
      { k: 'Joints', v: '12' },
      { k: 'Mass (CAD)', v: '7.5 kg' },
      { k: 'Trot (simulated)', v: '0.43 m/s' },
    ],
    motion: 'Trot: firmware controller, simulated in MuJoCo',
  },
];
