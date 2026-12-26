import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import fr from '../../content/fr.js';
import en from '../../content/en.js';

const ROOT = join(import.meta.dirname, '../..');
const read = (file) => readFileSync(join(ROOT, file), 'utf8');
const code = ['core', 'components', 'content', 'data', 'domain', 'modules', 'services'].flatMap((folder) =>
  readdirSync(join(ROOT, folder), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => `${folder}/${f}`));

test('innerHTML et équivalents réservés à core/html.js', () => {
  const found = code.filter((f) => /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/.test(read(f)));
  assert.deepEqual(found, ['core/html.js']);
});
test('un module n’en importe pas un autre', () => {
  for (const file of code.filter((f) => f.startsWith('modules/') && f !== 'modules/registry.js')) {
    const own = file.split('/')[1];
    for (const [, path] of read(file).matchAll(/from '([^']+)'/g)) {
      const resolved = join('/', file, '..', path).slice(1);
      assert.ok(!resolved.startsWith('modules/') || resolved.startsWith(`modules/${own}/`), `${file} importe ${resolved}`);
    }
  }
});
test('aucune adresse externe, aucune clé, aucun style intégré', () => {
  for (const file of [...code, 'index.html', 'service-worker.js', ...readdirSync(join(ROOT, 'styles')).map((f) => `styles/${f}`)]) {
    const text = read(file);
    assert.doesNotMatch(text, /https?:\/\/(?!www\.w3\.org)/, file);
    assert.doesNotMatch(text, /AIza[\w-]{30}|sk-[\w-]{20}|api[_-]?key\s*[:=]/i, file);
    if (file.endsWith('.js') || file.endsWith('.html')) assert.doesNotMatch(text, / style="| on(click|load|error)="/, file);
  }
});
test('la politique de sécurité interdit tout autre site', () => {
  const csp = read('index.html').match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /connect-src 'self'(;|$)/);
  assert.doesNotMatch(csp, /unsafe|\*|https?:/);
});
test('français et anglais : mêmes clés, mêmes variables', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(fr).sort());
  const vars = (v) => [...new Set(JSON.stringify(v).match(/\{\w+\}/g) ?? [])].sort();
  for (const key of Object.keys(fr)) assert.deepEqual(vars(en[key]), vars(fr[key]), key);
});
test('toutes les traductions demandées existent', () => {
  for (const file of code) for (const [, key] of read(file).matchAll(/\bt\('([^']+)'/g)) assert.ok(key in fr, `${file} : ${key}`);
});
test('même numéro de version partout', () => {
  const { version } = JSON.parse(read('package.json'));
  assert.ok(read('core/version.js').includes(`'${version}'`));
  assert.ok(read('CHANGELOG.md').includes(`## ${version}`));
});
test('liste hors connexion à jour', () => { execFileSync('node', ['tools/precache.mjs', '--check'], { cwd: ROOT }); });
