// An organisation says whether it starts (shared/organization.ts): furnished never, with no mailbox, whoever's. Only then is its
// administrator asked what bothers them: one invited where the mailboxes are personal sees none, and is not asked.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createClient, join, signUp } from '../support/client.ts';
import type { ApiClient } from '../support/client.ts';
import { startStack } from '../support/stack.ts';

const starting = async (as: ApiClient): Promise<boolean> => (await as('GET', '/me')).body.organization.starting;

test('an organisation starts until it is furnished, and again once reset; never with a mailbox, be it one an administrator does not see', async () => {
  const stack = await startStack();
  const [alice, bruno] = [createClient(() => stack.url), createClient(() => stack.url)];
  try {
    assert.equal((await signUp(alice, 'alice@acme.example', 'Acme')).status, 201);
    assert.equal(await starting(alice), true, 'just created');
    assert.equal((await alice('POST', '/organization/furnishing', { workflow: 'inbox', attributes: ['type'] })).status, 200);
    assert.equal(await starting(alice), false, 'furnished: not asked again, in another tab either');
    assert.equal((await alice('POST', '/organization/reset', {})).status, 200);
    assert.equal(await starting(alice), true, 'reset, with no mailbox: as one that starts');
    assert.equal((await alice('POST', '/mailboxes/imap', { ...stack.imapAccount, shared: false })).status, 201);
    await join(alice, bruno, 'bruno@acme.example', 'admin');
    assert.deepEqual((await bruno('GET', '/mailboxes')).body, [], 'the mailbox is personal: another administrator sees none');
    assert.equal(await starting(bruno), false, 'and is not asked what bothers them');
  } finally {
    await stack.stop();
  }
});
