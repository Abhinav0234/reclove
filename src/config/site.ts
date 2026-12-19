/** The one place the site's name, contact address and navigation are set. */

export const SITE_NAME = 'Clove Robotics';
export const TAGLINE = 'Vision. Action. Execution.';
export const DESCRIPTOR = 'Clove builds execution models and the robots that run them, for the home and for space.';
export const SHORT_FORM = 'Closed-loop execution models for any robot.';

/** Every contact link and every printed address on the site reads this. */
export const CONTACT_EMAIL = 'hello@cloverobots.com';
export const CONTACT_HREF = `mailto:${CONTACT_EMAIL}`;

export const NAV = [
  { href: '/models/', label: 'Models' },
  { href: '/total-kinematics/', label: 'Total Kinematics' },
  { href: '/companies/', label: 'Companies' },
  { href: '/about/', label: 'About' },
  { href: '/careers/', label: 'Careers' },
] as const;

/** The one line of news in the bar above the title bar. */
export const ANNOUNCE = {
  text: 'Total Kinematics, Wiresharks and banû are joining Clove.',
  /** The same news, short enough for a phone's width. */
  short: 'Three companies are joining Clove.',
  link: 'Companies',
  href: '/companies/',
} as const;

/** The endorsement every company carries, in these exact words. */
export const ENDORSEMENT = 'a Clove company';

/** Clove's companies. Each keeps its own name and its own site. */
export const COMPANIES = [
  {
    id: 'total-kinematics',
    name: 'Total Kinematics',
    what: 'Clove’s hardware wing. It designs and builds the robots.',
    href: 'https://totalkinematics.tech',
    site: 'totalkinematics.tech',
  },
  {
    id: 'wiresharks',
    name: 'Wiresharks',
    what: 'Clove’s security wing. Raptor, the autonomous cybersecurity agent, and Talon-1, the open-weight model that powers it.',
    href: 'https://wiresharks.tech',
    site: 'wiresharks.tech',
  },
  {
    id: 'banu',
    name: 'banû',
    what: 'Ruggedized sensor arrays and edge-computing platforms for structural firefighting, tactical search operations and hazardous zone mapping.',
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
  { name: 'Finish.', text: 'A task counts when it is complete. What Clove claims, measures and shows is about completion.' },
  { name: 'Close the loop.', text: 'Look, act, look again. In the model, in engineering, and in how the company corrects itself in public.' },
  { name: 'Physics first.', text: 'The same laws hold in a kitchen and in orbit.' },
  { name: 'Any body.', text: 'The model is not tied to one robot.' },
  { name: 'Show the run.', text: 'Uncut video at 1x speed, stated conditions, real numbers, failures included.' },
] as const;

/** NASA footage in public/media, with the caption each clip carries. See public/media/CREDITS.md. */
export const CLIPS = {
  orbit: { caption: 'Cygnus NG-11 approaching the ISS · NASA · 1x', alt: 'A Cygnus cargo spacecraft holds position above the Earth as it approaches the International Space Station.' },
  grasp: { caption: 'Canadarm2 reaching for Cygnus NG-11 · NASA · 1x', alt: 'The station’s robotic arm, Canadarm2, reaches toward a Cygnus cargo spacecraft above clouds.' },
  bench: { caption: 'Astrobee hardware on the bench, NASA Ames · NASA · 1x', alt: 'Gloved hands work on an Astrobee free-flying robot, opened on a lab bench.' },
  build: { caption: 'Astrobee assembly on a fixture, NASA Ames · NASA · 1x', alt: 'An Astrobee robot stands on a turntable fixture while a technician reaches for a tool.' },
} as const;

export type ClipName = keyof typeof CLIPS;
