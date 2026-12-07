// What is decided of a person by their memberships, by its cases (decisions 0033, 0035).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasAnotherOrganization, isInvited, isNotAMemberYet, isOneOfTheirs, mayLeaveEach, mayResetAccessOf } from '../../src/domain/access/computations/access.ts';
import type { Verdict } from '../../src/domain/refusal.ts';

const outcome = (verdict: Verdict<unknown>): string => (verdict.ok ? 'ok' : `${verdict.refusal.kind}: ${verdict.refusal.problem.code}`);

test('a person leaves when they are the last administrator of none of their organisations', () => {
  assert.equal(outcome(mayLeaveEach([{ role: 'user', administrators: 1 }])), 'ok');
  assert.equal(outcome(mayLeaveEach([{ role: 'admin', administrators: 2 }, { role: 'user', administrators: 1 }])), 'ok');
  assert.equal(outcome(mayLeaveEach([{ role: 'admin', administrators: 2 }, { role: 'admin', administrators: 1 }])), 'conflict: members.lastAdmin');
  assert.equal(outcome(mayLeaveEach([{ role: 'admin', administrators: 1 }])), 'conflict: members.lastAdmin');
  assert.equal(outcome(mayLeaveEach([])), 'ok');
});

test('an administrator resets the access of a person who is a member of their organisation alone', () => {
  assert.equal(outcome(mayResetAccessOf(1)), 'ok');
  assert.equal(outcome(mayResetAccessOf(2)), 'forbidden: members.memberElsewhere');
  assert.equal(outcome(mayResetAccessOf(3)), 'forbidden: members.memberElsewhere');
});

test('somebody is invited who is not a member of the organisation yet, whether or not they have an account', () => {
  assert.equal(outcome(isNotAMemberYet(false)), 'ok');
  assert.equal(outcome(isNotAMemberYet(true)), 'conflict: members.alreadyMember');
});

test('an invitation is joined by who signs in with its address, and nobody else', () => {
  assert.equal(outcome(isInvited('nora@atelier.example', 'nora@atelier.example')), 'ok');
  assert.equal(outcome(isInvited('nora@atelier.example', 'otto@bureau.example')), 'forbidden: invitation.forAnother');
  assert.equal(outcome(isInvited('nora@atelier.example', '')), 'forbidden: invitation.forAnother');
});

test('a person chooses an organisation they are a member of: any other is not found', () => {
  const chosen = isOneOfTheirs({ org_id: 2 });
  assert.deepEqual(chosen.ok && chosen.value, { org_id: 2 });
  assert.equal(outcome(isOneOfTheirs(undefined)), 'notFound: organization.notFound');
});

test('a person leaves an organisation when they are a member of another', () => {
  assert.equal(outcome(hasAnotherOrganization(1)), 'ok');
  assert.equal(outcome(hasAnotherOrganization(3)), 'ok');
  assert.equal(outcome(hasAnotherOrganization(0)), 'conflict: members.onlyOrganization');
});
