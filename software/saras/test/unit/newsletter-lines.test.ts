// A sorting line may speak of newsletters (decision 0090): what says an email is one, a line of newsletters alone, and which line
// speaks when it meets a thread beside a line of its sender or of its subject. Tables of cases, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isNewsletter } from '../../shared/rule.ts';
import type { ListHeaders } from '../../shared/rule.ts';
import { byDomain, lineSpeaking, mayBeConditions } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';

const headers: [string, ListHeaders, boolean][] = [
  ['it says how to unsubscribe', { listUnsubscribe: '<mailto:leave@news.example>' }, true],
  ['it names its list', { listId: '<weekly.news.example>' }, true],
  ['it says neither', { listUnsubscribe: '', listId: '' }, false],
  ['it was fetched before its headers were kept', {}, false],
];
for (const [what, said, expected] of headers) test(`an email is a newsletter when ${what}: ${expected}`, () => assert.equal(isNewsletter(said), expected));

test('a line may speak of newsletters alone, and newsletters is no condition when it is not true', () => {
  const verdict = mayBeConditions({ newsletter: true });
  assert.deepEqual(verdict.ok && verdict.value, { pattern: null, subject: null, newsletter: true, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null });
  const none = mayBeConditions({ newsletter: false });
  assert.equal(none.ok ? 'kept' : none.refusal.problem.code, 'rules.speaksOfNothing');
});

const line = (id: number, said: Partial<Line>): Line => ({ id, pattern: null, subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { status: 'dropped' }, ...said });
const news = { fromAddr: 'weekly@news.example', subject: 'Ten things to read', newsletter: true, status: 'sort' as const };

const speaking: [string, Line[], typeof news, number | undefined][] = [
  ['a line of newsletters speaks of a newsletter, whoever sent it', [line(1, { newsletter: true })], news, 1],
  ['and of nothing else', [line(1, { newsletter: true })], { ...news, newsletter: false }, undefined],
  ['a line of its sender speaks before a line of every newsletter', [line(1, { newsletter: true }), line(2, { pattern: '@news.example' })], news, 2],
  ['a line of its sender and of newsletters speaks before the sender alone', [line(1, { pattern: '@news.example' }), line(2, { pattern: '@news.example', newsletter: true })], news, 2],
  ['the words of its subject speak before newsletters alone', [line(1, { newsletter: true }), line(2, { subject: 'ten things' })], news, 2],
  ['a line of the subject and of newsletters needs both', [line(1, { subject: 'ten things', newsletter: true })], { ...news, newsletter: false }, undefined],
];
for (const [what, lines, facts, expected] of speaking) {
  test(`which line speaks, in the mailbox 7: ${what}`, () => assert.equal(lineSpeaking(byDomain(lines), 7, facts)?.id, expected));
}
