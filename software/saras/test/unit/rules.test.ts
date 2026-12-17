// A rule says everything of itself (decision 0077): the step a thread stands in for it to speak, what else is true of the thread,
// and what it gives. Asked of one thread or applied now to many, the sorting lines say the same.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SORTING, givenNow, saidBy } from '../../src/domain/rules/computations/rules.ts';
import type { Asked } from '../../src/domain/rules/computations/rules.ts';
import type { Held } from '../../src/domain/rules/computations/given.ts';
import { byDomain } from '../../src/domain/rules/computations/sorting-lines.ts';

const lines = byDomain([
  { id: 1, pattern: 'news@letters.example', subject: null, newsletter: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: 7, gives: { status: 'ignored' } },
  { id: 2, pattern: '@client.example', subject: null, newsletter: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { status: 'none' } },
]);
const thread = (said: Partial<Asked & Held>): Asked & Held => ({ mailbox: 7, status: 'sort', statusRule: null, values: {}, fromAddr: 'news@letters.example', subject: 'Our news', newsletter: false, us: false, answers: false, written: false, ...said });

const cases: [string, Partial<Asked & Held>, string | undefined][] = [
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
for (const [what, said, given] of cases) test(`of a thread ${what}, the sorting lines say ${given ?? 'nothing'}`, () => assert.equal(saidBy(SORTING, 'requested', thread(said), lines)?.status, given));

test('the sorting lines are asked when a thread starts, when a member asks and when they reply, and speak of what stands in the source of the workflow', () => {
  assert.deepEqual([SORTING.kind, SORTING.events, SORTING.from], ['sorting', ['started', 'requested', 'replied'], 'sort']);
  assert.equal(saidBy(SORTING, 'started', thread({}), lines)?.status, 'ignored');
  assert.equal(saidBy({ ...SORTING, events: ['started'] }, 'requested', thread({}), lines), undefined, 'on an event a rule does not name, it says nothing');
});

test('applied now, a rule moves the threads it speaks of, by the step it gives them, and no other', () => {
  const standing = [thread({}), thread({ fromAddr: 'ann@client.example' }), thread({ fromAddr: 'bob@elsewhere.example' }), thread({ status: 'todo' }), thread({ fromAddr: 'cy@client.example' })].map((t, i) => ({ ...t, id: i + 1 }));
  assert.deepEqual(givenNow(SORTING, standing, lines).map(({ thread, held }) => [thread.id, held.status]), [[1, 'ignored'], [2, 'none'], [5, 'none']]);
  assert.deepEqual(givenNow(SORTING, standing, byDomain([])), []);
});

test('applied now, a rule that gives a value and no step changes the threads that lack it, and leaves those a member gave one', () => {
  const topics = byDomain([{ id: 3, pattern: '@client.example', subject: null, newsletter: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { 12: '1' } }]);
  const standing = [{}, { values: { 12: { value: '1', rule: 'sorting' } } }, { values: { 12: { value: '2' } } }, { values: { 12: { value: '2', rule: 'sorting' } } }]
    .map((said, i) => ({ ...thread({ fromAddr: 'ann@client.example', ...said }), id: i + 1 }));
  assert.deepEqual(givenNow(SORTING, standing, topics).map(({ thread, held }) => [thread.id, held]), [
    [1, { status: 'sort', statusRule: null, values: { 12: { value: '1', rule: 'sorting' } } }],
    [4, { status: 'sort', statusRule: null, values: { 12: { value: '1', rule: 'sorting' } } }],
  ]);
});
