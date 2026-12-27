// Who may do what, and the keys to a board: when one opens, what it lets do, what it keeps to.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mayDo, permissionsOf } from '../../src/domain/access/computations/permissions.ts';
import type { Permission } from '../../src/domain/access/computations/permissions.ts';
import { withinBoard } from '../../src/domain/boards/computations/within-board.ts';
import { keysAllowed, maySet, maySetValue, opens } from '../../src/domain/delegating/computations/board-keys.ts';
import type { Verdict } from '../../src/domain/refusal.ts';

const outcome = (verdict: Verdict<unknown>): string => (verdict.ok ? 'ok' : `${verdict.refusal.kind}: ${verdict.refusal.problem.code}`);

test('a key opens its board, unless it expired, never was, or its board changed; and where the organisation allows keys', () => {
  assert.deepEqual(['open', 'paused', 'expired', undefined].map((state) => outcome(opens(state as 'open' | undefined))),
    ['ok', 'forbidden: boardKeys.paused', 'unauthenticated: auth.keyOnly', 'unauthenticated: auth.keyOnly']);
  assert.deepEqual([true, false].map((board_keys) => outcome(keysAllowed({ board_keys }))), ['ok', 'forbidden: boardKeys.notAllowed']);
});

test('an agent may be let set attributes of the organisation, each named once, and never where a conversation stands', () => {
  const attributes = [{ key: 'status' }, { key: '12' }, { key: '13' }];
  assert.deepEqual(maySet(['12', '12'], attributes), { ok: true, value: ['12'] });
  assert.deepEqual([['status'], ['14'], ['12', 'status']].map((keys) => outcome(maySet(keys, attributes))), Array(3).fill('invalid: boardKeys.invalidAttributes'));
});

test('who may do what: a member by their role, a key by what it names, whoever made it', () => {
  const asking = (role: 'admin' | 'user', operator = false, settable?: string[]) => ({ member: { operator }, membership: { role }, ...(settable ? { key: { settable } } : {}) });
  const every: Permission[] = ['read', 'propose', 'setValues', 'use'];
  assert.deepEqual(permissionsOf(asking('user')), every);
  assert.deepEqual(permissionsOf(asking('admin')), [...every, 'administer']);
  assert.deepEqual(permissionsOf(asking('admin', true)), [...every, 'administer', 'operate']);
  assert.deepEqual(permissionsOf(asking('admin', true, [])), ['read', 'propose'], 'an administrator lends none of what they are');
  assert.deepEqual(permissionsOf(asking('user', false, ['12'])), ['read', 'propose', 'setValues']);
  assert.deepEqual([mayDo(asking('user'), 'administer'), mayDo(asking('admin'), 'operate'), mayDo(asking('admin', true, ['12']), 'use'), mayDo(asking('user'), 'use')].map(outcome),
    ['forbidden: auth.adminOnly', 'forbidden: auth.operatorOnly', 'forbidden: auth.notPermitted', 'ok']);
});

test('a key gives the values it names, and a member any', () => {
  const key = { id: 1, name: 'Claude Code', board: 2, filter: {}, settable: ['12'] };
  assert.deepEqual([maySetValue({ key }, '12'), maySetValue({ key }, 'status'), maySetValue({}, '13')].map(outcome), ['ok', 'forbidden: boardKeys.notSettable', 'ok']);
});

test('a key keeps to its board, whose conditions are numbered after those before them; a session keeps to nothing', () => {
  const organization = { id: 7 };
  assert.deepEqual(withinBoard({ organization }, 3), { sql: [], params: [] });
  const { sql, params } = withinBoard({ organization, key: { id: 1, name: '', board: 2, filter: { attributes: { status: ['sort'] } }, settable: [] } }, 5);
  assert.deepEqual(params, [7, ['sort']]);
  assert.match(sql.join(' AND '), /^e\.thread_ref IN \(SELECT .+ o\.org_id = \$5\) AND .+t\.status = ANY\(\$6\)/s);
});
