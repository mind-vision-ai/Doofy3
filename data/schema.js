import { isDay } from '../core/dates.js';

// Version de la structure IndexedDB. Toute évolution ajoute une étape dans data/db.js.
export const DB_VERSION = 1;

export const DOMAINS = ['confidence', 'communication', 'social', 'emotional', 'organization', 'project', 'business'];
export const VISION_DOMAINS = ['project', 'business'];

const text = (max, { required = false } = {}) => (value) => {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') return undefined;
  const clean = value.trim();
  return clean.length > max || (required && !clean) ? undefined : clean;
};
const number = ({ min = -1e12, max = 1e12, integer = false, optional = false } = {}) => (value) => {
  if (optional && (value === null || value === undefined)) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) return undefined;
  return integer && !Number.isInteger(value) ? undefined : value;
};
const oneOf = (list) => (value) => (list.includes(value) ? value : undefined);
const day = ({ optional = false } = {}) => (value) =>
  (optional && !value ? null : isDay(value) ? value : undefined);
const timestamp = ({ optional = false } = {}) => (value) =>
  (optional && (value === null || value === undefined) ? null
    : typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined);
const id = (value) => (typeof value === 'string' && /^[\w:.-]{1,120}$/.test(value) ? value : undefined);

// Chaque règle renvoie la valeur nettoyée, ou undefined si elle est refusée.
const COMMON = {
  id, createdAt: timestamp(), updatedAt: timestamp(), deletedAt: timestamp({ optional: true }),
};

export const STORES = {
  profile: { name: text(60) },
  settings: {
    theme: oneOf(['system', 'light', 'dark']),
    language: oneOf(['fr', 'en']),
    lastExportAt: timestamp({ optional: true }),
  },
  goals: {
    title: text(120, { required: true }),
    why: text(500),
    domain: oneOf(DOMAINS),
    kind: oneOf(['habit', 'measure']),
    perWeek: number({ min: 1, max: 7, integer: true, optional: true }),
    start: number({ optional: true }),
    target: number({ optional: true }),
    unit: text(20),
    deadline: day({ optional: true }),
    status: oneOf(['active', 'done']),
    doneOn: day({ optional: true }),
  },
  checkins: {
    goalId: id,
    day: day(),
    value: number({ optional: true }),
    note: text(500),
  },
};

const RULES = {
  goals: (goal) => (goal.kind === 'habit'
    ? (goal.perWeek === null ? 'perWeek' : null)
    : goal.start === null ? 'start' : goal.target === null || goal.target === goal.start ? 'target' : null),
};

/** Valide un élément. Les champs inconnus sont écartés. */
export function validate(store, input) {
  if (!Object.hasOwn(STORES, store)) return { ok: false, field: 'store' };
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, field: 'record' };
  const value = {};
  for (const [field, check] of Object.entries({ ...COMMON, ...STORES[store] })) {
    const clean = check(input[field]);
    if (clean === undefined) return { ok: false, field };
    value[field] = clean;
  }
  const broken = RULES[store]?.(value);
  return broken ? { ok: false, field: broken } : { ok: true, value };
}
