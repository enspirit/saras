// A sorting line may speak of the subject of a thread, of who began it, or both (decision 0089): what a line speaks of, how a subject
// is kept and compared, and which line speaks when several meet a thread. Tables of cases, no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { subjectMeets, subjectWithoutPrefixes } from '../../shared/subject.ts';
import { byDomain, lineSpeaking, mayBeConditions } from '../../src/domain/rules/computations/sorting-lines.ts';
import type { Line } from '../../src/domain/rules/computations/sorting-lines.ts';

const prefixes: [string, string][] = [
  ['Re: Your invoice', 'Your invoice'],
  ['RE: Fwd: TR: Your invoice', 'Your invoice'],
  ['Re[2]: Your   invoice ', 'Your invoice'],
  ['AW: WG: Ihre Rechnung', 'Ihre Rechnung'],
  ['Réf : Votre facture', 'Votre facture'],
  ['Regarding: your invoice', 'Regarding: your invoice'],
];
for (const [subject, expected] of prefixes) test(`a subject without what answers or forwards it: ${subject}`, () => assert.equal(subjectWithoutPrefixes(subject), expected));

const meets: [string, string, string, boolean][] = [
  ['the words anywhere in the subject', 'invoice', 'Your invoice 2026-118 is ready', true],
  ['whatever their case', 'Your Invoice', 'YOUR INVOICE is ready', true],
  ['whatever their accents', 'facture', 'Votre factûre du mois', true],
  ['after Re: and Fwd:', 'your invoice', 'Re: Fwd: Your invoice', true],
  ['spaces counted as one', 'your invoice', 'Your   invoice', true],
  ['not words the subject does not hold', 'invoice', 'Your quote', false],
  ['not words in another order', 'invoice your', 'Your invoice', false],
  ['not inside a word', 'art', 'Party tonight', false],
  ['where a word starts, though it goes on', 'factur', 'Vos factures de mars', true],
  ['where a later word starts, once an earlier one held them inside', 'art', 'Party art show', true],
  ['words that start with a sign, wherever they are', '#118', 'Invoice#118', true],
  ['one of several words, parted by a bar', 'receipt | invoice | facture', 'Votre facture de mars', true],
  ['none of several', 'receipt | invoice', 'Your quote', false],
  ['several words between quotes as they are', '"order confirmation" | receipt', 'Your order confirmation', true],
  ['a bar between quotes is a sign', '"a|b"', 'Plan a|b today', true],
  ['quotes in a subject are not read', 'say hi', 'They say "hi" to you', true],
  ['which does not part the words', '"a|b"', 'Plan b today', false],
];
for (const [what, words, subject, expected] of meets) test(`a subject meets the words of a line: ${what}`, () => assert.equal(subjectMeets(words, subject), expected));

const conditions: [string, { pattern?: unknown; subject?: unknown }, string | { pattern: string | null; subject: string | null; newsletter: boolean; machine: boolean; person: boolean; on: 'start'; standingIn: null; afterDays: null; afterHours: null; effect: null }][] = [
  ['who began it alone', { pattern: 'Ann@Client.Example' }, { pattern: 'ann@client.example', subject: null, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null }],
  ['words of the subject alone, kept without Re: and in lower case', { subject: ' Re: Your  Invoice ' }, { pattern: null, subject: 'your invoice', newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null }],
  ['both', { pattern: '@client.example', subject: 'invoice' }, { pattern: '@client.example', subject: 'invoice', newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null }],
  ['nothing', {}, 'rules.speaksOfNothing'],
  ['a pattern that says nobody', { pattern: 'client.example', subject: 'invoice' }, 'rules.invalidPattern'],
  ['a blank pattern', { pattern: '  ' }, 'rules.invalidPattern'],
  ['several words, each kept so', { subject: ' Invoice |  Re: Your  Receipt | "A|B"' }, { pattern: null, subject: 'invoice | your receipt | "a|b"', newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null }],
  ['nothing between bars', { subject: ' | "" |' }, 'rules.invalidSubject'],
  ['blank words', { subject: '  ' }, 'rules.invalidSubject'],
  ['nothing but Re:', { subject: 'Re: ' }, 'rules.invalidSubject'],
  ['more than 200 characters of words', { subject: 'a'.repeat(201) }, 'rules.invalidSubject'],
];
for (const [what, given, expected] of conditions) {
  test(`what a line speaks of: ${what}`, () => {
    const verdict = mayBeConditions(given);
    assert.deepEqual(verdict.ok ? verdict.value : verdict.refusal.problem.code, expected);
  });
}

const line = (id: number, pattern: string | null, subject: string | null, mailbox: number | null = null): Line => ({ id, pattern, subject, newsletter: false, machine: false, person: false, on: 'start', standingIn: null, afterDays: null, afterHours: null, effect: null, having: null, mailbox, gives: { status: 'dropped' } });

const speaking: [string, Line[], string, string, number | undefined][] = [
  ['a line of the subject speaks of anyone', [line(1, null, 'invoice')], 'ann@client.example', 'Your invoice', 1],
  ['nor of a subject without its words', [line(1, null, 'invoice')], 'ann@client.example', 'Your quote', undefined],
  ['a line of both needs both', [line(1, '@client.example', 'invoice')], 'ann@other.example', 'Your invoice', undefined],
  ['a sender speaks before a subject alone', [line(1, null, 'invoice'), line(2, '@client.example', null)], 'ann@client.example', 'Your invoice', 2],
  ['of the same sender, the line of its subject speaks before the one without', [line(1, '@client.example', null), line(2, '@client.example', 'invoice')], 'ann@client.example', 'Your invoice', 2],
  ['an address alone speaks before its domain and a subject', [line(1, '@client.example', 'invoice'), line(2, 'ann@client.example', null)], 'ann@client.example', 'Your invoice', 2],
  ['of two subjects alone, the longer words speak', [line(1, null, 'invoice'), line(2, null, 'your invoice')], 'ann@client.example', 'Your invoice', 2],
  ['a line of the subject in another mailbox says nothing', [line(1, null, 'invoice', 8)], 'ann@client.example', 'Your invoice', undefined],
  ['a sender with no domain meets a line of the subject', [line(1, null, 'invoice')], 'mailer-daemon', 'Your invoice', 1],
];
for (const [what, lines, address, subject, expected] of speaking) {
  test(`which line speaks, in the mailbox 7: ${what}`, () => assert.equal(lineSpeaking(byDomain(lines), 7, { fromAddr: address, subject, newsletter: false, status: 'sort' as const })?.id, expected));
}
