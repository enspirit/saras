// Conversations merged into one card (decision 0157): the values it has, those it is left with once they are separated, and which
// conversations the dialog offers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { linesTogether, namedToMerge, valuesApart, valuesTogether } from '../../src/domain/sorting/computations/merging.ts';
import { heldIn } from '../../src/domain/emails/computations/threads.ts';
import { firstOf, mergeable, searchesOf } from '../../web/pages/merge-offered.ts';
import type { EmailSummary } from '../../shared/email.ts';

const v = (value: string) => ({ value });

test('a card keeps its values, and is given those it lacks by the first conversation that has one', () => {
  const { values, gave } = valuesTogether({ topic: v('1') }, [{ thread: 7, values: { topic: v('2'), client: v('5') } }, { thread: 8, values: { client: v('6'), urgent: v('1') } }]);
  assert.deepEqual(values, { topic: v('1'), client: v('5'), urgent: v('1') });
  assert.deepEqual([...gave], [[7, ['client']], [8, ['urgent']]]);
});

test('a value given to a card comes with the sorting line that gave it, and with none where a member did', () => {
  const taken: { thread: number; lines: Record<string, number> }[] = [{ thread: 7, lines: { status: 3, client: 4, topic: 5 } }, { thread: 8, lines: {} }];
  assert.deepEqual(linesTogether({ status: 1, urgent: 2 }, taken, new Map([[7, ['client']], [8, ['urgent']]])), { status: 1, client: 4 });
});

test('separated, a card loses what it was given, but what a member changed since', () => {
  const leaving = [{ thread: 7, values: { client: v('5'), urgent: v('1') }, gave: ['client', 'urgent'] }];
  const cases: [Record<string, { value: string }>, Record<string, { value: string }>][] = [
    [{ topic: v('1'), client: v('5'), urgent: v('1') }, { topic: v('1') }],
    [{ client: v('9'), urgent: v('1') }, { client: v('9') }],
    [{}, {}],
  ];
  for (const [card, left] of cases) assert.deepEqual(valuesApart(card, leaving), left);
});

test('the emails named to merge are whole numbers, each once', () => {
  const cases: [unknown, unknown, number[]][] = [[1, [2, 3], [1, 2, 3]], [1, [1, 2, 2], [1, 2]], ['4', ['5'], [4, 5]], [1, undefined, []], [1, ['x'], []], [0, [1], []], [1, Array.from({ length: 200 }, (_, i) => i + 2), []]];
  for (const [id, ids, named] of cases) assert.deepEqual(namedToMerge(id, ids), named);
});

test('an email that joins a conversation merged into another is held by that one', () => {
  const found = { byMessage: new Map(), byKey: new Map(), taker: new Map([[7, 3]]) };
  assert.deepEqual(heldIn(found, [{ id: 7 }, { id: 8 }, { key: 'm:a' }]), [{ id: 3 }, { id: 8 }, { key: 'm:a' }]);
});

/** A conversation somebody began, or that we began and that went to them; the greater its number, the older it is. */
const of = (id: number, they: string, { ours = false, mailbox = 'me@corp.example' } = {}) =>
  ({ id, mailbox, fromAddr: ours ? mailbox : they, firstIsOurs: ours, firstTo: [{ name: '', address: ours ? they : mailbox }], date: `2026-12-0${9 - id}T10:00:00.000Z` });
const OFFERED = [of(1, 'bob@b.example'), of(2, 'ann@a.example', { mailbox: 'support@corp.example' }), of(3, 'Ann@a.example'), of(4, 'accounts@a.example'), of(5, 'ann@a.example', { ours: true }), of(6, 'ann@a.example'), of(3, 'Ann@a.example')];
const INTO = { thread: 6, mailbox: 'me@corp.example', they: 'ann@a.example' };

test('the dialog offers the conversations of the same mailbox with the same person, whoever began them, each once', () => {
  assert.deepEqual(mergeable(OFFERED, INTO, true).map(({ id }) => id), [3, 5]);
});

test('with anyone, it offers those with somebody at their domain first, then the most recent', () => {
  assert.deepEqual(mergeable(OFFERED, INTO, false).map(({ id }) => id), [3, 4, 5, 1]);
});

test('what the same person wrote, or with anyone what somebody at their domain did, is searched too', () => {
  assert.deepEqual([searchesOf('', INTO.they, true), searchesOf('quote', INTO.they, true), searchesOf('', INTO.they, false), searchesOf('quote', INTO.they, false)], [['', 'ann@a.example'], ['quote', 'ann@a.example quote'], ['', '@a.example'], ['quote', '@a.example quote']]);
});

test('a conversation begins with an email of its own, though one merged into it is older', () => {
  const email = (id: number, merged: boolean) => ({ id, merged }) as EmailSummary;
  assert.equal(firstOf([email(1, true), email(2, false), email(3, true)]).id, 2);
});
