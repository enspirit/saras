// The thread open in a list of what is unread stays there once it is read (web/pages/open-kept.ts, decision 0155).
// Run alone with
//   node --test test/unit/open-kept.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ThreadSummary } from '../../shared/email.ts';
import { keepsOpen, withOpen } from '../../web/pages/open-kept.ts';

const thread = (id: number, day: number): ThreadSummary => ({ id, date: `2026-12-0${day}T10:00:00.000Z`, unread: 1 }) as ThreadSummary;
const [first, second, third] = [thread(1, 9), thread(2, 5), thread(3, 1)];
const ids = (threads: ThreadSummary[]): number[] => threads.map(({ id }) => id);

const CASES: [string, ThreadSummary[], ThreadSummary, number[]][] = [
  ['the most recent', [second, third], first, [1, 2, 3]],
  ['one in the middle', [first, third], second, [1, 2, 3]],
  ['the last', [first, second], third, [1, 2, 3]],
  ['the only one', [], first, [1]],
  ['one the list still holds', [first, second], second, [1, 2]],
];
for (const [name, threads, open, expected] of CASES) {
  test(`the thread open, back in its place by its date: ${name}`, () => assert.deepEqual(ids(withOpen(threads, open)), expected));
}

test('read, the thread open stays in the list, said read, until another is open', () => {
  const unread = { unread: true } as const;
  assert.deepEqual(ids(keepsOpen(unread, [first, second, third], 2)), [1, 2, 3]);
  const read = keepsOpen(unread, [first, third], 2);
  assert.deepEqual([ids(read), read[1]!.unread], [[1, 2, 3], 0]);
  assert.deepEqual(ids(keepsOpen(unread, [first, third], 3)), [1, 3], 'another is open');
  assert.deepEqual(ids(keepsOpen(unread, [first, third], 2)), [1, 3], 'opened again by its address, it was not in the list');
});

test('a list that is not of what is unread shows what it holds', () => {
  keepsOpen({}, [first, second], 2);
  assert.deepEqual(ids(keepsOpen({}, [first], 2)), [1]);
});
