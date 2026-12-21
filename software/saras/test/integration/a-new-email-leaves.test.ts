// A new email that is leaving is handed to its mailbox as a reply is (decisions 0060, 0072, 0078): by the software when its
// time is up, once, whichever server is asked; what the mailbox refuses makes it a draft again, which says why; and so does a
// mailbox its writer may no longer use.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, join, signUp } from '../support/client.ts';
import { connectInbox, sayToReply } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const TOKEN = 'the-software-token-of-the-test-0123456789';

let stack: Stack;
const alice = createClient(() => stack.url);
const bruno = createClient(() => stack.url);
const anonymous = createClient(() => stack.url);
const software = (path: string) => anonymous('POST', `/software${path}`, {}, { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` });
let mailboxId: number;
const written = (subject: string) => ({ mailboxId, subject, html: '<p>Would Thursday suit you?</p>', to: ['lea@fournil.example'] });
const sent = async (subject: string, who = bruno): Promise<number> => (await who('POST', '/new-email/send', written(subject))).body.id;
const kept = (id: number) => stack.db.one<{ mode: string; not_sent: string | null }>('SELECT mode, not_sent FROM replies WHERE id = $1', [id]);
const codeOf = async (answer: Promise<{ status: number; body: { code?: string } }>) => [(await answer).status, (await answer).body.code];
const emailsOf = async (subject: string): Promise<number> => (await stack.db.one<{ n: number }>('SELECT count(*)::int AS n FROM emails WHERE subject = $1', [subject]))!.n;

before(async () => {
  stack = await startStack({ env: { SOFTWARE_TOKEN: TOKEN } });
  assert.equal((await signUp(alice, 'alice@acme.example')).status, 201);
  await join(alice, bruno, 'bruno@acme.example');
  mailboxId = await connectInbox(alice, stack.imapAccount, true);
});
after(() => stack.stop());

test('the software hands over one whose time is up, and its writer is led to the thread it began', async () => {
  const id = await sent('On the clock');
  assert.deepEqual((await software('/deliver-new-emails')).status, 200);
  assert.deepEqual([(await kept(id))!.mode, stack.outbox.length], ['leaving', 0], 'one that is not due is not touched');
  assert.deepEqual((await software(`/new-emails/${id}/deliver`)).body, { left: true, problem: null });
  assert.deepEqual([(await kept(id))!.mode, stack.outbox.length, await emailsOf('On the clock')], ['sent', 1, 1]);
  const told = (await bruno('GET', `/new-emails/${id}`)).body;
  assert.deepEqual([told.newEmail, typeof told.left.threadId], [null, 'number']);
  assert.deepEqual(await codeOf(software(`/new-emails/${id}/deliver`)), [404, 'newEmail.notFound'], 'it is a new email no more');
});

test('what the mailbox refuses is told to who hurried it, and it is a draft again, which says why to its writer', async () => {
  const id = await sent('Refused');
  const [access] = await stack.db.query<{ id: number; config_enc: string }>('SELECT id, config_enc FROM accounts');
  await stack.db.run(`UPDATE accounts SET config_enc = 'unreadable' WHERE id = $1`, [access!.id]);
  try {
    assert.deepEqual(await codeOf(bruno('POST', '/new-email/send-now', { id })), [502, 'reply.sendFailed']);
  } finally {
    await stack.db.run('UPDATE accounts SET config_enc = $2 WHERE id = $1', [access!.id, access!.config_enc]);
  }
  assert.deepEqual([await kept(id), stack.outbox.length, await emailsOf('Refused')], [{ mode: 'draft', not_sent: 'newEmail.notDelivered' }, 1, 0]);
  const waiting = (await bruno('GET', '/new-emails')).body.newEmails.find((one: { id: number }) => one.id === id);
  assert.deepEqual([waiting.mode, waiting.notSent], ['draft', 'newEmail.notDelivered'], 'what a board shows of it says so');
  assert.equal((await bruno('POST', '/new-email/send', { ...written('Refused'), id })).status, 200, 'and is sent again when the member says so');
  assert.equal((await bruno('POST', '/new-email/send-now', { id })).status, 200);
  assert.deepEqual([await kept(id), stack.outbox.length], [{ mode: 'sent', not_sent: null }, 2]);
});

test('one found handed to the mailbox and not recorded, a server having stopped, is never handed again: it may have left, and says so', async () => {
  const id = await sent('Handed');
  await stack.db.run('UPDATE replies SET handed_at = now() WHERE id = $1', [id]);
  assert.deepEqual(await codeOf(bruno('POST', '/new-email/undo-send', { id })), [409, 'newEmail.left'], 'the mailbox was asked: it is too late');
  assert.deepEqual((await software(`/new-emails/${id}/deliver`)).body, { left: false, problem: 'newEmail.mayHaveLeft' });
  assert.deepEqual([await kept(id), stack.outbox.length], [{ mode: 'draft', not_sent: 'newEmail.mayHaveLeft' }, 2]);
  assert.equal((await bruno('POST', '/new-email/discard', { id })).status, 200);
});

test('asked of two servers at once, it leaves once', async () => {
  const second = createClient(await stack.another().then((url) => () => url));
  const id = await sent('Two servers');
  const deliver = (who: typeof anonymous) => who('POST', `/software/new-emails/${id}/deliver`, {}, { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` });
  const answers = await Promise.all([deliver(anonymous), deliver(second), deliver(anonymous), deliver(second)]);
  assert.equal(answers.filter((answer) => answer.body.left === true).length, 1, JSON.stringify(answers.map((answer) => answer.body)));
  for (const { body } of answers.filter((answer) => answer.body.left !== true)) assert.ok(['newEmail.left', 'newEmail.notFound', 'newEmail.notLeaving'].includes(body.code), JSON.stringify(body));
  assert.deepEqual([(await kept(id))!.mode, stack.outbox.length, await emailsOf('Two servers')], ['sent', 3, 1]);
});

test('sent several times at once, it is leaving once, and the others are told it is', async () => {
  const id: number = (await bruno('POST', '/new-email/save-as-draft', written('At once'))).body.id;
  const answers = await Promise.all([1, 2, 3, 4].map(() => bruno('POST', '/new-email/send', { ...written('At once'), id })));
  assert.deepEqual(answers.map((answer) => answer.status).sort(), [200, 409, 409, 409]);
  for (const { body } of answers.filter((answer) => answer.status === 409)) assert.ok(['newEmail.leaving', 'request.sameMoment'].includes(body.code), body.code);
  assert.equal((await bruno('POST', '/new-email/undo-send', { id })).status, 200);
  assert.equal((await bruno('POST', '/new-email/discard', { id })).status, 200);
});

test('kept first by a fetch as the copy the mailbox filed, it is kept once, and its thread stands where it was written for', async () => {
  const id: number = (await bruno('POST', '/new-email/send', { ...written('Filed first'), step: 'ours' })).body.id;
  const { message_id: messageId } = (await stack.db.one<{ message_id: string }>('SELECT message_id FROM replies WHERE id = $1', [id]))!;
  // What a server that stopped between the mailbox and the database leaves behind: the copy of the mailbox, kept as an email sent.
  await stack.db.run(
    `WITH begun AS (INSERT INTO threads (account_id, key, status) VALUES ($1, $2, 'sort') RETURNING id)
     INSERT INTO emails (account_id, folder, provider_id, message_id, from_addr, subject, date, body_text, thread_ref, sent)
     SELECT $1, 'Sent', 'uid-of-the-copy', $3, 'me@corp.example', 'Filed first', now(), 'Would Thursday suit you?', id, true FROM begun`,
    [mailboxId, `m:${messageId}`, messageId],
  );
  const left = await bruno('POST', '/new-email/send-now', { id });
  assert.equal(left.status, 200);
  assert.equal(await emailsOf('Filed first'), 1);
  assert.equal((await bruno('GET', `/emails/${left.body.emailId}`)).body.status, 'ours');
});

test('its writer no longer able to use the mailbox, it does not leave from it: it is a draft again, which says so; and so is a reply', async () => {
  const [email] = (await alice('GET', '/emails?box=sort')).body.emails;
  await sayToReply(alice, email.id);
  const id = await sent('No longer mine');
  assert.equal((await bruno('POST', `/emails/${email.id}/send`, { html: '<p>Yes.</p>', to: ['claire@client.example'] })).status, 200);
  const before = stack.outbox.length;
  await stack.db.run('UPDATE accounts SET shared = false WHERE id = $1', [mailboxId]);
  try {
    assert.deepEqual((await software(`/new-emails/${id}/deliver`)).body, { left: false, problem: 'mailboxes.noLongerYours' });
    assert.deepEqual((await software(`/emails/${email.id}/reply`)).body, { left: false, problem: 'mailboxes.noLongerYours' });
  } finally {
    await stack.db.run('UPDATE accounts SET shared = true WHERE id = $1', [mailboxId]);
  }
  assert.deepEqual([await kept(id), stack.outbox.length], [{ mode: 'draft', not_sent: 'mailboxes.noLongerYours' }, before]);
  assert.equal((await alice('GET', `/emails/${email.id}`)).body.reply.notSent, 'mailboxes.noLongerYours');
});

test('who wrote one that left leaves saras: it stays with the email it began, written by nobody, and what they were writing goes', async () => {
  const waiting = (await bruno('GET', '/new-emails')).body.newEmails.length;
  assert.ok(waiting > 0);
  assert.equal((await bruno('DELETE', '/me', { password: 'un-bon-mot-de-passe' })).status, 200);
  const rows = await stack.db.query<{ mode: string; written: boolean }>('SELECT mode, user_id IS NOT NULL AS written FROM replies WHERE email_id IS NULL ORDER BY id');
  assert.deepEqual([...new Set(rows.map((row) => `${row.mode} ${row.written}`))], ['sent false']);
  assert.equal(await emailsOf('On the clock'), 1);
});

test('with no delay asked of it, the server that took it hands it over by itself, and what its writer reads then leads to its thread', async () => {
  const quick = await startStack({ env: { SEND_DELAY_SECONDS: '0' } });
  try {
    const me = createClient(() => quick.url);
    assert.equal((await signUp(me, 'zoe@quick.example')).status, 201);
    const from = await connectInbox(me, quick.imapAccount);
    const { id } = (await me('POST', '/new-email/send', { ...written('Quick'), mailboxId: from })).body;
    const left = async () => (await me('GET', `/new-emails/${id}`)).body.left;
    for (let waited = 0; waited < 50 && !(await left()); waited++) await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(quick.outbox.length, 1);
    assert.equal((await me('GET', `/emails/${(await left()).emailId}`)).body.subject, 'Quick');
  } finally {
    await quick.stop();
  }
});
