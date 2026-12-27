// Who may do what, and the keys to a board: when one opens, what it lets do, what it keeps to; how a conversation is told to an agent, and what the
// command-line tool lets reach a terminal and a folder.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accessOf } from '../../cli/asking.ts';
import { fileNamed, harmless } from '../../cli/telling.ts';
import { answered, labelled, textWithoutHistory, valueNamed } from '../../cli/shortening.ts';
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

test('a reply answers the newest email that is not ours', () => {
  const emails = ['them', 'them', 'us'].map((side, id) => ({ id, side: side as 'us' }));
  assert.deepEqual([answered(emails).id, answered(emails.slice(2)).id], [1, 2]);
});

test('a value is named by its key, or by its label in any case', () => {
  const priority = { values: [{ key: '1', label: 'High' }, { key: '2', label: '1' }] } as Parameters<typeof valueNamed>[0];
  assert.deepEqual(['1', ' hIGH ', 'enormous'].map((given) => valueNamed(priority, given)), ['1', '1', undefined]);
});

test('values are told by their labels; what the organisation has no more is not told', () => {
  const attributes = [{ key: '12', name: 'Priority', values: [{ key: '1', label: 'High' }], system: false }, { key: 'status', name: 'Stands in', values: [{ key: '1', label: 'To sort' }], system: true }] as Parameters<typeof labelled>[0];
  assert.deepEqual(labelled(attributes, { 12: { value: '1' }, 13: { value: '1' } }), { Priority: 'High' });
  assert.deepEqual(labelled(attributes, { 12: { value: '9' } }), {});
});

test('an email is told without the history it ends with; the first of a conversation, and one that only quotes, whole', () => {
  const answered = 'Yes, on Monday.\n\nOn 1 Dec 2026, Ana wrote:\n> When?\n> Ana';
  assert.equal(textWithoutHistory(answered, true), answered);
  assert.equal(textWithoutHistory(answered, false), 'Yes, on Monday.');
  assert.equal(textWithoutHistory('> When?', false), '> When?');
  assert.equal(textWithoutHistory('Nothing quoted.', false), 'Nothing quoted.');
  assert.match(textWithoutHistory('> When?\n\nOn Monday.\n\n> Where?\n> Ana', false), /> When\?[\s\S]+On Monday\./, 'what is answered in the middle of a quotation keeps it');
});

test('the tool lets no email act on a terminal, nor a file name a path', () => {
  assert.equal(harmless('a\u001b[2Jb\u0007\r\nc\td\u202ee'), 'a[2Jb\nc\tde');
  assert.equal(fileNamed(12, 0, '../../.ssh/authorized_keys'), '12-1-.._.._.ssh_authorized_keys');
  assert.equal(fileNamed(12, 1, 'rapport été.pdf'), '12-2-rapport été.pdf');
  assert.equal(fileNamed(12, 2, '\u0000'), '12-3-file');
});

test('a key travels encrypted, unless to this machine', () => {
  const access = (SARAS_URL: string) => (): unknown => accessOf({ SARAS_URL, SARAS_KEY: 'k' });
  assert.deepEqual(access('https://inbox.example/app')(), { origin: 'https://inbox.example', key: 'k' });
  assert.doesNotThrow(access('http://localhost:7230'));
  for (const refused of ['http://inbox.example', 'ftp://inbox.example', 'inbox', '']) assert.throws(access(refused), refused);
});
