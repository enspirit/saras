// A demo in one language (scripts/demo/demos.ts) keeps nothing of what the mailbox holds before it:
// its inbox is emptied, then given the conversations of the demo, and saras fetches these and nothing
// else, ours under the name of its organisation. It is what `S=demo-fr emb run demo` does, on the mailbox of the stack.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { DEMOS } from '../../scripts/demo/demos.ts';
import { deliver, empty } from '../../scripts/demo/post.ts';
import { createClient, signUp } from '../support/client.ts';
import { connectMailbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const { conversations, organisation } = DEMOS['demo-fr']!;
let stack: Stack;
const me = createClient(() => stack.url);
/** The threads the organisation holds, each by its subject, with the emails of it. */
const threads = new Map<string, { sent: boolean; fromName: string }[]>();

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  const { imapHost, imapPort, username, password } = stack.imapAccount;
  const [mailbox, door] = [await connectMailbox(me, stack.imapAccount), { host: imapHost, port: imapPort, user: username, password }];
  await empty(door);
  await deliver(conversations, door, { as: organisation.name });
  assert.equal((await me('PUT', `/mailboxes/${mailbox}/folder`, { folder: 'INBOX', days: 14, unreadOnly: false })).status, 200);
  for (let toCome = 1; toCome > 0; ) ({ toCome } = (await me('POST', `/mailboxes/${mailbox}/fetch`)).body);
  for (const thread of (await me('GET', '/threads?box=all')).body.threads) {
    const emails = (await me('GET', `/threads/${thread.id}`)).body;
    threads.set(emails[0].subject, emails);
  }
});
after(() => stack.stop());

test('the organisation holds the conversations of the demo and no other thread', () => {
  assert.deepEqual([...threads.keys()].sort(), conversations.map((c) => c.subject).sort());
});

test('what the mailbox wrote is under the name of the organisation of the demo', () => {
  const ours = [...threads.values()].flat().filter((email) => email.sent);
  assert.ok(ours.length > 0);
  assert.deepEqual([...new Set(ours.map((email) => email.fromName))], [organisation.name]);
});
