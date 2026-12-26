import { DB_VERSION, STORES } from './schema.js';

const DB_NAME = 'mind-vision-ai';

// Une étape par version. Ne jamais modifier une étape publiée : en ajouter une.
const MIGRATIONS = {
  1: (db) => {
    for (const store of ['profile', 'settings', 'goals', 'checkins']) db.createObjectStore(store, { keyPath: 'id' });
  },
};

const done = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
const finished = (tx) => new Promise((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('Transaction annulée'));
});

export async function openIndexedDb({ onOutdated, factory = globalThis.indexedDB } = {}) {
  if (!factory) throw new Error('IndexedDB indisponible');
  const request = factory.open(DB_NAME, DB_VERSION);
  request.onupgradeneeded = (event) => {
    for (let v = event.oldVersion + 1; v <= DB_VERSION; v += 1) MIGRATIONS[v](request.result, request.transaction);
  };
  const db = await done(request);
  // Un autre onglet a une version plus récente : libérer la base et prévenir.
  db.onversionchange = () => { db.close(); onOutdated?.(); };

  return {
    persistent: true,
    async readAll() {
      const names = Object.keys(STORES);
      const tx = db.transaction(names, 'readonly');
      const lists = await Promise.all(names.map((name) => done(tx.objectStore(name).getAll())));
      return Object.fromEntries(names.map((name, i) => [name, lists[i]]));
    },
    /** Écrit tout ou rien. replace vide d'abord les collections. */
    async write(changes, { replace = false } = {}) {
      const tx = db.transaction(replace ? Object.keys(STORES) : Object.keys(changes), 'readwrite');
      const end = finished(tx);
      if (replace) for (const name of Object.keys(STORES)) tx.objectStore(name).clear();
      for (const [name, records] of Object.entries(changes)) {
        for (const record of records) tx.objectStore(name).put(record);
      }
      await end;
    },
  };
}

/** Repli si le navigateur refuse IndexedDB : l'interface prévient que rien n'est conservé. */
export function createMemoryDb(initial = {}) {
  const maps = Object.fromEntries(Object.keys(STORES).map((name) =>
    [name, new Map((initial[name] ?? []).map((r) => [r.id, r]))]));
  return {
    persistent: false,
    async readAll() {
      return Object.fromEntries(Object.entries(maps).map(([name, map]) => [name, [...map.values()]]));
    },
    async write(changes, { replace = false } = {}) {
      if (replace) for (const map of Object.values(maps)) map.clear();
      for (const [name, records] of Object.entries(changes)) for (const r of records) maps[name].set(r.id, r);
    },
  };
}
