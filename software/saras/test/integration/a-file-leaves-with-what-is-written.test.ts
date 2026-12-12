// A member attaches files to what they write (decision 0073): to the reply to an email, and to a new email. A file waits in
// saras until what it goes with left or was discarded; it leaves with it, and nothing is kept of its content after that.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, join, signUp } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
const me = createClient(() => stack.url);
const colleague = createClient(() => stack.url);
const stranger = createClient(() => stack.url);
let mailboxId: number;
let emailId: number;
const quote = { name: 'quote.txt', type: 'text/plain', content: Buffer.from('Hello').toString('base64') };
const waiting = async (): Promise<number> => (await stack.db.query('SELECT 1 FROM files_to_send')).length;
const filesOf = async (id: number): Promise<{ id: number; name: string; size: number }[]> => (await me('GET', `/emails/${id}`)).body.filesToSend;

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  await join(me, colleague, 'ines@corp.example');
  assert.equal((await signUp(stranger, 'eve@elsewhere.example')).status, 201);
  mailboxId = await connectInbox(me, stack.imapAccount, true);
  stack.arrives('INBOX', ['From: Lea <lea@fournil.example>', 'To: me@corp.example', 'Subject: A quote, please', 'Message-ID: <ask-1@fournil.example>', 'Content-Type: text/plain; charset=utf-8', '', 'Could you send me a quote?']);
  await me('POST', `/mailboxes/${mailboxId}/fetch`);
  emailId = (await me('GET', '/threads?box=sort')).body.threads[0].emailId;
});
after(() => stack.stop());

test('a file attached to a reply waits with its email, for who may use the mailbox and nobody else', async () => {
  const attached = await me('POST', `/emails/${emailId}/attach-file`, quote);
  assert.deepEqual([attached.status, attached.body.file.name, attached.body.file.type, attached.body.file.size], [201, 'quote.txt', 'text/plain', 5]);
  assert.equal(attached.body.file.content, undefined, 'its content is never told');
  assert.deepEqual((await filesOf(emailId)).map((file) => file.name), ['quote.txt']);
  assert.deepEqual((await colleague('GET', `/emails/${emailId}`)).body.filesToSend.length, 1, 'a colleague of the shared mailbox resumes the reply with it');
  assert.equal((await stranger('POST', `/emails/${emailId}/attach-file`, quote)).status, 404);
  assert.equal((await stranger('POST', `/emails/${emailId}/remove-file`, { fileId: attached.body.file.id })).status, 404);
  assert.equal((await me('POST', `/emails/${emailId}/attach-file`, { ...quote, content: '' })).body.code, 'files.empty');
});

test('a reply a file waits for is a draft even emptied of its text, and discarding it drops the file', async () => {
  assert.equal((await me('POST', `/emails/${emailId}/save-as-draft`, { html: '', to: ['lea@fournil.example'] })).status, 200);
  const second = await me('POST', `/emails/${emailId}/attach-file`, { ...quote, name: 'terms.txt' });
  assert.equal((await me('POST', `/emails/${emailId}/remove-file`, { fileId: second.body.file.id })).status, 200);
  assert.equal((await me('POST', `/emails/${emailId}/remove-file`, { fileId: second.body.file.id })).body.code, 'files.notFound');
  assert.equal(await waiting(), 1);
  assert.equal((await me('POST', `/emails/${emailId}/discard-draft`)).status, 200);
  assert.deepEqual([await waiting(), await filesOf(emailId)], [0, []]);
  assert.equal((await me('POST', `/emails/${emailId}/save-as-draft`, { html: '', to: ['lea@fournil.example'] })).body.code, 'reply.empty', 'with no file, an empty reply is no draft');
});

test('the reply leaves with its files: the mail carries them, the email kept names them, and nothing of them waits any more', async () => {
  await me('POST', `/emails/${emailId}/attach-file`, quote);
  assert.equal((await me('POST', `/emails/${emailId}/send`, { html: '<p>Here it is.</p>', to: ['lea@fournil.example'] })).status, 200);
  assert.equal((await me('POST', `/emails/${emailId}/attach-file`, quote)).body.code, 'reply.leaving');
  assert.equal((await me('POST', `/emails/${emailId}/undo-send`)).status, 200);
  assert.equal(await waiting(), 1, 'taken back, the reply is a draft again and its file waits still');
  assert.equal((await me('POST', `/emails/${emailId}/send`, { html: '<p>Here it is.</p>', to: ['lea@fournil.example'] })).status, 200);
  assert.equal((await me('POST', `/emails/${emailId}/send-now`)).status, 200);
  const sent = stack.outbox.at(-1)!;
  assert.match(sent.raw, /^Content-Disposition: attachment; filename=quote.txt\r$/m);
  assert.match(sent.raw, /^SGVsbG8=\r$/m);
  assert.equal(await waiting(), 0);
  const [kept] = await stack.db.query<{ attachments_json: string }>(`SELECT attachments_json FROM emails WHERE sent AND subject = 'Re: A quote, please'`);
  assert.equal(kept!.attachments_json, '[{"name":"quote.txt","type":"text/plain","size":5}]');
});

test('a file attached to a new email is its writer\'s alone, is held by a draft before anything is written, and leaves with it', async () => {
  const attached = await me('POST', '/new-email/attach-file', quote);
  assert.equal(attached.status, 201);
  const id: number = attached.body.id;
  const told = (await me('GET', `/new-emails/${id}`)).body;
  assert.deepEqual([told.newEmail.mode, told.newEmail.subject, told.files.map((file: { name: string }) => file.name)], ['draft', '', ['quote.txt']]);
  assert.deepEqual((await me('GET', '/new-emails')).body.newEmails.map((one: { files: { name: string }[] }) => one.files.map((file) => file.name)), [['quote.txt']]);
  assert.deepEqual((await colleague('GET', `/new-emails/${id}`)).body.files, [], 'a colleague is told nothing of it');
  assert.equal((await colleague('POST', '/new-email/remove-file', { id, fileId: attached.body.file.id })).body.code, 'newEmail.notFound');
  assert.equal((await colleague('POST', '/new-email/attach-file', { ...quote, id })).body.code, 'newEmail.notFound');
  assert.equal((await me('POST', '/new-email/save-as-draft', { id, mailboxId })).status, 200, 'with a file waiting, it is a draft whatever is written of it');
  assert.equal((await me('POST', '/new-email/send', { id, mailboxId, subject: 'The quote', html: '<p>Here it is.</p>', to: ['lea@fournil.example'] })).status, 200);
  assert.equal((await me('POST', '/new-email/remove-file', { id, fileId: attached.body.file.id })).body.code, 'newEmail.leaving');
  const left = await me('POST', '/new-email/send-now', { id });
  assert.equal(left.status, 200);
  assert.match(stack.outbox.at(-1)!.raw, /^Content-Disposition: attachment; filename=quote.txt\r$/m);
  assert.deepEqual([await waiting(), (await me('GET', `/new-emails/${id}`)).body.files], [0, []]);
  assert.deepEqual((await me('GET', `/emails/${left.body.emailId}`)).body.attachments, [{ name: 'quote.txt', type: 'text/plain', size: 5 }]);
});

test('discarding a new email drops its files, and a body larger than the files of a message is refused', async () => {
  const held = await me('POST', '/new-email/attach-file', quote);
  // The interface attaches and keeps what is written at once: whichever comes first begins the draft, and the other names it.
  const [kept, second] = await Promise.all([me('POST', '/new-email/save-as-draft', { id: held.body.id, mailboxId, subject: 'x' }), me('POST', '/new-email/attach-file', { ...quote, id: held.body.id })]);
  assert.deepEqual([kept.status, second.status, await waiting()], [200, 201, 2]);
  assert.equal((await me('POST', '/new-email/discard', { id: held.body.id })).status, 200);
  assert.equal(await waiting(), 0);
  const large = await me('POST', '/new-email/attach-file', { ...quote, content: 'A'.repeat(4 * 1024 * 1024) });
  assert.deepEqual([large.status, large.body.file.size], [201, 3 * 1024 * 1024], 'a file of 3 MB is taken, which the body of any other request is too small for');
  assert.equal((await me('POST', '/new-email/save-as-draft', { id: large.body.id, mailboxId, subject: 'x', html: 'A'.repeat(2 * 1024 * 1024) })).status, 413);
  assert.equal((await me('POST', '/new-email/discard', { id: large.body.id })).status, 200);
});
