// A sorting line may speak only of what a machine sent (decision 0134): what says it was generated or sent in bulk, or comes from
// an address nobody reads. Alone, it speaks of all of it; with words of the subject, of that only, and before the line without; a
// newsletter a machine sent is a newsletter first. What the operations answer and refuse is said by the operations suite.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, installTemplates, signUp } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';

interface Thread { subject: string; status: string }

const soon = (minutes: number): string => new Date(Date.now() + minutes * 60_000).toUTCString();

/** Somebody, or something, writes something new: `more` are the headers that say what sent it. */
const from = (who: string, subject: string, id: string, minutes: number, more: string[] = []): string[] => [
  `From: ${who}`, 'To: me@corp.example', `Subject: ${subject}`, `Message-ID: <${id}@elsewhere.example>`, `Date: ${soon(minutes)}`, ...more,
  'Content-Type: text/plain; charset=utf-8', '', 'Bonjour.',
];

/** A ticket from an address nobody reads, a receipt that says it was generated, a newsletter sent in bulk, and a person who writes of a receipt. */
const ARRIVING = [
  from('no-reply@rail.example', 'Your ticket to Paris', 'rail-1', 1),
  from('billing@shop.example', 'Your receipt for order 118', 'shop-1', 2, ['Auto-Submitted: auto-generated']),
  from('news@shop.example', 'Nos soldes', 'shop-2', 3, ['Precedence: bulk', 'List-Unsubscribe: <mailto:leave@shop.example>']),
  from('ann@client.example', 'A receipt, please', 'ann-1', 4),
];

test('lines of what a machine sent give what arrives from one: a receipt by its words, the rest together, a newsletter as a newsletter', async () => {
  const stack = await startStack();
  try {
    const me = createClient(() => stack.url);
    assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
    await installTemplates(me);
    const mailbox = await connectInbox(me, stack.imapAccount);
    const written = (await me('POST', '/sorting-lines', { machine: true, mailbox, gives: { status: 'closed' } })).body;
    assert.deepEqual([written.line.pattern, written.line.subject, written.line.newsletter, written.line.machine], [null, null, false, true], 'kept for anyone, any subject');
    await me('POST', '/sorting-lines', { machine: true, subject: 'receipt', mailbox, gives: { status: 'dropped' } });
    await me('POST', '/sorting-lines', { newsletter: true, mailbox, gives: { status: 'waiting' } });
    for (const email of ARRIVING) stack.arrives('INBOX', email);
    await me('POST', `/mailboxes/${mailbox}/fetch`);
    const threads = (await me('GET', '/threads?box=all')).body.threads as Thread[];
    const stands = (subject: RegExp): string => threads.find((thread) => subject.test(thread.subject))!.status;
    assert.deepEqual([stands(/^Your ticket/), stands(/^Your receipt/), stands(/^Nos soldes/), stands(/^A receipt/)], ['closed', 'dropped', 'waiting', 'sort']);
  } finally {
    await stack.stop();
  }
});
