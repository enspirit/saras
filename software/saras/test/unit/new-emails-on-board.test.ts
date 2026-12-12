// Which boards show a new email among their conversations (decision 0072): those that would show the thread it begins. A table of
// cases, and no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BoardFilter } from '../../shared/board.ts';
import { numberOfNew } from '../../web/pages/board-addresses.ts';
import { standsOn } from '../../web/pages/new-email-context.ts';
import type { Begins } from '../../web/pages/new-email-context.ts';

/** Written from the mailbox 1, for a thread to do, about sales (the value 2 of the attribute 7). */
const written: Begins = { step: 'todo', mailboxId: 1, attributes: { 7: { value: '2' } } };

test('a board shows a new email when the thread it begins would stand there: by its step, its values and its mailbox', () => {
  const cases: [string, BoardFilter, boolean][] = [
    ['every conversation', {}, true],
    ['the step it begins in', { attributes: { status: ['todo'] } }, true],
    ['one step among several', { attributes: { status: ['sort', 'todo'] } }, true],
    ['another step', { attributes: { status: ['sent'] } }, false],
    ['its value', { attributes: { 7: ['2'] } }, true],
    ['another value', { attributes: { 7: ['1'] } }, false],
    ['a value of an attribute it has none for', { attributes: { 9: ['1'] } }, false],
    ['its step, and another value', { attributes: { status: ['todo'], 7: ['1'] } }, false],
    ['its mailbox', { mailbox: [1, 2] }, true],
    ['another mailbox', { mailbox: [2] }, false],
    ['all but its value', { except: { attributes: { 7: ['2'] } } }, false],
    ['all but another value', { except: { attributes: { 7: ['1'] } } }, true],
    ['all but its mailbox', { attributes: { status: ['todo'] }, except: { mailbox: [1] } }, false],
    ['all but a value of an attribute it has none for', { except: { attributes: { 9: ['1'] } } }, true],
    ['what is said of an email received is not asked of it', { from: 'lea', keywords: 'quote', received: 7, lastWord: 'theirs', attachment: true }, true],
  ];
  for (const [name, filter, expected] of cases) assert.equal(standsOn(filter, written), expected, name);
});

test('a board whose filter says a kind of condition this page does not know shows no new email: its thread may not be there', () => {
  assert.equal(standsOn({ sortedBy: 'a rule' } as BoardFilter, written), false);
  assert.equal(standsOn({ except: { sortedBy: 'a rule' } } as BoardFilter, written), false);
});

test('an address names the new email of a number once it is kept, and the step of one that is begun otherwise', () => {
  const cases: [string | null, number | undefined][] = [['12', 12], ['', undefined], ['todo', undefined], [null, undefined], ['12a', undefined], ['0', 0]];
  for (const [said, expected] of cases) assert.equal(numberOfNew(said), expected, String(said));
});
