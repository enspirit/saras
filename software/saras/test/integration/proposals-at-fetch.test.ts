// What an organisation may have prepared at fetch for the emails a member put in our camp: nothing
// (proposals on demand), or a proposal to review. In no case is anything sent, filed in the
// mailbox, or moved; and what is to sort is never written for.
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
const alice = client();

interface Listed {
  id: number;
  subject: string;
  replyMode: string | null;
}
/** The threads of every box: each by its title, and whether the AI wrote a proposal for the newest email it received. */
const proposed = async (as: ApiClient): Promise<Record<string, boolean>> =>
  Object.fromEntries(((await as('GET', '/threads?box=all')).body.threads as { subject: string; proposed: boolean }[]).map((t) => [t.subject, t.proposed]));
const box = async (as: ApiClient, name: string): Promise<Listed[]> => (await as('GET', `/emails?box=${name}`)).body.emails;
/** Every request the language model got: it is asked to write, and nothing else. */
const proposals = () => stack.llmRequests;

/** Signs up, connects the test mailbox and watches its inbox; returns the mailbox's id. */
async function start(as: ApiClient, email: string): Promise<number> {
  assert.equal((await as('POST', '/auth/signup', { email, password: 'un-bon-mot-de-passe', organization: email })).status, 201);
  const account = await as('POST', '/mailboxes/imap', stack.imapAccount);
  assert.equal(account.status, 201);
  assert.equal((await as('PUT', `/mailboxes/${account.body.id}/folder`, { folder: 'INBOX' })).status, 200);
  await as('POST', `/mailboxes/${account.body.id}/fetch`);
  return account.body.id;
}

let mailbox: number;
const REQUESTS = ['Demande de devis pour 20 licences', 'Merci pour hier', 'Report de notre rendez-vous'];
/** A member puts in our camp all that is to sort but the newsletter, and the mailbox is fetched. */
const requestsToReply = async (as: ApiClient, id: number): Promise<void> => putToReply(as, id, (await box(as, 'sort')).filter((e) => REQUESTS.includes(e.subject)).map((e) => e.id));

test('by default nothing is written at fetch: proposals are on demand', async () => {
  mailbox = await start(alice, 'alice@acme.example');
  assert.equal((await alice('GET', '/me')).body.organization.writing, 'none');
  await requestsToReply(alice, mailbox);
  const todo = await box(alice, 'todo');
  assert.equal(todo.length, 3);
  assert.equal(proposals().length, 0);
  assert.equal((await alice('GET', `/emails/${todo[0]!.id}`)).body.proposal, null);
  assert.ok(Object.values(await proposed(alice)).every((said) => !said), 'no thread says the AI wrote for it');
});

test('"fetch" prepares a proposal for each email in our camp, to review in the application', async () => {
  // Chosen after the first fetch: what that one brought in is prepared at the next.
  assert.equal((await alice('PUT', '/organization', { writing: 'fetch' })).status, 200);
  await alice('POST', `/mailboxes/${mailbox}/fetch`);
  const todo = await box(alice, 'todo');
  assert.deepEqual(todo.map((e) => e.subject).sort(), REQUESTS);
  assert.deepEqual((await box(alice, 'sort')).map((e) => e.subject), ['Les 10 actus de la semaine'], 'the newsletter, which nobody put in our camp, gets none');
  assert.equal(proposals().length, 3);
  for (const email of todo) {
    const { proposal, status } = (await alice('GET', `/emails/${email.id}`)).body;
    assert.equal(proposal.action, 'prompt');
    assert.match(proposal.html, /Voici notre proposition/);
    assert.equal(status, 'todo', 'it still waits for its reader');
  }
  // A later fetch does not write them again.
  await alice('POST', `/mailboxes/${mailbox}/fetch`);
  assert.equal(proposals().length, 3);
  assert.deepEqual([stack.draftsFolder().length, stack.outbox.length], [0, 0], 'nothing is filed in the mailbox, nothing is sent');
  assert.ok(todo.every((e) => e.replyMode === null), 'a proposal is not a reply, nor a draft');
});

test('a thread says that the AI wrote a proposal for it, and only the threads it wrote for', async () => {
  const said = await proposed(alice);
  assert.deepEqual(Object.keys(said).filter((subject) => said[subject]).sort(), REQUESTS);
  assert.equal(said['Les 10 actus de la semaine'], false, 'the newsletter, which is to sort, has none');
});

test('what stays to sort never reaches the LLM, and what does is sent under the zero-retention clause', () => {
  assert.equal(proposals().length, 3);
  for (const request of proposals()) {
    assert.deepEqual(request.body.provider, { zdr: true, data_collection: 'deny' });
    assert.ok(!JSON.stringify(request.body).includes('CONTENU-NEWSLETTER'));
  }
});
