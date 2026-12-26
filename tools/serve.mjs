// Serveur local pour le développement et les tests. Le site publié n'en a pas besoin.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';

const ROOT = process.env.SITE_ROOT ?? join(import.meta.dirname, '..');
const BASE = '/mind-vision-ai/'; // même sous-dossier que sur GitHub Pages
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const port = Number(process.env.PORT ?? 4173);

createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  if (!path.startsWith(BASE)) return response.writeHead(302, { location: BASE }).end();
  const file = normalize(join(ROOT, path.slice(BASE.length) || 'index.html'));
  if (!file.startsWith(ROOT + sep)) return response.writeHead(403).end();
  try {
    const body = await readFile(file);
    response.writeHead(200, { 'content-type': `${TYPES[extname(file)] ?? 'application/octet-stream'}; charset=utf-8`, 'cache-control': 'no-cache' }).end(body);
  } catch { response.writeHead(404).end('Introuvable'); }
}).listen(port, () => console.log(`http://localhost:${port}${BASE}`));
