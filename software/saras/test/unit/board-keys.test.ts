// The keys to a board: who may make one, and what it may let an agent set.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keysAllowed, maySet } from '../../src/domain/delegating/computations/board-keys.ts';
import type { Verdict } from '../../src/domain/refusal.ts';

const outcome = (verdict: Verdict<unknown>): string => (verdict.ok ? 'ok' : `${verdict.refusal.kind}: ${verdict.refusal.problem.code}`);

test('a key is made where the organisation allows keys', () => {
  assert.deepEqual([true, false].map((board_keys) => outcome(keysAllowed({ board_keys }))), ['ok', 'forbidden: boardKeys.notAllowed']);
});

test('an agent may be let set attributes of the organisation, each named once, and never where a conversation stands', () => {
  const attributes = [{ key: 'status' }, { key: '12' }, { key: '13' }];
  assert.deepEqual(maySet(['12', '12'], attributes), { ok: true, value: ['12'] });
  assert.deepEqual([['status'], ['14'], ['12', 'status']].map((keys) => outcome(maySet(keys, attributes))), Array(3).fill('invalid: boardKeys.invalidAttributes'));
});
