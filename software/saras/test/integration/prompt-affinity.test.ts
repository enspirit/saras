// The prompt that suits an email follows from its attributes: members give the email its
// attributes, each prompt says which values it suits, and no AI is asked to choose.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, signUp } from '../support/client.ts';
import { connectInbox, putToReply } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
const alice = createClient(() => stack.url);
let topic: string;
let first: number;
let quotes: number;
let mailbox: number;
const NEWSLETTER = 'Les 10 actus de la semaine';
const emails = async (box: string): Promise<{ id: number; subject: string }[]> => (await alice('GET', `/emails?box=${box}`)).body.emails;
const suggestedFor = async (): Promise<Record<string, number | null>> => {
  const suggested: Record<string, number | null> = {};
  for (const email of await emails('all')) suggested[email.subject] = (await alice('GET', `/emails/${email.id}`)).body.suggestedPromptId;
  return suggested;
};

before(async () => {
  stack = await startStack();
  await signUp(alice, 'alice@acme.example', 'Acme');
  topic = (await alice('POST', '/attributes', { name: 'Topic', values: ['Sales', 'Planning'] })).body.key;
  first = (await alice('GET', '/prompts')).body[0].id;
  quotes = (await alice('POST', '/prompts', { name: 'Quotes', systemPrompt: 'You answer requests for quotes.', affinity: { [topic]: ['1'] } })).body.id;
});
after(() => stack.stop());

test('once a member gave it its attributes, an email is offered the prompt that suits them; the others none', async () => {
  mailbox = await connectInbox(alice, stack.imapAccount);
  const none = { 'Demande de devis pour 20 licences': null, [NEWSLETTER]: null, 'Merci pour hier': null, 'Report de notre rendez-vous': null };
  assert.deepEqual(await suggestedFor(), none, 'an email nobody said anything of is offered none');
  for (const [subject, value] of [[/devis/, '1'], [/rendez-vous/, '2']] as const) {
    const email = (await emails('sort')).find((e) => subject.test(e.subject))!;
    assert.equal((await alice('PUT', `/emails/${email.id}/attributes/${topic}`, { value })).status, 200);
  }
  assert.deepEqual(await suggestedFor(), { ...none, 'Demande de devis pour 20 licences': quotes });
  assert.equal(stack.llmRequests.length, 0, 'no AI was asked anything');
});

test('changing what a prompt suits changes what is offered, at once; and so does where a member puts the email', async () => {
  assert.equal((await alice('PUT', `/prompts/${quotes}`, { name: 'Quotes', systemPrompt: 'You answer requests for quotes.', affinity: { [topic]: ['2'], status: ['todo'] } })).status, 200);
  assert.ok(Object.values(await suggestedFor()).every((prompt) => prompt === null), 'the appointment is its topic, but stands to sort');
  await putToReply(alice, mailbox, (await emails('sort')).filter((e) => e.subject !== NEWSLETTER).map((e) => e.id));
  assert.deepEqual(await suggestedFor(), { 'Demande de devis pour 20 licences': null, [NEWSLETTER]: null, 'Merci pour hier': null, 'Report de notre rendez-vous': quotes });
});

test('proposals written at fetch use the prompt that suits each email, else the first of the list', async () => {
  assert.equal((await alice('PUT', '/organization', { writing: 'fetch' })).status, 200);
  await alice('POST', `/mailboxes/${mailbox}/fetch`);
  const toReply = await emails('todo');
  const used: Record<string, number> = {};
  for (const email of toReply) used[email.subject] = (await alice('GET', `/emails/${email.id}`)).body.proposal.promptId;
  assert.deepEqual(used, { 'Demande de devis pour 20 licences': first, 'Merci pour hier': first, 'Report de notre rendez-vous': quotes });
  assert.equal(stack.llmRequests.length, toReply.length, 'the AI wrote each proposal, and was asked nothing else: it neither sorts nor chooses');
  const [newsletter] = await emails('sort');
  assert.deepEqual([newsletter!.subject, (await alice('GET', `/emails/${newsletter!.id}`)).body.proposal], [NEWSLETTER, null], 'what stays to sort is not written for');
});
