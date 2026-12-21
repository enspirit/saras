// A sorting line may speak of newsletters (decision 0090): what names its list or says how to unsubscribe. Alone, it speaks of every
// newsletter, whoever sent it; with who wrote, of their newsletters only; and of two lines that meet a thread, the one of its sender
// speaks. Reading an email says whether it is one. What the operations answer and refuse is said by the operations suite.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, installTemplates, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

interface Thread { id: number; emailId: number; subject: string; status: string }

const soon = (minutes: number): string => new Date(Date.now() + minutes * 60_000).toUTCString();

/** Somebody writes something new, a newsletter when `list` names a header of its list. */
const from = (who: string, subject: string, id: string, minutes: number, list: string[] = []): string[] => [
  `From: ${who}`, 'To: me@corp.example', `Subject: ${subject}`, `Message-ID: <${id}@elsewhere.example>`, `Date: ${soon(minutes)}`, ...list,
  'Content-Type: text/plain; charset=utf-8', '', 'Bonjour.',
];
const UNSUBSCRIBE = ['List-Unsubscribe: <mailto:leave@shop.example>'];
const LIST = ['List-Id: Weekly news <weekly.club.example>'];

async function begun(): Promise<{ stack: Stack; me: ApiClient; mailbox: number; fetch: () => Promise<unknown>; thread: (subject: RegExp) => Promise<Thread> }> {
  const stack = await startStack();
  const me = createClient(() => stack.url);
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  await installTemplates(me);
  const mailbox = await connectInbox(me, stack.imapAccount);
  const thread = async (subject: RegExp): Promise<Thread> => ((await me('GET', '/threads?box=all')).body.threads as Thread[]).find((t) => subject.test(t.subject))!;
  return { stack, me, mailbox, fetch: () => me('POST', `/mailboxes/${mailbox}/fetch`), thread };
}

test('a line of newsletters gives every newsletter that arrives, whoever sent it, and reading one says it is one', async () => {
  const { stack, me, mailbox, fetch, thread } = await begun();
  try {
    const sorted = (await me('POST', '/sorting-lines', { newsletter: true, mailbox, gives: { status: 'dropped' } })).body;
    assert.deepEqual([sorted.line.pattern, sorted.line.subject, sorted.line.newsletter], [null, null, true], 'kept for anyone, any subject');
    stack.arrives('INBOX', from('news@shop.example', 'Nos soldes', 'shop-1', 1, UNSUBSCRIBE));
    stack.arrives('INBOX', from('club@weekly.example', 'Cette semaine', 'club-1', 2, LIST));
    stack.arrives('INBOX', from('ann@client.example', 'Une question', 'ann-1', 3));
    await fetch();
    const statuses = await Promise.all([/^Nos soldes/, /^Cette semaine/, /^Une question/].map(async (s) => (await thread(s)).status));
    assert.deepEqual(statuses, ['dropped', 'dropped', 'sort'], 'newsletters go, the rest stays to sort');
    const read = async (s: RegExp) => (await me('GET', `/emails/${(await thread(s)).emailId}`)).body.newsletter;
    assert.deepEqual([await read(/^Nos soldes/), await read(/^Une question/)], [true, false]);
  } finally {
    await stack.stop();
  }
});

test('a line of the newsletters of a sender needs both; the line of a sender speaks before the line of every newsletter', async () => {
  const { stack, me, mailbox, fetch, thread } = await begun();
  try {
    await me('POST', '/sorting-lines', { newsletter: true, mailbox, gives: { status: 'dropped' } });
    await me('POST', '/sorting-lines', { pattern: '@partner.example', newsletter: true, mailbox, gives: { status: 'ours' } });
    await me('POST', '/sorting-lines', { pattern: '@client.example', mailbox, gives: { status: 'closed' } });
    stack.arrives('INBOX', from('news@partner.example', 'Partner news', 'partner-1', 1, UNSUBSCRIBE));
    stack.arrives('INBOX', from('marc@partner.example', 'Une offre', 'partner-2', 2));
    stack.arrives('INBOX', from('news@client.example', 'Client news', 'client-1', 3, LIST));
    await fetch();
    const statuses = await Promise.all([/^Partner news/, /^Une offre/, /^Client news/].map(async (s) => (await thread(s)).status));
    assert.deepEqual(statuses, ['ours', 'sort', 'closed']);
  } finally {
    await stack.stop();
  }
});
