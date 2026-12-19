// Since when each board of the menu counts what changed
// (src/domain/boards/computations/changed.ts): a table of cases, and no database.
// Run alone with
//   node --test test/unit/boards-changed.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Look } from '../../src/domain/access/computations/looks.ts';
import { COUNTED_BACK, momentsOf } from '../../src/domain/boards/computations/changed.ts';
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
