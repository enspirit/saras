// A mailbox that somebody holds and somebody else connects: who gets it (decision 0032). The
// credentials held are tried at the mail servers of the test, and what an organisation holds
// is changed behind its back where the story needs a password that changed or a server that
// went: sealed again with the server's own vault.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { ImapCredentials } from '../../src/domain/model/mailbox.ts';
import { forgetMailboxHolding } from '../../src/domain/mailboxes/state/mailboxes.ts';
import { createClient, join, signUp } from '../support/client.ts';
import type { ApiClient, ApiResponse } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
const client = () => createClient(() => stack.url);
const alice = client(); // administrator of Acme, the older organisation
const bruno = client(); // member of Acme
const zoe = client(); // administrator of the younger organisation

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(alice, 'alice@acme.example', 'Acme')).status, 201);
  await join(alice, bruno, 'bruno@acme.example');
  assert.equal((await signUp(zoe, 'zoe@other.example', 'Other')).status, 201);
});
after(() => stack.stop());

/** The mailbox of the test, under an address of its own: every story contests another. */
const at = (email: string, shared = true) => ({ ...stack.imapAccount, email, shared });
const connects = (as: ApiClient, email: string, shared = true): Promise<ApiResponse> => as('POST', '/mailboxes/imap', at(email, shared));
const mailboxesOf = async (as: ApiClient): Promise<number[]> => (await as('GET', '/mailboxes')).body.map((m: { id: number }) => m.id);
const emailsOf = async (as: ApiClient): Promise<number> => (await as('GET', '/emails?box=todo')).body.emails.length;
const kept = (answer: ApiResponse): void => assert.deepEqual([answer.status, answer.body.code], [409, 'mailboxes.alreadyConnected']);

/** What an organisation holds for a mailbox is no longer what opens it. */
async function nowHeld(id: number, change: (held: ImapCredentials) => ImapCredentials): Promise<void> {
  const row = await stack.db.one<{ config_enc: string }>('SELECT config_enc FROM accounts WHERE id = $1', [id]);
  await stack.db.run('UPDATE accounts SET config_enc = $1 WHERE id = $2', [stack.vault.seal(change(stack.vault.open<ImapCredentials>(row!.config_enc))), id]);
}
const passwordChanged = (held: ImapCredentials): ImapCredentials => ({ imap: { ...held.imap, pass: 'the-password-it-had' }, smtp: { ...held.smtp, pass: 'the-password-it-had' } });

test('held by the older organisation, with credentials that work: refused, and nothing changes', async () => {
  const id = await connectInbox(alice, at('one@corp.example'), true);
  const before = await emailsOf(alice);
  kept(await connects(zoe, 'one@corp.example'));
  assert.deepEqual(await mailboxesOf(zoe), []);
  assert.deepEqual([await mailboxesOf(alice), await emailsOf(alice)], [[id], before]);
});

test('held by the younger, with credentials that work too: it passes to the older, and nothing kept from it is handed over', async () => {
  const held = await connectInbox(zoe, at('two@corp.example'), true);
  assert.ok((await emailsOf(zoe)) > 0);
  const passed = await connects(alice, 'two@corp.example');
  assert.equal(passed.status, 201);
  assert.deepEqual([await mailboxesOf(zoe), await emailsOf(zoe)], [[], 0], 'who held it sees it disconnected');
  assert.notEqual(passed.body.id, held);
  const mine = (await alice('GET', '/mailboxes')).body.find((m: { id: number }) => m.id === passed.body.id);
  assert.deepEqual([mine.folder, mine.todo, mine.lastSyncAt], [null, 0, null], 'connected anew: no folder, nothing fetched');
  assert.deepEqual(await stack.db.query('SELECT id FROM emails WHERE account_id = $1', [held]), []);
});

test('held with credentials the servers refuse since: it passes, to the younger too', async () => {
  const held = await connectInbox(alice, at('three@corp.example'), true);
  await nowHeld(held, passwordChanged);
  const passed = await connects(zoe, 'three@corp.example');
  assert.equal(passed.status, 201);
  assert.deepEqual(await mailboxesOf(zoe), [passed.body.id]);
  assert.ok(!(await mailboxesOf(alice)).includes(held));
  assert.ok(!(await mailboxesOf(bruno)).includes(held));
});

test('held with credentials that cannot be tried: nothing changes hands, whoever is the older', async () => {
  assert.equal((await zoe('DELETE', `/mailboxes/${(await mailboxesOf(zoe))[0]}`)).status, 200);
  const held = (await connects(zoe, 'four@corp.example')).body.id;
  // A port where nothing listens: nobody learns whether the password would still be taken.
  await nowHeld(held, (credentials) => ({ ...credentials, imap: { ...credentials.imap, port: 1 } }));
  kept(await connects(alice, 'four@corp.example'));
  assert.deepEqual(await mailboxesOf(zoe), [held]);
});

test('an address typed proves nothing: only who was let in to the very mailbox held contests it', async () => {
  const [held] = await mailboxesOf(zoe);
  // Another user of the same server, then the same user of another: the older organisation asks, and what is held would be refused if tried.
  await nowHeld(held!, (credentials) => passwordChanged({ ...credentials, imap: { ...credentials.imap, port: stack.imapAccount.imapPort, user: 'somebody-else' } }));
  kept(await connects(alice, 'four@corp.example'));
  await nowHeld(held!, (credentials) => ({ ...credentials, imap: { ...credentials.imap, user: 'testuser', host: 'mail.elsewhere.example' } }));
  kept(await connects(alice, 'four@corp.example'));
  assert.deepEqual(await mailboxesOf(zoe), [held]);
});

test('a mailbox the member may use is renewed, not connected again: refused, whatever its credentials', async () => {
  const [shared] = await mailboxesOf(alice);
  const before = await emailsOf(alice);
  await nowHeld(shared!, passwordChanged);
  kept(await connects(bruno, 'one@corp.example', false));
  kept(await connects(alice, 'one@corp.example'));
  assert.deepEqual([(await mailboxesOf(alice)).includes(shared!), await emailsOf(alice)], [true, before]);
});

test('a colleague\'s own mailbox is kept while its credentials work, and passes when they are refused', async () => {
  const own = (await connects(bruno, 'seven@corp.example', false)).body.id;
  kept(await connects(alice, 'seven@corp.example'));
  await nowHeld(own, passwordChanged);
  const passed = await connects(alice, 'seven@corp.example');
  assert.equal(passed.status, 201);
  const brunos = await mailboxesOf(bruno);
  assert.deepEqual([brunos.includes(own), brunos.includes(passed.body.id)], [false, true], 'it is the organisation\'s now, shared');
});

test('a mailbox passes only while it holds the credentials that were tried: renewed meanwhile, it stays', async () => {
  const [held] = await mailboxesOf(zoe);
  assert.equal(await forgetMailboxHolding(stack.db, { id: held!, config_enc: 'what was read before it was renewed' }), false);
  assert.deepEqual(await mailboxesOf(zoe), [held]);
  const row = await stack.db.one<{ config_enc: string }>('SELECT config_enc FROM accounts WHERE id = $1', [held]);
  assert.equal(await forgetMailboxHolding(stack.db, { id: held!, config_enc: row!.config_enc }), true);
  assert.deepEqual(await mailboxesOf(zoe), []);
});
