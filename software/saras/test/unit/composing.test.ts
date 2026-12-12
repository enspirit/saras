// The pure decisions about a new email, one that answers none (decision 0072): a table of cases each, and no mock.
// Run alone with
//   node --test test/unit/composing.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fateOf, mayDecideOf, mayKeepAsDraft, maySend, valuesToBeginWith } from '../../src/domain/composing/computations/composing.ts';
import type { Composed } from '../../src/domain/composing/computations/composing.ts';
import { replyRecipients } from '../../src/domain/replying/computations/reply.ts';
import type { Verdict } from '../../src/domain/refusal.ts';
import { buildRawNewEmail } from '../../src/tooling/mail/mime.ts';
import type { Attribute } from '../../shared/attribute.ts';
import type { BoardFilter } from '../../shared/board.ts';
import { begunWith } from '../../web/pages/new-email-context.ts';

const written: Composed = { subject: 'Visit', html: '<p>Would Thursday suit you?</p>', to: ['lea@fournil.example'], cc: [], bcc: [] };
const said = (verdict: Verdict<true>): string => (verdict.ok ? 'ok' : verdict.refusal.problem.code);

test('a new email is sent when it has a subject, says something, goes to somebody, to addresses only, and none of its writer is leaving', () => {
  const cases: [Partial<Composed>, boolean, string][] = [
    [{}, false, 'ok'],
    [{ cc: ['paul@fournil.example'], bcc: ['direction@corp.example'] }, false, 'ok'],
    [{ subject: '   ' }, false, 'newEmail.noSubject'],
    [{ html: '<p><br></p>' }, false, 'newEmail.empty'],
    [{ to: [], cc: ['lea@fournil.example'] }, false, 'reply.noRecipient'],
    [{ to: [], bcc: ['lea@fournil.example'] }, false, 'reply.noRecipient'],
    [{ to: ['lea'] }, false, 'reply.invalidAddress'],
    [{ bcc: ['lea@fournil'] }, false, 'reply.invalidAddress'],
    [{}, true, 'newEmail.leaving'],
    [{ subject: '' }, true, 'newEmail.noSubject'],
  ];
  for (const [change, leaving, expected] of cases) assert.equal(said(maySend({ ...written, ...change }, leaving)), expected, JSON.stringify(change));
});

test('a new email is kept as a draft as soon as anything is written of it, while none of its writer is leaving', () => {
  const nothing: Composed = { subject: ' ', html: '<p></p>', to: [], cc: [], bcc: [] };
  const cases: [Composed, boolean, string][] = [
    [written, false, 'ok'],
    [{ ...nothing, subject: 'Visit' }, false, 'ok'],
    [{ ...nothing, html: '<p>Hello</p>' }, false, 'ok'],
    [{ ...nothing, bcc: ['not yet an address'] }, false, 'ok'],
    [nothing, false, 'newEmail.empty'],
    [written, true, 'newEmail.leaving'],
  ];
  for (const [composed, leaving, expected] of cases) assert.equal(said(mayKeepAsDraft(composed, leaving)), expected, JSON.stringify(composed));
});

test('its writer decides of a new email while it is leaving, until the mailbox is asked', () => {
  assert.equal(said(mayDecideOf(undefined)), 'newEmail.notLeaving');
  assert.equal(said(mayDecideOf({ leaving: false, handed: false })), 'newEmail.notLeaving');
  assert.equal(said(mayDecideOf({ leaving: true, handed: true })), 'newEmail.left');
  assert.equal(said(mayDecideOf({ leaving: true, handed: false })), 'ok');
});

test('a new email found marked as handed is never handed again', () => {
  assert.deepEqual(fateOf(false), { hand: true });
  assert.deepEqual(fateOf(true), { hand: false, notSent: 'newEmail.mayHaveLeft' });
});

test('a reply to an email the mailbox itself sent goes to whom that email went, and to its copies when all are answered', () => {
  const ours = { fromAddr: 'Me@corp.example', replyTo: '', to: [{ name: '', address: 'lea@fournil.example' }, { name: '', address: 'me@corp.example' }], cc: [{ name: '', address: 'Paul@fournil.example' }] };
  assert.deepEqual(replyRecipients(ours, 'me@corp.example'), { to: ['lea@fournil.example'], cc: [] });
  assert.deepEqual(replyRecipients(ours, 'me@corp.example', true), { to: ['lea@fournil.example'], cc: ['paul@fournil.example'] });
  const theirs = { ...ours, fromAddr: 'lea@fournil.example', to: [{ name: '', address: 'me@corp.example' }] };
  assert.deepEqual(replyRecipients(theirs, 'me@corp.example'), { to: ['lea@fournil.example'], cc: [] });
});

test('a new email leaves with its subject and its Message-ID, answers nothing, and names its blind copies only where asked', async () => {
  const email = { account: { email: 'me@corp.example', display_name: 'Atelier Nord' }, subject: 'Visit of the workshop', to: ['lea@fournil.example'], cc: [], bcc: ['direction@corp.example'], html: '<p>Would <b>Thursday</b> suit you?</p>', messageId: '<new-1@corp.example>', files: [] };
  const raw = (await buildRawNewEmail(email)).toString('utf8');
  assert.match(raw, /^Subject: Visit of the workshop\r$/m);
  assert.match(raw, /^Message-ID: <new-1@corp.example>\r$/m);
  assert.match(raw, /^From: Atelier Nord <me@corp.example>\r$/m);
  assert.doesNotMatch(raw, /^(In-Reply-To|References|Bcc):/m);
  assert.match(raw, /Would Thursday suit you\?/);
  assert.match(raw, /<b>Thursday<\/b>/);
  assert.match((await buildRawNewEmail(email, { namingBcc: true })).toString('utf8'), /^Bcc: direction@corp.example\r$/m);
});

const choice = (key: string, values: string[]): Attribute => ({ key, name: key, kind: 'choice', values: values.map((one) => ({ key: one, label: one })), system: key === 'status' });
const ATTRIBUTES = [choice('status', ['sort', 'todo']), choice('7', ['1', '2']), choice('8', ['41'])];

test('the thread of a new email begins with the values given that the attributes of the organisation have, and where it stands is none of them', () => {
  const cases: [unknown, Record<string, { value: string }>][] = [
    [undefined, {}],
    ['nothing', {}],
    [{ 7: { value: '2' } }, { 7: { value: '2' } }],
    [{ 7: { value: '2' }, 8: { value: '41' } }, { 7: { value: '2' }, 8: { value: '41' } }],
    [{ 7: { value: '3' } }, {}],
    [{ 7: '2' }, {}],
    [{ 9: { value: '1' } }, {}],
    [{ status: { value: 'todo' } }, {}],
  ];
  for (const [given, kept] of cases) assert.deepEqual(valuesToBeginWith(given, ATTRIBUTES), kept, JSON.stringify(given));
});

test('a new email begins with what the board it is written on says: its step, its values, its mailbox; a draft goes on as it was', () => {
  const sales: BoardFilter = { attributes: { status: ['todo', 'sent'], 7: ['2', '1'] }, mailbox: [9, 3] };
  const cases: [Parameters<typeof begunWith>, ReturnType<typeof begunWith>][] = [
    [[{}, '', [1, 3]], { step: 'sort', attributes: {}, mailboxId: 1 }],
    [[sales, '', [1, 3]], { step: 'todo', attributes: { 7: { value: '2' } }, mailboxId: 3 }],
    [[sales, 'none', [1]], { step: 'none', attributes: { 7: { value: '2' } }, mailboxId: 1 }],
    [[sales, 'nowhere', [1, 3]], { step: 'todo', attributes: { 7: { value: '2' } }, mailboxId: 3 }],
    [[sales, '', [1, 3], { step: 'sent', attributes: {}, mailboxId: 1 }], { step: 'sent', attributes: {}, mailboxId: 1 }],
    [[sales, 'none', [1, 3], { step: 'sent', attributes: { 8: { value: '41' } }, mailboxId: 5 }], { step: 'none', attributes: { 8: { value: '41' } }, mailboxId: 3 }],
  ];
  for (const [given, begun] of cases) assert.deepEqual(begunWith(...given), begun, JSON.stringify(given));
});
