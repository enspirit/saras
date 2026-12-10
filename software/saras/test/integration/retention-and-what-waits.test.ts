// Retention erases what was said, not what is being written: past the period, the text of a reply
// sent to an old email goes with the email's; a draft for it goes once it is itself that old, and
// a reply that is leaving leaves as it was written (decisions 0045 and 0060).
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
