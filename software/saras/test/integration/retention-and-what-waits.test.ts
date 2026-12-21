// Retention erases what was said, not what is being written: past the period, the text of a reply
// sent to an old email goes with the email's; a draft for it goes once it is itself that old, and
// a reply that is leaving leaves as it was written (decisions 0045 and 0060). A new email kept as a draft goes the same way,
// with the files that waited for it (decisions 0072 and 0073).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import { connectInbox, sayToReply } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const TOKEN = 'the-software-token-of-the-test-0123456789';

let stack: Stack;
const alice = createClient(() => stack.url);
const anonymous = createClient(() => stack.url);
const software = (path: string) => anonymous('POST', `/software${path}`, {}, { 'content-type': 'application/json', authorization: `Bearer ${TOKEN}` });
let emails: { id: number }[];

before(async () => {
  stack = await startStack({ env: { SOFTWARE_TOKEN: TOKEN, RETENTION_DAYS: '30' } });
  assert.equal((await signUp(alice, 'alice@acme.example')).status, 201);
  await connectInbox(alice, stack.imapAccount, true);
  emails = (await alice('GET', '/emails?box=sort')).body.emails;
  await sayToReply(alice, ...emails.map((email) => email.id));
  await stack.db.run(`UPDATE emails SET date = now() - interval '31 days'`);
});
after(() => stack.stop());

const REPLY = { html: '<p>Bien reçu, merci.</p>', to: ['claire@client.example'], cc: [], bcc: [] };
const erase = async () => assert.equal((await software('/erase-past-retention')).status, 200);
const kept = (id: number) => stack.db.query<{ mode: string; final_html: string }>('SELECT mode, final_html FROM replies WHERE email_id = $1 ORDER BY id', [id]);

test('a draft written today for an email past retention is kept as it was written', async () => {
  const [{ id }] = emails as [{ id: number }];
  assert.equal((await alice('POST', `/emails/${id}/save-as-draft`, REPLY)).status, 200);
  await erase();
  assert.deepEqual(await kept(id), [{ mode: 'draft', final_html: REPLY.html }]);
});

test('a draft that is itself past retention goes: an empty draft is none', async () => {
  const [{ id }] = emails as [{ id: number }];
  await stack.db.run(`UPDATE replies SET sent_at = now() - interval '31 days' WHERE email_id = $1`, [id]);
  await erase();
  assert.deepEqual(await kept(id), []);
  assert.equal((await alice('GET', `/emails/${id}`)).body.reply, null);
});

test('a reply that is leaving for an email past retention leaves as it was written; once sent, its text is erased', async () => {
  const [, { id }] = emails as [unknown, { id: number }];
  assert.equal((await alice('POST', `/emails/${id}/send`, REPLY)).status, 200);
  await erase();
  assert.deepEqual(await kept(id), [{ mode: 'leaving', final_html: REPLY.html }]);
  assert.equal((await alice('POST', `/emails/${id}/send-now`)).status, 200);
  assert.match(stack.outbox[0]!.raw, /Bien re/);
  await erase();
  assert.deepEqual(await kept(id), [{ mode: 'sent', final_html: '' }]);
});

// In the order of the code points, whatever the collation of the database: a server that sorts as a dictionary puts map.txt first.
const waiting = () =>
  stack.db.query<{ said: string }>(`SELECT said FROM (SELECT subject AS said FROM new_emails UNION ALL SELECT name FROM files_to_send) AS waiting ORDER BY said COLLATE "C"`);

test('a new email kept as a draft goes once nobody wrote in it for the period, with its files; written today, it stays', async () => {
  const mailbox = (await stack.db.one<{ id: number }>('SELECT id FROM accounts LIMIT 1'))!.id;
  const draft = await alice('POST', '/new-email/save-as-draft', { mailboxId: mailbox, subject: 'Not sent yet' });
  assert.equal(draft.status, 200);
  assert.equal((await alice('POST', '/new-email/attach-file', { id: draft.body.id, name: 'map.txt', type: 'text/plain', content: 'SGVsbG8=' })).status, 201);
  await stack.db.run(`UPDATE files_to_send SET added_at = now() - interval '31 days'`);
  await erase();
  assert.deepEqual(await waiting(), [{ said: 'Not sent yet' }, { said: 'map.txt' }], 'an old file of a draft that is still written stays with it');
  await stack.db.run(`UPDATE replies SET sent_at = now() - interval '31 days'`);
  await erase();
  assert.deepEqual(await waiting(), []);
  assert.deepEqual((await alice('GET', '/new-emails')).body.newEmails, []);
});

test('a new email that is leaving is not forgotten, however long ago it was sent: it leaves as it was written', async () => {
  const mailbox = (await stack.db.one<{ id: number }>('SELECT id FROM accounts LIMIT 1'))!.id;
  const written = { mailboxId: mailbox, subject: 'Leaving', html: '<p>On its way.</p>', to: ['lea@fournil.example'], cc: [], bcc: [] };
  const leaving = await alice('POST', '/new-email/send', written);
  assert.equal(leaving.status, 200);
  await stack.db.run(`UPDATE replies SET sent_at = now() - interval '31 days' WHERE id = $1`, [leaving.body.id]);
  await erase();
  assert.deepEqual(await stack.db.query('SELECT mode, subject, final_html FROM replies WHERE id = $1', [leaving.body.id]), [{ mode: 'leaving', subject: 'Leaving', final_html: written.html }]);
  assert.equal((await alice('POST', '/new-email/undo-send', { id: leaving.body.id })).status, 200);
  assert.equal((await alice('POST', '/new-email/discard', { id: leaving.body.id })).status, 200);
});

test('a file attached before anything was written is held by a draft, and goes with it after the period', async () => {
  assert.equal((await alice('POST', '/new-email/attach-file', { name: 'alone.txt', type: 'text/plain', content: 'SGVsbG8=' })).status, 201);
  assert.deepEqual(await waiting(), [{ said: '' }, { said: 'alone.txt' }]);
  await stack.db.run(`UPDATE replies SET sent_at = now() - interval '31 days' WHERE email_id IS NULL`);
  await erase();
  assert.deepEqual(await waiting(), []);
});

test('a draft begun by a file is written where the member says: from that mailbox, in the step and with the values of the board they look at', async () => {
  const mailbox = (await stack.db.one<{ id: number }>('SELECT id FROM accounts LIMIT 1'))!.id;
  const begun = await alice('POST', '/new-email/attach-file', { name: 'here.txt', type: 'text/plain', content: 'SGVsbG8=', mailboxId: mailbox, step: 'ours' });
  assert.equal(begun.status, 201);
  const { newEmail } = (await alice('GET', `/new-emails/${begun.body.id}`)).body;
  assert.deepEqual([newEmail.mailboxId, newEmail.step, newEmail.subject], [mailbox, 'ours', '']);
  assert.equal((await alice('POST', '/new-email/attach-file', { name: 'x.txt', content: 'SGVsbG8=', mailboxId: 999999 })).body.code, 'mailboxes.notFound', 'not from a mailbox they may not use');
  assert.equal((await alice('POST', '/new-email/discard', { id: begun.body.id })).status, 200);
});

test('nobody who is not signed in has a body as large as a file read', async () => {
  const answer = await anonymous('POST', '/new-email/attach-file', { name: 'map.txt', type: 'text/plain', content: 'A'.repeat(2_000_000) });
  assert.equal(answer.status, 401);
});
