// What an organisation may have prepared at fetch for the emails a member put to reply: nothing
// (proposals on demand), a proposal to review, or a proposal filed in the mailbox's drafts.
// In no case is anything sent, or moved; and what is to sort is never written for.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { putToReply } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
before(async () => (stack = await startStack()));
after(() => stack.stop());

const client = () => createClient(() => stack.url);
const alice = client(); // her organisation reviews proposals in the application
const zoe = client(); // hers has them filed in the mailbox

interface Listed {
  id: number;
  subject: string;
  replyMode: string | null;
}
const box = async (as: ApiClient, name: string): Promise<Listed[]> => (await as('GET', `/emails?box=${name}`)).body.emails;
/** Every request the language model got: it is asked to write, and nothing else. */
const proposals = () => stack.llmRequests;

/** Signs up, connects the test mailbox, at an address nobody has yet, and watches its inbox; returns the mailbox's id. */
async function start(as: ApiClient, email: string, organization: unknown = {}, address = stack.imapAccount.email): Promise<number> {
  assert.equal((await as('POST', '/auth/signup', { email, password: 'un-bon-mot-de-passe', organization: email })).status, 201);
  assert.equal((await as('PUT', '/organization', organization)).status, 200);
  const account = await as('POST', '/mailboxes/imap', { ...stack.imapAccount, email: address });
  assert.equal(account.status, 201);
  assert.equal((await as('PUT', `/mailboxes/${account.body.id}/folder`, { folder: 'INBOX' })).status, 200);
  await as('POST', `/mailboxes/${account.body.id}/fetch`);
  return account.body.id;
}

let mailbox: number;
const REQUESTS = ['Demande de devis pour 20 licences', 'Merci pour hier', 'Report de notre rendez-vous'];
/** A member puts to reply all that is to sort but the newsletter, and the mailbox is fetched. */
const requestsToReply = async (as: ApiClient, id: number): Promise<void> => putToReply(as, id, (await box(as, 'sort')).filter((e) => REQUESTS.includes(e.subject)).map((e) => e.id));

test('by default nothing is written at fetch: proposals are on demand', async () => {
  mailbox = await start(alice, 'alice@acme.example');
  assert.equal((await alice('GET', '/me')).body.organization.writing, 'none');
  await requestsToReply(alice, mailbox);
  const todo = await box(alice, 'todo');
  assert.equal(todo.length, 3);
  assert.equal(proposals().length, 0);
  assert.equal((await alice('GET', `/emails/${todo[0]!.id}`)).body.proposal, null);
});

test('"draft" prepares a proposal for each email to reply to, to review in the application', async () => {
  // Chosen after the first fetch: what that one brought in is prepared at the next.
  assert.equal((await alice('PUT', '/organization', { writing: 'draft' })).status, 200);
  await alice('POST', `/mailboxes/${mailbox}/fetch`);
  const todo = await box(alice, 'todo');
  assert.deepEqual(todo.map((e) => e.subject).sort(), REQUESTS);
  assert.deepEqual((await box(alice, 'sort')).map((e) => e.subject), ['Les 10 actus de la semaine'], 'the newsletter, which nobody put to reply, gets none');
  assert.equal(proposals().length, 3);
  for (const email of todo) {
    const { proposal: draft, status } = (await alice('GET', `/emails/${email.id}`)).body;
    assert.equal(draft.action, 'prompt');
    assert.match(draft.html, /Voici notre proposition/);
    assert.equal(status, 'todo', 'it still waits for its reader');
  }
  // A later fetch does not write them again.
  await alice('POST', `/mailboxes/${mailbox}/fetch`);
  assert.equal(proposals().length, 3);
  assert.equal(stack.draftsFolder().length, 0);
  assert.equal(stack.outbox.length, 0);
});

test('what stays to sort never reaches the LLM, and what does is sent under the zero-retention clause', () => {
  assert.equal(proposals().length, 3);
  for (const request of proposals()) {
    assert.deepEqual(request.body.provider, { zdr: true, data_collection: 'deny' });
    assert.ok(!JSON.stringify(request.body).includes('CONTENU-NEWSLETTER'));
  }
});

test('"mailbox" also files each proposal in the drafts of the mailbox; nothing is sent, and the thread stays to reply', async () => {
  const hers = await start(zoe, 'zoe@other.example', { writing: 'mailbox' }, 'drafts@other.example');
  assert.deepEqual([(await box(zoe, 'sort')).length, proposals().length, stack.draftsFolder().length], [4, 3, 0], 'nothing is written for what is to sort');
  await requestsToReply(zoe, hers);
  assert.deepEqual(await box(zoe, 'sent'), [], 'a proposal filed is not a reply sent: only a member says a thread is replied');
  const toReply = await box(zoe, 'todo');
  assert.equal(toReply.length, 3, 'every email put to reply gets its proposal');
  assert.ok(toReply.every((e) => e.replyMode === 'draft'));
  assert.equal(stack.draftsFolder().length, 3);
  assert.equal(stack.outbox.length, 0);
  const { reply } = (await zoe('GET', `/emails/${toReply[0]!.id}`)).body;
  assert.deepEqual([reply.mode, reply.wasEdited, reply.by], ['draft', false, 'zoe@other.example']);
});
