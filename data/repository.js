import { STORES, validate } from './schema.js';

export class ValidationError extends Error {
  constructor(store, field) {
    super(`Donnée refusée : ${store}.${field}`);
    this.store = store;
    this.field = field;
  }
}

/**
 * Accès unique aux données. Lecture immédiate en mémoire, écriture d'abord sur l'appareil.
 * Une suppression pose une date (deletedAt) : elle s'annule et se synchronisera en phase 5.
 */
export async function createRepository(db, { now = () => Date.now(), newId = () => crypto.randomUUID() } = {}) {
  let cache = {};
  const listeners = new Set();
  const notify = (origin) => listeners.forEach((listener) => listener(origin));

  async function reload(origin) {
    const all = await db.readAll();
    cache = Object.fromEntries(Object.keys(STORES).map((s) => [s, new Map((all[s] ?? []).map((r) => [r.id, r]))]));
    if (origin) notify(origin);
  }

  async function save(store, input) {
    const previous = cache[store].get(input.id);
    const time = now();
    const result = validate(store, {
      deletedAt: null, ...previous, ...input,
      id: input.id ?? newId(),
      createdAt: previous?.createdAt ?? time,
      // Toujours croissant, même si l'horloge de l'appareil recule.
      updatedAt: Math.max(time, (previous?.updatedAt ?? 0) + 1),
    });
    if (!result.ok) throw new ValidationError(store, result.field);
    await db.write({ [store]: [result.value] });
    cache[store].set(result.value.id, result.value);
    notify('local');
    return result.value;
  }

  await reload();
  return {
    persistent: db.persistent,
    onChange: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
    reload: () => reload('remote'),
    list: (store) => [...cache[store].values()].filter((r) => r.deletedAt === null),
    get: (store, id) => {
      const record = cache[store].get(id);
      return record && record.deletedAt === null ? record : null;
    },
    raw: () => Object.fromEntries(Object.entries(cache).map(([s, map]) => [s, [...map.values()]])),
    save,
    remove: (store, id) => save(store, { id, deletedAt: now() }),
    restore: (store, id) => save(store, { id, deletedAt: null }),
    /** Écrit un lot déjà validé (import), en une seule transaction. */
    async apply(changes, options) {
      await db.write(changes, options);
      await reload('local');
    },
    async eraseAll() {
      await db.write({}, { replace: true });
      await reload('local');
    },
  };
}
