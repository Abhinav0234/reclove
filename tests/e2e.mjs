// End-to-end check of the built site, local or live.
//   node tests/e2e.mjs                      serves dist/ on a free port and checks it
//   node tests/e2e.mjs https://cloverobots.com   checks the live site
// CHROMIUM=<path to chrome-headless-shell> overrides the browser binary.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const BANNED = [
  /\bbacked by\b/i, /\by ?combinator\b/i, /\binvestors?\b/i, /\bseed round\b/i,
  /\bLoop \d/, /\bHearth\b/, /\bApogee\b/,
  /\brevolutionary\b/i, /\bbreakthrough\b/i, /\bgame-changing\b/i, /\bcutting-edge\b/i, /\bseamless\b/i,
  /\bunlock\b/i, /\bempower\b/i, /\bleverage\b/i, /\bAI-powered\b/i, /\bAGI\b/, /\bhuman-level\b/i,
  /\bSee\. Act\. Finish\./, /\bclove robotics\b/, /Clove\.ai|CloveAI/,
];

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.json': 'application/json', '.gz': 'application/gzip', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.xml': 'application/xml', '.txt': 'text/plain', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };

// Mirrors GitHub Pages: /x/ serves x/index.html, /x serves x.html or x/index.html, misses serve 404.html with status 404.
async function servePages(root) {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const tries = path.endsWith('/') ? [path + 'index.html'] : [path, path + '.html', path + '/index.html'];
    for (const t of tries) {
      const f = join(root, t);
      try {
        if ((await stat(f)).isFile()) {
          const body = await readFile(f);
          const range = req.headers.range?.match(/bytes=(\d+)-(\d*)/);
          const type = TYPES[extname(f)] ?? 'application/octet-stream';
          if (range) {
            const a = +range[1], b = range[2] ? +range[2] : body.length - 1;
            res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${a}-${b}/${body.length}`, 'accept-ranges': 'bytes' });
            return res.end(body.subarray(a, b + 1));
          }
          res.writeHead(200, { 'content-type': type, 'accept-ranges': 'bytes' });
          return res.end(body);
        }
      } catch {}
    }
    res.writeHead(404, { 'content-type': 'text/html' });
    res.end(await readFile(join(root, '404.html')).catch(() => 'not found'));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

const arg = process.argv[2];
const local = !arg && (await servePages(resolve('dist')));
const base = (arg ?? local.base).replace(/\/$/, '');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
const failures = [];
const fail = (where, msg) => failures.push(`${where}: ${msg}`);

const seen = new Set(['/']);
const queue = ['/'];
const assets = new Set();

async function checkPage(path, viewport, reduced) {
  const ctx = await browser.newContext({ viewport, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const where = `${path} @${viewport.width}${reduced ? ' reduced' : ''}`;
  page.on('pageerror', (e) => fail(where, 'page error: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && fail(where, 'console error: ' + m.text()));
  page.on('requestfailed', (r) => {
    const u = r.url();
    if (u.startsWith(base) && !/\.mp4$/.test(u)) fail(where, `request failed: ${u} ${r.failure()?.errorText}`);
  });
  page.on('response', (r) => { if (r.url().startsWith(base) && r.status() >= 400 && !r.url().endsWith(path)) fail(where, `${r.status()} for ${r.url()}`); });
  const res = await page.goto(base + path, { waitUntil: 'networkidle', timeout: 45000 });
  if (res.status() !== 200) fail(where, 'status ' + res.status());
  await page.waitForTimeout(800);
  const info = await page.evaluate(() => ({
    h1: document.querySelectorAll('h1').length,
    title: document.title,
    desc: document.querySelector('meta[name="description"]')?.content ?? '',
    canonical: document.querySelector('link[rel="canonical"]')?.href ?? '',
    og: document.querySelector('meta[property="og:image"]')?.content ?? '',
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    imgsNoAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).map((i) => i.src),
    brokenImgs: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && !i.loading?.includes('lazy')).map((i) => i.src),
    videos: [...document.querySelectorAll('video')].map((v) => ({ src: v.currentSrc || v.querySelector('source')?.src, muted: v.muted, inline: v.playsInline, poster: !!v.poster, paused: v.paused })),
    links: [...document.querySelectorAll('a[href]')].map((a) => a.href),
    text: document.body.innerText,
    lang: document.documentElement.lang,
  }));
  if (info.h1 !== 1) fail(where, `${info.h1} h1 elements`);
  if (!info.title) fail(where, 'empty title');
  if (info.desc.length < 50) fail(where, 'meta description missing or short');
  if (!info.canonical.startsWith('https://cloverobots.com')) fail(where, 'canonical: ' + info.canonical);
  if (!info.og) fail(where, 'no og:image');
  if (!info.lang) fail(where, 'no html lang');
  if (info.overflow > 1) fail(where, `horizontal overflow ${info.overflow}px`);
  if (info.imgsNoAlt.length) fail(where, 'img without alt: ' + info.imgsNoAlt.join(', '));
  if (info.brokenImgs.length) fail(where, 'broken img: ' + info.brokenImgs.join(', '));
  for (const v of info.videos) {
    if (!v.muted || !v.inline || !v.poster) fail(where, 'video not muted/inline/postered: ' + v.src);
    if (reduced && !v.paused) fail(where, 'video plays under reduced motion: ' + v.src);
  }
  for (const re of BANNED) if (re.test(info.text)) fail(where, 'banned copy ' + re + ': ' + info.text.match(re)[0]);
  // The title bar must change shape once the page scrolls (the abliteration-style morph).
  if (viewport.width >= 1024 && !reduced) {
    const bar = () => page.evaluate(() => {
      const h = document.querySelector('header');
      const el = h?.querySelector('[class*="bar"]') ?? h;
      if (!el) return null;
      const s = getComputedStyle(el);
      return [el.getBoundingClientRect().width, s.borderRadius, h.className].join('|');
    });
    const before = await bar();
    await page.mouse.wheel(0, 900);
    // Wait for the change itself, not a fixed time: a busy page (the TK stage on a slow runner) can take longer than a second.
    let after = await bar();
    for (const start = Date.now(); after === before && Date.now() - start < 6000; after = await bar()) await page.waitForTimeout(150);
    if (!before || before === after) fail(where, `title bar did not morph on scroll (${before} -> ${after})`);
  }
  for (const href of info.links) {
    const u = new URL(href);
    if (u.origin !== new URL(base).origin) continue;
    if (/\.(pdf|mp4|jpg|png|svg|zip|json)$/.test(u.pathname)) { assets.add(u.pathname); continue; }
    if (!seen.has(u.pathname)) { seen.add(u.pathname); queue.push(u.pathname); }
  }
  await ctx.close();
}

while (queue.length) {
  const path = queue.shift();
  await checkPage(path, { width: 1440, height: 900 }, false);
  await checkPage(path, { width: 390, height: 844 }, false);
  await checkPage(path, { width: 390, height: 844 }, true);
}
for (const a of assets) {
  const r = await fetch(base + a, { method: 'HEAD' });
  if (!r.ok) fail(a, 'asset status ' + r.status);
}
const miss = await fetch(base + '/this-page-does-not-exist/');
if (miss.status !== 404) fail('/404', 'missing page returned ' + miss.status);
else if (!/Clove/.test(await miss.text())) fail('/404', 'missing page is not the site 404');

await browser.close();
if (local) local.server.close();
console.log(`checked ${seen.size} pages x 3 modes, ${assets.size} linked assets: ${[...seen].join(' ')}`);
if (failures.length) {
  console.log(failures.length + ' failures:\n' + [...new Set(failures)].join('\n'));
  process.exit(1);
}
console.log('all checks passed');
