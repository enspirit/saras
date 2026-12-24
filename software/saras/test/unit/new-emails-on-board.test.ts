// Which boards show a new email among their conversations (decision 0072): those that would show the thread it begins. A table of
// cases, and no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BoardFilter } from '../../shared/board.ts';
import { numberOfNew } from '../../web/pages/board-addresses.ts';
import { standsOn } from '../../web/pages/new-email-context.ts';
import type { Begins } from '../../web/pages/new-email-context.ts';

/** Written from the mailbox 1, for a thread to do, about sales (the value 2 of the attribute 7). */
const written: Begins = { step: 'ours', mailboxId: 1, attributes: { 7: { value: '2' } } };

test('a board shows a new email when the thread it begins would stand there: by its step, its values and its mailbox', () => {
  const cases: [string, BoardFilter, boolean][] = [
    ['every conversation', {}, true],
    ['the step it begins in', { attributes: { status: ['ours'] } }, true],
    ['one step among several', { attributes: { status: ['sort', 'ours'] } }, true],
    ['another step', { attributes: { status: ['waiting'] } }, false],
    ['its value', { attributes: { 7: ['2'] } }, true],
    ['another value', { attributes: { 7: ['1'] } }, false],
    ['a value of an attribute it has none for', { attributes: { 9: ['1'] } }, false],
    ['its step, and another value', { attributes: { status: ['ours'], 7: ['1'] } }, false],
    ['its mailbox', { mailbox: [1, 2] }, true],
    ['another mailbox', { mailbox: [2] }, false],
    ['whose turn it is is not asked of it', { lastWord: 'theirs', drafting: true }, true],
    ['what is unread: nothing of it is', { unread: true }, false],
    ['what is read', { unread: false }, true],
  ];
  for (const [name, filter, expected] of cases) assert.equal(standsOn(filter, written), expected, name);
});

test('a board whose filter says a kind of condition this page does not know shows no new email: its thread may not be there', () => {
  assert.equal(standsOn({ sortedBy: 'a rule' } as BoardFilter, written), false);
  assert.equal(standsOn({ except: { sortedBy: 'a rule' } } as BoardFilter, written), false);
});

test('an address names the new email of a number once it is kept, and the step of one that is begun otherwise', () => {
  const cases: [string | null, number | undefined][] = [['12', 12], ['', undefined], ['ours', undefined], [null, undefined], ['12a', undefined], ['0', 0]];
  for (const [said, expected] of cases) assert.equal(numberOfNew(said), expected, String(said));
});
