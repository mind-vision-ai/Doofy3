import { DB_VERSION, STORES, validate } from './schema.js';

const APP_ID = 'mind-vision-ai';
export const MAX_IMPORT_BYTES = 20 * 1024 * 1024;

export class BackupError extends Error {
  constructor(code) { super(code); this.code = code; }
}

export function buildBackup(repo, now = Date.now()) {
  return JSON.stringify({
    app: APP_ID, schemaVersion: DB_VERSION, exportedAt: new Date(now).toISOString(), data: repo.raw(),
  }, null, 2);
}

/** Lit et contrôle un fichier. Rien n'est écrit tant que l'utilisateur n'a pas confirmé. */
export function readBackup(text) {
  let file;
  try { file = JSON.parse(text); } catch { throw new BackupError('notJson'); }
  if (file?.app !== APP_ID || !file.data || typeof file.data !== 'object') throw new BackupError('notBackup');
  if (!Number.isInteger(file.schemaVersion)) throw new BackupError('notBackup');
  if (file.schemaVersion > DB_VERSION) throw new BackupError('tooRecent');

  const data = {};
  let rejected = 0;
  for (const store of Object.keys(STORES)) {
    const byId = new Map();
    const list = Array.isArray(file.data[store]) ? file.data[store] : [];
    for (const item of list) {
      const result = validate(store, item);
      if (result.ok) byId.set(result.value.id, result.value); else rejected += 1;
    }
    data[store] = [...byId.values()];
  }
  // Un relevé sans objectif, ou sans valeur pour une mesure, serait inutilisable : il est écarté et compté.
  const goals = new Map(data.goals.map((g) => [g.id, g]));
  const linked = data.checkins.filter((c) => goals.has(c.goalId) && (goals.get(c.goalId).kind === 'habit' || c.value !== null));
  rejected += data.checkins.length - linked.length;
  data.checkins = linked;

  const alive = (r) => r.deletedAt === null;
  return {
    data, rejected,
    exportedAt: Number.isNaN(Date.parse(file.exportedAt)) ? null : Date.parse(file.exportedAt),
    counts: { goals: data.goals.filter(alive).length, checkins: data.checkins.filter((c) => alive(c) && alive(goals.get(c.goalId))).length },
  };
}

/** merge garde la version la plus récente de chaque élément ; replace efface d'abord l'appareil. */
export async function applyBackup(repo, backup, mode) {
  if (mode === 'replace') return repo.apply(backup.data, { replace: true });
  const current = repo.raw();
  const changes = {};
  for (const [store, records] of Object.entries(backup.data)) {
    const known = new Map(current[store].map((r) => [r.id, r]));
    const newer = records.filter((r) => !known.has(r.id) || r.updatedAt > known.get(r.id).updatedAt);
    if (newer.length) changes[store] = newer;
  }
  if (Object.keys(changes).length) await repo.apply(changes);
}
