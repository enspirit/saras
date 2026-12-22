// A rule says everything of itself (decision 0077): the step a thread stands in for it to speak, what else is true of the thread,
// and what it gives. Asked of one thread or applied now to many, the sorting lines say the same.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SORTING, WELCOME, givenNow, saidBy } from '../../src/domain/rules/computations/rules.ts';
import type { Asked } from '../../src/domain/rules/computations/rules.ts';
import type { Held } from '../../src/domain/rules/computations/given.ts';
import { byDomain } from '../../src/domain/rules/computations/sorting-lines.ts';

const lines = byDomain([
  { id: 1, pattern: 'news@letters.example', subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: 7, gives: { status: 'dropped' } },
  { id: 2, pattern: '@client.example', subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { status: 'closed' } },
]);
const thread = (said: Partial<Asked & Held>): Asked & Held => ({ mailbox: 7, status: 'sort', statusRule: null, values: {}, fromAddr: 'news@letters.example', subject: 'Our news', newsletter: false, us: false, answers: false, written: false, ...said });

const cases: [string, Partial<Asked & Held>, string | undefined][] = [
  ['to sort, from a sender a line speaks of', {}, 'dropped'],
  ['to sort, from a sender of a domain that has a line for every mailbox', { fromAddr: 'ann@client.example', mailbox: 9 }, 'closed'],
  ['to sort, from a sender no line speaks of', { fromAddr: 'bob@elsewhere.example' }, undefined],
  ['to sort, in a mailbox the line does not hold for', { mailbox: 9 }, undefined],
  ['to sort, that we began', { us: true }, undefined],
  ['to sort, whose first email answers one saras does not hold', { answers: true }, 'dropped'],
  ['to sort, in which a member writes a reply', { written: true }, undefined],
  ['in our camp, where a member put it', { status: 'ours' }, undefined],
  ['archived already', { status: 'dropped' }, undefined],
];
for (const [what, said, given] of cases) test(`of a thread ${what}, the sorting lines say ${given ?? 'nothing'}`, () => assert.equal(saidBy(SORTING, 'requested', thread(said), lines)?.status, given));

test('the sorting lines are asked when a thread starts and when a member asks, and speak of what stands in the source of the workflow', () => {
  assert.deepEqual([SORTING.kind, SORTING.events, SORTING.from], ['sorting', ['started', 'requested'], 'sort']);
  assert.equal(saidBy(SORTING, 'started', thread({}), lines)?.status, 'dropped');
  assert.equal(saidBy({ ...SORTING, events: ['started'] }, 'requested', thread({}), lines), undefined, 'on an event a rule does not name, it says nothing');
});

test('applied now, a rule moves the threads it speaks of, by the step it gives them, and no other', () => {
  const standing = [thread({}), thread({ fromAddr: 'ann@client.example' }), thread({ fromAddr: 'bob@elsewhere.example' }), thread({ status: 'ours' }), thread({ fromAddr: 'cy@client.example' })].map((t, i) => ({ ...t, id: i + 1 }));
  assert.deepEqual(givenNow(SORTING, standing, lines).map(({ thread, held }) => [thread.id, held.status]), [[1, 'dropped'], [2, 'closed'], [5, 'closed']]);
  assert.deepEqual(givenNow(SORTING, standing, byDomain([])), []);
});

test('applied now, a rule that gives a value and no step changes the threads that lack it, and leaves those a member gave one', () => {
  const topics = byDomain([{ id: 3, pattern: '@client.example', subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { 12: '1' } }]);
  const standing = [{}, { values: { 12: { value: '1', rule: 'sorting' } } }, { values: { 12: { value: '2' } } }, { values: { 12: { value: '2', rule: 'sorting' } } }]
    .map((said, i) => ({ ...thread({ fromAddr: 'ann@client.example', ...said }), id: i + 1 }));
  assert.deepEqual(givenNow(SORTING, standing, topics).map(({ thread, held }) => [thread.id, held]), [
    [1, { status: 'sort', statusRule: null, values: { 12: { value: '1', rule: 'sorting' } } }],
    [4, { status: 'sort', statusRule: null, values: { 12: { value: '1', rule: 'sorting' } } }],
  ]);
});

const welcomed: [string, Partial<Asked & Held>, string | undefined][] = [
  ['to sort, read, in which they wrote last', {}, 'ours'],
  ['to sort, read, in which we wrote last', { oursLast: true }, 'waiting'],
  ['to sort, that we began and nobody answered', { us: true, oursLast: true }, 'waiting'],
  ['to sort, that holds an email nobody read', { unread: true }, undefined],
  ['to sort, in which a member writes a reply', { written: true }, undefined],
  ['solved, where a sorting line put it', { status: 'closed', statusRule: 'sorting' }, undefined],
];
for (const [what, said, given] of welcomed) test(`of a thread ${what}, the welcome says ${given ?? 'nothing'}`, () => assert.equal(saidBy(WELCOME, 'requested', thread(said), null)?.status, given));

test('the welcome is asked only when it is applied now: of a thread that starts, it says nothing', () => {
  assert.deepEqual([WELCOME.kind, WELCOME.events, WELCOME.from], ['welcome', ['requested'], 'sort']);
  assert.equal(saidBy(WELCOME, 'started', thread({}), null), undefined);
});
