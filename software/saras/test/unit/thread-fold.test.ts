// A long thread on its sheet: the first email and the last two are rows, and so is every email
// kept; the others stand behind their number, where they are three at least.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placesOf } from '../../web/pages/thread-fold.ts';

/** The sheet of a thread of `count` emails, numbered from 1, read on one line: a row is its number, a fold is its numbers in brackets. */
const read = (count: number, kept: number[]): string =>
  placesOf(Array.from({ length: count }, (_, at) => at + 1), (email) => kept.includes(email))
    .map((place) => ('email' in place ? String(place.email) : `(${place.folded.join(' ')})`)).join(' ');

const CASES: [string, number, number[], string][] = [
  ['no email, no row', 0, [], ''],
  ['one email is its row', 1, [], '1'],
  ['a short thread shows every email', 3, [], '1 2 3'],
  ['two in the middle are not worth a number', 5, [], '1 2 3 4 5'],
  ['three in the middle fold, between the first and the last two', 6, [], '1 (2 3 4) 5 6'],
  ['the middle of a long thread is one number', 12, [], '1 (2 3 4 5 6 7 8 9 10) 11 12'],
  ['an email kept is a row, and what is left on each side folds if it is enough', 9, [5], '1 (2 3 4) 5 6 7 8 9'],
  ['kept in the middle of a long thread, it stands between two numbers', 12, [6], '1 (2 3 4 5) 6 (7 8 9 10) 11 12'],
  ['kept at an edge of the middle, it leaves one number', 7, [2], '1 2 (3 4 5) 6 7'],
  ['kept emails that leave less than three fold nothing', 7, [3, 5], '1 2 3 4 5 6 7'],
  ['an email that shows anyway changes nothing by being kept', 7, [1, 6, 7], '1 (2 3 4 5) 6 7'],
  ['every email kept, every email shows', 7, [2, 3, 4, 5], '1 2 3 4 5 6 7'],
];

for (const [name, count, kept, expected] of CASES) test(name, () => assert.equal(read(count, kept), expected));
