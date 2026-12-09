// Replying, from the proposal to the mailbox: a prompt writes a proposal, the member edits
// it and says why, and the reply is handed over, sent or filed as a draft. The thread stands
// where it stood: handing a reply over moves nothing.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient, installTemplates, signUp } from '../support/client.ts';
import type { ApiResponse } from '../support/client.ts';
import { connectInbox } from '../support/connected-mailbox.ts';
import { lastOf } from '../support/llm-requests.ts';
import { startStack } from '../support/stack.ts';
import type { Stack } from '../support/stack.ts';
import type { ChatMessage } from '../../src/domain/model/llm.ts';

interface PromptView {
  id: number;
  name: string;
  systemPrompt: string;
}
/** An email in full, as far as filing its reply looks. */
interface EmailDetail {
  id: number;
  messageId: string;
  proposal: { id: number; html: string };
  recipients: { to: string[] };
}

let stack: Stack;
const me = createClient(() => stack.url);
let prompts: PromptView[];
/** Two of the emails fetched, put to reply: the request for a quote, then the rescheduling. */
let todo: { id: number }[];

before(async () => {
  stack = await startStack();
  assert.equal((await signUp(me, 'bob@corp.example')).status, 201);
  await installTemplates(me);
  await connectInbox(me, stack.imapAccount);
  prompts = (await me('GET', '/prompts')).body;
  const toSort: { id: number; subject: string }[] = (await me('GET', '/emails?box=sort')).body.emails;
  assert.equal(toSort.length, 4);
  todo = [/devis/, /rendez-vous/].map((subject) => toSort.find((email) => subject.test(email.subject))!);
  // No reply is written from To sort: a member says first that these are to reply.
  assert.equal((await me('POST', '/emails/selection/status', { selection: { ids: todo.map((email) => email.id) }, status: 'todo' })).status, 200);
});
after(() => stack.stop());

function promptNamed(name: string): PromptView {
  const prompt = prompts.find((p) => p.name === name);
  assert.ok(prompt, `no prompt named ${name}`);
  return prompt;
}

const lastDraftSystemPrompt = (): string => lastOf(stack.llmRequests).body.messages[0]?.content ?? '';
/** A mail as it left, its long lines unfolded: the quoted-printable encoding folds them. */
const unfolded = (raw: string): string => raw.replace(/=\r\n/g, '');

let draft: ApiResponse;

test('a proposal is written with the chosen prompt, from the email and from what the user wrote', async () => {
  const support = promptNamed('Customer support');
  draft = await me('POST', `/emails/${todo[0]!.id}/assist`, { action: 'prompt', promptId: support.id, html: '<p>proposer 1200 euros</p>' });
  assert.equal(draft.status, 201);
  assert.match(draft.body.html, /Voici notre proposition/);
  const [system, user] = lastOf(stack.llmRequests).body.messages as [ChatMessage, ChatMessage];
  assert.ok(system.content.startsWith(support.systemPrompt));
  assert.match(user.content, /proposer 1200 euros/);
  assert.match(user.content, /equiper 20 personnes/);
});

test('the proposal, edited, is sent with the reason of the change', async () => {
  const finalText = draft.body.html.replace('[À COMPLÉTER : montant]', '1200 euros HT');
  const sent = await me('POST', `/emails/${todo[0]!.id}/send`, {
    proposalId: draft.body.id,
    html: finalText,
    to: ['claire@client.example'],
    cc: ['paul@client.example'],
    changeReason: 'Toujours donner le prix hors taxes',
  });
  assert.deepEqual(sent.body, { ok: true, wasEdited: true });
  assert.equal(stack.outbox.length, 1);
});

test('the reply leaves from the mailbox, to the recipients chosen, as an answer to the email it quotes', () => {
  const mail = stack.outbox[0]!;
  assert.equal(mail.from, 'me@corp.example');
  assert.deepEqual(mail.to, ['claire@client.example', 'paul@client.example']);
  assert.match(mail.raw, /^From: "?Moi Test"? <me@corp\.example>/m);
  assert.match(mail.raw, /^Subject: Re: Demande de devis pour 20 licences/m);
  assert.match(mail.raw, /^In-Reply-To: <devis-1@client\.example>/m);
  assert.match(mail.raw, /^References: <devis-1@client\.example>/m);
  // Long lines are folded by the quoted-printable encoding: undo it before reading the body.
  const body = unfolded(mail.raw);
  assert.match(body, /1200 euros HT/);
  assert.match(body, /On .* \(UTC\), Claire Martin <claire@client\.example> wrote:/, 'the quote line follows the user\'s language');
  assert.match(body, /> Nous souhaitons equiper 20 personnes/);
});

test('a sent reply is filed in the Sent folder and kept with the email, edit and reason included; the thread stands where it stood', async () => {
  assert.equal(stack.sentFolder().length, 1, 'a copy is filed in the Sent folder');

  const after = (await me('GET', `/emails/${todo[0]!.id}`)).body;
  assert.equal(after.status, 'todo', 'replying moved nothing: only a member says a thread is replied');
  assert.equal(after.reply.wasEdited, true);
  assert.equal(after.reply.changeReason, 'Toujours donner le prix hors taxes');
});


test('the reason of a correction is given to the next draft made with the same prompt', async () => {
  const support = promptNamed('Customer support');
  const rdvPrompt = promptNamed('Appointment scheduling');
  await me('POST', `/emails/${todo[1]!.id}/assist`, { action: 'prompt', promptId: support.id });
  assert.match(lastDraftSystemPrompt(), /- Toujours donner le prix hors taxes/);
  await me('POST', `/emails/${todo[1]!.id}/assist`, { action: 'prompt', promptId: rdvPrompt.id });
  assert.doesNotMatch(lastDraftSystemPrompt(), /prix hors taxes/);
});

test('the administrator sees who corrected what', async () => {
  const corrections = (await me('GET', `/prompts/${promptNamed('Customer support').id}/corrections`)).body;
  assert.deepEqual(corrections.map((c: { reason: string; user: string }) => [c.reason, c.user]), [['Toujours donner le prix hors taxes', 'bob@corp.example']]);
});

test('sending the proposal untouched is recorded as not edited, and the original is flagged answered', async () => {
  const detail = (await me('GET', `/emails/${todo[1]!.id}`)).body;
  const sent = await me('POST', `/emails/${todo[1]!.id}/send`, {
    proposalId: detail.proposal.id,
    html: detail.proposal.html,
    to: detail.recipients.to,
    changeReason: 'ignored because nothing changed',
  });
  assert.deepEqual(sent.body, { ok: true, wasEdited: false });
  assert.equal((await me('GET', `/emails/${todo[1]!.id}`)).body.reply.changeReason, '');
  assert.deepEqual(stack.outbox[1]!.to, ['sophie@client.example']);
  assert.deepEqual(stack.inboxFlags().map((flags) => flags.includes('\\Answered')), [true, false, false, true]);
});

/** Puts another email to reply, as a member does, and has a proposal written for it; returns the email in full. */
async function anotherEmailWithItsProposal(): Promise<EmailDetail> {
  const [another] = (await me('GET', '/emails?box=sort&search=Merci')).body.emails;
  assert.equal((await me('POST', `/emails/${another.id}/status`, { status: 'todo' })).status, 200);
  assert.equal((await me('POST', `/emails/${another.id}/assist`, { action: 'prompt', promptId: prompts[0]!.id })).status, 201);
  return (await me('GET', `/emails/${another.id}`)).body;
}

let filed: EmailDetail;

test('saving as a draft files the reply in the mailbox without sending it', async () => {
  filed = await anotherEmailWithItsProposal();
  const sentBefore = stack.outbox.length;
  const saved = await me('POST', `/emails/${filed.id}/file-as-draft`, {
    proposalId: filed.proposal.id,
    html: `${filed.proposal.html}<p>PS : à finir dans ma messagerie.</p>`,
    to: filed.recipients.to,
    changeReason: 'Ajout d’un post-scriptum',
  });
  assert.deepEqual(saved.body, { ok: true, wasEdited: true });
  assert.equal(stack.outbox.length, sentBefore, 'nothing is sent');
  const after = (await me('GET', `/emails/${filed.id}`)).body;
  assert.deepEqual([after.status, after.reply.mode, after.reply.wasEdited], ['todo', 'draft', true], 'the reply is recorded, and the thread stays to reply');
});

test('the draft filed answers the email, to be finished in the mail client', () => {
  const [draft] = stack.draftsFolder();
  assert.ok(draft!.flags.includes('\\Draft'));
  assert.match(draft!.raw, new RegExp(`^To: ${filed.recipients.to[0]!.replace('.', '\\.')}`, 'm'));
  assert.match(draft!.raw, new RegExp(`^In-Reply-To: ${filed.messageId}`, 'm'));
  assert.match(draft!.raw, /PS : =C3=A0 finir dans ma/);
  assert.doesNotMatch(draft!.raw, /[^\r]\n/, 'CRLF line endings throughout');
});

test('an email replied to takes a further reply, and each reply is recorded; from a thread to sort, solved or ignored, none', async () => {
  const before = stack.outbox.length;
  const again = await me('POST', `/emails/${todo[0]!.id}/send`, { html: '<p>bis</p>', to: ['claire@client.example'] });
  assert.equal(again.status, 200);
  assert.equal(stack.outbox.length, before + 1);
  assert.equal((await me('GET', `/emails/${todo[0]!.id}`)).body.status, 'todo');
  assert.deepEqual(await stack.db.query(`SELECT count(*)::int AS n FROM replies WHERE email_id = $1 AND mode = 'sent'`, [todo[0]!.id]), [{ n: 2 }]);
  for (const status of ['sort', 'none', 'ignored']) {
    await me('POST', `/emails/${todo[0]!.id}/status`, { status });
    assert.equal((await me('POST', `/emails/${todo[0]!.id}/send`, { html: '<p>ter</p>', to: ['claire@client.example'] })).body.code, 'emails.notReplyable');
  }
  assert.equal(stack.outbox.length, before + 1, 'nothing more left');
});
