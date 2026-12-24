// The order the sorting lines are listed in shows which one speaks (decision 0071): of two lines a thread meets, the one listed first.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inOrder } from '../../src/domain/rules/computations/precedence.ts';
import { byDomain, lineSpeaking, metBy } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';

const line = (id: number, said: Partial<Line>): Line => ({ id, pattern: null, subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { status: 'closed' }, ...said });
const ids = (lines: Line[]): number[] => inOrder(lines).map(({ id }) => id);

const LISTED: [string, Line[], number[]][] = [
  ['a receipt a machine sent, a newsletter, then the rest of what a machine sent', [line(1, { machine: true }), line(2, { newsletter: true }), line(3, { machine: true, subject: 'receipt' })], [3, 2, 1]],
  ['an address, a domain, a glob, then anyone', [line(1, { subject: 'invoice' }), line(2, { pattern: 'a*@a.example' }), line(3, { pattern: '@b.example' }), line(4, { pattern: 'zoe@z.example' })], [4, 3, 2, 1]],
  ['the addresses by their domain, whatever else each names', [line(1, { pattern: 'ann@z.example', newsletter: true }), line(2, { pattern: 'zoe@a.example' })], [2, 1]],
  ['of one address, words of the subject first', [line(1, { pattern: 'ann@a.example' }), line(2, { pattern: 'ann@a.example', subject: 'invoice' })], [2, 1]],
  ['of the globs of a domain, the longer first', [line(1, { pattern: 'a*@a.example' }), line(2, { pattern: 'an*@a.example' })], [2, 1]],
  ['those of a mailbox before those of all, then the older', [line(3, { newsletter: true }), line(2, { newsletter: true }), line(4, { newsletter: true, mailbox: 7 })], [4, 2, 3]],
  ['those of each event together', [line(1, { on: 'stay', pattern: 'ann@a.example' }), line(2, {})], [2, 1]],
];
for (const [what, lines, expected] of LISTED) test(`the lines are listed: ${what}`, () => assert.deepEqual(ids(lines), expected));

test('of the lines a thread meets, the first listed is the one that speaks, whatever they name', () => {
  const [patterns, subjects, flags] = [[null, 'ann@a.example', '@a.example', 'a*@a.example', '*n@a.example', 'an*@a.example', '@b.example'], [null, 'offer', 'offer of the week'], [false, true]];
  const said = patterns.flatMap((pattern) => subjects.flatMap((subject) => flags.flatMap((newsletter) => flags.flatMap((machine) => [null, 7].map((mailbox) => ({ pattern, subject, newsletter, machine, mailbox }))))));
  const lines = said.map((conditions, i) => line(i + 1, conditions));
  const thread = { fromAddr: 'ann@a.example', subject: 'Offer of the week', newsletter: true, machine: true, status: 'sort' as const };
  let left = inOrder(lines).filter(metBy(7, thread, ['start']));
  assert.ok(left.length > 100);
  for (; left.length; left = left.slice(1)) assert.equal(lineSpeaking(byDomain([...left].reverse()), 7, thread)?.id, left[0]!.id);
});
