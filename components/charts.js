import { html } from '../core/html.js';
import { t, formatNumber, language } from '../core/i18n.js';
import { formatDay } from '../core/dates.js';

/** Barres hebdomadaires. Le tableau équivalent est toujours disponible sous le graphique. */
export function weeklyBars(weeks) {
  const W = 640, H = 200, base = 168, top = 24;
  const max = Math.max(4, ...weeks.map((w) => w.count));
  const step = W / weeks.length, width = Math.min(24, step - 8);
  const label = (monday) => formatDay(monday, language(), { day: 'numeric', month: 'short' });
  return html`<figure class="chart">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('progress.chartLabel')}">
      <line class="axis" x1="0" x2="${W}" y1="${base}" y2="${base}"/>
      ${weeks.map((w, i) => {
        const x = i * step + (step - width) / 2;
        const h = ((base - top) * w.count) / max;
        const r = Math.min(4, h);
        const last = i === weeks.length - 1;
        return html`<g class="bar-group"><title>${t('progress.weekOf', { day: label(w.monday) })} : ${t('checkins', { count: w.count })}</title>
          <rect class="hit" x="${i * step}" y="0" width="${step}" height="${base}"/>
          ${h > 0 && html`<path class="bar" d="M${x} ${base}V${base - h + r}q0 ${-r} ${r} ${-r}h${width - 2 * r}q${r} 0 ${r} ${r}V${base}z"/>`}
          <text class="bar-value" x="${x + width / 2}" y="${base - h - 7}">${w.count}</text>
          <text class="tick ${last ? 'now' : ''}" x="${x + width / 2}" y="${H - 10}">${last ? t('progress.thisWeek') : label(w.monday)}</text></g>`;
      })}
    </svg>
    <details><summary>${t('showTable')}</summary><table>
      <thead><tr><th scope="col">${t('week')}</th><th scope="col">${t('entries')}</th></tr></thead>
      <tbody>${weeks.map((w) => html`<tr><th scope="row">${label(w.monday)}</th><td>${w.count}</td></tr>`)}</tbody></table></details>
  </figure>`;
}

/** Évolution d'un objectif chiffré, placée selon les dates réelles, avec la cible en repère. */
export function measureLine(goal, points) {
  const W = 640, H = 220, left = 8, right = 76, top = 22, base = 180;
  const time = (day) => Date.parse(day);
  const values = [...points.map((p) => p.value), goal.target, goal.start];
  const min = Math.min(...values), max = Math.max(...values);
  const t0 = time(points[0].day), t1 = time(points.at(-1).day);
  const x = (day) => left + (t1 === t0 ? 1 : (time(day) - t0) / (t1 - t0)) * (W - left - right);
  const y = (v) => base - ((v - min) / (max - min)) * (base - top);
  const end = points.at(-1);
  const short = (day) => formatDay(day, language(), { day: 'numeric', month: 'short' });
  const amount = (v) => `${formatNumber(v)}${goal.unit ? ` ${goal.unit}` : ''}`;
  return html`<figure class="chart">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('goal.chartLabel', { title: goal.title })}">
      <line class="axis" x1="0" x2="${W}" y1="${base}" y2="${base}"/>
      <line class="target" x1="0" x2="${W}" y1="${y(goal.target)}" y2="${y(goal.target)}"/>
      <text class="tick start" x="0" y="${y(goal.target) + (goal.target >= goal.start ? -7 : 15)}">${t('goal.target')} ${amount(goal.target)}</text>
      <polyline class="line" points="${points.map((p) => `${x(p.day)},${y(p.value)}`).join(' ')}"/>
      ${points.map((p) => html`<g class="point"><title>${short(p.day)} : ${amount(p.value)}</title>
        <circle class="hit" cx="${x(p.day)}" cy="${y(p.value)}" r="14"/><circle class="dot" cx="${x(p.day)}" cy="${y(p.value)}" r="4.5"/></g>`)}
      <text class="bar-value start" x="${x(end.day) + 11}" y="${y(end.value) + 5}">${formatNumber(end.value)}</text>
      <text class="tick start" x="0" y="${H - 14}">${points.length > 1 ? short(points[0].day) : ''}</text>
      <text class="tick" x="${x(end.day)}" y="${H - 14}">${short(end.day)}</text>
    </svg></figure>`;
}
