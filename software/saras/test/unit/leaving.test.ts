// The decisions about a reply that is leaving, as pure functions: data in, verdict out. No database, no mailbox.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fateOf, mayDecideOf } from '../../src/domain/replying/computations/leaving.ts';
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

test('a reply whose time is up is handed once, and only where a reply is written', () => {
  const cases: [string, { handed: boolean; status: EmailStatus }, string][] = [
    ['in our camp', { handed: false, status: 'todo' }, 'hand'],
    ['in their camp: a further reply', { handed: false, status: 'sent' }, 'hand'],
    ['solved meanwhile', { handed: false, status: 'none' }, 'emails.notReplyable'],
    ['archived meanwhile', { handed: false, status: 'ignored' }, 'emails.notReplyable'],
    ['put back to sort meanwhile', { handed: false, status: 'sort' }, 'emails.notReplyable'],
    ['handed by a server that stopped: never again', { handed: true, status: 'todo' }, 'reply.mayHaveLeft'],
    ['handed, whatever became of its thread', { handed: true, status: 'none' }, 'reply.mayHaveLeft'],
  ];
  for (const [name, given, expected] of cases) {
    const fate = fateOf(given);
    assert.equal(fate.hand ? 'hand' : fate.notSent, expected, name);
  }
});
