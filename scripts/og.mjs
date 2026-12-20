// Draws the link preview image of each page (public/og/<name>.png, 1200 x 630) and the touch icon, from the brand's
// own logo files and tokens. Run it after a change to a page title; the PNGs are committed.
//   node scripts/og.mjs        (PLAYWRIGHT_FROM and CHROMIUM as for scripts/shots.mjs)
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch } from './browser.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(root + path);
const uri = (path, type) => `data:${type};base64,${read(path).toString('base64')}`;
const font = (weight) => uri(`node_modules/@fontsource/instrument-sans/files/instrument-sans-latin-${weight}-normal.woff2`, 'font/woff2');
// One colour: the ring's square is the one Signal Orange element on the card.
const lockup = uri('public/brand/clove/clove-lockup-paper-mono.svg', 'image/svg+xml');
const tk = uri('public/brand/tk/total-kinematics-horizontal-reverse.svg', 'image/svg+xml');
// The Setpoint's own path, for the ring as a crop.
const ring = 'M86.64 37.65A40 40 0 1 1 67.39 13.02L59.64 27.01A24 24 0 1 0 71.18 41.79Z';

const cards = [
  { name: 'home', title: 'Vision. Action. Execution.', line: 'Execution models and the robots that run them, for the home and for space.' },
  { name: 'models', title: 'Execution models', line: 'Video in, robot actions out, in a closed loop, until the task is finished.' },
  { name: 'total-kinematics', title: 'The body.', line: 'Total Kinematics is the hardware wing of Clove Robotics.', tk: true },
  { name: 'about', title: 'We measure robots by what they finish.', line: 'The company, its name and its principles.' },
  { name: 'careers', title: 'Help us close the loop.', line: 'Hiring builders across machine learning, robotics, hardware and operations.' },
  { name: 'companies', title: 'Companies', line: 'Total Kinematics, Wiresharks and banû, under Clove Robotics.' },
  { name: 'brand', title: 'Brand', line: 'Logos, colours and type for writing about Clove Robotics.' },
];
// ONLY=companies draws one card and leaves the other files as they are.
const only = process.env.ONLY?.split(',');

const page = (card) => `<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family: 'Instrument Sans'; font-weight: 400; src: url(${font(400)}) format('woff2'); }
  @font-face { font-family: 'Instrument Sans'; font-weight: 600; src: url(${font(600)}) format('woff2'); }
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; position: relative; overflow: hidden; background: #14171a; color: #f5f2ec; font-family: 'Instrument Sans', sans-serif; -webkit-font-smoothing: antialiased; }
  .ring { position: absolute; right: -105px; bottom: -380px; width: 700px; }
  .logos { position: absolute; left: 72px; top: 64px; display: flex; align-items: center; gap: 28px; }
  .logos img { height: 52px; display: block; }
  .logos .tk { height: 46px; }
  .rule { width: 1px; height: 52px; background: #3a3f44; }
  .copy { position: absolute; left: 80px; bottom: 76px; width: 600px; }
  h1 { font-weight: 600; font-size: 72px; line-height: 76px; letter-spacing: -0.02em; text-wrap: balance; }
  p { margin-top: 22px; font-size: 27px; line-height: 38px; color: #a9aeb3; max-width: 540px; text-wrap: pretty; }
</style>
<svg class="ring" viewBox="0 0 96 96"><path fill="#f5f2ec" d="${ring}"/><rect x="65.22" y="20.3" width="16" height="16" fill="#ff5a1f"/></svg>
<div class="logos"><img src="${lockup}">${card.tk ? `<span class="rule"></span><img class="tk" src="${tk}">` : ''}</div>
<div class="copy"><h1>${card.title}</h1><p>${card.line}</p></div>`;

mkdirSync(root + 'public/og', { recursive: true });
const browser = await launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const card of cards) {
  if (only && !only.includes(card.name)) continue;
  await tab.setContent(page(card), { waitUntil: 'load' });
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: `${root}public/og/${card.name}.png` });
  console.log(`og/${card.name}.png`);
}
// The touch icon: the mark's own file on a Paper ground, with the clear space the brand book asks for.
if (only) {
  await browser.close();
  process.exit(0);
}
await tab.setViewportSize({ width: 180, height: 180 });
await tab.setContent(`<body style="margin:0;background:#f5f2ec;display:grid;place-items:center;height:180px"><img src="${uri('public/brand/clove/clove-mark-ink.svg', 'image/svg+xml')}" style="width:132px">`, { waitUntil: 'load' });
await tab.screenshot({ path: `${root}public/apple-touch-icon.png` });
console.log('apple-touch-icon.png');
await browser.close();
