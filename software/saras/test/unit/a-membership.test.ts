// What is decided of a person by their memberships, by its cases (decision 0033).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mayLeaveEach, mayResetAccessOf } from '../../src/domain/computations/access.ts';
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
