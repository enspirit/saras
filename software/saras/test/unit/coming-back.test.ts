// Whether a board on screen is read again as the installed application comes back to the front. A table of cases, and no mock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { A_WHILE, isOld } from '../../web/pages/coming-back.ts';

test('a board is read again as the member comes back once it was read a while ago, and not before', () => {
  const cases: [string, number, boolean][] = [
    ['read just now', 0, false],
    ['read a few seconds ago', 5_000, false],
    ['read a moment short of a while ago', A_WHILE - 1, false],
    ['read a while ago', A_WHILE, true],
    ['read an hour ago', 3_600_000, true],
  ];
  for (const [said, ago, old] of cases) assert.equal(isOld(1_000_000 - ago, 1_000_000), old, said);
});
