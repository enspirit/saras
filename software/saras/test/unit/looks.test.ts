// When a member last looked, and what a look changes (src/domain/access/computations/looks.ts).
// Run alone with
//   node --test test/unit/looks.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { looked, momentOf } from '../../src/domain/access/computations/looks.ts';
import type { Look } from '../../src/domain/access/computations/looks.ts';

const at = (h: number, min = 0): string => new Date(Date.UTC(2026, 11, 15, h, min)).toISOString();
const NOW = new Date(at(15));

const LOOKED: [string, Look | undefined, boolean, Look][] = [
  ['the first look: no visit ended yet', undefined, false, { at: at(15), since: null }],
  ['a second look during the first visit: it highlights from the first', { at: at(14, 50), since: null }, false, { at: at(15), since: at(14, 50) }],
  ['a look during a visit leaves when the one before ended', { at: at(14, 50), since: at(9) }, false, { at: at(15), since: at(9) }],
  ['just under half an hour away is the same visit', { at: at(14, 31), since: at(9) }, false, { at: at(15), since: at(9) }],
  ['half an hour away: they come back, and the visit before ended when they last looked', { at: at(14, 30), since: at(9) }, false, { at: at(15), since: at(14, 30) }],
  ['a day away', { at: at(1), since: at(0) }, false, { at: at(15), since: at(1) }],
  ['having seen everything, the visit ends now', { at: at(14, 50), since: at(9) }, true, { at: at(15), since: at(15) }],
  ['having seen everything on a first look', undefined, true, { at: at(15), since: at(15) }],
];

for (const [name, before, seen, expected] of LOOKED) {
  test(name, () => assert.deepEqual(looked(before, NOW, seen), expected));
}

const MOMENTS: [string, Look | undefined, string | null][] = [
  ['during a visit: when the last one ended', { at: at(14, 50), since: at(9) }, at(9)],
  ['back after a while away: when they last looked', { at: at(11), since: at(8) }, at(11)],
  ['never looked: nothing', undefined, null],
  ['during the very first visit: since it began', { at: at(14, 50), since: null }, at(14, 50)],
];

for (const [name, look, expected] of MOMENTS) {
  test(`the moment the boards highlight from, ${name}`, () => assert.equal(momentOf(look, NOW), expected));
}
