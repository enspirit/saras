// A sorting line may speak of the words of a subject, alone or with who wrote (decision 0089): it moves at once what is to sort and
// holds them, gives what arrives from the next fetch, whoever wrote it, after its Re: and whatever its accents; and of two lines that
// meet a thread, the one of its sender speaks. What the operations answer and refuse is said by the operations suite.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, installTemplates, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

interface Thread { id: number; emailId: number; subject: string; status: string }

const soon = (minutes: number): string => new Date(Date.now() + minutes * 60_000).toUTCString();

/** Somebody writes something new. */
const from = (who: string, subject: string, id: string, minutes: number): string[] => [
  `From: ${who}`, 'To: me@corp.example', `Subject: ${subject}`, `Message-ID: <${id}@elsewhere.example>`, `Date: ${soon(minutes)}`,
  'Content-Type: text/plain; charset=utf-8', '', 'Bonjour.',
];

async function begun(): Promise<{ stack: Stack; me: ApiClient; mailbox: number; fetch: () => Promise<unknown>; thread: (subject: RegExp) => Promise<Thread> }> {
  const stack = await startStack();
  const me = createClient(() => stack.url);
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  await installTemplates(me);
  const mailbox = await connectInbox(me, stack.imapAccount);
  const thread = async (subject: RegExp): Promise<Thread> => ((await me('GET', '/threads?box=all')).body.threads as Thread[]).find((t) => subject.test(t.subject))!;
  return { stack, me, mailbox, fetch: () => me('POST', `/mailboxes/${mailbox}/fetch`), thread };
}

test('a line of words of the subject moves what is to sort and holds them, and gives what arrives, whoever wrote it', async () => {
  const { stack, me, mailbox, fetch, thread } = await begun();
  try {
    const sorted = (await me('POST', '/sorting-lines', { subject: 'Re: Demande de DÉVIS', mailbox, gives: { status: 'ours' } })).body;
    assert.deepEqual([sorted.line.pattern, sorted.line.subject], [null, 'demande de dévis'], 'kept without its Re:, in lower case, for anyone');
    assert.deepEqual([(await thread(/^Demande de devis/)).status, (await thread(/^Report de/)).status], ['ours', 'sort'], 'what holds the words moves, the rest stays');
    stack.arrives('INBOX', from('"Léa" <lea@unknown.example>', 'Fwd: Une demande de devis urgente', 'lea-1', 1));
    await fetch();
    assert.equal((await thread(/demande de devis urgente/)).status, 'ours', 'what arrives holds the words, after its Fwd:, whatever their accents');
  } finally {
    await stack.stop();
  }
});

test('of a line of the subject and a line of its sender, the line of the sender speaks; a line of both needs both', async () => {
  const { stack, me, mailbox, fetch, thread } = await begun();
  try {
    await me('POST', '/sorting-lines', { subject: 'facture', mailbox, gives: { status: 'dropped' } });
    await me('POST', '/sorting-lines', { pattern: '@client.example', mailbox, gives: { status: 'closed' } });
    await me('POST', '/sorting-lines', { pattern: '@partner.example', subject: 'facture', mailbox, gives: { status: 'ours' } });
    stack.arrives('INBOX', from('ann@client.example', 'Votre facture', 'ann-1', 1));
    stack.arrives('INBOX', from('marc@partner.example', 'La facture de mars', 'marc-1', 2));
    stack.arrives('INBOX', from('marc@partner.example', 'Un autre sujet', 'marc-2', 3));
    stack.arrives('INBOX', from('news@shop.example', 'Votre facture est prête', 'shop-1', 4));
    await fetch();
    const statuses = await Promise.all([/^Votre facture$/, /^La facture/, /^Un autre/, /^Votre facture est/].map(async (s) => (await thread(s)).status));
    assert.deepEqual(statuses, ['closed', 'ours', 'sort', 'dropped']);
  } finally {
    await stack.stop();
  }
});
