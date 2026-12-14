// The senders, a rule of the organisation (decision 0071): what a pattern is, whether an address meets it, which of the lines an
// address meets speaks, and what the threads a batch starts are given (rules/computations/). Tables of cases, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { domainPattern, kindOfPattern } from '../../shared/rule.ts';
import { byDomain, lineSpeaking, mayBePattern, mayGive, meets } from '../../src/domain/rules/computations/senders.ts';
import type { Line } from '../../src/domain/rules/computations/senders.ts';
import { startingBy } from '../../src/domain/rules/computations/started.ts';
import { SENDERS, saidBy } from '../../src/domain/rules/computations/rules.ts';
import type { Asked } from '../../src/domain/rules/computations/rules.ts';

/** The senders, asked at start of these lines, as the software asks them (rules/state/rules.ts). */
const asking = (lines: Line[]) => [(thread: Asked) => ((gives) => gives && { status: gives.status, rule: SENDERS.kind })(saidBy(SENDERS, 'started', thread, byDomain(lines)))];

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

const line = (id: number, pattern: string, mailbox: number | null = null): Line => ({ id, pattern, mailbox, gives: { status: 'ignored' } });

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
  test(`which line speaks, in the mailbox 7: ${what}`, () => assert.equal(lineSpeaking(byDomain(lines), 7, address)?.id, expected));
}

test('what a line gives is a step of the workflow, and not the one to sort', () => {
  assert.deepEqual(['ignored', 'none', 'todo', 'sent', 'sort', 'elsewhere', undefined].map((status) => mayGive({ status }).ok), [true, true, true, true, false, false, false]);
});

test('the threads a batch starts are given what the senders say of the email that starts each, and the others are only started', () => {
  const emails = ['news@letters.example', 'ann@client.example', 'bob@client.example', 'news@letters.example'].map((fromAddr) => ({ fromAddr, inReplyTo: '' }));
  // The second joins a thread that is kept; the third answers in the thread the first started; the fourth starts its own.
  const placed = [{ key: 'm:<a>' }, { id: 12 }, { key: 'm:<a>' }, { key: 'm:<b>' }];
  const lines: Line[] = [{ id: 1, pattern: '@client.example', mailbox: null, gives: { status: 'none' } }];
  assert.deepEqual(startingBy(emails, placed, 7, asking(lines)), [{ key: 'm:<a>' }, { key: 'm:<b>' }]);
  assert.deepEqual(startingBy(emails, placed, 7, asking([...lines, { id: 2, pattern: 'news@letters.example', mailbox: 7, gives: { status: 'ignored' } }])), [
    { key: 'm:<a>', status: 'ignored', rule: 'senders' },
    { key: 'm:<b>', status: 'ignored', rule: 'senders' },
  ]);
  assert.deepEqual(startingBy(emails, placed, 7, []), [{ key: 'm:<a>' }, { key: 'm:<b>' }], 'without rules, every thread starts to sort');
});

test('a thread that starts with an email that answers one is to sort, whatever a line says of its sender: who began it is not known', () => {
  const lines: Line[] = [{ id: 1, pattern: '@client.example', mailbox: null, gives: { status: 'ignored' } }];
  const emails = [{ fromAddr: 'ann@client.example', inReplyTo: '<ours@corp.example>' }, { fromAddr: 'ann@client.example', inReplyTo: '' }];
  assert.deepEqual(startingBy(emails, [{ key: 'm:<a>' }, { key: 'm:<b>' }], 7, asking(lines)), [{ key: 'm:<a>' }, { key: 'm:<b>', status: 'ignored', rule: 'senders' }]);
});
