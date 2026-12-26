import { html, render } from './html.js';
import { t, setLanguage, detectLanguage, language } from './i18n.js';
import { dayOf } from './dates.js';
import { parseHash } from './router.js';
import { openIndexedDb, createMemoryDb } from '../data/db.js';
import { createRepository } from '../data/repository.js';
import { modules } from '../modules/registry.js';
import { icons, logo } from '../components/icons.js';
import { closeDialog, toast } from '../components/feedback.js';
import * as device from '../services/device.js';

const routes = Object.assign({}, ...modules.map((m) => m.routes));
const actions = Object.assign({ 'dialog.close': closeDialog }, ...modules.map((m) => m.actions));
const NAV = ['home', 'goals', 'progress', 'preferences'];
const BACKUP_REMINDER_MS = 14 * 864e5;
const DEFAULTS = { theme: 'system', language: detectLanguage(), lastExportAt: null };

let repo;
let channel;
let route = null;

const settings = () => ({ ...DEFAULTS, ...repo.get('settings', 'main') });
const saveSettings = async (changes) => {
  const { theme, language: lang, lastExportAt } = { ...settings(), ...changes };
  await repo.save('settings', { id: 'main', theme, language: lang, lastExportAt });
  applySettings();
};

function applySettings() {
  const { theme, language: lang } = settings();
  setLanguage(lang);
  const root = document.documentElement;
  if (theme === 'system') delete root.dataset.theme; else root.dataset.theme = theme;
  try { localStorage.setItem('mva-theme', theme); } catch { /* le thème sera appliqué un instant plus tard */ }
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--ground').trim();
  show();
}

const navigate = (name) => { location.hash = name; };
const context = () => ({
  repo, modules, settings, saveSettings, applySettings, navigate, refresh: () => show(), params: { id: route?.id }, today: dayOf(new Date()),
  // Premier objectif créé : c'est le moment utile pour demander un stockage durable.
  onFirstData: () => { if (repo.list('goals').length === 1) device.protectStorage(); },
});

function notice() {
  if (!repo.persistent) return html`<p class="notice warning">${t('notice.memory')}</p>`;
  const goals = repo.list('goals');
  if (!goals.length || route.name !== 'home') return '';
  const since = settings().lastExportAt ?? Math.min(...goals.map((g) => g.createdAt));
  return Date.now() - since > BACKUP_REMINDER_MS && html`<p class="notice">${t('notice.backup')}
    <button type="button" class="link" data-action="prefs.export">${t('notice.backupAction')}</button></p>`;
}

function shell() {
  const current = route.name.startsWith('goal') ? 'goals' : route.name === 'costs' ? 'preferences' : route.name;
  const link = (name) => html`<a href="#${name}" ${current === name && html`aria-current="page"`}>${icons[name]}<span>${t(`nav.${name}`)}</span></a>`;
  return html`<a class="skip" href="#main" data-action="app.skip">${t('skip')}</a>
    <header class="bar"><a class="brand" href="#home">${logo}<span>MIND &amp; VISION AI</span></a>
      <a class="icon-button search-link" href="#search" aria-label="${t('nav.search')}" ${current === 'search' && html`aria-current="page"`}>${icons.search}<span>${t('nav.search')}</span></a></header>
    <nav aria-label="${t('nav.label')}">${NAV.map(link)}</nav>
    <main id="main" tabindex="-1"></main>`;
}

let shellKey = '';
function show({ moved = false } = {}) {
  if (!route) return;
  const app = document.getElementById('app');
  const key = `${route.name}|${language()}`;
  if (key !== shellKey) { render(app, shell()); shellKey = key; }
  const active = document.activeElement;
  const main = document.getElementById('main');
  // Après une action, le focus revient sur le même bouton une fois la page redessinée.
  const marker = !moved && main.contains(active) && (active.id ? `#${CSS.escape(active.id)}`
    : active.dataset.action ? `[data-action="${active.dataset.action}"]${active.dataset.id ? `[data-id="${CSS.escape(active.dataset.id)}"]` : ''}`
      : active.name && active.value ? `[name="${active.name}"][value="${CSS.escape(active.value)}"]` : '');
  const view = routes[route.name](context());
  render(main, html`${notice()}${view.body}`);
  document.title = `${view.title} · MIND & VISION AI`;
  view.after?.().catch(report);
  if (moved) {
    scrollTo(0, 0);
    main.querySelector(view.focus ?? 'h1')?.focus({ preventScroll: true });
  } else if (marker) main.querySelector(marker)?.focus({ preventScroll: true });
}

function follow(first) {
  if (location.hash === '#main') return;
  route = parseHash(location.hash, routes);
  if (route.unknown) history.replaceState(null, '', '#home');
  closeDialog();
  show({ moved: !first });
}

function report(error) {
  console.error(error);
  const storage = error?.name === 'QuotaExceededError' || error?.name === 'InvalidStateError' || error?.name === 'AbortError';
  toast(t(storage ? 'error.save' : 'error.unexpected'));
}

async function run(name, element, event) {
  if (!Object.hasOwn(actions, name)) throw new Error(`Action inconnue : ${name}`);
  await actions[name](context(), element, event);
}

function listen() {
  actions['app.skip'] = (_, __, event) => { event.preventDefault(); document.getElementById('main').focus(); };
  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (el) run(el.dataset.action, el, event).catch(report);
  });
  document.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.target;
    if (form.dataset.busy) return;
    form.dataset.busy = '1';
    try { await run(form.dataset.submit, form, event); } catch (error) { report(error); } finally { delete form.dataset.busy; }
  });
  // Texte : à chaque frappe. Choix et fichiers : au changement.
  document.addEventListener('input', (event) => {
    if (event.target.dataset.input && event.target.type === 'search') run(event.target.dataset.input, event.target, event).catch(report);
  });
  document.addEventListener('change', (event) => {
    if (event.target.dataset.input && event.target.type !== 'search') run(event.target.dataset.input, event.target, event).catch(report);
  });
  addEventListener('hashchange', () => follow(false));
  addEventListener('error', (event) => report(event.error));
  addEventListener('unhandledrejection', (event) => report(event.reason));

  // Au retour sur l'application, le jour a pu changer.
  let day = dayOf(new Date());
  document.addEventListener('visibilitychange', () => {
    const now = dayOf(new Date());
    if (document.visibilityState === 'visible' && now !== day) { day = now; show(); }
  });
  device.watchDevice(() => { if (route?.name === 'preferences') show(); });
}

async function start() {
  setLanguage(DEFAULTS.language);
  device.listenInstall();
  let db;
  try {
    db = await openIndexedDb({
      onOutdated: () => toast(t('update.otherTab'), { label: t('update.reload'), action: () => location.reload(), sticky: true }),
    });
  } catch (error) {
    console.warn('Stockage local indisponible', error);
    db = createMemoryDb();
  }
  repo = await createRepository(db);
  // Prévenir les autres onglets ouverts, et suivre leurs changements.
  if (db.persistent && 'BroadcastChannel' in globalThis) {
    channel = new BroadcastChannel('mind-vision-ai');
    channel.onmessage = () => repo.reload().catch(report);
  }
  repo.onChange((origin) => {
    if (origin === 'local') { channel?.postMessage('changed'); show(); } else applySettings();
  });
  listen();
  route = parseHash(location.hash, routes);
  applySettings();
  device.registerWorker((activate) => toast(t('update.ready'), { label: t('update.apply'), action: activate, sticky: true }));
}

start().catch(report);
