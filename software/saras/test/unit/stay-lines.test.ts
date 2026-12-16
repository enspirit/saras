// The lines on a stay (decision 0099): what such a line may say, a step at least and a number of days, and, of a mailbox rule, what
// it asks, which may be to delete; and what the lines due say of a thread: the most precise sorting line gives, every mailbox line asks.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { askedBy, mayAsk } from '../../src/domain/rules/computations/mailbox-lines.ts';
import { mayBeConditions, mayGive } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';
import { mayStay, saidOfStay } from '../../src/domain/rules/computations/stay-lines.ts';
import type { Staying } from '../../src/domain/rules/computations/stay-lines.ts';
import { labelsOf } from '../../src/tooling/mail/gmail/change.ts';
import { inTheMailbox } from '../../shared/rule.ts';

const said: [string, Parameters<typeof mayStay>[0], unknown][] = [
  ['steps and days: a sorting rule, which asks nothing', { standingIn: ['none', 'done', 'none'], afterDays: 7 }, { on: 'stay', standingIn: ['done', 'none'], reaching: null, asks: null, afterDays: 7 }],
  ['with what it asks: a mailbox rule', { standingIn: ['sink'], afterDays: 3, asks: ['delete'] }, { on: 'stay', standingIn: ['sink'], reaching: null, asks: ['delete'], afterDays: 3 }],
  ['no step', { afterDays: 7 }, 'rules.invalidSteps'],
  ['what is no step', { standingIn: ['spam'], afterDays: 7 }, 'rules.invalidSteps'],
  ['a step it reaches', { standingIn: ['none'], reaching: ['sink'], afterDays: 7 }, 'rules.invalidSteps'],
  ['no day', { standingIn: ['none'] }, 'rules.invalidDays'],
  ['no whole day', { standingIn: ['none'], afterDays: 0 }, 'rules.invalidDays'],
  ['half a day', { standingIn: ['none'], afterDays: 1.5 }, 'rules.invalidDays'],
  ['more than a year', { standingIn: ['none'], afterDays: 366 }, 'rules.invalidDays'],
  ['asking nothing', { standingIn: ['none'], afterDays: 7, asks: [] }, 'rules.invalidAsks'],
];
for (const [what, given, expected] of said) {
  test(`a line on a stay says: ${what}`, () => {
    const verdict = mayStay(given);
    assert.deepEqual(verdict.ok ? verdict.value : verdict.refusal.problem.code, expected);
  });
}

test('only a line on a stay says days; it may speak of every thread, and give any step', () => {
  assert.equal(mayBeConditions({ pattern: '@client.example', afterDays: 7 }).ok, false);
  assert.equal(mayBeConditions({ on: 'move', asks: ['read'], afterDays: 7 }).ok, false);
  assert.equal(mayBeConditions({ on: 'stay', standingIn: ['none'], afterDays: 7 }).ok, true);
  assert.deepEqual(mayGive({ status: 'sort' }, [], 'stay'), { ok: true, value: { status: 'sort' } });
});

test('deleted is one place: asked alone, or with read; said before archived and put back where lines ask several', () => {
  assert.deepEqual(mayAsk(['delete', 'read']), { ok: true, value: ['read', 'delete'] });
  assert.equal(mayAsk(['delete', 'archive']).ok, false);
  assert.equal(mayAsk(['delete', 'back']).ok, false);
  const moves = (['archive', 'delete', 'read'] as const).map((ask, id) => line(id, { on: 'move', standingIn: null, afterDays: null, asks: [ask] }));
  assert.deepEqual(askedBy(moves, 1, { ...THREAD, from: 'todo', to: 'ignored' }), ['read', 'delete']);
  assert.deepEqual(labelsOf({ messageIds: [], read: false, archive: false, back: false, trash: true, watched: 'INBOX', archiveFolder: null }), { removeLabelIds: ['INBOX'], addLabelIds: ['TRASH'] });
});

test('a line that asks its mailbox is a mailbox rule, whatever it answers', () => {
  assert.deepEqual([inTheMailbox(line(1, { asks: ['delete'] })), inTheMailbox(line(1, {})), inTheMailbox({ asks: [] })], [true, false, true]);
});

const line = (id: number, said: Partial<Line>): Line => ({ id, pattern: null, subject: null, newsletter: false, on: 'stay', standingIn: ['none'], reaching: null, asks: null, afterDays: 7, having: null, mailbox: null, gives: {}, ...said });
const THREAD: Staying = { fromAddr: 'news@shop.example', subject: 'Our sales', newsletter: true, status: 'none', values: { 12: '2' } };
const ARCHIVED = line(1, { gives: { status: 'ignored' } });

const stays: [string, Line[], Partial<Staying>, { gives: unknown; asks: string[] }][] = [
  ['a sorting line gives what it says', [ARCHIVED], {}, { gives: { status: 'ignored' }, asks: [] }],
  ['in another step, nothing', [ARCHIVED], { status: 'todo' }, { gives: undefined, asks: [] }],
  ['a step named by its kind', [line(1, { standingIn: ['done'], gives: { 12: '1' } })], {}, { gives: { 12: '1' }, asks: [] }],
  ['the most precise sorting line speaks', [ARCHIVED, line(2, { pattern: '@shop.example', gives: { status: 'todo' } })], {}, { gives: { status: 'todo' }, asks: [] }],
  ['a line of newsletters says nothing of another email', [line(1, { newsletter: true, gives: { status: 'ignored' } })], { newsletter: false }, { gives: undefined, asks: [] }],
  ['a line that asks a value says nothing of a thread that has another', [line(1, { having: { 12: ['1'] }, gives: { status: 'ignored' } })], {}, { gives: undefined, asks: [] }],
  ['a line of another mailbox says nothing', [line(1, { mailbox: 9, gives: { status: 'ignored' } })], {}, { gives: undefined, asks: [] }],
  ['every mailbox line it meets asks, beside what the sorting line gives', [ARCHIVED, line(2, { asks: ['read'] }), line(3, { newsletter: true, asks: ['delete'] })], {}, { gives: { status: 'ignored' }, asks: ['read', 'delete'] }],
];
for (const [what, lines, thread, expected] of stays) test(`of a thread that stays: ${what}`, () => assert.deepEqual(saidOfStay(lines, 1, { ...THREAD, ...thread }), expected));
