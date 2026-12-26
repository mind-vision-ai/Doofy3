import { html } from '../../core/html.js';
import { t, language } from '../../core/i18n.js';
import { formatDay } from '../../core/dates.js';
import { goalState, weekDays } from '../../domain/goals.js';
import { goalRow } from '../../components/goal-row.js';
import { icons } from '../../components/icons.js';

const IDEAS = [
  { id: 'speak', domain: 'communication', universe: 'mind' },
  { id: 'read', domain: 'organization', universe: 'mind' },
  { id: 'project', domain: 'project', universe: 'vision' },
];
// Ordre de construction. Ces lignes sont du texte : rien n'est cliquable avant d'exister.
const SOON = [['mind', 'mind'], ['speak', 'mind'], ['business', 'vision'], ['projects', 'vision'], ['bridge', ''], ['voice', ''], ['ai', '']];

function week(goals, checkins, today) {
  const days = weekDays(goals, checkins, today);
  const short = (day) => formatDay(day, language(), { weekday: 'short' }).replace('.', '');
  const empty = days.every((d) => d.marks.length === 0);
  return html`<section class="week" aria-labelledby="week-title"><div class="week-head"><h2 id="week-title">${t('home.week')}</h2>
      <p class="legend"><span class="mind">${t('home.legendMind')}</span><span class="vision">${t('home.legendVision')}</span></p></div>
    <ol>${days.map((d) => html`<li class="${d.today ? 'today' : ''} ${d.future ? 'future' : ''}">
      <span class="visually-hidden">${t('home.day', { day: formatDay(d.day, language(), { weekday: 'long' }), count: t('checkins', { count: d.marks.length }) })}</span>
      <span class="marks" aria-hidden="true">${d.marks.slice(0, 6).map((u) => html`<i class="${u}"></i>`)}</span>
      <span class="day" aria-hidden="true"><small>${short(d.day)}</small>${Number(d.day.slice(8))}</span></li>`)}</ol>
    ${empty && html`<p class="hint">${t('home.weekEmpty')}</p>`}</section>`;
}

function home({ repo, today }) {
  const checkins = repo.list('checkins');
  const goals = repo.list('goals').sort((a, b) => a.createdAt - b.createdAt);
  const active = goals.filter((g) => g.status === 'active');
  const name = repo.get('profile', 'main')?.name;
  const states = active.map((g) => [g, goalState(g, checkins, today)]);
  return {
    title: t('nav.home'),
    body: html`<header class="page-head"><div><p class="date">${formatDay(today, language(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 tabindex="-1">${name ? t('home.helloName', { name }) : t('home.hello')}</h1></div>
        ${goals.length > 0 && html`<button type="button" class="button" data-action="goals.new">${icons.plus}${t('goals.new')}</button>`}</header>
      ${goals.length === 0 ? html`<section class="welcome"><h2>${t('home.welcomeTitle')}</h2><p>${t('home.welcomeText')}</p>
          <div class="ideas">${IDEAS.map((i) => html`<button type="button" class="${i.universe}" data-action="goals.new" data-idea="${i.id}" data-domain="${i.domain}">
            <strong>${t(`idea.${i.id}`)}</strong><span>${t(`idea.${i.id}Why`)}</span></button>`)}</div>
          <button type="button" class="button" data-action="goals.new">${t('home.ownGoal')}</button></section>`
        : html`${week(goals, checkins, today)}
          <section><h2>${t('home.today')}</h2>${active.length === 0 ? html`<p class="empty">${t('goals.empty')}</p>`
            : html`${states.every(([, s]) => s.doneToday) && html`<p class="all-done">${icons.check}${t('home.nothing')}</p>`}
              <ul class="goal-list">${states.map(([g, s]) => goalRow(g, s))}</ul>`}</section>`}
      <section class="soon"><h2>${t('home.soon')}</h2><p>${t('home.soonIntro')}</p>
        <ol>${SOON.map(([id, universe]) => html`<li class="${universe}"><strong>${t(`soon.${id}`)}</strong><span>${t(`soon.${id}Text`)}</span></li>`)}</ol></section>`,
  };
}

export default { routes: { home }, actions: {} };
