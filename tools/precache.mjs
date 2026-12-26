// Met à jour la liste des fichiers hors connexion et leur empreinte. --check : vérifie sans écrire.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const FOLDERS = ['assets', 'components', 'content', 'core', 'data', 'domain', 'modules', 'services', 'styles'];
const files = ['index.html', 'manifest.json', ...FOLDERS.flatMap((folder) =>
  readdirSync(join(ROOT, folder), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('LICENSE'))
    .map((e) => relative(ROOT, join(e.parentPath, e.name)).replaceAll('\\', '/')))].sort();

const target = join(ROOT, 'service-worker.js');
const source = readFileSync(target, 'utf8');
const block = /\/\* precache:start \*\/[\s\S]*\/\* precache:end \*\//;
const hash = createHash('sha256');
for (const file of files) hash.update(file).update(readFileSync(join(ROOT, file)));
hash.update(source.replace(block, ''));

const list = ['./', ...files.filter((f) => f !== 'index.html')].map((f) => `  '${f}',`).join('\n');
const next = source.replace(block, `/* precache:start */\nconst VERSION = '${hash.digest('hex').slice(0, 12)}';\nconst FILES = [\n${list}\n];\n/* precache:end */`);

if (process.argv.includes('--check')) {
  if (next !== source) { console.error('service-worker.js n’est pas à jour. Lancez : npm run precache'); process.exit(1); }
} else { writeFileSync(target, next); console.log(`${files.length} fichiers hors connexion`); }
