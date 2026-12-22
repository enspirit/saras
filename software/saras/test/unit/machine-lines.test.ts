// A sorting line may speak only of what a machine sent (decision 0134): what says a machine sent an email, a line of that alone,
// and which line speaks when it meets a thread beside a line of newsletters or of a subject. Tables of cases, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isMachine } from '../../shared/machine.ts';
import type { MachineHeaders } from '../../shared/machine.ts';
import { byDomain, lineSpeaking, mayBeConditions } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Facts, Line } from '../../src/domain/rules/computations/sorting-lines.ts';

const sent: [string, MachineHeaders, string, boolean][] = [
  ['a person writes, and says nothing of it', {}, 'ann@client.example', false],
  ['it says it was generated', { autoSubmitted: 'auto-generated' }, 'billing@shop.example', true],
  ['it answers by itself: an absence', { autoSubmitted: 'auto-replied; owner-email="ann@client.example"' }, 'ann@client.example', true],
  ['it says a person submitted it', { autoSubmitted: 'no' }, 'ann@client.example', false],
  ['it is sent in bulk', { precedence: 'bulk' }, 'team@shop.example', true],
  ['it is of a list, whatever the case', { precedence: ' List ' }, 'team@shop.example', true],
  ['a precedence that says nothing of the kind', { precedence: 'first-class' }, 'ann@client.example', false],
  ['nobody reads its address', {}, 'no-reply@rail.example', true],
  ['the same in one word, in capitals, with what follows', {}, 'NoReply+tickets@rail.example', true],
  ['a service that notifies', {}, 'notifications@forge.example', true],
  ['a mail server that could not deliver', {}, 'MAILER-DAEMON@mx.example', true],
  ['a person whose name starts alike', {}, 'norbert@client.example', false],
  ['an address that only holds the words', {}, 'ann.no-reply-please@client.example', false],
  ['no address at all', {}, '', false],
];
for (const [what, headers, from, expected] of sent) {
  test(`a machine sent it, or not: ${what}`, () => assert.equal(isMachine(headers, from), expected));
}

test('a line may speak of what a machine sent alone, and it is no condition when it is not true', () => {
  const verdict = mayBeConditions({ machine: true });
  assert.deepEqual(verdict.ok && verdict.value, { pattern: null, subject: null, newsletter: false, machine: true, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null });
  const none = mayBeConditions({ machine: false });
  assert.equal(none.ok ? 'kept' : none.refusal.problem.code, 'rules.speaksOfNothing');
});

test('a line may speak of what a person wrote alone, and not of a newsletter or of a machine at once (decision 0136)', () => {
  const verdict = mayBeConditions({ person: true });
  assert.equal(verdict.ok && verdict.value.person, true);
  for (const also of [{ newsletter: true }, { machine: true }]) {
    const both = mayBeConditions({ person: true, ...also });
    assert.equal(both.ok ? 'kept' : both.refusal.problem.code, 'rules.personOrNot');
  }
});

const line = (id: number, said: Partial<Line>): Line => ({ id, pattern: null, subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { status: 'closed' }, ...said });
const receipt: Facts = { fromAddr: 'no-reply@shop.example', subject: 'Your receipt for order 118', newsletter: false, machine: true, status: 'sort' };

const speaking: [string, Line[], Facts, number | undefined][] = [
  ['a line of machines speaks of what a machine sent', [line(1, { machine: true })], receipt, 1],
  ['and of nothing a person wrote', [line(1, { machine: true })], { ...receipt, machine: false }, undefined],
  ['nor of a thread that does not say who sent it', [line(1, { machine: true })], { fromAddr: 'ann@client.example', subject: 'Hello', newsletter: false, status: 'sort' }, undefined],
  ['with words of the subject, it speaks before the one without', [line(1, { machine: true }), line(2, { machine: true, subject: 'receipt' })], receipt, 2],
  ['and needs both', [line(2, { machine: true, subject: 'receipt' })], { ...receipt, machine: false }, undefined],
  ['a newsletter a machine sent is a newsletter first', [line(1, { machine: true }), line(2, { newsletter: true })], { ...receipt, newsletter: true }, 2],
  ['the sender speaks before either', [line(1, { machine: true }), line(2, { pattern: '@shop.example' })], receipt, 2],
  ['a line of persons speaks of what is neither', [line(1, { person: true })], { ...receipt, machine: false }, 1],
  ['not of what a machine sent', [line(1, { person: true })], receipt, undefined],
  ['nor of a newsletter', [line(1, { person: true })], { ...receipt, machine: false, newsletter: true }, undefined],
  ['words of a subject speak before it, and a sender before both', [line(1, { person: true }), line(2, { subject: 'receipt' }), line(3, { pattern: '@shop.example' })], { ...receipt, machine: false }, 3],
  ['of two lines alike, the one of machines speaks before the one of any email', [line(1, { subject: 'receipt' }), line(2, { subject: 'receipt', machine: true })], receipt, 2],
];
for (const [what, lines, facts, expected] of speaking) {
  test(`which line speaks, in the mailbox 7: ${what}`, () => assert.equal(lineSpeaking(byDomain(lines), 7, facts)?.id, expected));
}
