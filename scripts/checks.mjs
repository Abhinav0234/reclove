// Checks of behaviour that screenshots do not show, against a running server (node scripts/serve.mjs):
//   node scripts/checks.mjs [url]      (PLAYWRIGHT_FROM and CHROMIUM as for scripts/shots.mjs; ONLY=word,word runs some)
// Each prints PASS or FAIL; the exit code is 1 if any failed.
import { launch } from './browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4173/').replace(/\/$/, '');
const paths = ['/', '/models/', '/total-kinematics/', '/companies/', '/about/', '/careers/', '/brand/', '/no-such-page/'];
const desktop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };
const browser = await launch();
let failed = 0;

async function open(path, options = {}) {
  const page = await browser.newPage({ viewport: desktop, deviceScaleFactor: 1, ...options });
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !(path === '/no-such-page/' && /status of 404/.test(m.text()))) page.problems.push(m.text());
  });
  await page.goto(base + path, { waitUntil: 'load' });
  return page;
}

const only = process.env.ONLY?.split(',');

async function check(name, body) {
  if (only && !only.some((word) => name.includes(word))) return;
  let problem;
  try {
    problem = await body();
  } catch (error) {
    problem = String(error.message ?? error).split('\n')[0];
  }
  if (problem) failed++;
  console.log(`${problem ? 'FAIL' : 'PASS'} ${name}${problem ? `: ${problem}` : ''}`);
}

/** Scroll the whole page in steps, so everything lazy has loaded and every entrance has played. */
const scrollThrough = (page, step = 500) =>
  page.evaluate(async (step) => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  }, step);

for (const path of paths) {
  for (const [size, viewport] of [['desktop', desktop], ['phone', phone]]) {
    await check(`no console errors, no sideways scroll: ${path} ${size}`, async () => {
      const page = await open(path, { viewport });
      await scrollThrough(page);
      await page.waitForTimeout(1500);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      await page.close();
      if (wide > 0) return `the page is ${wide}px wider than the screen`;
      return page.problems[0];
    });
  }
}

await check('a path without its trailing slash redirects to the page', async () => {
  const response = await fetch(base + '/models', { redirect: 'manual' });
  // The local server answers 301; Cloudflare's static assets answer 307. Either way the page moves to its slash form.
  return [301, 307, 308].includes(response.status) && response.headers.get('location') === '/models/' ? null : `status ${response.status}`;
});

await check('a missing page gets the 404 page with status 404', async () => {
  const response = await fetch(base + '/no-such-page/');
  const html = await response.text();
  return response.status === 404 && html.includes('Page not found.') ? null : `status ${response.status}`;
});

await check('title bar: clear and full width at the top, a floating glass bar once scrolled', async () => {
  const page = await open('/');
  const read = () =>
    page.evaluate(() => {
      const bar = document.querySelector('[data-bar]');
      const box = bar.getBoundingClientRect();
      const style = getComputedStyle(bar);
      return { width: box.width, height: box.height, top: box.top, radius: style.borderTopLeftRadius, blur: style.backdropFilter, image: style.backgroundImage, tone: bar.dataset.theme };
    });
  const top = await read();
  if (top.width !== 1440 || top.radius !== '0px' || top.blur !== 'none') return `at the top: ${JSON.stringify(top)}`;
  if (top.tone !== 'dark') return 'the clear bar should take the dark tone over the inset film';
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.waitForTimeout(900);
  const pill = await read();
  if (pill.tone !== 'dark') return 'over the hero footage the floating bar should take the dark tone';
  await page.close();
  if (pill.width !== 1200 || pill.height !== 56 || pill.top !== 16 || pill.radius !== '16px' || !pill.blur.includes('blur')) return `scrolled: ${JSON.stringify(pill)}`;
  // Two part-clear colour stops: the glass.
  if ((pill.image.match(/\/ 0\.\d+\)|rgba\(/g) ?? []).length !== 2) return `the glass has no colour: ${pill.image}`;
});

await check('title bar: takes the tone of the section under it', async () => {
  const page = await open('/');
  for (const [selector, tone] of [['[data-run]', 'dark'], ['#any-body', 'light'], ['#wings', 'dark'], ['#companies', 'light']]) {
    await page.evaluate((s) => window.scrollTo(0, document.querySelector(s).getBoundingClientRect().top + window.scrollY + 40), selector);
    const ok = await page
      .waitForFunction((tone) => document.querySelector('[data-bar]').dataset.theme === tone, tone, { timeout: 5000 })
      .then(() => true, () => false);
    if (!ok) return `over ${selector} the bar is not ${tone}`;
  }
  await page.close();
});

await check('title bar on a phone: the menu opens, traps focus, and Escape closes it', async () => {
  const page = await open('/', { viewport: phone });
  const toggle = page.locator('[data-menu-toggle]');
  await toggle.click();
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') return 'did not open';
  if (!(await page.locator('#site-nav a').first().isVisible())) return 'links are not visible';
  await toggle.focus();
  await page.keyboard.press('Shift+Tab');
  const wrapped = await page.evaluate(() => document.activeElement?.textContent?.trim());
  if (!wrapped?.startsWith('Contact')) return `Shift+Tab from the toggle went to "${wrapped}"`;
  await page.keyboard.press('Escape');
  const closed = (await toggle.getAttribute('aria-expanded')) === 'false' && !(await page.locator('#site-nav a').first().isVisible());
  await page.close();
  return closed ? null : 'Escape did not close it';
});

await check('keyboard focus is a solid 2px ring on every control', async () => {
  for (const path of paths.slice(0, 5)) {
    const page = await open(path);
    const count = await page.evaluate(() => document.querySelectorAll('a[href], button:not([hidden])').length);
    const bad = [];
    for (let i = 0; i < count + 2; i++) {
      await page.keyboard.press('Tab');
      const state = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const style = getComputedStyle(el);
        return { what: (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30), style: style.outlineStyle, width: style.outlineWidth };
      });
      if (state && (state.style !== 'solid' || state.width !== '2px')) bad.push(state.what);
    }
    await page.close();
    if (bad.length) return `${path}: no ring on ${bad.slice(0, 4).join(', ')}`;
  }
});

await check('footage plays muted while on screen, pauses off screen, and its control pauses it', async () => {
  const page = await open('/');
  await page.waitForFunction(() => document.querySelector('.hero video').currentTime > 0.3, null, { timeout: 15000 });
  const video = () => page.evaluate(() => { const v = document.querySelector('.hero video'); return { paused: v.paused, muted: v.muted, loop: v.loop, inline: v.playsInline, autoplay: v.autoplay }; });
  const playing = await video();
  if (playing.paused || !playing.muted || !playing.loop || !playing.inline || !playing.autoplay) return `playing: ${JSON.stringify(playing)}`;
  await page.click('.hero [data-clip-toggle]');
  if (!(await video()).paused) return 'the control did not pause it';
  if ((await page.textContent('.hero [data-clip-toggle]')) !== 'Play') return 'the control does not offer Play';
  await page.click('.hero [data-clip-toggle]');
  await page.waitForTimeout(300);
  if ((await video()).paused) return 'the control did not play it again';
  await page.evaluate(() => window.scrollTo(0, 3000));
  await page.waitForTimeout(500);
  const off = await video();
  await page.close();
  return off.paused ? null : 'still playing off screen';
});

await check('hero film: the four scenes can be selected while paused and playback loops to the first', async () => {
  const page = await open('/', { viewport: phone, reducedMotion: 'reduce' });
  try {
    const shots = page.locator('.hero [data-shot]');
    if (await shots.count() !== 4) return 'missing scenes';
    for (const i of [1, 2, 3]) {
      await shots.nth(i).click();
      await page.waitForFunction((index) => {
        const video = document.querySelector('.hero video');
        const active = document.querySelector('.hero [data-shot][aria-current="true"]');
        return video.readyState >= 2 && !video.seeking && video.currentTime === index * 6
          && active === document.querySelectorAll('.hero [data-shot]')[index]
          && active.dataset.shot === document.querySelector('[data-scene-name]').textContent;
      }, i, { timeout: 12000 });
      if (!(await page.locator('.hero video').evaluate((v) => v.paused))) return 'selection started playback';
    }
    const src = await page.locator('.hero video').evaluate((v) => {
      v.currentTime = v.duration - 1;
      return v.currentSrc;
    });
    if (!src.includes('flight-portrait')) return 'expected phone cut';
    await page.click('.hero [data-clip-toggle]');
    await page.waitForFunction(() => {
      const video = document.querySelector('.hero video');
      return !video.paused && video.currentTime > 0 && video.currentTime < 5 && document.querySelector('.hero [data-shot]').getAttribute('aria-current') === 'true';
    }, null, { timeout: 12000 });
  } finally {
    await page.close();
  }
});

await check('reduced motion: footage holds on its poster, headings are shown, the stage holds still', async () => {
  const page = await open('/', { reducedMotion: 'reduce' });
  await scrollThrough(page);
  await page.waitForTimeout(800);
  const videos = await page.evaluate(() => [...document.querySelectorAll('video')].map((v) => ({ paused: v.paused, time: v.currentTime, autoplay: v.autoplay, poster: !!v.poster })));
  if (videos.some((v) => !v.paused || v.time !== 0 || v.autoplay || !v.poster)) return `videos: ${JSON.stringify(videos)}`;
  const hidden = await page.evaluate(() => [...document.querySelectorAll('.reveal, .word')].filter((el) => getComputedStyle(el).opacity !== '1').length);
  if (hidden) return `${hidden} entrances are still hidden`;
  const label = await page.textContent('.hero [data-clip-toggle]');
  if (label !== 'Play') return `the control says ${label}`;
  await page.evaluate(() => document.querySelector('[data-stage]').scrollIntoView({ block: 'center' }));
  await page.waitForFunction(() => document.querySelector('[data-stage]').classList.contains('ready'), null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  const a = await page.locator('[data-stage] canvas').screenshot({ timeout: 120000 });
  await page.waitForTimeout(900);
  const b = await page.locator('[data-stage] canvas').screenshot({ timeout: 120000 });
  await page.close();
  return a.equals(b) ? page.problems[0] : 'the stage moved between two frames';
});

await check('the stage draws each platform, moves, and its control pauses it', async () => {
  const page = await open('/total-kinematics/');
  await page.evaluate(() => document.querySelector('[data-stage]').scrollIntoView({ block: 'center' }));
  await page.waitForFunction(() => document.querySelector('[data-stage]').classList.contains('ready'), null, { timeout: 60000 });
  const canvas = page.locator('[data-stage] canvas');
  const frames = [];
  for (const id of ['tk1', 'hand1', 'glove1', 'dog1']) {
    await page.click(`[data-platform="${id}"]`);
    await page.waitForFunction(() => document.querySelector('[data-stage-status]').hidden, null, { timeout: 60000 });
    await page.waitForTimeout(3400);
    const shown = await page.evaluate((id) => !document.querySelector(`[data-panel="${id}"]`).hidden && [...document.querySelectorAll('[data-panel]')].filter((p) => !p.hidden).length === 1, id);
    if (!shown) return `${id}: its facts are not the one panel shown`;
    const frame = await canvas.screenshot({ timeout: 120000 });
    // A drawn model leaves far more than a blank Ink box behind.
    if (frame.length < 12000) return `${id}: the stage looks empty (${frame.length} bytes)`;
    if (frames.some((f) => f.equals(frame))) return `${id}: the stage did not change`;
    frames.push(frame);
  }
  const moving = !(await canvas.screenshot({ timeout: 120000 })).equals(await (await page.waitForTimeout(600), canvas.screenshot({ timeout: 120000 })));
  if (!moving) return 'the model is not moving';
  await page.click('[data-stage-pause]');
  await page.waitForTimeout(600);
  const still = (await canvas.screenshot({ timeout: 120000 })).equals(await (await page.waitForTimeout(600), canvas.screenshot({ timeout: 120000 })));
  await page.close();
  return still ? page.problems[0] : 'the pause control did not hold the model still';
});

await check('platform picker: arrow keys move between platforms', async () => {
  const page = await open('/total-kinematics/');
  await page.focus('[data-platform="tk1"]');
  await page.keyboard.press('ArrowRight');
  const next = await page.evaluate(() => ({ focus: document.activeElement.dataset.platform, selected: document.querySelector('[role="tab"][aria-selected="true"]').dataset.platform }));
  await page.keyboard.press('End');
  const end = await page.evaluate(() => document.activeElement.dataset.platform);
  await page.close();
  return next.focus === 'hand1' && next.selected === 'hand1' && end === 'dog1' ? null : JSON.stringify({ next, end });
});

await check('loop diagram: exactly one signal node, and choosing a step moves it', async () => {
  const page = await open('/models/');
  const live = () => page.evaluate(() => [...document.querySelectorAll('[data-loop] svg')].map((svg) => [...svg.querySelectorAll('.node.live')].map((n) => n.dataset.node).join('+')).join());
  if ((await live()) !== 'again,again') return `at first: ${await live()}`;
  await page.click('[data-step="finish"]');
  const after = await live();
  await page.close();
  return after === 'finish,finish' ? null : `after choosing Finish: ${after}`;
});

await check('one Signal Orange element in view at a time, on every page and both sizes', async () => {
  for (const path of paths) {
    for (const viewport of [desktop, phone]) {
      const page = await open(path, { viewport });
      await scrollThrough(page);
      const worst = await page.evaluate(async () => {
        const orange = 'rgb(255, 90, 31)';
        const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        // Seen means drawn now: in view, not hidden, and neither it nor any parent fully transparent.
        const seen = (el) => {
          if (!el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') return false;
          for (let node = el; node && node !== document.documentElement; node = node.parentElement) if (getComputedStyle(node).opacity === '0') return false;
          const box = el.getBoundingClientRect();
          return box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;
        };
        const logos = 'img[src$="clove-lockup-paper.svg"], img[src$="clove-lockup-ink.svg"], img[src$="clove-mark-ink.svg"], img[src$="clove-mark-paper.svg"]';
        let worst = { count: 0, y: 0 };
        for (let y = 0; y <= document.documentElement.scrollHeight - window.innerHeight; y += 80) {
          window.scrollTo(0, y);
          // Let the page's own scroll handlers draw this position before reading it.
          await frame();
          // The brand kit's specimens show logo files and swatches as they are; the rule is for the rest of the page.
          const specimen = (el) => el.closest('[data-specimen]');
          const marked = [...document.querySelectorAll(logos)].filter((el) => !specimen(el));
          for (const el of document.querySelectorAll('main *, footer *, header *, aside *')) {
            if (specimen(el)) continue;
            const style = getComputedStyle(el);
            if (style.backgroundColor === orange || style.fill === orange || style.color === orange || style.borderTopColor === orange) marked.push(el);
          }
          const count = marked.filter(seen).length;
          if (count > worst.count) worst = { count, y };
        }
        return worst;
      });
      await page.close();
      if (worst.count > 1) return `${path} at ${viewport.width}px: ${worst.count} orange elements in view at scroll ${worst.y}`;
    }
  }
});

await check('without scripts every page still reads: nothing is hidden, and the platform facts are all listed', async () => {
  for (const path of paths.slice(0, 5)) {
    const page = await open(path, { javaScriptEnabled: false });
    const state = await page.evaluate(() => ({
      hidden: [...document.querySelectorAll('.reveal, .word')].filter((el) => getComputedStyle(el).opacity !== '1').length,
      panels: [...document.querySelectorAll('[data-panel]')].filter((el) => getComputedStyle(el).display === 'none').length,
    }));
    await page.close();
    if (state.hidden || state.panels) return `${path}: ${JSON.stringify(state)}`;
  }
});

await browser.close();
console.log(failed ? `${failed} failed` : 'all passed');
if (failed) process.exitCode = 1;
