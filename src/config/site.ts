/** The one place the site's name, contact address and navigation are set. */

const BASE_URL = import.meta.env.BASE_URL;
export const withBase = (path: string) => `${BASE_URL}${path.replace(/^\/+/, '')}`;

export const SITE_NAME = 'Clove Robotics';
export const TAGLINE = 'Vision. Action. Execution.';
export const DESCRIPTOR = 'Clove Robotics develops execution models and robots for the home and space.';
export const SHORT_FORM = 'Closed-loop control for robotics.';

/** Every contact link and every printed address on the site reads this. */
export const CONTACT_EMAIL = 'hello@cloverobots.com';
export const CONTACT_HREF = `mailto:${CONTACT_EMAIL}`;

export const NAV = [
  { href: withBase('/models/'), label: 'Models' },
  { href: withBase('/total-kinematics/'), label: 'Total Kinematics' },
  { href: withBase('/companies/'), label: 'Companies' },
  { href: withBase('/about/'), label: 'About' },
  { href: withBase('/careers/'), label: 'Careers' },
] as const;

/** The one line of news in the bar above the title bar. */
export const ANNOUNCE = {
  text: 'Total Kinematics, Wiresharks and banû are joining Clove.',
  /** The same news, short enough for a phone's width. */
  short: 'Three companies join Clove.',
  link: 'Companies',
  href: withBase('/companies/'),
} as const;


/** Clove's companies. Each keeps its own name and its own site. */
export const COMPANIES = [
  {
    id: 'total-kinematics',
    name: 'Total Kinematics',
    what: 'Robot design, from tendon-driven hands to humanoids.',
    href: 'https://totalkinematics.tech',
    site: 'totalkinematics.tech',
  },
  {
    id: 'wiresharks',
    name: 'Wiresharks',
    what: 'Raptor, an autonomous security agent, and its underlying model, Talon-1.',
    href: 'https://wiresharks.tech',
    site: 'wiresharks.tech',
  },
  {
    id: 'banu',
    name: 'banû',
    what: 'Sensor arrays and edge computing for firefighting, search and hazardous-zone mapping.',
    href: 'https://buildbanu.vercel.app',
    site: 'buildbanu.vercel.app',
  },
] as const;

export const TK = {
  site: 'https://totalkinematics.tech',
  research: 'https://totalkinematics.tech/research',
  github: 'https://github.com/totalkinematics',
} as const;

/** The brand book's five principles, in its order and its words. */
export const PRINCIPLES = [
  { name: 'Finish.', text: 'Define success for the whole task before the first trial.' },
  { name: 'Close the loop.', text: 'Check the outcome of each action and use it to guide the next.' },
  { name: 'Physics first.', text: 'The same laws hold in a kitchen and in orbit.' },
  { name: 'Any body.', text: 'Design for transfer across robots and manufacturers.' },
  { name: 'Show the run.', text: 'Uncut video at 1x speed, stated conditions, real numbers, failures included.' },
] as const;

/** NASA footage in public/media, with the caption each clip carries. See public/media/CREDITS.md. */
export const CLIPS = {
  flight: {
    caption: 'Earth from orbit',
    alt: 'NASA montage of Earth, the Canadarm2 robotic arm, an ISS spacewalk and dawn over Earth.',
    scenes: ['Earth from orbit', 'Canadarm2', 'ISS spacewalk · EVA 69', 'Orbital dawn'],
  },
  orbit: { caption: 'Cygnus NG-11 approaching the ISS · NASA · 1x', alt: 'A Cygnus cargo spacecraft holds position above the Earth as it approaches the International Space Station.' },
  grasp: { caption: 'Canadarm2 reaching for Cygnus NG-11 · NASA · 1x', alt: 'The station’s robotic arm, Canadarm2, reaches toward a Cygnus cargo spacecraft above clouds.' },
  bench: { caption: 'Astrobee hardware at Ames · NASA · 1x', alt: 'Gloved hands work on an Astrobee free-flying robot, opened on a lab bench.' },
  build: { caption: 'Astrobee assembly at Ames · NASA · 1x', alt: 'An Astrobee robot stands on a turntable fixture while a technician reaches for a tool.' },
} as const;

export type ClipName = keyof typeof CLIPS;
