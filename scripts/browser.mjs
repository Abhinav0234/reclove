// Playwright's Chromium for the scripts here. The site does not depend on Playwright: point PLAYWRIGHT_FROM at any
// folder that has it installed, and CHROMIUM at a browser binary (SwiftShader draws WebGL without a GPU).
import { createRequire } from 'node:module';
import { join } from 'node:path';

export async function launch() {
  const from = process.env.PLAYWRIGHT_FROM;
  const { chromium } = from ? createRequire(join(from, 'package.json'))('playwright') : await import('playwright');
  return chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  });
}
