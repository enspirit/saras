// A rule says everything of itself (decision 0077): the step a thread stands in for it to speak, what else is true of the thread,
// and what it gives. Asked of one thread or applied now to many, the senders say the same.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SENDERS, givenNow, saidBy } from '../../src/domain/rules/computations/rules.ts';
import type { Asked } from '../../src/domain/rules/computations/rules.ts';
import { byDomain } from '../../src/domain/rules/computations/senders.ts';

const lines = byDomain([
  { id: 1, pattern: 'news@letters.example', mailbox: 7, gives: { status: 'ignored' } },
  { id: 2, pattern: '@client.example', mailbox: null, gives: { status: 'none' } },
]);
const thread = (said: Partial<Asked>): Asked => ({ mailbox: 7, status: 'sort', fromAddr: 'news@letters.example', us: false, answers: false, written: false, ...said });

const cases: [string, Partial<Asked>, string | undefined][] = [
  ['to sort, from a sender a line speaks of', {}, 'ignored'],
  ['to sort, from a sender of a domain that has a line for every mailbox', { fromAddr: 'ann@client.example', mailbox: 9 }, 'none'],
  ['to sort, from a sender no line speaks of', { fromAddr: 'bob@elsewhere.example' }, undefined],
  ['to sort, in a mailbox the line does not hold for', { mailbox: 9 }, undefined],
  ['to sort, that we began', { us: true }, undefined],
  ['to sort, whose first email answers one saras does not hold', { answers: true }, undefined],
  ['to sort, in which a member writes a reply', { written: true }, undefined],
  ['in our camp, where a member put it', { status: 'todo' }, undefined],
  ['archived already', { status: 'ignored' }, undefined],
];
for (const [what, said, given] of cases) test(`of a thread ${what}, the senders say ${given ?? 'nothing'}`, () => assert.equal(saidBy(SENDERS, 'requested', thread(said), lines)?.status, given));

test('the senders are asked when a thread starts and when a member asks, and speak of what stands in the source of the workflow', () => {
  assert.deepEqual([SENDERS.kind, SENDERS.events, SENDERS.from], ['senders', ['started', 'requested'], 'sort']);
  assert.equal(saidBy(SENDERS, 'started', thread({}), lines)?.status, 'ignored');
  assert.equal(saidBy({ ...SENDERS, events: ['started'] }, 'requested', thread({}), lines), undefined, 'on an event a rule does not name, it says nothing');
});

test('applied now, a rule moves the threads it speaks of, by the step it gives them, and no other', () => {
  const standing = [thread({}), thread({ fromAddr: 'ann@client.example' }), thread({ fromAddr: 'bob@elsewhere.example' }), thread({ status: 'todo' }), thread({ fromAddr: 'cy@client.example' })].map((t, i) => ({ ...t, id: i + 1 }));
  assert.deepEqual(givenNow(SENDERS, standing, lines).map(({ thread, gives }) => [thread.id, gives.status]), [[1, 'ignored'], [2, 'none'], [5, 'none']]);
  assert.deepEqual(givenNow(SENDERS, standing, byDomain([])), []);
});
