// What the menu counts of each board: the threads alone, in one statement (decision 0116).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BoardFilter } from '../../shared/board.ts';
import { countable, menuCountsOf } from '../../src/domain/boards/computations/counted.ts';

test('a board is counted when its filter says only what a thread is, and not when it says whose turn it is', () => {
  const cases: [string, BoardFilter, boolean][] = [
    ['no condition', {}, true],
    ['a step and a value', { attributes: { status: ['ours'], 7: ['2'] } }, true],
    ['a mailbox', { mailbox: [3] }, true],
    ['who wrote last', { lastWord: 'theirs' }, false],
    ['a reply being drafted', { attributes: { status: ['ours'] }, drafting: true }, false],
    ['what is unread', { unread: true }, false],
    ['what is read', { unread: false }, false],
    ['no reply being drafted', { drafting: false }, false],
  ];
  for (const [name, filter, expected] of cases) assert.equal(countable(filter), expected, name);
});

test('every board is counted in one statement, its parameters after those of the one before; what changed only with a moment', () => {
  const since = new Date('2026-12-19T08:00:00Z');
  const { asked, each } = menuCountsOf([{ attributes: { status: ['sort'] } }, { lastWord: 'ours' }, { mailbox: [3] }], [since, since, undefined], 3);
  assert.deepEqual(each, [{ count: 0, changed: 1 }, {}, { count: 2 }], 'the second says no number, the third nothing of what changed');
  assert.deepEqual(asked.map(({ sql }) => sql), [['t.status = ANY($3)'], ['t.status = ANY($4)', 't.came_at > $5'], ['t.account_id = ANY($6)']]);
  assert.deepEqual(asked.map(({ params }) => params), [[['sort']], [['sort'], since], [[3]]]);
  assert.deepEqual(menuCountsOf([{}], [since], 3).asked, [{ sql: [], params: [] }, { sql: ['t.came_at > $3'], params: [since] }], 'no condition: every thread, and those that changed');
  assert.deepEqual(menuCountsOf([], [], 3), { asked: [], each: [] });
});
