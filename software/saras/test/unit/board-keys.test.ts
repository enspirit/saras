// The keys to a board: when one opens, what it lets an agent set, how a conversation is told to an agent, and what the
// command-line tool lets reach a terminal and a folder.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accessOf } from '../../cli/asking.ts';
import { fileNamed, harmless } from '../../cli/telling.ts';
import { keysAllowed, maySet, opens, valueNamed } from '../../src/domain/delegating/computations/board-keys.ts';
import { labelled, textWithoutHistory } from '../../src/domain/delegating/computations/conversations.ts';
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

test('a value is named by its key, or by its label in any case', () => {
  const priority = { values: [{ key: '1', label: 'High' }, { key: '2', label: '1' }] } as Parameters<typeof valueNamed>[0];
  assert.deepEqual([null, '1', ' hIGH ', 'enormous'].map((given) => valueNamed(priority, given)), [null, '1', '1', 'enormous']);
});

test('values are told by their labels; what the organisation has no more is not told', () => {
  const attributes = [{ key: '12', name: 'Priority', values: [{ key: '1', label: 'High' }] }] as Parameters<typeof labelled>[0];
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
