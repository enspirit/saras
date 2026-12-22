// A rule answers three moments of a conversation (decision 0126): what a line answers, and where; what a line on someone writing
// again gives the thread an email joins; and a conversation that starts, whatever its first email answers. Tables of cases, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { StepKey } from '../../shared/workflow.ts';
import { givenOnWrite } from '../../src/domain/rules/computations/written-again.ts';
import type { Joined } from '../../src/domain/rules/computations/written-again.ts';
import { SORTING, saidBy } from '../../src/domain/rules/computations/rules.ts';
import type { Asked, RuleEvent } from '../../src/domain/rules/computations/rules.ts';
import { byDomain, mayAnswer, mayBeConditions, mayGive, standsIn } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';

const answers: [string, { on?: unknown; standingIn?: unknown; afterDays?: unknown }, unknown][] = [
  ['nothing said: a conversation that starts', {}, { on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null }],
  ['a conversation that starts, in a step', { on: 'start', standingIn: ['closed'] }, 'rules.invalidSteps'],
  ['a reply, which no line answers any more', { on: 'reply', standingIn: ['closed'] }, 'rules.invalidEvent'],
  ['any email, which no line answers any more', { on: 'email' }, 'rules.invalidEvent'],
  ['something else', { on: 'moved' }, 'rules.invalidEvent'],
  ['someone writes again, in steps', { on: 'write', standingIn: ['closed', 'active', 'closed'] }, { on: 'write', standingIn: ['active', 'closed'], afterDays: null, afterHours: null, effect: null }],
  ['someone writes again, in no step', { on: 'write' }, 'rules.invalidSteps'],
  ['someone writes again, after some days', { on: 'write', standingIn: ['closed'], afterDays: 3 }, 'rules.invalidDays'],
];
for (const [what, given, expected] of answers) {
  test(`what a line answers: ${what}`, () => {
    const verdict = mayAnswer(given);
    assert.deepEqual(verdict.ok ? verdict.value : verdict.refusal.problem.code, expected);
  });
}

test('a line on a conversation that starts speaks of something, and gives no step to sort', () => {
  const none = mayBeConditions({});
  assert.equal(none.ok ? 'kept' : none.refusal.problem.code, 'rules.speaksOfNothing');
  assert.equal(mayGive({ status: 'sort' }, [], 'start').ok, false);
});

const stands: [StepKey, string[], boolean][] = [
  ['closed', ['closed'], true], ['closed', ['done'], true], ['dropped', ['closed'], false], ['dropped', ['sink'], true], ['ours', ['closed', 'sink'], false], ['sort', ['source'], true],
];
for (const [status, named, expected] of stands) test(`a thread in ${status} stands in ${named.join(', ')}: ${expected}`, () => assert.equal(standsIn(named as never, status), expected));

const line = (id: number, said: Partial<Line>): Line => ({ id, pattern: 'promo@shop.example', subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { status: 'dropped' }, ...said });
const asked = (said: Partial<Asked>): Asked => ({ mailbox: 7, status: 'sort', fromAddr: 'promo@shop.example', subject: 'Re: Sale', newsletter: false, us: false, answers: false, written: false, ...said });
const DROP = line(2, {});

const started: [string, RuleEvent, Partial<Asked>, StepKey | undefined][] = [
  ['a conversation it starts', 'started', {}, 'dropped'],
  ['one whose first email answers an email saras does not hold', 'started', { answers: true }, 'dropped'],
  ['applied now, to a conversation to sort', 'requested', {}, 'dropped'],
  ['but not to one a member wrote a reply in', 'requested', { written: true }, undefined],
  ['nor to one we began', 'requested', { us: true }, undefined],
  ['nor to one that stands elsewhere than to sort', 'requested', { status: 'ours' }, undefined],
  ['of another sender, nothing', 'started', { fromAddr: 'ann@client.example' }, undefined],
];
for (const [what, event, said, expected] of started) {
  test(`a line on a conversation that starts, ${what}: ${expected ?? 'nothing'}`, () => assert.equal(saidBy(SORTING, event, asked(said), byDomain([DROP]))?.status, expected));
}

const BACK = line(5, { pattern: null, on: 'write', standingIn: ['active', 'done'], gives: { status: 'sort' } });
const held = (id: number, status: StepKey): Joined => ({ id, status, statusRule: null, values: { 12: { value: '3' } } });
const joins = (thread: number, fromAddr = 'ann@client.example', subject = 'Re: Quote') => ({ thread, fromAddr, subject });
const written = (threads: Joined[], lines: Line[], emails = threads.map(({ id }) => joins(id))): [number, StepKey][] =>
  givenOnWrite(7, emails, threads, byDomain(lines)).map(({ id, next }) => [id, next.status]);

const writes: [string, Joined[], Line[], [number, StepKey][]][] = [
  ['a solved conversation comes back to sort', [held(10, 'closed')], [BACK], [[10, 'sort']]],
  ['and one in our camp, or in theirs', [held(10, 'ours'), held(11, 'waiting')], [BACK], [[10, 'sort'], [11, 'sort']]],
  ['not an archived one, which the line does not name', [held(10, 'dropped')], [BACK], []],
  ['nothing, without a line on someone writing', [held(10, 'closed')], [DROP], []],
  ['the most precise line speaks: of who wrote, before anyone', [held(10, 'closed')], [BACK, line(6, { pattern: '@client.example', on: 'write', standingIn: ['closed'], gives: { status: 'ours' } })], [[10, 'ours']]],
];
for (const [what, threads, lines, expected] of writes) test(`someone writes again: ${what}`, () => assert.deepEqual(written(threads, lines), expected));

test('someone writes again: the newest email of a thread is asked', () => {
  const lines = [line(6, { pattern: '@client.example', on: 'write', standingIn: ['closed'], gives: { status: 'ours' } })];
  assert.deepEqual(written([held(10, 'closed')], lines, [joins(10), joins(10, 'bob@other.example')]), []);
});

test('what a line on someone writing moved: the thread says so, and keeps its values', () => {
  const [moved] = givenOnWrite(7, [joins(10)], [held(10, 'closed')], byDomain([BACK]));
  assert.deepEqual([moved?.next.statusRule, moved?.next.values], ['sorting', { 12: { value: '3' } }]);
});
