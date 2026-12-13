// The senders are a rule of the organisation (decision 0071): a line says what the threads a sender starts are given, from the next
// fetch. Nothing that is kept moves when it is written; a thread a line put somewhere says so, until a member moves it; and a line
// taken away says nothing more. What the operations answer and refuse is said by the operations suite.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, installTemplates, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

interface Line { id: number; emailId: number; subject: string; status: string; messages: number }

const soon = (minutes: number): string => new Date(Date.now() + minutes * 60_000).toUTCString();

/** Claire writes: something new, or an answer in the conversation of her quote. */
const fromClaire = (subject: string, id: string, minutes: number, answers?: string): string[] => [
  'From: "Claire Martin" <Claire@Client.example>', 'To: me@corp.example', `Subject: ${subject}`, `Message-ID: <${id}@client.example>`,
  ...(answers ? [`References: ${answers}`, `In-Reply-To: ${answers}`] : []), `Date: ${soon(minutes)}`, 'Content-Type: text/plain; charset=utf-8', '', 'Bonjour.',
];

async function begun(): Promise<{ stack: Stack; me: ApiClient; mailbox: number; fetch: () => Promise<unknown>; thread: (subject: RegExp) => Promise<Line> }> {
  const stack = await startStack();
  const me = createClient(() => stack.url);
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  await installTemplates(me);
  const mailbox = await connectInbox(me, stack.imapAccount);
  const thread = async (subject: RegExp): Promise<Line> => ((await me('GET', '/threads?box=all')).body.threads as Line[]).find((t) => subject.test(t.subject))!;
  return { stack, me, mailbox, fetch: () => me('POST', `/mailboxes/${mailbox}/fetch`), thread };
}

const sortedBy = async (me: ApiClient, emailId: number): Promise<string | null> => (await me('GET', `/emails/${emailId}`)).body.sortedBy;

test('a line moves nothing that is kept, and gives the threads its sender starts from the next fetch, which say so', async () => {
  const { stack, me, mailbox, fetch, thread } = await begun();
  try {
    assert.equal((await me('POST', '/senders', { pattern: 'claire@client.example', mailbox, gives: { status: 'ignored' } })).status, 200);
    assert.equal((await thread(/^Demande de devis/)).status, 'sort', 'the thread she started before stands where it stood');
    stack.arrives('INBOX', fromClaire('Re: Demande de devis pour 20 licences', 'devis-2', 1, '<devis-1@client.example>'));
    stack.arrives('INBOX', fromClaire('Une autre question', 'autre-1', 2));
    await fetch();
    const [quote, other] = [await thread(/^Demande de devis/), await thread(/^Une autre/)];
    assert.deepEqual([quote.status, quote.messages], ['sort', 2], 'her answer joins its thread, which no line moves');
    assert.equal(other.status, 'ignored', 'what she starts is archived, her address read without regard to case');
    assert.deepEqual([await sortedBy(me, other.emailId), await sortedBy(me, quote.emailId)], ['senders', null], 'and only that thread says a rule put it there');
    assert.equal((await thread(/^Report de/)).status, 'sort', 'what somebody else at her domain wrote is to sort');
  } finally {
    await stack.stop();
  }
});

test('a thread a member moves is where the member put it, and no longer a rule\'s; a line taken away says nothing more', async () => {
  const { stack, me, fetch, thread } = await begun();
  try {
    const line = (await me('POST', '/senders', { pattern: '@client.example', gives: { status: 'none' } })).body;
    stack.arrives('INBOX', fromClaire('Une autre question', 'autre-1', 1));
    await fetch();
    const other = await thread(/^Une autre/);
    assert.deepEqual([other.status, await sortedBy(me, other.emailId)], ['none', 'senders']);
    assert.equal((await me('POST', `/emails/${other.emailId}/status`, { status: 'todo' })).status, 200);
    assert.deepEqual([(await thread(/^Une autre/)).status, await sortedBy(me, other.emailId)], ['todo', null], 'moved by a member, it says no rule');
    assert.equal((await me('DELETE', `/senders/${line.id}`)).status, 200);
    stack.arrives('INBOX', fromClaire('Encore une', 'encore-1', 2));
    await fetch();
    assert.equal((await thread(/^Encore une/)).status, 'sort', 'what she starts after the line is gone is to sort');
    assert.equal((await thread(/^Une autre/)).status, 'todo', 'and what the line gave is not taken back');
  } finally {
    await stack.stop();
  }
});

test('several threads ticked and moved by a member say no rule either', async () => {
  const { stack, me, mailbox, fetch, thread } = await begun();
  try {
    await me('POST', '/senders', { pattern: '*@client.example', mailbox, gives: { status: 'ignored' } });
    stack.arrives('INBOX', fromClaire('Une autre question', 'autre-1', 1));
    await fetch();
    const other = await thread(/^Une autre/);
    assert.equal(await sortedBy(me, other.emailId), 'senders');
    assert.equal((await me('POST', '/emails/selection/status', { selection: { ids: [other.emailId] }, status: 'sort' })).status, 200);
    assert.deepEqual([(await thread(/^Une autre/)).status, await sortedBy(me, other.emailId)], ['sort', null]);
  } finally {
    await stack.stop();
  }
});

test('applied now, the senders move what is to sort from a sender a line speaks of, which says so, and nothing a member placed', async () => {
  const { stack, me, mailbox, thread } = await begun();
  try {
    const placed = await thread(/^Report de/);
    assert.equal((await me('POST', `/emails/${placed.emailId}/status`, { status: 'todo' })).status, 200);
    assert.equal((await me('POST', '/senders', { pattern: '@client.example', mailbox, gives: { status: 'ignored' } })).status, 200);
    assert.equal((await thread(/^Demande de devis/)).status, 'sort', 'writing the line moves nothing');
    const applied = await me('POST', '/rules/senders/apply');
    const quote = await thread(/^Demande de devis/);
    assert.deepEqual([applied.status, applied.body.changed > 0, quote.status, await sortedBy(me, quote.emailId)], [200, true, 'ignored', 'senders'], 'what her domain started and is to sort is archived, by the rule');
    assert.equal((await thread(/^Report de/)).status, 'todo', 'what a member placed stays where they put it');
    assert.deepEqual(applied.body.emails, [quote.emailId], 'it names what it moved by its first email');
    assert.deepEqual((await me('POST', '/rules/senders/apply')).body, { changed: 0, emails: [] }, 'applied again, it has nothing left to move');
    assert.equal((await me('POST', '/emails/selection/status', { selection: { ids: applied.body.emails }, status: 'sort' })).status, 200);
    assert.deepEqual([(await thread(/^Demande de devis/)).status, await sortedBy(me, quote.emailId)], ['sort', null], 'moved back by a member, it says no rule');
    assert.equal((await me('POST', '/rules/weather/apply')).status, 400);
  } finally {
    await stack.stop();
  }
});

test('applied now, the senders leave a thread to sort in which a member writes a reply, and take it once the draft is discarded', async () => {
  const { stack, me, mailbox, thread } = await begun();
  try {
    const quote = await thread(/^Demande de devis/);
    assert.equal((await me('POST', `/emails/${quote.emailId}/save-as-draft`, { html: '<p>Bonjour Claire.</p>' })).status, 200);
    assert.equal((await me('POST', '/senders', { pattern: 'claire@client.example', mailbox, gives: { status: 'ignored' } })).status, 200);
    assert.deepEqual((await me('POST', '/rules/senders/apply')).body, { changed: 0, emails: [] });
    assert.equal((await thread(/^Demande de devis/)).status, 'sort', 'a reply is a member\'s word, which a rule does not undo');
    assert.equal((await me('POST', `/emails/${quote.emailId}/discard-draft`)).status, 200);
    assert.equal((await me('POST', '/rules/senders/apply')).body.changed, 1);
  } finally {
    await stack.stop();
  }
});
