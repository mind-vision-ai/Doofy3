import test from 'node:test';
import assert from 'node:assert/strict';
import { html, render } from '../../core/html.js';
import { addDays, daysBetween, isDay, weekStart } from '../../core/dates.js';
import { parseHash } from '../../core/router.js';
import { setLanguage, t } from '../../core/i18n.js';
import { authorize } from '../../services/cost/policy.js';

test('html neutralise les valeurs, y compris dans un attribut', () => {
  const evil = '"><img src=x onerror=alert(1)>';
  assert.equal(String(html`<p title="${evil}">${evil}</p>`).includes('<img'), false);
  assert.equal(String(html`${[html`<b>${'<'}</b>`, null, false, 0]}`), '<b>&lt;</b>0');
});
test('render refuse une chaîne brute', () => assert.throws(() => render({}, '<b>x</b>'), TypeError));

test('dates : mois, années bissextiles et semaine du lundi', () => {
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2);
  assert.equal(weekStart('2026-12-27'), '2026-12-21');
  assert.equal(weekStart('2026-12-21'), '2026-12-21');
  assert.deepEqual(['2026-02-30', '2026-2-3', '', null].map(isDay), [false, false, false, false]);
});

test('adresses : page, fiche, inconnue, mal formée', () => {
  const routes = { home: 1, goals: 1, 'goal-:id': 1 };
  assert.deepEqual(parseHash('', routes), { name: 'home', id: null });
  assert.deepEqual(parseHash('#goal-a-b', routes), { name: 'goal-:id', id: 'a-b' });
  for (const bad of ['#rien', '#%E0%A4%A', '#constructor']) assert.equal(parseHash(bad, routes).unknown, true);
});

test('traduction : accords et valeurs', () => {
  setLanguage('fr');
  assert.match(t('checkins', { count: 1 }), /1/);
  assert.notEqual(t('checkins', { count: 1 }).replace('1', '2'), t('checkins', { count: 2 }));
});

test('mode gratuit strict : aucun service payant ou de coût inconnu', () => {
  assert.equal(authorize({ paid: false, estimatedCost: 0 }).allowed, true);
  for (const s of [{ paid: true, estimatedCost: 0 }, { paid: false, estimatedCost: 1 }, { paid: false }, {}]) {
    assert.equal(authorize(s, { confirmed: true, monthlyCap: 100 }).allowed, false);
  }
  const paid = { paid: true, estimatedCost: 5 };
  assert.equal(authorize(paid, { strict: false, monthlyCap: 10 }).reason, 'notConfirmed');
  assert.equal(authorize(paid, { strict: false, monthlyCap: 10, spent: 6, confirmed: true }).reason, 'overCap');
  assert.equal(authorize(paid, { strict: false, monthlyCap: 10, spent: 5, confirmed: true }).allowed, true);
});
