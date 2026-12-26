import { html } from '../core/html.js';
import { t, formatNumber } from '../core/i18n.js';
import { universeOf } from '../domain/goals.js';
import { icons } from './icons.js';

export const amountText = (goal, state) => (goal.kind === 'habit'
  ? t('goal.weekCount', { count: state.count, target: goal.perWeek })
  : t('goal.current', { current: state.current, target: goal.target, unit: goal.unit }).trim());

export function deadlineText(state) {
  if (state.daysLeft === null) return '';
  if (state.daysLeft === 0) return t('goal.dueToday');
  return state.daysLeft > 0 ? t('goal.daysLeft', { count: state.daysLeft }) : t('goal.late', { count: -state.daysLeft });
}

/** Anneau d'avancement, lisible aussi par le texte voisin. */
export const ring = (ratio, content = '') => html`<svg class="ring" viewBox="0 0 48 48" aria-hidden="true">
  <circle class="ring-track" cx="24" cy="24" r="20"/>
  ${ratio > 0 && html`<circle class="ring-value" cx="24" cy="24" r="20" pathLength="100" stroke-dasharray="${(ratio * 100).toFixed(1)} 100" transform="rotate(-90 24 24)"/>`}
  ${content !== '' && html`<text x="24" y="29">${content}</text>`}</svg>`;

/** Ligne d'objectif avec son action du jour. */
export function goalRow(goal, state) {
  const deadline = deadlineText(state);
  const action = goal.status === 'active' && (goal.kind === 'habit'
    ? html`<button type="button" class="tick-button" data-action="goals.toggle" data-id="${goal.id}" aria-pressed="${String(state.doneToday)}"
        aria-label="${t(state.doneToday ? 'goal.unmarkToday' : 'goal.markToday')} : ${goal.title}">${icons.check}</button>`
    : html`<button type="button" class="tick-button" data-action="goals.record" data-id="${goal.id}"
        aria-label="${t('goal.recordFor', { title: goal.title })}">${icons.plus}</button>`);
  return html`<li class="goal-row ${universeOf(goal)}">
    ${ring(state.ratio, goal.kind === 'habit' ? formatNumber(state.count) : '')}
    <div class="goal-text"><a href="#goal-${goal.id}">${goal.title}</a>
      <p>${amountText(goal, state)}${deadline && html`<span class="${state.late ? 'late' : ''}">${deadline}</span>`}</p></div>
    ${action}</li>`;
}
