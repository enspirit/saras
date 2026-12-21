// A reply sent waits before it leaves, and who sent it may take it back or have it leave at once
// (decision 0060): what is kept meanwhile, who decides of it, what the software hands over when its
// time is up, and what becomes of a reply that could not leave.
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
/** The four emails of the shared mailbox, in our camp. */
let emails: { id: number }[];

before(async () => {
  stack = await startStack({ env: { SOFTWARE_TOKEN: TOKEN } });
  assert.equal((await signUp(alice, 'alice@acme.example')).status, 201);
  await join(alice, bruno, 'bruno@acme.example');
  await connectInbox(alice, stack.imapAccount, true);
  emails = (await alice('GET', '/emails?box=sort')).body.emails;
  await sayToReply(alice, ...emails.map((email) => email.id));
});
after(() => stack.stop());

const REPLY = { html: '<p>Bien reçu, merci.</p>', to: ['claire@client.example'], cc: ['paul@client.example'], bcc: ['lea@acme.example'] };
const send = (id: number) => alice('POST', `/emails/${id}/send`, REPLY);
const replyOf = async (id: number) => (await bruno('GET', `/emails/${id}`)).body.reply;
const kept = (id: number) => stack.db.query<{ mode: string; not_sent: string | null }>('SELECT mode, not_sent FROM replies WHERE email_id = $1 ORDER BY id', [id]);
const codeOf = async (answer: Promise<{ status: number; body: { code?: string } }>) => [(await answer).status, (await answer).body.code];

test('a reply sent is leaving: nothing left yet, every member of the mailbox is told by whom and until when, and nothing else is written for the email', async () => {
  const [{ id }] = emails as [{ id: number }];
  const before = Date.now();
  const leaving = await send(id);
  assert.deepEqual([leaving.status, leaving.body.ok, leaving.body.wasEdited], [200, true, false]);
  assert.ok(new Date(leaving.body.leavesAt).getTime() >= before + 3_590_000, 'it leaves after the delay of the installation');
  assert.deepEqual([stack.outbox.length, stack.sentFolder().length], [0, 0]);
  const told = await replyOf(id);
  assert.deepEqual([told.mode, told.by, told.leavesAt, told.notSent], ['leaving', 'alice@acme.example', leaving.body.leavesAt, null]);
  assert.equal((await bruno('GET', '/emails?box=ours')).body.emails.find((e: { id: number }) => e.id === id).replyMode, 'leaving');
  assert.deepEqual(await codeOf(send(id)), [409, 'reply.leaving']);
  assert.deepEqual(await codeOf(bruno('POST', `/emails/${id}/save-as-draft`, REPLY)), [409, 'reply.leaving']);
  assert.deepEqual(await codeOf(bruno('POST', `/emails/${id}/discard-draft`)), [409, 'reply.leaving']);
  assert.deepEqual(await kept(id), [{ mode: 'leaving', not_sent: null }]);
});

test('only who sent it takes it back: it is a draft again, as it was written, and nothing was sent', async () => {
  const [{ id }] = emails as [{ id: number }];
  assert.deepEqual(await codeOf(bruno('POST', `/emails/${id}/undo-send`)), [403, 'reply.notYours']);
  assert.deepEqual(await codeOf(bruno('POST', `/emails/${id}/send-now`)), [403, 'reply.notYours']);
  assert.equal((await alice('POST', `/emails/${id}/undo-send`)).status, 200);
  const draft = await replyOf(id);
  assert.deepEqual([draft.mode, draft.leavesAt, draft.finalHtml, draft.to, draft.cc, draft.bcc], ['draft', null, REPLY.html, REPLY.to, REPLY.cc, REPLY.bcc]);
  assert.equal(stack.outbox.length, 0);
  assert.deepEqual(await stack.db.query('SELECT message_id, handed_at, leaves_at FROM replies WHERE email_id = $1', [id]), [{ message_id: null, handed_at: null, leaves_at: null }]);
  for (const what of ['undo-send', 'send-now']) assert.deepEqual(await codeOf(alice('POST', `/emails/${id}/${what}`)), [409, 'reply.notLeaving'], what);
  assert.deepEqual(await codeOf(software(`/emails/${id}/reply`)), [409, 'reply.notLeaving']);
});

test('the software hands over what is due, and nothing else; once it left, it is the reply sent and is taken back no more', async () => {
  const [{ id }] = emails as [{ id: number }];
  assert.equal((await send(id)).status, 200);
  assert.equal((await software('/deliver-replies')).status, 200);
  assert.deepEqual([(await replyOf(id)).mode, stack.outbox.length], ['leaving', 0], 'a reply whose time is not up is not touched');
  await stack.db.run(`UPDATE replies SET leaves_at = now() - interval '1 second' WHERE email_id = $1`, [id]);
  assert.equal((await software('/deliver-replies')).status, 200);
  assert.deepEqual(await kept(id), [{ mode: 'sent', not_sent: null }], 'the reply that was leaving is the reply sent');
  assert.deepEqual(stack.outbox[0]!.to, ['claire@client.example', 'paul@client.example', 'lea@acme.example']);
  assert.equal(stack.sentFolder().length, 1);
  const [sent] = await stack.db.query<{ message_id: string }>('SELECT message_id FROM emails WHERE sent');
  assert.ok(stack.outbox[0]!.raw.includes(`Message-ID: ${sent!.message_id}`), 'it left with the Message-ID the email kept for it carries');
  assert.deepEqual(await codeOf(alice('POST', `/emails/${id}/undo-send`)), [409, 'reply.notLeaving']);
  assert.deepEqual(await codeOf(software('/emails/999999/reply')), [404, 'emails.notFound']);
});

test('asked for one reply, the software hands it over whatever the time, and is told nothing of it', async () => {
  const { id } = emails[1]!;
  assert.equal((await send(id)).status, 200);
  assert.deepEqual((await software(`/emails/${id}/reply`)).body, { left: true, problem: null });
  assert.deepEqual([(await replyOf(id)).mode, stack.outbox.length], ['sent', 2]);
});

test('a reply whose thread was put meanwhile where none is written does not leave: it is a draft again, which tells why', async () => {
  const { id } = emails[2]!;
  assert.equal((await send(id)).status, 200);
  assert.equal((await bruno('POST', `/emails/${id}/status`, { status: 'closed' })).status, 200);
  assert.deepEqual((await software(`/emails/${id}/reply`)).body, { left: false, problem: 'emails.notReplyable' });
  assert.deepEqual([await kept(id), stack.outbox.length], [[{ mode: 'draft', not_sent: 'emails.notReplyable' }], 2]);
  assert.equal((await replyOf(id)).notSent, 'emails.notReplyable');
  assert.equal((await bruno('POST', `/emails/${id}/status`, { status: 'ours' })).status, 200);
  assert.equal((await alice('POST', `/emails/${id}/save-as-draft`, REPLY)).status, 200);
  assert.equal((await replyOf(id)).notSent, null, 'saved again, the draft says it no more');
});

test('a reply found handed to the mailbox and not recorded, a server having stopped, is never handed again: it may have left, and says so', async () => {
  const { id } = emails[2]!;
  assert.equal((await send(id)).status, 200);
  await stack.db.run('UPDATE replies SET handed_at = now() WHERE email_id = $1', [id]);
  assert.deepEqual(await codeOf(alice('POST', `/emails/${id}/undo-send`)), [409, 'reply.left'], 'the mailbox was asked: it is too late');
  assert.deepEqual(await codeOf(alice('POST', `/emails/${id}/send-now`)), [409, 'reply.left']);
  assert.deepEqual((await software(`/emails/${id}/reply`)).body, { left: false, problem: 'reply.mayHaveLeft' });
  assert.deepEqual([await kept(id), stack.outbox.length], [[{ mode: 'draft', not_sent: 'reply.mayHaveLeft' }], 2]);
});

test('what the mailbox refuses is told to who hurried it, and the reply is a draft again', async () => {
  const { id } = emails[3]!;
  const [access] = await stack.db.query<{ id: number; config_enc: string }>('SELECT id, config_enc FROM accounts');
  assert.equal((await send(id)).status, 200);
  await stack.db.run(`UPDATE accounts SET config_enc = 'unreadable' WHERE id = $1`, [access!.id]);
  try {
    assert.deepEqual(await codeOf(alice('POST', `/emails/${id}/send-now`)), [502, 'reply.sendFailed']);
  } finally {
    await stack.db.run('UPDATE accounts SET config_enc = $2 WHERE id = $1', [access!.id, access!.config_enc]);
  }
  assert.deepEqual([await kept(id), stack.outbox.length], [[{ mode: 'draft', not_sent: 'reply.notDelivered' }], 2]);
  assert.equal((await alice('POST', `/emails/${id}/send`, REPLY)).status, 200, 'and is sent again when the member says so');
  assert.equal((await alice('POST', `/emails/${id}/send-now`)).status, 200);
  assert.deepEqual([await kept(id), stack.outbox.length], [[{ mode: 'sent', not_sent: null }], 3]);
});

test('with no delay asked of it, the server that took the reply hands it over by itself', async () => {
  const quick = await startStack({ env: { SEND_DELAY_SECONDS: '0' } });
  try {
    const me = createClient(() => quick.url);
    assert.equal((await signUp(me, 'zoe@quick.example')).status, 201);
    await connectInbox(me, quick.imapAccount);
    const [email] = (await me('GET', '/emails?box=sort')).body.emails;
    await sayToReply(me, email.id);
    assert.equal((await me('POST', `/emails/${email.id}/send`, REPLY)).status, 200);
    // The reply is handed over, then recorded as sent: both are waited for, the record being written a moment after the hand-over.
    const modeOf = async (): Promise<string> => (await me('GET', `/emails/${email.id}`)).body.reply.mode;
    for (let waited = 0; waited < 50 && (!quick.outbox.length || (await modeOf()) !== 'sent'); waited++) await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(quick.outbox.length, 1);
    assert.equal(await modeOf(), 'sent');
  } finally {
    await quick.stop();
  }
});

test('sent by several at once, a reply is leaving once: the others are told it is, or that somebody did the same at the same moment', async () => {
  const email = emails[3]!;
  await stack.db.run('DELETE FROM replies WHERE email_id = $1', [email.id]);
  for (let round = 0; round < 5; round++) {
    const answers = await Promise.all([alice, bruno, alice, bruno].map((who) => who('POST', `/emails/${email.id}/send`, REPLY)));
    assert.deepEqual(answers.map((answer) => answer.status).sort(), [200, 409, 409, 409], `round ${round}`);
    for (const { body } of answers.filter((answer) => answer.status === 409)) assert.ok(['reply.leaving', 'request.sameMoment'].includes(body.code), body.code);
    assert.deepEqual(await kept(email.id), [{ mode: 'leaving', not_sent: null }]);
    await stack.db.run(`UPDATE replies SET mode = 'draft', leaves_at = NULL, message_id = NULL WHERE email_id = $1`, [email.id]);
  }
});
