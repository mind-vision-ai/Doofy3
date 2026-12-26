// Fonctionnement hors connexion. Le bloc ci-dessous est produit par : npm run precache
/* precache:start */
const VERSION = '58e7e1206b90';
const FILES = [
  './',
  'assets/fonts/instrument-sans.woff2',
  'assets/icons/icon-180.png',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/icon.svg',
  'components/charts.js',
  'components/feedback.js',
  'components/goal-row.js',
  'components/icons.js',
  'content/en.js',
  'content/fr.js',
  'core/app.js',
  'core/dates.js',
  'core/html.js',
  'core/i18n.js',
  'core/router.js',
  'core/theme-boot.js',
  'core/version.js',
  'data/backup.js',
  'data/db.js',
  'data/repository.js',
  'data/schema.js',
  'domain/goals.js',
  'manifest.json',
  'modules/costs/index.js',
  'modules/dashboard/index.js',
  'modules/goals/form.js',
  'modules/goals/index.js',
  'modules/preferences/index.js',
  'modules/progress/index.js',
  'modules/registry.js',
  'modules/search/index.js',
  'services/cost/policy.js',
  'services/device.js',
  'styles/base.css',
  'styles/components.css',
  'styles/tokens.css',
  'styles/views.css',
];
/* precache:end */

const PREFIX = 'mind-vision-ai-';
const CACHE = PREFIX + VERSION;

self.addEventListener('install', (event) => {
  // cache: 'reload' évite de reprendre une ancienne copie gardée par le navigateur.
  event.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  // Ne supprime que les caches de cette application : l'adresse peut être partagée avec d'autres sites.
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (event) => { if (event.data === 'activate') self.skipWaiting(); });

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
    return cached ?? fetch(request);
  })());
});
