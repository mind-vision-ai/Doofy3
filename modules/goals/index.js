import { html } from '../../core/html.js';
import { t, formatNumber, language } from '../../core/i18n.js';
import { formatDay } from '../../core/dates.js';
import { goalState, universeOf } from '../../domain/goals.js';
import { ValidationError } from '../../data/repository.js';
import { openDialog, closeDialog, toast } from '../../components/feedback.js';
import { goalRow, ring, amountText, deadlineText } from '../../components/goal-row.js';
import { measureLine } from '../../components/charts.js';
import { icons } from '../../components/icons.js';
import { goalForm, recordForm, readNumber, showFieldError } from './form.js';

const newButton = () => html`<button type="button" class="button" data-action="goals.new">${icons.plus}${t('goals.new')}</button>`;

function listView({ repo, today }) {
  const checkins = repo.list('checkins');
  const goals = repo.list('goals').sort((a, b) => a.createdAt - b.createdAt);
  const rows = (status) => goals.filter((g) => g.status === status).map((g) => goalRow(g, goalState(g, checkins, today)));
  const active = rows('active'), finished = rows('done');
  return {
    title: t('goals.title'),
    body: html`<header class="page-head"><h1 tabindex="-1">${t('goals.title')}</h1>${newButton()}</header>
      ${active.length ? html`<ul class="goal-list">${active}</ul>` : html`<p class="empty">${t('goals.empty')}</p>`}
      ${finished.length > 0 && html`<section><h2>${t('goals.done')}</h2><ul class="goal-list">${finished}</ul></section>`}`,
  };
}

function detailView({ repo, today, params }) {
  const goal = repo.get('goals', params.id);
  const back = html`<a class="back" href="#goals">${icons.back}${t('goals.title')}</a>`;
  if (!goal) return { title: t('goals.title'), body: html`${back}<h1 tabindex="-1">${t('goals.title')}</h1><p class="empty">${t('goal.notFound')}</p>` };
  const state = goalState(goal, repo.list('checkins'), today);
  const active = goal.status === 'active';
  // Plusieurs relevés le même jour : le graphique garde le dernier.
  const points = [...new Map(state.list.map((c) => [c.day, c])).values()];
  const button = (action, label, style = '') => html`<button type="button" class="button ${style}" data-action="goals.${action}" data-id="${goal.id}">${label}</button>`;
  return {
    title: goal.title,
    body: html`${back}<article class="${universeOf(goal)}">
      <header class="goal-head">${ring(state.ratio, goal.kind === 'habit' ? formatNumber(state.count) : '')}
        <div><p class="domain">${t(`domain.${goal.domain}`)}</p><h1 tabindex="-1">${goal.title}</h1>
          <p>${amountText(goal, state)}${goal.kind === 'measure' && html`<span>${t('goal.percent', { count: Math.round(state.ratio * 100) })}</span>`}
          ${active && state.daysLeft !== null && html`<span class="${state.late ? 'late' : ''}">${deadlineText(state)}</span>`}
          ${state.streak > 0 && html`<span>${t('goal.streak', { count: state.streak })}</span>`}
          ${!active && goal.doneOn && html`<span>${t('goal.doneOn', { day: formatDay(goal.doneOn, language()) })}</span>`}</p></div></header>
      ${goal.why && html`<p class="why">${goal.why}</p>`}
      <div class="actions">
        ${active && goal.kind === 'habit' && button('toggle', t(state.doneToday ? 'goal.unmarkToday' : 'goal.markToday'), state.doneToday ? 'quiet' : '')}
        ${active && goal.kind === 'measure' && button('record', t('goal.record'))}
        ${active ? button('finish', t('goal.finish'), 'quiet') : button('reopen', t('goal.reopen'))}
        ${button('edit', t('edit'), 'quiet')}${button('remove', t('delete'), 'quiet danger')}</div>
      ${goal.kind === 'measure' && points.length > 1 && measureLine(goal, points)}
      <section><h2>${t('goal.history')}</h2>
        ${state.list.length === 0 ? html`<p class="empty">${t('goal.noHistory')}</p>` : html`<ul class="entries">${[...state.list].reverse().map((c) => {
          const day = formatDay(c.day, language(), { weekday: 'long', day: 'numeric', month: 'long' });
          return html`<li><div><p>${day}${c.value !== null && html`<strong>${formatNumber(c.value)} ${goal.unit}</strong>`}</p>${c.note && html`<p class="note">${c.note}</p>`}</div>
            <button type="button" class="icon-button" data-action="goals.removeEntry" data-id="${c.id}" aria-label="${t('goal.deleteEntry', { day })}">${icons.close}</button></li>`;
        })}</ul>`}</section></article>`,
  };
}

const submitted = async (form, write) => {
  try { await write(); closeDialog(); return true; } catch (error) {
    if (error instanceof ValidationError && showFieldError(form, error.field)) return false;
    throw error;
  }
};

export default {
  routes: { goals: listView, 'goal-:id': detailView },
  search({ repo }, matches) {
    const goals = repo.list('goals');
    const titles = new Map(goals.map((g) => [g.id, g.title]));
    return [
      { group: t('goals.title'), items: goals.filter((g) => matches(g.title, g.why, t(`domain.${g.domain}`)))
        .map((g) => ({ href: `#goal-${g.id}`, title: g.title, text: t(`domain.${g.domain}`) })) },
      { group: t('search.notes'), items: repo.list('checkins').filter((c) => c.note && titles.has(c.goalId) && matches(c.note))
        .map((c) => ({ href: `#goal-${c.goalId}`, title: c.note, text: t('search.noteOn', { day: formatDay(c.day, language()), title: titles.get(c.goalId) }) })) },
    ];
  },
  actions: {
    'goals.new': (ctx, el) => {
      const idea = el.dataset.idea;
      openDialog(t('goals.new'), goalForm(idea ? { title: t(`idea.${idea}`), why: t(`idea.${idea}Why`), domain: el.dataset.domain } : {}));
    },
    'goals.edit': ({ repo }, el) => {
      const goal = repo.get('goals', el.dataset.id);
      openDialog(t('goal.editTitle'), goalForm(goal, { locked: repo.list('checkins').some((c) => c.goalId === goal.id) }));
    },
    'goals.submit': async ({ repo, onFirstData }, form) => {
      const data = Object.fromEntries(new FormData(form));
      const existing = form.dataset.id ? repo.get('goals', form.dataset.id) : null;
      const habit = data.kind === 'habit';
      const record = {
        title: data.title, why: data.why, domain: data.domain, kind: data.kind, deadline: data.deadline || null,
        perWeek: habit ? Number(data.perWeek) : null,
        start: habit ? null : readNumber(data.start), target: habit ? null : readNumber(data.target), unit: habit ? '' : data.unit,
        status: existing?.status ?? 'active', doneOn: existing?.doneOn ?? null,
      };
      if (existing) record.id = existing.id;
      if (await submitted(form, () => repo.save('goals', record))) {
        toast(t(existing ? 'goal.saved' : 'goal.created'));
        if (!existing) onFirstData();
      }
    },
    'goals.toggle': async ({ repo, today }, el) => {
      const goalId = el.dataset.id;
      // Un seul relevé par jour et par habitude : l'identifiant l'impose, même après un import.
      const done = repo.list('checkins').filter((c) => c.goalId === goalId && c.day === today);
      for (const checkin of done) await repo.remove('checkins', checkin.id);
      if (!done.length) await repo.save('checkins', { id: `${goalId}:${today}`, goalId, day: today, value: null, note: '', deletedAt: null });
    },
    'goals.record': ({ repo, today }, el) => {
      const goal = repo.get('goals', el.dataset.id);
      openDialog(t('goal.recordFor', { title: goal.title }), recordForm(goal, goalState(goal, repo.list('checkins'), today), today));
    },
    'goals.submitRecord': async ({ repo, today }, form) => {
      const data = Object.fromEntries(new FormData(form));
      const value = readNumber(data.value);
      if (value === null) return showFieldError(form, 'value');
      if (!data.day || data.day > today) return showFieldError(form, 'day');
      const goalId = form.dataset.id;
      if (await submitted(form, () => repo.save('checkins', { goalId, day: data.day, value, note: data.note }))) {
        const reached = goalState(repo.get('goals', goalId), repo.list('checkins'), today).reached;
        toast(t('goal.recorded'), reached ? { label: t('goal.finish'), action: () => finish(repo, goalId, today) } : {});
      }
    },
    'goals.removeEntry': async ({ repo }, el) => {
      const { id } = el.dataset;
      await repo.remove('checkins', id);
      toast(t('goal.entryDeleted'), { label: t('undo'), action: () => repo.restore('checkins', id) });
    },
    'goals.finish': ({ repo, today }, el) => finish(repo, el.dataset.id, today),
    'goals.reopen': async ({ repo }, el) => {
      await repo.save('goals', { id: el.dataset.id, status: 'active', doneOn: null });
      toast(t('goal.reopened'));
    },
    'goals.remove': async ({ repo, navigate }, el) => {
      const { id } = el.dataset;
      await repo.remove('goals', id);
      navigate('goals');
      toast(t('goal.deleted'), { label: t('undo'), action: () => repo.restore('goals', id) });
    },
  },
};

async function finish(repo, id, today) {
  await repo.save('goals', { id, status: 'done', doneOn: today });
  toast(t('goal.finished'));
}
