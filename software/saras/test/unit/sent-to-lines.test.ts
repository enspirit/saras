// A sorting line may speak of who an email was sent to (decision 0159): what a line may say of it, whom it meets, in To and in Cc, and
// which line speaks when it meets an email beside a line of its sender or of its subject. Tables of cases, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sentToOf } from '../../src/domain/emails/computations/recipients.ts';
import { byDomain, lineSpeaking, mayBeConditions } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Facts, Line } from '../../src/domain/rules/computations/sorting-lines.ts';

const said: [string, unknown, string][] = [
  ['an address, kept in lower case', ' Security@Corp.Example ', 'security@corp.example'],
  ['everyone at a domain', '@corp.example', '@corp.example'],
  ['a glob of one domain', 'sales*@corp.example', 'sales*@corp.example'],
  ['a name alone', 'security', 'rules.invalidSentTo'],
  ['every domain', 'security@*', 'rules.invalidSentTo'],
  ['nothing', '', 'rules.invalidSentTo'],
];
for (const [what, sentTo, expected] of said) {
  test(`a line says who an email was sent to, alone: ${what}`, () => {
    const verdict = mayBeConditions({ sentTo });
    assert.equal(verdict.ok ? verdict.value.sentTo : verdict.refusal.problem.code, expected);
  });
}

const line = (id: number, also: Partial<Line>): Line => ({ id, pattern: null, subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { status: 'ours' }, ...also });
const group = line(1, { sentTo: 'security@corp.example' });
const report: Facts = { fromAddr: 'ann@client.example', subject: 'A flaw', recipients: ['bob@corp.example', 'Security@corp.example'], newsletter: false, status: 'sort' };

const speaking: [string, Line[], Facts, number | undefined][] = [
  ['one of those it was sent to is enough, whatever the case', [group], report, 1],
  ['not when it was sent to somebody else', [group], { ...report, recipients: ['bob@corp.example'] }, undefined],
  ['nor when it says nobody', [group], { ...report, recipients: undefined }, undefined],
  ['nor when who wrote it is who the line says', [group], { ...report, fromAddr: 'security@corp.example', recipients: ['bob@corp.example'] }, undefined],
  ['a domain meets anyone at it', [line(1, { sentTo: '@corp.example' })], report, 1],
  ['a glob, a name that starts so', [line(1, { sentTo: 'sec*@corp.example' })], report, 1],
  ['an address before a domain', [line(1, { sentTo: '@corp.example' }), line(2, { sentTo: 'security@corp.example' })], report, 2],
  ['before words of the subject, though written later', [line(1, { subject: 'flaw' }), line(2, { sentTo: 'security@corp.example' })], report, 2],
  ['after who wrote', [group, line(2, { pattern: '@client.example' })], report, 2],
  ['both before who wrote alone', [line(1, { pattern: '@client.example' }), line(2, { pattern: '@client.example', sentTo: 'security@corp.example' })], report, 2],
];
for (const [what, lines, facts, expected] of speaking) test(`which line speaks: ${what}`, () => assert.equal(lineSpeaking(byDomain(lines), 7, facts)?.id, expected));

test('an email was sent to those of To and of Cc', () => {
  const at = (address: string) => ({ name: '', address });
  assert.deepEqual(sentToOf({ to: [at('a@x.example')], cc: [at('b@x.example')] }), ['a@x.example', 'b@x.example']);
  assert.deepEqual(sentToOf({}), []);
});
