// A member writes an email that answers none (decision 0072): it is their draft, then leaving, taken back or hurried as a
// reply is; once it left it begins a thread, in the step it was written for, which the answer to it joins.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, join, signUp } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
const me = createClient(() => stack.url);
const colleague = createClient(() => stack.url);
let mailboxId: number;
const visit = () => ({ mailboxId, subject: 'Visit of the workshop', html: '<p>Would Thursday suit you?</p>', to: ['Lea@fournil.example'], cc: [], bcc: ['direction@corp.example'] });
let id: number;
const mine = async () => (await me('GET', `/new-emails/${id}`)).body.newEmail;
const all = async (who = me): Promise<{ id: number; mode: string; subject: string }[]> => (await who('GET', '/new-emails')).body.newEmails;
const toSort = async (): Promise<{ id: number; emailId: number; subject: string; messages: number }[]> => (await me('GET', '/threads?box=sort')).body.threads;

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  await join(me, colleague, 'ines@corp.example');
  mailboxId = await connectInbox(me, stack.imapAccount, true);
});
after(() => stack.stop());

test('what a member writes is their draft, theirs alone, and saving it again by its number replaces it', async () => {
  assert.deepEqual(await all(), []);
  const begun = await me('POST', '/new-email/save-as-draft', { mailboxId, subject: 'Visit' });
  assert.equal(begun.status, 200);
  id = begun.body.id;
  assert.deepEqual((await me('POST', '/new-email/save-as-draft', { ...visit(), id, to: [] })).body, { ok: true, id });
  const draft = await mine();
  assert.deepEqual([draft.mode, draft.subject, draft.to, draft.step, draft.mailboxId], ['draft', 'Visit of the workshop', [], 'sort', mailboxId]);
  assert.deepEqual([(await colleague('GET', `/new-emails/${id}`)).body.newEmail, await all(colleague)], [null, []], 'a colleague is told nothing of it');
  assert.equal((await colleague('POST', '/new-email/save-as-draft', { ...visit(), id })).body.code, 'newEmail.notFound');
  assert.equal((await stack.db.query('SELECT 1 FROM new_emails')).length, 1);
});

test('a member writes several at a time, each by its number', async () => {
  const other = (await me('POST', '/new-email/save-as-draft', { mailboxId, subject: 'Invoice of March' })).body.id;
  assert.deepEqual((await all()).map((one) => [one.id, one.subject]), [[id, 'Visit of the workshop'], [other, 'Invoice of March']]);
  assert.equal((await me('POST', '/new-email/discard', { id: other })).status, 200);
  assert.deepEqual((await all()).map((one) => one.id), [id]);
});

test('sent, it is leaving and nothing left; taken back, it is the draft again', async () => {
  const before = (await toSort()).length;
  const leaving = await me('POST', '/new-email/send', { ...visit(), id });
  assert.deepEqual([leaving.status, leaving.body.ok, leaving.body.id, typeof leaving.body.leavesAt], [200, true, id, 'string']);
  assert.deepEqual([(await mine()).mode, stack.outbox.length, (await toSort()).length], ['leaving', 0, before], 'no thread is begun before it left');
  assert.equal((await me('POST', '/new-email/save-as-draft', { ...visit(), id })).body.code, 'newEmail.leaving');
  assert.equal((await me('POST', '/new-email/discard', { id })).body.code, 'newEmail.leaving');
  assert.equal((await me('POST', '/new-email/send', { ...visit(), id })).body.code, 'newEmail.leaving', 'sent twice, it leaves once');
  assert.equal((await colleague('POST', '/new-email/undo-send', { id })).body.code, 'newEmail.notLeaving', 'only its writer decides of it');
  assert.equal((await me('POST', '/new-email/undo-send', { id })).status, 200);
  const draft = await mine();
  assert.deepEqual([draft.mode, draft.leavesAt, draft.to, stack.outbox.length], ['draft', null, ['lea@fournil.example'], 0]);
});

let begun: { emailId: number; threadId: number };
let messageId: string;

test('hurried, it leaves from the mailbox and begins a thread to sort, which a reply then answers to whom it went', async () => {
  assert.equal((await me('POST', '/new-email/send', { ...visit(), id })).status, 200);
  assert.equal((await colleague('POST', '/new-email/send-now', { id })).body.code, 'newEmail.notLeaving');
  const left = await me('POST', '/new-email/send-now', { id });
  assert.equal(left.status, 200);
  begun = left.body;
  const [sent] = stack.outbox;
  assert.deepEqual(sent!.to, ['lea@fournil.example', 'direction@corp.example']);
  assert.match(sent!.raw, /^Subject: Visit of the workshop\r$/m);
  assert.doesNotMatch(sent!.raw, /^(In-Reply-To|References|Bcc):/m);
  messageId = /^Message-ID: (<[^>]+>)\r$/m.exec(sent!.raw)![1]!;
  assert.deepEqual([await all(), stack.sentFolder().length], [[], 1], 'it is a new email no more, and the mailbox filed its copy');
});

test('once it left, its writer is led to the thread it began, and who wrote it is kept with nothing of what it said', async () => {
  const told = (await me('GET', `/new-emails/${id}`)).body;
  assert.deepEqual([told.newEmail, told.left], [null, { emailId: begun.emailId, threadId: begun.threadId }], 'asked by its number, its writer is led to the thread it began');
  assert.equal((await colleague('GET', `/new-emails/${id}`)).body.left, null);
  const kept = await stack.db.one<{ mode: string; final_html: string; to_json: string; wrote: boolean }>('SELECT mode, final_html, to_json, user_id IS NOT NULL AS wrote FROM replies WHERE id = $1', [id]);
  assert.deepEqual(kept, { mode: 'sent', final_html: '', to_json: '[]', wrote: true });
});

test('the thread it began is to sort, for every member of its mailbox, and says whom it went to', async () => {
  const thread = (await toSort()).find((t) => t.id === begun.threadId)!;
  assert.deepEqual([thread.emailId, thread.subject, thread.messages], [begun.emailId, 'Visit of the workshop', 1]);
  assert.ok((await colleague('GET', '/threads?box=sort')).body.threads.some((t: { id: number }) => t.id === begun.threadId), 'a colleague of the shared mailbox sees it');
  const email = (await me('GET', `/emails/${begun.emailId}`)).body;
  assert.deepEqual([email.sent, email.status, email.recipients.to], [true, 'sort', ['lea@fournil.example']]);
});

test('the answer to it joins its thread, and the copy the mailbox filed is not kept twice', async () => {
  stack.arrives('INBOX', [
    'From: Lea <lea@fournil.example>', 'To: me@corp.example', 'Subject: Re: Visit of the workshop', 'Message-ID: <answer-1@fournil.example>',
    `In-Reply-To: ${messageId}`, `References: ${messageId}`, `Date: ${new Date(Date.now() + 60_000).toUTCString()}`, 'Content-Type: text/plain; charset=utf-8', '', 'Thursday is perfect.',
  ]);
  await me('POST', `/mailboxes/${mailboxId}/fetch`);
  const emails: { sent: boolean; fromAddr: string }[] = (await me('GET', `/threads/${begun.threadId}`)).body;
  assert.deepEqual(emails.map((e) => [e.sent, e.fromAddr]), [[true, 'me@corp.example'], [false, 'lea@fournil.example']]);
  const thread = (await toSort()).find((t) => t.id === begun.threadId)!;
  assert.deepEqual([thread.messages, thread.emailId !== begun.emailId], [2, true], 'the thread is now named by the email it received');
});

test('one written for another step begins its thread there', async () => {
  const sent = await me('POST', '/new-email/send', { ...visit(), subject: 'Another matter', step: 'waiting' });
  const left = await me('POST', '/new-email/send-now', { id: sent.body.id });
  assert.equal((await me('GET', `/emails/${left.body.emailId}`)).body.status, 'waiting');
});

test('one written with values begins its thread with those the organisation has (decision 0075)', async () => {
  const topic: string = (await me('POST', '/attributes', { name: 'Topic', values: ['Sales', 'Planning'] })).body.key;
  const attributes = { [topic]: { value: '2' }, 999: { value: '1' }, status: { value: 'closed' } };
  id = (await me('POST', '/new-email/send', { ...visit(), subject: 'Planning of the year', attributes })).body.id;
  assert.deepEqual((await mine()).attributes, { [topic]: { value: '2' } });
  const left = await me('POST', '/new-email/send-now', { id });
  const begun = (await me('GET', `/emails/${left.body.emailId}`)).body;
  assert.deepEqual([begun.status, begun.attributes], ['sort', { [topic]: { value: '2' } }]);
  // Its card names whom it went to, not us who wrote it.
  const line = (await me('GET', '/threads?box=sort')).body.threads.find((thread: { id: number }) => thread.id === left.body.threadId);
  assert.deepEqual([line.firstIsOurs, line.firstTo], [true, [{ name: '', address: 'lea@fournil.example' }]]);
});

test('a thread begun by an email received from the address of its mailbox, which that mailbox did not send, is not begun by us, and theirs', async () => {
  const [received] = (await me('GET', '/threads?box=all')).body.threads.filter((thread: { firstIsOurs: boolean }) => !thread.firstIsOurs);
  await stack.db.run(`UPDATE emails SET from_addr = (SELECT email FROM accounts WHERE id = $1) WHERE thread_ref = $2`, [mailboxId, received.id]);
  const line = (await me('GET', '/threads?box=all')).body.threads.find((thread: { id: number }) => thread.id === received.id);
  assert.deepEqual([line.lastIsOurs, line.firstIsOurs], [false, false]);
});

test('the new email of a person who leaves saras goes with them: it is a row of replies that answers none, and theirs alone (decision 0078)', async () => {
  assert.equal((await colleague('POST', '/new-email/save-as-draft', { ...visit(), subject: 'Never sent' })).status, 200);
  assert.equal((await stack.db.one<{ n: number }>(`SELECT count(*)::int AS n FROM replies WHERE email_id IS NULL AND subject = 'Never sent'`))?.n, 1);
  assert.equal((await colleague('DELETE', '/me', { password: 'un-bon-mot-de-passe' })).status, 200);
  assert.equal((await stack.db.one<{ n: number }>('SELECT count(*)::int AS n FROM new_emails'))?.n, 0);
});

test('we began a thread that holds an email its mailbox sent that answers none, whatever the dates say: a copy to ourselves, or an automatic answer dated before it, changes nothing', async () => {
  const sent = await me('POST', '/new-email/send', { ...visit(), subject: 'Hello', cc: ['me@corp.example'], bcc: [] });
  const left = (await me('POST', '/new-email/send-now', { id: sent.body.id })).body;
  const ours = /^Message-ID: (<[^>]+>)\r$/m.exec(stack.outbox.at(-1)!.raw)![1]!;
  const before = new Date(Date.now() - 60_000).toUTCString();
  // The copy the mailbox received of what it sent, and an answer written by a machine, both dated before the email we keep.
  stack.arrives('INBOX', ['From: me@corp.example', 'To: lea@fournil.example', 'Cc: me@corp.example', 'Subject: Hello', `Message-ID: ${ours}`, `Date: ${before}`, 'Content-Type: text/plain; charset=utf-8', '', 'Would Thursday suit you?']);
  stack.arrives('INBOX', ['From: Lea <lea@fournil.example>', 'To: me@corp.example', 'Subject: Automatic reply: Hello', 'Message-ID: <away-1@fournil.example>', `In-Reply-To: ${ours}`, `References: ${ours}`, `Date: ${before}`, 'Content-Type: text/plain; charset=utf-8', '', 'I am away until Monday.']);
  await me('POST', `/mailboxes/${mailboxId}/fetch`);
  const line = (await me('GET', '/threads?box=all')).body.threads.find((thread: { id: number }) => thread.id === left.threadId);
  assert.ok(line.messages >= 2, 'the answer joined the thread');
  assert.deepEqual([line.firstIsOurs, line.subject, line.firstTo.map((to: { address: string }) => to.address)], [true, 'Hello', ['lea@fournil.example']]);
});
