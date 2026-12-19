// Since when each board of the menu counts what changed, and the conditions that count it
// (src/domain/boards/computations/changed.ts): a table of cases, and no database.
// Run alone with
//   node --test test/unit/boards-changed.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Look } from '../../src/domain/access/computations/looks.ts';
import { COUNTED_BACK, changedOfEach, momentsOf, oldestOf } from '../../src/domain/boards/computations/changed.ts';
import type { Since } from '../../src/domain/boards/computations/changed.ts';

const NOW = new Date('2026-12-15T15:00:00Z');
const ago = (hours: number): Date => new Date(NOW.getTime() - hours * 3_600_000);
const look = (at: number, since: number): { at: string; since: string } => ({ at: ago(at).toISOString(), since: ago(since).toISOString() });
const FLOOR = new Date(NOW.getTime() - COUNTED_BACK);

const [DURING, BACK, LONG_AGO] = [look(0.1, 16), look(72, 100), look(24 * 90, 24 * 91)];
const all = (moment: Date | undefined): (Date | undefined)[] => [moment, moment, moment];

const CASES: [string, Since, Look | undefined, (Date | undefined)[]][] = [
  ['nothing asked: nothing counted', {}, DURING, all(undefined)],
  ['a moment asked is that of every board', { changedSince: ago(4) }, DURING, all(ago(4))],
  ['a moment asked goes no further back than thirty days', { changedSince: ago(24 * 365) }, DURING, all(FLOOR)],
  ['since the last visit, during one: when the one before ended, for every board', { sinceVisit: true }, DURING, all(ago(16))],
  ['since the last visit, back after a while away: when they last looked', { sinceVisit: true }, BACK, all(ago(72))],
  ['since the last visit, back after months: thirty days', { sinceVisit: true }, LONG_AGO, all(FLOOR)],
  ['since the last visit, never looked: nothing counted', { sinceVisit: true }, undefined, all(undefined)],
  ['a moment asked wins over the last visit', { changedSince: ago(1), sinceVisit: true }, DURING, all(ago(1))],
];

for (const [name, asked, look, expected] of CASES) {
  test(name, () => assert.deepEqual(momentsOf(3, asked, look, NOW), expected));
}

test('the oldest of the moments, none when no board has one', () => {
  assert.deepEqual(oldestOf([ago(4), undefined, ago(72), ago(5)]), ago(72));
  assert.equal(oldestOf([undefined, undefined]), undefined);
});

test('each filter that has a moment says its threads that changed since it, its parameters numbered after those of the one before', () => {
  const sets = changedOfEach([{ lastWord: 'theirs' }, { attributes: { status: ['todo'] } }, { mailbox: [3] }], [ago(4), undefined, ago(72)], 4);
  assert.equal(sets[1], undefined, 'no moment, nothing said');
  const [first, , third] = sets;
  assert.deepEqual([first!.params.at(-1), third!.params.at(-1)], [ago(4), ago(72)], 'the moment of each is its last parameter');
  const named = (sql: string[]): number[] => [...new Set([...sql.join(' ').matchAll(/\$(\d+)/g)].map(([, n]) => Number(n)))].sort((a, b) => a - b);
  assert.deepEqual(named(first!.sql), first!.params.map((_, index) => 4 + index));
  assert.deepEqual(named(third!.sql), third!.params.map((_, index) => 4 + first!.params.length + index));
  assert.match(first!.sql.at(-1)!, /^EXISTS \(SELECT 1 FROM emails z WHERE z\.thread_ref = e\.thread_ref AND/);
});
