// Whether two filters say the same, whatever the order they were chosen in (web/pages/process-filter.ts): a board
// kept, its filter changed on screen and changed back, is the board as kept, not one to save again.
// Run alone with
//   node --test test/unit/same-filter.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BoardFilter } from '../../shared/board.ts';
import { sameFilter } from '../../web/pages/process-filter.ts';

const CASES: [string, BoardFilter | undefined, BoardFilter | undefined, boolean][] = [
  ['nothing and nothing', undefined, {}, true],
  ['the same, written alike', { lastWord: 'theirs' }, { lastWord: 'theirs' }, true],
  ['the same conditions, chosen in another order', { lastWord: 'ours', mailbox: [1] }, { mailbox: [1], lastWord: 'ours' }, true],
  ['the same values, ticked in another order', { attributes: { '7': ['a', 'b'] } }, { attributes: { '7': ['b', 'a'] } }, true],
  ['the same attributes, in another order', { attributes: { '7': ['a'], status: ['todo'] } }, { attributes: { status: ['todo'], '7': ['a'] } }, true],
  ['what must not be, in another order', { except: { mailbox: [2, 1] } }, { except: { mailbox: [1, 2] } }, true],
  ['one value more', { attributes: { '7': ['a'] } }, { attributes: { '7': ['a', 'b'] } }, false],
  ['another value', { lastWord: 'ours' }, { lastWord: 'theirs' }, false],
  ['a condition more', { lastWord: 'ours' }, { lastWord: 'ours', drafting: true }, false],
];

for (const [name, one, other, same] of CASES) {
  test(name, () => assert.equal(sameFilter(one, other), same));
}
