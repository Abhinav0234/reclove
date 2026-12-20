// Builds the brand kit served at /brand/: a PNG of every Clove logo SVG, the colour tokens as JSON,
// and one zip of all of it. Run after changing a logo file or a colour token: npm run brandkit.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import sharp from 'sharp';

const root = new URL('..', import.meta.url).pathname;
const svgDir = join(root, 'public/brand/clove');
const pngDir = join(svgDir, 'png');
mkdirSync(pngDir, { recursive: true });

// Wide enough for print and slides; the mark is square, so it needs fewer pixels.
const width = (file) => (file.includes('-mark-') ? 1024 : 2400);
const svgs = readdirSync(svgDir).filter((f) => f.endsWith('.svg')).sort();
for (const file of svgs) {
  const svg = readFileSync(join(svgDir, file));
  await sharp(svg, { density: 600 }).resize({ width: width(file) }).png({ compressionLevel: 9 }).toFile(join(pngDir, file.replace(/\.svg$/, '.png')));
}

// The colour tokens, as the design system states them.
const tokens = JSON.parse(readFileSync(join(root, 'design-system/tokens.json'), 'utf8'));
const colors = {
  name: 'Clove Robotics colour tokens',
  themes: { light: 'Paper', dark: 'Ink' },
  tokens: Object.fromEntries(tokens.color.tokens.map((t) => [t.name, { ...t.value, usage: t.usage }])),
};
writeFileSync(join(root, 'public/brand/clove-colors.json'), JSON.stringify(colors, null, 2) + '\n');

// One zip: svg/, png/, the colours and the short rules.
const stage = join(root, '.brandkit');
rmSync(stage, { recursive: true, force: true });
mkdirSync(join(stage, 'clove-brand-kit/svg'), { recursive: true });
mkdirSync(join(stage, 'clove-brand-kit/png'), { recursive: true });
for (const f of svgs) copyFileSync(join(svgDir, f), join(stage, 'clove-brand-kit/svg', f));
for (const f of readdirSync(pngDir)) copyFileSync(join(pngDir, f), join(stage, 'clove-brand-kit/png', f));
copyFileSync(join(root, 'public/brand/clove-colors.json'), join(stage, 'clove-brand-kit/clove-colors.json'));
writeFileSync(join(stage, 'clove-brand-kit/README.txt'), `Clove Robotics brand kit · https://cloverobots.com/brand/

lockup   mark plus wordmark: the default logo
wordmark "Clove" alone: only where the mark is not nearby
mark     the Setpoint alone: avatars, favicons, hardware, small spaces

-ink        Ink with a Signal Orange square, for light grounds
-paper      Paper with a Signal Orange square, for dark grounds
-ink-mono, -paper-mono, -clove   one colour: one-ink print, engraving, anything under 24px

Clear space: twice the ring's thickness on every side.
Minimum size: mark 16px, lockup with a 20px mark, wordmark 28px tall.
Do not recolour, rotate, stretch, outline or add effects. Never retype "Clove" in a font.

Type: Instrument Sans (400, 500, 600) and IBM Plex Mono (400, 500), both free on Google Fonts.
Press and questions: hello@cloverobots.com
`);
const zip = join(root, 'public/brand/clove-brand-kit.zip');
rmSync(zip, { force: true });
execFileSync('zip', ['-X', '-q', '-r', zip, 'clove-brand-kit'], { cwd: stage });
rmSync(stage, { recursive: true, force: true });
console.log(`${svgs.length} logos, PNGs, colours and the zip written`);
