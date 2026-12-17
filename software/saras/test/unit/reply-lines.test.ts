// A sorting line may answer a reply (decision 0096): what it answers and where, whether a step is one it names, by key or by kind,
// and what it gives the thread an email of theirs joins, wherever a member had put it. Tables of cases, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { StepKey } from '../../shared/workflow.ts';
import { givenOnReply, newestByThread } from '../../src/domain/rules/computations/replied.ts';
import type { Replied } from '../../src/domain/rules/computations/replied.ts';
import type { Joining } from '../../src/domain/emails/computations/threads.ts';
import { byDomain, mayAnswer, mayBeConditions, mayGive, standsIn } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';

const answers: [string, { on?: unknown; standingIn?: unknown }, unknown][] = [
  ['nothing said: a thread that starts', {}, { on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null }],
  ['a reply, in steps named by key and kind, each once, in order', { on: 'reply', standingIn: ['none', 'sink', 'none'] }, { on: 'reply', standingIn: ['none', 'sink'], afterDays: null, afterHours: null, effect: null }],
  ['a reply, in no step', { on: 'reply', standingIn: [] }, 'rules.invalidSteps'],
  ['a reply, in a step that is none', { on: 'reply', standingIn: ['nowhere'] }, 'rules.invalidSteps'],
  ['a thread that starts, in a step', { on: 'start', standingIn: ['none'] }, 'rules.invalidSteps'],
  ['something else', { on: 'moved', standingIn: ['none'] }, 'rules.invalidSteps'],
];
for (const [what, given, expected] of answers) {
  test(`what a line answers: ${what}`, () => {
    const verdict = mayAnswer(given);
    assert.deepEqual(verdict.ok ? verdict.value : verdict.refusal.problem.code, expected);
  });
}

test('a line on a reply may speak of every reply; a line on a thread that starts may not', () => {
  const every = mayBeConditions({ on: 'reply', standingIn: ['done'] });
  assert.deepEqual(every.ok && every.value, { pattern: null, subject: null, newsletter: false, on: 'reply', standingIn: ['done'], afterDays: null, afterHours: null, effect: null });
  const none = mayBeConditions({});
  assert.equal(none.ok ? 'kept' : none.refusal.problem.code, 'rules.speaksOfNothing');
});

test('a line on a reply may give the step to sort; a line on a thread that starts may not', () => {
  assert.deepEqual([mayGive({ status: 'sort' }, [], 'reply').ok, mayGive({ status: 'sort' }, [], 'start').ok], [true, false]);
});

const stands: [StepKey, string[], boolean][] = [
  ['none', ['none'], true], ['none', ['done'], true], ['ignored', ['none'], false], ['ignored', ['sink'], true], ['todo', ['none', 'sink'], false], ['sort', ['source'], true],
];
for (const [status, named, expected] of stands) test(`a thread in ${status} stands in ${named.join(', ')}: ${expected}`, () => assert.equal(standsIn(named as never, status), expected));

const back = (id: number, said: Partial<Line>): Line => ({ id, pattern: null, subject: null, newsletter: false, on: 'reply', standingIn: ['none', 'ignored'], afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { status: 'sort' }, ...said });
const held = (id: number, status: StepKey): Replied => ({ id, status, statusRule: null, values: {} });
const reply = (thread: number, fromAddr = 'ann@client.example'): Joining => ({ thread, fromAddr, subject: 'Re: Your invoice' });

const moved: [string, Line[], Replied[], Joining[], [number, StepKey][]][] = [
  ['a reply to a solved thread puts it back to sort', [back(1, {})], [held(10, 'none')], [reply(10)], [[10, 'sort']]],
  ['and to an archived one', [back(1, {})], [held(10, 'ignored')], [reply(10)], [[10, 'sort']]],
  ['not to one in our camp, which the line does not name', [back(1, {})], [held(10, 'todo')], [reply(10)], []],
  ['nor where it stands already', [back(1, { gives: { status: 'none' } })], [held(10, 'none')], [reply(10)], []],
  ['a line on a thread that starts does not answer a reply', [back(1, { on: 'start', standingIn: null, pattern: '@client.example' })], [held(10, 'none')], [reply(10)], []],
  ['the most precise line speaks: who wrote before every reply', [back(1, {}), back(2, { pattern: '@client.example', gives: { status: 'todo' } })], [held(10, 'none')], [reply(10)], [[10, 'todo']]],
  ['a line of another mailbox says nothing', [back(1, { mailbox: 8 })], [held(10, 'none')], [reply(10)], []],
  ['a thread a reply joins that is not read says nothing', [back(1, {})], [], [reply(10)], []],
];
for (const [what, lines, threads, replies, expected] of moved) {
  test(`at a fetch of the mailbox 7: ${what}`, () => assert.deepEqual(givenOnReply(7, replies, threads, byDomain(lines)).map(({ id, next }) => [id, next.status]), expected));
}

test('of the replies a batch brings to a thread, oldest first, the newest is asked', () => {
  assert.deepEqual(newestByThread([reply(10, 'a@x.example'), reply(11), reply(10, 'b@x.example')]).map((r) => [r.thread, r.fromAddr]), [[10, 'b@x.example'], [11, 'ann@client.example']]);
});

test('what a reply moves, a rule moved: the thread says so', () => {
  assert.equal(givenOnReply(7, [reply(10)], [held(10, 'none')], byDomain([back(1, {})]))[0]?.next.statusRule, 'sorting');
});
