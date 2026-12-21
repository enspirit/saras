// A thread stands where a member puts it, and nowhere else (decisions 0041, 0042): an email that
// arrives joins its thread or starts one to sort; a reply, sent from saras or from a mail client,
// joins its thread; neither moves it. What a member says of it with an attribute is said of the
// thread too (decision 0044).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boardRead, createClient, installTemplates, sendAndLeave, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { connectInbox, sayToReply } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

type Values = Record<string, { value: string }>;
interface Line { id: number; emailId: number; subject: string; messages: number; status: string; snippet: string; attributes: Values }
interface InThread { id: number; fromAddr: string; sent: boolean; status: string; attributes: Values }

const soon = (minutes: number): string => new Date(Date.now() + minutes * 60_000).toUTCString();

/** Claire writes again in the conversation of her quote. */
const claireAgain = (minutes: number, id = 'devis-2'): string[] => [
  'From: "Claire Martin" <claire@client.example>', 'To: me@corp.example', 'Subject: Re: Demande de devis pour 20 licences',
  `Message-ID: <${id}@client.example>`, 'References: <devis-1@client.example>', 'In-Reply-To: <devis-1@client.example>', `Date: ${soon(minutes)}`,
  'Content-Type: text/plain; charset=utf-8', '', 'Merci, pouvez-vous ajouter 5 licences ?',
];

/** What the mailbox sent from a mail client: kept in its Sent folder, saras knowing nothing of it. */
const sentFromClient = (subject: string, answers: string | null): string[] => [
  'From: "Moi Test" <me@corp.example>', 'To: claire@client.example', `Subject: ${subject}`, `Message-ID: <${subject.length}-client@corp.example>`,
  ...(answers ? [`References: ${answers}`, `In-Reply-To: ${answers}`] : []), `Date: ${soon(2)}`, 'Content-Type: text/plain; charset=utf-8', '', 'Ecrit depuis mon logiciel de messagerie.',
];

async function begun(env: Record<string, string> = {}): Promise<{ stack: Stack; me: ApiClient; mailbox: number; fetch: () => Promise<unknown>; quote: () => Promise<Line> }> {
  const stack = await startStack({ env });
  const me = createClient(() => stack.url);
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  await installTemplates(me);
  const mailbox = await connectInbox(me, stack.imapAccount);
  const quote = async (): Promise<Line> => ((await me('GET', '/threads?box=all')).body.threads as Line[]).find((t) => /devis/.test(t.subject))!;
  return { stack, me, mailbox, fetch: () => me('POST', `/mailboxes/${mailbox}/fetch`), quote };
}

const emailsOf = async (me: ApiClient, thread: number): Promise<InThread[]> => (await me('GET', `/threads/${thread}`)).body;

/** The emails a proposal was written for, by their Message-ID. */
const proposedFor = async ({ db }: Stack): Promise<string[]> => (await db.query<{ message_id: string }>(`SELECT e.message_id FROM proposals d JOIN emails e ON e.id = d.email_id`)).map((row) => row.message_id);

test('every email that arrives starts a thread to sort; one that joins a thread leaves it where a member put it', async () => {
  const { stack, me, fetch, quote } = await begun();
  try {
    const { threads, counts } = (await me('GET', '/threads?box=sort')).body;
    assert.equal(threads.length, 4, 'the four emails of the inbox, the newsletter among them: nothing sorts on its own');
    assert.deepEqual(counts, { sort: 4, ours: 0, waiting: 0, closed: 0, dropped: 0 });
    const thread = await quote();
    assert.equal((await me('POST', `/emails/${thread.emailId}/status`, { status: 'closed' })).status, 200);
    stack.arrives('INBOX', claireAgain(1));
    await fetch();
    const after = await quote();
    assert.deepEqual([after.status, after.messages, after.snippet], ['closed', 2, 'Merci, pouvez-vous ajouter 5 licences ?'], 'solved it was, solved it stays, with the email that joined it');
    assert.equal((await me('GET', '/threads?box=sort')).body.threads.length, 3, 'and no thread was started for it');
  } finally {
    await stack.stop();
  }
});

test('a value given to an email is its thread\'s: every email of the thread tells it, the one that joins it later too', async () => {
  const { stack, me, fetch, quote } = await begun();
  try {
    const topic: string = (await me('POST', '/attributes', { name: 'Topic', values: ['Sales', 'Planning'] })).body.key;
    const thread = await quote();
    assert.equal((await me('PUT', `/emails/${thread.emailId}/attributes/${topic}`, { value: '1' })).status, 200);
    stack.arrives('INBOX', claireAgain(1));
    await fetch();
    assert.deepEqual((await emailsOf(me, thread.id)).map((e) => e.attributes[topic]), [{ value: '1' }, { value: '1' }], 'the email that joined has the value of its thread');
    const joined = (await quote()).emailId;
    assert.notEqual(joined, thread.emailId);
    assert.equal((await me('PUT', `/emails/${joined}/attributes/${topic}`, { value: '2' })).status, 200, 'changed through any email of the thread');
    assert.deepEqual([(await quote()).attributes[topic], (await me('GET', `/emails/${thread.emailId}`)).body.attributes[topic]], [{ value: '2' }, { value: '2' }]);
    const others = ((await me('GET', '/threads?box=all')).body.threads as Line[]).filter((t) => t.id !== thread.id);
    assert.ok(others.length === 3 && others.every((t) => t.attributes[topic] === undefined), 'and no other thread has one');
  } finally {
    await stack.stop();
  }
});

test('a reply sent from saras joins its thread, once, and leaves it where it stood; the member moves it, when they say so', async () => {
  const { stack, me, fetch, quote } = await begun();
  try {
    const thread = await quote();
    await sayToReply(me, thread.emailId);
    assert.equal((await sendAndLeave(me, thread.emailId, { html: '<p>Voici le devis.</p>', to: ['claire@client.example'], cc: [] })).status, 200);
    assert.equal((await quote()).status, 'ours', 'sending moved nothing');
    assert.deepEqual((await emailsOf(me, thread.id)).map((e) => [e.fromAddr, e.sent]), [['claire@client.example', false], ['me@corp.example', true]]);
    assert.equal(stack.sentFolder().length, 1, 'the mailbox keeps its copy');
    await fetch();
    assert.equal((await emailsOf(me, thread.id)).length, 2, 'which is the same email: it is not kept twice');
    assert.equal((await quote()).emailId, thread.emailId, 'the thread is still answered by the email it received');
    assert.equal((await sendAndLeave(me, thread.emailId, { html: '<p>Et la suite.</p>', to: ['claire@client.example'], cc: [], markAs: 'waiting' })).status, 200);
    assert.deepEqual([(await quote()).status, (await quote()).messages], ['ours', 3], 'sending marks nothing, whatever is given with it');
    assert.equal((await me('POST', `/emails/${thread.emailId}/status`, { status: 'waiting' })).status, 200);
    assert.equal((await quote()).status, 'waiting', 'putting it in their camp is a member saying so');
  } finally {
    await stack.stop();
  }
});

test('a reply sent from a mail client joins its thread when the Sent folder is fetched; what was sent to start a conversation is not kept', async () => {
  const { stack, me, fetch, quote } = await begun();
  try {
    const thread = await quote();
    await me('POST', `/emails/${thread.emailId}/status`, { status: 'ours' });
    stack.arrives('Sent', sentFromClient('Re: Demande de devis pour 20 licences', '<devis-1@client.example>'));
    stack.arrives('Sent', sentFromClient('Une autre affaire', null));
    await fetch();
    assert.deepEqual((await emailsOf(me, thread.id)).map((e) => [e.fromAddr, e.sent]), [['claire@client.example', false], ['me@corp.example', true]]);
    assert.equal((await quote()).status, 'ours', 'the reply moved nothing: only a member says a thread is replied');
    const kept = await stack.db.query<{ subject: string }>(`SELECT subject FROM emails WHERE sent`);
    assert.deepEqual(kept.map((row) => row.subject), ['Re: Demande de devis pour 20 licences'], 'nothing is kept of a conversation saras does not hold');
    await fetch();
    assert.equal((await emailsOf(me, thread.id)).length, 2, 'fetched again, it is known');
    const all = (await me('GET', '/emails?box=all')).body.emails as { subject: string }[];
    assert.equal(all.length, 4, 'a list of emails holds what was received: what was sent is read in its thread');
  } finally {
    await stack.stop();
  }
});

test('at fetch a proposal is written for the latest email of a thread a member put in our camp, and for nothing else', async () => {
  const { stack, me, fetch, quote } = await begun();
  try {
    assert.equal((await me('PUT', '/organization', { writing: 'fetch' })).status, 200);
    await fetch();
    assert.equal(stack.llmRequests.length, 0, 'nothing to sort is sent to the model');
    await me('POST', `/emails/${(await quote()).emailId}/status`, { status: 'ours' });
    stack.arrives('INBOX', claireAgain(1));
    await fetch();
    assert.deepEqual([await proposedFor(stack), (await quote()).status], [['<devis-2@client.example>'], 'ours'], 'one proposal, for the email that waits for an answer; its thread stays in our camp');
    await fetch();
    assert.equal(stack.llmRequests.length, 1, 'and it is written once');
    stack.arrives('Sent', sentFromClient('Re: Demande de devis pour 20 licences', '<devis-2@client.example>'));
    stack.arrives('INBOX', claireAgain(-1, 'devis-0'));
    await fetch();
    assert.equal(stack.llmRequests.length, 1, 'answered since, the thread has nothing to propose: its latest email is the reply');
  } finally {
    await stack.stop();
  }
});

test('a board shows a thread once, whichever of its emails its filter keeps, and counts threads', async () => {
  const { stack, me, fetch, quote } = await begun();
  try {
    stack.arrives('INBOX', claireAgain(1));
    await fetch();
    const topic = (await me('POST', '/attributes', { name: 'Topic', values: ['Licences', 'Support'] })).body.key;
    assert.equal((await me('PUT', `/emails/${(await quote()).emailId}/attributes/${topic}`, { value: '1' })).status, 200);
    const made = (await me('POST', '/boards', { name: 'Claire', shared: false, mode: 'list', filter: { attributes: { [topic]: ['1'] } } })).body;
    const { board, threads } = (await boardRead(me, made.id))!;
    assert.deepEqual([made.count, board.count, threads.length], [1, 1, 1], 'two emails of Claire, one conversation');
    assert.deepEqual(threads[0], await quote(), 'the thread as its box lists it: its title, its newest email, how many it holds');
    const tried = (await me('POST', '/boards/try', { filter: { attributes: { [topic]: ['1'] } } })).body;
    assert.deepEqual([tried.count, tried.threads[0].id, tried.threads[0].messages], [1, threads[0].id, 2], 'the thread is shown once, whichever of its emails is read');
    assert.equal((await me('GET', '/boards')).body[0].count, 1, 'and the menu counts it once');
  } finally {
    await stack.stop();
  }
});
