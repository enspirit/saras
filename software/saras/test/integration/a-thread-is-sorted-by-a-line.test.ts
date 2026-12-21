// The sorting lines are a rule of the organisation (decision 0071): a line says what the threads a sender starts are given, at once for
// what is to sort and from the next fetch (decision 0077); a thread a line put somewhere says so, until a member moves it; a line
// taken back puts back what it moved and nobody moved since; and a line taken away says nothing more. What the operations answer and refuse is said by the operations suite.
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

test('a line moves at once what its sender started and is to sort, gives what they start from the next fetch, and both say so', async () => {
  const { stack, me, mailbox, fetch, thread } = await begun();
  try {
    const sorted = await me('POST', '/sorting-lines', { pattern: 'claire@client.example', mailbox, gives: { status: 'dropped' } });
    const quote = await thread(/^Demande de devis/);
    assert.deepEqual([sorted.status, quote.status, await sortedBy(me, quote.emailId)], [200, 'dropped', 'sorting'], 'what she started and is to sort is archived, by the rule');
    assert.deepEqual([sorted.body.changed, sorted.body.emails, sorted.body.was], [1, [quote.emailId], null], 'it names what it moved, and that no line spoke of her before');
    assert.equal((await thread(/^Report de/)).status, 'sort', 'what somebody else at her domain wrote is to sort');
    stack.arrives('INBOX', fromClaire('Une autre question', 'autre-1', 1));
    stack.arrives('INBOX', fromClaire('Re: Une vieille affaire', 'vieille-2', 2, '<vieille-1@client.example>'));
    await fetch();
    const [other, old] = [await thread(/^Une autre/), await thread(/^Re: Une vieille/)];
    assert.deepEqual([other.status, await sortedBy(me, other.emailId)], ['dropped', 'sorting'], 'what she starts is archived, her address read without regard to case');
    assert.deepEqual([old.status, await sortedBy(me, old.emailId)], ['dropped', 'sorting'], 'an answer to an email saras does not hold is sorted as any other conversation (decision 0126)');
  } finally {
    await stack.stop();
  }
});

test('a thread a member moves is where the member put it, and no longer a rule\'s; a line taken away says nothing more', async () => {
  const { stack, me, fetch, thread } = await begun();
  try {
    const { line } = (await me('POST', '/sorting-lines', { pattern: '@client.example', gives: { status: 'closed' } })).body;
    stack.arrives('INBOX', fromClaire('Une autre question', 'autre-1', 1));
    await fetch();
    const other = await thread(/^Une autre/);
    assert.deepEqual([other.status, await sortedBy(me, other.emailId)], ['closed', 'sorting']);
    assert.equal((await me('POST', `/emails/${other.emailId}/status`, { status: 'ours' })).status, 200);
    assert.deepEqual([(await thread(/^Une autre/)).status, await sortedBy(me, other.emailId)], ['ours', null], 'moved by a member, it says no rule');
    assert.equal((await me('DELETE', `/sorting-lines/${line.id}`)).status, 200);
    stack.arrives('INBOX', fromClaire('Encore une', 'encore-1', 2));
    await fetch();
    assert.equal((await thread(/^Encore une/)).status, 'sort', 'what she starts after the line is gone is to sort');
    assert.equal((await thread(/^Une autre/)).status, 'ours', 'and what the line gave is not taken back');
  } finally {
    await stack.stop();
  }
});

test('several threads ticked and moved by a member say no rule either', async () => {
  const { stack, me, mailbox, fetch, thread } = await begun();
  try {
    await me('POST', '/sorting-lines', { pattern: '*@client.example', mailbox, gives: { status: 'dropped' } });
    stack.arrives('INBOX', fromClaire('Une autre question', 'autre-1', 1));
    await fetch();
    const other = await thread(/^Une autre/);
    assert.equal(await sortedBy(me, other.emailId), 'sorting');
    assert.equal((await me('POST', '/emails/selection/status', { selection: { ids: [other.emailId] }, status: 'sort' })).status, 200);
    assert.deepEqual([(await thread(/^Une autre/)).status, await sortedBy(me, other.emailId)], ['sort', null]);
  } finally {
    await stack.stop();
  }
});

test('taken back, a line is forgotten, and what it moved goes back to sort, unless a member moved it since', async () => {
  const { stack, me, mailbox, fetch, thread } = await begun();
  try {
    assert.equal((await me('POST', `/emails/${(await thread(/^Report de/)).emailId}/status`, { status: 'ours' })).status, 200);
    stack.arrives('INBOX', fromClaire('Une autre question', 'autre-1', 1));
    await fetch();
    const gives = { status: 'dropped' };
    const sorted = (await me('POST', '/sorting-lines', { pattern: '@client.example', mailbox, gives })).body;
    const [quote, other] = [await thread(/^Demande de devis/), await thread(/^Une autre/)];
    assert.deepEqual([quote.status, other.status, (await thread(/^Report de/)).status], ['dropped', 'dropped', 'ours'], 'what a member placed stays where they put it');
    assert.deepEqual([...sorted.emails].sort(), [quote.emailId, other.emailId].sort());
    assert.equal((await me('POST', `/emails/${other.emailId}/status`, { status: 'ours' })).status, 200);
    const taken = await me('POST', `/sorting-lines/${sorted.line.id}/take-back`, { gives, was: sorted.was, emails: sorted.emails });
    assert.deepEqual([taken.status, taken.body.emails], [200, [quote.emailId]], 'only what stands where the rule put it is taken back');
    assert.deepEqual([(await thread(/^Demande de devis/)).status, await sortedBy(me, quote.emailId), (await thread(/^Une autre/)).status], ['sort', null, 'ours'], 'what a member moved since stays where they put it');
    assert.deepEqual((await me('GET', '/sorting-lines')).body, [], 'and the line is forgotten');
  } finally {
    await stack.stop();
  }
});

test('taken back, a line rewritten is put back as it was', async () => {
  const { stack, me, mailbox, thread } = await begun();
  try {
    const first = (await me('POST', '/sorting-lines', { pattern: 'claire@client.example', mailbox, gives: { status: 'closed' } })).body;
    const quote = await thread(/^Demande de devis/);
    assert.equal(quote.status, 'closed');
    assert.equal((await me('POST', `/emails/${quote.emailId}/status`, { status: 'sort' })).status, 200);
    const gives = { status: 'dropped' };
    const sorted = (await me('POST', '/sorting-lines', { pattern: 'claire@client.example', mailbox, gives })).body;
    assert.deepEqual([sorted.line.id, sorted.was, (await thread(/^Demande de devis/)).status], [first.line.id, { status: 'closed' }, 'dropped']);
    assert.equal((await me('POST', `/sorting-lines/${sorted.line.id}/take-back`, { gives, was: sorted.was, emails: sorted.emails })).status, 200);
    assert.equal((await thread(/^Demande de devis/)).status, 'sort');
    assert.deepEqual(((await me('GET', '/sorting-lines')).body as { gives: unknown }[]).map((l) => l.gives), [{ status: 'closed' }], 'the line gives what it gave before');
  } finally {
    await stack.stop();
  }
});

test('taken back, what the rule moved goes back to sort whichever line gave its step', async () => {
  const { stack, me, mailbox, thread } = await begun();
  try {
    await me('POST', '/sorting-lines', { pattern: 'claire@client.example', mailbox, gives: { status: 'closed' } });
    const quote = await thread(/^Demande de devis/);
    assert.equal((await me('POST', `/emails/${quote.emailId}/status`, { status: 'sort' })).status, 200, 'put back to sort: decide again');
    const gives = { status: 'dropped' };
    const sorted = (await me('POST', '/sorting-lines', { pattern: '@client.example', mailbox, gives })).body;
    assert.equal((await thread(/^Demande de devis/)).status, 'closed', 'her own line speaks, the most precise');
    assert.ok(sorted.emails.includes(quote.emailId), 'and the rule names it among what it moved');
    const taken = (await me('POST', `/sorting-lines/${sorted.line.id}/take-back`, { gives, was: sorted.was, emails: sorted.emails })).body;
    assert.deepEqual([taken.changed, (await thread(/^Demande de devis/)).status], [sorted.changed, 'sort'], 'Undo takes back all it told');
  } finally {
    await stack.stop();
  }
});

test('applied now, the sorting lines leave a thread to sort in which a member writes a reply, and take it once the draft is discarded', async () => {
  const { stack, me, mailbox, thread } = await begun();
  try {
    const quote = await thread(/^Demande de devis/);
    assert.equal((await me('POST', `/emails/${quote.emailId}/save-as-draft`, { html: '<p>Bonjour Claire.</p>' })).status, 200);
    assert.equal((await me('POST', '/sorting-lines', { pattern: 'claire@client.example', mailbox, gives: { status: 'dropped' } })).status, 200);
    assert.deepEqual((await me('POST', '/rules/sorting/apply')).body, { changed: 0, emails: [] });
    assert.equal((await thread(/^Demande de devis/)).status, 'sort', 'a reply is a member\'s word, which a rule does not undo');
    assert.equal((await me('POST', `/emails/${quote.emailId}/discard-draft`)).status, 200);
    assert.equal((await me('POST', '/rules/sorting/apply')).body.changed, 1);
    assert.deepEqual((await me('POST', '/rules/sorting/apply')).body, { changed: 0, emails: [] }, 'applied again, it has nothing left to move');
    assert.equal((await me('POST', '/rules/weather/apply')).status, 400);
  } finally {
    await stack.stop();
  }
});
