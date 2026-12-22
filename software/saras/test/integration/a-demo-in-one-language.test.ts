// A demo in one language (scripts/demo/demos.ts) keeps nothing of what the mailbox holds before it:
// its inbox is emptied, then given the conversations of the demo, and saras fetches these and nothing
// else, ours under the name of its organisation. It is what `S=demo-fr emb run demo` does, on the mailbox of the stack.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Call } from '../../scripts/demo/api.ts';
import { DEMOS } from '../../scripts/demo/demos.ts';
import { deliver, empty } from '../../scripts/demo/post.ts';
import { writeSome } from '../../scripts/demo/writing.ts';
import { createClient, signUp } from '../support/client.ts';
import { connectMailbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

const { conversations, organisation, begun, written } = DEMOS['demo-fr']!;
let stack: Stack;
let mailbox: number;
const me = createClient(() => stack.url);
/** The threads the organisation holds, each by its subject, with the emails of it. */
const threads = new Map<string, { sent: boolean; fromName: string }[]>();

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  const { imapHost, imapPort, username, password } = stack.imapAccount;
  mailbox = await connectMailbox(me, stack.imapAccount);
  const door = { host: imapHost, port: imapPort, user: username, password };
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

test('mail received from our own address is a thread with who wrote it, as any mail received is', async () => {
  const { threads: lines } = (await me('GET', '/threads?box=all')).body;
  const scanned = lines.find((line: { subject: string }) => line.subject.startsWith('Document numérisé'));
  assert.deepEqual([scanned.firstIsOurs, scanned.fromName], [false, 'Scanner du bureau']);
});

/** The API as the scripts of the demo call it: what it answers, or the refusal thrown. */
const call = (async (method: string, path: string, body?: unknown) => {
  const answer = await me(method, path, body);
  assert.ok(answer.status < 300, `${method} ${path}: ${answer.status} ${JSON.stringify(answer.body)}`);
  return answer.body;
}) as Call;

test('its newsletter and what machines sent say so, so that the rules of a furnishing put them aside', async () => {
  await call('POST', '/organization/furnishing', { workflow: 'inbox', attributes: ['type'], rules: ['aside'] });
  await call('POST', '/rules/sorting/apply');
  const aside = (await me('GET', '/threads?box=all')).body.threads.filter((thread: { status: string }) => thread.status === 'closed').map((thread: { subject: string }) => thread.subject);
  assert.deepEqual(aside.sort(), ['Les actus de la semaine', 'Reçu de votre paiement de décembre', 'Votre billet Bruxelles – Paris, 14 janvier']);
});

test('what was written from saras is there: a thread we began, which says whom it went to, a new email that waits, and a file on each and on the reply begun', async () => {
  const { emails } = (await me('GET', '/emails?box=all')).body;
  const replyTo = emails.find((email: { subject: string }) => email.subject === begun.subject).id;
  const [attribute] = (await me('GET', '/attributes')).body;
  await writeSome(call, written, { replyTo, mailboxId: mailbox, topicKey: attribute.key });
  assert.deepEqual((await me('GET', `/emails/${replyTo}`)).body.filesToSend.map((file: { name: string }) => file.name), [written.onReply]);
  const line = (await me('GET', '/threads?box=all')).body.threads.find((thread: { subject: string }) => thread.subject === written.sent.subject);
  assert.deepEqual([line.firstIsOurs, line.firstTo.map((to: { address: string }) => to.address), line.status], [true, [written.sent.to.address], 'waiting']);
  const [sent] = (await me('GET', `/threads/${line.id}`)).body;
  assert.deepEqual((await me('GET', `/emails/${sent.id}`)).body.attachments.map((file: { name: string }) => file.name), [written.sent.file]);
  const waiting = (await me('GET', '/new-emails')).body.newEmails;
  assert.deepEqual(waiting.map((one: { subject: string; mode: string; files: { name: string }[] }) => [one.subject, one.mode, one.files.map((file) => file.name)]), [[written.waiting.subject, 'draft', [written.waiting.file]]]);
});
