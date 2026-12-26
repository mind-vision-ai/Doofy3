import { html, render } from '../../core/html.js';
import { t } from '../../core/i18n.js';

const PAGES = ['home', 'goals', 'progress', 'preferences', 'costs'];
export const normalize = (text) => String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Tous les mots doivent être présents, sans tenir compte des accents ni des majuscules. */
export function matcher(query) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return (...texts) => {
    const all = normalize(texts.join(' '));
    return words.length > 0 && words.every((w) => all.includes(w));
  };
}

let query = '';

function results(ctx) {
  if (!query.trim()) return html`<p class="hint">${t('search.hint')}</p>`;
  const matches = matcher(query);
  const groups = [
    { group: t('search.pages'), items: PAGES.filter((p) => matches(t(`nav.${p}`))).map((p) => ({ href: `#${p}`, title: t(`nav.${p}`) })) },
    ...ctx.modules.flatMap((m) => m.search?.(ctx, matches) ?? []),
  ].filter((g) => g.items.length);
  if (!groups.length) return html`<p class="empty">${t('search.none', { query: query.trim() })}</p>`;
  return groups.map((g) => html`<section><h2>${g.group}</h2><ul class="results">${g.items.slice(0, 30).map((i) =>
    html`<li><a href="${i.href}"><strong>${i.title}</strong>${i.text && html`<span>${i.text}</span>`}</a></li>`)}</ul></section>`);
}

const search = (ctx) => ({
  title: t('search.title'), focus: '#search-input',
  body: html`<h1 class="visually-hidden" tabindex="-1">${t('search.title')}</h1>
    <div class="search-field"><label for="search-input">${t('search.label')}</label>
      <input id="search-input" type="search" value="${query}" autocomplete="off" enterkeyhint="search" data-input="search.type"></div>
    <div id="search-results" aria-live="polite">${results(ctx)}</div>`,
});

export default {
  routes: { search },
  actions: {
    'search.type': (ctx, el) => {
      query = el.value;
      render(document.getElementById('search-results'), html`${results(ctx)}`);
    },
  },
};
