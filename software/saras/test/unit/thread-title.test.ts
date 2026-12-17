// The title a member gives a thread: what they wrote, trimmed; nothing takes it away (NameThread).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { titleGiven } from '../../src/domain/sorting/computations/sorting.ts';

test('a thread is titled with what a member wrote, without the spaces around it; with nothing, by its subject again', () => {
  const cases: [unknown, string | null][] = [
    ['  Invoice paid twice ', 'Invoice paid twice'],
    ['Budget', 'Budget'],
    ['   ', null],
    ['', null],
    [null, null],
    [undefined, null],
    [42, null],
  ];
  for (const [given, expected] of cases) assert.equal(titleGiven(given), expected, String(given));
});
