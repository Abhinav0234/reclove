// Screenshots of every page from a running server, at desktop and phone sizes: the top of the page with the title
// bar clear, then each section with the bar floating.
//   node scripts/shots.mjs [url] [outDir]      ONLY=home,about limits the pages; REDUCED=1 asks for reduced motion.
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4173/').replace(/\/$/, '');
const out = process.argv[3] ?? 'shots';
mkdirSync(out, { recursive: true });

const pages = [
  ['home', '/'],
  ['models', '/models/'],
  ['total-kinematics', '/total-kinematics/'],
  ['about', '/about/'],
  ['careers', '/careers/'],
  ['404', '/no-such-page/'],
];
const sizes = [
  ['d', { width: 1440, height: 900 }],
  ['m', { width: 390, height: 844 }],
];
const only = process.env.ONLY?.split(',');
// The software renderer can stall a screenshot while a stage is drawing, so a slow one gets another try.
async function shot(page, path) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await page.screenshot({ path, timeout: 45000 });
    } catch (error) {
      if (attempt === 4) throw error;
      console.log(`retrying ${path}`);
    }
  }
}
const browser = await launch();
let problems = 0;

for (const [name, path] of pages) {
  if (only && !only.includes(name)) continue;
  for (const [size, viewport] of sizes) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      // The one expected error: the browser reporting the 404 page's own status.
      if (m.type() === 'error' && !(name === '404' && /status of 404/.test(m.text()))) errors.push(m.text());
    });
    await page.goto(base + path, { waitUntil: 'load' });
    await page.waitForTimeout(1600);
    await shot(page, `${out}/${name}-${size}-00-top.png`);
    const stops = await page.evaluate(() =>
      [...document.querySelectorAll('main > section, main > article, body > footer')].map((el, i) => ({
        y: Math.round(el.getBoundingClientRect().top + window.scrollY),
        id: el.id || el.className.split(' ')[0] || String(i),
      })),
    );
    let n = 1;
    for (const stop of stops) {
      if (stop.y < 40) continue;
      await page.evaluate((y) => window.scrollTo(0, y - 96), stop.y);
      // A stage plots its lines in over 2.8 s.
      const stage = await page.evaluate(() => {
        const el = document.querySelector('[data-stage]');
        if (!el) return false;
        const box = el.getBoundingClientRect();
        return box.top < window.innerHeight && box.bottom > 0;
      });
      if (stage) await page.waitForFunction(() => document.querySelector('[data-stage]')?.classList.contains('ready'), null, { timeout: 60000 }).catch(() => {});
      await page.waitForTimeout(stage ? 9000 : 2400);
      await shot(page, `${out}/${name}-${size}-${String(n).padStart(2, '0')}-${stop.id}.png`);
      n++;
    }
    if (name === 'total-kinematics') {
      // The first platform is in the section shots; these are the other three.
      const tabs = await page.$$eval('[data-platforms] [role="tab"]', (els) => els.map((el) => el.dataset.platform));
      await page.evaluate(() => window.scrollTo(0, document.querySelector('#platforms').getBoundingClientRect().top + window.scrollY - 96));
      for (const id of tabs.slice(1)) {
        await page.click(`[data-platform="${id}"]`);
        await page.waitForFunction(() => document.querySelector('[data-stage-status]')?.hidden, null, { timeout: 60000 }).catch(() => {});
        await page.waitForTimeout(9000);
        await shot(page, `${out}/${name}-${size}-platform-${id}.png`);
      }
    }
    if (size === 'm' && name === 'home') {
      await page.evaluate(() => window.scrollTo(0, 600));
      await page.waitForTimeout(600);
      await page.click('[data-menu-toggle]');
      await page.waitForTimeout(500);
      await shot(page, `${out}/${name}-${size}-menu.png`);
    }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (wide) errors.push('the page scrolls sideways');
    if (errors.length) console.error(`${name}-${size} problems:\n  ${errors.join('\n  ')}`);
    console.log(`${name}-${size}: ${n} shots`);
    problems += errors.length;
    await page.close();
  }
}
await browser.close();
if (problems) process.exitCode = 1;
