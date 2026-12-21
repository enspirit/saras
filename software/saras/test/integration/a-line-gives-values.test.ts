// A sorting line gives values of the attributes too, and may leave where a thread stands as it is (decision 0081): what its
// sender starts is given them at the next fetch, what is to sort at once, each value saying the rule gave it; a member's value is
// never undone; and taken back, a value is what the line gave before, or none. What the operations answer and refuse is said by the
// operations suite.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, installTemplates, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

interface Line { id: number; emailId: number; subject: string; status: string }

const soon = (minutes: number): string => new Date(Date.now() + minutes * 60_000).toUTCString();

/** Claire writes something new. */
const fromClaire = (subject: string, id: string, minutes: number): string[] => [
  'From: "Claire Martin" <claire@client.example>', 'To: me@corp.example', `Subject: ${subject}`, `Message-ID: <${id}@client.example>`,
  `Date: ${soon(minutes)}`, 'Content-Type: text/plain; charset=utf-8', '', 'Bonjour.',
];

interface Begun { stack: Stack; me: ApiClient; mailbox: number; topic: string; fetch: () => Promise<unknown>; thread: (subject: RegExp) => Promise<Line> }

async function begun(): Promise<Begun> {
  const stack = await startStack();
  const me = createClient(() => stack.url);
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  await installTemplates(me);
  const mailbox = await connectInbox(me, stack.imapAccount);
  const topic: string = (await me('POST', '/attributes', { name: 'Topic', values: ['Sales', 'Billing'] })).body.key;
  const thread = async (subject: RegExp): Promise<Line> => ((await me('GET', '/threads?box=all')).body.threads as Line[]).find((t) => subject.test(t.subject))!;
  return { stack, me, mailbox, topic, fetch: () => me('POST', `/mailboxes/${mailbox}/fetch`), thread };
}

const valuesOf = async (me: ApiClient, emailId: number): Promise<Record<string, unknown>> => (await me('GET', `/emails/${emailId}`)).body.attributes;

test('a line that gives a topic and no step leaves what it speaks of to sort, with its topic, now and from the next fetch', async () => {
  const { stack, me, mailbox, topic, fetch, thread } = await begun();
  try {
    const sorted = (await me('POST', '/sorting-lines', { pattern: '@client.example', mailbox, gives: { [topic]: '2' } })).body;
    const quote = await thread(/^Demande de devis/);
    assert.deepEqual([quote.status, await valuesOf(me, quote.emailId)], ['sort', { [topic]: { value: '2', rule: 'sorting' } }], 'still to sort, and given its topic by the rule');
    assert.ok(sorted.emails.includes(quote.emailId), 'it is told among what the rule changed');
    stack.arrives('INBOX', fromClaire('Une autre question', 'autre-1', 1));
    await fetch();
    const other = await thread(/^Une autre/);
    assert.deepEqual([other.status, await valuesOf(me, other.emailId)], ['sort', { [topic]: { value: '2', rule: 'sorting' } }], 'what she starts is given it too');
    assert.equal((await me('GET', `/emails/${other.emailId}`)).body.sortedBy, null, 'no rule put it where it stands');
  } finally {
    await stack.stop();
  }
});

test('a value a member gave is never undone by a line, which moves the thread all the same', async () => {
  const { stack, me, mailbox, topic, thread } = await begun();
  try {
    const quote = await thread(/^Demande de devis/);
    assert.equal((await me('PUT', `/emails/${quote.emailId}/attributes/${topic}`, { value: '1' })).status, 200);
    const sorted = (await me('POST', '/sorting-lines', { pattern: 'claire@client.example', mailbox, gives: { status: 'ours', [topic]: '2' } })).body;
    assert.deepEqual([(await thread(/^Demande de devis/)).status, await valuesOf(me, quote.emailId)], ['ours', { [topic]: { value: '1' } }], 'moved, its topic the member\'s');
    assert.deepEqual(sorted.emails, [quote.emailId]);
  } finally {
    await stack.stop();
  }
});

test('taken back, a value is what the line gave before, and a thread it moved is to sort again', async () => {
  const { stack, me, mailbox, topic, thread } = await begun();
  try {
    await me('POST', '/sorting-lines', { pattern: 'claire@client.example', mailbox, gives: { [topic]: '1' } });
    const quote = await thread(/^Demande de devis/);
    const gives = { status: 'dropped', [topic]: '2' };
    const sorted = (await me('POST', '/sorting-lines', { pattern: 'claire@client.example', mailbox, gives })).body;
    assert.deepEqual([sorted.was, (await thread(/^Demande de devis/)).status, await valuesOf(me, quote.emailId)], [{ [topic]: '1' }, 'dropped', { [topic]: { value: '2', rule: 'sorting' } }]);
    const taken = (await me('POST', `/sorting-lines/${sorted.line.id}/take-back`, { gives, was: sorted.was, emails: sorted.emails })).body;
    assert.deepEqual([taken.emails, (await thread(/^Demande de devis/)).status], [[quote.emailId], 'sort']);
    assert.deepEqual(await valuesOf(me, quote.emailId), { [topic]: { value: '1', rule: 'sorting' } }, 'its topic is the one the line gave before');
  } finally {
    await stack.stop();
  }
});

test('a line that gives nothing, or a value an attribute does not have, is refused', async () => {
  const { stack, me, mailbox, topic } = await begun();
  try {
    const refused = async (gives: unknown): Promise<[number, string]> => ((r) => [r.status, r.body.code])(await me('POST', '/sorting-lines', { pattern: 'claire@client.example', mailbox, gives }));
    assert.deepEqual(await refused({}), [400, 'rules.givesNothing']);
    assert.deepEqual(await refused({ [topic]: '9' }), [400, 'rules.invalidGives']);
    assert.deepEqual(await refused({ 4242: '1' }), [400, 'rules.invalidGives']);
  } finally {
    await stack.stop();
  }
});
