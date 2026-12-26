// Capacités de l'appareil : stockage, installation, mise à jour, fichiers.

let installEvent = null;
const watchers = new Set();
const changed = () => watchers.forEach((w) => w());

export const watchDevice = (watcher) => watchers.add(watcher);
export const canInstall = () => installEvent !== null;
export const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export async function install() {
  const event = installEvent;
  if (!event) return;
  installEvent = null;
  await event.prompt();
  changed();
}

export function listenInstall() {
  addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); installEvent = event; changed(); });
  addEventListener('appinstalled', () => { installEvent = null; changed(); });
}

/** Demande au navigateur de ne pas effacer les données. Il peut refuser. */
export async function protectStorage() {
  try { return (await navigator.storage?.persist?.()) ?? false; } catch { return false; }
}

export async function storageStatus() {
  try {
    const [estimate, persisted] = await Promise.all([navigator.storage.estimate(), navigator.storage.persisted()]);
    return { used: estimate.usage ?? null, quota: estimate.quota ?? null, persisted };
  } catch { return { used: null, quota: null, persisted: false }; }
}

/** Installe le service worker et signale une nouvelle version prête. */
export async function registerWorker(onUpdate) {
  if (!('serviceWorker' in navigator)) return;
  // La toute première prise de contrôle suit l'installation : elle ne demande pas de recharger.
  let controlled = Boolean(navigator.serviceWorker.controller);
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!controlled) { controlled = true; return; }
    if (reloading) return;
    reloading = true;
    location.reload();
  });
  try {
    const registration = await navigator.serviceWorker.register('service-worker.js', { updateViaCache: 'none' });
    const announce = () => {
      if (registration.waiting && navigator.serviceWorker.controller) {
        onUpdate(() => registration.waiting?.postMessage('activate'));
      }
    };
    announce();
    registration.addEventListener('updatefound', () => {
      registration.installing?.addEventListener('statechange', announce);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration.update().catch(() => {});
    });
  } catch (error) {
    console.warn('Mode hors connexion indisponible', error);
  }
}

export function downloadFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
