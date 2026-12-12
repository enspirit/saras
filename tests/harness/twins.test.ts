import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areTwins, twinModules, twinsOf } from './twins.ts';

const NAMES: [string, string, string, boolean][] = [
  ['the same verb on another thing', 'SendReply', 'SendNewEmail', true],
  ['the same verb and the same end', 'SaveReplyAsDraft', 'SaveNewEmailAsDraft', true],
  ['a thing in the plural', 'DeliverDueReplies', 'DeliverDueNewEmails', true],
  ['a thing named in other words', 'DiscardDraft', 'DiscardNewEmail', true],
  ['another verb', 'SendReply', 'DiscardNewEmail', false],
  ['the same name is no twin of itself', 'SendReply', 'SendReply', false],
  ['more than the thing differs', 'ChangePassword', 'ChangeTheServersOfAMailbox', false],
];

for (const [name, one, other, expected] of NAMES) {
  test(`twins: ${name}`, () => assert.equal(areTwins(one, other), expected));
}

const replying = ['SaveReplyAsDraft', 'SendReply', 'UndoSendReply', 'SendReplyNow', 'DeliverReply', 'DiscardDraft', 'CheckTypos'];
const composing = ['SaveNewEmailAsDraft', 'SendNewEmail', 'UndoSendNewEmail', 'SendNewEmailNow', 'DeliverNewEmail', 'DiscardNewEmail'];
const boards = ['CreateBoard', 'EditBoard', 'DeleteBoard', 'ArrangeBoards'];
const prompts = ['CreatePrompt', 'EditPrompt', 'DeletePrompt', 'AddReadyMadePrompt'];
const access = ['CreateOrganization', 'DeleteOrganization', 'DeleteOwnAccount', 'DeleteMember'];

test('twins: several operations of a module that match one of another count once', () => {
  assert.deepEqual(twinsOf(access, boards), ['CreateBoard', 'DeleteBoard']);
});

test('twins: a concept modelled twice is flagged, and named', () => {
  const found = twinModules({ replying, composing, boards });
  assert.equal(found.length, 1);
  assert.match(found[0] ?? '', /^composing and replying have 6 operations/);
  assert.match(found[0] ?? '', /DiscardNewEmail, SaveNewEmailAsDraft, SendNewEmail,/);
});

test('twins: two modules that each create, edit and delete their thing are not', () => {
  assert.deepEqual(twinModules({ boards, prompts, access }), []);
});

test('twins: a pair listed as an exception is let through, and only that pair', () => {
  const operations = { replying, composing, writing: composing.map((name) => name.replace('NewEmail', 'Letter')) };
  const found = twinModules(operations, [{ modules: ['replying', 'composing'], why: 'a decision', operations: Object.fromEntries(operations.composing!.map((name) => [name, 'why'])) }]);
  assert.deepEqual(found.map((finding) => finding.split(' have ')[0]), ['composing and writing', 'replying and writing']);
});

test('twins: of a pair listed as an exception, a twin that is not listed is flagged, were it the only one', () => {
  const listed = { modules: ['replying', 'composing'] as [string, string], why: 'a decision', operations: Object.fromEntries(composing.map((name) => [name, 'why'])) };
  const found = twinModules({ replying: [...replying, 'ForwardReply'], composing: [...composing, 'ForwardNewEmail'] }, [listed]);
  assert.equal(found.length, 1);
  assert.match(found[0] ?? '', /^composing and replying have 1 operations .*\(Forward(NewEmail|Reply)\)/);
});
