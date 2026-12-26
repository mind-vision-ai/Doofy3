import { html } from '../../core/html.js';
import { t } from '../../core/i18n.js';
import { DOMAINS } from '../../data/schema.js';

export const readNumber = (raw) => {
  const text = String(raw ?? '').trim().replace(/[\s\u202f\u00a0]/g, '').replace(',', '.');
  return text === '' || !Number.isFinite(Number(text)) ? null : Number(text);
};

/** Champ avec libellé, aide et emplacement d'erreur reliés pour les lecteurs d'écran. */
export const field = (name, label, control, hint = '') => html`<div class="field" data-field="${name}">
  <label for="f-${name}">${label}</label>${control}
  ${hint && html`<p class="hint">${hint}</p>`}<p class="field-error" id="e-${name}" hidden></p></div>`;

export function goalForm(goal, { locked = false } = {}) {
  const kind = goal.kind ?? 'habit';
  const radio = (value) => html`<label class="choice"><input type="radio" name="kind" value="${value}" ${kind === value && html`checked`} ${locked && kind !== value && html`disabled`}>
    <span><strong>${t(`goal.${value}`)}</strong><small>${t(`goal.${value}Hint`)}</small></span></label>`;
  const numeric = (name) => html`<input id="f-${name}" name="${name}" inputmode="decimal" autocomplete="off" value="${goal[name] ?? ''}" aria-describedby="e-${name}">`;
  return html`<form data-submit="goals.submit" data-id="${goal.id ?? ''}" novalidate>
    ${field('title', t('goal.title'), html`<input id="f-title" name="title" maxlength="120" required autofocus autocomplete="off" value="${goal.title ?? ''}" placeholder="${t('goal.titleHint')}" aria-describedby="e-title">`)}
    <fieldset class="field"><legend>${t('goal.kind')}</legend><div class="choices">${radio('habit')}${radio('measure')}</div>
      ${locked && html`<p class="hint">${t('goal.kindLocked')}</p>`}</fieldset>
    <div class="when-habit">${field('perWeek', t('goal.perWeek'), html`<select id="f-perWeek" name="perWeek" aria-describedby="e-perWeek">
      ${[1, 2, 3, 4, 5, 6, 7].map((n) => html`<option ${n === (goal.perWeek ?? 3) && html`selected`}>${n}</option>`)}</select>`)}</div>
    <div class="when-measure field-row">${field('start', t('goal.start'), numeric('start'))}${field('target', t('goal.target'), numeric('target'))}
      ${field('unit', t('goal.unit'), html`<input id="f-unit" name="unit" maxlength="20" autocomplete="off" value="${goal.unit ?? ''}" placeholder="${t('goal.unitHint')}" aria-describedby="e-unit">`)}</div>
    <div class="field-row">
      ${field('domain', t('goal.domain'), html`<select id="f-domain" name="domain" aria-describedby="e-domain">${DOMAINS.map((d) => html`<option value="${d}" ${d === (goal.domain ?? 'confidence') && html`selected`}>${t(`domain.${d}`)}</option>`)}</select>`)}
      ${field('deadline', `${t('goal.deadline')} (${t('optional')})`, html`<input id="f-deadline" type="date" name="deadline" value="${goal.deadline ?? ''}" aria-describedby="e-deadline">`)}</div>
    ${field('why', `${t('goal.why')} (${t('optional')})`, html`<textarea id="f-why" name="why" maxlength="500" rows="2" aria-describedby="e-why">${goal.why ?? ''}</textarea>`)}
    <footer><button type="button" class="button quiet" data-action="dialog.close">${t('cancel')}</button>
      <button class="button">${goal.id ? t('save') : t('goal.create')}</button></footer></form>`;
}

export const recordForm = (goal, state, today) => html`<form data-submit="goals.submitRecord" data-id="${goal.id}" novalidate>
  <div class="field-row">
    ${field('value', `${t('goal.value')}${goal.unit ? ` (${goal.unit})` : ''}`, html`<input id="f-value" name="value" inputmode="decimal" autocomplete="off" autofocus placeholder="${state.current}" aria-describedby="e-value">`)}
    ${field('day', t('goal.day'), html`<input id="f-day" type="date" name="day" max="${today}" value="${today}" aria-describedby="e-day">`)}</div>
  ${field('note', `${t('goal.note')} (${t('optional')})`, html`<textarea id="f-note" name="note" maxlength="500" rows="2" aria-describedby="e-note"></textarea>`)}
  <footer><button type="button" class="button quiet" data-action="dialog.close">${t('cancel')}</button><button class="button">${t('save')}</button></footer></form>`;

export function showFieldError(form, name) {
  form.querySelectorAll('.field-error').forEach((e) => { e.hidden = true; });
  form.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
  const error = form.querySelector(`#e-${name}`);
  const input = form.elements[name];
  if (!error || !input) return false;
  error.textContent = ['title', 'start', 'target', 'value', 'day', 'perWeek'].includes(name) ? t(`field.${name}`) : t('field.other');
  error.hidden = false;
  input.setAttribute('aria-invalid', 'true');
  input.focus();
  return true;
}
