// The decisions about a reply that is leaving, as pure functions: data in, verdict out. No database, no mailbox.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OF_A_NEW_EMAIL, fateOf, mayDecideOf } from '../../src/domain/replying/computations/leaving.ts';
import type { Leaving } from '../../src/domain/replying/computations/leaving.ts';
import type { EmailStatus } from '../../src/domain/model/email.ts';

test('only who sent a reply decides of it, and only until the mailbox is asked', () => {
  const cases: [string, Leaving | undefined, string][] = [
    ['theirs, and not handed yet', { sentBy: 7, handed: false }, 'ok'],
    ['DomPre: none is leaving', undefined, 'conflict: reply.notLeaving'],
    ['ReqPre: sent by a colleague', { sentBy: 8, handed: false }, 'forbidden: reply.notYours'],
    ['ReqPre: sent by a member who was removed since', { sentBy: null, handed: false }, 'forbidden: reply.notYours'],
    ['ReqPre: the mailbox is being asked', { sentBy: 7, handed: true }, 'conflict: reply.left'],
    ['whose it is, before whether it left', { sentBy: 8, handed: true }, 'forbidden: reply.notYours'],
  ];
  for (const [name, leaving, expected] of cases) {
    const verdict = mayDecideOf(leaving, 7);
    assert.equal(verdict.ok ? 'ok' : `${verdict.refusal.kind}: ${verdict.refusal.problem.code}`, expected, name);
  }
});

test('its writer decides of a new email as of a reply, in the words of a new email, and a colleague finds none', () => {
  const said = (leaving: Leaving | undefined): string => {
    const verdict = mayDecideOf(leaving, 7, OF_A_NEW_EMAIL);
    return verdict.ok ? 'ok' : verdict.refusal.problem.code;
  };
  assert.equal(said(undefined), 'newEmail.notLeaving');
  assert.equal(said({ sentBy: 8, handed: false }), 'newEmail.notFound');
  assert.equal(said({ sentBy: 7, handed: true }), 'newEmail.left');
  assert.equal(said({ sentBy: 7, handed: false }), 'ok');
});

test('a reply whose time is up is handed once, and only where a reply is written', () => {
  const cases: [string, { handed: boolean; usable?: boolean; status: EmailStatus }, string][] = [
    ['in our camp', { handed: false, status: 'ours' }, 'hand'],
    ['in their camp: a further reply', { handed: false, status: 'waiting' }, 'hand'],
    ['solved meanwhile', { handed: false, status: 'closed' }, 'emails.notReplyable'],
    ['archived meanwhile', { handed: false, status: 'dropped' }, 'emails.notReplyable'],
    ['to sort, or put back there meanwhile', { handed: false, status: 'sort' }, 'hand'],
    ['handed by a server that stopped: never again', { handed: true, status: 'ours' }, 'reply.mayHaveLeft'],
    ['handed, whatever became of its thread', { handed: true, status: 'closed' }, 'reply.mayHaveLeft'],
    ['its sender may no longer use the mailbox', { handed: false, usable: false, status: 'ours' }, 'mailboxes.noLongerYours'],
    ['handed, by a sender who lost the mailbox since', { handed: true, usable: false, status: 'ours' }, 'reply.mayHaveLeft'],
  ];
  for (const [name, given, expected] of cases) {
    const fate = fateOf({ usable: true, ...given });
    assert.equal(fate.hand ? 'hand' : fate.notSent, expected, name);
  }
});

test('a new email whose time is up is handed once, from a mailbox its writer may still use', () => {
  assert.deepEqual(fateOf({ handed: false, usable: true }, OF_A_NEW_EMAIL), { hand: true });
  assert.deepEqual(fateOf({ handed: true, usable: true }, OF_A_NEW_EMAIL), { hand: false, notSent: 'newEmail.mayHaveLeft' });
  assert.deepEqual(fateOf({ handed: false, usable: false }, OF_A_NEW_EMAIL), { hand: false, notSent: 'mailboxes.noLongerYours' });
});
