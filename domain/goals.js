// Règles de calcul des objectifs. Aucune dépendance à l'interface ni au stockage.
import { addDays, daysBetween, weekStart } from '../core/dates.js';
import { VISION_DOMAINS } from '../data/schema.js';

export const universeOf = (goal) => (VISION_DOMAINS.includes(goal.domain) ? 'vision' : 'mind');

export const checkinsOf = (goal, checkins) => checkins
  .filter((c) => c.goalId === goal.id)
  .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.createdAt - b.createdAt));

const daysDone = (list) => new Set(list.map((c) => c.day));
const countWeek = (days, monday) => {
  let count = 0;
  for (let i = 0; i < 7; i += 1) if (days.has(addDays(monday, i))) count += 1;
  return count;
};

/** Semaines réussies d'affilée. La semaine en cours compte si elle est réussie, sans casser la série sinon. */
export function weekStreak(goal, list, today) {
  const days = daysDone(list);
  let monday = weekStart(today);
  let streak = countWeek(days, monday) >= goal.perWeek ? 1 : 0;
  for (monday = addDays(monday, -7); countWeek(days, monday) >= goal.perWeek; monday = addDays(monday, -7)) streak += 1;
  return streak;
}

export function goalState(goal, checkins, today) {
  const list = checkinsOf(goal, checkins);
  const daysLeft = goal.deadline ? daysBetween(today, goal.deadline) : null;
  const base = { list, daysLeft, late: goal.status === 'active' && daysLeft !== null && daysLeft < 0 };
  if (goal.kind === 'habit') {
    const days = daysDone(list);
    const count = countWeek(days, weekStart(today));
    return {
      ...base, count, doneToday: days.has(today), streak: weekStreak(goal, list, today),
      ratio: Math.min(1, count / goal.perWeek), reached: count >= goal.perWeek,
    };
  }
  const current = list.length ? list.at(-1).value : goal.start;
  const ratio = Math.min(1, Math.max(0, (current - goal.start) / (goal.target - goal.start)));
  return { ...base, current, ratio, reached: ratio >= 1, doneToday: list.some((c) => c.day === today) };
}

/** Relevés par jour sur la semaine en cours, séparés par univers. */
export function weekDays(goals, checkins, today) {
  const universe = new Map(goals.map((g) => [g.id, universeOf(g)]));
  const monday = weekStart(today);
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(monday, i);
    const marks = checkins.filter((c) => c.day === day && universe.has(c.goalId)).map((c) => universe.get(c.goalId)).sort();
    return { day, marks, today: day === today, future: day > today };
  });
}

/** Nombre de relevés par semaine, de la plus ancienne à la semaine en cours. */
export function weeklyTotals(goals, checkins, today, weeks = 8) {
  const ids = new Set(goals.map((g) => g.id));
  const first = addDays(weekStart(today), -7 * (weeks - 1));
  const totals = Array.from({ length: weeks }, (_, i) => ({ monday: addDays(first, 7 * i), count: 0 }));
  for (const c of checkins) {
    const index = Math.floor(daysBetween(first, c.day) / 7);
    if (ids.has(c.goalId) && index >= 0 && index < weeks) totals[index].count += 1;
  }
  return totals;
}
