import test from 'node:test';
import assert from 'node:assert/strict';
import { goalState, weekDays, weeklyTotals } from '../../domain/goals.js';

const today = '2026-12-26'; // samedi
const habit = { id: 'h', kind: 'habit', perWeek: 2, domain: 'project', status: 'active', deadline: '2026-12-25' };
const at = (goalId, day, value = null, createdAt = 1) => ({ goalId, day, value, createdAt });

test('habitude : semaine, série et retard', () => {
  const list = ['2026-12-08', '2026-12-09', '2026-12-15', '2026-12-20', '2026-12-26'].map((d) => at('h', d));
  const state = goalState(habit, list, today);
  assert.equal(state.count, 1);
  assert.equal(state.ratio, 0.5);
  assert.equal(state.streak, 2);
  assert.equal(state.late, true);
  assert.equal(goalState(habit, [...list, at('h', '2026-12-21')], today).streak, 3);
});
test('mesure croissante ou décroissante, bornée entre 0 et 1', () => {
  const goal = { id: 'm', kind: 'measure', start: 80, target: 70, status: 'active', deadline: null };
  assert.equal(goalState(goal, [], today).ratio, 0);
  assert.equal(goalState(goal, [at('m', today, 75)], today).ratio, 0.5);
  assert.equal(goalState(goal, [at('m', today, 60)], today).reached, true);
  assert.equal(goalState(goal, [at('m', today, 90)], today).ratio, 0);
  assert.equal(goalState(goal, [at('m', today, 71, 2), at('m', today, 78, 1)], today).current, 71);
});
test('semaine et totaux ignorent les objectifs supprimés', () => {
  const list = [at('h', '2026-12-21'), at('x', '2026-12-21'), at('h', '2026-12-20'), at('h', '2026-01-01')];
  const days = weekDays([habit], list, today);
  assert.deepEqual(days[0].marks, ['vision']);
  assert.deepEqual([days[5].today, days[6].future], [true, true]);
  const totals = weeklyTotals([habit], list, today);
  assert.deepEqual(totals.slice(-2).map((w) => w.count), [1, 1]);
  assert.equal(totals.reduce((s, w) => s + w.count, 0), 2);
});
