// The lines on a stay (decision 0099): what such a line may say, a step at least and a number of days; and what the lines due give
// a thread: what the most precise of those it meets says.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mayBeConditions, mayGive } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';
import { lineOnStay, mayStay } from '../../src/domain/rules/computations/stay-lines.ts';
import type { Staying } from '../../src/domain/rules/computations/stay-lines.ts';

const said: [string, Parameters<typeof mayStay>[0], unknown][] = [
  ['steps and days', { standingIn: ['closed', 'done', 'closed'], afterDays: 7 }, { on: 'stay', standingIn: ['closed', 'done'], effect: null, afterDays: 7, afterHours: null }],
  ['no step', { afterDays: 7 }, 'rules.invalidSteps'],
  ['what is no step', { standingIn: ['spam'], afterDays: 7 }, 'rules.invalidSteps'],
  ['no day', { standingIn: ['closed'] }, 'rules.invalidDays'],
  ['no whole day', { standingIn: ['closed'], afterDays: 0 }, 'rules.invalidDays'],
  ['half a day', { standingIn: ['closed'], afterDays: 1.5 }, 'rules.invalidDays'],
  ['more than a year', { standingIn: ['closed'], afterDays: 366 }, 'rules.invalidDays'],
];
for (const [what, given, expected] of said) {
  test(`a line on a stay says: ${what}`, () => {
    const verdict = mayStay(given);
    assert.deepEqual(verdict.ok ? verdict.value : verdict.refusal.problem.code, expected);
  });
}

test('a line on a stay says days, and a case may; one on a thread that starts says none; a stay may speak of every thread, and give any step', () => {
  assert.equal(mayBeConditions({ pattern: '@client.example', afterDays: 7 }).ok, false);
  assert.equal(mayBeConditions({ on: 'in', standingIn: ['sink'], effect: 'delete', afterDays: 7 }).ok, true);
  assert.equal(mayBeConditions({ on: 'stay', standingIn: ['closed'], afterDays: 7 }).ok, true);
  assert.deepEqual(mayGive({ status: 'sort' }, [], 'stay'), { ok: true, value: { status: 'sort' } });
});

const line = (id: number, said: Partial<Line>): Line => ({ id, pattern: null, subject: null, newsletter: false, machine: false, person: false, on: 'stay', standingIn: ['closed'], effect: null, afterDays: 7, afterHours: null, having: null, mailbox: null, gives: {}, ...said });
const THREAD: Staying = { fromAddr: 'news@shop.example', subject: 'Our sales', newsletter: true, status: 'closed', values: { 12: '2' } };
const ARCHIVED = line(1, { gives: { status: 'dropped' } });

const stays: [string, Line[], Partial<Staying>, unknown][] = [
  ['a line gives what it says', [ARCHIVED], {}, { status: 'dropped' }],
  ['in another step, nothing', [ARCHIVED], { status: 'ours' }, undefined],
  ['a step named by its kind', [line(1, { standingIn: ['done'], gives: { 12: '1' } })], {}, { 12: '1' }],
  ['the most precise line speaks', [ARCHIVED, line(2, { pattern: '@shop.example', gives: { status: 'ours' } })], {}, { status: 'ours' }],
  ['a line of newsletters says nothing of another email', [line(1, { newsletter: true, gives: { status: 'dropped' } })], { newsletter: false }, undefined],
  ['a line that asks a value says nothing of a thread that has another', [line(1, { having: { 12: ['1'] }, gives: { status: 'dropped' } })], {}, undefined],
  ['a line of another mailbox says nothing', [line(1, { mailbox: 9, gives: { status: 'dropped' } })], {}, undefined],
];
for (const [what, lines, thread, expected] of stays) test(`of a thread that stays: ${what}`, () => assert.deepEqual(lineOnStay(lines, 1, { ...THREAD, ...thread })?.gives, expected));

test('a line on a stay says days, never hours, which only a case says', () => {
  assert.equal(mayBeConditions({ on: 'stay', standingIn: ['closed'], afterHours: 4 }).ok, false);
  assert.equal(mayBeConditions({ on: 'stay', standingIn: ['closed'], afterDays: 7, afterHours: 4 }).ok, false);
  assert.equal(mayBeConditions({ pattern: '@client.example', afterHours: 4 }).ok, false);
});
