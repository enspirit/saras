// What a member asks when they read emails, or want them read again (decision 0112): the emails named and whether they are read;
// and the emails marked, by the mailbox that is told of them.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { byMailbox, readGiven } from '../../src/domain/emails/computations/reading.ts';

const cases: [string, unknown, unknown][] = [
  ['emails read', { ids: [3, 1], read: true }, { ids: [3, 1], read: true }],
  ['an email to read again, named twice', { ids: [2, 2], read: false }, { ids: [2], read: false }],
  ['numbers given as text', { ids: ['4'], read: true }, { ids: [4], read: true }],
  ['no email', { ids: [], read: true }, 'emails.selectionInvalid'],
  ['what is no number', { ids: [0], read: true }, 'emails.selectionInvalid'],
  ['more than a list shows', { ids: Array.from({ length: 501 }, (_, i) => i + 1), read: true }, 'emails.selectionInvalid'],
  ['nothing said of read', { ids: [1] }, 'emails.readInvalid'],
  ['read said otherwise', { ids: [1], read: 'yes' }, 'emails.readInvalid'],
  ['nothing at all', undefined, 'emails.selectionInvalid'],
];
for (const [what, given, expected] of cases) {
  test(`a member asks: ${what}`, () => {
    const verdict = readGiven(given);
    assert.deepEqual(verdict.ok ? verdict.value : verdict.refusal.problem.code, expected);
  });
}

test('the emails marked are told to their mailbox, each mailbox once, in the order they came', () => {
  const marked = [{ mailbox: 2, id: 'a' }, { mailbox: 1, id: 'b' }, { mailbox: 2, id: 'c' }];
  assert.deepEqual([...byMailbox(marked)], [[2, [marked[0], marked[2]]], [1, [marked[1]]]]);
  assert.deepEqual([...byMailbox([])], []);
});
