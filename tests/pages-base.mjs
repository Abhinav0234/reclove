import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const dist = resolve('dist');
const base = '/reclove';
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const file = join(dir, name);
  return statSync(file).isDirectory() ? walk(file) : [file];
});

assert.ok(existsSync(join(dist, '.nojekyll')), 'GitHub Pages needs .nojekyll');

const pages = walk(dist).filter((file) => file.endsWith('.html'));
const routes = new Set();
for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  for (const [, url] of html.matchAll(/(?:href|src|poster)="(\/[^"#?]*)"/g)) {
    assert.ok(url === `${base}/` || url.startsWith(`${base}/`), `${file}: ${url} is outside ${base}/`);
    const relative = url.slice(base.length + 1);
    const target = join(dist, relative);
    const isPage = relative === '' || !/\.[a-z0-9]+$/i.test(relative);
    if (isPage) {
      assert.ok(url.endsWith('/'), `${file}: page link ${url} has no trailing slash`);
      assert.ok(existsSync(join(target, 'index.html')), `${file}: ${url} has no built route`);
      routes.add(relative);
    } else {
      assert.ok(existsSync(target), `${file}: ${url} does not exist`);
    }
  }

  for (const [, model, modelBase] of html.matchAll(/data-model="([^"]+)"[^>]*data-base="([^"]+)"/g)) {
    assert.equal(modelBase, `${base}/models`, `${file}: stage model path`);
    for (const asset of ['model.json', 'model.bin.gz', 'motion.json', 'motion.bin.gz']) {
      assert.ok(existsSync(join(dist, 'models', model, asset)), `${file}: ${model}/${asset} is missing`);
    }
  }

  for (const [, image] of html.matchAll(/<meta property="og:image" content="([^"]+)"/g)) {
    const pathname = new URL(image).pathname;
    assert.ok(pathname.startsWith(`${base}/`), `${file}: preview image ${image} is outside ${base}/`);
    assert.ok(existsSync(join(dist, pathname.slice(base.length + 1))), `${file}: preview image ${image} is missing`);
  }
}

for (const route of ['', 'about/', 'brand/', 'careers/', 'companies/', 'models/', 'total-kinematics/']) {
  assert.ok(routes.has(route), `/${base}/${route} is not linked from the built site`);
}

console.log(`GitHub Pages base ${base}/: links, assets, videos and model files resolve.`);
