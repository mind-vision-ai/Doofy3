import fr from '../content/fr.js';
import en from '../content/en.js';

const DICTIONARIES = { fr, en };
export const LANGUAGES = Object.keys(DICTIONARIES);
let current = 'fr';

export function detectLanguage(preferred = globalThis.navigator?.language ?? 'fr') {
  const short = preferred.slice(0, 2).toLowerCase();
  return LANGUAGES.includes(short) ? short : 'fr';
}

export function setLanguage(lang) {
  current = LANGUAGES.includes(lang) ? lang : 'fr';
  if (globalThis.document) document.documentElement.lang = current;
}

export const language = () => current;

/** Traduit une clé. Une valeur { one, other } s'accorde avec params.count. */
export function t(key, params = {}) {
  let text = DICTIONARIES[current][key];
  if (text === undefined) {
    console.error(`Traduction manquante : ${key} (${current})`);
    return key;
  }
  if (typeof text === 'object') {
    text = text[new Intl.PluralRules(current).select(params.count)] ?? text.other;
  }
  return text.replace(/\{(\w+)\}/g, (_, name) =>
    typeof params[name] === 'number' ? formatNumber(params[name]) : String(params[name] ?? ''));
}

export const formatNumber = (n) => new Intl.NumberFormat(current, { maximumFractionDigits: 2 }).format(n);
