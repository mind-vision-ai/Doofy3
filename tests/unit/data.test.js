import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryDb } from '../../data/db.js';
import { createRepository, ValidationError } from '../../data/repository.js';
import { applyBackup, buildBackup, readBackup } from '../../data/backup.js';

const habit = { title: 'Lire', why: '', domain: 'organization', kind: 'habit', perWeek: 3, unit: '', status: 'active' };
const open = async (now = () => 1000) => {
  let n = 0;
  return createRepository(createMemoryDb(), { now, newId: () => `id${n += 1}` });
};

test('enregistrer, supprimer, annuler', async () => {
  const repo = await open();
  const goal = await repo.save('goals', habit);
  await repo.remove('goals', goal.id);
  assert.equal(repo.get('goals', goal.id), null);
  assert.equal(repo.list('goals').length, 0);
  await repo.restore('goals', goal.id);
  assert.equal(repo.get('goals', goal.id).title, 'Lire');
});
test('updatedAt croît même si l’horloge recule', async () => {
  let clock = 5000;
  const repo = await open(() => clock);
  const a = await repo.save('goals', habit);
  clock = 10;
  assert.ok((await repo.save('goals', { id: a.id, title: 'B' })).updatedAt > a.updatedAt);
});
test('données invalides refusées, champs inconnus écartés', async () => {
  const repo = await open();
  for (const [bad, field] of [[{ title: ' ' }, 'title'], [{ domain: 'x' }, 'domain'], [{ perWeek: 8 }, 'perWeek'], [{ perWeek: null }, 'perWeek'],
    [{ kind: 'measure', start: 1, target: 1 }, 'target'], [{ deadline: '2026-02-30' }, 'deadline']]) {
    await assert.rejects(repo.save('goals', { ...habit, ...bad }), (e) => e instanceof ValidationError && e.field === field);
  }
  assert.equal(repo.list('goals').length, 0);
  assert.equal('admin' in await repo.save('goals', { ...habit, admin: true }), false);
});
test('export puis import sur un appareil vide : données identiques, suppressions comprises', async () => {
  const repo = await open();
  const goal = await repo.save('goals', habit);
  await repo.save('checkins', { goalId: goal.id, day: '2026-12-26', value: null, note: 'é <b>' });
  const gone = await repo.save('goals', { ...habit, title: 'Ancien' });
  await repo.remove('goals', gone.id);
  const other = await open();
  const backup = readBackup(buildBackup(repo));
  assert.deepEqual(backup.counts, { goals: 1, checkins: 1 });
  await applyBackup(other, backup, 'replace');
  assert.deepEqual(other.raw(), repo.raw());
});
test('fusion : la version la plus récente gagne', async () => {
  let clock = 1000;
  const repo = await open(() => clock);
  const goal = await repo.save('goals', habit);
  const old = readBackup(buildBackup(repo));
  clock = 2000;
  await repo.save('goals', { id: goal.id, title: 'Récent' });
  await applyBackup(repo, old, 'merge');
  assert.equal(repo.get('goals', goal.id).title, 'Récent');
  const recent = readBackup(buildBackup(repo));
  await applyBackup(repo, old, 'replace');
  assert.equal(repo.get('goals', goal.id).title, 'Lire');
  await applyBackup(repo, recent, 'merge');
  assert.equal(repo.get('goals', goal.id).title, 'Récent');
});
test('fichiers refusés et éléments écartés', () => {
  const code = (text) => { try { readBackup(text); } catch (e) { return e.code; } return null; };
  assert.equal(code('{'), 'notJson');
  for (const bad of ['null', '[]', '{"app":"autre"}']) assert.equal(code(bad), 'notBackup');
  assert.equal(code('{"app":"mind-vision-ai","schemaVersion":99,"data":{}}'), 'tooRecent');
  const time = { createdAt: 1, updatedAt: 1, deletedAt: null };
  const result = readBackup(JSON.stringify({ app: 'mind-vision-ai', schemaVersion: 1, data: {
    goals: [{ ...habit, ...time, id: 'a' }, { id: '<x>' }, { ...habit, ...time, id: 'm', kind: 'measure', start: 0, target: 5 }],
    checkins: [{ ...time, id: 'c', goalId: 'zzz', day: '2026-01-01' }, { ...time, id: 'd', goalId: 'm', day: '2026-01-01', value: null }] } }));
  assert.equal(result.rejected, 3);
  assert.deepEqual(result.counts, { goals: 2, checkins: 0 });
});
