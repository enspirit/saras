// A mailbox that is to be fetched, and the software that fetches it: FetchMailbox. Choosing its
// folder, or giving saras access to it again, fetches nothing: it leaves the mailbox with no last
// fetch, and that is what has the software fetch it. Where the server fetches nothing on its own
// (SYNC_INTERVAL_MINUTES is 0), it waits to be asked; where it does, it is fetched at once.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const TOKEN = 'the-software-token-of-the-test-0123456789';

let asked: Stack;
let onItsOwn: Stack;
before(async () => {
  asked = await startStack({ env: { SOFTWARE_TOKEN: TOKEN, SYNC_INTERVAL_MINUTES: '0' } });
  onItsOwn = await startStack();
});
after(async () => {
  await asked.stop();
  await onItsOwn.stop();
});

/** Somebody signs up on a stack and connects its mailbox: who they are, and the number of the mailbox. */
async function connected(stack: Stack, email: string): Promise<{ me: ApiClient; id: number }> {
  const me = createClient(() => stack.url);
  assert.equal((await signUp(me, email)).status, 201);
  assert.equal((await me('POST', '/mailboxes/imap', stack.imapAccount)).status, 201);
  return { me, id: (await me('GET', '/mailboxes')).body[0].id };
}

const mailboxOf = async (me: ApiClient): Promise<{ folder: string | null; lastSyncAt: string | null }> => (await me('GET', '/mailboxes')).body[0];
const kept = async (me: ApiClient): Promise<number> => (await me('GET', '/emails?box=all')).body.emails.length;
const software = (stack: Stack, token = TOKEN) => (path: string) => createClient(() => stack.url)('POST', path, {}, { 'content-type': 'application/json', authorization: `Bearer ${token}` });

let member: ApiClient;
let mailbox: number;

test('choosing its folder leaves a mailbox to be fetched, and fetches nothing: it has no last fetch', async () => {
  ({ me: member, id: mailbox } = await connected(asked, 'ada@tofetch.example'));
  assert.equal((await member('PUT', `/mailboxes/${mailbox}/folder`, { folder: 'INBOX' })).status, 200);
  assert.deepEqual(await mailboxOf(member).then(({ folder, lastSyncAt }) => [folder, lastSyncAt]), ['INBOX', null]);
  // Nothing is under way either: a while later, it is as it was left.
  await new Promise((later) => setTimeout(later, 300));
  assert.deepEqual([(await mailboxOf(member)).lastSyncAt, await kept(member)], [null, 0]);
});

test('the software fetches it, with its token: what arrived is kept, and it has a last fetch', async () => {
  const answer = await software(asked)(`/software/mailboxes/${mailbox}/fetch`);
  assert.equal(answer.status, 200);
  assert.ok(answer.body.fetched > 0);
  assert.deepEqual([answer.body.error, await kept(member)], [null, answer.body.fetched]);
  assert.notEqual((await mailboxOf(member)).lastSyncAt, null);
});

test('giving saras access to it again leaves it to be fetched anew', async () => {
  assert.equal((await member('PUT', `/mailboxes/${mailbox}/password`, { password: asked.imapAccount.password })).status, 200);
  assert.equal((await mailboxOf(member)).lastSyncAt, null);
  const again = await software(asked)(`/software/mailboxes/${mailbox}/fetch`);
  assert.deepEqual([again.status, again.body.fetched, again.body.error], [200, 0, null]);
  assert.notEqual((await mailboxOf(member)).lastSyncAt, null);
});

test('only the software has a mailbox fetched so, and only one that is kept', async () => {
  const path = `/software/mailboxes/${mailbox}/fetch`;
  assert.equal((await software(asked, 'another-token-of-the-same-length-0123456')(path)).status, 401);
  assert.equal((await member('POST', path)).status, 401);
  const unknown = await software(asked)('/software/mailboxes/424242/fetch');
  assert.deepEqual([unknown.status, unknown.body.code], [404, 'mailboxes.notFound']);
});

test('where the server fetches on its own, a mailbox left to be fetched is fetched at once, by nobody asking', async () => {
  const { me, id } = await connected(onItsOwn, 'bea@tofetch.example');
  assert.equal((await me('PUT', `/mailboxes/${id}/folder`, { folder: 'INBOX' })).status, 200);
  const until = Date.now() + 5_000;
  while ((await mailboxOf(me)).lastSyncAt === null && Date.now() < until) await new Promise((later) => setTimeout(later, 50));
  assert.notEqual((await mailboxOf(me)).lastSyncAt, null);
  assert.ok((await kept(me)) > 0);
});
