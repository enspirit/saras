// The sorting lines, a rule of the organisation (decision 0071): what a pattern is, whether an address meets it, which of the lines an
// address meets speaks, and what the threads a batch starts are given (rules/computations/). Tables of cases, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Attribute } from '../../shared/attribute.ts';
import { domainPattern, kindOfPattern } from '../../shared/rule.ts';
import type { Gives } from '../../shared/rule.ts';
import { byDomain, lineSpeaking, mayBePattern, mayGive, meets } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';
import { startingBy } from '../../src/domain/rules/computations/started.ts';
import { SORTING, saidBy } from '../../src/domain/rules/computations/rules.ts';
import type { Asked } from '../../src/domain/rules/computations/rules.ts';

/** The sorting lines, asked at start of these lines, as the software asks them (rules/state/rules.ts). */
const asking = (lines: Line[]) => [(thread: Asked) => ((gives) => gives && { gives, rule: SORTING.kind })(saidBy(SORTING, 'started', thread, byDomain(lines)))];

const kept: [string, string, string | null][] = [
  ['an address is kept in lower case, without the spaces around it', '  Ann@Client.Example ', 'ann@client.example'],
  ['a domain starts with its @', '@client.example', '@client.example'],
  ['a glob holds its stars before the @', 'no-reply*@client.example', 'no-reply*@client.example'],
  ['a star in the domain says nobody: a line names one domain', '*@*.client.example', null],
  ['every sender is nobody', '*@*', null],
  ['every domain that ends alike is nobody', '@*.example', null],
  ['a name without an @ says nobody', 'client.example', null],
  ['nothing after the @ says nobody', 'ann@', null],
  ['two @ say nobody', 'ann@client@example', null],
  ['a space inside says nobody', 'ann smith@client.example', null],
  ['more than 200 characters is a page', `${'a'.repeat(200)}@x`, null],
];

for (const [what, pattern, expected] of kept) {
  test(`a pattern: ${what}`, () => {
    const verdict = mayBePattern(pattern);
    assert.equal(verdict.ok ? verdict.value : null, expected);
  });
}

const kinds: [string, string][] = [['ann@client.example', 'address'], ['@client.example', 'domain'], ['*@client.example', 'glob'], ['no-reply*@client.example', 'glob']];
for (const [pattern, kind] of kinds) test(`${pattern} is ${kind === 'address' ? 'an' : 'a'} ${kind}`, () => assert.equal(kindOfPattern(pattern), kind));

test('everyone at the domain of an address is its @ and what follows, in lower case; of no address, nothing', () => {
  assert.equal(domainPattern('Ann@Client.Example'), '@client.example');
  assert.equal(domainPattern('nobody'), undefined);
  assert.equal(domainPattern('ann@'), undefined);
});

const met: [string, string, string, boolean][] = [
  ['an address meets itself, whatever its case', 'ann@client.example', 'Ann@Client.Example', true],
  ['an address is not met by another at its domain', 'ann@client.example', 'bob@client.example', false],
  ['a domain is met by anyone at it', '@client.example', 'bob@client.example', true],
  ['a domain is not met by a domain under it', '@client.example', 'bob@mail.client.example', false],
  ['a domain is not met by one that ends as it does', '@client.example', 'bob@notclient.example', false],
  ['a domain is not met by itself alone', '@client.example', '@client.example', false],
  ['a star is anything, nothing too', 'bob*@client.example', 'bob@client.example', true],
  ['a glob is of its domain, and of none under it', '*@client.example', 'bob@mail.client.example', false],
  ['nor of one that ends as it does', 'bob*@client.example', 'bob@notclient.example', false],
  ['what is no star is read as it is written: a dot is a dot', '*@client.example', 'bob@clientxexample', false],
  ['a glob says the whole name', 'no-reply*@client.example', 'bob+no-reply@client.example', false],
  ['the parts between the stars are found in order', '*ann*bob*@client.example', 'bob.ann@client.example', false],
  ['a part is not found twice in the same letters', 'ab*ba@client.example', 'aba@client.example', false],
  ['a star takes the first place a part is found at, and a later one still fits', '*a*a@b', 'aaa@b', true],
  ['many stars cost nothing more: an address that almost fits is refused at once', `${'*a'.repeat(30)}@b`, `${'a'.repeat(150)}@c`, false],
];

for (const [what, pattern, address, expected] of met) test(`meeting: ${what}`, () => assert.equal(meets(pattern, address), expected));

const line = (id: number, pattern: string, mailbox: number | null = null): Line => ({ id, pattern, subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox, gives: { status: 'dropped' } });

const speaking: [string, Line[], string, number | undefined][] = [
  ['no line, nothing is said', [], 'ann@client.example', undefined],
  ['a line the address does not meet says nothing', [line(1, '@other.example')], 'ann@client.example', undefined],
  ['a line of another mailbox says nothing', [line(1, 'ann@client.example', 8)], 'ann@client.example', undefined],
  ['an address speaks before its domain', [line(1, '@client.example'), line(2, 'ann@client.example')], 'ann@client.example', 2],
  ['a domain speaks before a glob', [line(1, '*@client.example'), line(2, '@client.example')], 'ann@client.example', 2],
  ['an address for every mailbox speaks before a domain of the mailbox', [line(1, '@client.example', 7), line(2, 'ann@client.example')], 'ann@client.example', 2],
  ['of the same pattern, the line of the mailbox speaks before the one for all', [line(1, '@client.example'), line(2, '@client.example', 7)], 'ann@client.example', 2],
  ['of two globs, the longer speaks', [line(1, 'a*@client.example'), line(2, 'an*@client.example')], 'ann@client.example', 2],
  ['of two globs as long, the older speaks', [line(2, '*n@client.example'), line(1, 'a*@client.example')], 'ann@client.example', 1],
];

for (const [what, lines, address, expected] of speaking) {
  test(`which line speaks, in the mailbox 7: ${what}`, () => assert.equal(lineSpeaking(byDomain(lines), 7, { fromAddr: address, subject: 'Hello', newsletter: false, status: 'sort' })?.id, expected));
}

test('where a line puts a thread is a step of the workflow, and not the one to sort', () => {
  assert.deepEqual(['dropped', 'closed', 'ours', 'waiting', 'sort', 'elsewhere'].map((status) => mayGive({ status }, ATTRIBUTES).ok), [true, true, true, true, false, false]);
});

const ATTRIBUTES: Attribute[] = [
  { key: 'status', name: 'Stands in', kind: 'choice', values: [{ key: 'sort', label: 'To sort' }, { key: 'dropped', label: 'Archived' }], system: true },
  { key: '12', name: 'Topic', kind: 'choice', values: [{ key: '1', label: 'Billing' }, { key: '2', label: 'Sales' }], system: false },
  { key: '13', name: 'Who', kind: 'member', values: [{ key: '1001', label: 'ann@corp.example' }], system: false },
];

const gives: [string, unknown, string | Gives][] = [
  ['a step and a topic', { status: 'dropped', 12: '1' }, { status: 'dropped', 12: '1' }],
  ['a topic, and no step: the thread stays where it stands', { 12: '2' }, { 12: '2' }],
  ['a member, for an attribute of members', { 13: '1001' }, { 13: '1001' }],
  ['a value left blank is no value', { status: '', 12: '1', 13: null }, { 12: '1' }],
  ['nothing', {}, 'rules.givesNothing'],
  ['nothing but blanks', { status: '', 12: '' }, 'rules.givesNothing'],
  ['no record', 'dropped', 'rules.givesNothing'],
  ['a value the attribute does not have', { 12: '9' }, 'rules.invalidGives'],
  ['a member who is not one', { 13: '4242' }, 'rules.invalidGives'],
  ['an attribute the organisation does not have', { 99: '1' }, 'rules.invalidGives'],
  ['the step where a thread starts, beside a topic', { status: 'sort', 12: '1' }, 'rules.invalidGives'],
];
for (const [what, given, expected] of gives) {
  test(`what a line gives: ${what}`, () => {
    const verdict = mayGive(given, ATTRIBUTES);
    assert.deepEqual(verdict.ok ? verdict.value : verdict.refusal.problem.code, expected);
  });
}

test('the threads a batch starts are given what the sorting lines say of the email that starts each, and the others are only started', () => {
  const emails = ['news@letters.example', 'ann@client.example', 'bob@client.example', 'news@letters.example'].map((fromAddr) => ({ fromAddr, subject: 'Hello', inReplyTo: '' }));
  // The second joins a thread that is kept; the third answers in the thread the first started; the fourth starts its own.
  const placed = [{ key: 'm:<a>' }, { id: 12 }, { key: 'm:<a>' }, { key: 'm:<b>' }];
  const lines: Line[] = [{ id: 1, pattern: '@client.example', subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { status: 'closed' } }];
  assert.deepEqual(startingBy(emails, placed, 7, asking(lines)), [{ key: 'm:<a>' }, { key: 'm:<b>' }]);
  assert.deepEqual(startingBy(emails, placed, 7, asking([...lines, { id: 2, pattern: 'news@letters.example', subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: 7, gives: { status: 'dropped' } }])), [
    { key: 'm:<a>', status: 'dropped', rule: 'sorting' },
    { key: 'm:<b>', status: 'dropped', rule: 'sorting' },
  ]);
  assert.deepEqual(startingBy(emails, placed, 7, []), [{ key: 'm:<a>' }, { key: 'm:<b>' }], 'without rules, every thread starts to sort');
});

test('a thread that starts is given the values a line gives, each saying it is the rule\'s, and stays to sort when the line gives no step', () => {
  const emails = [{ fromAddr: 'ann@client.example', subject: 'Hello', inReplyTo: '' }, { fromAddr: 'news@letters.example', subject: 'Hello', inReplyTo: '' }];
  const lines: Line[] = [{ id: 1, pattern: '@client.example', subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { 12: '1' } }, { id: 2, pattern: 'news@letters.example', subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: 7, gives: { status: 'dropped', 12: '2' } }];
  assert.deepEqual(startingBy(emails, [{ key: 'm:<a>' }, { key: 'm:<b>' }], 7, asking(lines)), [
    { key: 'm:<a>', values: { 12: { value: '1', rule: 'sorting' } } },
    { key: 'm:<b>', status: 'dropped', rule: 'sorting', values: { 12: { value: '2', rule: 'sorting' } } },
  ]);
});

test('a thread that starts with an email that answers one saras does not hold is sorted as any other (decision 0126)', () => {
  const lines: Line[] = [{ id: 1, pattern: '@client.example', subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox: null, gives: { status: 'dropped' } }];
  const emails = [{ fromAddr: 'ann@client.example', subject: 'Hello', inReplyTo: '<ours@corp.example>' }, { fromAddr: 'ann@client.example', subject: 'Hello', inReplyTo: '' }];
  assert.deepEqual(startingBy(emails, [{ key: 'm:<a>' }, { key: 'm:<b>' }], 7, asking(lines)), [{ key: 'm:<a>', status: 'dropped', rule: 'sorting' }, { key: 'm:<b>', status: 'dropped', rule: 'sorting' }]);
});
