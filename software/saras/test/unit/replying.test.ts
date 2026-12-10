// The decisions of replying, as pure functions: data in, verdict out. No database, no mailbox.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contentIsKept, handOverRecord, hasSomethingWritten, mayHandOver, mayKeepAsDraft, promptToPrepareWith, proposalHtml } from '../../src/domain/replying/computations/replying.ts';
import type { Verdict } from '../../src/domain/refusal.ts';
import type { EmailStatus } from '../../src/domain/model/email.ts';

/** What a verdict comes down to: 'ok', or the kind and code of its refusal. */
const outcome = (verdict: Verdict<unknown>): string => (verdict.ok ? 'ok' : `${verdict.refusal.kind}: ${verdict.refusal.problem.code}`);

const reply = { status: 'todo' as EmailStatus, leaving: false, html: '<p>Hello</p>', to: ['claire@client.example'], cc: [] as string[], bcc: [] as string[] };

test('a reply may be handed over when it has a text, a recipient, valid addresses, and the email is not replied', () => {
  const cases: [string, Partial<typeof reply>, string][] = [
    ['all clauses hold', {}, 'ok'],
    ['to sort: no reply can be written before a member says it is in our camp', { status: 'sort' }, 'conflict: emails.notReplyable'],
    ['solved: no reply can be written from it', { status: 'none' }, 'conflict: emails.notReplyable'],
    ['ignored: no reply can be written from it', { status: 'ignored' }, 'conflict: emails.notReplyable'],
    ['ReqPre: not empty', { html: '<p> </p>' }, 'invalid: reply.empty'],
    ['ReqPre: a recipient', { to: [] }, 'invalid: reply.noRecipient'],
    ['ReqPre: every address valid (to)', { to: ['claire'] }, 'invalid: reply.invalidAddress'],
    ['ReqPre: every address valid (cc)', { cc: ['paul@'] }, 'invalid: reply.invalidAddress'],
    ['ReqPre: every address valid (bcc)', { bcc: ['lea@'] }, 'invalid: reply.invalidAddress'],
    ['ReqPre: a recipient, which a blind copy is not', { to: [], bcc: ['lea@corp.example'] }, 'invalid: reply.noRecipient'],
    ['a blind copy beside a recipient', { bcc: ['lea@corp.example'] }, 'ok'],
    ['replied: a further reply can be written', { status: 'sent' }, 'ok'],
    ['ReqPre: none is leaving', { leaving: true }, 'conflict: reply.leaving'],
    ['the request is judged before the state: an empty reply to a replied email is empty', { status: 'sent', html: '' }, 'invalid: reply.empty'],
  ];
  for (const [name, change, expected] of cases) assert.equal(outcome(mayHandOver({ ...reply, ...change })), expected, name);
});

test('a reply may be kept as a draft as it stands while it is written: with a text, from a step a reply is written from', () => {
  const cases: [string, { status: EmailStatus; html: string; leaving?: boolean }, string][] = [
    ['a text, in our camp', { status: 'todo', html: '<p>Hello</p>' }, 'ok'],
    ['a text, in their camp: a further reply is being written', { status: 'sent', html: '<p>Hello</p>' }, 'ok'],
    ['ReqPre: not empty, for an empty reply is no draft', { status: 'todo', html: '<p> </p>' }, 'invalid: reply.empty'],
    ['to sort: no reply is written from it', { status: 'sort', html: '<p>Hello</p>' }, 'conflict: emails.notReplyable'],
    ['solved: no reply is written from it', { status: 'none', html: '<p>Hello</p>' }, 'conflict: emails.notReplyable'],
    ['the request is judged before the state', { status: 'none', html: '' }, 'invalid: reply.empty'],
    ['ReqPre: no reply to it is leaving', { status: 'todo', html: '<p>Hello</p>', leaving: true }, 'conflict: reply.leaving'],
  ];
  for (const [name, draft, expected] of cases) assert.equal(outcome(mayKeepAsDraft({ leaving: false, ...draft })), expected, name);
});

test('what a hand-over records: the proposal it started from, and whether it was edited', () => {
  const proposal = { id: 3, action: 'prompt' as const, ai_text: '<p>Hello Claire,</p><p>Yes.</p>', prompt_id: 7 };
  const untouched = handOverRecord('<p>Hello Claire,</p><p>Yes.</p>', proposal);
  assert.deepEqual([untouched.edited, untouched.promptId, untouched.proposalId], [false, 7, 3]);
  const respaced = handOverRecord('<p>Hello   Claire,</p>\n<p>Yes.</p>', proposal);
  assert.equal(respaced.edited, false, 'spacing alone is not an edit');
  const edited = handOverRecord('<p>Hi Claire,</p><p>Yes.</p>', proposal);
  assert.equal(edited.edited, true);
  assert.match(edited.proposedText ?? '', /Hello Claire/);
  const own = handOverRecord('<p>Written by hand</p>', undefined);
  assert.deepEqual([own.edited, own.promptId, own.proposedText], [false, null, null], 'without a proposal nothing was edited');
});

test('typos and style need something written; a prompt needs the content of the email', () => {
  assert.equal(outcome(hasSomethingWritten('<p>reponse</p>')), 'ok');
  assert.equal(outcome(hasSomethingWritten('')), 'invalid: assist.nothingWritten');
  assert.equal(outcome(hasSomethingWritten('<p><br></p>')), 'invalid: assist.nothingWritten');
  assert.equal(outcome(contentIsKept('Hello')), 'ok');
  assert.equal(outcome(contentIsKept('')), 'gone: emails.contentErased');
});

test('a proposal nobody asked for is written with the prompt that suits the email, else the first', () => {
  const prompts: { id: number; affinity: Record<string, string[]> }[] = [{ id: 1, affinity: {} }, { id: 2, affinity: { 7: ['2'] } }, { id: 3, affinity: { 8: ['1'] } }];
  assert.equal(promptToPrepareWith(prompts, { 7: '2', 8: '2' })?.id, 2);
  assert.equal(promptToPrepareWith(prompts, { 7: '1', 8: '2' })?.id, 1, 'none suits: the first of the list');
  assert.equal(promptToPrepareWith([], { 7: '2' }), undefined);
});

test('a proposal made before proposals were rich text is shown as text', () => {
  assert.equal(proposalHtml({ action: 'prompt', ai_text: '<p>Hi</p>' }), '<p>Hi</p>');
  assert.match(proposalHtml({ action: null, ai_text: 'Hi\n\nthere' }), /<p>Hi<\/p>/);
});
