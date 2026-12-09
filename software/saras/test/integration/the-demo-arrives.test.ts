// The conversations of the demo, delivered to a mailbox as mail servers would have, are fetched
// as the threads they say: every email of each, in order, ours marked as sent. It is what
// `emb run demo` and `npm run design` do, on the mailbox of the stack.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { US } from '../../scripts/demo/conversation.ts';
import { CONVERSATIONS } from '../../scripts/demo/conversations.ts';
import { deliver } from '../../scripts/demo/post.ts';
import { createClient, signUp } from '../support/client.ts';
import { connectMailbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
const me = createClient(() => stack.url);
/** The threads the organisation holds, each as who wrote its emails in order: U for us, T for them. */
const shapes = new Map<string, string>();

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  const { imapHost, imapPort, username, password } = stack.imapAccount;
  const mailbox = await connectMailbox(me, stack.imapAccount);
  await deliver(CONVERSATIONS, { host: imapHost, port: imapPort, user: username, password });
  assert.equal((await me('PUT', `/mailboxes/${mailbox}/folder`, { folder: 'INBOX', days: 14, unreadOnly: false })).status, 200);
  // A fetch takes a limited number of emails: until none is left to come.
  for (let toCome = 1; toCome > 0; ) ({ toCome } = (await me('POST', `/mailboxes/${mailbox}/fetch`)).body);
  for (const thread of (await me('GET', '/threads?box=all')).body.threads) {
    const emails: { sent: boolean; subject: string }[] = (await me('GET', `/threads/${thread.id}`)).body;
    shapes.set(emails[0]!.subject, emails.map((email) => (email.sent ? 'U' : 'T')).join(''));
  }
});
after(() => stack.stop());

test('each conversation is one thread, with every email of it in the order it was written, ours as sent', () => {
  for (const { subject, emails } of CONVERSATIONS) {
    assert.equal(shapes.get(subject), emails.map((turn) => (turn.from === US ? 'U' : 'T')).join(''), subject);
  }
});
