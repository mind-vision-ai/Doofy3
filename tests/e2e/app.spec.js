import { test as base, expect } from '@playwright/test';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

// Toute erreur de console, de sécurité ou de page fait échouer le test.
const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('request', (r) => { if (!/^(http:\/\/localhost:\d+|blob:|data:)/.test(r.url())) errors.push(`Requête externe ${r.url()}`); });
    await use(page);
    expect(errors).toEqual([]);
  },
});

const addHabit = async (page, title) => {
  await page.goto('./#goals');
  await page.getByRole('button', { name: 'Nouvel objectif' }).first().click();
  await page.locator('#f-title').fill(title);
  await page.getByRole('button', { name: 'Créer l’objectif' }).or(page.getByRole('button', { name: "Créer l'objectif" })).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
};
const tick = (page, title) => page.getByRole('button', { name: new RegExp(`: ${title}`) });

test('créer une habitude, la noter, recharger', async ({ page }) => {
  await addHabit(page, 'Parler en public');
  await tick(page, 'Parler').click();
  await expect(tick(page, 'Parler')).toHaveAttribute('aria-pressed', 'true');
  await expect(tick(page, 'Parler')).toBeFocused();
  await page.reload();
  await expect(tick(page, 'Parler')).toHaveAttribute('aria-pressed', 'true');
  await tick(page, 'Parler').click();
  await expect(tick(page, 'Parler')).toHaveAttribute('aria-pressed', 'false');
});

test('mesure : erreurs, valeur décimale, objectif atteint, réouverture', async ({ page }) => {
  await page.goto('./#goals');
  await page.getByRole('button', { name: 'Nouvel objectif' }).first().click();
  await page.locator('[value=measure]').check();
  await page.locator('form button:not([type])').click();
  await expect(page.locator('#e-title')).toBeVisible();
  await expect(page.locator('#f-title')).toBeFocused();
  await page.locator('#f-title').fill('Clients');
  await page.locator('#f-start').fill('0');
  await page.locator('#f-target').fill('0');
  await page.locator('form button:not([type])').click();
  await expect(page.locator('#e-target')).toBeVisible();
  await page.locator('#f-target').fill('10');
  await page.locator('form button:not([type])').click();
  await page.getByRole('link', { name: 'Clients' }).click();
  for (const value of ['2,5', '10']) {
    await page.locator('.actions [data-action="goals.record"]').click();
    await page.locator('#f-value').fill(value);
    await page.locator('form button:not([type])').click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await expect(page.locator('.entries li')).toHaveCount(2);
  await page.locator('.toast-action').click();
  await expect(page.locator('[data-action="goals.reopen"]')).toBeVisible();
});

test('supprimer puis annuler', async ({ page }) => {
  await addHabit(page, 'Lire');
  await page.getByRole('link', { name: 'Lire' }).click();
  await page.locator('[data-action="goals.remove"]').click();
  await expect(page.locator('.goal-row')).toHaveCount(0);
  await page.locator('.toast-action').click();
  await expect(page.locator('.goal-row')).toHaveCount(1);
});

test('sauvegarder, tout effacer, importer', async ({ page }) => {
  await addHabit(page, 'Écrire');
  await tick(page, 'Écrire').click();
  await expect(tick(page, 'Écrire')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('./#preferences');
  const download = page.waitForEvent('download');
  await page.locator('[data-action="prefs.export"]').click();
  const file = await (await download).path();
  expect(JSON.parse(readFileSync(file)).data.goals).toHaveLength(1);
  await page.locator('[data-action="prefs.erase"]').click();
  await page.locator('[data-action="prefs.eraseNow"]').click();
  await page.goto('./#goals');
  await expect(page.locator('.goal-row')).toHaveCount(0);
  await page.goto('./#preferences');
  await page.locator('input[type=file]').setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: readFileSync(file) });
  await page.locator('[data-mode=replace]').click();
  await page.goto('./#goals');
  await expect(tick(page, 'Écrire')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('./#preferences');
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('non') });
  await expect(page.locator('.toast').last()).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('hors connexion : rechargement et écriture', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await addHabit(page, 'Sans réseau');
  await page.reload();
  await page.goto('./#goals');
  await expect(page.getByRole('link', { name: 'Sans réseau' })).toBeVisible();
  await context.setOffline(false);
});

test('mise à jour : proposée, appliquée, données conservées', async ({ page }) => {
  // Copie du site sur un autre port, pour y publier une nouvelle version.
  const site = mkdtempSync(join(tmpdir(), 'mva-'));
  cpSync('.', site, { recursive: true, filter: (f) => !['node_modules', '.git', 'test-results'].includes(basename(f)) });
  const server = spawn('node', ['tools/serve.mjs'], { env: { ...process.env, SITE_ROOT: site, PORT: '4199' } });
  try {
  await new Promise((resolve) => { server.stdout.once('data', resolve); });
  const url = 'http://localhost:4199/mind-vision-ai/';
  await page.goto(`${url}#goals`);
  await page.getByRole('button', { name: 'Nouvel objectif' }).first().click();
  await page.locator('#f-title').fill('Durable');
  await page.locator('form button:not([type])').click();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await page.evaluate(() => caches.open('autre-site'));
  const worker = join(site, 'service-worker.js');
  writeFileSync(worker, readFileSync(worker, 'utf8').replace(/VERSION = '\w+'/, "VERSION = 'nouvelle'"));
  await page.evaluate(async () => { (await navigator.serviceWorker.getRegistration()).update(); });
  const apply = page.getByRole('button', { name: 'Mettre à jour' });
  await apply.waitFor();
  const reloaded = page.waitForEvent('load');
  await apply.click();
  await reloaded;
  await page.waitForFunction(() => document.querySelector('.goal-row'));
  await expect(page.getByRole('link', { name: 'Durable' })).toBeVisible();
  expect((await page.evaluate(() => caches.keys())).sort()).toEqual(['autre-site', 'mind-vision-ai-nouvelle']);
  } finally { server.kill(); rmSync(site, { recursive: true, force: true }); }
});

test('deux onglets restent d’accord', async ({ page, context }) => {
  await page.goto('./#goals');
  const second = await context.newPage();
  await second.goto('./#goals');
  await addHabit(page, 'Partagé');
  await expect(second.getByRole('link', { name: 'Partagé' })).toBeVisible();
});

test('langue et thème conservés', async ({ page }) => {
  await page.goto('./#preferences');
  await page.locator('[name=language][value=en]').check({ force: true });
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.locator('[name=theme][value=dark]').check({ force: true });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings');
});

test('texte malveillant affiché comme du texte ; recherche sans accents', async ({ page }) => {
  const evil = 'Éloquence <img src=x onerror=alert(1)>';
  await addHabit(page, evil);
  await expect(page.getByRole('link', { name: evil })).toBeVisible();
  await page.goto('./#search');
  await page.locator('#search-input').pressSequentially('eloquence');
  await expect(page.locator('#search-input')).toBeFocused();
  await expect(page.locator('.results a')).toContainText([evil]);
  await expect(page.locator('main img')).toHaveCount(0);
});

for (const width of [320, 390, 768, 1280]) {
  test(`aucun débordement à ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await addHabit(page, 'Un titre très long pour vérifier que la ligne revient bien correctement à la ligne');
    for (const route of ['home', 'goals', 'progress', 'search', 'preferences', 'costs']) {
      await page.goto(`./#${route}`);
      await expect(page.locator('h1')).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), route).toBeLessThanOrEqual(0);
    }
  });
}
