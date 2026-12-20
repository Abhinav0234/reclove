// Checks of the built site (dist/): run `npm run build` first, then `npm test`.
// They hold the rules a page must not break: honest copy, working links, self-hosted fonts and one contact address.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const src = fileURLToPath(new URL('../src/', import.meta.url));
assert.ok(existsSync(dist), 'dist/ is missing: run `npm run build` first');

const walk = (dir) => readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)]));
const files = walk(dist);
const pages = files.filter((file) => file.endsWith('.html')).map((file) => ({ file: file.slice(dist.length).replaceAll(sep, '/'), html: readFileSync(file, 'utf8') }));
/** What a visitor reads: the markup without scripts, styles and tags. */
const text = (html) =>
  html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;|&#\d+;/g, ' ')
    .replace(/\s+/g, ' ');
const meta = (html, pattern) => pattern.exec(html)?.[1];

test('every page is built', () => {
  for (const file of ['index.html', 'models/index.html', 'total-kinematics/index.html', 'companies/index.html', 'about/index.html', 'careers/index.html', '404.html', 'sitemap.xml', 'robots.txt']) {
    assert.ok(existsSync(join(dist, file)), `${file} is missing`);
  }
});

test('every page has its own title, description, canonical and preview image', () => {
  const seen = { title: new Set(), description: new Set(), canonical: new Set() };
  for (const { file, html } of pages) {
    const title = meta(html, /<title>([^<]+)<\/title>/);
    const description = meta(html, /<meta name="description" content="([^"]+)"/);
    const image = meta(html, /<meta property="og:image" content="([^"]+)"/);
    assert.ok(title, `${file}: no title`);
    assert.ok(description, `${file}: no description`);
    assert.ok(image?.startsWith('https://cloverobots.com/og/'), `${file}: no preview image`);
    assert.ok(existsSync(join(dist, new URL(image).pathname)), `${file}: ${image} is not in dist`);
    assert.ok(!seen.title.has(title), `${file}: title used twice`);
    seen.title.add(title);
    if (file === '404.html') {
      assert.match(html, /<meta name="robots" content="noindex"/);
      continue;
    }
    assert.ok(!seen.description.has(description), `${file}: description used twice`);
    seen.description.add(description);
    const canonical = meta(html, /<link rel="canonical" href="([^"]+)"/);
    const path = '/' + file.replace(/index\.html$/, '');
    assert.equal(canonical, `https://cloverobots.com${path}`, `${file}: canonical`);
  }
});

test('every internal link and asset resolves to a file, and page links end in a slash', () => {
  for (const { file, html } of pages) {
    for (const [, url] of html.matchAll(/(?:href|src|poster)="(\/[^"#?]*)(?:[#?][^"]*)?"/g)) {
      const target = join(dist, url);
      const isPage = !/\.[a-z0-9]+$/i.test(url);
      if (isPage) assert.ok(url.endsWith('/'), `${file}: ${url} has no trailing slash`);
      assert.ok(existsSync(isPage ? join(target, 'index.html') : target), `${file}: ${url} does not exist`);
    }
  }
});

test('fonts are self-hosted and nothing loads from another origin', () => {
  for (const file of files.filter((f) => /\.(html|css)$/.test(f))) {
    const body = readFileSync(file, 'utf8');
    assert.doesNotMatch(body, /fonts\.googleapis|fonts\.gstatic|use\.typekit/, file);
    for (const [, url] of body.matchAll(/<(?:script|link|img|video|source)[^>]+(?:src|href)="(https?:\/\/[^"]+)"/g)) {
      assert.ok(url.startsWith('https://cloverobots.com/'), `${file} loads ${url}`);
    }
  }
  assert.ok(files.some((f) => /instrument-sans-latin-600-normal.*\.woff2$/.test(f)), 'Instrument Sans 600 is not in dist');
  assert.ok(files.some((f) => /ibm-plex-mono-latin-500-normal.*\.woff2$/.test(f)), 'IBM Plex Mono 500 is not in dist');
});

test('copy keeps to the brand rules', () => {
  // Working product names that must clear trademark first, the retired tagline, and claims the site may not make.
  const banned = [
    /\bHearth\b/, /\bApogee\b/, /Clove Loop\b/, /\bLoop \d/, /See\. Act\. Finish\./, /backed by/i, /\bY ?Combinator\b|\bYC\b/, /investors?\b/i,
    /\bClove\.ai\b|\bCloveAI\b|Clove's AI/,
    // voice.md, Avoid
    /revolutionary|breakthrough|game-changing|next-generation|cutting-edge|unprecedented|disruptive|the future of|reimagine|\bunlock|empower|seamless|leverage|AI-powered|\bmagic/i,
    /\bAGI\b|human-level|\bsolved\b/i, /\bthinks\b|\bwants\b|\bunderstands\b|\bloves\b|\bbrain\b/i, /butler|servant|companion|\bhelper\b|\bfriend\b/i,
    /—/,
  ];
  for (const { file, html } of pages) {
    const words = text(html);
    for (const pattern of banned) assert.doesNotMatch(words, pattern, `${file} says ${pattern}`);
    // The company is never "clove" in lower case.
    assert.doesNotMatch(words.replace(/A clove is a flower bud/g, ''), /\bclove\b/, `${file}: "clove" in lower case`);
    assert.match(words, /Clove Robotics/, `${file}: the full name is missing`);
  }
});

test('the acronym is CLoVE, expanded once on About and Models; the clove-bud paragraph once, on About', () => {
  for (const { file, html } of pages) {
    const words = text(html);
    const expansions = words.match(/Closed Loop Vision Execution/g)?.length ?? 0;
    assert.doesNotMatch(words, /Closed-Loop Vision|\bCLOVE\b/, `${file}: the acronym in its old form`);
    const buds = words.match(/flower bud/g)?.length ?? 0;
    assert.equal(expansions, ['about/index.html', 'models/index.html'].includes(file) ? 1 : 0, `${file}: the acronym's expansion`);
    assert.equal(buds, file === 'about/index.html' ? 1 : 0, `${file}: the clove-bud paragraph`);
  }
});

test('one contact address, set in one place', () => {
  const config = readFileSync(join(src, 'config/site.ts'), 'utf8');
  const address = /CONTACT_EMAIL = '([^']+)'/.exec(config)[1];
  for (const file of walk(src)) {
    if (file === join(src, 'config/site.ts')) continue;
    assert.ok(!readFileSync(file, 'utf8').includes(address), `${file.slice(src.length)} writes the address out; import CONTACT_EMAIL`);
  }
  for (const { file, html } of pages) {
    const found = new Set(html.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) ?? []);
    assert.deepEqual([...found], [address], `${file}: addresses on the page`);
    assert.doesNotMatch(text(html), /\+?\d[\d ().-]{8,}\d/, `${file}: something that reads as a phone number`);
  }
});

test('footage is credited and starts from the script, never from a bare autoplay attribute', () => {
  for (const { file, html } of pages) {
    const videos = html.match(/<video[^>]*>/g) ?? [];
    for (const video of videos) {
      assert.doesNotMatch(video, /\sautoplay/, `${file}: a video autoplays before reduced motion can stop it`);
      for (const attribute of ['muted', 'loop', 'playsinline', 'poster=', 'preload="none"']) assert.ok(video.includes(attribute), `${file}: video without ${attribute}`);
    }
    // Stills are WebP, and each clip offers its AV1 encode before the H.264 one.
    assert.doesNotMatch(html, /\/media\/[\w-]+\.jpe?g/, `${file}: a JPEG still`);
    for (const [, attrs, sources] of html.matchAll(/<video([^>]*)>([\s\S]*?)<\/video>/g)) {
      const [, name] = attrs.match(/poster="\/media\/([\w-]+)\.webp"/) ?? [];
      assert.ok(name, `${file}: missing video poster`);
      const files = [...sources.matchAll(/<source src="([^"]+)"/g)].map((m) => m[1]);
      const edits = name === 'flight' ? ['flight-portrait', 'flight'] : [name];
      const expected = edits.flatMap((edit) => [`/media/${edit}.av1.mp4`, `/media/${edit}.mp4`]);
      assert.deepEqual(files, expected, `${file}: each cut needs AV1 followed by H.264`);
      if (name === 'flight') {
        assert.equal(sources.match(/media="\(max-aspect-ratio: 4\/5\)"/g)?.length, 2);
        assert.match(text(html), /Earth from orbit\s*NASA/i);
      }
    }
    if (videos.length) assert.match(text(html), /NASA · 1x/i, `${file}: footage without its caption`);
    assert.match(text(html), /NASA does not endorse Clove Robotics/, `${file}: no footage credit`);
  }
});

test('Clove\'s own site never repeats the endorsement, and the companies link to their own sites', () => {
  const page = pages.find((p) => p.file === 'companies/index.html');
  // "a Clove company" belongs on the companies' own sites; on Clove's it says nothing new.
  for (const { file, html } of pages) assert.doesNotMatch(text(html), /Clove company|Clove Robotics company/i, `${file}: carries the endorsement`);
  for (const url of ['https://totalkinematics.tech', 'https://wiresharks.tech', 'https://buildbanu.vercel.app']) {
    assert.ok(page.html.includes(`href="${url}"`), `companies: no link to ${url}`);
    assert.ok(pages.find((p) => p.file === 'index.html').html.includes(`href="${url}"`), `home: no link to ${url}`);
  }
  assert.match(text(pages.find((p) => p.file === 'index.html').html), /banû/);
});

test('Total Kinematics facts match its own site, with their honesty kept', () => {
  const html = pages.find((p) => p.file === 'total-kinematics/index.html').html;
  const words = text(html);
  for (const fact of ['1.12 m', '21.8 kg', '22 + 4 servos', '$529', '120 ms', '7.5 kg', '0.43 m/s']) assert.ok(words.includes(fact), `missing ${fact}`);
  assert.equal(words.match(/\(in design and simulation\)/g)?.length, 4, 'each platform says it is in design and simulation');
  for (const url of ['https://totalkinematics.tech', 'https://totalkinematics.tech/research', 'https://github.com/totalkinematics']) assert.ok(html.includes(`href="${url}"`), `no link to ${url}`);
});
