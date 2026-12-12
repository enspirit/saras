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
const mine = async () => (await me('GET', '/new-email')).body.newEmail;
const toSort = async (): Promise<{ id: number; emailId: number; subject: string; messages: number }[]> => (await me('GET', '/threads?box=sort')).body.threads;

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  await join(me, colleague, 'ines@corp.example');
  mailboxId = await connectInbox(me, stack.imapAccount, true);
});
after(() => stack.stop());

test('what a member writes is their draft, theirs alone, and saving again replaces it', async () => {
  assert.equal(await mine(), null);
  assert.equal((await me('POST', '/new-email/save-as-draft', { mailboxId, subject: 'Visit' })).status, 200);
  assert.equal((await me('POST', '/new-email/save-as-draft', { ...visit(), to: [] })).status, 200);
  const draft = await mine();
  assert.deepEqual([draft.mode, draft.subject, draft.to, draft.step, draft.mailboxId], ['draft', 'Visit of the workshop', [], 'sort', mailboxId]);
  assert.equal((await colleague('GET', '/new-email')).body.newEmail, null, 'a colleague is told nothing of it');
  assert.equal((await stack.db.query('SELECT 1 FROM new_emails')).length, 1);
});

test('sent, it is leaving and nothing left; taken back, it is the draft again', async () => {
  const before = (await toSort()).length;
  const leaving = await me('POST', '/new-email/send', visit());
  assert.deepEqual([leaving.status, leaving.body.ok, typeof leaving.body.leavesAt], [200, true, 'string']);
  assert.deepEqual([(await mine()).mode, stack.outbox.length, (await toSort()).length], ['leaving', 0, before], 'no thread is begun before it left');
  assert.equal((await me('POST', '/new-email/save-as-draft', visit())).body.code, 'newEmail.leaving');
  assert.equal((await me('POST', '/new-email/discard')).body.code, 'newEmail.leaving');
  assert.equal((await colleague('POST', '/new-email/undo-send')).body.code, 'newEmail.notLeaving', 'only its writer has one');
  assert.equal((await me('POST', '/new-email/undo-send')).status, 200);
  const draft = await mine();
  assert.deepEqual([draft.mode, draft.leavesAt, draft.to, stack.outbox.length], ['draft', null, ['lea@fournil.example'], 0]);
});

let begun: { emailId: number; threadId: number };
let messageId: string;

test('hurried, it leaves from the mailbox and begins a thread to sort, which a reply then answers to whom it went', async () => {
  assert.equal((await me('POST', '/new-email/send', visit())).status, 200);
  const left = await me('POST', '/new-email/send-now');
  assert.equal(left.status, 200);
  begun = left.body;
  const [sent] = stack.outbox;
  assert.deepEqual(sent!.to, ['lea@fournil.example', 'direction@corp.example']);
  assert.match(sent!.raw, /^Subject: Visit of the workshop\r$/m);
  assert.doesNotMatch(sent!.raw, /^(In-Reply-To|References|Bcc):/m);
  messageId = /^Message-ID: (<[^>]+>)\r$/m.exec(sent!.raw)![1]!;
  assert.deepEqual([await mine(), stack.sentFolder().length], [null, 1], 'nothing is kept of it as a new email, and the mailbox filed its copy');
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
  assert.equal((await me('POST', '/new-email/send', { ...visit(), subject: 'Another matter', step: 'sent' })).status, 200);
  const left = await me('POST', '/new-email/send-now');
  assert.equal((await me('GET', `/emails/${left.body.emailId}`)).body.status, 'sent');
});

test('one written with values begins its thread with those the organisation has (decision 0075)', async () => {
  const topic: string = (await me('POST', '/attributes', { name: 'Topic', values: ['Sales', 'Planning'] })).body.key;
  const attributes = { [topic]: { value: '2' }, 999: { value: '1' }, status: { value: 'none' } };
  assert.equal((await me('POST', '/new-email/send', { ...visit(), subject: 'Planning of the year', attributes })).status, 200);
  assert.deepEqual((await mine()).attributes, { [topic]: { value: '2' } });
  const left = await me('POST', '/new-email/send-now');
  const begun = (await me('GET', `/emails/${left.body.emailId}`)).body;
  assert.deepEqual([begun.status, begun.attributes], ['sort', { [topic]: { value: '2' } }]);
  // Its card names whom it went to, not us who wrote it.
  const line = (await me('GET', '/threads?box=sort')).body.threads.find((thread: { id: number }) => thread.id === left.body.threadId);
  assert.deepEqual([line.firstIsOurs, line.firstTo], [true, [{ name: '', address: 'lea@fournil.example' }]]);
});

test('a thread begun by an email received from a mailbox of ours is with who wrote it: its card does not name the mailbox that received it', async () => {
  const [received] = (await me('GET', '/threads?box=all')).body.threads.filter((thread: { firstIsOurs: boolean }) => !thread.firstIsOurs);
  await stack.db.run(`UPDATE emails SET from_addr = (SELECT email FROM accounts WHERE id = $1) WHERE thread_ref = $2`, [mailboxId, received.id]);
  const line = (await me('GET', '/threads?box=all')).body.threads.find((thread: { id: number }) => thread.id === received.id);
  assert.deepEqual([line.lastIsOurs, line.firstIsOurs], [true, false]);
});

test('the new email of a person who leaves saras goes with them: it is a row of replies that answers none, and theirs alone (decision 0078)', async () => {
  assert.equal((await colleague('POST', '/new-email/save-as-draft', { ...visit(), subject: 'Never sent' })).status, 200);
  assert.equal((await stack.db.one<{ n: number }>(`SELECT count(*)::int AS n FROM replies WHERE email_id IS NULL AND subject = 'Never sent'`))?.n, 1);
  assert.equal((await colleague('DELETE', '/me', { password: 'un-bon-mot-de-passe' })).status, 200);
  assert.equal((await stack.db.one<{ n: number }>('SELECT count(*)::int AS n FROM replies WHERE email_id IS NULL'))?.n, 0);
});
