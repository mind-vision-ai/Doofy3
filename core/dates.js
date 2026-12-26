// Les jours sont des chaînes locales AAAA-MM-JJ : aucun décalage de fuseau horaire.

export function dayOf(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const toUtc = (day) => {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

export const isDay = (value) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(toUtc(value)) && new Date(toUtc(value)).toISOString().slice(0, 10) === value;

export const addDays = (day, count) => new Date(toUtc(day) + count * 864e5).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((toUtc(to) - toUtc(from)) / 864e5);

/** Lundi de la semaine qui contient ce jour. */
export const weekStart = (day) => addDays(day, -((new Date(toUtc(day)).getUTCDay() + 6) % 7));

export const formatDay = (day, lang, options = { day: 'numeric', month: 'long' }) =>
  new Intl.DateTimeFormat(lang, { ...options, timeZone: 'UTC' }).format(toUtc(day));
