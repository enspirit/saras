// A draft, as the reply area keeps it while a member writes: it may still go to nobody, its thread
// says who wrote what waits (the AI, for as long as its proposal stands as it wrote it; us, from
// the first change), and a member drops it, with the proposal it started from (decision 0053).
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, installTemplates, signUp } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';

let stack: Stack;
const me = createClient(() => stack.url);
let promptId: number;
/** Two emails put in our camp: one the AI writes for, one a member writes for. */
let quote: { id: number };
let meeting: { id: number };

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  await installTemplates(me);
  await connectInbox(me, stack.imapAccount);
  promptId = (await me('GET', '/prompts')).body[0].id;
  const toSort: { id: number; subject: string }[] = (await me('GET', '/emails?box=sort')).body.emails;
  const found = (subject: RegExp): { id: number } => toSort.find((email) => subject.test(email.subject))!;
  [quote, meeting] = [found(/devis/), found(/rendez-vous/)];
  assert.equal((await me('POST', '/emails/selection/status', { selection: { ids: [quote.id, meeting.id] }, status: 'todo' })).status, 200);
});
after(() => stack.stop());

/** What the line of a thread says of what waits for the newest email it received: how it is replied, and whether that is as the AI wrote it. */
async function waiting(emailId: number): Promise<[string | null, boolean]> {
  const line = (await me('GET', '/threads?box=todo')).body.threads.find((t: { emailId: number }) => t.emailId === emailId);
  return [line.replyMode, line.proposed];
}
const keep = (emailId: number, reply: object) => me('POST', `/emails/${emailId}/save-as-draft`, reply);
const read = async (emailId: number) => (await me('GET', `/emails/${emailId}`)).body;

let proposal: { id: number; html: string };

test('a proposal nobody changed says that the AI wrote it, kept as a draft or not', async () => {
  proposal = (await me('POST', `/emails/${quote.id}/assist`, { action: 'prompt', promptId })).body;
  assert.deepEqual(await waiting(quote.id), [null, true]);
  assert.deepEqual((await keep(quote.id, { proposalId: proposal.id, html: proposal.html, to: ['claire@client.example'], cc: ['paul@client.example'] })).body, { ok: true, wasEdited: false });
  assert.deepEqual(await waiting(quote.id), ['draft', true], 'saving does not make it ours');
});

test('from the first change a member makes, the draft is ours', async () => {
  assert.equal((await keep(quote.id, { proposalId: proposal.id, html: `${proposal.html}<p>PS.</p>`, to: ['claire@client.example'] })).body.wasEdited, true);
  assert.deepEqual(await waiting(quote.id), ['draft', false]);
});

test('a text of a member whose typos the AI checked is the member’s', async () => {
  const checked = (await me('POST', `/emails/${meeting.id}/assist`, { action: 'typos', html: '<p>Jeudi me convient.</p>' })).body;
  assert.deepEqual(await waiting(meeting.id), [null, false]);
  assert.equal((await keep(meeting.id, { proposalId: checked.id, html: checked.html, to: ['sophie@client.example'] })).status, 200);
  assert.deepEqual(await waiting(meeting.id), ['draft', false]);
});

test('a draft is kept as it stands while it is written: to nobody yet, or to what is not yet an address; an empty one is none', async () => {
  assert.equal((await keep(meeting.id, { html: '<p>Jeudi me convient.</p>' })).status, 200);
  assert.equal((await keep(meeting.id, { html: '<p>Jeudi me convient.</p>', to: ['sophie'], cc: [] })).status, 200);
  assert.deepEqual((await read(meeting.id)).reply.to, ['sophie']);
  assert.deepEqual((await read(meeting.id)).reply.bcc, [], 'with no blind copy unless one is given');
  assert.equal((await keep(meeting.id, { html: '<p>Jeudi me convient.</p>', to: ['sophie@client.example'], bcc: ['lea@corp.example', 'not yet'] })).status, 200);
  assert.deepEqual((await read(meeting.id)).reply.bcc, ['lea@corp.example', 'not yet'], 'a draft keeps its blind copies as they stand');
  assert.equal((await me('POST', `/emails/${meeting.id}/send`, { html: '<p>Jeudi me convient.</p>', to: ['sophie@client.example'], bcc: ['not yet'] })).body.code, 'reply.invalidAddress');
  assert.equal((await keep(meeting.id, { html: '<p> </p>', to: ['sophie@client.example'] })).body.code, 'reply.empty');
  assert.equal((await me('POST', `/emails/${meeting.id}/send`, { html: '<p>Jeudi me convient.</p>', to: ['sophie'] })).body.code, 'reply.invalidAddress', 'what is sent is still held to an address');
});

const proposalsOf = (emailId: number): Promise<{ aside: boolean }[]> => stack.db.query('SELECT set_aside_at IS NOT NULL AS aside FROM proposals WHERE email_id = $1 ORDER BY id', [emailId]);

test('discarding drops the draft and sets its proposal aside: the reply area opens empty, and the thread says who wrote last', async () => {
  assert.deepEqual((await me('POST', `/emails/${quote.id}/discard-draft`)).body, { ok: true });
  const { reply, proposal: resumed, status } = await read(quote.id);
  assert.deepEqual([reply, resumed, status], [null, null, 'todo']);
  assert.deepEqual(await waiting(quote.id), [null, false]);
  assert.deepEqual(await proposalsOf(quote.id), [{ aside: true }], 'the proposal is kept, and put forward no more');
  assert.equal((await me('POST', `/emails/${quote.id}/discard-draft`)).status, 200, 'with nothing waiting, nothing changes');
});

test('a draft that names a proposal set aside puts it forward again: what was discarded is taken back', async () => {
  assert.equal((await keep(quote.id, { proposalId: proposal.id, html: proposal.html, to: ['claire@client.example'] })).status, 200);
  assert.equal((await read(quote.id)).proposal.id, proposal.id);
  assert.deepEqual(await waiting(quote.id), ['draft', true]);
  assert.deepEqual(await proposalsOf(quote.id), [{ aside: false }]);
});

test('a proposal written after one was set aside is put forward, and the one set aside stays so', async () => {
  await me('POST', `/emails/${quote.id}/discard-draft`);
  const next = (await me('POST', `/emails/${quote.id}/assist`, { action: 'prompt', promptId })).body;
  assert.equal((await read(quote.id)).proposal.id, next.id);
  assert.deepEqual(await proposalsOf(quote.id), [{ aside: true }, { aside: false }]);
  assert.deepEqual(await waiting(quote.id), [null, true]);
});

test('once the reply is sent, what the AI proposed for the email is set aside: the reply area opens empty for what is written next', async () => {
  const sent = await me('POST', `/emails/${quote.id}/send`, { html: '<p>Voici notre devis.</p>', to: ['claire@client.example'] });
  assert.equal(sent.status, 200);
  assert.deepEqual(await proposalsOf(quote.id), [{ aside: true }, { aside: true }]);
  const email = await read(quote.id);
  assert.deepEqual([email.reply.mode, email.proposal], ['sent', null]);
});

test('discarding leaves a reply sent as it was', async () => {
  assert.equal((await me('POST', `/emails/${meeting.id}/send`, { html: '<p>Jeudi me convient.</p>', to: ['sophie@client.example'] })).status, 200);
  assert.equal((await me('POST', `/emails/${meeting.id}/discard-draft`)).status, 200);
  assert.equal((await read(meeting.id)).reply.mode, 'sent');
  assert.equal((await me('POST', '/emails/999999/discard-draft')).body.code, 'emails.notFound');
});
