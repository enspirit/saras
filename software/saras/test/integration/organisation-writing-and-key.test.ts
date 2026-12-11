// How an organisation works and with which key: both are set by its administrators and
// apply to all its members, and to them only.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, join, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { connectInbox, connectMailbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
const client = () => createClient(() => stack.url);
const alice = client(); // administrator of Acme
const bruno = client(); // member of Acme
const chloe = client(); // member of Acme
const zoe = client(); // administrator of another organisation

// Acme has a shared mailbox, fetched; the other organisation has connected one of its own on the same servers, not fetched yet.
before(async () => {
  stack = await startStack();
  assert.equal((await signUp(alice, 'alice@acme.example', 'Acme')).status, 201);
  assert.equal((await signUp(zoe, 'zoe@other.example', '')).status, 201);
  await join(alice, bruno, 'bruno@acme.example');
  await join(alice, chloe, 'chloe@acme.example');
  await connectInbox(alice, stack.imapAccount, true);
  await connectMailbox(zoe, { ...stack.imapAccount, email: 'zoe@other.example' });
});
after(() => stack.stop());

const profile = async (as: ApiClient) => (await as('GET', '/me')).body;

/** Has a proposal written for the first email to sort, and returns the key the LLM was called with. */
async function keyUsedBy(as: ApiClient): Promise<string | undefined> {
  const [prompt] = (await as('GET', '/prompts')).body;
  const [next] = (await as('GET', '/emails?box=sort')).body.emails;
  await as('POST', `/emails/${next.id}/assist`, { action: 'prompt', promptId: prompt.id });
  return stack.llmRequests.at(-1)!.authorization;
}

test('how it works and the LLM key belong to the organisation; having its mail sorted for it is not among its choices', async () => {
  assert.equal((await bruno('PUT', '/organization', { writing: 'fetch' })).status, 403);
  assert.equal((await alice('PUT', '/organization', { name: 'Acme SA', sorting: 'ai', skipAutomated: true, writing: 'fetch', openrouterKey: 'sk-or-acme' })).status, 200);
  const a = await profile(alice);
  assert.deepEqual([a.organization.name, a.organization.writing, a.organization.hasKey], ['Acme SA', 'fetch', true]);
  assert.deepEqual([a.organization.sorting, a.organization.skipAutomated], [undefined, undefined], 'a way of sorting sent, by the AI or by a rule, is not taken');
  const other = (await profile(zoe)).organization;
  assert.deepEqual([other.writing, other.hasKey], ['none', false], 'another organisation keeps its own');
});

test('the workflow its threads are shown in belongs to the organisation: an administrator chooses it among those offered, and no thread moves', async () => {
  const boxes = async () => (await bruno('GET', '/emails?box=sort')).body.emails.length;
  const before = await boxes();
  assert.equal((await profile(bruno)).organization.workflow, 'camps', 'an organisation starts with the two camps');
  assert.equal((await bruno('PUT', '/organization', { workflow: 'desk' })).status, 403);
  assert.equal((await alice('PUT', '/organization', { workflow: 'pipeline' })).status, 400);
  assert.equal((await alice('PUT', '/organization', { workflow: 'desk' })).status, 200);
  assert.equal((await profile(bruno)).organization.workflow, 'desk', 'every member is told');
  assert.equal((await profile(zoe)).organization.workflow, 'camps', 'another organisation keeps its own');
  assert.equal(await boxes(), before, 'what stood to sort still does');
});

test('the key of the organisation is sealed at rest', async () => {
  const stored = await stack.db.one<{ k: string }>(`SELECT openrouter_key_enc AS k FROM organizations WHERE name = 'Acme SA'`);
  assert.ok(stored!.k.length > 20 && !stored!.k.includes('sk-or-acme'), 'encrypted at rest');
});

test('every member writes with the key of the organisation: none has one of their own', async () => {
  assert.equal(await keyUsedBy(bruno), 'Bearer sk-or-acme');
  await chloe('PUT', '/settings', { openrouterKey: 'sk-or-chloe', model: 'chloe/model' });
  assert.equal(await keyUsedBy(chloe), 'Bearer sk-or-acme', 'a key or a model sent as one\'s own is not taken');
});

test('an organisation without a key falls back to the server\'s', async () => {
  const [zoeAccount] = (await zoe('GET', '/mailboxes')).body;
  await zoe('PUT', `/mailboxes/${zoeAccount.id}/folder`, { folder: 'INBOX' });
  await zoe('POST', `/mailboxes/${zoeAccount.id}/fetch`);
  assert.equal(await keyUsedBy(zoe), 'Bearer sk-or-test', 'an organisation without a key falls back to the server\'s');
});
