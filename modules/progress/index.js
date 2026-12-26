import { html } from '../../core/html.js';
import { t } from '../../core/i18n.js';
import { goalState, weeklyTotals } from '../../domain/goals.js';
import { goalRow } from '../../components/goal-row.js';
import { weeklyBars } from '../../components/charts.js';

function progress({ repo, today }) {
  const goals = repo.list('goals').sort((a, b) => a.createdAt - b.createdAt);
  const checkins = repo.list('checkins');
  const head = html`<header class="page-head"><h1 tabindex="-1">${t('progress.title')}</h1></header>`;
  const ids = new Set(goals.map((g) => g.id));
  if (!checkins.some((c) => ids.has(c.goalId))) {
    return { title: t('progress.title'), body: html`${head}<p class="empty">${t('progress.empty')}</p><a class="button" href="#goals">${t('progress.toGoals')}</a>` };
  }
  const weeks = weeklyTotals(goals, checkins, today);
  const count = weeks.at(-1).count, previous = weeks.at(-2).count;
  const trend = count > previous ? 'up' : count === previous ? 'same' : 'down';
  const finished = goals.filter((g) => g.status === 'done').length;
  return {
    title: t('progress.title'),
    body: html`${head}<section><h2>${t('progress.regular')}</h2><p class="lead">${t(`progress.${trend}`, { count, previous })}</p>${weeklyBars(weeks)}</section>
      <section><h2>${t('progress.byGoal')}</h2>${finished > 0 && html`<p>${t('progress.finished', { count: finished })}</p>`}
        <ul class="goal-list">${goals.map((g) => goalRow(g, goalState(g, checkins, today)))}</ul></section>`,
  };
}

export default { routes: { progress }, actions: {} };
