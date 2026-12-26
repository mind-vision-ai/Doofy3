// Produit les icônes PNG à partir de assets/icons/icon.svg.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const folder = join(import.meta.dirname, '../assets/icons');
const svg = readFileSync(join(folder, 'icon.svg'), 'utf8');
const square = svg.replace(' rx="112"', '');
const browser = await chromium.launch();
for (const [name, size, source] of [['icon-192', 192, svg], ['icon-512', 512, svg], ['icon-180', 180, square], ['icon-maskable-512', 512, square]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${source}`);
  await page.screenshot({ path: join(folder, `${name}.png`), omitBackground: true });
}
await browser.close();
