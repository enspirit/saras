// Which lines sorted a conversation (decision 0156): the one kept as it spoke, and none for a conversation sorted before it was
// kept; and the headers told beside. A table of cases, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { headersKept } from '../../src/domain/emails/computations/headers.ts';
import { STARTING, givenByLine } from '../../src/domain/rules/computations/given.ts';
import { rulesOf } from '../../src/domain/rules/computations/rules-of-email.ts';
import type { Sorted } from '../../src/domain/rules/computations/rules-of-email.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';

const line = (id: number, said: Partial<Line>): Line => ({ id, pattern: '@shop.example', subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, effect: null, afterDays: null, afterHours: null, having: null, mailbox: null, gives: { status: 'dropped' }, ...said });
const thread = (said: Partial<Sorted>): Sorted => ({ status: 'dropped', statusRule: 'sorting', values: {}, lines: {}, ...said });
const BY_RULE = { value: '1', rule: 'sorting' };

const cases: [string, Line[], Partial<Sorted>, [number, string][], boolean][] = [
  ['the line kept, whatever line would speak now', [line(1, {}), line(2, { pattern: 'news@shop.example' })], { lines: { status: 1 } }, [[1, 'kept']], false],
  ['a line that gives something else since', [line(1, { gives: { status: 'closed' } })], { lines: { status: 1 } }, [[1, 'changed']], false],
  ['a line taken away since, and none is guessed in its place', [line(2, {})], { lines: { status: 1 } }, [], true],
  ['nothing kept, and none is guessed, though a line gives the same now', [line(1, {})], {}, [], true],
  ['moved by a member since: nothing of its step, whatever is kept', [line(1, {})], { statusRule: null, lines: { status: 1 } }, [], false],
  ['a step and a value of two lines, the step first', [line(1, { gives: { 12: '1' } }), line(2, {})], { values: { 12: BY_RULE }, lines: { 12: 1, status: 2 } }, [[2, 'kept'], [1, 'kept']], false],
  ['a step and a value of one line, named once', [line(1, { gives: { status: 'dropped', 12: '1' } })], { values: { 12: BY_RULE }, lines: { 12: 1, status: 1 } }, [[1, 'kept']], false],
  ['a value a member gave is no rule\'s', [line(1, {})], { statusRule: null, values: { 12: { value: '1' } }, lines: { 12: 1 } }, [], false],
];
for (const [what, lines, said, rules, unknown] of cases) {
  test(`the rules of a conversation: ${what}`, () => {
    const found = rulesOf(lines, thread(said));
    assert.deepEqual([found.rules.map((rule) => [rule.line.id, rule.known]), found.unknown], [rules, unknown]);
  });
}

test('a line is kept for what it changed, and not for what was there', () => {
  const next = { status: 'dropped' as const, statusRule: 'sorting' as const, values: { 12: BY_RULE, 13: { value: '2' } } };
  assert.deepEqual(givenByLine({ ...STARTING, values: { 13: { value: '2' } } }, next, 5), { status: 5, 12: 5 });
  assert.deepEqual(givenByLine(STARTING, next, undefined), {});
});

test('the headers kept are told by their names, those the email had; of a List-* header kept as there, no value', () => {
  const row = { from_name: 'Shop', from_addr: 'news@shop.example', reply_to: '', to_json: '[{"name":"","address":"me@corp.example"}]', cc_json: '[]', subject: 'Our sales', date: new Date(0), message_id: '<a@shop.example>', in_reply_to: '', refs: '', headers_json: '{"listUnsubscribe":"yes","listId":"<list.shop.example>","precedence":"bulk","autoSubmitted":""}' };
  assert.deepEqual(headersKept(row).map(({ name, value }) => [name, value]), [
    ['From', 'Shop <news@shop.example>'], ['To', 'me@corp.example'], ['Subject', 'Our sales'], ['Date', 'Thu, 01 Jan 1970 00:00:00 GMT'], ['Message-ID', '<a@shop.example>'],
    ['List-Unsubscribe', null], ['List-Id', '<list.shop.example>'], ['Precedence', 'bulk'],
  ]);
});
